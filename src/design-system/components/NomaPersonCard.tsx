import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Avatar } from '@/components/Avatar';
import type { User } from '@/types';
import { styled } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { PressableScale } from './PressableScale';

interface Props {
  user: User;
  onPress?: () => void;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** "3.2k" em vez de "3200" — o card é estreito. */
function compact(n: number): string {
  if (n < 1000) return String(n);
  const k = n / 1000;
  return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace('.0', '')}k`;
}

/**
 * Uma pessoa, como card de descoberta.
 *
 * Mostra o número de avaliações, não o de seguidores: quem você quer
 * encontrar no noma é quem escreve, e seguidor é métrica de popularidade,
 * não de utilidade. Um perfil com 300 avaliações vale mais a pena seguir
 * que um com 10 mil seguidores e 4 avaliações.
 */
export function NomaPersonCard({ user, onPress, width = 140, style }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Perfil de ${user.name}, ${user.reviewCount} avaliações`}
      style={[styles.card, { width }, style]}
    >
      <Avatar uri={user.avatar} size={64} bordered />

      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {user.name}
        </Text>
        <Text style={styles.handle} numberOfLines={1}>
          @{user.username}
        </Text>
      </View>

      <Text style={[styles.stat, tabularNums]} numberOfLines={1}>
        {compact(user.reviewCount)} {user.reviewCount === 1 ? 'avaliação' : 'avaliações'}
      </Text>
    </PressableScale>
  );
}

const styles = styled((t) => ({
  card: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  text: {
    alignItems: 'center',
    gap: 1,
    width: '100%',
  },
  name: {
    ...typography.bodyMedium,
    color: t.text.primary,
    textAlign: 'center',
  },
  handle: {
    ...typography.micro,
    color: t.text.muted,
  },
  stat: {
    ...typography.micro,
    color: t.accent.ink,
  },
}));
