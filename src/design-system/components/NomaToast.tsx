import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, CloseIcon } from '@/components/icons/Icons';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { useMotion } from '../useReducedMotion';
import { GlassSurface } from './GlassSurface';

export type ToastKind = 'success' | 'error' | 'info';

interface Props {
  kind?: ToastKind;
  message: string;
  visible: boolean;
  /** Desloca o toast para cima — passe a altura da navbar quando houver uma. */
  bottomOffset?: number;
}

/**
 * Toast — §7 `NomaToast`.
 *
 * A regra do §7 é "feedback curto, sem cobrir CTA". O `bottomOffset` existe
 * por isso: quem monta a tela sabe o que tem embaixo, e o toast se afasta.
 * Ancorado no rodapé porque é de onde vêm as ações que ele confirma.
 *
 * Vidro, e não superfície sólida: é chrome passageiro sobre o conteúdo, e a
 * regra do redesign diz que chrome flutua.
 */
export function NomaToast({ kind = 'info', message, visible, bottomOffset = 0 }: Props) {
  const t = theme;
  const insets = useSafeAreaInsets();
  const motion = useMotion();

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(visible ? 1 : 0, motion.timing.normal);
  }, [visible, progress, motion.timing.normal]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 16 }],
  }));

  const accent =
    kind === 'success' ? t.status.success : kind === 'error' ? t.status.error : t.accent.ink;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[
        styles.wrap,
        { bottom: insets.bottom + bottomOffset + spacing.lg },
        animatedStyle,
      ]}
    >
      <GlassSurface radius={radius.pill} contentStyle={styles.inner}>
        {/* Ícone além da cor: o §11 não aceita sucesso e erro distinguíveis
            só pelo tom. */}
        <View style={[styles.dot, { backgroundColor: accent }]}>
          {kind === 'error' ? (
            <CloseIcon size={12} color={t.text.onAccent} />
          ) : (
            <CheckIcon size={12} color={t.text.onAccent} />
          )}
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
      </GlassSurface>
    </Animated.View>
  );
}

const styles = styled((t) => ({
  wrap: {
    position: 'absolute',
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    alignItems: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    ...typography.body,
    color: t.text.primary,
    flexShrink: 1,
  },
}));
