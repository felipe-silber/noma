import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlaceReportDto } from './dto/create-place-report.dto';
import { Place, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlaceEnrichmentService } from './place-enrichment.service';
import { GooglePlaceLiveService, type LiveGooglePhoto } from './google/google-live.service';
import { UsersService } from '../users/users.service';
import {
  FriendAggregates,
  mapPlace,
  mapReview,
  mapUser,
} from '../common/serializers';
import { buildPaginatedResult } from '../common/dto/pagination.dto';
import { NearbyPlacesDto, PlaceSort, QueryPlacesDto, SearchPlacesDto } from './dto/query-places.dto';
import { ModerationService } from '../moderation/moderation.service';

/** Máximo de lugares por pedido de fotos — uma tela, no máximo. */
const GOOGLE_PHOTO_BATCH = 30;
/** Vínculos novos com o Google por pedido. Grátis, mas cada um custa tempo. */
const LINKS_PER_REQUEST = 10;
/** Quanto um pedido espera pelos vínculos antes de seguir sem eles. */
const LINK_DEADLINE_MS = 2500;

function round2(n: number): number {
  return Number(n.toFixed(2));
}

/** Distância aproximada entre dois pontos (km) — fórmula de Haversine. */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable()
export class PlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly enrichment: PlaceEnrichmentService,
    private readonly googleLive: GooglePlaceLiveService,
    private readonly moderation: ModerationService,
  ) {}

  // --------------------------------------------------------------------------
  // Enriquecimento com dados de amigos (reutilizado por rankings/map)
  // --------------------------------------------------------------------------

  async buildFriendAggregates(
    placeIds: string[],
    viewerId?: string,
  ): Promise<Map<string, FriendAggregates>> {
    const result = new Map<string, FriendAggregates>();
    if (!viewerId || placeIds.length === 0) return result;

    const followingIds = await this.usersService.getFollowingIds(viewerId);
    if (followingIds.length === 0) return result;

    const reviews = await this.prisma.review.findMany({
      where: { placeId: { in: placeIds }, userId: { in: followingIds } },
      select: {
        placeId: true,
        userId: true,
        overallRating: true,
        foodRating: true,
        serviceRating: true,
        atmosphereRating: true,
      },
    });

    const byPlace = new Map<string, typeof reviews>();
    for (const r of reviews) {
      const arr = byPlace.get(r.placeId) ?? [];
      arr.push(r);
      byPlace.set(r.placeId, arr);
    }

    for (const [placeId, rs] of byPlace.entries()) {
      const avg = (key: keyof (typeof rs)[number]) =>
        round2(rs.reduce((s, r) => s + (r[key] as number), 0) / rs.length);
      result.set(placeId, {
        friendsVisitedIds: [...new Set(rs.map((r) => r.userId))],
        friendsOverallRating: avg('overallRating'),
        friendsFoodRating: avg('foodRating'),
        friendsServiceRating: avg('serviceRating'),
        friendsAtmosphereRating: avg('atmosphereRating'),
      });
    }
    return result;
  }

  async enrich(
    places: Place[],
    viewerId?: string,
    options: { withPhotos?: boolean } = {},
  ): Promise<Record<string, unknown>[]> {
    const [friends, photos] = await Promise.all([
      this.buildFriendAggregates(
        places.map((p) => p.id),
        viewerId,
      ),
      /*
       * Foto do Google em card só quando quem chamou pediu, e nunca pelo
       * módulo do mapa — ver `withPhotos` no DTO e o §14.2.
       */
      options.withPhotos
        ? this.googleLive.resolveCardPhotos(places)
        : Promise.resolve(new Map<string, LiveGooglePhoto>()),
    ]);

    return places.map((p) => {
      const mapped = mapPlace(p, friends.get(p.id));
      const photo = photos.get(p.id);
      return photo ? { ...mapped, googlePhoto: photo } : mapped;
    });
  }

  // --------------------------------------------------------------------------
  // Consultas
  // --------------------------------------------------------------------------

  private buildWhere(query: QueryPlacesDto & { q?: string }): Prisma.PlaceWhereInput {
    const where: Prisma.PlaceWhereInput = {};
    if (query.city) where.city = query.city;
    if (query.neighborhood) where.neighborhood = query.neighborhood;
    if (query.category) where.category = query.category as Prisma.PlaceWhereInput['category'];
    if (query.cuisine) where.cuisine = { has: query.cuisine as never };
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { neighborhood: { contains: query.q, mode: 'insensitive' } },
        { city: { contains: query.q, mode: 'insensitive' } },
        { description: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  private buildOrderBy(sort?: PlaceSort): Prisma.PlaceOrderByWithRelationInput {
    switch (sort) {
      case PlaceSort.reviews:
        return { totalReviews: 'desc' };
      case PlaceSort.visits:
        return { totalVisits: 'desc' };
      case PlaceSort.recent:
        return { createdAt: 'desc' };
      case PlaceSort.rating:
      default:
        return { averageOverallRating: 'desc' };
    }
  }

  async findAll(query: QueryPlacesDto, viewerId?: string) {
    const where = this.buildWhere(query);
    const [places, total] = await Promise.all([
      this.prisma.place.findMany({
        where,
        orderBy: this.buildOrderBy(query.sort),
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.place.count({ where }),
    ]);
    const data = await this.enrich(places, viewerId, { withPhotos: query.withPhotos });
    return buildPaginatedResult(data, total, query.page, query.limit);
  }

  /** Registra a sugestão para moderação; o lugar não muda sozinho. */
  async report(placeId: string, userId: string, dto: CreatePlaceReportDto) {
    const place = await this.prisma.place.findUnique({ where: { id: placeId }, select: { id: true } });
    if (!place) throw new NotFoundException('Lugar não encontrado');
    await this.prisma.placeReport.create({
      data: { placeId, userId, type: dto.type, message: dto.message?.trim() || null },
    });
    return { reported: true };
  }

  async search(query: SearchPlacesDto, viewerId?: string) {
    return this.findAll(query, viewerId);
  }

  async nearby(dto: NearbyPlacesDto, viewerId?: string) {
    // Pré-filtro por caixa de coordenadas (usa o índice latitude/longitude) antes
    // do cálculo exato de distância em memória.
    const dLat = dto.radius / 111;
    const dLng = dto.radius / (111 * Math.max(Math.cos((dto.latitude * Math.PI) / 180), 0.01));
    const where: Prisma.PlaceWhereInput = {
      latitude: { gte: dto.latitude - dLat, lte: dto.latitude + dLat },
      longitude: { gte: dto.longitude - dLng, lte: dto.longitude + dLng },
    };
    if (dto.category) where.category = dto.category as Prisma.PlaceWhereInput['category'];
    const all = await this.prisma.place.findMany({ where });

    const withDistance = all
      .map((p) => ({
        place: p,
        distance: haversineKm(dto.latitude, dto.longitude, p.latitude, p.longitude),
      }))
      .filter((x) => x.distance <= dto.radius)
      .sort((a, b) => a.distance - b.distance);

    const total = withDistance.length;
    const pageSlice = withDistance.slice(dto.skip, dto.skip + dto.limit);
    const friends = await this.buildFriendAggregates(
      pageSlice.map((x) => x.place.id),
      viewerId,
    );
    const data = pageSlice.map((x) => ({
      ...mapPlace(x.place, friends.get(x.place.id)),
      distanceKm: round2(x.distance),
    }));
    return buildPaginatedResult(data, total, dto.page, dto.limit);
  }

  /**
   * Fotos do Google para os lugares que o app está mostrando numa tela.
   *
   * O app chama isto depois de desenhar a lista, com os ids dos cards que
   * ficaram sem foto própria — então a tela aparece na hora e as fotos chegam
   * logo em seguida. Vale para qualquer tela SEM mapa; o app não chama a
   * partir do Explorar (§14.2, ver `GooglePhotoPolicy`).
   *
   * Nada é gravado além do `place_id`, que os termos permitem.
   */
  async googlePhotos(ids: string[]): Promise<Record<string, LiveGooglePhoto>> {
    const unique = [...new Set(ids)].slice(0, GOOGLE_PHOTO_BATCH);
    if (unique.length === 0) return {};

    const places = await this.prisma.place.findMany({ where: { id: { in: unique } } });
    const linked = await this.linkMissing(places);
    const photos = await this.googleLive.resolveCardPhotos(linked);
    return Object.fromEntries(photos);
  }

  /**
   * Vincula ao Google os lugares que nunca foram procurados lá.
   *
   * Grátis (Text Search IDs Only) e grava só o `place_id`. Lugar já
   * procurado e não encontrado (`googleMatchedAt` preenchido) não é procurado
   * de novo — cada tela não pode virar uma rodada de buscas inúteis.
   *
   * Com teto e prazo: uma tela com 30 lugares nunca vinculados não pode
   * segurar a resposta. O que não deu tempo fica para a próxima vez.
   */
  private async linkMissing(places: Place[]): Promise<Place[]> {
    const pending = places
      .filter((p) => !p.googlePlaceId && !p.googleMatchedAt)
      .slice(0, LINKS_PER_REQUEST);
    if (pending.length === 0) return places;

    const found = new Map<string, string>();
    await Promise.race([
      Promise.all(
        pending.map(async (place) => {
          const id = await this.enrichment.linkPlaceId(place).catch(() => null);
          if (id) found.set(place.id, id);
        }),
      ),
      new Promise((resolve) => setTimeout(resolve, LINK_DEADLINE_MS).unref?.()),
    ]);

    return places.map((p) => (found.has(p.id) ? { ...p, googlePlaceId: found.get(p.id)! } : p));
  }

  /**
   * Quem a pessoa segue e tem o lugar em Salvos ("quero ir" ou favoritos —
   * listas não contam). Mais recentes primeiro; bloqueios nos dois sentidos.
   */
  private async friendsWhoSaved(placeId: string, viewerId?: string): Promise<string[]> {
    if (!viewerId) return [];
    const [follows, hidden] = await Promise.all([
      this.prisma.userFollow.findMany({ where: { followerId: viewerId }, select: { followingId: true } }),
      this.moderation.hiddenUserIds(viewerId),
    ]);
    const hiddenSet = new Set(hidden);
    const ids = follows.map((f) => f.followingId).filter((u) => !hiddenSet.has(u));
    if (ids.length === 0) return [];
    const rows = await this.prisma.savedPlace.findMany({
      where: { placeId, userId: { in: ids }, listType: { in: ['want_to_go', 'favorites'] } },
      orderBy: { createdAt: 'desc' },
      select: { userId: true },
    });
    return rows.map((r) => r.userId);
  }

  async findOne(id: string, viewerId?: string) {
    const place = await this.prisma.place.findUnique({ where: { id } });
    if (!place) throw new NotFoundException('Lugar não encontrado');
    const [friends, friendsSavedIds] = await Promise.all([
      this.buildFriendAggregates([id], viewerId),
      this.friendsWhoSaved(id, viewerId),
    ]);

    /*
     * Esta é a única tela do app que pode exibir foto do Google, e por duas
     * razões independentes:
     *
     *  - **Conformidade (§14.2).** O app usa Apple Maps. Conteúdo da Places
     *    API não pode ser exibido junto de mapa que não seja do Google — e é
     *    por isso que a página do lugar não tem mais mini-mapa. As telas que
     *    têm mapa (Explorar) só mostram foto própria.
     *  - **Custo.** Place Photos é cobrado por chamada, para sempre. Numa
     *    página aberta de propósito a foto vira produto; num card de lista ela
     *    multiplicaria a fatura pela quantidade de cards na tela.
     *
     * Resolve ao vivo, com prazo, e nunca grava. Fora da Zona Oeste ou com
     * foto própria disponível, nem chega a perguntar.
     */
    const [cover, live] = await Promise.all([
      // Crédito da foto própria, quando a procedência exige um.
      place.coverImageId
        ? this.prisma.placeImage.findUnique({
            where: { id: place.coverImageId },
            select: { attributionText: true, attributionUri: true },
          })
        : Promise.resolve(null),
      this.linkMissing([place]).then(([linked]) => this.googleLive.resolve(linked)),
    ]);

    return {
      ...mapPlace(place, friends.get(id)),
      // Amigos que têm o lugar em Salvos (card "Já foram / Salvaram").
      friendsSavedIds,
      /*
       * A foto do Google entra num campo separado, nunca sobrescrevendo
       * `coverImage`. O app precisa saber de onde veio cada imagem: a do
       * Google exige crédito visível e não pode ser reaproveitada em card,
       * lista ou compartilhamento — a própria pode.
       */
      googlePhoto: live.photo,
      /*
       * Horário do Google, em campo separado de `hours` pelo mesmo motivo da
       * foto: `hours` vem do OpenStreetMap e pode ser guardado; este não
       * pode, e o app precisa saber a diferença para creditar a fonte certa.
       */
      googleHours: live.hours,
      coverAttributionText: cover?.attributionText ?? undefined,
      coverAttributionUri: cover?.attributionUri ?? undefined,
    };
  }

  // --------------------------------------------------------------------------
  // Reviews do lugar
  // --------------------------------------------------------------------------

  async listReviews(placeId: string, viewerId: string | undefined, page: number, limit: number) {
    return this.listReviewsByFilter({ placeId }, viewerId, page, limit);
  }

  async friendsReviews(placeId: string, viewerId: string, page: number, limit: number) {
    const followingIds = await this.usersService.getFollowingIds(viewerId);
    return this.listReviewsByFilter(
      { placeId, userId: { in: followingIds } },
      viewerId,
      page,
      limit,
    );
  }

  async friendsVisited(placeId: string, viewerId: string) {
    const followingIds = await this.usersService.getFollowingIds(viewerId);
    if (followingIds.length === 0) return [];
    const reviews = await this.prisma.review.findMany({
      where: { placeId, userId: { in: followingIds } },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });
    const seen = new Set<string>();
    const users = [];
    for (const r of reviews) {
      if (seen.has(r.userId)) continue;
      seen.add(r.userId);
      users.push(mapUser(r.user));
    }
    return users;
  }

  private async listReviewsByFilter(
    filter: Prisma.ReviewWhereInput,
    viewerId: string | undefined,
    page: number,
    limit: number,
  ) {
    // Quem bloqueou ou foi bloqueado some das avaliações do lugar também.
    const hidden = await this.moderation.hiddenUserIds(viewerId);
    const where: Prisma.ReviewWhereInput = hidden.length
      ? { AND: [filter, { userId: { notIn: hidden } }] }
      : filter;
    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: {
          user: true,
          place: true,
          _count: { select: { likes: true } },
          likes: { where: { userId: viewerId ?? '__none__' }, select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    const data = reviews.map((r) =>
      mapReview({ ...r, likedByMe: r.likes.length > 0 }),
    );
    return buildPaginatedResult(data, total, page, limit);
  }
}
