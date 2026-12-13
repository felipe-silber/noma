import { User } from '@/types';
import { apiClient } from '../client';
import {
  signInWithEmail,
  signInWithAppleIdToken,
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

  /**
   * Entra com a Apple.
   *
   * A Apple só entrega o nome da pessoa no PRIMEIRO login, e fora do token —
   * o backend, que provisiona a conta a partir do token do Firebase, nunca o
   * veria. Por isso, quando ele vem, o app sincroniza o nome logo em seguida;
   * sem isso o perfil nasceria com o username como nome de exibição.
   */
  async loginWithApple(
    idToken: string,
    rawNonce: string,
    fullName?: string,
  ): Promise<SignedInUser> {
    const account = await signInWithAppleIdToken(idToken, rawNonce);
    const user = await authService.me();
    if (fullName && fullName !== user.name) {
      return { user: await authService.sync({ displayName: fullName }), uid: account.uid };
    }
    return { user, uid: account.uid };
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
