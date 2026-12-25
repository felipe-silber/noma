import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Place } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { searchableWhere, showcaseWhere } from '../places/showcase';
import { FAVORITES_MAX } from './dto/favorites.dto';

export { FAVORITES_MAX as MAX_FAVORITES };

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** "12 mar" (e o ano, se não for o corrente). */
function shortDate(d: Date): string {
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

const LIMIT_MESSAGE = `Você pode ter no máximo ${FAVORITES_MAX} favoritos`;

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
  ) {}

  /** Os favoritos de uma pessoa, NA ORDEM dela (1º = destaque no perfil). */
  async list(userId: string) {
    const rows = await this.prisma.favoritePlace.findMany({
      where: { userId },
      include: { place: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });
    return this.placesService.enrich(rows.map((r) => r.place), userId);
  }

  /** Favorita um lugar, no fim da lista. */
  async add(userId: string, placeId: string) {
    await this.addMany(userId, [placeId]);
    return { favorite: true };
  }

  /**
   * Favorita vários de uma vez (tela "Adicionar favorito"), no fim da lista e na
   * ordem recebida. Tudo ou nada: se passar de 6, nada é gravado.
   */
  async addMany(userId: string, placeIds: string[]) {
    const places = await this.prisma.place.findMany({ where: { id: { in: placeIds } }, select: { id: true } });
    if (places.length !== placeIds.length) throw new NotFoundException('Lugar não encontrado');

    await this.prisma.$transaction(async (tx) => {
      const current = await tx.favoritePlace.findMany({ where: { userId }, select: { placeId: true, position: true } });
      const have = new Set(current.map((c) => c.placeId));
      const fresh = placeIds.filter((id) => !have.has(id));
      if (current.length + fresh.length > FAVORITES_MAX) throw new BadRequestException(LIMIT_MESSAGE);
      let next = current.reduce((max, c) => Math.max(max, c.position), 0);
      for (const placeId of fresh) {
        next += 1;
        await tx.favoritePlace.create({ data: { userId, placeId, position: next } });
      }
    });
    return this.list(userId);
  }

  /** Remove e recompacta as posições (1..n), na mesma transação. */
  async remove(userId: string, placeId: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.favoritePlace.deleteMany({ where: { userId, placeId } });
      await this.compact(tx, userId);
    });
    return { favorite: false };
  }

  /** Recebe TODOS os favoritos atuais na nova ordem e reescreve as posições. */
  async reorder(userId: string, placeIds: string[]) {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.favoritePlace.findMany({ where: { userId }, select: { placeId: true } });
      const same = current.length === placeIds.length && current.every((c) => placeIds.includes(c.placeId));
      if (!same) throw new BadRequestException('A lista precisa trazer exatamente os seus favoritos atuais');
      for (let i = 0; i < placeIds.length; i++) {
        await tx.favoritePlace.update({
          where: { userId_placeId: { userId, placeId: placeIds[i] } },
          data: { position: i + 1 },
        });
      }
    });
    return this.list(userId);
  }

  private async compact(tx: Pick<PrismaService, 'favoritePlace'>, userId: string) {
    const rows = await tx.favoritePlace.findMany({
      where: { userId },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      select: { id: true, position: true },
    });
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].position !== i + 1) await tx.favoritePlace.update({ where: { id: rows[i].id }, data: { position: i + 1 } });
    }
  }

  /**
   * Lugares que a pessoa pode favoritar, SEM os que já são favoritos.
   *
   *  - `saved`: o que ela salvou ("salvo em 12 mar");
   *  - `visited`: o que ela avaliou ("visitado em 3 fev");
   *  - `suggested`: o que mais amigos favoritaram ou avaliaram bem ("amigos amam: 3");
   *    sem amigos com atividade, cai nos mais bem avaliados do noma;
   *  - com `q`, a busca vale para o catálogo inteiro (ignora a aba).
   */
  async candidates(userId: string, tab: 'saved' | 'visited' | 'suggested' = 'saved', q?: string) {
    const mine = await this.prisma.favoritePlace.findMany({ where: { userId }, select: { placeId: true } });
    const exclude = mine.map((m) => m.placeId);
    const term = q?.trim();

    let ordered: { place: Place; hint: string }[] = [];

    if (term && term.length >= 2) {
      const places = await this.prisma.place.findMany({
        where: { AND: [searchableWhere(), { id: { notIn: exclude }, name: { contains: term, mode: 'insensitive' } }] },
        orderBy: [{ totalReviews: 'desc' }, { name: 'asc' }],
        take: 30,
      });
      ordered = places.map((place) => ({ place, hint: '' }));
    } else if (tab === 'saved') {
      const rows = await this.prisma.savedPlace.findMany({
        where: { userId, placeId: { notIn: exclude }, place: showcaseWhere() },
        include: { place: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      ordered = rows.map((r) => ({ place: r.place, hint: `salvo em ${shortDate(r.createdAt)}` }));
    } else if (tab === 'visited') {
      const rows = await this.prisma.review.findMany({
        where: { userId, placeId: { notIn: exclude }, place: searchableWhere() },
        include: { place: true },
        orderBy: { visitDate: 'desc' },
        take: 100,
      });
      const seen = new Set<string>();
      for (const r of rows) {
        if (seen.has(r.placeId)) continue;
        seen.add(r.placeId);
        ordered.push({ place: r.place, hint: `visitado em ${shortDate(r.visitDate)}` });
      }
    } else {
      ordered = await this.suggested(userId, exclude);
    }

    const enriched = await this.placesService.enrich(ordered.map((o) => o.place), userId);
    return enriched.map((place, i) => ({ ...place, hint: ordered[i].hint }));
  }

  private async suggested(userId: string, exclude: string[]) {
    const following = await this.prisma.userFollow.findMany({ where: { followerId: userId }, select: { followingId: true } });
    const friendIds = following.map((f) => f.followingId);

    const score = new Map<string, Set<string>>();
    const bump = (placeId: string, friendId: string) => {
      const set = score.get(placeId) ?? new Set<string>();
      set.add(friendId);
      score.set(placeId, set);
    };

    if (friendIds.length > 0) {
      const [favs, goods] = await Promise.all([
        this.prisma.favoritePlace.findMany({ where: { userId: { in: friendIds } }, select: { placeId: true, userId: true } }),
        this.prisma.review.findMany({
          where: { userId: { in: friendIds }, overallRating: { gte: 4 } },
          select: { placeId: true, userId: true },
        }),
      ]);
      for (const f of favs) bump(f.placeId, f.userId);
      for (const g of goods) bump(g.placeId, g.userId);
    }

    const ids = [...score.entries()]
      .filter(([id]) => !exclude.includes(id))
      .sort((a, b) => b[1].size - a[1].size)
      .slice(0, 30)
      .map(([id]) => id);

    if (ids.length > 0) {
      const places = await this.prisma.place.findMany({ where: { AND: [showcaseWhere(), { id: { in: ids } }] } });
      const byId = new Map(places.map((p) => [p.id, p]));
      return ids
        .map((id) => ({ place: byId.get(id), hint: `amigos amam: ${score.get(id)!.size}` }))
        .filter((x): x is { place: Place; hint: string } => !!x.place);
    }

    // Sem atividade de amigos (comum no começo): os mais bem avaliados do noma.
    const top = await this.prisma.place.findMany({
      where: { AND: [showcaseWhere(), { id: { notIn: exclude }, totalReviews: { gt: 0 } }] },
      orderBy: [{ averageOverallRating: 'desc' }, { totalReviews: 'desc' }],
      take: 20,
    });
    return top.map((place) => ({ place, hint: 'bem avaliado no noma' }));
  }
}
