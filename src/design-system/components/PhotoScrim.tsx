import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../runtime';

interface Props {
  /**
   * Quanto da altura da foto o véu ocupa, de 0 a 1.
   *
   * O §10 pede o gradiente "localizado no rodapé, sem deixar toda a imagem
   * excessivamente escura" — por isso o padrão cobre pouco mais de metade, e
   * não a foto inteira. Suba só quando houver muito texto sobre a imagem.
   */
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Véu de leitura sobre fotografia — §10.
 *
 * Todo texto sobre foto precisa dele: o §3 exige 4,5:1 de contraste efetivo
 * para corpo de texto sobre imagem, e nenhuma fotografia garante isso
 * sozinha. Branco sobre o fim deste gradiente dá 19:1 no claro e 21:1 no
 * escuro (ver `npm run check:contrast`).
 *
 * Tem que ser uma peça só porque a tentação, em cada card, é escurecer "só
 * um pouquinho mais" — e aí cada foto do app tem um véu diferente.
 */
export function PhotoScrim({ height = 0.62, style }: Props) {
  return (
    <LinearGradient
      colors={theme.overlay.photoGradient}
      // Concentra a transição no terço inferior: uma parada intermediária
      // evita a banda dura que duas paradas produzem sobre foto.
      locations={[0, 0.45, 1]}
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { top: `${Math.round((1 - height) * 100)}%` },
        style,
      ]}
    />
  );
}
