import { Easing } from 'react-native-reanimated';
import type { WithSpringConfig, WithTimingConfig } from 'react-native-reanimated';

/**
 * Movimento — Design System v1, §12.
 *
 * Reanimated está instalado desde sempre e nunca foi usado: o app não tem
 * uma única transição. Estes são os quatro tempos do §12, e nada fora deste
 * arquivo deve escolher uma duração.
 *
 * Toda animação precisa respeitar Reduce Motion (§8, §11) — use
 * `useMotion()` em vez de ler as durações direto.
 */

export const duration = {
  /** Press, seleção. */
  fast: 150,
  /** Chips, abas, cards. */
  normal: 220,
  /** Bottom sheet. */
  sheet: 300,
} as const;

/**
 * Curva padrão: sai rápido, chega devagar.
 *
 * É a forma que o iOS usa em quase tudo, e a razão pela qual um movimento
 * parece "responder ao toque" em vez de "tocar sozinho".
 */
export const easing = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  /** Entrada de algo que vem de fora da tela. */
  enter: Easing.bezier(0, 0, 0, 1),
  /** Saída de algo que vai embora: acelera e some. */
  exit: Easing.bezier(0.4, 0, 1, 1),
} as const;

export const timing = {
  fast: { duration: duration.fast, easing: easing.standard },
  normal: { duration: duration.normal, easing: easing.standard },
  sheet: { duration: duration.sheet, easing: easing.standard },
} as const satisfies Record<string, WithTimingConfig>;

/**
 * Spring discreta (§12) — pino selecionado, toggle.
 *
 * `damping` alto o bastante para não oscilar: a mola deve dar a sensação de
 * peso, não de gelatina. Um pino de mapa que balança três vezes depois do
 * toque parece brinquedo.
 */
export const spring = {
  damping: 18,
  stiffness: 220,
  mass: 0.9,
} as const satisfies WithSpringConfig;

/** Escala do estado pressionado. Sutil de propósito: o toque confirma, não anima. */
export const pressScale = 0.97;
