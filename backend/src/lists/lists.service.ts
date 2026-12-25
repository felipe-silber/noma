import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { mapList, mapUser } from '../common/serializers';
import { buildPaginatedResult, PaginationDto } from '../common/dto/pagination.dto';
import { ModerationService } from '../moderation/moderation.service';
import {
  AddListPlaceDto,
  CreateListDto,
  ReorderListDto,
  UpdateListDto,
} from './dto/list.dto';

/**
 * Tudo que `mapList` precisa: os itens (com a capa de cada lugar, para a
 * colagem do card) e a contagem de quem salvou a lista.
 */
const listInclude = {
  places: {
    orderBy: { position: 'asc' },
    include: { place: { select: { coverImageUrl: true, coverImageType: true } } },
  },
  _count: { select: { savedBy: true } },
} as const;

/** Tamanho máximo de uma dica de lugar na lista. */
const NOTE_MAX = 280;

/** Limpa as dicas recebidas: só texto, aparado, até NOTE_MAX; vazio vira null. */
function cleanNotes(notes?: Record<string, unknown>): Map<string, string | null> {
  const out = new Map<string, string | null>();
  for (const [placeId, raw] of Object.entries(notes ?? {})) {
    if (typeof raw !== 'string') continue;
    const t = raw.trim().slice(0, NOTE_MAX);
    out.set(placeId, t || null);
  }
  return out;
}

@Injectable()
export class ListsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
    private readonly moderation: ModerationService,
  ) {}

  async create(userId: string, dto: CreateListDto) {
    const list = await this.prisma.list.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        coverImageUrl: dto.coverImage,
        isPublic: dto.isPublic ?? true,
        isRanked: dto.isRanked ?? false,
        places: {
          create: (dto.placeIds ?? []).map((placeId, index) => ({
            placeId,
            position: index,
            note: cleanNotes(dto.notes).get(placeId) ?? null,
          })),
        },
      },
      include: listInclude,
    });
    return mapList(list);
  }

  async findMine(userId: string) {
    const lists = await this.prisma.list.findMany({
      where: { userId },
      include: listInclude,
      orderBy: { updatedAt: 'desc' },
    });
    return lists.map((l) => mapList(l));
  }

  /** Listas que aparecem no perfil de outra pessoa: só as públicas. */
  async findPublicByUser(userId: string, viewerId?: string) {
    if (await this.moderation.isHidden(viewerId, userId)) return [];
    const lists = await this.prisma.list.findMany({
      where: { userId, isPublic: true },
      include: listInclude,
      orderBy: { updatedAt: 'desc' },
    });
    return lists.map((l) => mapList(l));
  }

  /**
   * Listas públicas criadas por quem a pessoa segue, as mais novas primeiro: é o
   * "criou a lista" da atividade dos amigos. Sem login (ou sem seguir ninguém) é
   * vazio. Quem bloqueou, ou foi bloqueado, não entra.
   */
  async friendsLists(userId: string | undefined, pagination: PaginationDto) {
    if (!userId) return buildPaginatedResult([], 0, pagination.page, pagination.limit);
    const [following, hidden] = await Promise.all([
      this.prisma.userFollow.findMany({ where: { followerId: userId }, select: { followingId: true } }),
      this.moderation.hiddenUserIds(userId),
    ]);
    const friendIds = following.map((f) => f.followingId).filter((id) => !hidden.includes(id));
    if (friendIds.length === 0) return buildPaginatedResult([], 0, pagination.page, pagination.limit);

    const where = { isPublic: true, userId: { in: friendIds } };
    const [lists, total] = await Promise.all([
      this.prisma.list.findMany({
        where,
        include: { ...listInclude, user: true },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.list.count({ where }),
    ]);
    const data = lists.map((l) => ({ ...mapList(l), creator: mapUser(l.user) }));
    return buildPaginatedResult(data, total, pagination.page, pagination.limit);
  }

  async recommended(userId: string | undefined, pagination: PaginationDto) {
    const hidden = await this.moderation.hiddenUserIds(userId);
    const excluded = userId ? [userId, ...hidden] : hidden;
    const where = { isPublic: true, ...(excluded.length ? { userId: { notIn: excluded } } : {}) };
    const [lists, total] = await Promise.all([
      this.prisma.list.findMany({
        where,
        include: { ...listInclude, user: true },
        orderBy: { likesCount: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.list.count({ where }),
    ]);
    const data = lists.map((l) => ({ ...mapList(l), creator: mapUser(l.user) }));
    return buildPaginatedResult(data, total, pagination.page, pagination.limit);
  }

  async findOne(id: string, viewerId?: string) {
    const list = await this.prisma.list.findUnique({
      where: { id },
      include: { ...listInclude, user: true },
    });
    if (!list) throw new NotFoundException('Lista não encontrada');
    if (!list.isPublic && list.userId !== viewerId) {
      throw new ForbiddenException('Esta lista é privada');
    }
    if (await this.moderation.isHidden(viewerId, list.userId)) {
      throw new NotFoundException('Lista não encontrada');
    }

    const ordered = [...list.places].sort((a, b) => a.position - b.position);
    const places = await this.prisma.place.findMany({
      where: { id: { in: ordered.map((p) => p.placeId) } },
    });
    const byId = new Map(places.map((p) => [p.id, p]));
    const orderedPlaces = ordered
      .map((lp) => byId.get(lp.placeId))
      .filter((p): p is NonNullable<typeof p> => !!p);
    const notes = new Map(ordered.map((lp) => [lp.placeId, lp.note]));
    const enriched = (await this.placesService.enrich(orderedPlaces, viewerId)).map((p) => ({
      ...p,
      note: notes.get(p.id as string) ?? undefined,
    }));

    const likedByMe = viewerId
      ? !!(await this.prisma.listLike.findUnique({
          where: { listId_userId: { listId: id, userId: viewerId } },
        }))
      : false;

    return { ...mapList(list, likedByMe), creator: mapUser(list.user), places: enriched };
  }

  /**
   * Curtir é idempotente: o par (lista, usuário) é único, então tocar duas
   * vezes no coração não infla a contagem. `likesCount` na List é só um cache
   * do total, recontado a cada mudança em vez de incrementado — assim ele não
   * desanda se uma escrita falhar no meio.
   */
  async like(id: string, userId: string) {
    const list = await this.prisma.list.findUnique({ where: { id } });
    if (!list) throw new NotFoundException('Lista não encontrada');

    await this.prisma.listLike.upsert({
      where: { listId_userId: { listId: id, userId } },
      create: { listId: id, userId },
      update: {},
    });
    await this.syncLikesCount(id);
    return this.findOne(id, userId);
  }

  async unlike(id: string, userId: string) {
    await this.prisma.listLike.deleteMany({ where: { listId: id, userId } });
    await this.syncLikesCount(id);
    return this.findOne(id, userId);
  }

  private async syncLikesCount(listId: string) {
    const likesCount = await this.prisma.listLike.count({ where: { listId } });
    await this.prisma.list.update({ where: { id: listId }, data: { likesCount } });
  }

  async update(id: string, userId: string, dto: UpdateListDto) {
    await this.assertOwner(id, userId);
    const list = await this.prisma.list.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        coverImageUrl: dto.coverImage,
        isPublic: dto.isPublic,
        isRanked: dto.isRanked,
      },
      include: listInclude,
    });

    const notes = dto.notes ? cleanNotes(dto.notes) : null;
    if (dto.placeIds) {
      await this.replacePlaces(id, dto.placeIds, notes);
      return this.findOne(id, userId);
    }
    if (notes && notes.size > 0) {
      await this.prisma.$transaction(
        [...notes.entries()].map(([placeId, note]) =>
          this.prisma.listPlace.updateMany({ where: { listId: id, placeId }, data: { note } }),
        ),
      );
      await this.touch(id);
      return this.findOne(id, userId);
    }
    return mapList(list);
  }

  async remove(id: string, userId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.list.delete({ where: { id } });
    return { deleted: true };
  }

  async addPlace(id: string, userId: string, dto: AddListPlaceDto) {
    await this.assertOwner(id, userId);
    const count = await this.prisma.listPlace.count({ where: { listId: id } });
    await this.prisma.listPlace.upsert({
      where: { listId_placeId: { listId: id, placeId: dto.placeId } },
      create: { listId: id, placeId: dto.placeId, position: count, note: dto.note },
      update: { note: dto.note },
    });
    await this.touch(id);
    return this.findOne(id, userId);
  }

  async reorder(id: string, userId: string, dto: ReorderListDto) {
    await this.assertOwner(id, userId);
    await this.prisma.$transaction(
      dto.placeIds.map((placeId, index) =>
        this.prisma.listPlace.updateMany({
          where: { listId: id, placeId },
          data: { position: index },
        }),
      ),
    );
    await this.touch(id);
    return this.findOne(id, userId);
  }

  async removePlace(id: string, userId: string, placeId: string) {
    await this.assertOwner(id, userId);
    await this.prisma.listPlace.deleteMany({ where: { listId: id, placeId } });
    await this.touch(id);
    return this.findOne(id, userId);
  }

  /** Listas públicas cujo título ou descrição contém o termo. */
  async search(q: string, pagination: PaginationDto, viewerId?: string) {
    const term = q.trim();
    if (!term) return buildPaginatedResult([], 0, pagination.page, pagination.limit);
    const hidden = await this.moderation.hiddenUserIds(viewerId);
    const where = {
      isPublic: true,
      ...(hidden.length ? { userId: { notIn: hidden } } : {}),
      OR: [
        { title: { contains: term, mode: 'insensitive' as const } },
        { description: { contains: term, mode: 'insensitive' as const } },
      ],
    };
    const [lists, total] = await Promise.all([
      this.prisma.list.findMany({
        where,
        include: { ...listInclude, user: true },
        orderBy: { likesCount: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.list.count({ where }),
    ]);
    const data = lists.map((l) => {
      const creator = mapUser(l.user);
      delete creator.email;
      return { ...mapList(l), creator };
    });
    return buildPaginatedResult(data, total, pagination.page, pagination.limit);
  }

  /**
   * Regrava os itens na ordem dada. As dicas que já existiam são mantidas
   * (reordenar não pode apagá-las); `notes`, quando vem, sobrescreve.
   */
  private async replacePlaces(listId: string, placeIds: string[], notes?: Map<string, string | null> | null) {
    const existing = await this.prisma.listPlace.findMany({
      where: { listId },
      select: { placeId: true, note: true },
    });
    const kept = new Map(existing.map((e) => [e.placeId, e.note]));
    await this.prisma.listPlace.deleteMany({ where: { listId } });
    await this.prisma.listPlace.createMany({
      data: placeIds.map((placeId, index) => ({
        listId,
        placeId,
        position: index,
        note: notes?.has(placeId) ? notes.get(placeId) ?? null : kept.get(placeId) ?? null,
      })),
      skipDuplicates: true,
    });
    await this.touch(listId);
  }

  private async touch(listId: string) {
    await this.prisma.list.update({ where: { id: listId }, data: { updatedAt: new Date() } });
  }

  private async assertOwner(id: string, userId: string) {
    const list = await this.prisma.list.findUnique({ where: { id } });
    if (!list) throw new NotFoundException('Lista não encontrada');
    if (list.userId !== userId) {
      throw new ForbiddenException('Você só pode alterar suas próprias listas');
    }
    return list;
  }

  /** Listas que o usuário salvou para acompanhar. */
  async listSaved(userId: string) {
    const rows = await this.prisma.savedList.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        list: {
          include: {
            user: true,
            places: { include: { place: true }, orderBy: { position: 'asc' } },
          },
        },
      },
    });

    return rows.map((row) => ({
      id: row.list.id,
      title: row.list.title,
      coverImage:
        row.list.coverImageUrl ?? row.list.places[0]?.place.coverImageUrl ?? undefined,
      placeCount: row.list.places.length,
      authorName: row.list.user.displayName,
      authorUsername: row.list.user.username,
      isRanked: row.list.isRanked,
      coverPhotos: row.list.places
        .map((lp) => lp.place)
        .filter((p) => !!p.coverImageUrl && p.coverImageType !== 'fallback')
        .slice(0, 3)
        .map((p) => p.coverImageUrl as string),
      savedAt: row.createdAt.toISOString().slice(0, 10),
    }));
  }

  /** Salva/remove uma lista. Devolve o estado final. */
  async toggleSaved(userId: string, listId: string) {
    const list = await this.prisma.list.findUnique({ where: { id: listId } });
    if (!list) throw new NotFoundException('Lista não encontrada');

    const existing = await this.prisma.savedList.findUnique({
      where: { userId_listId: { userId, listId } },
    });

    if (existing) {
      await this.prisma.savedList.delete({ where: { id: existing.id } });
      return { saved: false };
    }

    await this.prisma.savedList.create({ data: { userId, listId } });
    return { saved: true };
  }

}
