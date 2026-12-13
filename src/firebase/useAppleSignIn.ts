import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

/**
 * Sign in with Apple.
 *
 * Existe por exigência da diretriz 4.8 da App Store: app que oferece login
 * com um provedor de terceiros (aqui, o Google) precisa oferecer também uma
 * opção de login que preserve a privacidade — na prática, o da Apple. Sem
 * ele a submissão é recusada.
 *
 * Só existe no iOS. No Android `available` fica `false` e a tela não mostra
 * o botão — a exigência é da App Store, não do Google Play.
 */
export function useAppleSignIn(
  onToken: (idToken: string, rawNonce: string, fullName?: string) => Promise<void>,
) {
  const [available, setAvailable] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync()
      .then(setAvailable)
      .catch(() => setAvailable(false));
  }, []);

  const signIn = async () => {
    setPending(true);
    try {
      const credential = await requestAppleCredential();
      if (!credential) return;
      await onToken(credential.idToken, credential.rawNonce, credential.fullName);
    } finally {
      setPending(false);
    }
  };

  return { available, pending, signIn };
}

export interface AppleCredential {
  idToken: string;
  rawNonce: string;
  /** Necessário para revogar o token ao apagar a conta. */
  authorizationCode: string;
  /** Só vem no primeiro login com a Apple; depois é `undefined`. */
  fullName?: string;
}

/**
 * Abre a folha da Apple e devolve a credencial — ou `null` se a pessoa
 * fechou a folha, que não é erro: ela desistiu, e só.
 *
 * Usada no login e na exclusão de conta: apagar uma conta da Apple exige uma
 * passagem recente pela folha, porque é ela que entrega o `authorizationCode`
 * com que o token é revogado.
 */
export async function requestAppleCredential(): Promise<AppleCredential | null> {
  /*
   * O nonce amarra o token da Apple a esta tentativa: a Apple recebe o hash,
   * o Firebase recebe o valor em claro e confere os dois. Sem ele, um token
   * interceptado poderia ser reaproveitado.
   */
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken || !credential.authorizationCode) {
      throw new Error('A Apple não devolveu o token de login.');
    }

    const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(' ')
      .trim();

    return {
      idToken: credential.identityToken,
      rawNonce,
      authorizationCode: credential.authorizationCode,
      fullName: fullName || undefined,
    };
  } catch (err) {
    if ((err as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return null;
    throw err;
  }
}
