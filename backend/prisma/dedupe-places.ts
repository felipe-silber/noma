/**
 * Acha e esconde lugares duplicados: o MESMO estabelecimento cadastrado duas
 * vezes com nomes diferentes (razão social "Restaurante Akilo Ltda ME" e nome
 * fantasia "Quero Quilo Restaurante", por exemplo) — dois pinos empilhados.
 *
 * Como detecta: para cada lugar ainda sem `place_id`, repete a busca de vínculo
 * (Text Search IDs Only, gratuita). Se o Google devolve um `place_id` que JÁ
 * pertence a outro lugar nosso, a busca "reconheceu" os dois como o mesmo
 * estabelecimento — é a colisão que o `link` encontrava (índice único) e deixava
 * "para a fila de moderação". Dois lugares que o Google conhece separadamente
 * (cada um com seu próprio place_id) nunca entram aqui: são estabelecimentos
 * diferentes, mesmo que colados na mesma galeria.
 *
 * Fica o lugar vinculado (verificado pelo Google); o outro recebe
 * `hiddenReason = duplicate`. Nada é apagado, e quem tem avaliação, salvo, lista
 * ou favorito NÃO é tocado — aparece no relatório para decisão manual.
 * Dry-run por padrão.
 *
 *   npm run db:dedupe -- --region zona-oeste              # lista
 *   npm run db:dedupe -- --region zona-oeste --apply      # esconde
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PLACES_PROVIDER, PlacesProvider, PlacesUnavailableError } from '../src/places/google/places-provider';
import { GOOGLE_PHOTO_DISTRICTS } from '../src/places/google/photo-policy';
import { PrismaService } from '../src/prisma/prisma.service';
import { haversineKm } from '../src/places/places.service';

/** Acima disto, o "mesmo place_id" é um homônimo de outro lugar, não uma duplicata. */
const MAX_PAIR_METERS = 150;
/** Distância máxima dos pares que `--apply` esconde (padrão). Mais longe fica só no relatório. */
const DEFAULT_APPLY_METERS = 30;

const norm = (s: string) =>
  (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const head = (s: string) => norm(String(s).split(/\s[-–—|•]\s/)[0]);
/** Palavras que não distinguem um estabelecimento de outro. */
const GENERIC = new Set(
  'restaurante restaurant bar bares lanchonete padaria panificadora cafe cafeteria coffee pizzaria pizza burger burguer hamburgueria grill steakhouse steak house churrascaria bistro boteco choperia cervejaria lanches sushi cozinha casa do da de dos das the and by em no na sao paulo ltda eireli itaim bibi pinheiros vila madalena lapa perdizes jardins leopoldina oficial express delivery lounge'.split(' '),
);
const tokens = (s: string) => new Set(head(s).split(' ').filter((w) => w.length > 2 && !GENERIC.has(w)));
/**
 * Os nomes são do mesmo estabelecimento? Compara só as palavras que distinguem
 * ("Outback Steakhouse" e "Outback Shopping Vila Olímpia" dividem "outback"), e
 * exige que um conjunto contenha o outro ou que se sobreponham em 60%.
 * Dois nomes sem nada em comum (um negócio que fechou e outro que ocupou o
 * lugar) NÃO são duplicata, mesmo no mesmo ponto.
 */
function sameBusiness(a: string, b: string): boolean {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return false;
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  return common === A.size || common === B.size || common / (A.size + B.size - common) >= 0.6;
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const regionIdx = args.indexOf('--region');
  const region = regionIdx >= 0 ? args[regionIdx + 1] : undefined;
  const mIdx = args.indexOf('--max-meters');
  const applyMeters = mIdx >= 0 ? Number(args[mIdx + 1]) : DEFAULT_APPLY_METERS;
  if (region !== 'zona-oeste') throw new Error('use --region zona-oeste');

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const prisma = app.get(PrismaService);
  const provider = app.get<PlacesProvider>(PLACES_PROVIDER);

  const districts = [...GOOGLE_PHOTO_DISTRICTS];
  // Só quem tem um vizinho vinculado por perto pode ser duplicata dele.
  const candidates = await prisma.$queryRaw<
    { id: string; name: string; address: string; neighborhood: string; city: string; latitude: number; longitude: number }[]
  >`
    SELECT u.id, u.name, u.address, u.neighborhood, u.city, u.latitude, u.longitude
    FROM "Place" u
    WHERE u."hiddenReason" IS NULL AND u."googlePlaceId" IS NULL AND u."googleMatchedAt" IS NOT NULL
      AND u.district = ANY(${districts})
      AND EXISTS (
        SELECT 1 FROM "Place" l
        WHERE l."googlePlaceId" IS NOT NULL AND l."hiddenReason" IS NULL
          AND abs(l.latitude - u.latitude) < 0.0006 AND abs(l.longitude - u.longitude) < 0.0006
      )`;
  console.log(`${candidates.length} lugares sem vínculo com vizinho vinculado por perto (busca gratuita)...`);

  const pairs: { dupe: (typeof candidates)[number]; owner: { id: string; name: string }; meters: number }[] = [];
  let failures = 0;
  for (const c of candidates) {
    try {
      const query = [c.name, c.address, c.neighborhood, c.city].filter(Boolean).join(', ');
      const placeId = await provider.findPlaceId(query, { latitude: c.latitude, longitude: c.longitude, radiusMeters: 500 });
      failures = 0;
      if (!placeId) continue;
      const owner = await prisma.place.findUnique({ where: { googlePlaceId: placeId } });
      if (!owner || owner.id === c.id || owner.hiddenReason) continue;
      const meters = haversineKm(c.latitude, c.longitude, owner.latitude, owner.longitude) * 1000;
      if (meters <= MAX_PAIR_METERS) pairs.push({ dupe: c, owner: { id: owner.id, name: owner.name }, meters });
    } catch (e) {
      if (!(e instanceof PlacesUnavailableError)) throw e;
      if (++failures >= 8) {
        console.error('⚠️  falhas seguidas do provedor — parando.');
        break;
      }
    }
  }

  const used = new Set(
    (
      await prisma.place.findMany({
        where: {
          id: { in: pairs.map((p) => p.dupe.id) },
          OR: [
            { totalReviews: { gt: 0 } },
            { savedPlaces: { some: {} } },
            { listPlaces: { some: {} } },
            { favoritePlaces: { some: {} } },
          ],
        },
        select: { id: true },
      })
    ).map((p) => p.id),
  );

  // Só é duplicata de verdade quando o NOME também é do mesmo estabelecimento.
  // Nome diferente no mesmo ponto é negócio que fechou e outro que ocupou o
  // lugar (ou duas lojas da mesma galeria): isso não se esconde como duplicata.
  const sameName = pairs.filter((p) => sameBusiness(p.dupe.name, p.owner.name));
  const sure = sameName.filter((p) => p.meters <= applyMeters);
  console.log(
    `\n${pairs.length} lugares dividem o place_id com outro: ${sameName.length} com nome do mesmo estabelecimento, ` +
      `${pairs.length - sameName.length} com nomes diferentes (não são duplicata; ignorados).`,
  );
  console.log(`Duplicatas a até ${applyMeters} m (as que o --apply esconde): ${sure.length}. De ${applyMeters} a ${MAX_PAIR_METERS} m: ${sameName.length - sure.length}, só no relatório.`);
  for (const p of sure) {
    console.log(`  · "${p.dupe.name}"  →  fica "${p.owner.name}"  (${Math.round(p.meters)} m)${used.has(p.dupe.id) ? '  [TEM USO]' : ''}`);
  }
  if (!apply) {
    console.log('\n(dry-run: nada foi alterado; use --apply)');
  } else {
    const ids = sure.filter((p) => !used.has(p.dupe.id)).map((p) => p.dupe.id);
    const { count } = await prisma.place.updateMany({
      where: { id: { in: ids } },
      data: { hiddenReason: 'duplicate', hiddenAt: new Date() },
    });
    console.log(`\n✅ ${count} escondidos como duplicata.`);
  }
  await app.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
