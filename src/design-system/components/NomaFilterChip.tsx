import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';
import { CheckIcon } from '@/components/icons/Icons';
import { PressableScale } from './PressableScale';

interface Props {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Contador à direita — "Amigos foram · 32". */
  count?: number;
  /** Ícone à esquerda, quando o rótulo sozinho não identifica o filtro. */
  icon?: (color: string, size: number) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Chip de filtro — §7 `NomaFilterChip`.
 *
 * Selecionado é bordô preenchido **e** ganha um check. O §11 proíbe
 * diferenciar estado só por cor, e um chip ativo que muda apenas de fundo é
 * exatamente isso: para quem não distingue bordô de creme, nada aconteceu.
 */
export function NomaFilterChip({
  label,
  selected,
  disabled,
  onPress,
  count,
  icon,
  style,
}: Props) {
  const t = theme;
  const fg = selected ? t.text.onAccent : t.text.primary;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? t.accent.fill : t.bg.surface,
          borderColor: selected ? t.accent.fill : t.border.subtle,
        },
        style,
      ]}
    >
      {selected ? (
        <CheckIcon size={14} color={fg} />
      ) : (
        icon?.(t.text.secondary, 15)
      )}

      <Text
        style={[styles.label, { color: fg }]}
        numberOfLines={1}
        maxFontSizeMultiplier={fontScaleCap.chrome}
      >
        {label}
      </Text>

      {count !== undefined && (
        <View
          style={[
            styles.count,
            { backgroundColor: selected ? 'rgba(255,255,255,0.22)' : t.bg.surfaceAlt },
          ]}
        >
          <Text
            style={[styles.countText, { color: selected ? fg : t.text.secondary }]}
            maxFontSizeMultiplier={fontScaleCap.chrome}
          >
            {count}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = styled((t) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    height: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  label: {
    ...typography.bodyMedium,
  },
  count: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    ...typography.micro,
    fontVariant: ['tabular-nums'],
    color: t.text.secondary,
  },
}));
