import React, { useCallback } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { pressScale } from '../tokens/motion';
import { useMotion } from '../useReducedMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Retorno tátil. O §8 pede haptic "para seleção de pin e alternância" — não
   * para todo toque. Deixe desligado em botões comuns; ligue em seleção,
   * alternância e em salvar/curtir.
   */
  haptic?: 'none' | 'selection' | 'light' | 'medium';
  /** Escala do estado pressionado. */
  scale?: number;
  disabled?: boolean;
}

/**
 * Pressable com a resposta de toque padrão do app.
 *
 * O §8 exige "resposta visual imediata" e animações de 150–250 ms. Antes do
 * redesign isso era um `opacity: pressed ? 0.85 : 1` reescrito em cada
 * componente, com um valor diferente em cada um. Aqui é um encolhimento de
 * 3% em 150 ms, igual em toda peça tocável.
 *
 * Com Reduce Motion ligado a escala não acontece — mas o haptic sim, porque
 * a preferência é sobre movimento, não sobre feedback.
 */
export function PressableScale({
  children,
  style,
  haptic = 'none',
  scale = pressScale,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const motion = useMotion();
  const progress = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: progress.value }],
  }));

  const handlePressIn = useCallback<NonNullable<PressableProps['onPressIn']>>(
    (e) => {
      progress.value = withTiming(motion.reduced ? 1 : scale, motion.timing.fast);

      if (haptic === 'selection') Haptics.selectionAsync().catch(() => {});
      else if (haptic === 'light') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } else if (haptic === 'medium') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }

      onPressIn?.(e);
    },
    [haptic, motion.reduced, motion.timing.fast, onPressIn, progress, scale],
  );

  const handlePressOut = useCallback<NonNullable<PressableProps['onPressOut']>>(
    (e) => {
      progress.value = withTiming(1, motion.timing.fast);
      onPressOut?.(e);
    },
    [motion.timing.fast, onPressOut, progress],
  );

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, animatedStyle, disabled && { opacity: 0.4 }]}
    >
      {children}
    </AnimatedPressable>
  );
}
