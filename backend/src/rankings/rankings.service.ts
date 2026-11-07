import { Injectable, NotFoundException } from '@nestjs/common';
import { Place, PlaceCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { UsersService } from '../users/users.service';
import { mapPlace, mapUser } from '../common/serializers';
import { buildPaginatedResult, PaginationDto } from '../common/dto/pagination.dto';
import {
  RankingLocationType,
  RankingMetric,
  RankingPeriod,
  RankingQueryDto,
  RankingTab,
} from './dto/ranking-query.dto';

const RESTAURANT_CATEGORIES: PlaceCategory[] = [
  PlaceCategory.restaurant,
  PlaceCategory.cafe,
  PlaceCategory.bakery,
  PlaceCategory.rooftop,
];
const BAR_CATEGORIES: PlaceCategory[] = [
  PlaceCategory.bar,
  PlaceCategory.wine_bar,
  PlaceCategory.speakeasy,
];

@Injectable()
export class RankingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
    private readonly usersService: UsersService,
  ) {}

  async getRanking(query: RankingQueryDto, viewerId?: string) {
    if (query.tab === RankingTab.friends) {
      return this.friendsRanking(viewerId, query);
    }
    return this.placesRanking(query, viewerId);
  }

  private async placesRanking(query: RankingQueryDto, viewerId?: string) {
    const where: Prisma.PlaceWhereInput = {};

    if (query.locationType === RankingLocationType.neighborhood && query.neighborhood) {
      // Vale tanto o bairro de exibição (OSM) quanto o distrito oficial.
      where.OR = [
        { neighborhood: { equals: query.neighborhood, mode: 'insensitive' } },
        { district: { equals: query.neighborhood, mode: 'insensitive' } },
      ];
    } else if (query.city) {
      where.city = query.city;
    }

    // O app tem uma aba só de lugares ("Restaurantes"), que inclui os bares.
    // "bars" continua aceito pela API para não quebrar clientes antigos.
    where.category = {
      in:
        query.tab === RankingTab.bars
          ? BAR_CATEGORIES
          : [...RESTAURANT_CATEGORIES, ...BAR_CATEGORIES],
    };

    if (query.category) {
      where.cuisine = { has: query.category as never };
    }

    // Sem período, pagina no banco: com dezenas de milhares de lugares, trazer a
    // tabela para fatiar em memória não escala. O período já vem agregado das
    // reviews (só lugares avaliados na janela), então continua em memória.
    let total: number;
    let pageSlice: Place[];
    if (query.period) {
      const all = await this.placesInPeriod(where, query.period, query.metric);
      total = all.length;
      pageSlice = all.slice(query.skip, query.skip + query.limit);
    } else {
      // Ranking só com lugares avaliados no app: nota zero não é posição.
      const rankedWhere: Prisma.PlaceWhereInput = { ...where, totalReviews: { gt: 0 } };
      [total, pageSlice] = await Promise.all([
        this.prisma.place.count({ where: rankedWhere }),
        this.prisma.place.findMany({
          where: rankedWhere,
          orderBy:
            query.metric === RankingMetric.visited
              ? [{ totalVisits: 'desc' }, { averageOverallRating: 'desc' }]
              : [{ averageOverallRating: 'desc' }, { totalReviews: 'desc' }],
          skip: query.skip,
          take: query.limit,
        }),
      ]);
    }

    // Agregados de amigos só para a página devolvida.
    const friends = await this.placesService.buildFriendAggregates(
      pageSlice.map((p) => p.id),
      viewerId,
    );
    const data = pageSlice.map((place, i) => ({
      rank: query.skip + i + 1,
      place: mapPlace(place, { ...friends.get(place.id), rank: query.skip + i + 1 }),
      averageRating: place.averageOverallRating,
      reviewCount: place.totalReviews,
    }));

    return buildPaginatedResult(data, total, query.page, query.limit);
  }

  /**
   * Ranking restrito a uma janela de tempo: agrega as reviews do período e
   * ordena pela média (melhor avaliados) ou pelo volume (mais visitados).
   * Lugares sem review no período ficam de fora.
   */
  private async placesInPeriod(
    placeWhere: Prisma.PlaceWhereInput,
    period: RankingPeriod,
    metric: RankingMetric = RankingMetric.rated,
  ) {
    const days = period === RankingPeriod.weekly ? 7 : period === RankingPeriod.monthly ? 30 : 365;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const grouped = await this.prisma.review.groupBy({
      by: ['placeId'],
      where: { visitDate: { gte: since }, place: placeWhere },
      _avg: { overallRating: true },
      _count: { _all: true },
    });
    if (grouped.length === 0) return [];

    grouped.sort((a, b) =>
      metric === RankingMetric.visited
        ? b._count._all - a._count._all ||
          (b._avg.overallRating ?? 0) - (a._avg.overallRating ?? 0)
        : (b._avg.overallRating ?? 0) - (a._avg.overallRating ?? 0) ||
          b._count._all - a._count._all,
    );

    const places = await this.prisma.place.findMany({
      where: { id: { in: grouped.map((g) => g.placeId) } },
    });
    const byId = new Map(places.map((p) => [p.id, p]));

    // Devolve na ordem do período, com os agregados da janela sobrescritos.
    return grouped.flatMap((g) => {
      const place = byId.get(g.placeId);
      if (!place) return [];
      return [
        {
          ...place,
          averageOverallRating: Number((g._avg.overallRating ?? 0).toFixed(2)),
          totalReviews: g._count._all,
        },
      ];
    });
  }

  private async friendsRanking(viewerId: string | undefined, query: PaginationDto) {
    if (!viewerId) return buildPaginatedResult([], 0, query.page, query.limit);

    const followingIds = await this.usersService.getFollowingIds(viewerId);
    if (followingIds.length === 0) return buildPaginatedResult([], 0, query.page, query.limit);

    const users = await this.prisma.user.findMany({ where: { id: { in: followingIds } } });

    const enriched = await Promise.all(
      users.map(async (user) => {
        const reviews = await this.prisma.review.findMany({
          where: { userId: user.id },
          select: { overallRating: true, placeId: true },
        });
        const placesVisited = new Set(reviews.map((r) => r.placeId)).size;
        const averageRating =
          reviews.length > 0
            ? Number(
                (reviews.reduce((s, r) => s + r.overallRating, 0) / reviews.length).toFixed(2),
              )
            : 0;
        return {
          user: mapUser(user, { reviewCount: reviews.length, placesVisited, averageRating }),
          reviewCount: reviews.length,
          placesVisited,
          averageRating,
        };
      }),
    );

    enriched.sort((a, b) => b.reviewCount - a.reviewCount || b.averageRating - a.averageRating);

    const total = enriched.length;
    const data = enriched
      .slice(query.skip, query.skip + query.limit)
      .map((entry, i) => ({ rank: query.skip + i + 1, ...entry }));

    return buildPaginatedResult(data, total, query.page, query.limit);
  }

  async byCategory(categorySlug: string, pagination: PaginationDto, viewerId?: string) {
    const category = await this.prisma.category.findUnique({ where: { slug: categorySlug } });
    if (!category) throw new NotFoundException('Categoria não encontrada');

    const where: Prisma.PlaceWhereInput = { OR: [] };
    if (category.cuisines.length) {
      (where.OR as Prisma.PlaceWhereInput[]).push({ cuisine: { hasSome: category.cuisines } });
    }
    if (category.categories.length) {
      (where.OR as Prisma.PlaceWhereInput[]).push({ category: { in: category.categories } });
    }
    if ((where.OR as Prisma.PlaceWhereInput[]).length === 0) delete where.OR;

    const rankedWhere: Prisma.PlaceWhereInput = { ...where, totalReviews: { gt: 0 } };
    const [total, page] = await Promise.all([
      this.prisma.place.count({ where: rankedWhere }),
      this.prisma.place.findMany({
        where: rankedWhere,
        orderBy: { averageOverallRating: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
    ]);
    const friends = await this.placesService.buildFriendAggregates(
      page.map((p) => p.id),
      viewerId,
    );

    const data = page
      .map((place, i) => ({
        rank: pagination.skip + i + 1,
        place: mapPlace(place, { ...friends.get(place.id), rank: pagination.skip + i + 1 }),
        averageRating: place.averageOverallRating,
        reviewCount: place.totalReviews,
      }));

    return buildPaginatedResult(data, total, pagination.page, pagination.limit);
  }
}
