import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { radius as dsRadius } from '../tokens/layout';
import { styled, theme } from '../runtime';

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
  highlight = true,
  border = true,
  intensity,
  style,
  contentStyle,
}: Props) {
  const g = theme.glass;

  return (
    <View style={[styles.clip, { borderRadius: radius }, style]}>
      <BlurView
        intensity={intensity ?? g.intensity}
        tint={g.tint}
        // Sem isto o Android renderiza um retângulo semitransparente e nada
        // mais. A variante `Sdk31Plus` evita o custo de desempenho que a
        // implementação tem em versões antigas.
        blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
        style={StyleSheet.absoluteFill}
      />

      {/* Camada de cor sobre o desfoque. */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: g.base }]} />

      {highlight && (
        <LinearGradient
          colors={[g.border, 'transparent']}
          style={[styles.highlight, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
          pointerEvents="none"
        />
      )}

      {border && (
        <View
          pointerEvents="none"
          style={[styles.border, { borderRadius: radius, borderColor: g.border }]}
        />
      )}

      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = styled(() => ({
  clip: {
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    // Alto o bastante para o brilho ter de onde decair, baixo o bastante para
    // não virar um degradê que se lê como gradiente em vez de luz.
    height: 24,
    opacity: 0.6,
  },
  border: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
}));
