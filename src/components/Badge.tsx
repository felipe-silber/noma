import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';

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
            ? colors.accentSoft
            : isDark
            ? colors.surfaceDark
            : isOutline
            ? 'transparent'
            : colors.surfaceAlt,
          borderWidth: isOutline ? 1 : 0,
          borderColor: colors.border,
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
              ? colors.accentDark
              : isDark
              ? colors.textInverse
              : colors.textPrimary,
            fontSize: size === 'sm' ? 10 : 11,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = themed((colors) => ({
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
