import React, { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { Button } from '@/components/Button';
import { ArrowLeftIcon, EyeIcon, EyeOffIcon, GoogleIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { sendPasswordReset } from '@/firebase/auth';
import { useGoogleSignIn } from '@/firebase/useGoogleSignIn';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Etapas do login por email (a tela de boas-vindas é a etapa 0). */
const TOTAL_STEPS = 2;

/**
 * Login em etapas, no mesmo formato do cadastro: a tela de boas-vindas oferece
 * email, Google ou criar conta; o email segue para "Qual é o seu email?" e
 * depois "Digite sua senha", com a barra de progresso no topo.
 */
export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [resetting, setResetting] = useState(false);
  const { signIn, signInWithGoogle } = useApp();
  /** 0 = boas-vindas; 1 = email; 2 = senha. */
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const back = () => {
    setError('');
    setStep((s) => Math.max(0, s - 1));
  };

  const next = async () => {
    if (step === 1) {
      if (!EMAIL_RE.test(email.trim())) {
        setError('Digite um email válido.');
        return;
      }
      setError('');
      setStep(2);
      return;
    }

    if (password.length < 6) {
      setError('A senha deve ter ao menos 6 caracteres.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signIn({ email: email.trim(), password });
      // A navegação é feita pelo guard de auth no layout raiz.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  const google = useGoogleSignIn(async (idToken) => {
    try {
      setError('');
      await signInWithGoogle(idToken);
      // A navegação é feita pelo guard de auth no layout raiz.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar com o Google.');
    }
  });

  const onGooglePress = () => {
    Keyboard.dismiss();
    if (!google.available) {
      Alert.alert(
        'Login com Google',
        'Falta configurar o EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no .env (veja SETUP.md).',
      );
      return;
    }
    google.signIn();
  };

  // No Android, o botão voltar do sistema volta uma etapa (como a seta) em vez
  // de sair da tela de login.
  useEffect(() => {
    if (step === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
    // `back` só usa setters; a inscrição depende apenas da etapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // ---------------- etapa 0: boas-vindas ----------------
  if (step === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.welcome}>
          <View style={styles.brandBlock}>
            <Text style={styles.brand} adjustsFontSizeToFit numberOfLines={1}>noma</Text>
            <Text style={styles.tagline}>Sua próxima refeição memorável começa aqui.</Text>
          </View>

          <View style={styles.actions}>
            {/* Erros do Google aparecem aqui, já que ele não passa pelas etapas. */}
            {!!error && <Text style={styles.welcomeError}>{error}</Text>}

            <Button
              label="Entrar com email"
              onPress={() => {
                setError('');
                setStep(1);
              }}
              fullWidth
            />

            <Pressable
              onPress={onGooglePress}
              disabled={google.pending}
              style={({ pressed }) => [
                styles.googleBtn,
                { opacity: google.pending ? 0.5 : pressed ? 0.7 : 1 },
              ]}
            >
              <GoogleIcon size={18} />
              <Text style={styles.googleText}>
                {google.pending ? 'Conectando…' : 'Continuar com Google'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(auth)/sign-up')}
              style={({ pressed }) => [styles.createLink, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={styles.createText}>
                Não tem conta? <Text style={styles.createTextBold}>Criar conta</Text>
              </Text>
            </Pressable>
          </View>

          <Text style={styles.legal}>
            Ao continuar, você concorda com os Termos e a Política de Privacidade do noma.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---------------- etapas 1 e 2: email e senha ----------------
  /**
   * Redefinir senha.
   *
   * A resposta é a mesma com ou sem conta cadastrada: dizer "esse email
   * não existe" transformaria a tela de login num jeito de descobrir quem
   * tem conta no noma.
   */
  const resetPassword = async () => {
    const target = email.trim();
    if (!target) {
      setError('Volte e informe seu email para redefinir a senha.');
      return;
    }
    setResetting(true);
    setError('');
    try {
      await sendPasswordReset(target);
      Alert.alert(
        'Email enviado',
        `Se existir uma conta com ${target}, o link para criar uma nova senha chega em instantes.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível enviar o email.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Tocar fora dos campos fecha o teclado. */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.flex}>
          <View style={styles.header}>
            <Pressable onPress={back} hitSlop={8} style={styles.backBtn} accessibilityLabel="Voltar">
              <ArrowLeftIcon size={22} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.stepLabel}>Etapa {step} de {TOTAL_STEPS}</Text>
            <View style={styles.backBtn} />
          </View>

          <View
            style={styles.progressTrack}
            onLayout={(e) => {
              const { y, height } = e.nativeEvent.layout;
              setKeyboardOffset(insets.top + y + height);
            }}
          >
            <View style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
          </View>

          {/*
            * `keyboardVerticalOffset` é obrigatório aqui.
            *
            * O KAV não começa no topo da janela — tem o cabeçalho e a barra
            * de progresso acima. Sem informar essa distância ele calcula o
            * espaço livre como se começasse em zero, aplica padding de menos
            * e o botão fica atrás do teclado. `onLayout` mede em vez de
            * chutar, então muda junto com a safe area do aparelho.
            */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={keyboardOffset}
            style={styles.flex}
          >
            <View style={styles.body}>
              {step === 1 && (
                <Animated.View
                  key="step-1"
                  entering={FadeInRight.duration(220)}
                  exiting={FadeOutLeft.duration(160)}
                  style={styles.stepBlock}
                >
                  <Text style={styles.title}>Qual é o seu email?</Text>
                  <Text style={styles.subtitle}>O mesmo que você usou para criar a conta.</Text>
                  <TextInput
                    autoFocus
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (error) setError('');
                    }}
                    placeholder="voce@exemplo.com"
                    placeholderTextColor={colors.textTertiary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onSubmitEditing={next}
                    style={[styles.input, !!error && styles.inputError]}
                  />
                </Animated.View>
              )}

              {step === 2 && (
                <Animated.View
                  key="step-2"
                  entering={FadeInRight.duration(220)}
                  exiting={FadeOutLeft.duration(160)}
                  style={styles.stepBlock}
                >
                  <Text style={styles.title}>Digite sua senha</Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    Entrando como {email.trim()}
                  </Text>
                  <View style={[styles.passwordWrap, !!error && styles.inputError]}>
                    <TextInput
                      autoFocus
                      value={password}
                      onChangeText={(t) => {
                        setPassword(t);
                        if (error) setError('');
                      }}
                      placeholder="••••••••"
                      placeholderTextColor={colors.textTertiary}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password"
                      textContentType="password"
                      returnKeyType="go"
                      onSubmitEditing={next}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={10}
                      style={styles.eyeBtn}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? (
                        <EyeOffIcon size={20} color={colors.textSecondary} />
                      ) : (
                        <EyeIcon size={20} color={colors.textSecondary} />
                      )}
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={resetPassword}
                    disabled={resetting}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.forgot,
                      { opacity: pressed || resetting ? 0.6 : 1 },
                    ]}
                    accessibilityRole="button"
                  >
                    <Text style={styles.forgotText}>
                      {resetting ? 'Enviando…' : 'Esqueci minha senha'}
                    </Text>
                  </Pressable>
                </Animated.View>
              )}

              {!!error && <Text style={styles.errorText}>{error}</Text>}
            </View>

            <View style={styles.footer}>
              <Button
                label={step === TOTAL_STEPS ? 'Entrar' : 'Continuar'}
                onPress={next}
                loading={loading}
                fullWidth
              />
            </View>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },

  // boas-vindas
  welcome: {
    flex: 1,
    paddingHorizontal: layout.screenPaddingH,
  },
  brandBlock: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brand: {
    ...typography.display,
    fontSize: 64,
    color: colors.textPrimary,
    letterSpacing: -2,
    includeFontPadding: false,
    lineHeight: 64,
  },
  tagline: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  actions: {
    gap: spacing.md,
  },
  welcomeError: {
    ...typography.bodySmall,
    color: colors.danger,
    textAlign: 'center',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  googleText: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  createLink: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  createText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  createTextBold: {
    color: colors.accent,
    fontWeight: '400',
  },
  legal: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xl,
  },

  // etapas — mesmo layout do cadastro (sign-up.tsx)
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingH,
    height: 48,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  progressTrack: {
    height: 4,
    marginHorizontal: layout.screenPaddingH,
    borderRadius: 2,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  body: {
    flex: 1,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing['3xl'],
  },
  stepBlock: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    height: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputError: {
    borderColor: colors.danger,
  },
  // Campo de senha com o botão de olho dentro da mesma borda.
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingLeft: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    ...typography.body,
    color: colors.textPrimary,
  },
  eyeBtn: {
    height: '100%',
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    marginTop: spacing.md,
  },
  forgot: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  forgotText: {
    ...typography['body-md'],
    color: colors.primary ?? colors.bordeaux,
  },
  footer: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
}));
