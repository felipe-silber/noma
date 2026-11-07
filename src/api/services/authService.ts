import { User } from '@/types';
import { apiClient } from '../client';
import {
  signInWithEmail,
  signInWithGoogleIdToken,
  signOutFirebase,
  signUpWithEmail,
} from '@/firebase/auth';

export interface SyncProfileInput {
  username?: string;
  displayName?: string;
  avatarUrl?: string;
}

/** Perfil do backend + o UID da conta do Firebase que abriu a sessão. */
export interface SignedInUser {
  user: User;
  uid: string;
}

/**
 * Identidade no Firebase Auth, perfil no backend.
 *
 * O fluxo é sempre: autentica no Firebase → o cliente HTTP passa a enviar o ID
 * token → o backend cria/resolve a linha do usuário e devolve o perfil.
 */
export const authService = {
  async login(data: { email: string; password: string }): Promise<SignedInUser> {
    const account = await signInWithEmail(data.email, data.password);
    return { user: await authService.me(), uid: account.uid };
  },

  async register(data: {
    email: string;
    password: string;
    username: string;
  }): Promise<SignedInUser> {
    const account = await signUpWithEmail(data.email, data.password);
    // Grava o username escolhido na conta recém-provisionada.
    const user = await authService.sync({
      username: data.username,
      displayName: data.username,
    });
    return { user, uid: account.uid };
  },

  async loginWithGoogle(idToken: string): Promise<SignedInUser> {
    const account = await signInWithGoogleIdToken(idToken);
    return { user: await authService.me(), uid: account.uid };
  },

  /** Perfil do usuário autenticado (provisiona a conta no primeiro acesso). */
  me(): Promise<User> {
    return apiClient.get<User>('/auth/me');
  },

  sync(input: SyncProfileInput): Promise<User> {
    return apiClient.post<User>('/auth/sync', input);
  },

  async logout(): Promise<void> {
    await signOutFirebase();
  },
};
