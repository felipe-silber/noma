/**
 * Regras do design system que dá para verificar por máquina.
 *
 *     npm run check:ds
 *
 * O §14 é uma lista de aprovação, e boa parte dela só um olho resolve
 * (fotografia, hierarquia, se o bordô está bonito). Mas algumas das regras
 * são proibições literais — "sem stories na Home", "sem microfone na busca",
 * "sem comentários no feed" — e essas regridem em silêncio: alguém adiciona
 * um ícone de balão no card do feed seis meses depois e nada acusa.
 *
 * Cada regra aqui corresponde a uma linha do design system, citada no campo
 * `rule`. Comentários e documentação não contam: o script olha só o código.
 */

import { readFileSync, existsSync } from 'fs';

/** Remove comentários de bloco e de linha, para a doc não disparar a regra. */
function code(path) {
  if (!existsSync(path)) return '';
  return readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');
}

const checks = [
  {
    rule: '§8, §14 — "Stories no estilo Instagram: não implementar na Home."',
    file: 'app/(tabs)/index.tsx',
    // Sem `\b` no fim: o nome costuma vir em camelCase (`StoryRail`,
    // `storiesEnabled`) e a borda de palavra nunca casaria.
    forbid: /\bstor(y|ies)/i,
  },
  {
    rule: '§7, §14 — NomaSearchBar: "Apenas lupa; sem microfone."',
    file: 'src/design-system/components/NomaSearchBar.tsx',
    // Dois padrões porque a flag `i` estraga o lookahead: com ela `[a-z]`
    // casa maiúscula também, e `mic(?![a-z])` rejeitava o "E" de
    // `micEnabled`. O segundo padrão roda sem `i` e pega `mic` isolado ou
    // como prefixo camelCase, sem pegar `micro` (de `typography.micro`).
    // Sem `\b` inicial nas palavras completas: em `showMicrophone` não há
    // borda antes do "M".
    forbid: [/(microphone|microfone|dictation|voice)/i, /\b[Mm]ic(?![a-z])/],
  },
  {
    rule: '§7, §9, §14 — feed de amigos: curtir e salvar, sem comentários.',
    file: 'src/design-system/components/NomaFriendActivityCard.tsx',
    forbid: /CommentIcon|MessageCircle|onComment|\breply\b/i,
  },
  {
    rule: '§9 — card do pino: somente "Ver detalhes" (sem Ligar, Rotas, Compartilhar).',
    file: 'src/design-system/components/NomaSelectedVenueSheet.tsx',
    forbid: /Ligar|Como chegar|Compartilhar|Linking\./i,
  },
  {
    rule: '§13 — "não inserir cores HEX diretamente em componentes".',
    /*
     * Cobre `app` inteiro, não só as telas principais.
     *
     * Antes a regra parava em `app/(tabs)` e `app/place`, e por isso não viu
     * o pódio do ranking desenhado com três hexadecimais soltos e o número em
     * branco por cima — 2,19:1, reprovado, e invisível para quem enxerga
     * pouco contraste. Cor crua não quebra o build: ela quebra o tema escuro
     * e a acessibilidade, em silêncio.
     *
     * `#000` e `#fff` de três dígitos passam: o padrão exige seis, e sombra
     * preta é legítima.
     */
    files: [
      'src/design-system/components',
      'src/features',
      'app',
    ],
    forbidInTree: /#[0-9a-fA-F]{6}\b|rgba?\(/,
  },
];

import { readdirSync, statSync } from 'fs';
import { join } from 'path';

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.tsx?$/.test(p)) out.push(p);
  }
  return out;
}

let failures = 0;

for (const check of checks) {
  if (check.file) {
    const src = code(check.file);
    const patterns = Array.isArray(check.forbid) ? check.forbid : [check.forbid];
    const m = patterns.map((re) => src.match(re)).find(Boolean);
    if (m) {
      failures++;
      console.log(`\x1b[31m✗\x1b[0m ${check.rule}`);
      console.log(`    ${check.file}: encontrou "${m[0]}"\n`);
    } else {
      console.log(`\x1b[32m✓\x1b[0m ${check.rule}`);
    }
    continue;
  }

  const hits = [];
  for (const dir of check.files) {
    for (const f of walk(dir)) {
      const src = code(f);
      const m = src.match(check.forbidInTree);
      if (m) hits.push(`${f}: "${m[0]}"`);
    }
  }
  if (hits.length) {
    failures++;
    console.log(`\x1b[31m✗\x1b[0m ${check.rule}`);
    for (const h of hits) console.log(`    ${h}`);
    console.log('');
  } else {
    console.log(`\x1b[32m✓\x1b[0m ${check.rule}`);
  }
}

console.log('');
if (failures > 0) {
  console.log(`\x1b[31m\x1b[1m${failures} regra(s) do design system violada(s).\x1b[0m`);
  process.exit(1);
}
console.log('\x1b[32m\x1b[1mRegras verificáveis do §14 em dia.\x1b[0m');
