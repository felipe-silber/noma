/**
 * noma — tokens do handoff de design (`noma-handoff/tokens/theme.ts`).
 *
 * Fonte da verdade visual do redesign. Os nomes seguem o handoff para que o
 * PNG, o doc e o código falem a mesma língua: `colors.brand`, `glass.light`,
 * `radius.cardLg`. Os componentes de `src/ui` consomem só daqui; o tema
 * semântico legado (`@/design-system` → `theme.bg.canvas` etc.) é derivado
 * destes mesmos valores em `design-system/tokens/palette.ts`.
 *
 * Fontes: o handoff nomeia as famílias como no `@expo-google-fonts`
 * (`Fraunces_600SemiBold`). Aqui elas apontam para os .ttf locais registrados
 * em `app/_layout.tsx` — no Android o peso vem do nome do arquivo, então o
 * nome tem que ser exatamente o registrado.
 */
import type { TextStyle, ViewStyle } from 'react-native';
import { Platform } from 'react-native';

import { colors, getActiveColorScheme, setActiveColorScheme, type ColorScheme } from './colors';

export { colors, getActiveColorScheme, setActiveColorScheme };
export type { ColorScheme };

export const fonts = {
  heading: 'Fraunces-SemiBold',
  headingMedium: 'Fraunces-Medium',
  headingItalic: 'Fraunces-MediumItalic',
  body: 'Inter',
  bodyMedium: 'Inter-Medium',
  bodySemi: 'Inter-SemiBold',
} as const;

export const radius = {
  chip: 99,
  card: 20,
  cardLg: 28,
  sheet: 30,
  field: 16,
  thumb: 12,
  /** Card de vidro dentro do destaque de 28 (28 − 6 de respiro). */
  inner: 22,
} as const;

export const space = { screenX: 20, gap: 12, cardPad: 16, section: 30 } as const;

/** Escala tipográfica do handoff (§ Tipografia). */
export const text = {
  /** Rótulo em caixa alta: 12, tracking 0,08em. */
  label: {
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
    fontFamily: fonts.bodySemi,
    /** Getter: a cor segue o tema ativo no momento do spread. */
    get color() {
      return colors.inkMuted;
    },
  },
  caption: { fontSize: 11, fontFamily: fonts.body },
  small: { fontSize: 12, fontFamily: fonts.body, lineHeight: 16 },
  body: { fontSize: 14, fontFamily: fonts.body, lineHeight: 20 },
  bodyLg: { fontSize: 15, fontFamily: fonts.body, lineHeight: 21 },
  button: { fontSize: 15, fontFamily: fonts.bodySemi },
  /** Título de tela: Fraunces 32/1,1. */
  display: { fontSize: 32, lineHeight: 35, fontFamily: fonts.heading, letterSpacing: -0.32 },
  /** Título de seção: Fraunces 22. */
  title: { fontSize: 22, lineHeight: 28, fontFamily: fonts.heading },
  /** Nome de lugar no detalhe. */
  heading: { fontSize: 30, lineHeight: 34, fontFamily: fonts.heading, letterSpacing: -0.3 },
  /** Nome em card. */
  cardTitle: { fontSize: 20, lineHeight: 25, fontFamily: fonts.heading },
  /** Nota grande. */
  score: { fontSize: 46, lineHeight: 50, fontFamily: fonts.heading, letterSpacing: -0.9 },
  quote: { fontSize: 15, lineHeight: 23, fontFamily: fonts.headingItalic },
  serifBody: { fontSize: 15, lineHeight: 23, fontFamily: fonts.headingMedium },
} as const satisfies Record<string, TextStyle>;

interface ShadowSpec {
  color: string;
  opacity: number;
  radius: number;
  y: number;
}

export function shadow(s: ShadowSpec, androidElevation = 6): ViewStyle {
  return Platform.select<ViewStyle>({
    android: { elevation: androidElevation, shadowColor: s.color },
    default: {
      shadowColor: s.color,
      shadowOpacity: s.opacity,
      // blur do CSS ≈ 2× o shadowRadius do iOS.
      shadowRadius: s.radius / 2,
      shadowOffset: { width: 0, height: s.y },
    },
  })!;
}

/** Liquid Glass — receitas (ver `docs/01-design-system.md`). */
type Grad = readonly [string, string, ...string[]];
interface Recipe {
  blur: number;
  tint: 'light' | 'dark';
  gradient: Grad;
  border: string;
  shadow: ShadowSpec;
  backing?: string;
}
interface GlassRecipes {
  light: Recipe;
  clear: Recipe & { backing: string };
  frost: Recipe;
  dark: Recipe;
  tint: { gradient: Grad; highlight: string; border: string; shadow: ShadowSpec };
  sheen: Grad;
}

const lightGlass: GlassRecipes = {
  light: {
    blur: 26,
    tint: 'light',
    gradient: ['rgba(255,255,255,0.92)', 'rgba(255,255,255,0.72)'],
    border: 'rgba(255,255,255,0.96)',
    shadow: { color: '#2a0a12', opacity: 0.12, radius: 32, y: 12 },
  },
  clear: {
    blur: 24,
    tint: 'light',
    gradient: ['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0.22)'],
    border: 'rgba(255,255,255,0.48)',
    shadow: { color: '#2a0a12', opacity: 0.22, radius: 30, y: 10 },
    /**
     * Base escura sob o vidro: o conteúdo do `clear` é branco, e sem ela o
     * texto some sobre fotos claras. Sutil o bastante para o vidro continuar
     * lendo como vidro.
     */
    backing: 'rgba(42,10,18,0.36)',
  },
  /** Vidro translúcido de verdade para a tab bar: deixa o conteúdo passar, ícones em tinta. */
  frost: {
    blur: 30,
    tint: 'light',
    gradient: ['rgba(255,255,255,0.80)', 'rgba(255,255,255,0.58)'],
    border: 'rgba(255,255,255,0.85)',
    shadow: { color: '#2a0a12', opacity: 0.14, radius: 32, y: 12 },
  },
  dark: {
    blur: 24,
    tint: 'dark',
    gradient: ['rgba(42,10,18,0.68)', 'rgba(42,10,18,0.50)'],
    border: 'rgba(255,255,255,0.24)',
    shadow: { color: '#140408', opacity: 0.3, radius: 30, y: 10 },
  },
  tint: {
    gradient: ['#7a2236', '#5d1223'],
    highlight: 'rgba(255,255,255,0.38)',
    border: 'rgba(255,255,255,0.18)',
    shadow: { color: '#5d1223', opacity: 0.3, radius: 20, y: 8 },
  },
  /** Brilho radial do canto superior esquerdo, comum às variantes translúcidas. */
  sheen: ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)'],
};


/**
 * Vidro escuro: `light` e `frost` viram bordô-escuro translúcido com borda
 * branca a 14% (`docs/01-design-system.md`). `clear`, `dark` e `tint` não mudam.
 */
const darkGlass: GlassRecipes = {
  ...lightGlass,
  light: {
    blur: 26,
    tint: 'dark',
    gradient: ['rgba(62,30,38,0.42)', 'rgba(38,18,24,0.26)'],
    border: 'rgba(255,255,255,0.14)',
    shadow: { color: '#000000', opacity: 0.45, radius: 32, y: 12 },
  },
  frost: {
    blur: 30,
    tint: 'dark',
    gradient: ['rgba(58,28,36,0.88)', 'rgba(34,16,22,0.82)'],
    border: 'rgba(255,255,255,0.20)',
    shadow: { color: '#000000', opacity: 0.45, radius: 32, y: 12 },
  },
  tint: {
    ...lightGlass.tint,
    gradient: ['#8A2A41', '#6A1A2E'],
    shadow: { color: '#000000', opacity: 0.45, radius: 20, y: 8 },
  },
  sheen: ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)'],
};

/** Receitas de vidro do esquema ativo (lidas no acesso, como `colors`). */
export const glass: GlassRecipes = new Proxy({} as GlassRecipes, {
  get: (_t, prop: string) =>
    ((getActiveColorScheme() === 'dark' ? darkGlass : lightGlass) as unknown as Record<string, unknown>)[prop],
});

export type GlassVariant = 'light' | 'clear' | 'frost' | 'dark' | 'tint';

/** Sombras de card sólido (cards brancos sobre o creme). Lidas no acesso. */
export const elevation = {
  get card() {
    return shadow(glass.light.shadow, 4);
  },
  get soft() {
    return shadow(
      { color: getActiveColorScheme() === 'dark' ? '#000000' : '#2a0a12', opacity: getActiveColorScheme() === 'dark' ? 0.3 : 0.06, radius: 14, y: 4 },
      2,
    );
  },
  get floating() {
    return shadow(
      { color: getActiveColorScheme() === 'dark' ? '#000000' : '#2a0a12', opacity: getActiveColorScheme() === 'dark' ? 0.5 : 0.16, radius: 32, y: 12 },
      10,
    );
  },
  get brand() {
    return shadow(glass.tint.shadow, 8);
  },
};

/** Cores das conquistas e níveis (`docs/06-conquistas.md`). */
export const tiers = {
  bronze: colors.bronze,
  prata: colors.silver,
  ouro: colors.gold,
  platina: colors.platinum,
} as const;

/** Altura útil da tab bar flutuante (sem safe area). */
export const tabBar = { height: 68, bottomGap: 10, fab: 52 } as const;

/** Cores dos layouts de story (vidro renderizado como imagem, ver `features/share/stories`). */
export const story = {
  glassBrand: ['rgba(255,255,255,0.32)', 'rgba(150,30,55,0.38)', 'rgba(110,20,40,0.48)'] as const,
  glassLight: ['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.92)'] as const,
  sheen: ['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)'] as const,
  edge: 'rgba(255,255,255,0.45)',
  edgeLight: 'rgba(255,255,255,0.95)',
  hr: 'rgba(255,255,255,0.35)',
  rowDivider: 'rgba(255,255,255,0.22)',
  photoVeil: ['rgba(42,10,18,0.55)', 'rgba(42,10,18,0.15)', 'rgba(42,10,18,0.25)', 'rgba(30,6,12,0.85)'] as const,
  /** Fundos da colagem quando faltam fotos. */
  tiles: ['#7a2236', '#8E4B58', '#A9502F', '#7C3A47'] as const,
} as const;

/** Cores das categorias (Explorar) — fundo de cada ícone "gloss". */
export const categoryColors = {
  bares: '#5d1223',
  japones: '#2F4A57',
  pizza: '#A9502F',
  cafes: '#6B4A3A',
  brunch: '#B5646B',
  hamburguer: '#8A6414',
  italiana: '#4F5B32',
  contemporanea: '#3A2A3A',
  doces: '#7A2236',
  vinhos: '#3A2A3A',
  arabe: '#A9502F',
  vegetariano: '#4F5B32',
  brasileira: '#3F6B3A',
  asiatica: '#8C2F2F',
  latina: '#B0702A',
} as const;

/** Brilho do ícone de categoria. */
export const gloss = {
  sheen: ['rgba(255,255,255,0.32)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)'] as const,
  border: 'rgba(255,255,255,0.35)',
} as const;
