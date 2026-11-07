import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { STORY_HEIGHT, STORY_WIDTH } from './StoryStage';

/**
 * Fundo dos stories: bordô profundo com manchas de luz desfocadas.
 *
 * É desenhado em SVG (e não com blur) porque o card é exportado pelo view-shot:
 * gradientes radiais são rasterizados de forma previsível na captura, enquanto
 * `expo-blur` depende de composição nativa que nem sempre aparece na imagem.
 * As manchas são elipses grandes com gradiente radial que termina transparente,
 * o que dá a borda suave sem precisar de desfoque de verdade.
 */

/** Fundo sólido sob as manchas — nenhum pixel do card fica transparente. */
const BASE = '#1C080D';

/** Manchas de luz, do fundo para a frente. Posições em fração do card. */
const GLOWS = [
  { cx: 0.70, cy: 0.16, rx: 0.80, ry: 0.52, color: '#8A2C3F', opacity: 0.95 },
  { cx: 0.18, cy: 0.42, rx: 0.62, ry: 0.42, color: '#6B1E2E', opacity: 0.85 },
  { cx: 0.92, cy: 0.74, rx: 0.55, ry: 0.38, color: '#8A5233', opacity: 0.55 },
  { cx: 0.08, cy: 0.92, rx: 0.52, ry: 0.32, color: '#5A1824', opacity: 0.7 },
  { cx: 0.46, cy: 0.58, rx: 0.70, ry: 0.55, color: '#3A1019', opacity: 0.6 },
];

export function StoryBackdrop({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.canvas}>
      <Svg
        width={STORY_WIDTH}
        height={STORY_HEIGHT}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          {GLOWS.map((g, i) => (
            <RadialGradient key={i} id={`glow${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={g.color} stopOpacity={g.opacity} />
              <Stop offset="0.55" stopColor={g.color} stopOpacity={g.opacity * 0.45} />
              <Stop offset="1" stopColor={g.color} stopOpacity={0} />
            </RadialGradient>
          ))}
          {/* Vinheta: escurece as quatro bordas para o conteúdo ficar no centro. */}
          <RadialGradient id="vignette" cx="50%" cy="50%" r="50%">
            <Stop offset="0.45" stopColor="#120508" stopOpacity={0} />
            <Stop offset="1" stopColor="#120508" stopOpacity={0.72} />
          </RadialGradient>
        </Defs>

        <Rect x={0} y={0} width={STORY_WIDTH} height={STORY_HEIGHT} fill={BASE} />
        {GLOWS.map((g, i) => (
          <Ellipse
            key={i}
            cx={g.cx * STORY_WIDTH}
            cy={g.cy * STORY_HEIGHT}
            rx={g.rx * STORY_WIDTH}
            ry={g.ry * STORY_HEIGHT}
            fill={`url(#glow${i})`}
          />
        ))}
        <Ellipse
          cx={STORY_WIDTH / 2}
          cy={STORY_HEIGHT / 2}
          rx={STORY_WIDTH * 0.9}
          ry={STORY_HEIGHT * 0.72}
          fill="url(#vignette)"
        />
      </Svg>
      {children}
    </View>
  );
}

/** Tinta e tons derivados — compartilhados pelos dois stories. */
export const INK = '#F6EFE8';
export const INK_SOFT = 'rgba(246, 239, 232, 0.62)';
export const INK_FAINT = 'rgba(246, 239, 232, 0.40)';
export const RULE = 'rgba(246, 239, 232, 0.20)';

const styles = StyleSheet.create({
  canvas: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
  },
});
