import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LayoutChangeEvent, PanResponder, Text, View } from 'react-native';
import { themed, colors, typography } from '@/theme';

const THUMB = 24;

/** Teto mínimo do eixo de preço, para o slider nunca virar um ponto só. */
const MIN_PRICE_MAX = 100;

/**
 * Eixo do slider de preço médio: vai de 0 até o maior preço (arredondado para
 * cima), assim como o de nota vai de 0 a 5 — os dois pinos nascem nas pontas.
 * Antes o eixo ia do menor ao maior preço da lista; com preços iguais (ou todos
 * zerados, em lugares sem review) min e max coincidiam e os pinos nasciam
 * juntos no começo do trilho.
 */
export function priceSliderBounds(prices: number[]): { min: number; max: number } {
  const highest = prices.reduce((max, p) => (Number.isFinite(p) && p > max ? p : max), 0);
  return { min: 0, max: Math.max(Math.ceil(highest / 10) * 10, MIN_PRICE_MAX) };
}

type Props = {
  min: number;
  max: number;
  step?: number;
  low: number;
  high: number;
  /** Committed on gesture release so it doesn't re-render the world every frame. */
  onChange: (low: number, high: number) => void;
  /** Renders live value labels above the track (updates while dragging). */
  formatLabel?: (v: number) => string;
  /** Ícone antes de cada rótulo (ex.: a estrela nas notas). */
  labelIcon?: ReactNode;
};

/**
 * Lightweight two-thumb range slider built on PanResponder + plain Views — no
 * native module, so it stays stable inside Expo Go. Visual thumb movement is
 * tracked locally; the parent only hears the final value on release.
 */
export function RangeSlider({ min, max, step = 1, low, high, onChange, formatLabel, labelIcon }: Props) {
  const [trackW, setTrackW] = useState(0);
  const [vals, setVals] = useState<[number, number]>([low, high]);

  const draggingRef = useRef<'low' | 'high' | null>(null);
  const valsRef = useRef<[number, number]>([low, high]);
  valsRef.current = vals;

  // Sync external resets (e.g. "limpar") in while the user isn't dragging.
  React.useEffect(() => {
    if (!draggingRef.current) setVals([low, high]);
  }, [low, high]);

  // Keep geometry in refs so the (stable) pan handlers always read fresh values.
  const usable = Math.max(trackW - THUMB, 1);
  const range = max - min || 1;
  const geomRef = useRef({ usable, range, min, max, step });
  geomRef.current = { usable, range, min, max, step };
  const startRef = useRef(0);

  const onLayout = (e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width);

  const clampStep = (v: number) => {
    const { min: mn, max: mx, step: st } = geomRef.current;
    const stepped = Math.round((v - mn) / st) * st + mn;
    return Math.min(mx, Math.max(mn, Math.round(stepped * 100) / 100));
  };

  const responders = useMemo(() => {
    const make = (which: 'low' | 'high') =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          draggingRef.current = which;
          startRef.current = which === 'low' ? valsRef.current[0] : valsRef.current[1];
        },
        onPanResponderMove: (_e, g) => {
          const { usable: u, range: r } = geomRef.current;
          const delta = (g.dx / u) * r;
          setVals((prev) => {
            let nv = clampStep(startRef.current + delta);
            if (which === 'low') nv = Math.min(nv, prev[1]);
            else nv = Math.max(nv, prev[0]);
            return which === 'low' ? [nv, prev[1]] : [prev[0], nv];
          });
        },
        onPanResponderRelease: () => {
          draggingRef.current = null;
          onChange(valsRef.current[0], valsRef.current[1]);
        },
        onPanResponderTerminate: () => {
          draggingRef.current = null;
          onChange(valsRef.current[0], valsRef.current[1]);
        },
      });
    return { low: make('low'), high: make('high') };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toX = (v: number) => ((v - min) / range) * usable;
  const lowX = toX(vals[0]);
  const highX = toX(vals[1]);

  return (
    <View>
      {formatLabel && (
        <View style={styles.labels}>
          {[vals[0], vals[1]].map((v, i) => (
            <View key={i} style={styles.label}>
              {labelIcon}
              <Text style={styles.labelText}>{formatLabel(v)}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.track} onLayout={onLayout}>
        <View style={styles.rail} />
        <View style={[styles.railFill, { left: lowX + THUMB / 2, width: Math.max(highX - lowX, 0) }]} />
        <View
          {...responders.low.panHandlers}
          style={[styles.thumb, { left: lowX }]}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        />
        <View
          {...responders.high.panHandlers}
          style={[styles.thumb, { left: highX }]}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        />
      </View>
    </View>
  );
}

const styles = themed(() => ({
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  // Mesmo tratamento das notas da home (RatingStars numberVariant="meta").
  labelText: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  track: {
    height: THUMB,
    justifyContent: 'center',
  },
  rail: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  railFill: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.bordeaux ?? colors.accent,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.18,
      shadowRadius: 3,
      elevation: 3,
    }),
  },
}));
