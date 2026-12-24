import { User } from '@/types';
import { apiClient, Paginated } from '../client';

export type ProfileUpdate = Partial<
  Pick<User, 'name' | 'username' | 'bio' | 'avatar' | 'city' | 'preferredCuisines' | 'instagram' | 'tiktok'>
>;

export const profileService = {
  getMe(): Promise<User> {
    return apiClient.get<User>('/users/me');
  },

  updateMe(data: ProfileUpdate): Promise<User> {
    // No servidor as escolhidas se chamam `favoriteCuisines`; no app,
    // `favoriteCuisines` é a lista calculada pelas avaliações.
    const { preferredCuisines, ...rest } = data;
    return apiClient.patch<User>('/users/me', {
      ...rest,
      ...(preferredCuisines ? { favoriteCuisines: preferredCuisines } : {}),
    });
  },

  updateAvatar(avatar: string): Promise<User> {
    return apiClient.patch<User>('/users/me/avatar', { avatar });
  },

  updateUsername(username: string): Promise<User> {
    return apiClient.patch<User>('/users/me/username', { username });
  },

  /**
   * Apaga a conta e todo o conteúdo dela no backend.
   *
   * Devolve o `firebaseUid` para o app apagar também a credencial — o perfil
   * mora aqui, a identidade mora no Firebase, e as duas precisam cair.
   */
  deleteAccount(): Promise<{ deleted: boolean; firebaseUid: string | null }> {
    return apiClient.delete('/users/me');
  },

  getByUsername(username: string): Promise<User & { isFollowing?: boolean }> {
    return apiClient.get(`/users/${username}`);
  },

  /** Aceita username ou id (o backend resolve os dois). */
  /**
   * `blockedByMe` vem quando quem está vendo bloqueou este perfil: o backend
   * devolve só o cartão, sem conteúdo, para a tela oferecer o desbloqueio.
   */
  getByUsernameOrId(
    usernameOrId: string,
  ): Promise<User & { isFollowing?: boolean; blockedByMe?: boolean }> {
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
