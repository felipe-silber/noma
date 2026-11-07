import { Achievement } from '@/types';
import { apiClient } from '../client';

export const achievementsService = {
  /** Conquistas do usuário autenticado, com progresso real. */
  me(): Promise<Achievement[]> {
    return apiClient.get('/achievements/me');
  },

  /** Conquistas de outro usuário, para o perfil público. */
  byUser(userId: string): Promise<Achievement[]> {
    return apiClient.get(`/achievements/user/${userId}`);
  },

  /** Catálogo público: todas as conquistas possíveis, com progresso zerado. */
  catalog(): Promise<Achievement[]> {
    return apiClient.get('/achievements', undefined, { auth: false });
  },
};
