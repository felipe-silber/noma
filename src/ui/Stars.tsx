import React, { useRef } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '@/theme';
import { formatScore } from './format';
import { styled } from '@/design-system';

/** Toque: quanto o dedo pode andar e quanto tempo pode ficar. Arraste: quanto anda antes de valer. */
const TAP_SLOP = 8;
const TAP_MS = 500;
const DRAG_SLOP = 14;

const STAR = 'M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.1L12 16.85 6.5 19.75l1.05-6.1L3.1 9.3l6.15-.9z';

function StarShape({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={STAR} fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
    </Svg>
  );
}

/** Uma estrela com preenchimento parcial (0–1). */
export function PartialStar({
  fraction,
  size,
  color = colors.star,
  off = colors.starOff,
}: {
  fraction: number;
  size: number;
  color?: string;
  off?: string;
}) {
  const f = Math.max(0, Math.min(1, fraction));
  return (
    <View style={{ width: size, height: size }}>
      <StarShape size={size} color={off} />
      {f > 0 ? (
        <View style={[styles.clip, { width: size * f, height: size }]}>
          <StarShape size={size} color={color} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Exibição de nota: 5 estrelas com preenchimento parcial (4,2 = quatro e 20%
 * da quinta).
 */
export function Stars({
  value,
  size = 13,
  gap = 2,
  color,
  off,
  style,
}: {
  value: number;
  size?: number;
  gap?: number;
  color?: string;
  off?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[styles.row, { gap }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${formatScore(value)} de 5 estrelas`}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <PartialStar key={i} fraction={value - i} size={size} color={color} off={off} />
      ))}
    </View>
  );
}

/**
 * Entrada de nota por toque ou arraste. A nota sai da posição do dedo na
 * linha inteira (metade esquerda da estrela = meia nota), então não é preciso
 * acertar um alvo de meia estrela — dá para deslizar até o valor.
 */
export function StarInput({
  value,
  onChange,
  size = 40,
  gap,
  half = true,
  accessibilityLabel = 'Nota',
  style,
}: {
  value: number;
  onChange: (v: number) => void;
  size?: number;
  gap?: number;
  half?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const width = useRef(0);
  const last = useRef(value);
  last.current = value;

  const fromX = (x: number) => {
    const w = width.current;
    if (w <= 0) return last.current;
    // Distância entre o início de uma estrela e o da próxima.
    const pitch = gap != null ? size + gap : (w - size) / 4;
    const i = Math.max(0, Math.min(4, Math.floor((x + (pitch - size) / 2) / pitch)));
    const within = (x - i * pitch) / size;
    const v = half && within < 0.5 ? i + 0.5 : i + 1;
    return Math.max(half ? 0.5 : 1, Math.min(5, v));
  };

  const pick = (x: number) => {
    const v = fromX(x);
    if (v !== last.current) {
      Haptics.selectionAsync().catch(() => {});
      last.current = v;
      onChange(v);
    }
  };

  /*
   * O toque só vale quando é intencional. Antes a nota mudava no instante em
   * que o dedo encostava e em qualquer movimento por cima, e quem rolava a
   * tela ou só encostava sem querer trocava a nota.
   *
   *   toque    dedo sobe sem ter andado (≤ TAP_SLOP) e em menos de TAP_MS
   *   arraste  só depois de DRAG_SLOP na horizontal, e mais horizontal que
   *            vertical; a partir daí o dedo manda até soltar
   *   rolagem  qualquer movimento vertical antes disso devolve o gesto ao
   *            ScrollView e não muda nada
   */
  const gesture = useRef({ x: 0, y: 0, t: 0, dragging: false, cancelled: false });

  return (
    <View
      style={[styles.row, gap != null ? { gap } : styles.spread, styles.input, style]}
      onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      // Enquanto não virou arraste, a rolagem pode levar o gesto.
      onResponderTerminationRequest={() => !gesture.current.dragging}
      onResponderGrant={(e) => {
        gesture.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now(), dragging: false, cancelled: false };
      }}
      onResponderMove={(e) => {
        const g = gesture.current;
        if (g.cancelled) return;
        const dx = Math.abs(e.nativeEvent.pageX - g.x);
        const dy = Math.abs(e.nativeEvent.pageY - g.y);
        if (!g.dragging) {
          if (dy > TAP_SLOP && dy >= dx) {
            g.cancelled = true;
            return;
          }
          if (dx < DRAG_SLOP || dx < dy * 1.5) return;
          g.dragging = true;
        }
        pick(e.nativeEvent.locationX);
      }}
      onResponderRelease={(e) => {
        const g = gesture.current;
        if (g.cancelled || g.dragging) return;
        const moved = Math.hypot(e.nativeEvent.pageX - g.x, e.nativeEvent.pageY - g.y);
        if (moved <= TAP_SLOP && Date.now() - g.t <= TAP_MS) pick(e.nativeEvent.locationX);
      }}
      onResponderTerminate={() => {
        gesture.current.cancelled = true;
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 5, now: value, text: `${formatScore(value)} de 5` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const step = half ? 0.5 : 1;
        onChange(
          e.nativeEvent.actionName === 'increment' ? Math.min(5, value + step) : Math.max(half ? 0.5 : 1, value - step),
        );
      }}
      hitSlop={{ top: 4, bottom: 4 }}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} pointerEvents="none">
          <PartialStar fraction={value - i} size={size} />
        </View>
      ))}
    </View>
  );
}

/** Nota em Fraunces bordô com estrela pequena opcional ("4,5", "★ 4,7"). */
export function Score({
  value,
  size = 18,
  color = colors.ink,
}: {
  value: number;
  size?: number;
  color?: string;
}) {
  return <Text style={[styles.score, { fontSize: size, color }]}>{formatScore(value)}</Text>;
}

/** Nota numérica da regra única: estrela amarela + número na cor do texto ("★ 4,8"). */
export function ScoreStar({
  value,
  style,
  size,
}: {
  value: number;
  style?: StyleProp<TextStyle>;
  /** Tamanho da estrela; padrão ≈ 0,85× o corpo do número. */
  size?: number;
}) {
  const fs = (StyleSheet.flatten(style) as TextStyle | undefined)?.fontSize ?? 14;
  return (
    <View style={styles.scoreStarRow} accessible accessibilityLabel={`Nota ${formatScore(value)}`}>
      <PartialStar fraction={1} size={size ?? Math.round(fs * 0.85)} />
      <Text style={style}>{formatScore(value)}</Text>
    </View>
  );
}

/**
 * Linhas Comida / Serviço / Ambiente com estrelas e valor (Avaliação, story).
 */
export function RatingRows({
  food,
  service,
  ambience,
  starSize = 14,
  light,
  style,
}: {
  food: number;
  service: number;
  ambience: number;
  starSize?: number;
  /** Sobre fundo escuro/foto. */
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const rows: [string, number][] = [
    ['Comida', food],
    ['Serviço', service],
    ['Ambiente', ambience],
  ];
  return (
    <View style={[styles.rows, style]}>
      {rows.map(([label, v]) => (
        <View key={label} style={styles.ratingRow}>
          <Text style={[styles.rowLabel, light && { color: colors.onPhotoMuted }]}>{label}</Text>
          <Stars
            value={v}
            size={starSize}
            color={colors.star}
            off={light ? 'rgba(255,255,255,0.3)' : colors.starOff}
          />
          <Text style={[styles.rowValue, light && { color: colors.white }]}>{formatScore(v)}</Text>
        </View>
      ))}
    </View>
  );
}

/** Barras "O que a comunidade diz". */
export function CommunityBars({
  food,
  service,
  ambience,
}: {
  food: number;
  service: number;
  ambience: number;
}) {
  const rows: [string, number][] = [
    ['Comida', food],
    ['Serviço', service],
    ['Ambiente', ambience],
  ];
  return (
    <View style={styles.rows}>
      {rows.map(([label, v]) => (
        <View key={label} style={styles.barRow}>
          <Text style={styles.barLabel}>{label}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${Math.max(0, Math.min(1, v / 5)) * 100}%` }]} />
          </View>
          <Text style={styles.barValue}>{v > 0 ? formatScore(v) : '–'}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = styled(() => ({
  scoreStarRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  spread: { justifyContent: 'space-between' },
  input: { paddingVertical: 6 },
  flex1: { flex: 1 },
  clip: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  score: { fontFamily: fonts.heading, fontVariant: ['tabular-nums'] },
  rows: { gap: 14 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { width: 76, fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  rowValue: {
    marginLeft: 'auto',
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  barLabel: { width: 76, fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  barTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3, backgroundColor: colors.fill },
  barValue: {
    width: 30,
    textAlign: 'right',
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
}));
