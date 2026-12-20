/**
 * Corrige a cozinha de lugares que ficaram com o padrão `cervejaria`.
 *
 *     npx tsx prisma/fix-cuisine-from-name.ts            # só mostra (padrão)
 *     npx tsx prisma/fix-cuisine-from-name.ts --apply    # grava
 *
 * Conservador de propósito: só mexe em quem tem cozinha exatamente
 * `{cervejaria}` e cujo NOME aponta outra cozinha com clareza. Quem não tem
 * pista no nome fica como está, porque do banco não dá para separar o bar que
 * é de fato cervejaria do que só recebeu o padrão. Nomes com "restaurante"
 * não são tocados.
 *
 * Não altera `category`, só `cuisine`.
 */
import { CuisineType, PlaceCategory, PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { cuisinesFromName } from './lib/name-cuisine';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');
const outIdx = process.argv.indexOf('--out');
const out = outIdx > 0 ? process.argv[outIdx + 1] : undefined;

async function main() {
  const rows = await prisma.place.findMany({
    where: { category: PlaceCategory.bar, cuisine: { equals: [CuisineType.cervejaria] } },
    select: { id: true, name: true },
  });

  const changes: { id: string; name: string; to: CuisineType[] }[] = [];
  let sem_pista = 0;
  let restaurante = 0;
  for (const r of rows) {
    if (/restaurante/i.test(r.name)) {
      restaurante += 1;
      continue;
    }
    const to = cuisinesFromName(r.name);
    if (to.length === 0 || (to.length === 1 && to[0] === CuisineType.cervejaria)) {
      sem_pista += 1;
      continue;
    }
    changes.push({ id: r.id, name: r.name, to });
  }

  const byCuisine: Record<string, number> = {};
  for (const c of changes) byCuisine[c.to.join('+')] = (byCuisine[c.to.join('+')] ?? 0) + 1;
  console.log({ candidatos: rows.length, mudariam: changes.length, sem_pista, ignorados_restaurante: restaurante });
  console.log('por nova cozinha:', byCuisine);

  if (out) {
    writeFileSync(out, 'id;nome;nova_cozinha\n' + changes.map((c) => `${c.id};${c.name};${c.to.join('+')}`).join('\n'));
    console.log('lista completa em', out);
  }

  if (!apply) return console.log('(simulação: nada foi gravado; use --apply para gravar)');
  for (const c of changes) await prisma.place.update({ where: { id: c.id }, data: { cuisine: c.to } });
  console.log(`${changes.length} lugares atualizados`);
}

main().finally(() => prisma.$disconnect());
