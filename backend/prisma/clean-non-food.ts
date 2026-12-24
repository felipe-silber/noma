/**
 * Remove do catálogo os lugares que claramente não são de comer ou beber
 * (veja `src/places/non-food.ts`) e que ninguém usa.
 *
 * Só apaga o que não tem avaliação, salvo, lista nem favorito: é dado que o
 * Overture recria, e o importador agora já o ignora. Dry-run por padrão.
 *
 *   npm run db:clean:non-food              # lista
 *   npm run db:clean:non-food -- --apply   # apaga
 */
import { PrismaClient } from '@prisma/client';
import { looksNotFood } from '../src/places/non-food';

const prisma = new PrismaClient();

async function main() {
  const apply = process.argv.includes('--apply');
  const places = await prisma.place.findMany({
    where: {
      totalReviews: 0,
      savedPlaces: { none: {} },
      listPlaces: { none: {} },
      favoritePlaces: { none: {} },
    },
    select: { id: true, name: true, district: true },
  });
  const hits = places.filter((p) => looksNotFood(p.name));
  console.log(`${hits.length} lugares sem uso com nome que não é de comer ou beber (de ${places.length}).`);
  for (const p of hits) console.log(`  · ${p.name}${p.district ? ` — ${p.district}` : ''}`);
  if (!apply) return console.log('\n(dry-run: nada foi apagado; use --apply)');
  const { count } = await prisma.place.deleteMany({ where: { id: { in: hits.map((p) => p.id) } } });
  console.log(`\n✅ ${count} apagados.`);
}

main().finally(() => prisma.$disconnect());
