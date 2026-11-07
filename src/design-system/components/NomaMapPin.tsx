import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
// `GlassIcon` é a taça do Lucide e `PlateIcon` é a xícara — os nomes do
// wrapper não batem com os desenhos, mas trocá-los mexeria em 59 chamadas
// fora deste redesign.
import { ForkKnifeIcon, GlassIcon, PlateIcon } from '@/components/icons/Icons';
import type { PlaceCategory } from '@/types';
import { styled, theme } from '../runtime';
import { radius } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { useMotion } from '../useReducedMotion';

const SIZE = 38;
const SELECTED_SCALE = 1.28;

const CATEGORY_ICON: Record<PlaceCategory, (c: string, s: number) => React.ReactNode> = {
  restaurant: (c, s) => <ForkKnifeIcon size={s} color={c} />,
  bar: (c, s) => <GlassIcon size={s} color={c} />,
  cafe: (c, s) => <PlateIcon size={s} color={c} />,
  bakery: (c, s) => <PlateIcon size={s} color={c} />,
  rooftop: (c, s) => <GlassIcon size={s} color={c} />,
  wine_bar: (c, s) => <GlassIcon size={s} color={c} />,
  speakeasy: (c, s) => <GlassIcon size={s} color={c} />,
};

interface PinProps {
  category: PlaceCategory;
  selected?: boolean;
}

/**
 * Pino do mapa — §7 `NomaMapPin`.
 *
 * O §8 pede que o pino selecionado tenha "halo e elevação visual" e cresça
 * com mola discreta (§12). O halo é um anel de luz atrás do pino — sobre um
 * mapa cheio de pinos iguais, o aumento sozinho não basta para o olho achar
 * qual foi tocado.
 */
export function NomaMapPin({ category, selected }: PinProps) {
  const t = theme;
  const motion = useMotion();
  const scale = useSharedValue(1);
  const halo = useSharedValue(0);

  useEffect(() => {
    const target = selected ? SELECTED_SCALE : 1;
    scale.value = motion.useSpring
      ? withSpring(target, motion.spring)
      : withTiming(target, motion.timing.fast);
    halo.value = withTiming(selected ? 1 : 0, motion.timing.normal);
  }, [selected, scale, halo, motion.useSpring, motion.spring, motion.timing.fast, motion.timing.normal]);

  const pinStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: halo.value * 0.3,
    transform: [{ scale: 1 + halo.value * 0.95 }],
  }));

  return (
    <View style={styles.pinWrap}>
      <Animated.View style={[styles.halo, haloStyle]} pointerEvents="none" />
      <Animated.View style={[styles.pin, selected && styles.pinSelected, pinStyle]}>
        {CATEGORY_ICON[category](t.text.onAccent, 18)}
      </Animated.View>
    </View>
  );
}

interface ClusterProps {
  count: number;
}

/**
 * Agrupamento de pinos — variante `clustered` do §7.
 *
 * Cresce com a quantidade, mas em três degraus e não continuamente: um
 * círculo proporcional a 400 lugares cobriria meio mapa.
 */
export function NomaMapCluster({ count }: ClusterProps) {
  const size = count >= 100 ? 54 : count >= 20 ? 46 : 40;

  return (
    <View style={[styles.cluster, { width: size, height: size }]}>
      <Text style={[styles.clusterText, tabularNums]} maxFontSizeMultiplier={1.2}>
        {count > 999 ? '999+' : count}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  pinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    // Espaço para o halo crescer sem ser recortado pelo marcador do mapa.
    width: SIZE * 2.2,
    height: SIZE * 2.2,
  },
  halo: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    backgroundColor: t.accent.fill,
  },
  pin: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.fill,
    borderWidth: 2,
    borderColor: t.text.onAccent,
    ...t.elevation.card,
  },
  pinSelected: {
    backgroundColor: t.accent.strong,
    ...t.elevation.floating,
  },
  cluster: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.surface,
    borderWidth: 2,
    borderColor: t.accent.fill,
    ...t.elevation.card,
  },
  clusterText: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
}));
