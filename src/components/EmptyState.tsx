import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { themed, radius, spacing, typography } from '@/theme';

interface Props {
  /** Usually an icon element; rendered inside a circle. */
  icon?: React.ReactNode;
  title: string;
  text?: string;
  /** Optional call to action below the text. */
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
  compact?: boolean;
}

/** Shared empty placeholder so every list/section reads the same when it has no data. */
export function EmptyState({
  icon,
  title,
  text,
  actionLabel,
  onActionPress,
  style,
  compact,
}: Props) {
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact, style]}>
      {icon && <View style={styles.iconWrap}>{icon}</View>}
      <Text style={styles.title}>{title}</Text>
      {!!text && <Text style={styles.text}>{text}</Text>}
      {!!actionLabel && !!onActionPress && (
        <Pressable
          onPress={onActionPress}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export default EmptyState;

const styles = themed((colors) => ({
  wrap: {
    alignItems: 'center',
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  wrapCompact: {
    paddingVertical: spacing.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h3,
    fontSize: 16,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  text: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  action: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  actionLabel: {
    ...typography.bodySmall,
    color: '#FFFFFF',
    fontWeight: '400',
  },
}));
