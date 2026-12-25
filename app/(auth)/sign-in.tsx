/**
 * Acesso-Entrada: fundo bordô com o "o" mordido, wordmark, frase e as três
 * formas de entrar (Apple, Google, e-mail). Link para criar conta.
 */
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { useAppleSignIn } from '@/firebase/useAppleSignIn';
import { useGoogleSignIn } from '@/firebase/useGoogleSignIn';
import { colors, fonts } from '@/theme';
import { CornerMark, Glass, Icon, Wordmark } from '@/ui';
import { LegalNote } from '@/features/auth/AuthScaffold';
import { styled } from '@/design-system';

export default function EntradaScreen() {
  const insets = useSafeAreaInsets();
  const { signInWithGoogle, signInWithApple } = useApp();
  const [error, setError] = useState('');

  const google = useGoogleSignIn(async (idToken) => {
    try {
      setError('');
      await signInWithGoogle(idToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  });

  const apple = useAppleSignIn(async (idToken, rawNonce, fullName) => {
    setError('');
    await signInWithApple(idToken, rawNonce, fullName);
  });

  const onApple = () =>
    apple.signIn().catch((err) => {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar com a Apple.');
    });

  const onGoogle = () => {
    if (!google.available) {
      Alert.alert(
        'Login com Google',
        'Falta configurar o EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env (veja SETUP.md).',
      );
      return;
    }
    google.signIn();
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CornerMark size={560} right={-200} top={-120} color={colors.brandLight} />
      <View style={[styles.body, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.brand}>
          <Wordmark width={270} color={colors.onBrand} />
          <Text style={styles.tagline}>Onde comer, por quem já provou.</Text>
        </View>

        <View style={styles.actions}>
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          {/* Botão oficial da Apple: as diretrizes restringem forma, texto e
              logotipo. Vem antes do Google (diretriz 4.8). Só no iOS. */}
          {apple.available ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={27}
              style={[styles.apple, apple.pending && styles.dim]}
              onPress={apple.pending ? () => {} : onApple}
            />
          ) : null}

          <Pressable
            onPress={onGoogle}
            disabled={google.pending}
            accessibilityRole="button"
            accessibilityLabel="Continuar com Google"
            style={({ pressed }) => [styles.google, (pressed || google.pending) && styles.dim]}
          >
            <GoogleIcon size={18} />
            <Text style={styles.googleText}>Continuar com Google</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/login')}
            accessibilityRole="button"
            accessibilityLabel="Entrar com e-mail"
            style={({ pressed }) => pressed && styles.dim}
          >
            <Glass variant="clear" radius={27} style={styles.email}>
              <Icon name="mail" size={20} color={colors.white} />
              <Text style={styles.emailText}>Entrar com e-mail</Text>
            </Glass>
          </Pressable>

          <Text style={styles.signup}>
            Novo por aqui?{' '}
            <Text style={styles.signupLink} onPress={() => router.push('/sign-up')} accessibilityRole="link">
              Criar conta
            </Text>
          </Text>
          <LegalNote onBrand />
        </View>
      </View>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.brandDeep, overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 24 },
  brand: { flex: 1, justifyContent: 'center', gap: 22 },
  tagline: {
    maxWidth: 300,
    fontFamily: fonts.headingMedium,
    fontSize: 30,
    lineHeight: 36,
    color: colors.onBrand,
  },
  actions: { gap: 12 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.onBrand, textAlign: 'center' },
  apple: { height: 54, width: '100%' },
  google: {
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.google },
  email: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  emailText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.white },
  signup: { marginTop: 10, textAlign: 'center', fontFamily: fonts.body, fontSize: 15, color: colors.onBrandMuted },
  signupLink: { fontFamily: fonts.bodySemi, color: colors.white, textDecorationLine: 'underline' },
  dim: { opacity: 0.6 },
}));
