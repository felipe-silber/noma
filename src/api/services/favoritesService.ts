import { Place } from '@/types';
import { apiClient } from '../client';

export const favoritesService = {
  list(): Promise<Place[]> {
    return apiClient.get('/favorites');
  },

  /** Favoritos de outro usuário, para o perfil público. */
  byUser(userId: string): Promise<Place[]> {
    return apiClient.get(`/favorites/user/${userId}`);
  },

  add(placeId: string): Promise<{ favorite: boolean }> {
    return apiClient.post(`/favorites/${placeId}`);
  },

  remove(placeId: string): Promise<{ favorite: boolean }> {
    return apiClient.delete(`/favorites/${placeId}`);
  },
};
