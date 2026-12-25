/**
 * Cadastro em 3 passos (Acesso-Cadastro-1/2/3): e-mail → senha → @usuário.
 * Ao criar a conta, a pessoa vai para Acesso-Pronto (`/welcome`).
 */
import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { profileService } from '@/api';
import { useApp } from '@/store/AppContext';
import { markWelcomePending } from '@/store/welcome';
import { colors, fonts } from '@/theme';
import { Field, Icon, PrimaryButton } from '@/ui';
import { AuthScaffold, AuthSwitch, LegalNote } from '@/features/auth/AuthScaffold';
import { styled } from '@/design-system';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

const RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: 'Pelo menos 8 caracteres', test: (p) => p.length >= 8 },
  { label: 'Uma letra maiúscula', test: (p) => /[A-ZÀ-Ý]/.test(p) },
  { label: 'Um número', test: (p) => /\d/.test(p) },
];

type Availability = 'idle' | 'checking' | 'available' | 'taken';

export default function SignUpScreen() {
  const { signUp } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [availability, setAvailability] = useState<Availability>('idle');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = username.trim().toLowerCase().replace(/^@/, '');

  // Disponibilidade do @: GET /users/:username é público; 404 = livre.
  useEffect(() => {
    if (step !== 3 || !USERNAME_RE.test(handle)) {
      setAvailability('idle');
      return;
    }
    setAvailability('checking');
    let alive = true;
    const t = setTimeout(() => {
      profileService
        .getByUsername(handle)
        .then(() => alive && setAvailability('taken'))
        .catch(() => alive && setAvailability('available'));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [handle, step]);

  const back = () => {
    setError('');
    if (step === 1) router.back();
    else setStep((s) => (s - 1) as 1 | 2);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 1) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = async () => {
    if (step === 1) {
      if (!EMAIL_RE.test(email.trim())) return setError('Digite um e-mail válido.');
      setError('');
      return setStep(2);
    }
    if (step === 2) {
      if (!RULES.every((r) => r.test(password))) return setError('A senha precisa cumprir os três requisitos.');
      setError('');
      return setStep(3);
    }
    if (!USERNAME_RE.test(handle)) {
      return setError('Use de 3 a 30 letras minúsculas, números, ponto ou sublinhado.');
    }
    if (availability === 'taken') return setError('Esse nome de usuário já está em uso.');
    setError('');
    setLoading(true);
    try {
      markWelcomePending(handle);
      await signUp({ email: email.trim(), password, username: handle });
    } catch (err) {
      markWelcomePending(null);
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setLoading(false);
    }
  };

  const errorText = error ? (
    <Text style={styles.error} accessibilityLiveRegion="polite">
      {error}
    </Text>
  ) : null;

  if (step === 1) {
    return (
      <AuthScaffold
        step={1}
        onBack={back}
        title="Qual é o seu e-mail?"
        subtitle="Vamos usar para você entrar e recuperar a conta."
        footer={
          <>
            <PrimaryButton label="Continuar" onPress={next} fontSize={16} />
            <AuthSwitch text="Já tem conta?" action="Entrar" onPress={() => router.replace('/login')} />
          </>
        }
      >
        <Field
          label="E-mail"
          placeholder="voce@email.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={next}
          autoFocus
        />
        {errorText}
      </AuthScaffold>
    );
  }

  if (step === 2) {
    return (
      <AuthScaffold
        step={2}
        onBack={back}
        title="Crie uma senha"
        subtitle="Escolha uma senha forte para proteger sua conta."
        footer={<PrimaryButton label="Continuar" onPress={next} fontSize={16} />}
      >
        <Field
          label="Senha"
          placeholder="Crie sua senha"
          password
          value={password}
          onChangeText={setPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={next}
          autoFocus
        />
        <View style={styles.rules}>
          {RULES.map((r) => {
            const ok = r.test(password);
            return (
              <View key={r.label} style={styles.rule} accessibilityLabel={`${r.label}: ${ok ? 'ok' : 'pendente'}`}>
                {ok ? (
                  <Icon name="check" size={16} color={colors.success} strokeWidth={2.4} />
                ) : (
                  <View style={styles.ruleDot} />
                )}
                <Text style={[styles.ruleText, !ok && styles.rulePending]}>{r.label}</Text>
              </View>
            );
          })}
        </View>
        {errorText}
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      step={3}
      onBack={back}
      title="Escolha seu nome de usuário"
      subtitle="É assim que seus amigos vão te encontrar no noma."
      footer={
        <>
          <PrimaryButton label="Criar conta" onPress={next} loading={loading} fontSize={16} />
          <LegalNote prefix="Ao criar a conta, você concorda com os" />
        </>
      }
    >
      <Field
        label="Nome de usuário"
        placeholder="seunome"
        prefix="@"
        value={username}
        onChangeText={(v) => setUsername(v.replace(/\s/g, '').toLowerCase())}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={30}
        returnKeyType="done"
        onSubmitEditing={next}
        autoFocus
        right={
          availability === 'available' ? (
            <View style={styles.avail}>
              <Icon name="check" size={14} color={colors.success} strokeWidth={2.4} />
              <Text style={styles.availText}>Disponível</Text>
            </View>
          ) : availability === 'taken' ? (
            <Text style={[styles.availText, { color: colors.tomato }]}>Em uso</Text>
          ) : null
        }
        hint="Use letras, números, ponto e sublinhado. Dá para mudar depois."
      />
      {errorText}
    </AuthScaffold>
  );
}

const styles = styled(() => ({
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.tomato },
  rules: { gap: 10 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ruleDot: {
    width: 8,
    height: 8,
    marginHorizontal: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.inkFaint,
  },
  ruleText: { fontFamily: fonts.body, fontSize: 14, color: colors.ink },
  rulePending: { color: colors.inkMuted },
  avail: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  availText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.success },
}));
