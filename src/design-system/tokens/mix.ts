/**
 * Interpolação entre duas cores do tema.
 *
 * Existe para rampas — a distribuição de notas precisa de dez degraus entre
 * o acento suave e o acento cheio, e cravar dez hexadecimais no componente
 * violaria o §13 e, pior, daria uma rampa que não muda no tema escuro.
 *
 * Interpola em sRGB direto, não em um espaço perceptual. Para uma rampa
 * dentro de um mesmo matiz — que é o único uso aqui — a diferença não
 * aparece; para interpolar entre matizes distantes, apareceria.
 */

function parse(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function toHex([r, g, b]: [number, number, number]): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/** `t` de 0 (só `from`) a 1 (só `to`). */
export function mix(from: string, to: string, t: number): string {
  const a = parse(from);
  const b = parse(to);
  return toHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/** `steps` cores igualmente espaçadas de `from` a `to`, inclusive. */
export function ramp(from: string, to: string, steps: number): string[] {
  if (steps <= 1) return [to];
  return Array.from({ length: steps }, (_, i) => mix(from, to, i / (steps - 1)));
}
