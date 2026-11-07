import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { CheckIcon } from './icons/Icons';

interface Props {
  label: string;
  active?: boolean;
  onPress?: () => void;
}

export function FilterChip({ label, active, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.surfaceDark : colors.surface,
          borderColor: active ? colors.surfaceDark : colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {active && (
        <View style={styles.check}>
          <CheckIcon size={11} color={colors.textInverse} />
        </View>
      )}
      <Text
        style={[
          styles.label,
          { color: active ? colors.textInverse : colors.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 1,
    gap: 6,
  },
  check: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.bodySmall,
    fontWeight: '500',
  },
}));
