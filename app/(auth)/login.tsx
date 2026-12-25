/** Acesso-Login-Email: e-mail + senha, "Esqueci minha senha", link para cadastro. */
import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import { Field, PrimaryButton, TextLink } from '@/ui';
import { AuthScaffold, AuthSwitch } from '@/features/auth/AuthScaffold';
import { styled } from '@/design-system';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const passRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) {
      setError('Digite um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('Digite sua senha.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signIn({ email: email.trim(), password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold
      title="Que bom te ver de novo"
      subtitle="Entre com seu e-mail."
      footer={
        <>
          <PrimaryButton label="Entrar" onPress={submit} loading={loading} fontSize={16} />
          <AuthSwitch text="Não tem conta?" action="Criar conta" onPress={() => router.replace('/sign-up')} />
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
        onSubmitEditing={() => passRef.current?.focus()}
        autoFocus
      />
      <Field
        ref={passRef}
        label="Senha"
        placeholder="Sua senha"
        password
        value={password}
        onChangeText={setPassword}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <TextLink
        label="Esqueci minha senha"
        onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
        style={styles.forgot}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </AuthScaffold>
  );
}

const styles = styled(() => ({
  forgot: { alignSelf: 'flex-end' },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.tomato },
}));
