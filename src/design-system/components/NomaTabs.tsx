import React, { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { styled, theme } from '../runtime';
import { spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';
import { useMotion } from '../useReducedMotion';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Contador opcional — "Avaliações 128". */
  count?: number;
}

interface Props<T extends string> {
  tabs: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Abas de conteúdo — §7 `NomaTabs`.
 *
 * Sobre / Avaliações / Fotos na página do lugar. Indicador bordô, estado
 * ativo claro (§7).
 *
 * Diferente do `NomaSegmentedControl`: aquele é um *controle*, que troca o
 * modo de ver a mesma coisa (lista ou mapa) e por isso tem forma de pílula
 * preenchida. Este navega entre *conteúdos diferentes* da mesma página, e usa
 * sublinhado — a convenção que o usuário já lê como "tem mais abas aqui".
 * Usar a mesma peça para os dois papéis confundiria os dois significados.
 */
export function NomaTabs<T extends string>({ tabs, value, onChange, style }: Props<T>) {
  const t = theme;
  const motion = useMotion();
  const [widths, setWidths] = useState<number[]>(() => tabs.map(() => 0));

  const index = Math.max(0, tabs.findIndex((tab) => tab.value === value));

  const left = widths.slice(0, index).reduce((a, b) => a + b, 0);
  const width = widths[index] ?? 0;

  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const settled = useRef(false);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    width: w.value,
  }));

  useEffect(() => {
    if (width === 0) return;
    if (!settled.current) {
      x.value = left;
      w.value = width;
      settled.current = true;
      return;
    }
    x.value = withTiming(left, motion.timing.normal);
    w.value = withTiming(width, motion.timing.normal);
  }, [left, width, x, w, motion.timing.normal]);

  const onTabLayout = (i: number) => (e: LayoutChangeEvent) => {
    const next = e.nativeEvent.layout.width;
    setWidths((prev) => {
      if (prev[i] === next) return prev;
      const copy = [...prev];
      copy[i] = next;
      return copy;
    });
  };

  return (
    <View accessibilityRole="tablist" style={[styles.bar, style]}>
      {tabs.map((tab, i) => {
        const active = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            onLayout={onTabLayout(i)}
            onPress={() => {
              if (active) return;
              Haptics.selectionAsync().catch(() => {});
              onChange(tab.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={
              tab.count === undefined ? tab.label : `${tab.label}, ${tab.count}`
            }
            style={styles.tab}
          >
            <Text
              style={[
                styles.label,
                { color: active ? t.accent.ink : t.text.secondary },
                // O ativo também muda de peso: o §11 não aceita que a única
                // diferença entre abas seja a cor.
                active && styles.labelActive,
              ]}
              maxFontSizeMultiplier={fontScaleCap.chrome}
            >
              {tab.label}
              {tab.count !== undefined && (
                <Text style={styles.count}>  {tab.count}</Text>
              )}
            </Text>
          </Pressable>
        );
      })}

      {width > 0 && <Animated.View style={[styles.indicator, indicatorStyle]} />}
    </View>
  );
}

const styles = styled((t) => ({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  tab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
    justifyContent: 'center',
  },
  label: {
    ...typography.body,
  },
  labelActive: {
    ...typography.bodyMedium,
  },
  count: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
    color: t.text.muted,
  },
  indicator: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    height: 2,
    backgroundColor: t.accent.ink,
  },
}));
