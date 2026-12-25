// noma — design tokens (claro + escuro). Fonte da verdade: docs/01-design-system.md
export type Scheme = 'light' | 'dark';

export const palettes = {
  light: {
    bg: '#FBF8F5', surface: '#FFFFFF', ink: '#2a0a12', inkSoft: '#4a2a30', inkMuted: '#7a5a60', inkFaint: '#8a6a70',
    brand: '#5d1223', brandPressed: '#3e0b17', tintFrom: '#7a2236', tintTo: '#5d1223', onTint: '#FBF8F5',
    placeholder: '#E8D8D0', line: '#E9CFCB', lineSoft: '#EADBD3', star: '#F2C94C', starOff: '#E6D9D3', chevron: '#B59BA0',
  },
  dark: {
    bg: '#16080C', surface: '#231117', ink: '#F7ECE8', inkSoft: '#B79AA0', inkMuted: '#B79AA0', inkFaint: '#8a6a70',
    brand: '#E9A3B1', brandPressed: '#F1B8C3', tintFrom: '#8A2A41', tintTo: '#6A1A2E', onTint: '#FBF8F5',
    placeholder: '#442A2F', line: 'rgba(247,236,232,0.10)', lineSoft: 'rgba(247,236,232,0.06)', star: '#F2C94C', starOff: '#432B30', chevron: '#8a6a70',
  },
} as const;

// Cores que não mudam com o tema
export const fixed = {
  mustard: '#E3A33B', gold: '#D9A93A', bronze: '#C98552', silver: '#A9B1B9', platinum: '#9FC7C9',
  tomato: '#C2452D', olive: '#8BA05A', white: '#FFFFFF',
} as const;

export const fonts = {
  heading: 'Fraunces_600SemiBold',
  headingMedium: 'Fraunces_500Medium',
  headingItalic: 'Fraunces_500Medium_Italic',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const radius = { chip: 99, card: 20, cardLg: 28, sheet: 30, field: 16, thumb: 12, row: 20 } as const;
export const space = { screenX: 20, gap: 12, cardPad: 16 } as const;
export const text = {
  label: { fontSize: 12, letterSpacing: 0.96, textTransform: 'uppercase' as const, fontFamily: fonts.bodySemi },
  caption: { fontSize: 11 }, small: { fontSize: 12 }, body: { fontSize: 14 }, bodyLg: { fontSize: 15 },
  title: { fontSize: 22, fontFamily: fonts.heading }, screenTitle: { fontSize: 34, fontFamily: fonts.heading },
} as const;

// Liquid Glass — receitas. Em RN: BlurView (expo-blur) + LinearGradient + borda + sombra.
// `light` muda com o tema; clear, dark e tint são iguais (tint usa tintFrom/tintTo da paleta).
export const glass = {
  light: {
    light: { blur: 26, tint: 'light' as const, gradient: ['rgba(255,255,255,0.86)', 'rgba(255,255,255,0.54)'], border: 'rgba(255,255,255,0.96)', shadow: { color: '#2a0a12', opacity: 0.12, radius: 32, y: 12 } },
    dark:  { blur: 26, tint: 'dark' as const,  gradient: ['rgba(62,30,38,0.80)', 'rgba(38,18,24,0.64)'], border: 'rgba(255,255,255,0.14)', shadow: { color: '#000000', opacity: 0.45, radius: 32, y: 12 } },
  },
  clear: { blur: 24, tint: 'light' as const, gradient: ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.16)'], border: 'rgba(255,255,255,0.48)', shadow: { color: '#2a0a12', opacity: 0.22, radius: 30, y: 10 } },
  overPhoto: { blur: 24, tint: 'dark' as const, gradient: ['rgba(42,10,18,0.58)', 'rgba(42,10,18,0.36)'], border: 'rgba(255,255,255,0.24)', shadow: { color: '#140408', opacity: 0.3, radius: 30, y: 10 } },
  highlight: { light: 'rgba(255,255,255,0.5)', dark: 'rgba(255,255,255,0.22)' },
} as const;
// No ThemeProvider: glass.surface = scheme === 'dark' ? glass.light.dark : glass.light.light
