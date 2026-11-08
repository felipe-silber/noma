import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  radius,
  spacing,
  styled,
  typography,
} from '@/design-system';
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

const styles = styled((t) => ({
  chip: {
    width: 130,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: t.bg.surface,
    borderWidth: 0.5,
    borderColor: t.border.subtle,
    alignItems: 'center',
    gap: 6,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: t.accent.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    ...typography.cardTitle,
    fontSize: 16,
    color: t.accent.ink || t.accent.strong,
  },
  label: {
    ...typography.micro,
    fontSize: 11,
    color: t.text.primary || t.text.primary,
    textAlign: 'center',
  },
  desc: {
    ...typography.caption,
    color: t.text.secondary || t.text.secondary,
    textAlign: 'center',
    lineHeight: 14,
  },
}));
