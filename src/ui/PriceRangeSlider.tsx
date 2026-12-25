import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, shadow } from '@/theme';
import { styled } from '@/design-system';

export const PRICE_MAX = 250;
export const PRICE_STEP = 10;
const THUMB = 30;
const INSET = THUMB / 2;

export function formatPrice(v: number): string {
  return v >= PRICE_MAX ? `R$ ${PRICE_MAX}+` : `R$ ${v}`;
}

/**
 * Slider de duas alças (R$ 0–250+, passo 10) com histograma acima. As barras
 * dentro da faixa ficam bordô; fora, bege.
 *
 * `histogram` tem uma contagem por degrau de R$ 10 (26 posições: 0…250+).
 */
export function PriceRangeSlider({
  low,
  high,
  onChange,
  histogram,
}: {
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
  histogram: number[];
}) {
  const [w, setW] = useState(0);
  const [vals, setVals] = useState<[number, number]>([low, high]);
  const valsRef = useRef(vals);
  valsRef.current = vals;
  const dragging = useRef<null | 0 | 1>(null);
  const start = useRef(0);
  const usable = Math.max(1, w - THUMB);
  const geom = useRef({ usable });
  geom.current = { usable };

  useEffect(() => {
    if (dragging.current == null) setVals([low, high]);
  }, [low, high]);

  const snap = (v: number) =>
    Math.max(0, Math.min(PRICE_MAX, Math.round(v / PRICE_STEP) * PRICE_STEP));

  const responders = useMemo(() => {
    const make = (which: 0 | 1) =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          dragging.current = which;
          start.current = valsRef.current[which];
        },
        onPanResponderMove: (_e, g) => {
          const nv = snap(start.current + (g.dx / geom.current.usable) * PRICE_MAX);
          setVals((prev) => {
            const next: [number, number] =
              which === 0
                ? [Math.min(nv, prev[1] - PRICE_STEP), prev[1]]
                : [prev[0], Math.max(nv, prev[0] + PRICE_STEP)];
            if (next[which] !== prev[which]) Haptics.selectionAsync().catch(() => {});
            return next;
          });
        },
        onPanResponderRelease: () => {
          dragging.current = null;
          onChange(valsRef.current[0], valsRef.current[1]);
        },
        onPanResponderTerminate: () => {
          dragging.current = null;
          onChange(valsRef.current[0], valsRef.current[1]);
        },
      });
    return [make(0), make(1)] as const;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const x = (v: number) => (v / PRICE_MAX) * usable;
  const max = Math.max(1, ...histogram);

  return (
    <View style={styles.wrap}>
      <View style={styles.hist} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {histogram.map((v, i) => {
          const price = i * PRICE_STEP;
          const on = price >= vals[0] && price <= vals[1];
          return (
            <View
              key={i}
              style={[
                styles.bar,
                { height: Math.round(6 + (v / max) * 38), backgroundColor: on ? colors.brand : 'rgba(93,18,35,0.16)' },
              ]}
            />
          );
        })}
      </View>
      <View style={styles.track} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
        <View style={styles.rail} />
        <View style={[styles.fill, { left: INSET + x(vals[0]), width: Math.max(0, x(vals[1]) - x(vals[0])) }]} />
        {([0, 1] as const).map((i) => (
          <View
            key={i}
            {...responders[i].panHandlers}
            hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
            accessibilityRole="adjustable"
            accessibilityLabel={i === 0 ? 'Preço mínimo por pessoa' : 'Preço máximo por pessoa'}
            accessibilityValue={{ text: formatPrice(vals[i]) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => {
              const d = e.nativeEvent.actionName === 'increment' ? PRICE_STEP : -PRICE_STEP;
              const next: [number, number] = [...vals];
              next[i] = snap(vals[i] + d);
              if (next[0] >= next[1]) return;
              setVals(next);
              onChange(next[0], next[1]);
            }}
            style={[styles.thumb, { left: x(vals[i]) }]}
          />
        ))}
      </View>
      <View style={styles.scale}>
        <Text style={styles.scaleText}>R$ 0</Text>
        <Text style={styles.scaleText}>R$ 125</Text>
        <Text style={styles.scaleText}>R$ 250+</Text>
      </View>
    </View>
  );
}

const styles = styled(() => ({
  wrap: { gap: 10 },
  hist: { height: 44, flexDirection: 'row', alignItems: 'flex-end', gap: 3, paddingHorizontal: INSET },
  bar: { flex: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3, borderBottomLeftRadius: 1, borderBottomRightRadius: 1 },
  track: { height: 36, justifyContent: 'center' },
  rail: {
    position: 'absolute',
    left: INSET,
    right: INSET,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(93,18,35,0.12)',
  },
  fill: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: colors.fill },
  thumb: {
    position: 'absolute',
    top: 3,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    ...shadow({ color: colors.ink, opacity: 0.25, radius: 10, y: 3 }, 4),
  },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleText: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
}));
