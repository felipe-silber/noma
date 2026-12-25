import { Place } from '@/types';
import { apiClient } from '../client';

/** Quantos lugares cabem na seção de favoritos do perfil (o backend impõe o mesmo). */
export const FAVORITES_MAX = 6;

export type CandidateTab = 'saved' | 'visited' | 'suggested';

/** Um lugar que dá para favoritar, com o texto de apoio da aba ("salvo em 12 mar"). */
export type FavoriteCandidate = Place & { hint: string };

export const favoritesService = {
  /** Os favoritos de quem está logado, na ordem do perfil (o 1º é o destaque). */
  list(): Promise<Place[]> {
    return apiClient.get('/favorites');
  },

  /** Favoritos de outro usuário, para o perfil público, na ordem dele. */
  byUser(userId: string): Promise<Place[]> {
    return apiClient.get(`/favorites/user/${userId}`);
  },

  /** Favorita um lugar, no fim da lista. */
  add(placeId: string): Promise<{ favorite: boolean }> {
    return apiClient.post(`/favorites/${placeId}`);
  },

  /** Favorita vários de uma vez (tela "Adicionar favorito"): tudo ou nada, até 6 no total. */
  addMany(placeIds: string[]): Promise<Place[]> {
    return apiClient.post('/favorites', { placeIds });
  },

  remove(placeId: string): Promise<{ favorite: boolean }> {
    return apiClient.delete(`/favorites/${placeId}`);
  },

  /** Recebe TODOS os favoritos atuais na nova ordem. */
  reorder(placeIds: string[]): Promise<Place[]> {
    return apiClient.put('/favorites/order', { placeIds });
  },

  /** Lugares que dá para favoritar (sem os que já são). Com `q`, busca no catálogo todo. */
  candidates(tab: CandidateTab, q?: string): Promise<FavoriteCandidate[]> {
    const query = q?.trim() ? `&q=${encodeURIComponent(q.trim())}` : '';
    return apiClient.get(`/favorites/candidates?tab=${tab}${query}`);
  },
};
