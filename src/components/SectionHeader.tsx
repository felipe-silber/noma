import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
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
          <ChevronRightIcon size={13} color={theme.accent.ink} />
        </Pressable>
      )}
    </View>
  );
}

const styles = styled((t) => ({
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
    backgroundColor: t.accent.ink,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    ...typography.h2,
    fontSize: 21,
    lineHeight: 27,
    color: t.text.primary || t.text.primary,
    flexShrink: 1,
  },
  overline: {
    ...typography.body,
    fontSize: 13,
    color: t.text.secondary || t.text.secondary,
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
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 1,
    color: t.accent.ink,
    fontWeight: '400',
  },
}));
