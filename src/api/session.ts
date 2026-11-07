import { currentIdToken, observeAuth } from '@/firebase/auth';

/**
 * A sessão é o ID token do Firebase. O SDK guarda e renova o token sozinho
 * (persistido em AsyncStorage), então aqui só expomos o valor atual para o
 * cliente HTTP e mantemos uma cópia em memória para logs/estado síncrono.
 */
let cachedToken: string | null = null;

observeAuth(async (user) => {
  cachedToken = user ? await user.getIdToken().catch(() => null) : null;
});

/** Último token conhecido (pode estar defasado — prefira `getAuthToken`). */
export function getCachedToken(): string | null {
  return cachedToken;
}

/** Token válido para a próxima requisição; o SDK renova quando necessário. */
export async function getAuthToken(): Promise<string | null> {
  const token = await currentIdToken();
  cachedToken = token;
  return token;
}

/** Compatibilidade: o Firebase restaura a sessão sozinho no boot. */
export async function loadToken(): Promise<string | null> {
  return getAuthToken();
}

export async function clearToken(): Promise<void> {
  cachedToken = null;
}
