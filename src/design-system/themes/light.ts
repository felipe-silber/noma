import { colors } from '../../theme/colors';
import { border, cream, glass, ink, neutral, overlay, star, status, white, wine } from '../tokens/palette';
import type { Theme } from './types';

/** Tema do app (único) — paleta do handoff de design. */
export const lightTheme: Theme = {
  scheme: 'light',

  bg: {
    canvas: cream[100],
    surface: cream[50],
    surfaceAlt: cream[200],
  },

  text: {
    primary: ink[700],
    secondary: neutral[600],
    muted: neutral[500],
    onAccent: colors.cream,
  },

  accent: {
    fill: wine[800],
    ink: wine[800],
    strong: wine[900],
    subtle: wine[100],
    onFillSubtle: 'rgba(255,255,255,0.22)',
  },

  border: {
    subtle: border.light,
    strong: neutral[400],
  },

  icon: {
    primary: wine[800],
  },

  overlay: {
    scrim: overlay.scrimLight,
    photoGradient: ['transparent', 'rgba(42,10,18,0.15)', 'rgba(42,10,18,0.85)'],
  },

  onPhoto: {
    text: white,
    textMuted: colors.onPhotoMuted,
    veil: 'rgba(42,10,18,0.5)',
    viewer: 'rgba(20,4,8,0.96)',
    dimBase: ink[950],
  },

  glass: {
    base: glass.baseLight,
    border: 'rgba(255,255,255,0.96)',
    intensity: 26,
    tint: 'light',
  },

  status,

  rating: {
    fill: star.light,
    track: star.trackLight,
  },
};
