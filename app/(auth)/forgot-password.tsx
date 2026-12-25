/** Acesso-Esqueci-Senha: envia o link de redefinição pelo Firebase. */
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { sendPasswordReset } from '@/firebase/auth';
import { colors, fonts } from '@/theme';
import { Field, PrimaryButton } from '@/ui';
import { AuthScaffold } from '@/features/auth/AuthScaffold';
import { styled } from '@/design-system';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (sent) {
      router.back();
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setError('Digite um e-mail válido.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScaffold
      title="Esqueceu a senha?"
      subtitle="Digite o e-mail da sua conta. Vamos enviar um link para você criar uma senha nova."
      footer={<PrimaryButton label={sent ? 'Voltar para o login' : 'Enviar link'} onPress={submit} loading={loading} fontSize={16} />}
    >
      <Field
        label="E-mail"
        placeholder="voce@email.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setSent(false);
        }}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={submit}
        autoFocus={!params.email}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {sent ? (
        <Text style={styles.sent} accessibilityLiveRegion="polite">
          Se houver uma conta com esse e-mail, o link chega em alguns minutos. Confira também o spam.
        </Text>
      ) : null}
    </AuthScaffold>
  );
}

const styles = styled(() => ({
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.tomato },
  sent: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.success },
}));
