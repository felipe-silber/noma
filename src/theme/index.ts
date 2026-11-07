/**
 * ─────────────────────────────────────────────────────────────────────────
 * CAMADA DE COMPATIBILIDADE — temporária.
 *
 * Este módulo era o sistema de tema do app. Agora é só uma fachada sobre
 * `@/design-system`, mantida enquanto as telas ainda não redesenhadas
 * importam daqui.
 *
 * CÓDIGO NOVO NÃO DEVE IMPORTAR DESTE ARQUIVO:
 *
 *     import { styled, theme, typography, spacing, radius } from '@/design-system';
 *
 * Para ver quanto falta para apagá-lo:  grep -rl "@/theme" src app
 * ─────────────────────────────────────────────────────────────────────────
 */

export {
  colors,
  lightColors,
  darkColors,
  setActivePalette,
  getActivePalette,
} from './colors';
export type { ColorToken, Palette, ColorScheme } from './colors';
export { themed } from './themed';
export { typography } from './typography';
export type { TypographyVariant } from './typography';
export { spacing, radius, elevation, design } from './spacing';
export type { SpacingToken, RadiusToken } from './spacing';

// Módulo profundo, não o barril — ver a nota em ./colors.ts.
import { layout as dsLayout } from '@/design-system/tokens/layout';

export const layout = {
  screenPaddingH: dsLayout.screenPaddingH,
  screenPaddingV: 16,
  hairline: dsLayout.hairline,
  tabBarHeight: dsLayout.navBarHeight,
  headerHeight: 56,
};
