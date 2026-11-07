import type { TextStyle } from 'react-native';
// Módulo profundo, não o barril — ver a nota em ./colors.ts.
import { typography as ds } from '@/design-system/tokens/typography';

/**
 * CAMADA DE COMPATIBILIDADE — ver `./colors.ts`.
 *
 * Os nomes antigos (`display-hero`, `body-lg`, `meta-data`…) apontam para a
 * escala do §3. A escala antiga tinha nove degraus construídos por tentativa;
 * esta tem doze, definidos. Alguns nomes antigos colapsam no mesmo token
 * novo — era o caso deles já serem o mesmo tamanho com outro nome.
 *
 * Em código novo, importe de `@/design-system`:
 *
 *     import { typography } from '@/design-system';
 */

const compat = {
  // Antes: Fraunces 32/36. Agora o `display` do §3.
  'display-hero': ds.display,
  // Antes: Fraunces 24/30 — bate com `h2`.
  'headline-lg': ds.h2,
  'headline-lg-mobile': ds.h3,
  // Antes: Fraunces 18/24 — bate com `cardTitle`.
  'headline-md': ds.cardTitle,
  // Antes: Inter 15/22. O §3 não tem 15 em corpo; `bodyLg` (16/24) é o degrau.
  'body-lg': ds.bodyLg,
  // Antes: Inter 13/18.
  'body-md': ds.body,
  'label-caps': { ...ds.micro, textTransform: 'uppercase', letterSpacing: 0.8 },
  'meta-data': ds.caption,
  'meta-caps': { ...ds.micro, textTransform: 'uppercase', letterSpacing: 0.8 },
  // Era a única coisa em monoespaçada no app, para alinhar notas. O §3 resolve
  // isso com algarismos tabulares, sem trocar de família.
  rating: { ...ds.bodyMedium, fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export const typography: typeof compat & Record<string, TextStyle> = {
  ...compat,
  display: ds.display,
  h1: ds.h1,
  h2: ds.h2,
  h3: ds.h3,
  title: ds.cardTitle,
  body: ds.bodyLg,
  bodySmall: ds.body,
  subtitle: ds.body,
  caption: ds.caption,
  small: ds.caption,
  overline: { ...ds.micro, textTransform: 'uppercase', letterSpacing: 0.8 },
  button: ds.button,
};

export type TypographyVariant = keyof typeof compat;
