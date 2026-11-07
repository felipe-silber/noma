import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { priceBands } from '@/utils/format';

interface Props {
  /** representative value of the selected band, 0 if none */
  value: number;
  onChange: (value: number) => void;
}

export function PricePicker({ value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {priceBands.map((band) => {
        const active = value === band.value;
        return (
          <Pressable
            key={band.id}
            onPress={() => onChange(active ? 0 : band.value)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{band.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed((colors) => ({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    height: 38,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  labelActive: {
    color: colors.textInverse,
  },
}));
