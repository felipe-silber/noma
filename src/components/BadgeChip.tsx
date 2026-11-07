import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { Badge as BadgeType } from '@/types';

interface Props {
  badge: BadgeType;
  earned?: boolean;
}

export function BadgeChip({ badge, earned = true }: Props) {
  return (
    <View style={[styles.chip, { opacity: earned ? 1 : 0.35 }]}>
      <View style={styles.icon}>
        <Text style={styles.iconText}>{badge.label[0]}</Text>
      </View>
      <Text style={styles.label} numberOfLines={1}>{badge.label}</Text>
      <Text style={styles.desc} numberOfLines={2}>{badge.description}</Text>
    </View>
  );
}

const styles = themed((colors) => ({
  chip: {
    width: 130,
    padding: spacing.md,
    borderRadius: (radius as any).md ?? 6,
    backgroundColor: colors['surface-container'] || colors.surface,
    borderWidth: 0.5,
    borderColor: colors['divider-silk'] || colors.border,
    alignItems: 'center',
    gap: 6,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: colors['primary-fixed'] || colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    ...typography['headline-md'],
    fontSize: 16,
    color: colors.bordeaux || colors.accentDark,
  },
  label: {
    ...typography['label-caps'],
    fontSize: 11,
    color: colors['charcoal-ink'] || colors.textPrimary,
    textAlign: 'center',
  },
  desc: {
    ...typography['meta-data'],
    color: colors['on-surface-variant'] || colors.textSecondary,
    textAlign: 'center',
    lineHeight: 14,
  },
}));
