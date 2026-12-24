import { Place, SavedListType, User } from '@/types';
import { apiClient, Paginated } from '../client';

export interface SavedPlaceWithPlace {
  placeId: string;
  listType: SavedListType;
  savedAt: string;
  place?: Place;
}

/** "[Amigo] salvou [Lugar]" — item do feed de salvos de quem a pessoa segue. */
export interface FriendSave {
  id: string;
  user: User;
  place?: Place;
  listType: SavedListType;
  createdAt: string;
}

export const savedService = {
  friendsFeed(page = 1, limit = 10): Promise<Paginated<FriendSave>> {
    return apiClient.get('/saved-places/friends-feed', { page, limit });
  },

  list(listType?: SavedListType): Promise<SavedPlaceWithPlace[]> {
    return apiClient.get('/saved-places', listType ? { listType } : undefined);
  },

  save(placeId: string, listType?: SavedListType): Promise<{ saved: boolean; listType: SavedListType }> {
    return apiClient.post(`/saved-places/${placeId}`, listType ? { listType } : undefined);
  },

  remove(placeId: string): Promise<{ saved: boolean }> {
    return apiClient.delete(`/saved-places/${placeId}`);
  },
};
