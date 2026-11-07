import React, { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { radius, spacing, styled, useMotion } from '@/design-system';

interface Props {
  style?: StyleProp<ViewStyle>;
}

const DOTS = 3;
const DOT = 8;

/**
 * Carregamento de tela inteira.
 *
 * Enquanto a primeira carga não termina, a tela mostra só isto — nada de
 * dados provisórios, estados vazios piscando ou um loader por seção.
 *
 * Três pontos em bordô no lugar do `ActivityIndicator` do sistema: a roda
 * nativa é a mesma de qualquer app e não tem nada da marca. Os pontos
 * pulsam em sequência, que é movimento suficiente para comunicar espera sem
 * virar espetáculo.
 */
export function ScreenLoader({ style }: Props) {
  return (
    <View
      style={[styles.wrap, style]}
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
    >
      <View style={styles.row}>
        {Array.from({ length: DOTS }, (_, i) => (
          <Dot key={i} index={i} />
        ))}
      </View>
    </View>
  );
}

function Dot({ index }: { index: number }) {
  const motion = useMotion();
  const progress = useSharedValue(0.35);

  useEffect(() => {
    if (motion.reduced) {
      // Reduce Motion: os três pontos ficam parados e visíveis. A forma já
      // diz "carregando"; o que a preferência pede é que nada se mexa.
      progress.value = 0.8;
      return;
    }
    const step = 160;
    progress.value = withRepeat(
      withSequence(
        // O atraso por ponto é o que faz a onda andar da esquerda para a
        // direita em vez de os três piscarem juntos.
        withTiming(0.35, { duration: index * step }),
        withTiming(1, { duration: 320 }),
        withTiming(0.35, { duration: 320 }),
        withTiming(0.35, { duration: (DOTS - index) * step }),
      ),
      -1,
      false,
    );
  }, [index, motion.reduced, progress]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.8 + progress.value * 0.2 }],
  }));

  return <Animated.View style={[styles.dot, animated]} />;
}

const styles = styled((t) => ({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.canvas,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: radius.pill,
    backgroundColor: t.accent.ink,
  },
}));
