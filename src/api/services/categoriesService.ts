import { Place } from '@/types';
import { apiClient, Paginated } from '../client';

export interface ApiCategory {
  id: string;
  slug: string;
  label: string;
  name: string;
  emoji: string;
  image: string;
  cuisines: string[];
  categories: string[];
  /** Quantos lugares caem nesta categoria (só vem na listagem). */
  placeCount?: number;
}

export const categoriesService = {
  list(): Promise<ApiCategory[]> {
    return apiClient.get('/categories');
  },

  detail(
    slug: string,
    page = 1,
    limit = 20,
  ): Promise<{ category: ApiCategory; places: Paginated<Place> }> {
    return apiClient.get(`/categories/${slug}`, { page, limit });
  },
};
