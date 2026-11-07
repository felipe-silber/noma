/**
 * Noma Design System v1 — ponto de entrada único.
 *
 * Importe daqui, não dos arquivos internos:
 *
 *   import { styled, theme, typography, spacing, radius } from '@/design-system';
 *
 * Regra do §13: nomes de token são contratos estáveis, e nenhum componente
 * escreve cor literal. Se um componente precisa de uma cor que não existe
 * aqui, o que falta é um token — não um hexadecimal no componente.
 */

export { getTheme, setActiveScheme, styled, theme } from './runtime';
export type { ActiveTheme, ColorScheme } from './runtime';

export type { Theme } from './themes/types';
export { lightTheme } from './themes/light';
export { darkTheme } from './themes/dark';

export { caps, fontScaleCap, tabularNums, typography } from './tokens/typography';
export type { TypographyToken } from './tokens/typography';

export {
  concentricRadius,
  layout,
  radius,
  sheetDetents,
  spacing,
  UNIT,
} from './tokens/layout';
export type { RadiusToken, SpacingToken } from './tokens/layout';

export { duration, easing, pressScale, spring, timing } from './tokens/motion';

export { elevationDark, elevationLight } from './tokens/elevation';
export type { ElevationToken } from './tokens/elevation';

export { useMotion, useReducedMotion } from './useReducedMotion';

export { GlassSurface } from './components/GlassSurface';
