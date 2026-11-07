/**
 * Importa bares e restaurantes de São Paulo do OpenStreetMap (Overpass API).
 *
 * Por que OSM: é gratuito, não exige chave e a licença (ODbL) permite guardar
 * os dados no seu banco — diferente da Google Places API, cujos termos proíbem
 * armazenar os resultados. Em troca você precisa creditar
 * "© colaboradores do OpenStreetMap" onde os dados aparecem.
 *
 * Uso:
 *   npm run db:import:osm -- --limit 500              # importa até 500 lugares
 *   npm run db:import:osm -- --dry-run                # só mostra o que viria
 *   npm run db:import:osm -- --city "Campinas"        # outra cidade
 *   npm run db:import:osm -- --bairro "Pinheiros"     # filtra por bairro
 */
import { CuisineType, PlaceCategory, PrismaClient } from '@prisma/client';
import { coverFor } from './lib/covers';
import { buildAliases, normalizeName } from '../src/places/normalize';

const prisma = new PrismaClient();

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/** amenity do OSM -> categoria do noma. */
function resolveCategory(tags: Record<string, string>): PlaceCategory | null {
  const amenity = tags.amenity;
  const cuisine = (tags.cuisine ?? '').toLowerCase();

  if (amenity === 'bar' || amenity === 'pub') {
    if (tags['drink:wine'] === 'yes' || cuisine.includes('wine')) return PlaceCategory.wine_bar;
    return PlaceCategory.bar;
  }
  if (amenity === 'cafe') return PlaceCategory.cafe;
  if (tags.shop === 'bakery' || cuisine.includes('bakery')) return PlaceCategory.bakery;
  if (amenity === 'restaurant' || amenity === 'fast_food') {
    if (tags.rooftop === 'yes') return PlaceCategory.rooftop;
    return PlaceCategory.restaurant;
  }
  return null;
}

/** cuisine do OSM (lista separada por ;) -> enum do noma. */
const CUISINE_MAP: Record<string, CuisineType> = {
  italian: CuisineType.italiana,
  pizza: CuisineType.italiana,
  pasta: CuisineType.italiana,
  japanese: CuisineType.japonesa,
  sushi: CuisineType.japonesa,
  ramen: CuisineType.japonesa,
  brazilian: CuisineType.brasileira,
  regional: CuisineType.brasileira,
  bbq: CuisineType.brasileira,
  barbecue: CuisineType.brasileira,
  french: CuisineType.francesa,
  mexican: CuisineType.mexicana,
  peruvian: CuisineType.peruana,
  mediterranean: CuisineType.mediterranea,
  greek: CuisineType.mediterranea,
  lebanese: CuisineType.mediterranea,
  arab: CuisineType.mediterranea,
  fusion: CuisineType.contemporanea,
  international: CuisineType.contemporanea,
  modern: CuisineType.contemporanea,
  chinese: CuisineType.asiatica,
  thai: CuisineType.asiatica,
  asian: CuisineType.asiatica,
  korean: CuisineType.asiatica,
  vegetarian: CuisineType.vegetariana,
  vegan: CuisineType.vegetariana,
  beer: CuisineType.cervejaria,
  brewery: CuisineType.cervejaria,
  cocktails: CuisineType.coqueteis,
  wine: CuisineType.vinhos,
};

function resolveCuisines(tags: Record<string, string>, category: PlaceCategory): CuisineType[] {
  const raw = (tags.cuisine ?? '').toLowerCase().split(';').map((c) => c.trim());
  const mapped = raw.map((c) => CUISINE_MAP[c]).filter((c): c is CuisineType => !!c);
  const unique = [...new Set(mapped)];
  if (unique.length > 0) return unique;

  // Sem tag de cozinha: usa um padrão coerente com a categoria.
  if (category === PlaceCategory.bar) return [CuisineType.coqueteis];
  if (category === PlaceCategory.wine_bar) return [CuisineType.vinhos];
  return [CuisineType.contemporanea];
}

/** Faixa de preço aproximada — OSM raramente traz isso. */
function resolvePriceLevel(tags: Record<string, string>): number {
  const stars = Number(tags.stars ?? 0);
  if (stars >= 4) return 4;
  if (tags.amenity === 'fast_food') return 1;
  if (tags['payment:credit_cards'] === 'yes' && tags.reservation === 'required') return 4;
  return 2;
}

/** Converte opening_hours do OSM para o formato "Seg-Sex 12:00-15:00". */
function resolveHours(tags: Record<string, string>): string | undefined {
  const hours = tags.opening_hours;
  if (!hours || hours.length > 120) return undefined;
  return hours
    .replace(/Mo/g, 'Seg')
    .replace(/Tu/g, 'Ter')
    .replace(/We/g, 'Qua')
    .replace(/Th/g, 'Qui')
    .replace(/Fr/g, 'Sex')
    .replace(/Sa/g, 'Sáb')
    .replace(/Su/g, 'Dom');
}

function buildQuery(city: string, neighbourhood?: string): string {
  const areaFilter = neighbourhood
    ? `area["name"="${neighbourhood}"]["place"~"suburb|neighbourhood|quarter"]->.a;`
    : `area["name"="${city}"]["admin_level"="8"]->.a;`;

  return `
    [out:json][timeout:180];
    ${areaFilter}
    (
      node["amenity"~"^(restaurant|bar|pub|cafe|fast_food)$"]["name"](area.a);
      way["amenity"~"^(restaurant|bar|pub|cafe|fast_food)$"]["name"](area.a);
    );
    out center tags;
  `;
}

/** Normaliza para comparar bairros sem depender de acento/caixa. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca por área do bairro e, se o OSM não tiver essa área mapeada (acontece
 * bastante), cai para a cidade inteira filtrando pelo tag de bairro.
 */
async function fetchElements(city: string, neighbourhood?: string): Promise<OverpassElement[]> {
  if (neighbourhood) {
    const byArea = await runQuery(buildQuery(city, neighbourhood));
    if (byArea.length > 0) return byArea;
    console.log(`   bairro "${neighbourhood}" não existe como área no OSM — filtrando pela cidade`);
    const cityWide = await runQuery(buildQuery(city));
    const target = normalize(neighbourhood);
    return cityWide.filter((el) => {
      const suburb = el.tags?.['addr:suburb'] ?? el.tags?.['addr:neighbourhood'] ?? '';
      return normalize(suburb) === target;
    });
  }
  return runQuery(buildQuery(city));
}

async function runQuery(query: string): Promise<OverpassElement[]> {
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      // A Overpass recusa (406) requisições sem User-Agent identificável.
      'User-Agent': 'noma-app/0.1 (importador de lugares; contato: noma)',
    },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!response.ok) {
    throw new Error(`Overpass respondeu ${response.status} — tente de novo em alguns minutos.`);
  }
  const json = (await response.json()) as { elements: OverpassElement[] };
  return json.elements ?? [];
}

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  return {
    city: value('--city') ?? 'São Paulo',
    neighbourhood: value('--bairro'),
    limit: Number(value('--limit') ?? 400),
    dryRun: args.includes('--dry-run'),
  };
}

/** Traduz erros comuns do Prisma em instruções acionáveis. */
function explain(err: unknown): string {
  const message = (err as Error)?.message ?? String(err);
  const code = (err as { code?: string })?.code;
  if (code === 'P2022' || /does not exist in the current database/.test(message)) {
    return (
      'O banco está desatualizado em relação ao schema.\n' +
      '   Rode: npm run prisma:migrate:deploy'
    );
  }
  if (code === 'P1001' || /Can't reach database server/.test(message)) {
    return 'Não consegui conectar no banco — confira a DATABASE_URL no backend/.env.';
  }
  return message;
}

async function main() {
  const { city, neighbourhood, limit, dryRun } = parseArgs();

  console.log(`🔎 Buscando no OpenStreetMap: ${neighbourhood ?? city}...`);
  const elements = await fetchElements(city, neighbourhood);
  console.log(`   ${elements.length} resultados brutos`);

  const seen = new Set<string>();
  const places = elements
    .map((el) => {
      const tags = el.tags ?? {};
      const latitude = el.lat ?? el.center?.lat;
      const longitude = el.lon ?? el.center?.lon;
      const name = tags.name?.trim();
      if (!name || latitude === undefined || longitude === undefined) return null;

      const category = resolveCategory(tags);
      if (!category) return null;

      // Evita duplicados (o mesmo lugar mapeado como node e como way).
      const key = `${name.toLowerCase()}|${latitude.toFixed(3)}|${longitude.toFixed(3)}`;
      if (seen.has(key)) return null;
      seen.add(key);

      const street = tags['addr:street'];
      const number = tags['addr:housenumber'];
      const address = street ? [street, number].filter(Boolean).join(', ') : 'Endereço não informado';

      return {
        id: `osm_${el.type}_${el.id}`,
        name,
        category,
        cuisine: resolveCuisines(tags, category),
        priceLevel: resolvePriceLevel(tags),
        address,
        neighborhood:
          tags['addr:suburb'] ?? tags['addr:neighbourhood'] ?? neighbourhood ?? 'São Paulo',
        city: tags['addr:city'] ?? city,
        latitude,
        longitude,
        coverImageUrl: coverFor(category, el.id),
        photos: [],
        description: `${name} — importado do OpenStreetMap.`,
        hours: resolveHours(tags),
        phone: tags.phone ?? tags['contact:phone'] ?? null,
        website: tags.website ?? tags['contact:website'] ?? null,
      };
    })
    .filter((p): p is NonNullable<typeof p> => !!p)
    .slice(0, limit);

  console.log(`   ${places.length} lugares válidos após limpeza e deduplicação`);

  const byCategory = places.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  }, {});
  console.log('   por categoria:', byCategory);

  if (dryRun) {
    console.log('\n🧪 dry-run — nada foi gravado. Amostra:');
    console.table(
      places.slice(0, 10).map((p) => ({
        nome: p.name,
        categoria: p.category,
        cozinha: p.cuisine.join(', '),
        bairro: p.neighborhood,
      })),
    );
    return;
  }

  console.log('💾 Gravando no banco...');
  let created = 0;
  let updated = 0;
  for (const place of places) {
    const existing = await prisma.place.findUnique({ where: { id: place.id } });
    // Não sobrescreve os agregados de reviews já calculados.
    await prisma.place.upsert({
      where: { id: place.id },
      // O nome normalizado e os aliases alimentam a busca local (pg_trgm) —
      // sem eles o lugar importado não aparece em "mani" nem em "tantan".
      create: {
        ...place,
        normalizedName: normalizeName(place.name),
        aliases: buildAliases(place.name),
      },
      update: {
        name: place.name,
        normalizedName: normalizeName(place.name),
        aliases: buildAliases(place.name),
        category: place.category,
        cuisine: place.cuisine,
        address: place.address,
        neighborhood: place.neighborhood,
        city: place.city,
        latitude: place.latitude,
        longitude: place.longitude,
        hours: place.hours,
        phone: place.phone,
        website: place.website,
      },
    });
    if (existing) updated += 1;
    else created += 1;
  }

  console.log(`✅ ${created} novos, ${updated} atualizados.`);
  console.log('   Lembre de creditar "© colaboradores do OpenStreetMap" no app.');
}

main()
  .catch((err) => {
    console.error(`❌ Falha na importação: ${explain(err)}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
