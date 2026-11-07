import {
  border,
  glass,
  ink,
  neutral,
  offWhite,
  overlay,
  rose,
  star,
  statusDark,
  white,
  wine,
} from '../tokens/palette';
import type { Theme } from './types';

/** Tema escuro — Design System v1, §4.1, coluna Dark. */
export const darkTheme: Theme = {
  scheme: 'dark',

  bg: {
    canvas: ink[950],
    surface: ink[900],
    surfaceAlt: ink[800],
  },

  text: {
    primary: offWhite,
    secondary: neutral[300],
    muted: neutral[350],
    onAccent: white,
  },

  // Aqui a divisão fill/ink se paga: `wine[500]` sustenta texto branco em cima
  // (6,2:1) mas como tinta sobre o canvas fica em 3,1:1. `wine[400]` resolve a
  // tinta (6,3:1) e não serviria de fundo (branco em cima daria 3,0:1).
  accent: {
    fill: wine[500],
    ink: wine[400],
    strong: wine[700],
    subtle: '#45232C',
    onFillSubtle: 'rgba(255,255,255,0.22)',
  },

  border: {
    subtle: border.dark,
    strong: border.strongDark,
  },

  icon: {
    primary: rose,
  },

  overlay: {
    scrim: overlay.scrimDark,
    photoGradient: ['transparent', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.9)'],
  },

  onPhoto: {
    text: white,
    textMuted: 'rgba(255,255,255,0.88)',
    veil: 'rgba(0,0,0,0.6)',
    viewer: 'rgba(0,0,0,0.97)',
    dimBase: ink[950],
  },

  glass: {
    base: glass.baseDark,
    // No escuro a borda especular é um realce de luz, não um contorno: mais
    // fraca que no claro, senão vira um fio branco desenhado em volta.
    border: 'rgba(255,255,255,0.14)',
    intensity: 40,
    tint: 'dark',
  },

  status: statusDark,

  rating: {
    fill: star.dark,
    track: star.trackDark,
  },
};
