/**
 * Migra um arquivo do shim `@/theme` para `@/design-system`.
 *
 *     node scripts/migrate-shim.mjs <arquivo> [<arquivo>...]
 *
 * A tradução é determinística porque o shim JÁ É a tabela: cada nome antigo
 * aponta para exatamente um token semântico (ver src/theme/colors.ts). Este
 * script aplica a mesma tabela no código-fonte e remove o intermediário.
 *
 * O que ele NÃO faz: redesenhar. Um arquivo migrado desenha exatamente a
 * mesma coisa que desenhava antes — os valores já vinham do design system
 * através do shim. O ganho é de arquitetura, não visual.
 *
 * Sempre rodar `npm run typecheck` depois: onde a tradução não couber, o
 * TypeScript acusa, e aí é caso para olhar à mão.
 */
import { readFileSync, writeFileSync } from 'fs';

/** Cores. Ordem importa: as expressões com `??` têm de vir antes das simples. */
const COLORS = [
  ["colors['surface-container-lowest'] ?? colors.surface", 't.bg.surface'],
  ["colors['charcoal-ink'] ?? colors.textPrimary", 't.text.primary'],
  ["colors['on-surface-variant'] ?? colors.textSecondary", 't.text.secondary'],
  ["colors['divider-silk'] ?? colors.divider", 't.border.subtle'],
  ["colors['divider-silk'] ?? colors.border", 't.border.subtle'],
  ["colors['outline-variant'] ?? colors.textTertiary", 't.border.subtle'],
  ["colors['surface-container'] ?? colors.surfaceAlt", 't.bg.surfaceAlt'],
  ["colors['surface-container-high'] ?? colors.surfaceAlt", 't.bg.surfaceAlt'],
  ['colors.primary ?? colors.bordeaux', 't.accent.ink'],
  ['colors.bordeaux ?? colors.accent', 't.accent.ink'],
  ['colors.bordeauxSoft ?? colors.accentSoft', 't.accent.subtle'],
  ["colors['on-primary'] ?? colors.textInverse", 't.text.onAccent'],

  ["colors['surface-container-lowest']", 't.bg.surface'],
  ["colors['surface-container-low']", 't.bg.surface'],
  ["colors['surface-container-high']", 't.bg.surfaceAlt'],
  ["colors['surface-container']", 't.bg.canvas'],
  ["colors['charcoal-ink']", 't.text.primary'],
  ["colors['on-surface-variant']", 't.text.secondary'],
  ["colors['on-surface']", 't.text.primary'],
  ["colors['divider-silk']", 't.border.subtle'],
  ["colors['outline-variant']", 't.border.subtle'],
  ["colors['on-primary']", 't.text.onAccent'],
  ["colors['paper-cream']", 't.bg.surface'],

  ['colors.background', 't.bg.canvas'],
  ['colors.surfaceAlt', 't.bg.surfaceAlt'],
  ['colors.surfaceDark', 't.text.primary'],
  ['colors.surface', 't.bg.surface'],
  ['colors.textPrimary', 't.text.primary'],
  ['colors.textSecondary', 't.text.secondary'],
  ['colors.textTertiary', 't.text.muted'],
  ['colors.textInverse', 't.bg.surface'],
  ['colors.borderStrong', 't.border.strong'],
  ['colors.border', 't.border.subtle'],
  ['colors.divider', 't.border.subtle'],
  ['colors.outline', 't.border.strong'],
  ['colors.accentDark', 't.accent.strong'],
  ['colors.accentSoft', 't.accent.subtle'],
  ['colors.bordeauxSoftStrong', 't.accent.subtle'],
  ['colors.bordeauxSoft', 't.accent.subtle'],
  ['colors.bordeaux', 't.accent.ink'],
  ['colors.accent', 't.accent.ink'],
  ['colors.primary', 't.accent.ink'],
  ['colors.danger', 't.status.error'],
  ['colors.error', 't.status.error'],
  ['colors.success', 't.status.success'],
  ['colors.warning', 't.status.warning'],
  ['colors.info', 't.status.info'],
  ['colors.olive', 't.status.success'],
  ['colors.oliveSoft', 't.bg.surfaceAlt'],
  ['colors.starTrack', 't.rating.track'],
  ['colors.star', 't.rating.fill'],
  ['colors.overlayLight', 't.bg.surfaceAlt'],
  ['colors.overlay', 't.overlay.scrim'],
  ['colors.white', 't.text.onAccent'],
  // Tons das conquistas, já colapsados pelo shim.
  ['colors.tintPeachInk', 't.accent.ink'],
  ['colors.tintRoseInk', 't.accent.ink'],
  ['colors.tintMintInk', 't.status.success'],
  ['colors.tintLavenderInk', 't.status.info'],
  ['colors.tintGoldInk', 't.rating.fill'],
  ['colors.tintPeach', 't.accent.subtle'],
  ['colors.tintRose', 't.accent.subtle'],
  ['colors.tintMint', 't.bg.surfaceAlt'],
  ['colors.tintLavender', 't.bg.surfaceAlt'],
  ['colors.tintGold', 't.bg.surfaceAlt'],
];

/** Tipografia: os nomes antigos e os aliases, para os 12 tokens do §3. */
const TYPOGRAPHY = [
  ["typography['display-hero']", 'typography.display'],
  ["typography['headline-lg-mobile']", 'typography.h3'],
  ["typography['headline-lg']", 'typography.h2'],
  ["typography['headline-md']", 'typography.cardTitle'],
  ["typography['body-lg']", 'typography.bodyLg'],
  ["typography['body-md']", 'typography.body'],
  ["typography['meta-data']", 'typography.caption'],
  ["typography['meta-caps']", 'typography.micro'],
  ["typography['label-caps']", 'typography.micro'],
  ['typography.bodySmall', 'typography.body'],
  ['typography.overline', 'typography.micro'],
  ['typography.subtitle', 'typography.body'],
  ['typography.small', 'typography.caption'],
  ['typography.title', 'typography.cardTitle'],
  ['typography.rating', 'typography.bodyMedium'],
];

/** Raios: a escala antiga tinha nomes que já não existem. */
const RADII = [
  ['radius.DEFAULT', 'radius.xs'],
  ['radius.none', '0'],
];

/** Tokens de tema usados no corpo do componente, fora da fábrica de estilos. */
const THEME_GROUPS = 'bg|text|accent|border|status|rating|overlay|onPhoto|glass|elevation|scheme';

function migrate(path) {
  let src = readFileSync(path, 'utf8');
  const before = src;

  // 1. A fábrica de estilos.
  src = src.replace(/const styles = themed\(\((?:colors|c)\) => \(\{/g, 'const styles = styled((t) => ({');
  src = src.replace(/const styles = themed\(\(\) => \(\{/g, 'const styles = styled(() => ({');

  // 2. Tokens.
  for (const [a, b] of [...COLORS, ...TYPOGRAPHY, ...RADII]) src = src.split(a).join(b);

  // 3. `t.` só vale dentro da fábrica. No corpo do componente é `theme.`.
  const cut = src.search(/const styles = styled\(/);
  if (cut > 0) {
    const head = src
      .slice(0, cut)
      .replace(new RegExp(`\\bt\\.(${THEME_GROUPS})\\b`, 'g'), 'theme.$1');
    src = head + src.slice(cut);
  }

  // 4. O import.
  src = src.replace(
    /import \{[^}]*\} from '@\/theme';\n/,
    (m) => {
      const names = new Set();
      if (/\bstyled\b|const styles = styled/.test(src)) names.add('styled');
      if (new RegExp(`theme\\.(${THEME_GROUPS})`).test(src)) names.add('theme');
      for (const n of ['layout', 'radius', 'spacing', 'typography', 'elevation'])
        if (new RegExp(`\\b${n}\\.`).test(m + src)) names.add(n);
      const sorted = [...names].sort();
      return `import {\n${sorted.map((n) => `  ${n},`).join('\n')}\n} from '@/design-system';\n`;
    },
  );

  if (src !== before) {
    writeFileSync(path, src);
    return true;
  }
  return false;
}

let changed = 0;
for (const path of process.argv.slice(2)) {
  if (migrate(path)) {
    changed += 1;
    console.log('migrado', path);
  } else {
    console.log('sem mudanças', path);
  }
}
console.log(`\n${changed} arquivo(s) migrado(s). Rode \`npm run typecheck\`.`);
