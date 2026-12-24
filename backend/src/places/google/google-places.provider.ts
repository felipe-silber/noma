import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ExternalPhotoRef,
  ExternalPlace,
  ExternalPlaceSuggestion,
  LiveOpeningHours,
  PhotoOptions,
  PlacePhotoResult,
  PlacesProvider,
  PlacesUnavailableError,
} from './places-provider';
import { PLACES_METRICS, PlacesTelemetryService } from './places-telemetry.service';

const BASE_URL = 'https://places.googleapis.com/v1';

/** Tentativas por chamada lógica, e a espera entre elas. */
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 400;

/** Status que valem outra tentativa: todos transitórios. */
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

/**
 * Field masks explícitas.
 *
 * Nunca `*`: no faturamento da Places API (New) o conjunto de campos pedidos é
 * o que define a faixa de preço da chamada. Pedir tudo custa várias vezes mais
 * e traz dados que a noma não mostra.
 */
const AUTOCOMPLETE_FIELDS = [
  'suggestions.placePrediction.placeId',
  'suggestions.placePrediction.structuredFormat',
  'suggestions.placePrediction.types',
].join(',');

const DETAILS_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'primaryType',
  'types',
  'businessStatus',
  'photos',
].join(',');

/**
 * Tipos aceitos no autocomplete. O Google permite no máximo cinco; a lista
 * cobre o essencial de comer e beber sem cortar estabelecimento legítimo.
 */
const DEFAULT_INCLUDED_TYPES = ['restaurant', 'bar', 'cafe', 'bakery', 'night_club'];

/**
 * Field mask do casamento por `place_id`. **Não acrescente nada aqui**: é
 * exatamente `places.id` sozinho que mantém a chamada no SKU gratuito "Text
 * Search IDs Only". Qualquer campo a mais muda a faixa e passa a ser cobrado.
 */
const TEXT_SEARCH_ID_ONLY = 'places.id';

/**
 * Field mask da busca de foto. **Não acrescente nada aqui**: `id,photos` é
 * exatamente o que mantém a chamada no SKU gratuito "Place Details Essentials
 * (IDs Only)". `photos` e `attributions` moram nessa faixa; `displayName`,
 * `primaryType` e `businessStatus` são Pro, e a cobrança segue o campo mais
 * caro da máscara.
 */
const PHOTO_REFS_FIELDS = 'id,photos';

/**
 * Field mask de foto **mais horário**.
 *
 * `regularOpeningHours` é do SKU Place Details Enterprise: $20 por 1.000, com
 * mil grátis por mês. Como a cobrança segue o campo mais caro da máscara,
 * acrescentá-lo transforma a chamada acima — que é gratuita e ilimitada — numa
 * cobrada. A foto vem de carona sem custo adicional, e é por isso que as duas
 * coisas são pedidas juntas.
 *
 * Não acrescente nada aqui sem saber o SKU do campo.
 */
const PHOTO_AND_HOURS_FIELDS = 'id,photos,regularOpeningHours';

/** URL de mídia do Google tem validade; damos uma margem antes dela. */
const PHOTO_URL_TTL_MS = 50 * 60 * 1000;

/** Quanto tempo uma resposta fica em memória antes de valer uma nova chamada. */
const AUTOCOMPLETE_CACHE_MS = 2 * 60 * 1000;
const DETAILS_CACHE_MS = 30 * 60 * 1000;

/**
 * Teto diário de chamadas cobradas. É a trava de último recurso do lado da
 * aplicação: as quotas do Google Cloud protegem a conta, mas só depois que o
 * tráfego saiu daqui. Este contador para antes, e o número é o de um dia ruim
 * normal — não o de um dia de pico. Ajuste por `GOOGLE_PLACES_DAILY_BUDGET`.
 */
const DEFAULT_DAILY_BUDGET = 2000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cliente da Google Places API (New).
 *
 * Três cuidados além do HTTP: field mask explícita (preço), deduplicação de
 * chamadas idênticas em voo (três componentes pedindo o mesmo lugar viram uma
 * requisição) e um cache curto em memória para a mesma tecla digitada duas
 * vezes. Sem credencial configurada, `enabled` é falso e a aplicação segue só
 * com o catálogo próprio.
 */
@Injectable()
export class GooglePlacesProvider implements PlacesProvider {
  private readonly logger = new Logger(GooglePlacesProvider.name);
  private readonly apiKey?: string;
  private readonly languageCode: string;
  private readonly regionCode: string;

  private readonly cache = new Map<string, CacheEntry<unknown>>();
  /** Chamadas em voo, por chave — é o que evita a requisição duplicada. */
  private readonly inFlight = new Map<string, Promise<unknown>>();

  /** Orçamento do dia, em chamadas cobradas. Contado em memória, de propósito:
   *  uma consulta ao banco por chamada cobrada seria cara e lenta. Reinicia com
   *  o processo, então o teto real de uma frota é por instância — as quotas do
   *  Google Cloud continuam sendo a trava dura. */
  private readonly dailyBudget: number;
  private spentToday = 0;
  private budgetDay = utcDay();

  constructor(
    private readonly config: ConfigService,
    private readonly telemetry: PlacesTelemetryService,
  ) {
    this.apiKey = this.config.get<string>('GOOGLE_PLACES_API_KEY')?.trim() || undefined;
    this.languageCode = this.config.get<string>('GOOGLE_PLACES_LANGUAGE') ?? 'pt-BR';
    this.regionCode = this.config.get<string>('GOOGLE_PLACES_REGION') ?? 'BR';
    this.dailyBudget =
      Number(this.config.get<string>('GOOGLE_PLACES_DAILY_BUDGET')) || DEFAULT_DAILY_BUDGET;
    if (!this.apiKey) {
      this.logger.warn(
        'GOOGLE_PLACES_API_KEY não configurada — a busca externa fica desligada.',
      );
    }
  }

  get enabled(): boolean {
    return !!this.apiKey;
  }

  // --------------------------------------------------------------------------
  // Casamento por place_id — gratuito
  // --------------------------------------------------------------------------

  async findPlaceId(
    query: string,
    bias?: { latitude: number; longitude: number; radiusMeters?: number; restrict?: boolean },
  ): Promise<string | null> {
    if (!this.enabled || query.trim().length < 3) return null;

    // A posição entra na chave: "Mercatto Santo Antônio" existe em vários
    // pontos da cidade, e um cache só pelo texto devolvia o mesmo `place_id`
    // para todos durante a janela de cache.
    const where = bias
      ? `${bias.latitude.toFixed(4)},${bias.longitude.toFixed(4)},${bias.radiusMeters ?? 500},${bias.restrict ? 'r' : 'b'}`
      : '-';
    return this.once(`findid:${query.toLowerCase()}:${where}`, DETAILS_CACHE_MS, async () => {
      const body: Record<string, unknown> = {
        textQuery: query,
        languageCode: this.languageCode,
        regionCode: this.regionCode,
        maxResultCount: 1,
      };
      if (bias && bias.restrict) {
        /*
         * RESTRIÇÃO, não preferência: o Google só devolve lugar dentro do
         * retângulo. `locationBias` era só uma sugestão de ordenação, e um
         * homônimo famoso a quilômetros (ou a outra cidade) ganhava do lugar
         * certo — ~13% dos vínculos da Zona Oeste estavam a mais de 500 m, e
         * alguns a centenas de quilômetros. A restrição só aceita retângulo.
         */
        const radius = bias.radiusMeters ?? 350;
        const dLat = radius / 111320;
        const dLng = radius / (111320 * Math.max(Math.cos((bias.latitude * Math.PI) / 180), 0.01));
        body.locationRestriction = {
          rectangle: {
            low: { latitude: bias.latitude - dLat, longitude: bias.longitude - dLng },
            high: { latitude: bias.latitude + dLat, longitude: bias.longitude + dLng },
          },
        };
      } else if (bias) {
        body.locationBias = {
          circle: {
            center: { latitude: bias.latitude, longitude: bias.longitude },
            radius: bias.radiusMeters ?? 500,
          },
        };
      }

      const data = await this.request<{ places?: { id?: string }[] }>(
        `${BASE_URL}/places:searchText`,
        { method: 'POST', fieldMask: TEXT_SEARCH_ID_ONLY, body, free: true },
      );
      return data?.places?.[0]?.id ?? null;
    });
  }

  async getPlaceLocation(
    externalId: string,
  ): Promise<{ latitude: number; longitude: number } | null> {
    if (!this.enabled || !externalId) return null;

    return this.once(`loc:${externalId}`, DETAILS_CACHE_MS, async () => {
      const url = new URL(`${BASE_URL}/places/${encodeURIComponent(externalId)}`);
      const data = await this.request<{ location?: { latitude?: number; longitude?: number } }>(
        url.toString(),
        // `location` sozinha: não acrescente campos, é o que mantém a chamada
        // na faixa barata (Essentials).
        { method: 'GET', fieldMask: 'location' },
      );
      const lat = data?.location?.latitude;
      const lng = data?.location?.longitude;
      if (lat == null || lng == null) return null;
      return { latitude: lat, longitude: lng };
    });
  }

  async searchPlaceIds(
    query: string,
    pageToken?: string,
  ): Promise<{ ids: string[]; nextPageToken?: string }> {
    if (!this.enabled || !query) return { ids: [] };
    const body: Record<string, unknown> = {
      textQuery: query,
      languageCode: this.languageCode,
      regionCode: this.regionCode,
      pageSize: 20,
    };
    if (pageToken) body.pageToken = pageToken;
    const data = await this.request<{ places?: { id?: string }[]; nextPageToken?: string }>(
      `${BASE_URL}/places:searchText`,
      // Não acrescente campos: é o que mantém a chamada gratuita (IDs Only).
      { method: 'POST', fieldMask: 'places.id,nextPageToken', body, free: true },
    );
    return {
      ids: (data?.places ?? []).map((p) => p.id).filter((id): id is string => !!id),
      nextPageToken: data?.nextPageToken,
    };
  }

  async getBusinessStatus(externalId: string): Promise<{ businessStatus?: string } | null> {
    if (!this.enabled || !externalId) return null;
    const url = new URL(`${BASE_URL}/places/${encodeURIComponent(externalId)}`);
    const data = await this.request<{ id?: string; businessStatus?: string }>(url.toString(), {
      method: 'GET',
      // Não acrescente campos: `businessStatus` já é Pro, o resto só encarece.
      fieldMask: 'id,businessStatus',
    });
    if (!data?.id) return null;
    return { businessStatus: data.businessStatus };
  }

  // --------------------------------------------------------------------------
  // Autocomplete
  // --------------------------------------------------------------------------

  async autocomplete(
    query: string,
    sessionToken: string,
    bias?: { latitude: number; longitude: number; radiusMeters?: number },
  ): Promise<ExternalPlaceSuggestion[]> {
    const input = query.trim();
    // A regra dos 3 caracteres também vale aqui, e não só no app: o backend é
    // quem responde pela conta no fim do mês.
    if (!this.enabled || input.length < 3) return [];

    // O session token entra na chave: sessões diferentes são cobranças
    // diferentes e não podem compartilhar resposta.
    const key = `ac:${sessionToken}:${input.toLowerCase()}:${bias ? `${bias.latitude.toFixed(2)},${bias.longitude.toFixed(2)}` : ''}`;

    return this.once(key, AUTOCOMPLETE_CACHE_MS, async () => {
      const body: Record<string, unknown> = {
        input,
        sessionToken,
        languageCode: this.languageCode,
        regionCode: this.regionCode,
        includedPrimaryTypes: DEFAULT_INCLUDED_TYPES,
      };
      if (bias) {
        body.locationBias = {
          circle: {
            center: { latitude: bias.latitude, longitude: bias.longitude },
            radius: bias.radiusMeters ?? 20000,
          },
        };
      }

      const data = await this.request<GoogleAutocompleteResponse>(
        `${BASE_URL}/places:autocomplete`,
        { method: 'POST', fieldMask: AUTOCOMPLETE_FIELDS, body },
      );
      void this.telemetry.increment(PLACES_METRICS.googleAutocomplete);

      return (data?.suggestions ?? [])
        .map((s) => s.placePrediction)
        .filter((p): p is GooglePlacePrediction => !!p?.placeId)
        .map((p) => ({
          externalId: p.placeId,
          name: p.structuredFormat?.mainText?.text ?? p.structuredFormat?.secondaryText?.text ?? '',
          secondaryText: p.structuredFormat?.secondaryText?.text,
          types: p.types,
        }))
        .filter((s) => !!s.name);
    });
  }

  // --------------------------------------------------------------------------
  // Place Details
  // --------------------------------------------------------------------------

  async getPlaceDetails(externalId: string, sessionToken?: string): Promise<ExternalPlace | null> {
    if (!this.enabled || !externalId) return null;

    // Sem o token na chave: o Details de um mesmo lugar devolve a mesma coisa,
    // e é esse compartilhamento que evita três chamadas para o mesmo card.
    return this.once(`details:${externalId}`, DETAILS_CACHE_MS, async () => {
      const url = new URL(`${BASE_URL}/places/${encodeURIComponent(externalId)}`);
      url.searchParams.set('languageCode', this.languageCode);
      url.searchParams.set('regionCode', this.regionCode);
      if (sessionToken) url.searchParams.set('sessionToken', sessionToken);

      const data = await this.request<GooglePlaceDetails>(url.toString(), {
        method: 'GET',
        fieldMask: DETAILS_FIELDS,
      });
      if (!data?.id) return null;
      void this.telemetry.increment(PLACES_METRICS.googlePlaceDetails);

      return {
        externalId: data.id,
        name: data.displayName?.text ?? '',
        formattedAddress: data.formattedAddress,
        latitude: data.location?.latitude,
        longitude: data.location?.longitude,
        primaryType: data.primaryType,
        types: data.types ?? [],
        businessStatus: data.businessStatus,
        photos: (data.photos ?? []).map((photo) => ({
          resource: photo.name,
          width: photo.widthPx,
          height: photo.heightPx,
          attributionText: photo.authorAttributions?.[0]?.displayName,
          attributionUri: photo.authorAttributions?.[0]?.uri,
        })),
      };
    });
  }

  // --------------------------------------------------------------------------
  // Place Photos
  // --------------------------------------------------------------------------

  /**
   * Fotos e horário numa chamada só. Ver o contrato em `places-provider.ts`.
   *
   * `free` segue `options.hours`: sem horário a máscara é `id,photos`, que
   * não é cobrada e por isso não deve consumir o orçamento diário; com
   * horário a chamada é Enterprise e entra na conta como qualquer outra.
   */
  async getPlaceLive(
    externalId: string,
    options: { hours: boolean },
  ): Promise<{ photos: ExternalPhotoRef[]; hours?: LiveOpeningHours } | null> {
    if (!this.enabled || !externalId) return null;

    const mask = options.hours ? PHOTO_AND_HOURS_FIELDS : PHOTO_REFS_FIELDS;

    return this.once(`live:${externalId}:${mask}`, DETAILS_CACHE_MS, async () => {
      const url = new URL(`${BASE_URL}/places/${encodeURIComponent(externalId)}`);
      url.searchParams.set('languageCode', this.languageCode);
      url.searchParams.set('regionCode', this.regionCode);

      const data = await this.request<GooglePlaceDetails>(url.toString(), {
        method: 'GET',
        fieldMask: mask,
        free: !options.hours,
      });
      if (!data) return null;
      void this.telemetry.increment(PLACES_METRICS.googlePlaceDetails);

      const hours = data.regularOpeningHours;
      return {
        photos: (data.photos ?? []).map((photo) => ({
          resource: photo.name,
          width: photo.widthPx,
          height: photo.heightPx,
          attributionText: photo.authorAttributions?.[0]?.displayName,
          attributionUri: photo.authorAttributions?.[0]?.uri,
        })),
        hours:
          hours && hours.weekdayDescriptions?.length
            ? {
                openNow: hours.openNow,
                weekdayDescriptions: hours.weekdayDescriptions,
              }
            : undefined,
      };
    });
  }

  /**
   * Referências de foto de um lugar — a metade gratuita do fluxo de foto.
   *
   * `free: true` porque o SKU é gratuito e sem limite: fazer esta chamada
   * competir com o orçamento diário encolheria o teto das chamadas que
   * realmente custam (o `/media` abaixo).
   */
  async getPlacePhotoRefs(externalId: string): Promise<ExternalPhotoRef[]> {
    if (!this.enabled || !externalId) return [];

    return this.once(`photorefs:${externalId}`, DETAILS_CACHE_MS, async () => {
      const url = new URL(`${BASE_URL}/places/${encodeURIComponent(externalId)}`);
      url.searchParams.set('languageCode', this.languageCode);
      url.searchParams.set('regionCode', this.regionCode);

      const data = await this.request<GooglePlaceDetails>(url.toString(), {
        method: 'GET',
        fieldMask: PHOTO_REFS_FIELDS,
        free: true,
      });
      if (!data?.photos?.length) return [];
      void this.telemetry.increment(PLACES_METRICS.googlePlaceDetails);

      return data.photos.map((photo) => ({
        resource: photo.name,
        width: photo.widthPx,
        height: photo.heightPx,
        attributionText: photo.authorAttributions?.[0]?.displayName,
        attributionUri: photo.authorAttributions?.[0]?.uri,
      }));
    });
  }

  async getPlacePhoto(
    photoResource: string,
    options: PhotoOptions = {},
  ): Promise<PlacePhotoResult | null> {
    if (!this.enabled || !photoResource) return null;
    const maxWidthPx = options.maxWidthPx ?? 800;

    return this.once(`photo:${photoResource}:${maxWidthPx}`, PHOTO_URL_TTL_MS, async () => {
      const url = new URL(`${BASE_URL}/${photoResource}/media`);
      url.searchParams.set('maxWidthPx', String(maxWidthPx));
      if (options.maxHeightPx) url.searchParams.set('maxHeightPx', String(options.maxHeightPx));
      // Sem isso a resposta é um redirect para o binário; queremos a URL para
      // entregar ao app, não os bytes passando pelo nosso servidor.
      url.searchParams.set('skipHttpRedirect', 'true');

      const data = await this.request<GooglePhotoMedia>(url.toString(), { method: 'GET' });
      if (!data?.photoUri) return null;
      void this.telemetry.increment(PLACES_METRICS.googlePlacePhoto);

      return {
        url: data.photoUri,
        expiresAt: new Date(Date.now() + PHOTO_URL_TTL_MS),
      };
    });
  }

  // --------------------------------------------------------------------------
  // Infraestrutura
  // --------------------------------------------------------------------------

  /**
   * Cache curto + deduplicação: a mesma chave em voo devolve a mesma promessa,
   * e a resposta fica em memória pelo TTL. Vale para o custo (uma chamada em
   * vez de N) e para a latência (o segundo pedido não espera a rede de novo).
   */
  private async once<T>(key: string, ttlMs: number, run: () => Promise<T>): Promise<T> {
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      void this.telemetry.increment(PLACES_METRICS.googleCacheHit);
      return cached.value as T;
    }

    const flying = this.inFlight.get(key);
    if (flying) {
      void this.telemetry.increment(PLACES_METRICS.googleCacheHit);
      return flying as Promise<T>;
    }

    // Só sucesso entra no cache: uma falha guardada por 30 minutos
    // transformaria um soluço de um segundo em meia hora de indisponibilidade.
    const promise = run()
      .then((value) => {
        this.cache.set(key, { value, expiresAt: Date.now() + ttlMs });
        this.evictExpired();
        return value;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  /** Limpeza preguiçosa — o cache é pequeno e vive só no processo. */
  private evictExpired(): void {
    if (this.cache.size < 500) return;
    const now = Date.now();
    for (const [key, entry] of this.cache) {
      if (entry.expiresAt <= now) this.cache.delete(key);
    }
  }

  /**
   * Consome uma unidade do orçamento do dia. Devolve `false` quando o teto foi
   * atingido — e aí a chamada simplesmente não acontece: o app continua
   * funcionando com o catálogo próprio, que é o comportamento certo para uma
   * funcionalidade de cobertura.
   */
  private spend(): boolean {
    const today = utcDay();
    if (today !== this.budgetDay) {
      this.budgetDay = today;
      this.spentToday = 0;
    }
    if (this.spentToday >= this.dailyBudget) {
      if (this.spentToday === this.dailyBudget) {
        this.spentToday += 1; // loga uma vez só, não a cada chamada barrada.
        this.logger.error(
          `Teto diário de ${this.dailyBudget} chamadas à Places API atingido. ` +
            'A busca externa fica desligada até amanhã (GOOGLE_PLACES_DAILY_BUDGET).',
        );
      }
      void this.telemetry.increment(PLACES_METRICS.budgetBlocked);
      return false;
    }
    this.spentToday += 1;
    return true;
  }

  /**
   * Uma chamada lógica à Places API, com repetição em falha transitória.
   *
   * O orçamento é consumido uma vez por chamada lógica, não por tentativa:
   * requisição que falhou não é cobrada, e contá-la encolheria o teto sem
   * motivo.
   *
   * Devolve `null` só quando a resposta foi legítima e vazia (ou o orçamento
   * acabou). Falha de comunicação vira `PlacesUnavailableError` — cabe a quem
   * chamou decidir entre degradar (a busca) e tentar de novo depois (o
   * enriquecimento).
   */
  private async request<T>(
    url: string,
    init: { method: 'GET' | 'POST'; fieldMask?: string; body?: unknown; free?: boolean },
  ): Promise<T | null> {
    // Chamada gratuita não consome orçamento — senão o casamento de `place_id`,
    // que é de graça, competiria com as chamadas que realmente custam.
    if (!init.free && !this.spend()) return null;

    const headers: Record<string, string> = {
      'X-Goog-Api-Key': this.apiKey!,
      'Content-Type': 'application/json',
    };
    if (init.fieldMask) headers['X-Goog-FieldMask'] = init.fieldMask;

    let lastStatus: number | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const response = await fetch(url, {
          method: init.method,
          headers,
          body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
          signal: AbortSignal.timeout(8000),
        });

        if (response.ok) return (await response.json()) as T;

        lastStatus = response.status;
        const text = await response.text();
        void this.telemetry.increment(PLACES_METRICS.googleError);

        // 400, 403, 404: a culpa é nossa (máscara, chave, id). Repetir não
        // conserta e só gasta tempo.
        if (!RETRYABLE.has(response.status)) {
          this.logger.warn(`Google Places ${response.status}: ${text.slice(0, 300)}`);
          throw new PlacesUnavailableError(response.status);
        }
        this.logger.warn(
          `Google Places ${response.status} (tentativa ${attempt}/${MAX_ATTEMPTS})`,
        );
      } catch (error) {
        if (error instanceof PlacesUnavailableError) throw error;
        lastStatus = undefined;
        void this.telemetry.increment(PLACES_METRICS.googleError);
        this.logger.warn(
          `Google Places sem resposta (tentativa ${attempt}/${MAX_ATTEMPTS}): ${(error as Error).message}`,
        );
      }

      if (attempt < MAX_ATTEMPTS) {
        // Espera crescente com jitter: num soluço do lado deles, repetir em
        // uníssono de várias conexões é o que transforma blip em queda.
        const wait = RETRY_BASE_MS * 2 ** (attempt - 1) * (0.5 + Math.random());
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
    }

    throw new PlacesUnavailableError(lastStatus);
  }
}

// ----------------------------------------------------------------------------
// Formato cru das respostas do Google — confinado a este arquivo.
// ----------------------------------------------------------------------------

interface GoogleText {
  text?: string;
}

interface GooglePlacePrediction {
  placeId: string;
  types?: string[];
  structuredFormat?: { mainText?: GoogleText; secondaryText?: GoogleText };
}

interface GoogleAutocompleteResponse {
  suggestions?: { placePrediction?: GooglePlacePrediction }[];
}

interface GooglePlaceDetails {
  id?: string;
  displayName?: GoogleText;
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  primaryType?: string;
  types?: string[];
  businessStatus?: string;
  photos?: {
    name: string;
    widthPx?: number;
    heightPx?: number;
    authorAttributions?: { displayName?: string; uri?: string }[];
  }[];
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
}

interface GooglePhotoMedia {
  name?: string;
  photoUri?: string;
}

/** Dia corrente em UTC, como "2026-10-17" — chave do orçamento diário. */
function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}
