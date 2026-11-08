import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { styled, theme } from '../runtime';
import { concentricRadius, layout, radius, spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';
import { useMotion } from '../useReducedMotion';

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: (color: string, size: number) => React.ReactNode;
}

interface Props<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Ocupa a largura disponível. Desligue para o controle encolher ao conteúdo. */
  fullWidth?: boolean;
  /**
   * Só os ícones. O rótulo vira o nome acessível — some da tela, não da
   * árvore de acessibilidade. Use onde o espaço é disputado (sobre o mapa,
   * ao lado da busca) e os dois ícones já são inequívocos.
   */
  iconOnly?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const TRACK_PADDING = 4;
const SEGMENT_HEIGHT = 38;
const SLOP = (layout.minTouchTarget - SEGMENT_HEIGHT) / 2;
const OUTER_RADIUS = radius.pill;

/**
 * Controle segmentado — §7 `NomaSegmentedControl`.
 *
 * É o toggle Lista/Mapa, e o §8 é taxativo: "mesmo segmented control,
 * proporção, radii e ícones em Explorar e Resultados por categoria". Antes do
 * redesign cada tela desenhava o seu, com alturas e cantos diferentes — o
 * mesmo controle parecia três controles.
 *
 * O indicador desliza em vez de pular: é o que deixa claro que os segmentos
 * são posições de um mesmo controle, e não botões independentes.
 */
export function NomaSegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  fullWidth = true,
  iconOnly = false,
  style,
  accessibilityLabel,
}: Props<T>) {
  const t = theme;
  const motion = useMotion();
  const [trackWidth, setTrackWidth] = useState(0);

  const index = Math.max(0, segments.findIndex((s) => s.value === value));
  const segmentWidth = trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2) / segments.length : 0;

  const offset = useSharedValue(0);
  // O primeiro posicionamento tem que aterrissar sem animar: animar da
  // esquerda até o segmento ativo no primeiro render faria o controle
  // parecer que mudou de valor sozinho ao abrir a tela.
  const settled = useRef(false);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: segmentWidth,
    transform: [{ translateX: offset.value }],
  }));

  useEffect(() => {
    if (segmentWidth === 0) return;
    const target = index * segmentWidth;

    if (!settled.current) {
      offset.value = target;
      settled.current = true;
      return;
    }
    offset.value = withTiming(target, motion.timing.normal);
  }, [index, segmentWidth, offset, motion.timing.normal]);

  const onLayout = (e: LayoutChangeEvent) => setTrackWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        { alignSelf: fullWidth ? 'stretch' : 'flex-start' },
        style,
      ]}
    >
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, indicatorStyle]}
        />
      )}

      {segments.map((s) => {
        const active = s.value === value;
        const fg = active ? t.text.onAccent : t.text.secondary;

        return (
          <Pressable
            key={s.value}
            onPress={() => {
              if (active) return;
              // §8: haptic leve na alternância.
              Haptics.selectionAsync().catch(() => {});
              onChange(s.value);
            }}
            accessibilityRole="tab"
            accessibilityLabel={s.label}
            accessibilityState={{ selected: active }}
            // O segmento tem 38pt; com o respiro da trilha a peça inteira dá
            // 46, mas o alvo de cada metade precisa dos 44 do §5.
            hitSlop={{ top: SLOP, bottom: SLOP }}
            style={[
              styles.segment,
              iconOnly && styles.segmentIconOnly,
              { flex: fullWidth ? 1 : 0 },
            ]}
          >
            {s.icon?.(fg, iconOnly ? 20 : 17)}
            {!iconOnly && (
              <Text
                style={[styles.label, { color: fg }]}
                numberOfLines={1}
                maxFontSizeMultiplier={fontScaleCap.chrome}
              >
                {s.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = styled((t) => ({
  track: {
    flexDirection: 'row',
    padding: TRACK_PADDING,
    borderRadius: OUTER_RADIUS,
    backgroundColor: t.bg.surfaceAlt,
  },
  indicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    left: TRACK_PADDING,
    bottom: TRACK_PADDING,
    // Raio concêntrico: a pílula interna tem que acompanhar a externa menos o
    // respiro, senão as curvas não ficam paralelas.
    borderRadius: concentricRadius(OUTER_RADIUS, TRACK_PADDING),
    backgroundColor: t.accent.fill,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    height: SEGMENT_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  segmentIconOnly: {
    // Quadrado: sem rótulo, o respiro lateral de um chip de texto deixaria
    // o ícone perdido no meio de um retângulo largo.
    width: SEGMENT_HEIGHT,
    paddingHorizontal: 0,
  },
  label: {
    ...typography.bodyMedium,
  },
}));
