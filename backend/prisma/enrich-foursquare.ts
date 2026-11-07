/**
 * Cruza os lugares do banco com o Foursquare Places API para trazer as **fotos**,
 * que o OpenStreetMap não tem.
 *
 * O trabalho é dividido em duas fases porque o Foursquare cobra por campo:
 *
 *  1. **Match (grátis)** — busca por nome + coordenada pedindo só os campos
 *     básicos (`fsq_place_id`, nome, lat/lng, distância) e grava o
 *     `fsq_place_id` em `Place.foursquareId`. Não consome créditos.
 *  2. **Fotos (Premium, pago)** — `/places/{id}/photos`. Exige créditos na conta
 *     (Foursquare > Developers > Organization > Billing). Sem crédito a API
 *     responde 429 com "no API credits remaining".
 *
 * Rodar a fase 1 hoje deixa tudo preparado: quando houver crédito, uma nova
 * execução pula a busca (já tem o id) e vai direto nas fotos.
 *
 * A API usada é a nova (`places-api.foursquare.com`); os endpoints V3 foram
 * descontinuados em 15/05/2026.
 *
 * Uso:
 *   npm run db:enrich:fsq -- --match-only        # só a fase grátis
 *   npm run db:enrich:fsq -- --dry-run --limit 20
 *   npm run db:enrich:fsq -- --limit 200         # match + fotos
 *   npm run db:enrich:fsq -- --radius 250        # afrouxa o match (padrão 150m)
 *   npm run db:enrich:fsq -- --force             # refaz quem já tem foto
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const FSQ_BASE = 'https://places-api.foursquare.com';
const FSQ_API_VERSION = '2025-06-17';
/** Tamanho pedido ao CDN do Foursquare (prefix + WxH + suffix). */
const PHOTO_SIZE = '800x600';
const MAX_PHOTOS = 5;
/** Campos gratuitos da busca — pedir qualquer outro vira chamada Premium. */
const FREE_SEARCH_FIELDS = 'fsq_place_id,name,latitude,longitude,distance';

interface FsqPhoto {
  id: string;
  prefix: string;
  suffix: string;
  width?: number;
  height?: number;
}

interface FsqPlace {
  fsq_place_id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  distance?: number;
}

/** 429 por falta de crédito — não adianta repetir, é preciso comprar. */
class NoCreditsError extends Error {}

function serviceKey(): string {
  const key = process.env.FOURSQUARE_SERVICE_KEY;
  if (!key) {
    throw new Error(
      'Falta FOURSQUARE_SERVICE_KEY no backend/.env.\n' +
        'Gere em https://foursquare.com/developers → seu projeto → Settings → ' +
        'Service API Keys → Generate Service API Key.',
    );
  }
  return key;
}

async function fsqGet<T>(path: string, query: Record<string, string | number>): Promise<T> {
  const url = new URL(`${FSQ_BASE}${path}`);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${serviceKey()}`,
      accept: 'application/json',
      'X-Places-Api-Version': FSQ_API_VERSION,
    },
  });

  if (response.ok) return (await response.json()) as T;

  // O corpo traz a explicação real — é o que diferencia "sem crédito" de
  // "excesso de requisições".
  const body = await response.text();
  const apiMessage = (() => {
    try {
      return (JSON.parse(body) as { message?: string }).message ?? body;
    } catch {
      return body;
    }
  })();

  if (response.status === 401 || response.status === 403) {
    throw new Error(`Foursquare recusou a chave (${response.status}): ${apiMessage}`);
  }
  if (response.status === 429) {
    if (/credit/i.test(apiMessage)) throw new NoCreditsError(apiMessage);
    throw new Error(`Foursquare limitou a taxa (429): ${apiMessage}`);
  }
  throw new Error(`Foursquare respondeu ${response.status} em ${path}: ${apiMessage}`);
}

/** Monta a URL final da foto: prefix + tamanho + suffix. */
function photoUrl(photo: FsqPhoto, size = PHOTO_SIZE): string {
  return `${photo.prefix}${size}${photo.suffix}`;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(restaurante|bar|cafe|caf|pizzaria|padaria|lanchonete|e)\b/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Semelhança entre dois nomes: proporção de palavras em comum. Suficiente para
 * distinguir "Coffee Lab" de "Padaria Santa Marta" sem trazer dependência nova.
 */
export function nameSimilarity(a: string, b: string): number {
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return 0;
  if (left === right) return 1;
  if (left.includes(right) || right.includes(left)) return 0.9;

  const leftWords = new Set(left.split(' '));
  const rightWords = right.split(' ');
  const shared = rightWords.filter((w) => leftWords.has(w)).length;
  return shared / Math.max(leftWords.size, rightWords.length);
}

/** Escolhe o melhor candidato do Foursquare para um lugar nosso. */
export function pickMatch(
  place: { name: string },
  candidates: FsqPlace[],
  maxDistance: number,
): { match: FsqPlace; score: number } | null {
  let best: { match: FsqPlace; score: number } | null = null;

  for (const candidate of candidates) {
    const distance = candidate.distance ?? maxDistance;
    if (distance > maxDistance) continue;

    const similarity = nameSimilarity(place.name, candidate.name);
    if (similarity < 0.5) continue;

    // Nome pesa mais que distância, mas perto desempata.
    const score = similarity - (distance / maxDistance) * 0.2;
    if (!best || score > best.score) best = { match: candidate, score };
  }

  return best;
}

/** Fase 1 (grátis): acha o lugar no Foursquare. */
async function searchPlace(
  name: string,
  latitude: number,
  longitude: number,
  radius: number,
): Promise<FsqPlace[]> {
  const data = await fsqGet<{ results: FsqPlace[] }>('/places/search', {
    query: name,
    ll: `${latitude},${longitude}`,
    radius,
    limit: 5,
    fields: FREE_SEARCH_FIELDS,
  });
  return data.results ?? [];
}

/** Fase 2 (Premium): as fotos do lugar. */
async function fetchPhotos(fsqPlaceId: string): Promise<FsqPhoto[]> {
  const data = await fsqGet<FsqPhoto[]>(`/places/${fsqPlaceId}/photos`, {
    limit: MAX_PHOTOS,
    sort: 'POPULAR',
  });
  return Array.isArray(data) ? data : [];
}

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  return {
    limit: Number(value('--limit') ?? 100),
    radius: Number(value('--radius') ?? 150),
    dryRun: args.includes('--dry-run'),
    force: args.includes('--force'),
    matchOnly: args.includes('--match-only'),
  };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Traduz erros comuns do Prisma em instruções acionáveis. */
function explain(err: unknown): string {
  const message = (err as Error)?.message ?? String(err);
  const code = (err as { code?: string })?.code;
  if (code === 'P2022' || /does not exist in the current database/.test(message)) {
    return 'O banco está desatualizado em relação ao schema.\n   Rode: npm run prisma:migrate:deploy';
  }
  if (code === 'P1001' || /Can't reach database server/.test(message)) {
    return 'Não consegui conectar no banco — confira a DATABASE_URL no backend/.env.';
  }
  return message;
}

async function main() {
  const { limit, radius, dryRun, force, matchOnly } = parseArgs();
  serviceKey(); // falha cedo e com mensagem clara se não tiver chave

  const places = await prisma.place.findMany({
    where: force ? {} : { photos: { isEmpty: true } },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  console.log(`🔎 ${places.length} lugares (raio de ${radius}m)`);
  if (matchOnly) console.log('   modo --match-only: só a fase gratuita, sem buscar fotos');

  let matched = 0;
  let withPhotos = 0;
  let skipped = 0;
  /** Vira true no primeiro 429 de crédito: segue só com a fase gratuita. */
  let photosBlocked = matchOnly;

  for (const place of places) {
    try {
      let fsqId = place.foursquareId;

      // --- Fase 1: match (grátis) ---
      if (!fsqId) {
        const candidates = await searchPlace(place.name, place.latitude, place.longitude, radius);
        const best = pickMatch(place, candidates, radius);
        if (!best) {
          skipped += 1;
          console.log(`   ✗ ${place.name} — sem correspondência no Foursquare`);
          await sleep(200);
          continue;
        }
        fsqId = best.match.fsq_place_id;
        matched += 1;
        console.log(
          `   ✓ ${place.name} → ${best.match.name} (${Math.round(best.score * 100)}% de certeza)`,
        );
        if (!dryRun) {
          await prisma.place.update({
            where: { id: place.id },
            data: { foursquareId: fsqId },
          });
        }
      } else {
        matched += 1;
      }

      // --- Fase 2: fotos (Premium) ---
      if (photosBlocked) {
        await sleep(200);
        continue;
      }
      try {
        const photos = await fetchPhotos(fsqId);
        const urls = photos.slice(0, MAX_PHOTOS).map((p) => photoUrl(p));
        console.log(`     ${urls.length} foto(s)`);
        if (urls.length > 0) {
          withPhotos += 1;
          if (!dryRun) {
            await prisma.place.update({
              where: { id: place.id },
              data: { coverImageUrl: urls[0], photos: urls },
            });
          }
        }
      } catch (err) {
        if (!(err instanceof NoCreditsError)) throw err;
        photosBlocked = true;
        console.log(
          '\n⚠️  Sem créditos no Foursquare para as chamadas Premium (fotos).\n' +
            `   "${err.message}"\n` +
            '   Sigo só com a fase gratuita: cada lugar fica com o foursquareId salvo,\n' +
            '   e quando você habilitar créditos basta rodar de novo para buscar as fotos.\n',
        );
      }

      await sleep(200);
    } catch (err) {
      console.error(`   ! ${place.name}: ${(err as Error).message}`);
      if (/recusou a chave|limitou a taxa/i.test((err as Error).message)) break;
    }
  }

  console.log(
    `\n${dryRun ? '🧪 dry-run — nada gravado.' : '✅ Concluído.'} ` +
      `${matched} correspondências, ${withPhotos} com foto, ${skipped} sem match.`,
  );
  if (photosBlocked && !matchOnly) {
    console.log(
      '   Para liberar as fotos: https://foursquare.com/developers/orgs → Billing → adicionar créditos.',
    );
  }
  if (!dryRun && withPhotos > 0) {
    console.log('   Fotos servidas pelo CDN do Foursquare — credite "Powered by Foursquare".');
  }
}

// Permite importar as funções puras em testes sem disparar a importação.
if (require.main === module) {
  main()
    .catch((err) => {
      console.error(`❌ ${explain(err)}`);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
