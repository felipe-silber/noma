import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themed, colors, spacing, typography } from '@/theme';
import { ChevronRightIcon } from './icons/Icons';

interface Props {
  overline?: string;
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({ overline, title, actionLabel, onActionPress }: Props) {
  return (
    <View style={styles.container}>
      {/* Régua bordô: marca o começo da seção sem precisar de uma linha
          divisória atravessando a tela inteira. */}
      <View style={styles.rule} />
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        {overline && <Text style={styles.overline}>{overline}</Text>}
      </View>
      {actionLabel && (
        <Pressable
          onPress={onActionPress}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <ChevronRightIcon size={13} color={colors.bordeaux ?? colors.accent} />
        </Pressable>
      )}
    </View>
  );
}

const styles = themed((colors) => ({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  rule: {
    width: 3,
    alignSelf: 'stretch',
    minHeight: 24,
    borderRadius: 2,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    ...typography['headline-lg'],
    fontSize: 21,
    lineHeight: 27,
    color: colors['charcoal-ink'] || colors.textPrimary,
    flexShrink: 1,
  },
  overline: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] || colors.textSecondary,
    marginTop: 1,
    textTransform: 'none',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  actionLabel: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1,
    color: colors.bordeaux ?? colors.accent,
    fontWeight: '400',
  },
}));
