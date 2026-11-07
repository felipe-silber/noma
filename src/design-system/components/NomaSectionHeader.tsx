import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRightIcon } from '@/components/icons/Icons';
import { styled, theme } from '../runtime';
import { spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';

interface Props {
  title: string;
  /** Linha de contexto abaixo do título. Uma frase curta, sem ponto final. */
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Cabeçalho de seção.
 *
 * Não está no catálogo mínimo do §7, mas as cinco telas núcleo abrem seções
 * o tempo todo e sem uma peça só cada uma inventaria a sua — que foi
 * exatamente o que aconteceu antes do redesign.
 *
 * O título em Fraunces faz o trabalho de hierarquia sozinho. A versão
 * anterior precisava de uma régua bordô vertical ao lado para separar as
 * seções, porque a tipografia não dava conta; com a escala do §3 a régua
 * vira ornamento, e o §1 pede "elegância sem excesso".
 */
export function NomaSectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  style,
}: Props) {
  const t = theme;

  return (
    <View style={[styles.row, style]}>
      <View style={styles.titleBlock}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      {actionLabel && onActionPress && (
        <Pressable
          onPress={onActionPress}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel}: ${title}`}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text style={styles.actionLabel} maxFontSizeMultiplier={fontScaleCap.chrome}>
            {actionLabel}
          </Text>
          <ChevronRightIcon size={15} color={t.accent.ink} />
        </Pressable>
      )}
    </View>
  );
}

const styles = styled((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.h2,
    color: t.text.primary,
  },
  subtitle: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 1,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
  },
  actionLabel: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
}));
