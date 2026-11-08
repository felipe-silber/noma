import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import {
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  fullWidth,
  style,
}: Props) {
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';
  const isDestructive = variant === 'destructive';

  const bg = isPrimary
    ? (theme.accent.ink || theme.accent.ink)
    : isSecondary
    ? theme.bg.surface
    : isDestructive
    ? theme.status.error
    : 'transparent';

  const fg = isPrimary || isDestructive ? theme.text.onAccent || theme.bg.surface : theme.text.primary || theme.text.primary;

  const border = isSecondary ? theme.text.primary || theme.border.strong : 'transparent';

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: isSecondary ? 0.5 : 0,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
          width: fullWidth ? '100%' : undefined,
          paddingHorizontal: isGhost ? spacing.md : 16,
          paddingVertical: spacing.sm,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <Text style={[styles.label, { color: fg }]}>{label.toUpperCase()}</Text>
      )}
    </Pressable>
  );
}

const styles = styled((t) => ({
  base: {
    height: 44,
    borderRadius: (radius as any).DEFAULT ?? radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.micro,
    fontSize: 12,
    letterSpacing: 0.1,
  },
}));
