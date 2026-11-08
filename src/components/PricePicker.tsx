import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  radius,
  spacing,
  styled,
  typography,
} from '@/design-system';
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

const styles = styled((t) => ({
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
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  chipActive: {
    backgroundColor: t.accent.ink,
    borderColor: t.accent.ink,
  },
  label: {
    ...typography.body,
    color: t.text.primary,
    fontWeight: '400',
  },
  labelActive: {
    color: t.bg.surface,
  },
}));
