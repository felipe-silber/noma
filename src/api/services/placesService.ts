import { Place, Review, User } from '@/types';
import { apiClient, Paginated } from '../client';

export interface PlacesQuery {
  page?: number;
  limit?: number;
  city?: string;
  neighborhood?: string;
  category?: string;
  cuisine?: string;
  sort?: 'rating' | 'reviews' | 'visits' | 'recent';
}

/**
 * Consulta de listagem — Home, busca, categoria.
 *
 * Tipo separado de `PlacesQuery` de propósito: `withPhotos` não pode existir
 * em `nearby`, que alimenta tela com mapa. O §14.2 dos termos do Google
 * proíbe exibir conteúdo da Places API junto de mapa que não seja do Google,
 * e o app usa Apple Maps no iOS — então a proibição vira erro de tipo, não
 * uma lembrança.
 */
export interface PlaceListQuery extends PlacesQuery {
  /**
   * Pede foto do Google para os primeiros cards.
   *
   * Custa: cada card resolvido é uma chamada de $7/1.000, cobrada de novo a
   * cada janela de cache. O teto por listagem está no backend
   * (`GOOGLE_CARD_PHOTO_LIMIT`).
   */
  withPhotos?: boolean;
}

export type PlaceReportType = 'closed' | 'wrong_info' | 'other';

/** Resposta de `/places/discover` — o catálogo da noma, sem passar pelo Google. */
export interface DiscoverResult {
  data: Place[];
  /**
   * `false` quando o catálogo trouxe pouca coisa: é a deixa para a tela
   * destacar "Ver mais lugares", que é o único caminho até o Google.
   */
  hasEnoughLocalResults: boolean;
  /** `false` quando o backend está sem chave do Google configurada. */
  externalSearchAvailable: boolean;
}

/** Candidato externo (Google) ainda não cadastrado na noma. */
export interface ExternalSuggestion {
  externalId: string;
  name: string;
  secondaryText?: string;
  /** `null` = sem foto no provedor; a tela desenha o fallback da noma. */
  coverImage: string | null;
  attributionText?: string;
  /** Preenchido quando o lugar já existe aqui — seleciona sem nova chamada. */
  placeId?: string;
}

/** Card de "Destaques da semana". */
export interface PlaceHighlight {
  badge: 'top_week' | 'new' | 'trending';
  badgeLabel: string;
  place: Place;
}

export const placesService = {
  highlights(): Promise<PlaceHighlight[]> {
    return apiClient.get('/places/highlights');
  },

  list(query: PlaceListQuery = {}): Promise<Paginated<Place>> {
    return apiClient.get('/places', query as Record<string, string | number | boolean>);
  },

  /**
   * Fotos do Google para um lote de lugares (até 30), por id. Lugares sem
   * foto simplesmente não aparecem no resultado.
   *
   * Nunca chame a partir de uma tela com mapa — ver `GooglePhotoPolicy`.
   */
  googlePhotos(ids: string[]): Promise<Record<string, NonNullable<Place['googlePhoto']>>> {
    return apiClient.get('/places/google-photos', { ids: ids.join(',') });
  },

  search(q: string, query: PlaceListQuery = {}): Promise<Paginated<Place>> {
    return apiClient.get('/places/search', { q, ...query } as Record<
      string,
      string | number | boolean
    >);
  },

  nearby(latitude: number, longitude: number, radius = 5, query: PlacesQuery = {}): Promise<
    Paginated<Place & { distanceKm: number }>
  > {
    return apiClient.get('/places/nearby', {
      latitude,
      longitude,
      radius,
      ...query,
    } as Record<string, string | number>);
  },

  /**
   * Busca no catálogo da noma. É a busca padrão de todas as telas: tolerante a
   * acento e a erro de digitação, e sem nenhum custo de API externa.
   */
  discover(
    q: string,
    options: { limit?: number; latitude?: number; longitude?: number } = {},
    signal?: AbortSignal,
  ): Promise<DiscoverResult> {
    return apiClient.get(
      '/places/discover',
      { q, ...options } as Record<string, string | number>,
      { signal },
    );
  },

  /**
   * Candidatos do Google. Só deve ser chamada quando a pessoa pede mais
   * resultados — veja `useExternalPlaceSearch`, que cuida de debounce, mínimo
   * de caracteres e session token.
   */
  externalAutocomplete(
    q: string,
    sessionToken: string,
    options: { limit?: number; latitude?: number; longitude?: number } = {},
    signal?: AbortSignal,
  ): Promise<ExternalSuggestion[]> {
    return apiClient.get(
      '/places/external/autocomplete',
      { q, sessionToken, ...options } as Record<string, string | number>,
      { signal },
    );
  },

  /**
   * Transforma um candidato do Google em lugar da noma (ou devolve o que já
   * existe). É aqui que o catálogo cresce — e a partir da próxima busca o
   * lugar vem direto do banco, sem Google.
   */
  resolveExternal(externalId: string, sessionToken?: string): Promise<Place> {
    return apiClient.post('/places/external/resolve', { externalId, sessionToken });
  },

  detail(id: string): Promise<Place> {
    return apiClient.get(`/places/${id}`);
  },

  reviews(id: string, page = 1, limit = 20): Promise<Paginated<Review>> {
    return apiClient.get(`/places/${id}/reviews`, { page, limit });
  },

  friendsReviews(id: string, page = 1, limit = 20): Promise<Paginated<Review>> {
    return apiClient.get(`/places/${id}/friends-reviews`, { page, limit });
  },

  friendsVisited(id: string): Promise<User[]> {
    return apiClient.get(`/places/${id}/friends-visited`);
  },

  /** Sugestão de correção ("fechou", "telefone errado"...) para moderação. */
  report(id: string, input: { type: PlaceReportType; message?: string }): Promise<{ reported: boolean }> {
    return apiClient.post(`/places/${id}/reports`, input);
  },
};
