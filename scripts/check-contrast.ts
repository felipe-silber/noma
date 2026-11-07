/**
 * Validação de contraste dos tokens semânticos — Design System v1, §4 e §11.
 *
 * O §4 é explícito: "não assumir que todos os pares da tabela serão aprovados
 * automaticamente". Este script checa os pares que o app realmente desenha,
 * nos dois temas, contra WCAG 2.2 AA — 4,5:1 para texto, 3:1 para ícones e
 * elementos gráficos de UI.
 *
 *   npm run check:contrast
 *
 * Um par reprovado não é um aviso: é um token para corrigir antes de qualquer
 * componente ser construído em cima dele.
 */

// Único global de Node que o script usa. Declarado aqui em vez de arrastar
// `@types/node` para um projeto React Native que não tem outro uso para ele.
declare const process: { exit(code: number): never };

import { darkTheme } from '../src/design-system/themes/dark';
import { lightTheme } from '../src/design-system/themes/light';
import type { Theme } from '../src/design-system/themes/types';

type Level = 'text' | 'ui' | 'separation';

interface Pair {
  label: string;
  fg: string;
  bg: string;
  level: Level;
}

/**
 * `text` e `ui` são os mínimos do §11 (WCAG 2.2 AA). `separation` não é AA:
 * é o piso que mantém dois níveis de texto visivelmente distintos um do
 * outro — sem ele, empurrar um token para passar em AA silenciosamente
 * achata a hierarquia tipográfica.
 */
const THRESHOLD: Record<Level, number> = { text: 4.5, ui: 3, separation: 1.2 };

/** Canal sRGB -> linear, conforme WCAG 2.x. */
function channel(v: number): number {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function parseHex(hex: string): { r: number; g: number; b: number; a: number } {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
    a: full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1,
  };
}

function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(fg: string, bg: string): number {
  const a = luminance(fg);
  const b = luminance(bg);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Pares reais de cada tema.
 *
 * "Real" quer dizer: uma combinação que alguma tela de fato desenha. Checar a
 * matriz inteira de texto × fundo produziria reprovações em pares que nunca
 * acontecem, e esconderia os que importam no meio do ruído.
 */
function pairsFor(t: Theme): Pair[] {
  const surfaces: Array<[string, string]> = [
    ['canvas', t.bg.canvas],
    ['surface', t.bg.surface],
    ['surfaceAlt', t.bg.surfaceAlt],
  ];

  const pairs: Pair[] = [];

  for (const [name, bg] of surfaces) {
    pairs.push(
      { label: `text.primary sobre bg.${name}`, fg: t.text.primary, bg, level: 'text' },
      { label: `text.secondary sobre bg.${name}`, fg: t.text.secondary, bg, level: 'text' },
      { label: `text.muted sobre bg.${name}`, fg: t.text.muted, bg, level: 'text' },
      { label: `accent.ink sobre bg.${name}`, fg: t.accent.ink, bg, level: 'text' },
      { label: `icon.primary sobre bg.${name}`, fg: t.icon.primary, bg, level: 'ui' },
      { label: `rating.fill sobre bg.${name}`, fg: t.rating.fill, bg, level: 'ui' },
      { label: `border.strong sobre bg.${name}`, fg: t.border.strong, bg, level: 'ui' },
    );
  }

  pairs.push(
    { label: 'text.onAccent sobre accent.fill', fg: t.text.onAccent, bg: t.accent.fill, level: 'text' },
    { label: 'text.onAccent sobre accent.strong', fg: t.text.onAccent, bg: t.accent.strong, level: 'text' },
    { label: 'accent.ink sobre accent.subtle', fg: t.accent.ink, bg: t.accent.subtle, level: 'text' },
    { label: 'text.primary sobre accent.subtle', fg: t.text.primary, bg: t.accent.subtle, level: 'text' },
    // A hierarquia de texto só existe se os três níveis forem distinguíveis
    // entre si. Isto é o que impede `secondary` e `muted` de convergirem
    // quando um deles é empurrado para passar em AA.
    { label: 'text.secondary vs text.muted (separação)', fg: t.text.secondary, bg: t.text.muted, level: 'separation' },
  );

  for (const key of ['success', 'warning', 'error', 'info'] as const) {
    pairs.push(
      { label: `status.${key} sobre bg.canvas`, fg: t.status[key], bg: t.bg.canvas, level: 'text' },
      { label: `status.${key} sobre bg.surface`, fg: t.status[key], bg: t.bg.surface, level: 'text' },
    );
  }

  // Texto branco sobre o trecho mais escuro do gradiente de foto (§10). A
  // parada final é o que fica atrás do nome do lugar em todo card fotográfico.
  const deepest = t.overlay.photoGradient[2];
  const m = deepest.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) {
    const hex =
      '#' + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('');
    pairs.push({
      label: 'text.onAccent sobre fim do gradiente de foto',
      fg: t.text.onAccent,
      bg: hex,
      level: 'text',
    });
  }

  return pairs;
}

function report(name: string, theme: Theme): number {
  const rows = pairsFor(theme).map((p) => {
    const r = ratio(p.fg, p.bg);
    return { ...p, r, pass: r >= THRESHOLD[p.level] };
  });

  const failures = rows.filter((r) => !r.pass);
  const width = Math.max(...rows.map((r) => r.label.length));

  console.log(`\n\x1b[1m${name}\x1b[0m  —  ${rows.length - failures.length}/${rows.length} aprovados`);
  console.log('─'.repeat(width + 24));

  for (const r of rows) {
    const mark = r.pass ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
    const need = THRESHOLD[r.level].toFixed(1);
    const got = r.r.toFixed(2).padStart(5);
    const dim = r.pass ? '\x1b[2m' : '\x1b[31m';
    console.log(`${mark} ${r.label.padEnd(width)}  ${dim}${got}:1  (min ${need})\x1b[0m`);
  }

  return failures.length;
}

const failed = report('TEMA CLARO', lightTheme) + report('TEMA ESCURO', darkTheme);

console.log('');
if (failed > 0) {
  console.log(`\x1b[31m\x1b[1m${failed} par(es) reprovados.\x1b[0m Corrija os tokens antes de construir em cima deles.`);
  process.exit(1);
}
console.log('\x1b[32m\x1b[1mTodos os pares aprovados em WCAG 2.2 AA.\x1b[0m');
