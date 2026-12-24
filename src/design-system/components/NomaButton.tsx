import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { glass as handoffGlass } from '@/theme';
import { ActivityIndicator, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';
import { PressableScale } from './PressableScale';

const COMPACT_HEIGHT = 40;

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';
export type ButtonSize = 'regular' | 'compact';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  /** Ícone antes do rótulo. Receba a cor por parâmetro para acompanhar a variante. */
  icon?: (color: string, size: number) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

/**
 * Botão — §7 `NomaButton`.
 *
 * Quatro variantes, altura de 50pt (§5 pede 48–52) e rótulo em Inter 600
 * 15/20. O botão anterior tinha 44pt e escrevia o rótulo em CAIXA ALTA de
 * 12px: ficava abaixo do alvo de toque e lia como etiqueta, não como ação.
 *
 * O §7 pede um CTA dominante por área. Duas regras que isso implica, e que
 * este componente não consegue impor sozinho: não empilhe dois `primary` na
 * mesma tela, e dê ao `primary` o verbo mais específico que couber
 * ("Publicar avaliação", não "Confirmar").
 */
export function NomaButton({
  label,
  onPress,
  variant = 'primary',
  size = 'regular',
  loading,
  disabled,
  fullWidth,
  icon,
  style,
  accessibilityHint,
}: Props) {
  const t = theme;
  const inactive = disabled || loading;

  // `fill` e não `ink`: estes são os dois casos em que o acento é fundo.
  const background =
    variant === 'primary'
      ? t.accent.fill
      : variant === 'destructive'
        ? t.status.error
        : variant === 'secondary'
          ? t.bg.surface
          : 'transparent';
  // Secundário: branco com borda suave, como os botões de vidro do handoff.

  const foreground =
    variant === 'primary' || variant === 'destructive' ? t.text.onAccent : t.accent.ink;

  const borderColor = variant === 'secondary' ? t.border.subtle : 'transparent';
  const iconSize = size === 'compact' ? 16 : 18;

  // `compact` tem 40pt de caixa, abaixo dos 44 que o §5 exige. O hitSlop
  // devolve a área tocável sem engordar o botão — a caixa é visual, o alvo
  // é de toque, e os dois não precisam coincidir.
  const slop = size === 'compact' ? (layout.minTouchTarget - COMPACT_HEIGHT) / 2 : 0;

  return (
    <PressableScale
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      hitSlop={slop}
      style={[
        styles.base,
        size === 'compact' ? styles.compact : styles.regular,
        {
          backgroundColor: background,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {variant === 'primary' && !inactive ? (
        <LinearGradient
          colors={handoffGlass.tint.gradient}
          locations={[0, 0.72]}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.pill]}
        />
      ) : null}
      {loading ? (
        // Mesma altura do rótulo, para o botão não pular de tamanho ao carregar.
        <ActivityIndicator color={foreground} size="small" />
      ) : (
        <View style={styles.content}>
          {icon?.(foreground, iconSize)}
          <Text
            style={[styles.label, { color: foreground }]}
            numberOfLines={1}
            maxFontSizeMultiplier={fontScaleCap.action}
          >
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = styled((t) => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
  },
  pill: { borderRadius: radius.pill },
  regular: {
    height: layout.buttonHeight,
  },
  compact: {
    height: COMPACT_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    ...typography.button,
    color: t.text.onAccent,
  },
}));
