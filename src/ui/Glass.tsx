/**
 * Liquid Glass do noma — o único vidro do app (`docs/01-design-system.md`).
 *
 * Quatro receitas:
 *   light  branco translúcido — tab bar, botões sobre fundo claro, sheets, cards
 *   clear  quase transparente — sobre fotos e fundos bordô
 *   dark   bordô escuro translúcido — badges e legendas sobre foto
 *   tint   degradê bordô sólido — botão primário e "+" central
 *
 * iOS 26+: `light` e `clear` usam o vidro nativo (`expo-glass-effect`) quando o
 * módulo está no binário. Nos demais casos (iOS antigo, Android, build sem o
 * módulo): `BlurView` + degradê + borda de 1px + brilho no canto superior
 * esquerdo, como no CSS do protótipo. No Android o blur é caro e só existe a
 * partir do SDK 31, então o degradê fica mais opaco para compensar.
 */
import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { requireOptionalNativeModule } from 'expo';
import { getActiveColorScheme, glass, shadow, type GlassVariant } from '@/theme';
import { styled } from '@/design-system';

type NativeGlass = typeof import('expo-glass-effect');

/** Carrega o vidro nativo só se o módulo existir no binário (dev build antigo não tem). */
const nativeGlass: NativeGlass | null = (() => {
  if (Platform.OS !== 'ios') return null;
  try {
    if (!requireOptionalNativeModule('ExpoGlassEffect')) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-glass-effect') as NativeGlass;
    return mod.isLiquidGlassAvailable() ? mod : null;
  } catch {
    return null;
  }
})();

export const hasNativeGlass = nativeGlass != null;

const ANDROID = Platform.OS === 'android';

/** No Android o degradê fica mais denso: o blur é fraco ou inexistente. */
const ANDROID_GRADIENT: Record<'light' | 'clear' | 'frost' | 'dark', readonly [string, string, ...string[]]> = {
  frost: ['rgba(255,255,255,0.90)', 'rgba(255,255,255,0.76)'],
  light: ['rgba(255,255,255,0.96)', 'rgba(255,255,255,0.88)'],
  clear: ['rgba(255,255,255,0.40)', 'rgba(255,255,255,0.24)', 'rgba(255,255,255,0.30)'],
  dark: ['rgba(42,10,18,0.78)', 'rgba(42,10,18,0.62)'],
};

/** Android no escuro: `light` e `frost` viram bordô-escuro mais denso. */
const ANDROID_GRADIENT_DARK: Partial<typeof ANDROID_GRADIENT> = {
  frost: ['rgba(58,28,36,0.92)', 'rgba(34,16,22,0.88)'],
  light: ['rgba(62,30,38,0.66)', 'rgba(38,18,24,0.54)'],
  clear: ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.10)'],
};

export interface GlassProps extends ViewProps {
  variant?: GlassVariant;
  /** Raio. Um número; 999 vira pílula. */
  radius?: number;
  /** Sombra externa da receita. Desligue quando a peça está dentro de outra de vidro. */
  shadowed?: boolean;
  /** Força o fallback (ex.: dentro de captura offscreen do story). */
  noNative?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function Glass({
  variant = 'light',
  radius = 20,
  shadowed = true,
  noNative,
  style,
  children,
  ...rest
}: GlassProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const {
    // O que é de layout externo fica no invólucro; o resto, dentro do vidro.
    margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical,
    position, top, left, right, bottom, width, height, minWidth, maxWidth, minHeight, maxHeight,
    flex, flexGrow, flexShrink, flexBasis, alignSelf, zIndex, transform, opacity,
    ...inner
  } = flat;
  const outer: ViewStyle = {
    margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical,
    position, top, left, right, bottom, width, height, minWidth, maxWidth, minHeight, maxHeight,
    flex, flexGrow, flexShrink, flexBasis, alignSelf, zIndex, transform, opacity,
    borderRadius: radius,
  };

  const isDark = getActiveColorScheme() === 'dark';
  const recipe = glass[variant];
  const shadowStyle = shadowed ? shadow(recipe.shadow, variant === 'light' ? 6 : 8) : null;
  const fill: ViewStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius };

  if (variant === 'tint') {
    return (
      <View style={[outer, shadowStyle]} {...rest}>
        <View style={[styles.clip, { borderRadius: radius }, inner, styles.full]}>
          <LinearGradient
            colors={glass.tint.gradient}
            locations={[0, 0.72]}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={fill}
          />
          <View pointerEvents="none" style={[fill, styles.innerTop, { borderTopColor: glass.tint.highlight }]} />
          {children}
        </View>
      </View>
    );
  }

  const r = glass[variant];
  const useNative = nativeGlass && !noNative && variant !== 'dark';
  const NativeView = nativeGlass?.GlassView;

  return (
    <View style={[outer, shadowStyle]} {...rest}>
      <View style={[styles.clip, { borderRadius: radius }, inner, styles.full]}>
        {useNative && NativeView ? (
          <NativeView
            glassEffectStyle={variant === 'light' ? 'regular' : 'clear'}
            colorScheme={isDark ? 'dark' : 'light'}
            tintColor={
              variant === 'light'
                ? isDark ? 'rgba(62,30,38,0.28)' : 'rgba(255,255,255,0.72)'
                : variant === 'frost'
                  ? isDark ? 'rgba(58,28,36,0.6)' : 'rgba(255,255,255,0.45)'
                  : 'rgba(42,10,18,0.34)'
            }
            style={fill}
          />
        ) : (
          <>
            {variant === 'clear' ? <View style={[fill, { backgroundColor: isDark ? 'rgba(0,0,0,0.16)' : glass.clear.backing }]} /> : null}
            {!ANDROID || Number(Platform.Version) >= 31 ? (
              <BlurView
                intensity={r.blur * (ANDROID ? 1.2 : 2.4)}
                tint={r.tint}
                blurMethod={ANDROID ? 'dimezisBlurViewSdk31Plus' : undefined}
                style={fill}
              />
            ) : null}
            <LinearGradient
              colors={ANDROID ? ((isDark && ANDROID_GRADIENT_DARK[variant as 'light']) || ANDROID_GRADIENT[variant as 'light']) : (r.gradient as unknown as [string, string, ...string[]])}
              locations={variant === 'clear' ? [0, 0.58, 1] : undefined}
              start={{ x: 0.25, y: 0 }}
              end={{ x: 0.75, y: 1 }}
              style={fill}
            />
            {/* Brilho radial do canto superior esquerdo. */}
            <LinearGradient
              pointerEvents="none"
              colors={glass.sheen}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.55, y: 0.6 }}
              style={fill}
            />
          </>
        )}
        <View pointerEvents="none" style={[fill, styles.border, { borderColor: r.border }]} />
        <View pointerEvents="none" style={[fill, styles.innerTop, isDark && { borderTopColor: 'rgba(255,255,255,0.16)' }]} />
        {children}
      </View>
    </View>
  );
}

const styles = styled(() => ({
  clip: { overflow: 'hidden' },
  full: { flexGrow: 1 },
  border: { borderWidth: 1 },
  innerTop: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(255,255,255,0.75)',
  },
}));
