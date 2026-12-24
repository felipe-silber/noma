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

/**
 * Horário de funcionamento vindo do Google, como ele entrega.
 *
 * Nada é reinterpretado aqui de propósito: `openNow` já vem calculado no fuso
 * do estabelecimento e `weekdayDescriptions` já vem em pt-BR. Qualquer conta
 * nossa em cima disso seria uma segunda fonte de verdade — e provavelmente
 * errada, como provou o parser de string que não lia o próprio formato que o
 * importador do OSM gravava.
 *
 * Não pode ser gravado: é conteúdo da Places API fora da lista do §3 dos
 * termos. Ver `photo-policy.ts`.
 */
export interface LiveOpeningHours {
  /** Calculado pelo Google no momento da chamada. */
  openNow?: boolean;
  /** Uma linha por dia, já em português, começando na segunda. */
  weekdayDescriptions: string[];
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
    bias?: { latitude: number; longitude: number; radiusMeters?: number; restrict?: boolean },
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

  /**
   * Só o `businessStatus` de um lugar — para a varredura de fechados.
   *
   * Field mask `id,businessStatus`: é do SKU Place Details Pro (pago), mas é a
   * máscara mais enxuta possível para essa pergunta. `null` quando o Google
   * não conhece mais o `place_id`; o status em si não é gravado (ver
   * `closure.ts`).
   */
  getBusinessStatus(externalId: string): Promise<{ businessStatus?: string } | null>;

  /**
   * Descoberta: só os `place_id` que uma busca de texto devolve, com paginação.
   *
   * Field mask `places.id,nextPageToken` mantém a chamada no SKU gratuito
   * "Text Search IDs Only" — **não acrescente campo**. Nome, local e status dos
   * candidatos novos se pagam depois, um a um (`getPlaceDetails`), só para o
   * que o catálogo ainda não tem.
   */
  searchPlaceIds(query: string, pageToken?: string): Promise<{ ids: string[]; nextPageToken?: string }>;

  autocomplete(
    query: string,
    sessionToken: string,
    bias?: { latitude: number; longitude: number; radiusMeters?: number },
  ): Promise<ExternalPlaceSuggestion[]>;

  getPlaceDetails(externalId: string, sessionToken?: string): Promise<ExternalPlace | null>;

  /**
   * Só as referências de foto de um lugar, com a atribuição de autor que o
   * Google exige exibir.
   *
   * Field mask `id,photos` sozinha mantém a chamada no SKU "Place Details
   * Essentials (IDs Only)", que é gratuito e sem limite. **Não acrescente
   * campo aqui**: `displayName`, `primaryType` e `businessStatus` são do SKU
   * Pro, e o Google cobra pela faixa mais cara da máscara — um campo a mais
   * transforma uma chamada gratuita numa cobrada.
   *
   * O resultado não pode ser gravado: é conteúdo da Places API que não está na
   * lista do §3 dos termos. Veja `photo-policy.ts`.
   */
  getPlacePhotoRefs(externalId: string): Promise<ExternalPhotoRef[]>;

  /**
   * Fotos e horário de funcionamento numa chamada só.
   *
   * Uma chamada e não duas porque a cobrança do Google segue o campo mais
   * caro da field mask: pedir foto e horário separadamente custa o mesmo que
   * pedir os dois juntos, e gasta uma ida à rede a mais.
   *
   * **Atenção ao custo.** Com `hours: true` a máscara passa a incluir
   * `regularOpeningHours`, que é do SKU Place Details Enterprise — $20 por
   * 1.000, contra os $0 de `id,photos` sozinho. Só peça horário quando ele
   * vai de fato aparecer na tela.
   *
   * Nada do resultado pode ser gravado.
   */
  getPlaceLive(
    externalId: string,
    options: { hours: boolean },
  ): Promise<{ photos: ExternalPhotoRef[]; hours?: LiveOpeningHours } | null>;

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
