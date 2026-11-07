/**
 * Contrato de um provedor externo de lugares.
 *
 * A aplicação conversa com esta interface, nunca com o Google direto — assim
 * trocar de provedor (ou desligar o externo) é mexer num módulo só, e nenhum
 * controller/serviço de domínio aprende o formato de resposta de terceiro.
 */

/** Sugestão de autocomplete: o mínimo para desenhar uma linha de resultado. */
export interface ExternalPlaceSuggestion {
  /** Identificador no provedor (`place_id` do Google). */
  externalId: string;
  /** Nome em destaque ("Tan Tan"). */
  name: string;
  /** Linha secundária ("R. Fradique Coutinho, 1376 — Pinheiros"). */
  secondaryText?: string;
  types?: string[];
}

/** Lugar externo já resolvido — o que vira um `Place` da noma. */
export interface ExternalPlace {
  externalId: string;
  name: string;
  formattedAddress?: string;
  latitude?: number;
  longitude?: number;
  primaryType?: string;
  types: string[];
  businessStatus?: string;
  photos: ExternalPhotoRef[];
}

/** Referência a uma foto no provedor — ainda não é uma URL servível. */
export interface ExternalPhotoRef {
  /** Recurso da foto ("places/XXX/photos/YYY"). */
  resource: string;
  width?: number;
  height?: number;
  attributionText?: string;
  attributionUri?: string;
}

export interface PhotoOptions {
  /** Largura máxima pedida — peça o tamanho do card, não o maior possível. */
  maxWidthPx?: number;
  maxHeightPx?: number;
}

export interface PlacePhotoResult {
  url: string;
  /** Quando a URL deixa de valer. O chamador revalida pelo `resource`. */
  expiresAt: Date;
  width?: number;
  height?: number;
}

/**
 * Contrato de erro comum aos métodos abaixo: todos devolvem `null`/`[]` para
 * "perguntei e não há resultado", e lançam `PlacesUnavailableError` para "não
 * consegui perguntar". Quem chama decide entre degradar e tentar de novo.
 */
export interface PlacesProvider {
  /** `true` quando há credencial configurada; `false` desliga o fallback externo. */
  readonly enabled: boolean;

  /**
   * Acha o `place_id` de um estabelecimento que já conhecemos por nome e
   * endereço. É a chamada mais barata da plataforma — Text Search com field
   * mask `places.id` cai no SKU "IDs Only", que é gratuito e sem limite — e é
   * por isso que ela é o motor de cobertura: dá para vincular o catálogo
   * inteiro sem gastar nada.
   */
  findPlaceId(
    query: string,
    bias?: { latitude: number; longitude: number; radiusMeters?: number },
  ): Promise<string | null>;

  /**
   * Só a coordenada de um lugar. Serve para conferir se o candidato devolvido
   * por uma busca por nome é mesmo o estabelecimento certo — o `locationBias`
   * é preferência, não restrição, então sem essa conferência um homônimo do
   * outro lado da cidade entra como se fosse o lugar.
   *
   * Field mask `location` sozinha é a faixa mais barata do Place Details.
   */
  getPlaceLocation(externalId: string): Promise<{ latitude: number; longitude: number } | null>;

  autocomplete(
    query: string,
    sessionToken: string,
    bias?: { latitude: number; longitude: number; radiusMeters?: number },
  ): Promise<ExternalPlaceSuggestion[]>;

  getPlaceDetails(externalId: string, sessionToken?: string): Promise<ExternalPlace | null>;

  getPlacePhoto(photoResource: string, options?: PhotoOptions): Promise<PlacePhotoResult | null>;
}

/**
 * A Places API não respondeu — rede, timeout, 429 ou 5xx — depois das
 * tentativas.
 *
 * Existe como erro separado porque "não consegui perguntar" e "perguntei e não
 * tem" são coisas diferentes, e tratá-las igual causa dano silencioso: um
 * enriquecimento que confunde as duas marca o lugar como "já tentei, não tem
 * foto" e o tira da fila por 30 dias por causa de um soluço de um minuto.
 */
export class PlacesUnavailableError extends Error {
  constructor(public readonly status?: number) {
    super(`Places API indisponível${status ? ` (HTTP ${status})` : ''}`);
    this.name = 'PlacesUnavailableError';
  }
}

export const PLACES_PROVIDER = Symbol('PLACES_PROVIDER');
