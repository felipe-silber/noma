import {
  border,
  cream,
  glass,
  ink,
  neutral,
  overlay,
  star,
  status,
  white,
  wine,
} from '../tokens/palette';
import type { Theme } from './types';

/** Tema claro — Design System v1, §4.1, coluna Light. */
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
    onAccent: white,
  },

  // No claro o mesmo bordô serve de preenchimento e de tinta: branco sobre ele
  // dá 13,3:1 e ele sobre creme dá 12,3:1. A divisão só passa a importar no
  // tema escuro — ver `themes/dark.ts`.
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
    // Gradiente localizado no rodapé (§10): a parada do meio em 15% mantém os
    // dois terços de cima da foto quase intactos.
    photoGradient: ['transparent', 'rgba(20,13,15,0.15)', 'rgba(20,13,15,0.88)'],
  },

  onPhoto: {
    text: white,
    // 0,88 e não 0,95: sobre o véu do claro, o apoio precisa recuar do
    // título para a hierarquia existir.
    textMuted: 'rgba(255,255,255,0.88)',
    veil: 'rgba(20,13,15,0.55)',
    viewer: 'rgba(8,5,6,0.96)',
    dimBase: ink[950],
  },

  glass: {
    base: glass.baseLight,
    border: 'rgba(255,255,255,0.55)',
    intensity: 32,
    tint: 'light',
  },

  status,

  rating: {
    fill: star.light,
    track: star.trackLight,
  },
};
