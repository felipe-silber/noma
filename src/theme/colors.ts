// Importa dos módulos profundos, NUNCA do barril `@/design-system`.
//
// O barril carrega os componentes, e vários deles importam `RestaurantImage`
// e `Avatar`, que por sua vez importam `@/theme` — este arquivo. O ciclo
// fecha e o módulo chega indefinido em tempo de execução. Os módulos abaixo
// só dependem de tokens, então não há volta possível.
import {
  getTheme,
  setActiveScheme,
  type ActiveTheme,
  type ColorScheme,
} from '@/design-system/runtime';
import { lightTheme } from '@/design-system/themes/light';
import { darkTheme } from '@/design-system/themes/dark';
import { elevationDark, elevationLight } from '@/design-system/tokens/elevation';

/**
 * ─────────────────────────────────────────────────────────────────────────
 * CAMADA DE COMPATIBILIDADE — temporária
 *
 * Os nomes de token exportados daqui são os três sistemas que o app
 * acumulou antes do redesign: Material (`surface-container-lowest`), legado
 * (`textPrimary`) e meio-DS (`bordeaux`, `charcoal-ink`). Cada um é agora
 * apenas um apelido para um token semântico de `@/design-system`.
 *
 * Isto existe por um motivo só: as 25 telas ainda não redesenhadas importam
 * estes nomes. Em vez de reescrevê-las todas de uma vez, elas passam a
 * desenhar com as cores novas sem nenhuma edição.
 *
 * NÃO USE ESTES NOMES EM CÓDIGO NOVO. Importe de `@/design-system`:
 *
 *     import { styled, theme } from '@/design-system';
 *
 * Este arquivo encolhe conforme as telas migram, e some quando a última
 * sair. Para ver o que falta:
 *
 *     grep -rl "@/theme" src app
 * ─────────────────────────────────────────────────────────────────────────
 */

export type ColorToken = string;
export type Palette = Record<string, string>;
export type { ColorScheme };

/**
 * Mapeia os tokens antigos sobre o tema novo.
 *
 * Onde o nome antigo não tem equivalente semântico — `olive`, os `tint*` das
 * conquistas — ele cai no token mais próximo em papel, não em matiz. O
 * resultado é uma paleta mais contida do que a anterior, o que é a intenção.
 */
function buildPalette(t: ActiveTheme): Palette {
  const dark = t.scheme === 'dark';

  return {
    // ── Superfícies ──────────────────────────────────────────────────────
    background: t.bg.canvas,
    surface: t.bg.surface,
    surfaceAlt: t.bg.surfaceAlt,
    /** Superfície "invertida": fundo escuro no claro, claro no escuro. */
    surfaceDark: dark ? t.text.primary : t.text.primary,
    'paper-cream': t.bg.surface,
    'surface-container-lowest': t.bg.surface,
    'surface-container-low': t.bg.surface,
    'surface-container': t.bg.canvas,
    'surface-container-high': t.bg.surfaceAlt,
    'surface-container-highest': t.bg.surfaceAlt,
    'surface-dim': t.bg.surfaceAlt,
    'surface-bright': t.bg.surface,
    'surface-tint': t.accent.ink,
    'inverse-surface': t.text.primary,
    'inverse-on-surface': t.bg.surface,

    // ── Texto ────────────────────────────────────────────────────────────
    textPrimary: t.text.primary,
    textSecondary: t.text.secondary,
    textTertiary: t.text.muted,
    textInverse: t.bg.surface,
    'on-surface': t.text.primary,
    'on-surface-variant': t.text.secondary,
    'charcoal-ink': t.text.primary,

    // ── Bordas ───────────────────────────────────────────────────────────
    border: t.border.subtle,
    borderStrong: t.border.strong,
    divider: t.border.subtle,
    'divider-silk': t.border.subtle,
    outline: t.border.strong,
    'outline-variant': t.border.subtle,

    // ── Acento ───────────────────────────────────────────────────────────
    // `accent` e `bordeaux` eram usados tanto como fundo quanto como texto,
    // sem distinção. Apontam para `ink`: é o uso mais frequente e o único
    // dos dois em que apontar para o token errado reprova em contraste.
    primary: t.accent.ink,
    accent: t.accent.ink,
    bordeaux: t.accent.ink,
    accentDark: t.accent.strong,
    'primary-container': t.accent.strong,
    'primary-fixed': t.accent.fill,
    'inverse-primary': t.accent.subtle,
    'on-primary': t.text.onAccent,
    'on-primary-container': t.text.onAccent,
    accentSoft: t.accent.subtle,
    bordeauxSoft: t.accent.subtle,
    bordeauxSoftStrong: t.accent.subtle,

    secondary: t.accent.ink,
    'on-secondary': t.text.onAccent,
    'secondary-container': t.accent.subtle,
    'on-secondary-container': t.accent.ink,
    tertiary: t.status.success,
    'on-tertiary': t.text.onAccent,
    'tertiary-container': t.accent.subtle,
    'on-tertiary-container': t.status.success,

    // ── Semânticos ───────────────────────────────────────────────────────
    success: t.status.success,
    warning: t.status.warning,
    danger: t.status.error,
    error: t.status.error,
    info: t.status.info,
    'on-error': t.text.onAccent,
    'error-container': t.accent.subtle,
    'on-error-container': t.status.error,

    // `olive` era um verde paralelo sem papel definido. O DS não tem verde
    // de marca; o único verde com significado é o de confirmação.
    olive: t.status.success,
    oliveSoft: t.bg.surfaceAlt,

    // ── Avaliação ────────────────────────────────────────────────────────
    star: t.rating.fill,
    starTrack: t.rating.track,

    // ── Tons das conquistas ──────────────────────────────────────────────
    // Eram cinco pares pastel fora de qualquer sistema. Reduzidos a dois
    // tokens reais; a distinção entre medalhas passa a ser do ícone, que é o
    // que o §11 pede de qualquer forma (não diferenciar só por cor).
    tintPeach: t.accent.subtle,
    tintPeachInk: t.accent.ink,
    tintRose: t.accent.subtle,
    tintRoseInk: t.accent.ink,
    tintMint: t.bg.surfaceAlt,
    tintMintInk: t.status.success,
    tintLavender: t.bg.surfaceAlt,
    tintLavenderInk: t.status.info,
    tintGold: t.bg.surfaceAlt,
    tintGoldInk: t.rating.fill,

    // ── Diversos ─────────────────────────────────────────────────────────
    overlay: t.overlay.scrim,
    overlayLight: dark ? 'rgba(255,255,255,0.08)' : 'rgba(20,13,15,0.06)',
    shadow: dark ? 'rgba(0,0,0,0.4)' : 'rgba(20,13,15,0.08)',
    white: '#FFFFFF',
  };
}

let activePalette: Palette = buildPalette(getTheme());

export function setActivePalette(scheme: ColorScheme): void {
  // Mantém os dois sistemas em sincronia: a troca de tema entra por aqui
  // (ThemeContext) mas precisa chegar ao runtime novo também.
  setActiveScheme(scheme);
  activePalette = buildPalette(getTheme());
}

export function getActivePalette(): Palette {
  return activePalette;
}

/** Paletas estáticas, para quem precisa de uma sem trocar a ativa. */
export const lightColors: Palette = buildPalette({ ...lightTheme, elevation: elevationLight });
export const darkColors: Palette = buildPalette({ ...darkTheme, elevation: elevationDark });

/**
 * Tokens de cor ao vivo. Ler uma propriedade devolve sempre o valor da
 * paleta ativa, então `colors.x` em linha reflete o tema do render.
 */
export const colors: Palette = new Proxy({} as Palette, {
  get: (_t, prop: string) => activePalette[prop],
  ownKeys: () => Reflect.ownKeys(activePalette),
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
});
