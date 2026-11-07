import { Platform, type ViewStyle } from 'react-native';

/**
 * Sombras — Design System v1, §12.
 *
 * O §12 descreve as sombras em notação CSS (`y=4 blur=16 opacity=.08`), e
 * avisa para ajustá-las "ao mecanismo de sombras suportado por cada
 * plataforma". Dois ajustes são necessários:
 *
 * 1. `shadowRadius` do iOS não é o `blur` do CSS. O blur do CSS é cerca do
 *    dobro — `blur=16` vira `shadowRadius: 8`. Passar 16 direto produz uma
 *    nuvem difusa duas vezes maior que a especificada.
 *
 * 2. O Android não tem nada disso: só `elevation`, um número que controla
 *    sombra e ordem de empilhamento ao mesmo tempo, sem cor nem direção.
 *    Os valores abaixo são a aproximação visual de cada degrau.
 *
 * O §12 também lembra que superfícies escuras "se distinguem também por
 * borda e diferença de luminosidade" — no escuro, a sombra sozinha quase não
 * aparece, e quem separa um card do fundo é `border.subtle`.
 */

interface ShadowSpec {
  /** Deslocamento vertical, em pt. */
  y: number;
  /** Blur em notação CSS — convertido para `shadowRadius` na saída. */
  blur: number;
  opacity: number;
  /** Degrau equivalente no Android. */
  android: number;
}

function shadow(spec: ShadowSpec, color: string): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: color,
      shadowOffset: { width: 0, height: spec.y },
      shadowOpacity: spec.opacity,
      shadowRadius: spec.blur / 2,
    },
    android: {
      elevation: spec.android,
      shadowColor: color,
    },
    default: {
      shadowColor: color,
      shadowOffset: { width: 0, height: spec.y },
      shadowOpacity: spec.opacity,
      shadowRadius: spec.blur / 2,
    },
  })!;
}

const CARD_LIGHT: ShadowSpec = { y: 4, blur: 16, opacity: 0.08, android: 2 };
const CARD_DARK: ShadowSpec = { y: 4, blur: 18, opacity: 0.2, android: 2 };
const FLOATING: ShadowSpec = { y: 8, blur: 24, opacity: 0.16, android: 8 };

/** Sombras do tema claro. */
export const elevationLight = {
  none: {} as ViewStyle,
  card: shadow(CARD_LIGHT, '#140D0F'),
  floating: shadow(FLOATING, '#140D0F'),
} as const;

/** Sombras do tema escuro. */
export const elevationDark = {
  none: {} as ViewStyle,
  card: shadow(CARD_DARK, '#000000'),
  floating: shadow({ ...FLOATING, opacity: 0.4 }, '#000000'),
} as const;

export type ElevationToken = keyof typeof elevationLight;
