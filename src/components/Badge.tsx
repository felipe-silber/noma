import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import {
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';

interface Props {
  label: string;
  variant?: 'default' | 'accent' | 'dark' | 'outline';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function Badge({ label, variant = 'default', size = 'md', style }: Props) {
  const isAccent = variant === 'accent';
  const isDark = variant === 'dark';
  const isOutline = variant === 'outline';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: isAccent
            ? theme.accent.subtle
            : isDark
            ? theme.text.primary
            : isOutline
            ? 'transparent'
            : theme.bg.surfaceAlt,
          borderWidth: isOutline ? 1 : 0,
          borderColor: theme.border.subtle,
          paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md,
          height: size === 'sm' ? 22 : 28,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: isAccent
              ? theme.accent.strong
              : isDark
              ? theme.bg.surface
              : theme.text.primary,
            fontSize: size === 'sm' ? 10 : 11,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  base: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
  },
}));
