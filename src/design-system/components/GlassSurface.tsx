import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius as dsRadius } from '../tokens/layout';
import { Glass } from '@/ui/Glass';

interface Props {
  children?: React.ReactNode;
  /** Raio do vidro. Use `concentricRadius` para peças aninhadas. */
  radius?: number;
  /**
   * Realce especular na aresta superior — o brilho que faz a peça ler como
   * placa de vidro em vez de retângulo translúcido. Desligue em superfícies
   * grandes, onde vira um degradê visível em vez de um brilho.
   */
  highlight?: boolean;
  /** Borda de 1px. Ligada por padrão: é o que recorta o vidro do fundo. */
  border?: boolean;
  /** Sobrepõe a intensidade do tema. */
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  /** Estilo do conteúdo, dentro do vidro. */
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Chrome de vidro — a única receita de vidro do app.
 *
 * A regra do redesign é que o conteúdo seja opaco e editorial, e o chrome
 * flutue por cima deixando o conteúdo passar. Toda barra, cluster de
 * controle, cabeçalho condensado e cartucho sobre o mapa é feito desta peça.
 * Se uma tela precisa de vidro e não usa isto, vão existir dois vidros
 * diferentes no app — que é como o problema começa.
 *
 * Três camadas, nesta ordem:
 *
 *   1. o desfoque do que está atrás;
 *   2. uma camada de cor (`glass.base`), sem a qual o desfoque puro fica
 *      cinza e sujo sobre fotografia;
 *   3. a aresta — borda de 1px e, opcionalmente, o realce especular no topo.
 *
 * No Android o desfoque só existe a partir do SDK 31; abaixo disso o
 * componente cai na camada de cor sozinha, que tem opacidade alta o bastante
 * para o conteúdo continuar legível. O §12 já prevê esse tipo de ajuste por
 * plataforma.
 */
export function GlassSurface({
  children,
  radius = dsRadius.lg,
  style,
  contentStyle,
}: Props) {
  // Desde o redesign, o vidro legado é o mesmo `Glass` (receita light) do handoff.
  return (
    <Glass variant="light" radius={radius} style={style}>
      <View style={contentStyle}>{children}</View>
    </Glass>
  );
}
