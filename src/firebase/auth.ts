import {
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  revokeAccessToken,
  onIdTokenChanged,
  signInWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from './app';
import { deleteAllUserImages } from './storage';

export { isFirebaseConfigured };

/** Erro com mensagem já traduzida para exibir na tela de login. */
export class AuthError extends Error {}

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Digite um email válido.',
  'auth/invalid-credential': 'Email ou senha incorretos.',
  'auth/wrong-password': 'Email ou senha incorretos.',
  'auth/user-not-found': 'Não encontramos uma conta com esse email.',
  'auth/email-already-in-use': 'Esse email já está cadastrado.',
  'auth/weak-password': 'A senha deve ter ao menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Tente novamente em alguns minutos.',
  'auth/network-request-failed': 'Sem conexão com o servidor de autenticação.',
  'auth/operation-not-allowed': 'Cadastro por email está desativado no Firebase (Authentication → Sign-in method).',
  'auth/missing-password': 'Digite uma senha.',
  'auth/invalid-api-key': 'Chave do Firebase inválida. Confira o .env.',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Chave do Firebase inválida. Confira o .env.',
  'auth/configuration-not-found': 'Firebase Authentication não está ativado neste projeto.',
  'auth/internal-error': 'Erro interno do Firebase. Tente novamente.',
  'auth/requires-recent-login': 'Por segurança, entre de novo antes de apagar a conta.',
};

function toAuthError(err: unknown): AuthError {
  const code = (err as { code?: string })?.code ?? '';
  if (!MESSAGES[code]) console.warn('[auth] erro não mapeado:', code, err);
  return new AuthError(MESSAGES[code] ?? `Não foi possível entrar (${code || 'erro desconhecido'}).`);
}

function requireAuth() {
  const auth = firebaseAuth();
  if (!auth) {
    throw new AuthError(
      'Firebase não configurado. Preencha as chaves EXPO_PUBLIC_FIREBASE_* no .env.',
    );
  }
  return auth;
}

export async function signInWithEmail(email: string, password: string): Promise<FirebaseUser> {
  try {
    const { user } = await signInWithEmailAndPassword(requireAuth(), email, password);
    return user;
  } catch (err) {
    throw err instanceof AuthError ? err : toAuthError(err);
  }
}

/**
 * Envia o email de redefinição de senha.
 *
 * Não distingue email cadastrado de não cadastrado na mensagem de volta: a
 * tela responde a mesma coisa nos dois casos, para a tela de login não
 * virar um jeito de descobrir quem tem conta no app.
 */
export async function sendPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(requireAuth(), email);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    // Conta inexistente não é erro para quem está olhando — ver acima.
    if (code === 'auth/user-not-found') return;
    throw err instanceof AuthError ? err : toAuthError(err);
  }
}

export async function signUpWithEmail(email: string, password: string): Promise<FirebaseUser> {
  try {
    const { user } = await createUserWithEmailAndPassword(requireAuth(), email, password);
    return user;
  } catch (err) {
    throw err instanceof AuthError ? err : toAuthError(err);
  }
}

/** Troca o id_token do Google por uma sessão do Firebase. */
export async function signInWithGoogleIdToken(idToken: string): Promise<FirebaseUser> {
  try {
    const credential = GoogleAuthProvider.credential(idToken);
    const { user } = await signInWithCredential(requireAuth(), credential);
    return user;
  } catch (err) {
    throw err instanceof AuthError ? err : toAuthError(err);
  }
}

/**
 * Troca o token do Sign in with Apple por uma sessão do Firebase.
 *
 * `rawNonce` é o nonce em claro; a Apple recebeu o hash SHA-256 dele. O
 * Firebase confere os dois — é o que impede que um token da Apple
 * interceptado seja reaproveitado em outra sessão.
 */
export async function signInWithAppleIdToken(
  idToken: string,
  rawNonce: string,
): Promise<FirebaseUser> {
  try {
    const credential = new OAuthProvider('apple.com').credential({ idToken, rawNonce });
    const { user } = await signInWithCredential(requireAuth(), credential);
    return user;
  } catch (err) {
    throw err instanceof AuthError ? err : toAuthError(err);
  }
}

/** Como a pessoa entra: decide o que pedir antes de apagar a conta. */
export type SignInProvider = 'password' | 'apple.com' | 'google.com';

export function currentSignInProvider(): SignInProvider | null {
  const user = firebaseAuth()?.currentUser;
  if (!user) return null;
  const ids = user.providerData.map((p) => p.providerId);
  // A Apple primeiro: se a conta tem Apple ligada, a revogação é obrigatória
  // mesmo que outro provedor também esteja vinculado.
  if (ids.includes('apple.com')) return 'apple.com';
  if (ids.includes('google.com')) return 'google.com';
  return 'password';
}

/** A prova de identidade recente que o Firebase pede para apagar a conta. */
/** Todos os provedores ligados à conta (Configurações → Contas conectadas). */
export function linkedProviders(): SignInProvider[] {
  const user = firebaseAuth()?.currentUser;
  if (!user) return [];
  const ids = user.providerData.map((p) => p.providerId);
  return (['apple.com', 'google.com', 'password'] as const).filter((p) => ids.includes(p));
}

export type Reauthentication =
  | { kind: 'password'; password: string }
  | { kind: 'google'; idToken: string }
  | { kind: 'apple'; idToken: string; rawNonce: string; authorizationCode: string };

/**
 * Apaga a credencial do Firebase da pessoa que está logada.
 *
 * O Firebase exige login recente para operações sensíveis. Quando a sessão
 * está velha ele responde `auth/requires-recent-login`, e a saída depende de
 * como a pessoa entra: senha para quem usa email, uma nova passagem pelo
 * Google ou pela Apple para quem usa um deles.
 *
 * **Conta da Apple tem uma etapa a mais, obrigatória.** As diretrizes da
 * App Store exigem que, ao apagar uma conta criada com Sign in with Apple, o
 * app revogue o token junto à Apple — senão a Apple continua listando a noma
 * como app conectado na conta da pessoa. A revogação precisa do
 * `authorizationCode` de um login recente, que é por isso que a conta da
 * Apple sempre passa pela folha da Apple antes de ser apagada.
 *
 * Não lança quando não há usuário logado: a conta já foi apagada no backend e
 * ficar preso aqui deixaria a pessoa sem saída.
 */
export async function deleteFirebaseAccount(reauth?: Reauthentication): Promise<void> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) return;

  try {
    if (reauth?.kind === 'password' && user.email) {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, reauth.password),
      );
    } else if (reauth?.kind === 'google') {
      await reauthenticateWithCredential(user, GoogleAuthProvider.credential(reauth.idToken));
    } else if (reauth?.kind === 'apple') {
      await reauthenticateWithCredential(
        user,
        new OAuthProvider('apple.com').credential({
          idToken: reauth.idToken,
          rawNonce: reauth.rawNonce,
        }),
      );
      await revokeAccessToken(auth, reauth.authorizationCode);
    }
    // As fotos saem antes da credencial: depois de `deleteUser` não há mais
    // identidade para as regras do Storage autorizarem a remoção.
    await deleteAllUserImages(user.uid);
    await deleteUser(user);
  } catch (err) {
    throw toAuthError(err);
  }
}

/** `true` quando o Firebase vai exigir uma prova de identidade recente. */
export function requiresRecentLogin(err: unknown): boolean {
  return err instanceof AuthError && /entre de novo/.test(err.message);
}

export async function signOutFirebase(): Promise<void> {
  const auth = firebaseAuth();
  if (auth) await firebaseSignOut(auth);
}

/** ID token atual (renovado automaticamente pelo SDK). */
export async function currentIdToken(): Promise<string | null> {
  const auth = firebaseAuth();
  const user = auth?.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

/** Observa login/logout/refresh de token. Retorna a função de cancelamento. */
export function observeAuth(callback: (user: FirebaseUser | null) => void): () => void {
  const auth = firebaseAuth();
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onIdTokenChanged(auth, callback);
}

export type { FirebaseUser };
