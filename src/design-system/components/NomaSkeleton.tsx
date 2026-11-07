import React, { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { useMotion } from '../useReducedMotion';

interface BoxProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Bloco de carregamento — §7 `NomaSkeleton`.
 *
 * A regra do §7 é que o esqueleto tenha "o mesmo layout do conteúdo final".
 * É por isso que as variantes abaixo são `Card`, `Row` e `Photo` em vez de um
 * retângulo genérico: um esqueleto com proporção diferente do conteúdo faz a
 * tela saltar quando os dados chegam, que é pior do que não ter esqueleto.
 */
export function NomaSkeleton({ width = '100%', height = 14, radius: r, style }: BoxProps) {
  const motion = useMotion();
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    if (motion.reduced) {
      // Reduce Motion: fica estático num valor médio. O esqueleto ainda
      // comunica "carregando" pela forma, sem nada piscando na tela.
      pulse.value = 0.5;
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
  }, [motion.reduced, pulse]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.box,
        { width, height, borderRadius: r ?? radius.xs },
        animatedStyle,
        style,
      ]}
    />
  );
}

/** Esqueleto da linha de lugar — espelha `NomaVenueListCard`. */
export function NomaSkeletonRow() {
  return (
    <View style={styles.row}>
      <NomaSkeleton
        width={layout.venueCardImage}
        height={layout.venueCardImage}
        radius={radius.sm}
      />
      <View style={styles.rowBody}>
        <NomaSkeleton width="72%" height={18} />
        <NomaSkeleton width="48%" height={13} />
        <NomaSkeleton width="60%" height={13} />
      </View>
    </View>
  );
}

/** Esqueleto do card fotográfico — espelha `NomaHighlightCard`. */
export function NomaSkeletonCard({ aspect = 1.4 }: { aspect?: number }) {
  return (
    <View style={styles.card}>
      <NomaSkeleton width="100%" height={200 / aspect} radius={radius.lg} />
      <NomaSkeleton width="64%" height={18} />
      <NomaSkeleton width="40%" height={13} />
    </View>
  );
}

const styles = styled((t) => ({
  box: {
    backgroundColor: t.bg.surfaceAlt,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
  },
  rowBody: {
    flex: 1,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  card: {
    gap: spacing.sm,
  },
}));
