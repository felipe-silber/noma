import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  radius,
  spacing,
  styled,
  typography,
} from '@/design-system';

interface Props {
  label: string;
  value: string | number;
  caption?: string;
}

export function StatCard({ label, value, caption }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {caption && <Text style={styles.caption}>{caption}</Text>}
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    flex: 1,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    minHeight: 80,
    justifyContent: 'space-between',
  },
  label: {
    ...typography.micro,
    color: t.text.muted,
  },
  value: {
    ...typography.h1,
    fontSize: 26,
    color: t.text.primary,
    marginTop: spacing.xs,
  },
  caption: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 2,
  },
}));
