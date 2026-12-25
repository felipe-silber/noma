import React from 'react';
import { View } from 'react-native';
import { STORY_H, STORY_W } from './constants';

/**
 * Miniatura: desenha o story 1080×1920 reduzido por `scale` (ex.: 0.092 no seletor
 * da sheet). Escala a partir do canto superior esquerdo, compensando o centro.
 */
export function StoryPreview({ scale, children, radius = 16 }: { scale: number; children: React.ReactNode; radius?: number }) {
  const w = Math.round(STORY_W * scale);
  const h = Math.round(STORY_H * scale);
  return (
    <View style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden' }} pointerEvents="none">
      <View
        style={{
          width: STORY_W,
          height: STORY_H,
          transform: [{ translateX: -(STORY_W - w) / 2 }, { translateY: -(STORY_H - h) / 2 }, { scale }],
        }}
      >
        {children}
      </View>
    </View>
  );
}
