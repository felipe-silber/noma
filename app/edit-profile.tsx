import React, { useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { Button } from '@/components/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import { isUsernameTaken } from '@/data/users';

const USERNAME_RE = /^[a-zA-Z0-9_.]+$/;

function validate(username: string, currentUsername: string, userId: string): string | null {
  const value = username.trim();
  if (!value) return 'O username não pode ficar vazio.';
  if (/\s/.test(username)) return 'O username não pode conter espaços.';
  if (!USERNAME_RE.test(value)) return 'Use apenas letras, números, ponto ou underline.';
  if (value.length < 3) return 'O username deve ter ao menos 3 caracteres.';
  if (value.toLowerCase() === currentUsername.toLowerCase()) return null;
  if (isUsernameTaken(value, userId)) return 'Esse username já está em uso.';
  return null;
}

export default function EditProfileScreen() {
  const { user, updateProfile } = useApp();
  const toast = useToast();
  const [username, setUsername] = useState(user.username);
  const [error, setError] = useState<string | null>(null);

  const onChange = (text: string) => {
    setUsername(text);
    if (error) setError(null);
  };

  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    Keyboard.dismiss();
    const err = validate(username, user.username, user.id);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ username: username.trim() });
      toast.showSuccess('Perfil atualizado');
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  const unchanged = username.trim() === user.username;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Editar perfil" />
      <View style={styles.body}>
        <Text style={styles.label}>Username atual</Text>
        <Text style={styles.current}>@{user.username}</Text>

        <Text style={[styles.label, { marginTop: spacing.xl }]}>Novo username</Text>
        <View style={[styles.inputWrap, error && styles.inputWrapError]}>
          <Text style={styles.at}>@</Text>
          <TextInput
            value={username}
            onChangeText={onChange}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="seu_username"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
          />
        </View>
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <Text style={styles.help}>Letras, números, ponto ou underline. Mínimo 3 caracteres.</Text>
        )}

        <Button
          label="Salvar"
          fullWidth
          disabled={unchanged}
          loading={saving}
          onPress={onSave}
          style={{ marginTop: spacing.xl }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
  },
  label: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  current: {
    ...typography.h2,
    fontSize: 20,
    color: colors.textPrimary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  inputWrapError: {
    borderColor: colors.danger,
  },
  at: {
    ...typography.body,
    color: colors.textTertiary,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  help: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.sm,
  },
}));
