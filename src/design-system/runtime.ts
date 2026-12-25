import { StyleSheet } from 'react-native';
import { elevationDark, elevationLight } from './tokens/elevation';
import { darkTheme, lightTheme } from './themes/light';
import { setActiveColorScheme } from '../theme/colors';
import type { Theme } from './themes/types';

export type ColorScheme = 'light' | 'dark';

/**
 * O tema como os componentes o veem: os tokens semânticos mais as sombras,
 * que também mudam com o esquema e não fariam sentido buscadas à parte.
 */
export interface ActiveTheme extends Theme {
  elevation: typeof elevationLight;
}

const LIGHT: ActiveTheme = { ...lightTheme, elevation: elevationLight };
const DARK: ActiveTheme = { ...darkTheme, elevation: elevationDark };

let active: ActiveTheme = LIGHT;

/**
 * Troca o esquema ativo (tema semântico, `colors`, `glass`). Chame antes de
 * remontar a árvore: estilos já construídos só mudam quando o componente relê.
 */
export function setActiveScheme(scheme: ColorScheme): void {
  active = scheme === 'dark' ? DARK : LIGHT;
  setActiveColorScheme(scheme);
}

export function getTheme(): ActiveTheme {
  return active;
}

/**
 * Acesso direto aos tokens fora de um componente.
 *
 * Lê sempre o tema ativo no momento do acesso, então `theme.bg.canvas` dentro
 * de um render reflete o tema corrente. Para estilos de nível de módulo, use
 * `styled()` — um `StyleSheet.create` comum congela as cores do tema que
 * estava ativo quando o arquivo foi importado.
 */
export const theme = new Proxy({} as ActiveTheme, {
  get: (_t, prop: string) => (active as unknown as Record<string, unknown>)[prop],
  ownKeys: () => Reflect.ownKeys(LIGHT),
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
});

type NamedStyles = Parameters<typeof StyleSheet.create>[0];

/**
 * `StyleSheet.create` ciente do tema.
 *
 * Devolve um Proxy que constrói — e cacheia por tema — a folha de estilos do
 * tema ativo. Como a árvore inteira é remontada na troca (ver o `key` em
 * `ThemeProvider`), os componentes releem o proxy e recebem os estilos novos.
 *
 *   const s = styled((t) => ({
 *     card: { backgroundColor: t.bg.surface, ...t.elevation.card },
 *   }));
 */
export function styled<T extends NamedStyles>(factory: (t: ActiveTheme) => T): T {
  const cache = new Map<ActiveTheme, T>();

  const build = (): T => {
    const cached = cache.get(active);
    if (cached) return cached;
    const sheet = StyleSheet.create(factory(active)) as T;
    cache.set(active, sheet);
    return sheet;
  };

  return new Proxy({} as T, {
    get: (_t, prop: string) => (build() as Record<string, unknown>)[prop],
  });
}
