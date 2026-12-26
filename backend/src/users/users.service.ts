import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PlaceImagesService } from '../places/place-images.service';
import { recomputePlaceAggregates } from '../places/place-aggregates';
import { mapUser } from '../common/serializers';
import { buildPaginatedResult } from '../common/dto/pagination.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ModerationService } from '../moderation/moderation.service';

/** "@fulano" → "fulano"; vazio → null (apaga). */
function handle(v: string): string | null {
  const t = v.trim().replace(/^@/, '');
  return t || null;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placeImages: PlaceImagesService,
    private readonly moderation: ModerationService,
  ) {}

  /** Monta o objeto User completo (com contadores) consumido pelo frontend. */
  async buildUserResponse(userId: string): Promise<Record<string, unknown>> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const [followers, following, reviews, favorites] = await Promise.all([
      this.prisma.userFollow.count({ where: { followingId: userId } }),
      this.prisma.userFollow.count({ where: { followerId: userId } }),
      this.prisma.review.findMany({
        where: { userId },
        select: { overallRating: true, placeId: true, place: { select: { cuisine: true } } },
      }),
      this.prisma.favoritePlace.findMany({
        where: { userId },
        select: { placeId: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      }),
    ]);

    const placesVisited = new Set(reviews.map((r) => r.placeId)).size;
    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((s, r) => s + r.overallRating, 0) / reviews.length).toFixed(2))
        : 0;

    // cozinhas favoritas: mais frequentes entre os lugares avaliados
    const cuisineCount = new Map<string, number>();
    for (const r of reviews) {
      for (const c of r.place.cuisine) {
        cuisineCount.set(c, (cuisineCount.get(c) ?? 0) + 1);
      }
    }
    const favoriteCuisines = [...cuisineCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c]) => c);

    return mapUser(user, {
      followers,
      following,
      reviewCount: reviews.length,
      placesVisited,
      averageRating,
      favoriteCuisines,
      favoritePlaces: favorites.map((f) => f.placeId),
    });
  }

  async getByUsername(usernameOrId: string, viewerId?: string) {
    // Resolve tanto por username quanto por id (a rota /users/:param aceita ambos).
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ username: usernameOrId }, { id: usernameOrId }] },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    /*
     * Bloqueio, nos dois sentidos, com respostas diferentes.
     *
     * Quem foi bloqueado recebe 404: o perfil simplesmente não existe para
     * ele, e nada confirma que o bloqueio aconteceu. Quem bloqueou recebe o
     * perfil marcado como bloqueado, sem conteúdo — precisa achar a pessoa
     * para poder desbloquear.
     */
    if (viewerId && viewerId !== user.id) {
      const [mine, theirs] = await Promise.all([
        this.prisma.userBlock.count({ where: { blockerId: viewerId, blockedId: user.id } }),
        this.prisma.userBlock.count({ where: { blockerId: user.id, blockedId: viewerId } }),
      ]);
      if (theirs > 0) throw new NotFoundException('Usuário não encontrado');
      if (mine > 0) {
        const out = mapUser(user);
        delete out.email;
        return { ...out, blockedByMe: true };
      }
    }

    const profile = await this.buildUserResponse(user.id);
    if (viewerId && viewerId !== user.id) {
      const isFollowing = await this.prisma.userFollow.findUnique({
        where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
      });
      profile.isFollowing = !!isFollowing;
    }
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.username) {
      await this.assertUsernameAvailable(dto.username, userId);
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        displayName: dto.name,
        username: dto.username,
        bio: dto.bio,
        avatarUrl: dto.avatar,
        city: dto.city,
        favoriteCuisines: dto.favoriteCuisines
          ? [...new Set(dto.favoriteCuisines.map((c) => c.trim()).filter(Boolean))]
          : undefined,
        instagram: dto.instagram === undefined ? undefined : handle(dto.instagram),
        tiktok: dto.tiktok === undefined ? undefined : handle(dto.tiktok),
      },
    });
    return this.buildUserResponse(userId);
  }

  async updateUsername(userId: string, username: string) {
    await this.assertUsernameAvailable(username, userId);
    await this.prisma.user.update({ where: { id: userId }, data: { username } });
    return this.buildUserResponse(userId);
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { avatarUrl } });
    return this.buildUserResponse(userId);
  }

  async follow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new BadRequestException('Você não pode seguir a si mesmo');
    }
    const target = await this.prisma.user.findUnique({ where: { id: followingId } });
    if (!target) throw new NotFoundException('Usuário não encontrado');

    await this.prisma.userFollow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      create: { followerId, followingId },
      update: {},
    });
    return { following: true };
  }

  async unfollow(followerId: string, followingId: string) {
    await this.prisma.userFollow.deleteMany({ where: { followerId, followingId } });
    return { following: false };
  }

  /** Usuário para listas públicas: com contagens e sem o email. */
  private publicUser(u: Parameters<typeof mapUser>[0] & { _count: { reviews: number; followers: number } }) {
    const { email: _email, ...pub } = mapUser(u, { reviewCount: u._count.reviews, followers: u._count.followers });
    return pub;
  }

  async listFollowers(userId: string, page: number, limit: number) {
    const [rows, total] = await Promise.all([
      this.prisma.userFollow.findMany({
        where: { followingId: userId },
        include: { follower: { include: { _count: { select: { reviews: true, followers: true } } } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.userFollow.count({ where: { followingId: userId } }),
    ]);
    const data = rows.map((r) => this.publicUser(r.follower));
    return buildPaginatedResult(data, total, page, limit);
  }

  async listFollowing(userId: string, page: number, limit: number) {
    const [rows, total] = await Promise.all([
      this.prisma.userFollow.findMany({
        where: { followerId: userId },
        include: { following: { include: { _count: { select: { reviews: true, followers: true } } } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.userFollow.count({ where: { followerId: userId } }),
    ]);
    const data = rows.map((r) => this.publicUser(r.following));
    return buildPaginatedResult(data, total, page, limit);
  }

  /** ids dos usuários que o viewer segue (usado para enriquecer lugares/reviews). */
  /** Busca por @usuário ou nome de exibição. Nunca devolve o email. */
  async search(q: string, page: number, limit: number, viewerId?: string) {
    const term = q.trim().replace(/^@/, '');
    if (!term) return buildPaginatedResult([], 0, page, limit);
    const hidden = await this.moderation.hiddenUserIds(viewerId);
    const where = {
      ...(hidden.length ? { id: { notIn: hidden } } : {}),
      OR: [
        { username: { contains: term, mode: 'insensitive' as const } },
        { displayName: { contains: term, mode: 'insensitive' as const } },
      ],
    };
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { username: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    const data = users.map((u) => {
      const out = mapUser(u);
      delete out.email;
      return out;
    });
    return buildPaginatedResult(data, total, page, limit);
  }

  async getFollowingIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.userFollow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    return rows.map((r) => r.followingId);
  }

  /**
   * Apaga a conta e tudo que ela produziu.
   *
   * Exigido pela diretriz 5.1.1(v) da App Store: app que cria conta precisa
   * permitir apagá-la de dentro do próprio app. Mas o motivo de existir não é
   * a loja — é que quem entrega dados precisa poder retirá-los.
   *
   * Apagar é de verdade: `onDelete: Cascade` leva reviews, listas, salvos,
   * favoritos, conquistas, denúncias e os dois lados do seguir. Não há
   * "desativado" escondido no banco.
   *
   * O trabalho desta função é o que o cascade NÃO alcança:
   *
   *  - **Agregados do lugar.** `averageOverallRating` e `totalReviews` são
   *    desnormalizados em `Place`. Sem recalcular, um restaurante ficaria com
   *    a média de uma review que não existe mais.
   *  - **Fotos no acervo.** As fotos de uma review são copiadas para
   *    `PlaceImage` como `noma_user`. Elas não têm dono no esquema, então o
   *    cascade não as alcança — e deixá-las seria manter conteúdo de quem
   *    pediu para sair.
   *
   * Devolve o `firebaseUid` para quem chamou poder apagar a identidade lá
   * também: aqui só mora o perfil; a credencial é do Firebase.
   */
  async deleteAccount(userId: string): Promise<{ firebaseUid: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, firebaseUid: true },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    // Levantado ANTES de apagar: depois do delete não há como saber quais
    // lugares foram afetados nem quais fotos eram dele.
    const reviews = await this.prisma.review.findMany({
      where: { userId },
      select: { placeId: true, photos: true },
    });
    const affectedPlaces = [...new Set(reviews.map((r) => r.placeId))];
    const photoUrls = reviews.flatMap((r) => r.photos);

    await this.prisma.user.delete({ where: { id: userId } });

    if (photoUrls.length > 0) {
      await this.prisma.placeImage.deleteMany({
        where: { source: 'noma_user', imageUrl: { in: photoUrls } },
      });
    }

    // Em série e tolerante a falha: a conta já foi apagada, e um erro de
    // recálculo não pode transformar uma exclusão bem-sucedida em erro 500
    // para quem pediu. O que sobra é um agregado velho, não um dado vazado.
    for (const placeId of affectedPlaces) {
      await Promise.all([
        recomputePlaceAggregates(this.prisma, placeId),
        this.placeImages.recomputeCover(placeId),
      ]).catch(() => undefined);
    }

    return { firebaseUid: user.firebaseUid };
  }

  private async assertUsernameAvailable(username: string, exceptUserId: string) {
    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (existing && existing.id !== exceptUserId) {
      throw new ConflictException('Username já está em uso');
    }
  }
}
