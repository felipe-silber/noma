/**
 * Preenche o distrito oficial e o bairro dos lugares de São Paulo a partir das
 * coordenadas (veja `lib/neighborhoods.ts`).
 *
 * Bairro que já veio preenchido da fonte (ex.: `addr:suburb` do OSM) é mantido,
 * só com a grafia padronizada; o genérico "São Paulo" é substituído. Com
 * `--force` tudo é recalculado.
 *
 * Uso:
 *   npm run db:assign:neighborhoods              # só quem ainda não tem distrito
 *   npm run db:assign:neighborhoods -- --force   # recalcula todos
 *   npm run db:assign:neighborhoods -- --dry-run
 */
import { PrismaClient } from '@prisma/client';
import { NeighborhoodResolver, normalize, titleCase } from './lib/neighborhoods';

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const dryRun = args.includes('--dry-run');

  const resolver = new NeighborhoodResolver();
  const places = await prisma.place.findMany({
    where: force ? {} : { district: null },
    select: { id: true, latitude: true, longitude: true, neighborhood: true, city: true },
  });
  console.log(`🗺️  ${places.length} lugares para processar${dryRun ? ' (dry-run)' : ''}`);

  // Agrupa por (distrito, bairro) para gravar com updateMany em poucas idas ao banco.
  const groups = new Map<string, { district: string; neighborhood: string; ids: string[] }>();
  let outsideCity = 0;
  let outsidePolygons = 0;

  for (const place of places) {
    if (normalize(place.city) !== 'sao paulo') {
      outsideCity += 1;
      continue;
    }
    const { district, neighborhood } = resolver.resolve(place.latitude, place.longitude);
    if (!district || !neighborhood) {
      outsidePolygons += 1;
      continue;
    }
    const generic = !place.neighborhood || normalize(place.neighborhood) === normalize(place.city);
    const finalNeighborhood = force || generic ? neighborhood : titleCase(place.neighborhood);
    const key = `${district}|${finalNeighborhood}`;
    const group = groups.get(key);
    if (group) group.ids.push(place.id);
    else groups.set(key, { district, neighborhood: finalNeighborhood, ids: [place.id] });
  }

  const topDistricts = [...groups.values()]
    .reduce((acc, g) => acc.set(g.district, (acc.get(g.district) ?? 0) + g.ids.length), new Map<string, number>());
  console.log(`   fora da cidade: ${outsideCity} | fora dos distritos: ${outsidePolygons}`);
  console.log(
    '   distritos com mais lugares:',
    [...topDistricts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([d, n]) => `${d} (${n})`).join(', '),
  );

  if (dryRun) {
    console.table(
      [...groups.values()].slice(0, 12).map((g) => ({ distrito: g.district, bairro: g.neighborhood, lugares: g.ids.length })),
    );
    return;
  }

  let updated = 0;
  for (const group of groups.values()) {
    for (let i = 0; i < group.ids.length; i += 1000) {
      const result = await prisma.place.updateMany({
        where: { id: { in: group.ids.slice(i, i + 1000) } },
        data: { district: group.district, neighborhood: group.neighborhood },
      });
      updated += result.count;
    }
  }
  console.log(`✅ ${updated} lugares com distrito e bairro. Credite "GeoSampa / Prefeitura de São Paulo" e "© OpenStreetMap".`);
}

main()
  .catch((err) => {
    console.error(`❌ ${(err as Error).message}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
