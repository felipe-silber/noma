/**
 * Primitivos de cor do tema semântico legado.
 *
 * Desde o redesign do handoff, a fonte da verdade é `src/theme` (cópia de
 * `noma-handoff/tokens/theme.ts`). Este arquivo só reexpõe aqueles valores
 * com os nomes que o tema semântico (`themes/light.ts`) já usava — assim as
 * telas que ainda consomem `theme.bg.canvas`, `theme.accent.fill` etc.
 * ganham a paleta nova sem precisar ser reescritas.
 *
 * O app é só claro: o design não define tema escuro.
 */
import { colors } from '../../theme/colors';

export const wine = {
  900: colors.brandDark,
  800: colors.brand,
  700: colors.brandLight,
  100: colors.brandTint,
} as const;

export const cream = {
  50: colors.white,
  100: colors.cream,
  200: colors.sand,
} as const;

export const ink = {
  700: colors.ink,
  950: colors.ink,
} as const;

export const neutral = {
  600: colors.inkSoft,
  500: colors.inkMuted,
  400: colors.inkFaint,
} as const;

export const white = colors.white;

export const status = {
  success: '#247A54',
  warning: '#9D651D',
  error: '#B3261E',
  info: '#3367A8',
} as const;

export const border = {
  light: colors.lineSoft,
} as const;

export const star = {
  light: colors.brand,
  trackLight: colors.starOff,
} as const;

export const overlay = {
  scrimLight: colors.scrim,
} as const;

export const glass = {
  baseLight: 'rgba(255,255,255,0.70)',
} as const;
