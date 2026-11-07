import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { NomaButton } from './NomaButton';

interface Props {
  /** Recebe cor e tamanho do tema. */
  icon?: (color: string, size: number) => React.ReactNode;
  title: string;
  /** Uma frase. Diz o que fazer, não pede desculpa. */
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Versão de dentro de seção, sem a caixa e com menos respiro. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Estado vazio — §7 `NomaEmptyState`.
 *
 * "Texto direto + ação clara" (§7). Vazio quase nunca é um beco sem saída:
 * nada salvo quer dizer "explore"; nenhum amigo quer dizer "siga alguém".
 * Quando houver uma saída, passe `actionLabel` — um vazio sem porta é o
 * motivo de as pessoas fecharem a aba.
 */
export function NomaEmptyState({
  icon,
  title,
  text,
  actionLabel,
  onAction,
  compact,
  style,
}: Props) {
  const t = theme;

  return (
    <View style={[compact ? styles.compact : styles.box, style]}>
      {icon && (
        <View style={styles.iconRing}>{icon(t.text.muted, compact ? 20 : 26)}</View>
      )}

      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {!!text && <Text style={styles.text}>{text}</Text>}
      </View>

      {actionLabel && onAction && (
        <NomaButton
          label={actionLabel}
          onPress={onAction}
          variant="secondary"
          size={compact ? 'compact' : 'regular'}
        />
      )}
    </View>
  );
}

const styles = styled((t) => ({
  box: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  compact: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  iconRing: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.surfaceAlt,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    ...typography.cardTitle,
    color: t.text.primary,
    textAlign: 'center',
  },
  text: {
    ...typography.body,
    color: t.text.secondary,
    textAlign: 'center',
    // Linha de leitura confortável: acima disso o olho perde a volta.
    maxWidth: 300,
  },
}));
