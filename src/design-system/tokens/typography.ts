import type { TextStyle } from 'react-native';

/**
 * Escala tipográfica — Design System v1, §3.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * PESO É NOME DE FAMÍLIA, NUNCA `fontWeight`
 *
 * No Android, `fontWeight: '600'` sobre uma fonte customizada não escolhe o
 * arquivo SemiBold: o sistema não sabe que os sete .ttf registrados formam
 * uma família. Ele cai no Regular, ou sintetiza um negrito falso. O resultado
 * é um app que parece certo no iOS e errado no Android.
 *
 * Por isso cada token nomeia o arquivo exato (`Fraunces-SemiBold`), e
 * `fontWeight` só aparece como dica para o iOS. Os nomes aqui têm que bater
 * com as chaves de `Font.loadAsync` em `app/_layout.tsx`.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * `letterSpacing` no React Native é em PONTOS, não em em. O tema anterior
 * trazia `letterSpacing: -0.02` em títulos de 32pt achando que pedia -2% —
 * pedia 0,02pt, ou seja, nada. Os valores abaixo são pontos de verdade,
 * calculados a partir da porcentagem que cada tamanho pede.
 */

const FRAUNCES = 'Fraunces-SemiBold';
const INTER = 'Inter';
const INTER_MEDIUM = 'Inter-Medium';
const INTER_SEMIBOLD = 'Inter-SemiBold';

/**
 * Algarismos tabulares (§3): "Notas e distâncias devem usar algarismos
 * tabulares quando suportados."
 *
 * Espalhe sobre qualquer `<Text>` que mostre número alinhado em coluna ou que
 * mude no lugar — nota, distância, contador, preço. Sem isso, "4,8" e "1,1"
 * têm larguras diferentes e a linha dança a cada re-render.
 */
export const tabularNums = { fontVariant: ['tabular-nums'] } as const satisfies TextStyle;

/**
 * Tratamento de rótulo em caixa alta.
 *
 * Caixa alta sem tracking extra fica ilegível em tamanho pequeno. Espalhe
 * sobre `micro` ou `caption` quando o rótulo for versal.
 */
export const caps = {
  textTransform: 'uppercase',
  letterSpacing: 0.8,
} as const satisfies TextStyle;

export const typography = {
  /** Cabeçalhos promocionais. */
  display: {
    fontFamily: FRAUNCES,
    fontWeight: '600',
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.7,
  },
  /** Título de tela principal. */
  h1: {
    fontFamily: FRAUNCES,
    fontWeight: '600',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  /** Seção principal, detalhe. */
  h2: {
    fontFamily: FRAUNCES,
    fontWeight: '600',
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.35,
  },
  /** Título de seção. */
  h3: {
    fontFamily: FRAUNCES,
    fontWeight: '600',
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.25,
  },
  /** Nome de restaurante, título de lista. */
  cardTitle: {
    fontFamily: FRAUNCES,
    fontWeight: '600',
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  /** Descrição principal. */
  bodyLg: {
    fontFamily: INTER,
    fontWeight: '400',
    fontSize: 16,
    lineHeight: 24,
  },
  /** Listas, cards, informação. */
  body: {
    fontFamily: INTER,
    fontWeight: '400',
    fontSize: 14,
    lineHeight: 21,
  },
  /** Ênfase na UI. */
  bodyMedium: {
    fontFamily: INTER_SEMIBOLD,
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 21,
  },
  /** Metadados, tempo, distância. */
  caption: {
    fontFamily: INTER,
    fontWeight: '400',
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.1,
  },
  /** Contadores, labels compactos. */
  micro: {
    fontFamily: INTER_MEDIUM,
    fontWeight: '500',
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.3,
  },
  /** CTA primário. */
  button: {
    fontFamily: INTER_SEMIBOLD,
    fontWeight: '600',
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  /** Navegação inferior. */
  tab: {
    fontFamily: INTER_MEDIUM,
    fontWeight: '500',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyToken = keyof typeof typography;

/**
 * Teto de ampliação por tipo de texto.
 *
 * O §11 exige que o app acompanhe o tamanho de fonte do sistema, mas também
 * que a ampliação "não bloqueie CTA nem oculte conteúdo". As duas coisas
 * brigam no chrome: uma aba a 310% empurra o rótulo para fora da barra.
 *
 * A resolução é deixar o conteúdo crescer sem limite e limitar só o chrome,
 * que tem altura fixa por definição. Passe como `maxFontSizeMultiplier`.
 */
export const fontScaleCap = {
  /** Texto de conteúdo: sem teto. Prosa, nomes, avaliações. */
  content: undefined,
  /** Chrome de altura fixa: aba, rótulo de pino, badge sobre foto. */
  chrome: 1.4,
  /** Botão: cresce, mas não a ponto de quebrar o rótulo em três linhas. */
  action: 1.6,
} as const;
