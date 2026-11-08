import { AmenityId, Companion, Review } from '@/types';
import { apiClient, Paginated } from '../client';

export interface CreateReviewInput {
  placeId: string;
  overallRating: number;
  foodRating: number;
  serviceRating: number;
  atmosphereRating: number;
  pricePerPerson?: number;
  reviewText?: string;
  visitDate: string;
  companions?: Companion[];
  /** URLs das fotos. */
  photos?: string[];
  /** Comodidades que a pessoa viu no lugar. */
  amenities?: AmenityId[];
  /** Link do TikTok. String vazia remove o que estiver salvo. */
  tiktokUrl?: string;
}

export type UpdateReviewInput = Partial<Omit<CreateReviewInput, 'placeId'>>;

export const reviewsService = {
  create(input: CreateReviewInput): Promise<Review> {
    return apiClient.post('/reviews', input);
  },

  /** Feed de reviews dos amigos (requer autenticação). */
  feed(page = 1, limit = 20): Promise<Paginated<Review>> {
    return apiClient.get('/reviews/feed', { page, limit });
  },

  byUser(userId: string, page = 1, limit = 20): Promise<Paginated<Review>> {
    return apiClient.get(`/reviews/user/${userId}`, { page, limit });
  },

  detail(id: string): Promise<Review> {
    return apiClient.get(`/reviews/${id}`);
  },

  update(id: string, input: UpdateReviewInput): Promise<Review> {
    return apiClient.patch(`/reviews/${id}`, input);
  },

  remove(id: string): Promise<{ deleted: boolean }> {
    return apiClient.delete(`/reviews/${id}`);
  },

  like(id: string): Promise<Review> {
    return apiClient.post(`/reviews/${id}/like`);
  },

  unlike(id: string): Promise<Review> {
    return apiClient.delete(`/reviews/${id}/like`);
  },
};
