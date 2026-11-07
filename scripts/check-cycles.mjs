/**
 * Detector de ciclos de import em tempo de execução.
 *
 *   npm run check:cycles
 *
 * Existe porque nem o `tsc` nem o `expo export` pegam esta classe de erro: o
 * grafo de módulos resolve normalmente, e a falha só aparece quando o app
 * roda e um módulo é lido antes de terminar de inicializar —
 * "Cannot read property 'x' of undefined", apontando para uma linha de
 * `export ... from` que parece inocente.
 *
 * O caso concreto que motivou o script: o shim `@/theme` importava do barril
 * `@/design-system`, que carrega os componentes, e vários deles importam
 * `RestaurantImage`, que importa `@/theme` de volta. A regra que daí saiu é
 * que o shim só importa de módulos profundos do design system, nunca do
 * barril.
 *
 * Imports apenas de tipo são ignorados: somem na compilação e não podem
 * criar ciclo de inicialização.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';

const ROOT = process.argv[2];
const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) { if (e !== 'node_modules') walk(p); }
    else if (/\.tsx?$/.test(p)) files.push(p);
  }
})(join(ROOT, 'src'));
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(p)) files.push(p);
  }
})(join(ROOT, 'app'));

const norm = (p) => p.replace(ROOT + '/', '');
const tryResolve = (base) => {
  for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
    if (existsSync(base + ext)) return base + ext;
  }
  return existsSync(base) && statSync(base).isFile() ? base : null;
};

const graph = new Map();
// Only `import`/`export ... from` statements — a `import type` is erased at
// runtime and cannot create an initialisation cycle.
const RE = /^\s*(?:import|export)\s+(?!type\s)([\s\S]*?)from\s+['"]([^'"]+)['"]/gm;

for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const deps = new Set();
  for (const m of src.matchAll(RE)) {
    const spec = m[2];
    let target = null;
    if (spec.startsWith('@/')) target = tryResolve(join(ROOT, 'src', spec.slice(2)));
    else if (spec.startsWith('.')) target = tryResolve(resolve(dirname(f), spec));
    if (target) deps.add(norm(target));
  }
  graph.set(norm(f), [...deps]);
}

const WHITE = 0, GREY = 1, BLACK = 2;
const color = new Map([...graph.keys()].map(k => [k, WHITE]));
const stack = [];
const cycles = [];

function dfs(n) {
  color.set(n, GREY); stack.push(n);
  for (const d of graph.get(n) ?? []) {
    if (color.get(d) === GREY) cycles.push([...stack.slice(stack.indexOf(d)), d]);
    else if (color.get(d) === WHITE) dfs(d);
  }
  stack.pop(); color.set(n, BLACK);
}
for (const n of graph.keys()) if (color.get(n) === WHITE) dfs(n);

if (!cycles.length) { console.log('\x1b[32mNenhum ciclo de import em tempo de execução.\x1b[0m'); process.exit(0); }
console.log(`\x1b[31m${cycles.length} ciclo(s):\x1b[0m\n`);
for (const c of cycles) console.log('  ' + c.join('\n    -> ') + '\n');
process.exit(1);
