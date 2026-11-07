import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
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
  /**
   * Escurecimento uniforme sobre a foto inteira, de 0 a 1.
   *
   * Diferente do gradiente: age na imagem toda, inclusive onde não há texto.
   * Serve para a foto parar de competir com o que está em cima dela — vale
   * no hero, onde há título grande e chrome de vidro sobre o terço superior,
   * e não vale em card pequeno, que ficaria apagado.
   *
   * O §10 limita o quanto isto pode subir: "sem deixar toda a imagem
   * excessivamente escura". Acima de ~0,25 a fotografia deixa de ser
   * fotografia e vira textura.
   */
  dim?: number;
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
export function PhotoScrim({ height = 0.62, dim = 0, style }: Props) {
  return (
    <>
      {dim > 0 && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            // Tinta da marca, não preto puro: preto sobre foto quente deixa
            // a imagem acinzentada, e o creme do app estranha.
            { backgroundColor: INK, opacity: dim },
          ]}
        />
      )}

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
    </>
  );
}

/** `ink.950` — o mesmo fundo escuro do tema, para o véu não puxar cinza. */
const INK = '#140D0F';
