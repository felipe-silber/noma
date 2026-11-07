/**
 * Primitivos de cor — Design System v1, §4.
 *
 * Esta é a única lista de hexadecimais do app. Nada fora deste arquivo deve
 * escrever uma cor literal: componentes consomem os tokens semânticos de
 * `themes/`, que por sua vez referenciam estes primitivos.
 *
 * Um primitivo descreve *qual cor é*, nunca *para que serve* — por isso
 * `wine[800]` e não `accent`. A decisão de uso mora no tema, que é o único
 * ponto de alternância entre claro e escuro (§13).
 *
 * ──────────────────────────────────────────────────────────────────────────
 * DESVIOS DA TABELA DO §4
 *
 * O §4 manda validar os pares reais em WCAG 2.2 AA e "elevar a cor de
 * texto/acento quando necessário", avisando para não assumir que a tabela
 * passa. Rodado o `npm run check:contrast`, sete valores reprovaram. Cada um
 * está corrigido abaixo com o valor original anotado e a razão. Nenhum outro
 * primitivo foi tocado.
 * ──────────────────────────────────────────────────────────────────────────
 */

export const wine = {
  900: '#390B17',
  800: '#5D1223',
  700: '#7B1830',
  600: '#95243F',
  /**
   * Fora da tabela do §4, derivado dela: o §4.1 pede `accent.primary` =
   * `#A93956` no escuro, tom que não existe entre os primitivos publicados.
   * Em vez de cravá-lo no tema — o que faria do arquivo de tema um segundo
   * lugar com hexadecimais — ele entra aqui, na posição que ocupa na escala.
   */
  500: '#A93956',
  /**
   * Bordô claro o bastante para ser *texto* sobre fundo escuro.
   *
   * `wine[500]` serve de preenchimento no escuro (branco sobre ele dá 6,16:1),
   * mas como cor de texto sobre `ink` fica em 3,11:1 — reprovado. Os dois usos
   * precisam de tons diferentes; ver o par `accent.fill` / `accent.ink` no
   * tema escuro.
   */
  400: '#D27A90',
  100: '#F4DCE2',
} as const;

export const cream = {
  50: '#FFFDFC',
  100: '#FBF5F1',
  200: '#F2E8E2',
} as const;

export const ink = {
  950: '#140D0F',
  900: '#1D1316',
  800: '#2B2024',
  /** Texto primário no claro (§4.1 `text.primary`). */
  700: '#24171B',
} as const;

export const neutral = {
  /**
   * Texto secundário no claro.
   *
   * §4 dá `#70666A` (5,12:1 no canvas). Passa sozinho, mas `text.muted`
   * precisou escurecer para `#72676B` e os dois ficariam indistinguíveis —
   * a hierarquia de três níveis do §4.1 colapsaria em dois. Recuado um degrau
   * para devolver a separação visível entre secundário e muted.
   */
  600: '#635A5E',
  /**
   * Texto muted no claro.
   *
   * §4 dá `#817479`, que reprova nas três superfícies (4,13 / 4,40 / 3,70).
   * Este é o tom mais claro do mesmo matiz que passa em todas.
   */
  500: '#72676B',
  /** Texto secundário no escuro (§4.1). Aprovado como veio. */
  300: '#C5B9BD',
  /** Texto muted no escuro (§4.1). Aprovado como veio. */
  350: '#AA9BA0',
  /**
   * Contorno visível no claro — foco, campo em erro, divisor forte.
   *
   * §4 dá `neutral.400` = `#B4A7AB`, que fica em 1,92–2,29:1 e não alcança os
   * 3:1 que o §11 exige de elemento gráfico de UI. Escurecido ao mínimo que
   * passa nas três superfícies.
   */
  400: '#948287',
} as const;

export const white = '#FFFFFF';

/** Texto primário no escuro (§4.1) — branco levemente quente, não puro. */
export const offWhite = '#FFF8F5';

export const status = {
  success: '#247A54',
  /**
   * §4 dá `#B37421` (3,57:1 no canvas) — reprovado como texto. Escurecido ao
   * mínimo que passa. Os outros três vieram da tabela e passaram.
   */
  warning: '#9D651D',
  error: '#C43F4C',
  info: '#3367A8',
} as const;

/**
 * Variantes dos semânticos para fundo escuro.
 *
 * Os valores do §4 foram escolhidos para contraste sobre creme; sobre
 * `ink.950` eles escurecem demais. Mesmos matizes, clareados até 4,5:1.
 */
export const statusDark = {
  success: '#4FAE83',
  warning: '#D9A55F',
  error: '#E8818C',
  info: '#7FA9E0',
} as const;

export const border = {
  /** `border.subtle` no claro (§4.1). Decorativo: sem exigência de contraste. */
  light: '#E8DBD7',
  /** `border.subtle` no escuro (§4.1). */
  dark: '#3A2B30',
  /**
   * Contorno visível no escuro. §4.1 não traz equivalente; o valor que o
   * espelharia (`#4C3940`) fica em 1,47–1,80:1. Este alcança os 3:1.
   */
  strongDark: '#856370',
} as const;

/** Ícone primário no escuro (§4.1 `icon.primary`) — rosé sobre tinta. */
export const rose = '#F0B2C0';

/**
 * Amarelo das estrelas de nota.
 *
 * Não está no §4, mas atravessa o app inteiro: toda nota, em toda tela, usa
 * esta cor. Deixá-la fora dos primitivos é garantir que ela seja redefinida
 * em cada componente — que foi exatamente o que aconteceu antes.
 *
 * O ouro brilhante que o app usava (`#F0B429`) fica em 1,80–2,14:1 sobre
 * creme: invisível para quem enxerga pouco contraste, e a estrela carrega
 * informação. Este é um ouro envelhecido, mais fechado, que alcança 3:1 — e
 * que por acaso assenta melhor na paleta editorial do que o amarelo puro.
 */
export const star = {
  light: '#B17C12',
  dark: '#F7C948',
  /** Trilho da estrela vazia / meia estrela. Decorativo. */
  trackLight: '#E0D4CE',
  trackDark: '#4A443B',
} as const;

export const overlay = {
  scrimLight: '#140D0F99',
  scrimDark: '#00000099',
} as const;

export const glass = {
  baseLight: '#FFFDFCDE',
  baseDark: '#302328D9',
} as const;
