import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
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
          backgroundColor: active ? theme.text.primary : theme.bg.surface,
          borderColor: active ? theme.text.primary : theme.border.subtle,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {active && (
        <View style={styles.check}>
          <CheckIcon size={11} color={theme.bg.surface} />
        </View>
      )}
      <Text
        style={[
          styles.label,
          { color: active ? theme.bg.surface : theme.text.primary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = styled((t) => ({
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
    ...typography.body,
    fontWeight: '500',
  },
}));
