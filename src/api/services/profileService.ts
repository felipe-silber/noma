import { User } from '@/types';
import { apiClient, Paginated } from '../client';

export const profileService = {
  getMe(): Promise<User> {
    return apiClient.get<User>('/users/me');
  },

  updateMe(data: Partial<Pick<User, 'name' | 'username' | 'bio' | 'avatar' | 'city'>>): Promise<User> {
    return apiClient.patch<User>('/users/me', data);
  },

  updateAvatar(avatar: string): Promise<User> {
    return apiClient.patch<User>('/users/me/avatar', { avatar });
  },

  updateUsername(username: string): Promise<User> {
    return apiClient.patch<User>('/users/me/username', { username });
  },

  getByUsername(username: string): Promise<User & { isFollowing?: boolean }> {
    return apiClient.get(`/users/${username}`);
  },

  /** Aceita username ou id (o backend resolve os dois). */
  getByUsernameOrId(usernameOrId: string): Promise<User & { isFollowing?: boolean }> {
    return apiClient.get(`/users/${usernameOrId}`);
  },

  /** Usuários por @ ou nome. */
  search(q: string, page = 1, limit = 20): Promise<Paginated<User>> {
    return apiClient.get('/users/search', { q, page, limit });
  },

  followers(userId: string, page = 1, limit = 20): Promise<Paginated<User>> {
    return apiClient.get(`/users/${userId}/followers`, { page, limit });
  },

  following(userId: string, page = 1, limit = 20): Promise<Paginated<User>> {
    return apiClient.get(`/users/${userId}/following`, { page, limit });
  },

  follow(userId: string): Promise<{ following: boolean }> {
    return apiClient.post(`/users/${userId}/follow`);
  },

  unfollow(userId: string): Promise<{ following: boolean }> {
    return apiClient.delete(`/users/${userId}/follow`);
  },
};
