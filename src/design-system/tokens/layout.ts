/**
 * Espaço, raios e métricas de tela — Design System v1, §5.
 *
 * A escala anterior (`4, 6, 10, 14, 18, 22, 28, 34, 48`) não era múltipla de
 * 4: dois componentes vizinhos usando `sm` e `md` produziam 6 e 10pt, e nada
 * no app alinhava com nada. Esta é a escala do §5, toda em múltiplos da
 * unidade-base de 4.
 */

/** Unidade-base do grid (§5). Todo espaço é múltiplo dela. */
export const UNIT = 4;

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
} as const;

export type SpacingToken = keyof typeof spacing;

/**
 * Raios (§5).
 *
 * Os raios anteriores iam até 12pt. O DS começa em 8 e vai a 28 — e essa
 * diferença é boa parte do que separa a aparência antiga da nova.
 */
export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  sheet: 28,
  pill: 999,
} as const;

export type RadiusToken = keyof typeof radius;

/**
 * Raio concêntrico.
 *
 * Quando uma caixa arredondada mora dentro de outra, o raio interno tem que
 * ser o externo menos o respiro entre elas — senão as curvas não são
 * paralelas e o olho lê a peça interna como torta. É a regra que faz um
 * cluster de controles de vidro parecer fresado de um bloco só.
 *
 *   const foto = concentricRadius(radius.lg, spacing.sm); // 20 - 8 = 12
 */
export function concentricRadius(outer: number, inset: number): number {
  return Math.max(0, outer - inset);
}

/** Métricas de tela (§5). */
export const layout = {
  /** Margem horizontal da tela. */
  screenPaddingH: 20,
  /** Distância entre blocos de conteúdo. */
  sectionGap: 24,
  /** Fio de 1px real, independente da densidade. */
  hairline: 0.5,

  /** Altura mínima de botão (§5: 48–52pt). */
  buttonHeight: 50,
  /** Alvo de toque mínimo: 44pt no iOS, 48dp no Android (§5). */
  minTouchTarget: 48,

  /** Conteúdo da barra inferior, fora da safe area (§5: 68–76pt). */
  navBarHeight: 72,
  /** Botão `+` circular da barra (§5: 52–56pt). */
  navFabSize: 56,

  /** Imagem quadrada do card de resultado de lista (§5: 112–128pt). */
  venueCardImage: 112,

  /** Aspecto do card de categoria fotográfica (§5: ~1,2:1). */
  categoryCardAspect: 1.2,
} as const;

/**
 * Detents do bottom sheet, como fração da altura útil (§8).
 *
 * O §8 é específico: filtros abrem em "medium" a 55–60% e expandem até ~90%,
 * sempre ancorados no rodapé, nunca como modal central. `collapsed` mostra só
 * o cabeçalho — é o estado em que a folha vive sobre o mapa.
 */
export const sheetDetents = {
  collapsed: 0.14,
  /**
   * Altura de abertura das folhas modais.
   *
   * O §8 pede 55–60%; 50% é o que sobra confortável com a navbar
   * flutuante por cima, e ainda deixa ver o que está por trás.
   */
  medium: 0.5,
  /**
   * 70% e não os ~90% do §8.
   *
   * Sobre o mapa, uma folha que cobre 90% da tela deixa uma faixa de dez
   * por cento para agarrar e fechar — e o gesto de puxar para baixo começa
   * perto demais da borda superior. Em 70% o mapa continua visível, que é
   * o que lembra onde você está, e sobra área suficiente para fechar.
   *
   * A folha de FILTROS continua podendo ir a 90%: ela é modal, tem backdrop
   * para fechar e nada atrás que precise permanecer visível.
   */
  expanded: 0.7,
  /** Teto das folhas modais, onde o §8 pede ~90%. */
  modalExpanded: 0.9,
} as const;
