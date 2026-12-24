import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from './places.service';
import { showcaseWhere } from './showcase';

const DAY = 24 * 60 * 60 * 1000;

export type HighlightBadge = 'top_week' | 'new' | 'trending';

/** Rótulo exibido no card de destaque (Home → "Destaques da semana"). */
const BADGE_LABEL: Record<HighlightBadge, string> = {
  top_week: 'Mais avaliado da semana',
  new: 'Novidade',
  trending: 'Em alta',
};

/** Nota mínima para um lugar entrar como "Novidade" — novidade ruim não é destaque. */
const NEW_MIN_RATING = 4;

/**
 * "Destaques da semana" da Home, calculados a partir das avaliações:
 *
 *  - top_week  mais avaliações nos últimos 7 dias;
 *  - new       primeira avaliação no noma nos últimos 30 dias e nota ≥ 4;
 *  - trending  maior crescimento de avaliações (7 dias vs. os 7 anteriores).
 *
 * Um lugar aparece uma vez só, com o primeiro selo que ganhar, nessa ordem.
 */
@Injectable()
export class PlaceHighlightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly places: PlacesService,
  ) {}

  async highlights(viewerId?: string, limit = 6) {
    const now = Date.now();
    const weekAgo = new Date(now - 7 * DAY);
    const twoWeeksAgo = new Date(now - 14 * DAY);
    const monthAgo = new Date(now - 30 * DAY);
    const visible = showcaseWhere();

    const [thisWeek, lastWeek, firsts] = await Promise.all([
      this.prisma.review.groupBy({
        by: ['placeId'],
        where: { createdAt: { gte: weekAgo }, place: visible },
        _count: { _all: true },
      }),
      this.prisma.review.groupBy({
        by: ['placeId'],
        where: { createdAt: { gte: twoWeeksAgo, lt: weekAgo }, place: visible },
        _count: { _all: true },
      }),
      this.prisma.review.groupBy({
        by: ['placeId'],
        where: { place: visible },
        _min: { createdAt: true },
        having: { createdAt: { _min: { gte: monthAgo } } },
      }),
    ]);

    const prev = new Map(lastWeek.map((r) => [r.placeId, r._count._all]));
    const topWeek = [...thisWeek].sort((a, b) => b._count._all - a._count._all).map((r) => r.placeId);
    const trending = thisWeek
      .map((r) => ({ id: r.placeId, growth: r._count._all - (prev.get(r.placeId) ?? 0) }))
      .filter((r) => r.growth > 0)
      .sort((a, b) => b.growth - a.growth)
      .map((r) => r.id);
    const newIds = firsts.map((r) => r.placeId);

    const candidateIds = [...new Set([...topWeek, ...newIds, ...trending])];
    if (candidateIds.length === 0) return this.fallback(viewerId, limit);

    const rows = await this.prisma.place.findMany({ where: { id: { in: candidateIds } } });
    const byId = new Map(rows.map((p) => [p.id, p]));
    const newest = newIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p && p.averageOverallRating >= NEW_MIN_RATING)
      .sort((a, b) => b.averageOverallRating - a.averageOverallRating)
      .map((p) => p.id);

    const picked: { id: string; badge: HighlightBadge }[] = [];
    const used = new Set<string>();
    const take = (ids: string[], badge: HighlightBadge, max: number) => {
      let n = 0;
      for (const id of ids) {
        if (n >= max || picked.length >= limit) break;
        if (used.has(id) || !byId.has(id)) continue;
        used.add(id);
        picked.push({ id, badge });
        n++;
      }
    };
    // Intercala os selos para o carrossel não virar uma fila de um tipo só.
    take(topWeek, 'top_week', 1);
    take(newest, 'new', 1);
    take(trending, 'trending', 1);
    take(topWeek, 'top_week', limit);
    take(trending, 'trending', limit);
    take(newest, 'new', limit);

    const enriched = await this.places.enrich(
      picked.map((p) => byId.get(p.id)!),
      viewerId,
      { withPhotos: true },
    );
    const data = picked.map((p, i) => ({
      badge: p.badge,
      badgeLabel: BADGE_LABEL[p.badge],
      place: enriched[i],
    }));
    return data.length > 0 ? data : this.fallback(viewerId, limit);
  }

  /**
   * Semana sem avaliações (app novo, cidade parada): mostra os mais bem
   * avaliados com o selo "Em alta" em vez de um carrossel vazio.
   */
  private async fallback(viewerId: string | undefined, limit: number) {
    const rows = await this.prisma.place.findMany({
      where: { ...showcaseWhere(), totalReviews: { gt: 0 } },
      orderBy: [{ averageOverallRating: 'desc' }, { totalReviews: 'desc' }],
      take: limit,
    });
    const enriched = await this.places.enrich(rows, viewerId, { withPhotos: true });
    return enriched.map((place, i) => ({
      badge: (i === 0 ? 'top_week' : 'trending') as HighlightBadge,
      badgeLabel: i === 0 ? 'Mais bem avaliado' : BADGE_LABEL.trending,
      place,
    }));
  }
}
