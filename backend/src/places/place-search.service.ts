import { Inject, Injectable, Logger } from '@nestjs/common';
import { Place, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { haversineKm, PlacesService } from './places.service';
import { PlaceImagesService, CARD_PHOTO_WIDTH } from './place-images.service';
import {
  PLACES_PROVIDER,
  PlacesProvider,
  ExternalPlaceSuggestion,
  PlacesUnavailableError,
} from './google/places-provider';
import { PLACES_METRICS, PlacesTelemetryService } from './google/places-telemetry.service';
import {
  categoryFromGoogle,
  cuisineFromGoogle,
  parseBrazilianAddress,
} from './google/google-mapping';
import { buildAliases, normalizeName } from './normalize';
import { GOOGLE_SOURCED_FIELDS, withFieldSources } from './provenance';
import { hiddenReasonFor } from './closure';
import { mapPlace } from '../common/serializers';
import { searchableWhere } from './showcase';

/**
 * Quantos resultados locais já contam como "achou". Abaixo disso a tela
 * oferece "Ver mais lugares" com mais destaque — mas a consulta ao Google
 * continua acontecendo só quando a pessoa pede.
 */
const ENOUGH_LOCAL_RESULTS = 5;

/** Quantos candidatos externos ganham foto. Veja `enrichSuggestions`. */
const MAX_ENRICHED_SUGGESTIONS = 5;

/** Mínimo de caracteres para qualquer busca externa. */
const MIN_EXTERNAL_QUERY = 3;

/** Resultado do autocomplete externo, já no formato que o app desenha. */
export interface ExternalSuggestionDto {
  externalId: string;
  name: string;
  secondaryText?: string;
  /** Foto do Google, quando o candidato foi enriquecido. `null` = fallback. */
  coverImage: string | null;
  attributionText?: string;
  /** Lugar já existente na noma com esse `place_id` — resolve sem nova chamada. */
  placeId?: string;
}

/**
 * Busca de lugares: catálogo próprio primeiro, Google como cobertura.
 *
 * A regra que organiza tudo neste arquivo é uma só — nenhuma tecla digitada
 * chega ao Google. A tela consulta o catálogo da noma, mostra o que achou, e o
 * Google só entra quando a pessoa pede explicitamente mais resultados ou
 * escolhe um lugar que ainda não existe aqui. Conforme o catálogo cresce, a
 * fração que precisa do Google cai sozinha (veja `local_search_hit_rate`).
 */
@Injectable()
export class PlaceSearchService {
  private readonly logger = new Logger(PlaceSearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
    private readonly images: PlaceImagesService,
    private readonly telemetry: PlacesTelemetryService,
    @Inject(PLACES_PROVIDER) private readonly provider: PlacesProvider,
  ) {}

  // --------------------------------------------------------------------------
  // Busca local
  // --------------------------------------------------------------------------

  /**
   * Busca no catálogo da noma, tolerante a acento e a erro de digitação.
   *
   * Usa `pg_trgm`: "mani" acha "Maní", "tantan" acha "Tan Tan". Se a extensão
   * não estiver instalada, cai para um `contains` simples — a busca fica pior,
   * mas nenhuma tela quebra.
   */
  async searchLocal(
    query: string,
    options: { limit?: number; latitude?: number; longitude?: number } = {},
  ): Promise<Place[]> {
    const term = normalizeName(query);
    if (!term) return [];
    const limit = options.limit ?? 20;

    let places = await this.trigramSearch(term, limit).catch((error) => {
      this.logger.warn(`Busca por trigrama indisponível (${(error as Error).message}); usando contains.`);
      return null;
    });

    if (!places) {
      places = await this.prisma.place.findMany({
        where: {
          ...searchableWhere(),
          OR: [
            { normalizedName: { contains: term } },
            { name: { contains: query, mode: 'insensitive' } },
            { aliases: { has: term } },
          ],
        },
        orderBy: [{ totalReviews: 'desc' }, { averageOverallRating: 'desc' }],
        take: limit,
      });
    }

    // Com coordenada, o que está perto sobe — empatado no nome, o lugar a dois
    // quarteirões é mais útil do que o homônimo em outra cidade.
    if (options.latitude != null && options.longitude != null) {
      places = sortByProximity(places, options.latitude, options.longitude);
    }

    void this.telemetry.increment(PLACES_METRICS.localSearch);
    // Comparado contra o limite pedido, não contra a constante: uma tela que
    // pede 3 resultados e recebe 3 resolveu a busca sozinha. Sem isso ela
    // nunca contaria como acerto e o `local_search_hit_rate` ficaria preso
    // em zero por culpa do tamanho da página, não da qualidade do catálogo.
    if (places.length >= Math.min(limit, ENOUGH_LOCAL_RESULTS)) {
      void this.telemetry.increment(PLACES_METRICS.localSearchHit);
    }
    return places;
  }

  /**
   * Consulta por similaridade de trigramas. Pontua nome e aliases juntos e
   * ordena pelo melhor casamento, com reviews como critério de desempate.
   */
  private async trigramSearch(term: string, limit: number): Promise<Place[]> {
    const like = `%${term}%`;
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT "id",
             GREATEST(
               similarity("normalizedName", ${term}),
               CASE WHEN "normalizedName" LIKE ${like} THEN 0.9 ELSE 0 END,
               COALESCE((SELECT MAX(similarity(a, ${term})) FROM unnest("aliases") a), 0),
               COALESCE((SELECT 0.9 FROM unnest("aliases") a WHERE a LIKE ${like} LIMIT 1), 0)
             ) AS score
        FROM "Place"
       WHERE ("hiddenReason" IS NULL OR "hiddenReason" <> 'closed_permanently')
         AND ("normalizedName" % ${term}
          OR "normalizedName" LIKE ${like}
          OR EXISTS (SELECT 1 FROM unnest("aliases") a WHERE a LIKE ${like} OR a % ${term}))
       ORDER BY score DESC, "totalReviews" DESC, "averageOverallRating" DESC
       LIMIT ${limit}
    `;
    if (rows.length === 0) return [];

    const places = await this.prisma.place.findMany({ where: { id: { in: rows.map((r) => r.id) } } });
    const order = new Map(rows.map((r, i) => [r.id, i]));
    return places.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }

  /** Busca local já serializada, com os agregados de amigos. */
  async search(
    query: string,
    options: { limit?: number; latitude?: number; longitude?: number } = {},
    viewerId?: string,
  ) {
    const places = await this.searchLocal(query, options);
    const data = await this.placesService.enrich(places, viewerId);
    const limit = options.limit ?? 20;
    return {
      data,
      /** Diz à tela se vale a pena oferecer "Ver mais lugares". */
      hasEnoughLocalResults: places.length >= Math.min(limit, ENOUGH_LOCAL_RESULTS),
      externalSearchAvailable: this.provider.enabled,
    };
  }

  // --------------------------------------------------------------------------
  // Busca externa (Google) — só sob demanda
  // --------------------------------------------------------------------------

  /**
   * Candidatos do Google para um termo. Chamada só quando a pessoa pede mais
   * resultados: é a única porta da aplicação para o Autocomplete.
   */
  async searchExternal(
    query: string,
    sessionToken: string,
    options: { latitude?: number; longitude?: number; limit?: number } = {},
  ): Promise<ExternalSuggestionDto[]> {
    if (!this.provider.enabled) return [];
    if (query.trim().length < MIN_EXTERNAL_QUERY) return [];

    const bias =
      options.latitude != null && options.longitude != null
        ? { latitude: options.latitude, longitude: options.longitude }
        : undefined;

    // Google fora do ar não é erro da noma: a tela já mostrou o catálogo
    // próprio e aqui simplesmente não há nada a acrescentar.
    const suggestions = await this.provider
      .autocomplete(query, sessionToken, bias)
      .catch((error) => {
        if (error instanceof PlacesUnavailableError) {
          this.logger.warn(`Autocomplete indisponível: ${error.message}`);
          return [];
        }
        throw error;
      });
    const limited = suggestions.slice(0, options.limit ?? MAX_ENRICHED_SUGGESTIONS);
    return this.enrichSuggestions(limited);
  }

  /**
   * Dá foto aos candidatos externos — e só aos que vão aparecer na tela.
   *
   * Cada foto custa um Place Details (para descobrir `photos[]`) mais um Place
   * Photos. Fazer isso para trinta sugestões porque alguém digitou três letras
   * seria caro e inútil: ninguém olha além dos primeiros. Candidato que já
   * existe na noma nem vai ao Google — reaproveita a capa que já temos.
   */
  private async enrichSuggestions(
    suggestions: ExternalPlaceSuggestion[],
  ): Promise<ExternalSuggestionDto[]> {
    if (suggestions.length === 0) return [];

    const known = await this.prisma.place.findMany({
      where: { googlePlaceId: { in: suggestions.map((s) => s.externalId) } },
    });
    const byExternalId = new Map(known.map((p) => [p.googlePlaceId!, p]));

    return Promise.all(
      suggestions.map(async (suggestion) => {
        const existing = byExternalId.get(suggestion.externalId);
        if (existing) {
          const cover = await this.images.resolveCover(existing);
          return {
            externalId: suggestion.externalId,
            name: existing.name,
            secondaryText: `${existing.neighborhood} · ${existing.city}`.replace(/^ · | · $/g, ''),
            coverImage: cover.url,
            attributionText: cover.attributionText,
            placeId: existing.id,
          };
        }

        // Candidato novo: só aqui vale um Details, e só pelos campos de foto.
        // Falhar a foto de um candidato não pode sumir com a linha inteira —
        // sem foto ele aparece com o fallback, que é um resultado legítimo.
        const details = await this.provider
          .getPlaceDetails(suggestion.externalId)
          .catch(() => null);
        const photo = details?.photos?.[0];
        const media = photo
          ? await this.provider
              .getPlacePhoto(photo.resource, { maxWidthPx: CARD_PHOTO_WIDTH })
              .catch(() => null)
          : null;

        return {
          externalId: suggestion.externalId,
          name: suggestion.name,
          secondaryText: suggestion.secondaryText,
          // `null` é resposta final, não ausência: o app desenha o fallback.
          coverImage: media?.url ?? null,
          attributionText: photo?.attributionText,
        };
      }),
    );
  }

  // --------------------------------------------------------------------------
  // Resolução: candidato externo -> lugar da noma
  // --------------------------------------------------------------------------

  /**
   * Devolve o lugar da noma correspondente a um `place_id` do Google, criando-o
   * se ainda não existir.
   *
   * Duas defesas contra duplicata: a consulta por `googlePlaceId` antes de
   * criar e o índice único no banco. A segunda é a que vale quando duas pessoas
   * escolhem Tan Tan ao mesmo tempo — nesse caso a criação falha com P2002 e
   * nós devolvemos o lugar que o outro acabou de criar.
   */
  async resolveExternalPlace(
    externalId: string,
    sessionToken?: string,
    viewerId?: string,
  ): Promise<Record<string, unknown> | null> {
    const existing = await this.prisma.place.findUnique({ where: { googlePlaceId: externalId } });
    if (existing) return this.serialize(existing, viewerId);

    /*
     * Aqui a falha NÃO pode virar "não encontrado": a pessoa escolheu um lugar
     * que existe, e dizer que ele não existe faria ela desistir. Deixamos o
     * erro subir para a tela poder pedir para tentar de novo.
     */
    const details = await this.provider.getPlaceDetails(externalId, sessionToken);
    if (!details || !details.name) return null;

    const address = parseBrazilianAddress(details.formattedAddress);
    const data: Prisma.PlaceCreateInput = {
      googlePlaceId: details.externalId,
      googleMatchedAt: new Date(),
      name: details.name,
      normalizedName: normalizeName(details.name),
      aliases: buildAliases(details.name),
      category: categoryFromGoogle(details),
      cuisine: cuisineFromGoogle(details),
      address: address.street || details.formattedAddress || '',
      neighborhood: address.neighborhood,
      city: address.city,
      latitude: details.latitude ?? 0,
      longitude: details.longitude ?? 0,
      primaryType: details.primaryType,
      googleTypes: details.types,
      businessStatus: details.businessStatus,
      coverImageType: 'fallback',
      // Se o Google já diz que está fechado, o lugar nasce escondido das
      // vitrines — mas existe, para a review de quem foi lá antes de fechar.
      ...(hiddenReasonFor(details.businessStatus)
        ? { hiddenReason: hiddenReasonFor(details.businessStatus), hiddenAt: new Date() }
        : null),
      // Veio do Google e já foi escolhido por alguém: existe de verdade.
      sourceConfidence: 1,
      // Tudo que descreve este lugar é cache da Places API, e cache vence.
      // Conforme usuários corrigirem campos, a procedência vira `noma_user` e
      // o lugar se emancipa (veja `provenance.ts`).
      fieldSources: withFieldSources({}, GOOGLE_SOURCED_FIELDS, 'google'),
    };

    let place: Place;
    try {
      place = await this.prisma.place.create({ data });
      void this.telemetry.increment(PLACES_METRICS.placeCreatedFromGoogle);
    } catch (error) {
      if ((error as Prisma.PrismaClientKnownRequestError)?.code !== 'P2002') throw error;
      const raced = await this.prisma.place.findUnique({ where: { googlePlaceId: externalId } });
      if (!raced) throw error;
      return this.serialize(raced, viewerId);
    }

    // A foto vem depois da criação, de propósito: o lugar já pode ser usado
    // numa review enquanto a imagem é resolvida, e um erro de foto não impede
    // o cadastro. Sem foto, o lugar nasce em `fallback` e entra na fila.
    const photo = details.photos[0];
    if (photo) {
      await this.images
        .attachGoogleCover(place.id, photo)
        .catch((error) => this.logger.warn(`Foto do Google indisponível: ${(error as Error).message}`));
      place = (await this.prisma.place.findUnique({ where: { id: place.id } })) ?? place;
    }

    return this.serialize(place, viewerId);
  }

  private async serialize(place: Place, viewerId?: string) {
    const friends = await this.placesService.buildFriendAggregates([place.id], viewerId);
    return mapPlace(place, friends.get(place.id));
  }
}

/**
 * Reordena mantendo a relevância textual como base e penalizando o que está
 * longe. Não é uma ordenação por distância: quem digitou "mani" quer o Maní,
 * não a padaria mais perto — mas entre dois casamentos parecidos, o que está do
 * lado ganha.
 */
function sortByProximity(places: Place[], latitude: number, longitude: number): Place[] {
  const penalty = (place: Place) => {
    const km = haversineKm(latitude, longitude, place.latitude, place.longitude);
    if (km <= 5) return 0;
    if (km <= 25) return 2;
    return 5;
  };
  return places
    .map((place, index) => ({ place, score: index + penalty(place) }))
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.place);
}
