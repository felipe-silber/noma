import { useEffect, useState } from 'react';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';

// Fecha a janela do navegador assim que o Google devolve o resultado.
WebBrowser.maybeCompleteAuthSession();

/**
 * Fluxo "Entrar com Google" via expo-auth-session.
 *
 * Precisa dos client IDs OAuth criados no Google Cloud (o Firebase cria o
 * "Web client" automaticamente ao ativar o provedor Google):
 *   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID     — obrigatório (é ele que assina o id_token)
 *   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID     — build iOS
 *   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID — build Android
 *
 * Retorna `promptAsync` para abrir o consentimento e o id_token resultante.
 */
export function useGoogleSignIn(onIdToken: (idToken: string) => void | Promise<void>) {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const [pending, setPending] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (response?.type !== 'success') {
      if (response) setPending(false);
      return;
    }
    const idToken = response.params?.id_token ?? response.authentication?.idToken;
    if (!idToken) {
      setPending(false);
      return;
    }
    Promise.resolve(onIdToken(idToken)).finally(() => setPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  return {
    /** false quando faltam os client IDs no .env. */
    available: !!webClientId && !!request,
    pending,
    signIn: async () => {
      setPending(true);
      const result = await promptAsync();
      if (result?.type !== 'success') setPending(false);
    },
  };
}
