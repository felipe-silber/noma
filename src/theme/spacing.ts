// Módulos profundos, não o barril — ver a nota em ./colors.ts.
import { elevationLight } from '@/design-system/tokens/elevation';
import { radius as dsRadius, spacing as dsSpacing, UNIT } from '@/design-system/tokens/layout';

/**
 * CAMADA DE COMPATIBILIDADE — ver `./colors.ts`.
 *
 * A escala antiga (`4, 6, 10, 14, 18, 22, 28, 34, 48`) não era múltipla de 4,
 * então nada alinhava com nada. Cada degrau antigo aponta agora para o degrau
 * mais próximo da escala do §5. As telas ainda não migradas ganham o grid de
 * 4pt sem edição; alguns respiros mudam 1 ou 2pt no caminho.
 *
 * Em código novo, importe de `@/design-system`.
 */

export const spacing = {
  xs: dsSpacing.xs, //  4 -> 4
  sm: dsSpacing.sm, //  6 -> 8
  md: dsSpacing.md, // 10 -> 12
  lg: dsSpacing.lg, // 14 -> 16
  xl: dsSpacing.xl, // 18 -> 20
  '2xl': dsSpacing['2xl'], // 22 -> 24
  '3xl': dsSpacing['3xl'], // 28 -> 32
  '4xl': dsSpacing['4xl'], // 34 -> 40
  '5xl': dsSpacing['5xl'], // 48 -> 48
};

/**
 * Os raios antigos iam de 2 a 12pt. O §5 começa em 8 e vai a 28 — é a
 * diferença mais visível entre o app antigo e o novo, e vale aplicá-la já
 * nas telas que ainda não foram redesenhadas.
 */
export const radius = {
  none: 0,
  sm: dsRadius.xs, //  2 ->  8
  DEFAULT: dsRadius.xs, //  4 ->  8
  md: dsRadius.sm, //  6 -> 12
  lg: dsRadius.md, //  8 -> 16
  xl: dsRadius.lg, // 12 -> 20
  pill: dsRadius.pill,
};

/**
 * Sombras. A escala antiga tinha quatro degraus; o §12 tem dois com papel
 * definido — card e flutuante. `sm` e `md` caem em `card`, `lg` em
 * `floating`.
 *
 * Fixo no tema claro: o shim não tem como saber o tema ativo em tempo de
 * módulo, e as telas que ainda o usam são as que serão migradas.
 */
export const elevation = {
  none: elevationLight.none,
  sm: elevationLight.card,
  md: elevationLight.card,
  lg: elevationLight.floating,
};

export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radius;

export const design = {
  unit: UNIT,
  gutter: dsSpacing.md,
  'margin-mobile': dsSpacing.lg,
  'margin-desktop': dsSpacing['5xl'],
  'stack-sm': dsSpacing.sm,
  'stack-md': dsSpacing.lg,
  'divider-weight': 0.5,
};
