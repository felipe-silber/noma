import { Injectable } from '@nestjs/common';
import { Prisma, SavedListType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { ModerationService } from '../moderation/moderation.service';
import { showcaseWhere } from '../places/showcase';
import { mapList, mapUser } from '../common/serializers';
import { BOARD_METRICS, BoardPeriod, RankingBoardDto } from './dto/ranking-board.dto';

const DAY = 24 * 60 * 60 * 1000;
const PERIOD_DAYS: Record<Exclude<BoardPeriod, 'all'>, number> = { week: 7, month: 30, year: 365 };
/** Quantas posições do período anterior contam para a variação (fora disso = "novo"). */
const PREV_DEPTH = 100;

interface Window {
  start: Date;
  end: Date;
}

interface Score {
  id: string;
  value: number;
  /** Desempate (ex.: nº de avaliações por trás de uma média). */
  weight: number;
}

const UNIT: Record<string, string> = {
  visited: 'visitas',
  rated: 'nota',
  saved: 'salvos',
  places: 'lugares',
  reviews: 'avaliações',
  followers: 'seguidores',
  achievements: 'conquistas',
};
const TRENDING_UNIT: Record<BoardPeriod, string> = {
  week: 'na semana',
  month: 'no mês',
  year: 'no ano',
  all: 'no mês',
};

/**
 * Ranking da Home e da tela Ranking (`noma-update-ranking`).
 *
 * Tudo sai do que já está gravado: avaliações (visitas = avaliações pela
 * data da visita), lugares salvos, listas salvas, follows e conquistas.
 * A variação de posição compara com o mesmo ranking no período anterior de
 * mesma duração; em "sempre" não há período anterior e ela vem nula.
 */
@Injectable()
export class RankingBoardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly places: PlacesService,
    private readonly moderation: ModerationService,
  ) {}

  async board(dto: RankingBoardDto, viewerId?: string) {
    const metrics = BOARD_METRICS[dto.type] as readonly string[];
    const metric = dto.metric && metrics.includes(dto.metric) ? dto.metric : metrics[0];

    // "Em alta" em "sempre" não tem sentido: compara o último mês.
    const effective: BoardPeriod = metric === 'trending' && dto.period === 'all' ? 'month' : dto.period;
    const now = Date.now();
    const days = effective === 'all' ? null : PERIOD_DAYS[effective];
    const current: Window = { start: days ? new Date(now - days * DAY) : new Date(0), end: new Date(now) };
    const previous: Window | null = days
      ? { start: new Date(now - 2 * days * DAY), end: current.start }
      : null;

    const users = await this.userScope(dto.friendsOnly, viewerId);
    if (users && 'in' in users && (users.in as string[]).length === 0) {
      return { type: dto.type, metric, period: dto.period, items: [] };
    }

    const score = (w: Window, prev: Window | null) => this.scores(dto.type, metric, w, prev, users);
    const ranked = this.rank(await score(current, previous));
    const top = ranked.slice(0, dto.limit);

    // Variação: posição no mesmo ranking, um período antes.
    let prevPos: Map<string, number> | null = null;
    const comparable = previous && !(dto.type === 'lists' && metric === 'places');
    if (comparable && previous) {
      const before: Window | null = days ? { start: new Date(previous.start.getTime() - days * DAY), end: previous.start } : null;
      const prevRanked = this.rank(await score(previous, before)).slice(0, PREV_DEPTH);
      prevPos = new Map(prevRanked.map((s, i) => [s.id, i + 1]));
    }

    const entities = await this.entities(dto.type, top.map((s) => s.id), viewerId);
    const unit = metric === 'trending' ? TRENDING_UNIT[dto.period] : UNIT[metric];
    const items = top
      .map((s, i) => {
        const entity = entities.get(s.id);
        if (!entity) return null;
        const position = i + 1;
        const before = prevPos?.get(s.id);
        const variation = !prevPos ? null : before == null ? 'new' : before - position;
        return {
          id: s.id,
          position,
          value: metric === 'rated' ? Math.round(s.value * 10) / 10 : Math.round(s.value),
          unit,
          variation,
          ...(dto.type === 'places' ? { place: entity } : dto.type === 'lists' ? { list: entity } : { user: entity }),
        };
      })
      .filter(Boolean)
      .map((it, i) => ({ ...it!, position: i + 1 }));

    return { type: dto.type, metric, period: dto.period, items };
  }

  /** Quem conta: só quem a pessoa segue (e ela), ou todos menos os bloqueados. */
  private async userScope(friendsOnly: boolean, viewerId?: string): Promise<Prisma.StringFilter | undefined> {
    const hidden = await this.moderation.hiddenUserIds(viewerId);
    if (friendsOnly) {
      if (!viewerId) return { in: [] };
      const follows = await this.prisma.userFollow.findMany({
        where: { followerId: viewerId },
        select: { followingId: true },
      });
      const hiddenSet = new Set(hidden);
      return { in: [viewerId, ...follows.map((f) => f.followingId)].filter((id) => !hiddenSet.has(id)) };
    }
    return hidden.length ? { notIn: hidden } : undefined;
  }

  private rank(scores: Score[]): Score[] {
    return scores
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value || b.weight - a.weight || a.id.localeCompare(b.id));
  }

  private async scores(
    type: RankingBoardDto['type'],
    metric: string,
    w: Window,
    prev: Window | null,
    users: Prisma.StringFilter | undefined,
  ): Promise<Score[]> {
    const inWindow = (win: Window) => ({ gte: win.start, lt: win.end });

    if (type === 'places') {
      const reviewWhere = (win: Window): Prisma.ReviewWhereInput => ({
        visitDate: inWindow(win),
        place: showcaseWhere(),
        ...(users ? { userId: users } : {}),
      });
      if (metric === 'visited' || metric === 'trending') {
        const cur = await this.prisma.review.groupBy({ by: ['placeId'], where: reviewWhere(w), _count: { _all: true } });
        if (metric === 'visited') return cur.map((r) => ({ id: r.placeId, value: r._count._all, weight: 0 }));
        return this.growth(
          cur.map((r) => [r.placeId, r._count._all]),
          prev
            ? (await this.prisma.review.groupBy({ by: ['placeId'], where: reviewWhere(prev), _count: { _all: true } })).map(
                (r) => [r.placeId, r._count._all] as [string, number],
              )
            : [],
          users && 'in' in users ? 1 : 2,
        );
      }
      if (metric === 'rated') {
        const rows = await this.prisma.review.groupBy({
          by: ['placeId'],
          where: reviewWhere(w),
          _avg: { overallRating: true },
          _count: { _all: true },
        });
        // Uma avaliação só não faz "mais bem avaliado" — entre amigos, basta uma.
        const min = users && 'in' in users ? 1 : 2;
        return rows
          .filter((r) => r._count._all >= min)
          .map((r) => ({ id: r.placeId, value: r._avg.overallRating ?? 0, weight: r._count._all }));
      }
      // saved
      const rows = await this.prisma.savedPlace.groupBy({
        by: ['placeId'],
        where: {
          createdAt: inWindow(w),
          listType: { in: [SavedListType.want_to_go, SavedListType.favorites] },
          place: showcaseWhere(),
          ...(users ? { userId: users } : {}),
        },
        _count: { _all: true },
      });
      return rows.map((r) => ({ id: r.placeId, value: r._count._all, weight: 0 }));
    }

    if (type === 'lists') {
      const listWhere: Prisma.ListWhereInput = { isPublic: true, ...(users ? { userId: users } : {}) };
      if (metric === 'places') {
        const rows = await this.prisma.listPlace.groupBy({ by: ['listId'], where: { list: listWhere }, _count: { _all: true } });
        return rows.map((r) => ({ id: r.listId, value: r._count._all, weight: 0 }));
      }
      const saves = async (win: Window) =>
        (
          await this.prisma.savedList.groupBy({
            by: ['listId'],
            where: { createdAt: inWindow(win), list: listWhere },
            _count: { _all: true },
          })
        ).map((r) => [r.listId, r._count._all] as [string, number]);
      const cur = await saves(w);
      if (metric === 'saved') return cur.map(([id, n]) => ({ id, value: n, weight: 0 }));
      return this.growth(cur, prev ? await saves(prev) : [], 1);
    }

    // people
    const userIdFilter = users ?? undefined;
    if (metric === 'reviews') {
      const rows = await this.prisma.review.groupBy({
        by: ['userId'],
        where: { createdAt: inWindow(w), ...(userIdFilter ? { userId: userIdFilter } : {}) },
        _count: { _all: true },
      });
      return rows.map((r) => ({ id: r.userId, value: r._count._all, weight: 0 }));
    }
    if (metric === 'followers') {
      const rows = await this.prisma.userFollow.groupBy({
        by: ['followingId'],
        where: { createdAt: inWindow(w), ...(userIdFilter ? { followingId: userIdFilter } : {}) },
        _count: { _all: true },
      });
      return rows.map((r) => ({ id: r.followingId, value: r._count._all, weight: 0 }));
    }
    const rows = await this.prisma.userAchievement.groupBy({
      by: ['userId'],
      where: { isUnlocked: true, unlockedAt: inWindow(w), ...(userIdFilter ? { userId: userIdFilter } : {}) },
      _count: { _all: true },
    });
    return rows.map((r) => ({ id: r.userId, value: r._count._all, weight: 0 }));
  }

  /** Crescimento percentual contra o período anterior. Exige um mínimo no atual. */
  private growth(cur: [string, number][], prev: [string, number][], minCurrent: number): Score[] {
    const before = new Map(prev);
    return cur
      .filter(([, n]) => n >= minCurrent)
      .map(([id, n]) => {
        const p = before.get(id) ?? 0;
        return { id, value: ((n - p) / Math.max(p, 1)) * 100, weight: n };
      });
  }

  private async entities(type: RankingBoardDto['type'], ids: string[], viewerId?: string) {
    const out = new Map<string, Record<string, unknown>>();
    if (ids.length === 0) return out;
    if (type === 'places') {
      const rows = await this.prisma.place.findMany({ where: { id: { in: ids } } });
      for (const p of await this.places.enrich(rows, viewerId, { withPhotos: true })) out.set(p.id as string, p);
    } else if (type === 'lists') {
      const rows = await this.prisma.list.findMany({
        where: { id: { in: ids } },
        include: {
          user: true,
          places: { orderBy: { position: 'asc' }, include: { place: { select: { coverImageUrl: true, coverImageType: true } } } },
          _count: { select: { savedBy: true } },
        },
      });
      for (const l of rows) out.set(l.id, { ...mapList(l), creator: mapUser(l.user) });
    } else {
      const rows = await this.prisma.user.findMany({
        where: { id: { in: ids } },
        include: { _count: { select: { reviews: true, followers: true } } },
      });
      for (const u of rows) {
        // Sem e-mail: o ranking de pessoas é público.
        const { email: _email, ...pub } = mapUser(u, { reviewCount: u._count.reviews, followers: u._count.followers });
        out.set(u.id, pub);
      }
    }
    return out;
  }
}
