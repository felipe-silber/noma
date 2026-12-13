import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  onIdTokenChanged,
  signInWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from './app';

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
  'auth/requires-recent-login': 'Por segurança, entre de novo antes de apagar a conta.',
};

function toAuthError(err: unknown): AuthError {
  const code = (err as { code?: string })?.code ?? '';
  return new AuthError(MESSAGES[code] ?? 'Não foi possível entrar. Tente novamente.');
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
 * Apaga a credencial do Firebase da pessoa que está logada.
 *
 * O Firebase exige login recente para operações sensíveis. Quando a sessão
 * está velha ele responde `auth/requires-recent-login`, e aí a única saída é
 * a pessoa confirmar a senha — por isso `password` é opcional: o app tenta
 * sem, e só pede a senha se o Firebase recusar.
 *
 * Não lança quando não há usuário logado: a conta já foi apagada no backend e
 * ficar preso aqui deixaria a pessoa sem saída.
 */
export async function deleteFirebaseAccount(password?: string): Promise<void> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) return;

  try {
    if (password && user.email) {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
    }
    await deleteUser(user);
  } catch (err) {
    throw toAuthError(err);
  }
}

/** `true` quando o Firebase vai exigir a senha antes de apagar. */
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
