import { Place, PlaceList, SavedList, User } from '@/types';
import { apiClient, Paginated } from '../client';

export interface CreateListInput {
  title: string;
  description?: string;
  coverImage?: string;
  isPublic?: boolean;
  isRanked?: boolean;
  placeIds?: string[];
  /** Dica por lugar; texto vazio apaga. */
  notes?: Record<string, string>;
}

export type UpdateListInput = Partial<CreateListInput>;

export type ListDetail = PlaceList & {
  creator?: User;
  places?: (Place & { note?: string })[];
  likes?: number;
  likedByMe?: boolean;
};
export type RecommendedList = PlaceList & { creator?: User; likes?: number };

export const listsService = {
  create(input: CreateListInput): Promise<PlaceList> {
    return apiClient.post('/lists', input);
  },

  mine(): Promise<PlaceList[]> {
    return apiClient.get('/lists/me');
  },

  /** Listas públicas de outro usuário, para o perfil público. */
  byUser(userId: string): Promise<PlaceList[]> {
    return apiClient.get(`/lists/user/${userId}`);
  },

  /** Listas de outras pessoas que o usuário salvou. */
  saved(): Promise<SavedList[]> {
    return apiClient.get('/lists/saved');
  },

  /** Curte a lista; devolve a lista já com `likes` e `likedByMe` atualizados. */
  like(id: string): Promise<ListDetail> {
    return apiClient.post(`/lists/${id}/like`);
  },

  /** Remove a curtida. */
  unlike(id: string): Promise<ListDetail> {
    return apiClient.delete(`/lists/${id}/like`);
  },

  /** Salva/remove a lista dos salvos; devolve o estado final. */
  toggleSaved(id: string): Promise<{ saved: boolean }> {
    return apiClient.post(`/lists/${id}/save`);
  },

  /** Listas públicas de quem eu sigo, as mais novas primeiro (atividade dos amigos). */
  friends(page = 1, limit = 30): Promise<Paginated<RecommendedList>> {
    return apiClient.get('/lists/friends', { page, limit });
  },

  recommended(page = 1, limit = 20): Promise<Paginated<RecommendedList>> {
    return apiClient.get('/lists/recommended', { page, limit });
  },

  /** Listas públicas por título/descrição. */
  search(q: string, page = 1, limit = 20): Promise<Paginated<RecommendedList>> {
    return apiClient.get('/lists/search', { q, page, limit });
  },

  detail(id: string): Promise<ListDetail> {
    return apiClient.get(`/lists/${id}`);
  },

  update(id: string, input: UpdateListInput): Promise<PlaceList> {
    return apiClient.patch(`/lists/${id}`, input);
  },

  remove(id: string): Promise<{ deleted: boolean }> {
    return apiClient.delete(`/lists/${id}`);
  },

  addPlace(id: string, placeId: string, note?: string): Promise<ListDetail> {
    return apiClient.post(`/lists/${id}/places`, { placeId, note });
  },

  reorder(id: string, placeIds: string[]): Promise<ListDetail> {
    return apiClient.patch(`/lists/${id}/places/reorder`, { placeIds });
  },

  removePlace(id: string, placeId: string): Promise<ListDetail> {
    return apiClient.delete(`/lists/${id}/places/${placeId}`);
  },
};
