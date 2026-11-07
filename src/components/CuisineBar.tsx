import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { CuisineType } from '@/types';
import { cuisineLabel } from '@/utils/format';

interface Props {
  data: { cuisine: CuisineType; count: number }[];
}

export function CuisineBar({ data }: Props) {
  const max = Math.max(...data.map((d) => d.count), 1);

  return (
    <View style={styles.container}>
      {data.map((item) => {
        const width = `${(item.count / max) * 100}%` as const;
        return (
          <View key={item.cuisine} style={styles.row}>
            <Text style={styles.label}>{cuisineLabel(item.cuisine)}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width }]} />
            </View>
            <Text style={styles.count}>{item.count}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = themed((colors) => ({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    width: 110,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },
  count: {
    ...typography.caption,
    color: colors.textSecondary,
    width: 24,
    textAlign: 'right',
    fontWeight: '400',
  },
}));
