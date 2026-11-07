/**
 * Vincula os lugares do banco ao `place_id` do Google.
 *
 * O `place_id` é o único dado da Places API que os termos permitem guardar para
 * sempre. Com ele o app mostra a nota e as fotos do Google (Places UI Kit) e
 * monta o link "Ver no Google Maps".
 *
 * Custo:
 *  - Busca: Text Search com field mask `places.id` → SKU "IDs Only", grátis e
 *    sem limite. NÃO acrescente campos na máscara: qualquer outro muda o SKU.
 *  - Verificação (ligada por padrão): busca por nome não aceita restringir a
 *    área, só dar preferência a ela, então o 1º resultado pode ser um homônimo
 *    longe dali. Para descartar isso pedimos só a `location` do candidato
 *    (Place Details Essentials: 10 mil grátis/mês, depois US$ 5 por mil) e
 *    aceitamos se estiver a até --max-distance metros. A coordenada do Google é
 *    usada só na comparação e não é gravada.
 *
 * Lugares com reviews são vinculados primeiro, depois os de maior confiança.
 *
 * Uso:
 *   npm run db:link:google -- --dry-run --limit 20
 *   npm run db:link:google -- --limit 2000
 *   npm run db:link:google -- --no-verify         # custo zero, aceita homônimos
 *   npm run db:link:google -- --max-verify 9000   # teto de verificações (padrão 9000)
 *   npm run db:link:google -- --force             # tenta de novo quem ficou sem vínculo
 */
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const API = 'https://places.googleapis.com/v1';
const CONCURRENCY = 4;

interface Candidate {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  return {
    limit: Number(value('--limit') ?? 500),
    maxDistance: Number(value('--max-distance') ?? 250),
    maxVerify: Number(value('--max-verify') ?? 9000),
    verify: !args.includes('--no-verify'),
    force: args.includes('--force'),
    dryRun: args.includes('--dry-run'),
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Repete em 429/5xx com espera exponencial. */
async function googleFetch(url: string, init: RequestInit, attempt = 0): Promise<Response> {
  const response = await fetch(url, init);
  if ((response.status === 429 || response.status >= 500) && attempt < 5) {
    await sleep(1000 * 2 ** attempt);
    return googleFetch(url, init, attempt + 1);
  }
  return response;
}

async function searchPlaceId(key: string, place: Candidate): Promise<string | null> {
  const address = place.address === 'Endereço não informado' ? null : place.address;
  const response = await googleFetch(`${API}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      // IDs Only — grátis. Não mexa sem conferir o SKU.
      'X-Goog-FieldMask': 'places.id',
    },
    body: JSON.stringify({
      textQuery: [place.name, address, place.city].filter(Boolean).join(', '),
      locationBias: {
        circle: { center: { latitude: place.latitude, longitude: place.longitude }, radius: 300 },
      },
      pageSize: 1,
      languageCode: 'pt-BR',
      regionCode: 'BR',
    }),
  });
  if (!response.ok) {
    throw new Error(`searchText ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
  const json = (await response.json()) as { places?: { id: string }[] };
  return json.places?.[0]?.id ?? null;
}

async function fetchLocation(key: string, placeId: string) {
  const response = await googleFetch(`${API}/places/${placeId}`, {
    headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'location' },
  });
  if (!response.ok) {
    throw new Error(`placeDetails ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
  const json = (await response.json()) as { location?: { latitude: number; longitude: number } };
  return json.location ?? null;
}

function meters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function main() {
  const args = parseArgs();
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error('Defina GOOGLE_PLACES_API_KEY no backend/.env.');

  const where: Prisma.PlaceWhereInput = args.force
    ? { googlePlaceId: null }
    : { googlePlaceId: null, googleMatchedAt: null };
  const candidates: Candidate[] = await prisma.place.findMany({
    where,
    select: { id: true, name: true, address: true, city: true, latitude: true, longitude: true },
    orderBy: [{ totalReviews: 'desc' }, { sourceConfidence: { sort: 'desc', nulls: 'last' } }],
    take: args.limit,
  });
  console.log(
    `🔗 ${candidates.length} lugares para vincular` +
      (args.verify ? ` (verificação até ${args.maxDistance} m, teto ${args.maxVerify})` : ' (sem verificação)') +
      (args.dryRun ? ' — dry-run' : ''),
  );

  const stats = { vinculados: 0, semResultado: 0, longeDemais: 0, jaUsadoPorOutro: 0, erros: 0 };
  let cursor = 0;
  let verifications = 0;
  let budgetHit = false;

  async function worker() {
    while (cursor < candidates.length && !budgetHit) {
      const place = candidates[cursor++];
      try {
        const placeId = await searchPlaceId(key!, place);
        let accepted = placeId;

        if (!placeId) stats.semResultado += 1;
        else if (args.verify) {
          if (verifications >= args.maxVerify) {
            budgetHit = true;
            break;
          }
          verifications += 1;
          const location = await fetchLocation(key!, placeId);
          const distance = location
            ? meters(place.latitude, place.longitude, location.latitude, location.longitude)
            : Infinity;
          if (distance > args.maxDistance) {
            accepted = null;
            stats.longeDemais += 1;
          }
        }

        if (args.dryRun) {
          if (accepted) stats.vinculados += 1;
          console.log(`   ${accepted ? '✓' : '·'} ${place.name}${accepted ? ` → ${accepted}` : ''}`);
          continue;
        }

        try {
          await prisma.place.update({
            where: { id: place.id },
            data: { googlePlaceId: accepted, googleMatchedAt: new Date() },
          });
          if (accepted) stats.vinculados += 1;
        } catch (err) {
          // Dois registros nossos apontando para o mesmo lugar do Google: fica com o primeiro.
          if ((err as { code?: string }).code !== 'P2002') throw err;
          stats.jaUsadoPorOutro += 1;
          await prisma.place.update({ where: { id: place.id }, data: { googleMatchedAt: new Date() } });
        }
      } catch (err) {
        stats.erros += 1;
        console.warn(`   ⚠️ ${place.name}: ${(err as Error).message}`);
      }

      const done = cursor;
      if (done % 50 === 0) console.log(`   ${done}/${candidates.length}`);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  console.log('✅ Resultado:', stats, `| verificações pagas/grátis usadas: ${verifications}`);
  if (budgetHit) {
    console.log(`   Parei no teto de ${args.maxVerify} verificações para não sair da cota grátis.`);
  }
}

main()
  .catch((err) => {
    console.error(`❌ ${(err as Error).message}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
