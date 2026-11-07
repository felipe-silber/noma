import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { themed, radius, spacing, typography } from '@/theme';
import { API_BASE_URL } from '@/api/config';
import { pingApi, useApiReachable } from '@/api/health';

/**
 * Faixa exibida quando o app não consegue falar com a API. Sem ela, uma URL
 * errada (ex.: `localhost` num celular físico) parece "banco vazio" — as telas
 * mostram os empty states e não há pista do motivo.
 */
export function ApiStatusBanner() {
  const reachable = useApiReachable();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);

  if (reachable !== false) return null;

  const retry = async () => {
    setChecking(true);
    await pingApi();
    setChecking(false);
  };

  return (
    <View style={[styles.wrap, { paddingBottom: spacing.sm + insets.bottom }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Sem conexão com a API</Text>
        <Text style={styles.text} numberOfLines={2}>
          {API_BASE_URL}
        </Text>
      </View>
      <Pressable
        onPress={retry}
        disabled={checking}
        style={({ pressed }) => [styles.button, { opacity: checking ? 0.5 : pressed ? 0.7 : 1 }]}
      >
        <Text style={styles.buttonLabel}>{checking ? '…' : 'Tentar'}</Text>
      </Pressable>
    </View>
  );
}

export default ApiStatusBanner;

const styles = themed((colors) => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bordeaux ?? colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  title: {
    ...typography.bodySmall,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  text: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.85)',
  },
  button: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  buttonLabel: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '400',
  },
}));
