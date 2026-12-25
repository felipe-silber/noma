import { palettes, type Colors, type ColorScheme } from '../../theme/colors';
import type { Theme } from './types';

const STATUS_LIGHT = {
  success: '#247A54',
  warning: '#9D651D',
  error: '#B3261E',
  info: '#3367A8',
} as const;

const STATUS_DARK = {
  success: '#6FCF97',
  warning: '#E3A33B',
  error: '#F28B7A',
  info: '#8DB7F0',
} as const;

/**
 * Tema semântico a partir da paleta do handoff (`src/theme/colors.ts`).
 * Claro e escuro saem da mesma função: só mudam os valores de entrada.
 */
function makeTheme(c: Colors, scheme: ColorScheme): Theme {
  const dark = scheme === 'dark';
  return {
    scheme,

    bg: {
      canvas: c.cream,
      surface: c.surface,
      surfaceAlt: c.sand,
    },

    text: {
      primary: c.ink,
      secondary: c.inkSoft,
      muted: c.inkMuted,
      onAccent: dark ? '#FBF8F5' : c.cream,
    },

    accent: {
      fill: c.fill,
      ink: c.brand,
      strong: dark ? c.brandDark : c.brandDark,
      subtle: c.brandTint,
      onFillSubtle: 'rgba(255,255,255,0.22)',
    },

    border: {
      subtle: dark ? c.line : c.lineSoft,
      strong: c.inkFaint,
    },

    icon: {
      primary: c.brand,
    },

    overlay: {
      scrim: c.scrim,
      photoGradient: ['transparent', 'rgba(42,10,18,0.15)', 'rgba(42,10,18,0.85)'],
    },

    onPhoto: {
      text: c.white,
      textMuted: c.onPhotoMuted,
      veil: 'rgba(42,10,18,0.5)',
      viewer: 'rgba(20,4,8,0.96)',
      dimBase: '#2a0a12',
    },

    glass: dark
      ? { base: 'rgba(62,30,38,0.72)', border: 'rgba(255,255,255,0.14)', intensity: 40, tint: 'dark' }
      : { base: 'rgba(255,255,255,0.70)', border: 'rgba(255,255,255,0.96)', intensity: 26, tint: 'light' },

    status: dark ? STATUS_DARK : STATUS_LIGHT,

    rating: {
      fill: c.star,
      track: c.starOff,
    },
  };
}

export const lightTheme: Theme = makeTheme(palettes.light, 'light');
export const darkTheme: Theme = makeTheme(palettes.dark, 'dark');
