import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { themed, colors, spacing, typography } from '@/theme';
import { ChevronRightIcon } from './icons/Icons';

/** Quantos rótulos aparecem antes do "+N". */
const SUMMARY_PREVIEW = 2;

/** "Italiana, Brasileira +1" — resumo da seleção para a linha de filtro. */
export function summarize(labels: string[], empty = 'Todas'): string {
  if (labels.length === 0) return empty;
  const head = labels.slice(0, SUMMARY_PREVIEW).join(', ');
  const rest = labels.length - SUMMARY_PREVIEW;
  return rest > 0 ? `${head} +${rest}` : head;
}

interface Props {
  /** Nome do filtro ("Categoria", "Informações"). */
  label: string;
  /** Rótulos já selecionados, na ordem em que devem aparecer. */
  values: string[];
  /** Texto quando nada está selecionado. */
  emptyLabel?: string;
  onPress: () => void;
}

/**
 * Linha de filtro que abre a lista de escolha múltipla (`app/filter-options`)
 * e mostra o resumo do que já foi escolhido.
 */
export function FilterRow({ label, values, emptyLabel, onPress }: Props) {
  const active = values.length > 0;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={styles.label}>{label}</Text>
      <View style={styles.right}>
        <Text
          style={[styles.value, active && styles.valueActive]}
          numberOfLines={1}
        >
          {summarize(values, emptyLabel)}
        </Text>
        <ChevronRightIcon
          size={16}
          color={active ? colors.bordeaux ?? colors.accent : colors.textTertiary}
        />
      </View>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors['divider-silk'] ?? colors.border,
  },
  label: {
    ...typography['body-lg'],
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  right: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  value: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flexShrink: 1,
    textAlign: 'right',
  },
  valueActive: {
    color: colors.bordeaux ?? colors.accent,
    fontWeight: '400',
  },
}));
