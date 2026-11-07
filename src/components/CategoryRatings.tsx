import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { themed, colors, spacing, typography } from '@/theme';
import { PlateIcon, ClocheIcon, GlassIcon } from './icons/Icons';

interface Props {
  food: number;
  service: number;
  atmosphere: number;
  compact?: boolean;
}

export function CategoryRatings({ food, service, atmosphere, compact }: Props) {
  const items: { key: string; label: string; value: number }[] = [
    { key: 'food', label: 'Comida', value: food ?? 0 },
    { key: 'service', label: 'Serviço', value: service ?? 0 },
    { key: 'atmosphere', label: 'Ambiente', value: atmosphere ?? 0 },
  ];

  const accent = colors.bordeaux ?? colors.accent;

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      {items.map((it) => (
        <View key={it.key} style={styles.itemRow}>
          <View style={styles.iconWrap}>
            {it.key === 'food' && <PlateIcon size={18} color={accent} />}
            {it.key === 'service' && <ClocheIcon size={18} color={accent} />}
            {it.key === 'atmosphere' && <GlassIcon size={18} color={accent} />}
          </View>
          {/* Stacked so the labels always fit on one line, never truncated. */}
          <Text style={styles.label} numberOfLines={1}>{it.label}</Text>
          <Text style={styles.value}>{it.value.toFixed(1)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = themed((colors) => ({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rowCompact: {
    gap: spacing.xs,
  },
  itemRow: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: 8,
    gap: 4,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft || colors.surfaceAlt,
    marginBottom: 2,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  value: {
    ...typography.h3,
    color: colors.textPrimary,
    fontSize: 18,
    textAlign: 'center',
  },
}));
