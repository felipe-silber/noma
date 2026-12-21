/**
 * Limpa o campo `website` dos lugares (veja lib/clean-website.ts).
 *
 *     npx tsx prisma/fix-websites.ts [--out arquivo.csv]   # só mostra (padrão)
 *     npx tsx prisma/fix-websites.ts --apply               # grava
 *
 * Não toca em quem teve o site corrigido à mão (procedência diferente de
 * `open_data`). Só altera `website`.
 */
import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { cleanWebsite } from './lib/clean-website';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');
const outIdx = process.argv.indexOf('--out');
const out = outIdx > 0 ? process.argv[outIdx + 1] : undefined;

async function main() {
  const rows = await prisma.place.findMany({
    where: { website: { not: null } },
    select: { id: true, name: true, website: true, fieldSources: true },
  });
  const changes: { id: string; name: string; de: string; para: string | null; motivo: string }[] = [];
  for (const r of rows) {
    const src = (r.fieldSources as Record<string, string> | null)?.website;
    if (src !== undefined && src !== 'open_data') continue;
    const v = cleanWebsite(r.website);
    if (v.value === r.website) continue;
    changes.push({ id: r.id, name: r.name, de: r.website!, para: v.value, motivo: v.motivo ?? '' });
  }
  const porMotivo: Record<string, number> = {};
  for (const c of changes) porMotivo[c.motivo] = (porMotivo[c.motivo] ?? 0) + 1;
  console.log({ comSite: rows.length, mudariam: changes.length });
  console.log('por motivo:', porMotivo);
  if (out) {
    writeFileSync(out, 'id;nome;motivo;de;para\n' + changes.map((c) => [c.id, c.name, c.motivo, c.de, c.para ?? ''].join(';')).join('\n'));
    console.log('lista completa em', out);
  }
  if (!apply) return console.log('(simulação: nada foi gravado; use --apply para gravar)');
  for (const c of changes) await prisma.place.update({ where: { id: c.id }, data: { website: c.para } });
  console.log(`${changes.length} lugares atualizados`);
}
main().finally(() => prisma.$disconnect());
