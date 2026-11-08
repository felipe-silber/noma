import React, { useState } from 'react';
import {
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
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { Button } from '@/components/Button';
import { ArrowLeftIcon, EyeIcon, EyeOffIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9._]+$/;

const TOTAL_STEPS = 3;

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const { signUp } = useApp();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const back = () => {
    setError('');
    if (step === 1) router.back();
    else setStep((s) => s - 1);
  };

  const next = async () => {
    if (step === 1) {
      if (!EMAIL_RE.test(email.trim())) {
        setError('Digite um email válido.');
        return;
      }
    } else if (step === 2) {
      if (password.length < 6) {
        setError('A senha deve ter ao menos 6 caracteres.');
        return;
      }
    } else if (step === 3) {
      const u = username.trim().toLowerCase().replace(/^@/, '');
      if (u.length < 3) {
        setError('O nome de usuário deve ter ao menos 3 caracteres.');
        return;
      }
      if (!USERNAME_RE.test(u)) {
        setError('Use apenas letras, números, ponto e underline.');
        return;
      }
      setError('');
      setLoading(true);
      try {
        await signUp({ email: email.trim(), password, username: u });
        // Navigation is handled by the auth guard in the root layout.
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
      } finally {
        setLoading(false);
      }
      return;
    }
    setError('');
    setStep((s) => s + 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Tocar fora dos campos fecha o teclado. */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={back} hitSlop={8} style={styles.backBtn}>
          <ArrowLeftIcon size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.stepLabel}>Etapa {step} de {TOTAL_STEPS}</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.body}>
          {step === 1 && (
            <View style={styles.stepBlock}>
              <Text style={styles.title}>Qual é o seu email?</Text>
              <Text style={styles.subtitle}>Usaremos para manter sua conta segura.</Text>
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
                style={[styles.input, !!error && styles.inputError]}
              />
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBlock}>
              <Text style={styles.title}>Crie uma senha</Text>
              <Text style={styles.subtitle}>Use ao menos 6 caracteres.</Text>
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
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepBlock}>
              <Text style={styles.title}>Escolha seu @usuário</Text>
              <Text style={styles.subtitle}>É assim que seus amigos vão te encontrar.</Text>
              <View style={[styles.usernameWrap, !!error && styles.inputError]}>
                <Text style={styles.at}>@</Text>
                <TextInput
                  autoFocus
                  value={username}
                  onChangeText={(t) => {
                    setUsername(t.replace(/\s/g, ''));
                    if (error) setError('');
                  }}
                  placeholder="seunome"
                  placeholderTextColor={colors.textTertiary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.usernameInput}
                />
              </View>
            </View>
          )}

          {!!error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        <View style={styles.footer}>
          <Button
            label={step === TOTAL_STEPS ? 'Criar conta' : 'Continuar'}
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
  usernameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  at: {
    ...typography.body,
    color: colors.textTertiary,
    marginRight: 2,
  },
  usernameInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
    marginTop: spacing.md,
  },
  footer: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
}));
