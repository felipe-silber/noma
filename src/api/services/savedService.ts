import { Place, SavedListType } from '@/types';
import { apiClient } from '../client';

export interface SavedPlaceWithPlace {
  placeId: string;
  listType: SavedListType;
  savedAt: string;
  place?: Place;
}

export const savedService = {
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
