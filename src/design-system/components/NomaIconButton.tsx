import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { styled, theme } from '../runtime';
import { layout, radius } from '../tokens/layout';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

export type IconButtonVariant = 'filled' | 'glass' | 'quiet';
export type IconButtonSize = 'sm' | 'md' | 'lg';

const SIZES: Record<IconButtonSize, { box: number; icon: number }> = {
  sm: { box: 32, icon: 18 },
  md: { box: 44, icon: 20 },
  lg: { box: 52, icon: 24 },
};

interface Props {
  /** Recebe cor e tamanho para acompanhar variante e escala. */
  icon: (color: string, size: number) => React.ReactNode;
  onPress?: () => void;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Estado ligado — salvo, curtido, filtro aplicado. */
  active?: boolean;
  disabled?: boolean;
  /** Obrigatório: botão sem texto precisa de nome acessível (§11). */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Botão de ícone — §7 `NomaIconButton`.
 *
 * `glass` é a variante que flutua sobre conteúdo: voltar sobre a foto do
 * hero, localizar-me sobre o mapa, camadas. `filled` é para ação afirmativa
 * sobre superfície opaca. `quiet` é o ícone sem caixa, dentro de barras.
 *
 * O §5 pede alvo de 44×44 no iOS e 48×48 no Android. O tamanho `sm` fica
 * abaixo disso de propósito — a caixa é menor, mas `hitSlop` devolve a área
 * tocável inteira, que é a forma correta de ter um ícone pequeno sem punir
 * quem tem o dedo grosso.
 */
export function NomaIconButton({
  icon,
  onPress,
  variant = 'quiet',
  size = 'md',
  active,
  disabled,
  accessibilityLabel,
  style,
}: Props) {
  const t = theme;
  const { box, icon: iconSize } = SIZES[size];

  const slop = Math.max(0, (layout.minTouchTarget - box) / 2);

  const tint = active
    ? variant === 'filled'
      ? t.text.onAccent
      : t.accent.ink
    : variant === 'filled'
      ? t.text.onAccent
      : t.text.primary;

  const inner = (
    <View style={[styles.center, { width: box, height: box }]}>{icon(tint, iconSize)}</View>
  );

  // Desde o redesign, "quiet" também é o botão redondo de vidro do handoff.
  if (variant === 'glass' || variant === 'quiet') {
    return (
      <PressableScale
        onPress={onPress}
        disabled={disabled}
        hitSlop={slop}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled: !!disabled, selected: !!active }}
        style={style}
      >
        <GlassSurface radius={box / 2}>
          {inner}
        </GlassSurface>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      style={[
        styles.center,
        {
          width: box,
          height: box,
          borderRadius: radius.pill,
          backgroundColor:
            variant === 'filled'
              ? active
                ? t.accent.strong
                : t.accent.fill
              : active
                ? t.accent.subtle
                : 'transparent',
        },
        style,
      ]}
    >
      {icon(tint, iconSize)}
    </PressableScale>
  );
}

const styles = styled(() => ({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
