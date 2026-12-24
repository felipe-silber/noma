// noma — design tokens (extraídos do canvas). Fonte da verdade: docs/01-design-system.md
export const colors = {
  brand: '#5d1223',        // bordô primário
  brandLight: '#7a2236',   // topo do degradê do botão primário / glass-tint
  brandDark: '#3e0b17',    // hover / pressed
  ink: '#2a0a12',          // texto principal
  inkSoft: '#4a2a30',
  inkMuted: '#7a5a60',     // texto secundário / labels
  inkFaint: '#8a6a70',     // texto de apoio (mín. contraste)
  cream: '#FBF8F5',        // fundo das telas
  white: '#FFFFFF',
  sand: '#F7F0EA',
  line: '#E9CFCB',         // bordas / divisores
  lineSoft: '#EADBD3',
  starOff: '#E6D9D3',
  mustard: '#E3A33B',
  gold: '#D9A93A',
  bronze: '#C98552',
  silver: '#A9B1B9',
  platinum: '#9FC7C9',
  tomato: '#C2452D',
  olive: '#8BA05A',
} as const;

export const fonts = {
  heading: 'Fraunces_600SemiBold',      // títulos, números de nota, nome de lugar
  headingMedium: 'Fraunces_500Medium',
  headingItalic: 'Fraunces_500Medium_Italic',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const radius = { chip: 99, card: 20, cardLg: 28, sheet: 30, field: 16, thumb: 12 } as const;
export const space = { screenX: 20, gap: 12, cardPad: 16 } as const;
export const text = {
  label: { fontSize: 12, letterSpacing: 0.96, textTransform: 'uppercase' as const, fontFamily: fonts.bodySemi },
  caption: { fontSize: 11 }, small: { fontSize: 12 }, body: { fontSize: 14 }, bodyLg: { fontSize: 15 },
  title: { fontSize: 22, fontFamily: fonts.heading },
} as const;

// Liquid Glass — receitas. Em RN: BlurView (expo-blur) + LinearGradient + borda + sombra.
export const glass = {
  light: { blur: 26, tint: 'light' as const, gradient: ['rgba(255,255,255,0.86)', 'rgba(255,255,255,0.54)'], border: 'rgba(255,255,255,0.96)', shadow: { color: '#2a0a12', opacity: 0.12, radius: 32, y: 12 } },
  clear: { blur: 24, tint: 'light' as const, gradient: ['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.16)'], border: 'rgba(255,255,255,0.48)', shadow: { color: '#2a0a12', opacity: 0.22, radius: 30, y: 10 } },
  dark: { blur: 24, tint: 'dark' as const, gradient: ['rgba(42,10,18,0.58)', 'rgba(42,10,18,0.36)'], border: 'rgba(255,255,255,0.24)', shadow: { color: '#140408', opacity: 0.3, radius: 30, y: 10 } },
  tint: { gradient: ['#7a2236', '#5d1223'], highlight: 'rgba(255,255,255,0.38)', shadow: { color: '#5d1223', opacity: 0.3, radius: 20, y: 8 } },
} as const;
