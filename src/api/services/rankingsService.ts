import { FriendRanking, RankingEntry } from '@/types';
import { apiClient, Paginated } from '../client';

export interface RankingQuery {
  locationType?: 'city' | 'neighborhood';
  city?: string;
  neighborhood?: string;
  tab?: 'restaurants' | 'bars' | 'friends';
  category?: string;
  /** Janela de tempo das reviews consideradas (sem valor = desde sempre). */
  period?: 'weekly' | 'monthly' | 'yearly';
  /** Critério de ordenação. */
  metric?: 'rated' | 'visited';
  latitude?: number;
  longitude?: number;
  page?: number;
  limit?: number;
}

export const rankingsService = {
  get(query: RankingQuery = {}): Promise<Paginated<RankingEntry | FriendRanking>> {
    return apiClient.get('/rankings', query as Record<string, string | number>);
  },

  byCategory(categorySlug: string, page = 1, limit = 20): Promise<Paginated<RankingEntry>> {
    return apiClient.get(`/rankings/categories/${categorySlug}`, { page, limit });
  },
};
