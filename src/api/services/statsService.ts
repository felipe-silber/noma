import { UserStats } from '@/types';
import { apiClient } from '../client';

export const statsService = {
  me(): Promise<UserStats> {
    return apiClient.get('/stats/me');
  },
};
