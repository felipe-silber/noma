export const lightColors = {
  // Core surfaces
  background: '#fdf9f5',
  surface: '#FBF7F3',
  surfaceAlt: '#f5f0eb',
  surfaceDark: '#1C1B17',
  'surface-dim': '#ddd9d6',
  'surface-bright': '#fdf9f5',
  'surface-container-lowest': '#ffffff',
  'surface-container-low': '#f7f3ef',
  'surface-container': '#f1ede9',
  'surface-container-high': '#ebe7e4',
  'surface-container-highest': '#e5e2de',

  // Text / on-surface
  'on-surface': '#1c1c19',
  'on-surface-variant': '#544244',
  'inverse-surface': '#31302e',
  'inverse-on-surface': '#f4f0ec',

  // Borders / dividers
  outline: '#877273',
  'outline-variant': '#dac0c2',
  divider: '#E8E0DA',

  // Primary / accents
  'surface-tint': '#9a414f',
  primary: '#5d1223',
  'on-primary': '#ffffff',
  'primary-container': '#7b2938',
  'on-primary-container': '#ff95a3',
  'inverse-primary': '#ffb2ba',

  secondary: '#99452d',
  'on-secondary': '#ffffff',
  'secondary-container': '#ff9477',
  'on-secondary-container': '#762b16',

  tertiary: '#00381b',
  'on-tertiary': '#ffffff',
  'tertiary-container': '#00512a',
  'on-tertiary-container': '#7dc391',

  // Errors / semantic
  error: '#ba1a1a',
  'on-error': '#ffffff',
  'error-container': '#ffdad6',
  'on-error-container': '#93000a',

  // Utility / legacy tokens (kept for compatibility)
  textPrimary: '#1c1c19',
  textSecondary: '#544244',
  textTertiary: '#A39C8D',
  textInverse: '#f4f0ec',

  border: '#E8E0DA',
  borderStrong: '#877273',

  // Named accents from DESIGN
  bordeaux: '#7B2938',
  accent: '#7B2938',
  accentDark: '#6E3528',
  accentSoft: '#F0E2D8',
  /** Rosé translúcido do bordô — fundo dos cards de nota na tela de review. */
  bordeauxSoft: '#F8EDEE',
  bordeauxSoftStrong: '#F3E2E4',
  'paper-cream': '#FBF7F3',
  'charcoal-ink': '#282324',
  'divider-silk': '#E8E0DA',

  olive: '#5E6B4A',
  oliveSoft: '#E4E5D6',

  // Tons dos ícones de conquista: fundo claro do círculo + cor do ícone.
  tintPeach: '#F7E6DC',
  tintPeachInk: '#7B2938',
  tintRose: '#F6E3E6',
  tintRoseInk: '#7B2938',
  tintMint: '#DDEFE7',
  tintMintInk: '#1F5A45',
  tintLavender: '#E7E5F4',
  tintLavenderInk: '#35336B',
  tintGold: '#F5ECD6',
  tintGoldInk: '#7A5B14',
  /** Amarelo das estrelas de nota. Vale para todo o sistema de avaliação. */
  star: '#F0B429',
  /** Estrela vazia / trilho da meia estrela. */
  starTrack: '#DED4C8',
  success: '#5E6B4A',
  danger: '#ba1a1a',
  info: '#6E93A4',

  // misc
  overlay: 'rgba(28, 27, 23, 0.5)',
  overlayLight: 'rgba(28, 27, 23, 0.08)',
  shadow: 'rgba(28, 27, 23, 0.06)',
};

export type ColorToken = string;
export type Palette = Record<string, string>;

/**
 * Dark theme — soft graphite background, dark gray cards, off-white text and the
 * terracotta/gold accent kept. `surfaceDark` flips to an off-white so elements
 * built as "inverted" surfaces (primary buttons, badges, active tab underline)
 * stay legible with `textInverse`.
 */
export const darkColors: Palette = {
  background: '#141310',
  surface: '#1F1D18',
  surfaceAlt: '#2B2823',
  surfaceDark: '#ECE6D8',

  textPrimary: '#F2ECDF',
  textSecondary: '#A8A294',
  textTertiary: '#746F63',
  textInverse: '#1C1B17',

  border: '#2E2A24',
  borderStrong: '#3A352D',
  divider: '#262320',

  accent: '#B86A54',
  accentDark: '#D79B80',
  accentSoft: '#382A24',

  bordeaux: '#D98A96',
  bordeauxSoft: '#33252A',
  bordeauxSoftStrong: '#3D2C31',

  olive: '#8A9A6F',
  oliveSoft: '#2C3324',

  tintPeach: '#3A2A24',
  tintPeachInk: '#E6A28F',
  tintRose: '#3A2629',
  tintRoseInk: '#E59AA6',
  tintMint: '#1F3129',
  tintMintInk: '#8FCBB0',
  tintLavender: '#2A2940',
  tintLavenderInk: '#B3B0E6',
  tintGold: '#3A3220',
  tintGoldInk: '#D9BC6E',

  star: '#F7C948',
  starTrack: '#4A443B',
  success: '#8A9A6F',
  danger: '#D9776E',
  info: '#6E93A4',

  overlay: 'rgba(0, 0, 0, 0.6)',
  overlayLight: 'rgba(255, 255, 255, 0.08)',
  shadow: 'rgba(0, 0, 0, 0.4)',
};

export type ColorScheme = 'light' | 'dark';

let activePalette: Palette = lightColors;

export function setActivePalette(scheme: ColorScheme) {
  activePalette = scheme === 'dark' ? darkColors : lightColors;
}

export function getActivePalette(): Palette {
  return activePalette;
}

/**
 * Live color tokens. Reading a property always returns the value for the
 * currently active palette, so inline `colors.x` usages reflect the theme at
 * render time. Module-level StyleSheets must go through `themed()` to pick up
 * theme changes (see ./themed).
 */
export const colors: Palette = new Proxy({} as Palette, {
  get: (_t, prop: string) => (activePalette as Record<string, string>)[prop],
  ownKeys: () => Reflect.ownKeys(lightColors),
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
});
