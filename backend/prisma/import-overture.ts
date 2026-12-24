/**
 * Importa bares, restaurantes, cafés e padarias da cidade de São Paulo a partir
 * do Overture Maps (tema places).
 *
 * Por que Overture: é público (sem chave), sai uma versão por mês e todas as
 * fontes da base permitem guardar e usar comercialmente — CDLA-Permissive-2.0
 * (Overture, Meta, Microsoft), Apache-2.0 (Foursquare) e CC0 (AllThePlaces).
 * Credite "© Overture Maps Foundation" onde os dados aparecem.
 *
 * A consulta roda no DuckDB direto sobre o GeoParquet no S3 e usa a coluna
 * `bbox` para ler só a região de São Paulo (segundos, não a base inteira).
 *
 * Distrito e bairro vêm das coordenadas (distritos do GeoSampa + bairros do
 * OSM), já que o Overture não traz bairro.
 *
 * Lugares que já existem no banco não são duplicados: casam pelo id do
 * Foursquare ou por nome parecido a menos de 80 m, e só recebem o `overtureId`
 * e os contatos que faltavam — ids e reviews continuam os mesmos.
 *
 * Uso:
 *   npm run db:import:overture -- --dry-run               # só mostra o que viria
 *   npm run db:import:overture -- --limit 2000            # no máximo 2000 novos
 *   npm run db:import:overture -- --min-confidence 0.8    # padrão 0.6
 *   npm run db:import:overture -- --release 2026-08-19.0  # padrão: a mais recente
 *   npm run db:import:overture -- --region zona-oeste --dry-run  # só os 15 distritos da Zona Oeste
 */
import { CuisineType, PlaceCategory, Prisma, PrismaClient } from '@prisma/client';
import { DuckDBInstance } from '@duckdb/node-api';
import { NeighborhoodResolver } from './lib/neighborhoods';
import { cuisinesFromName } from './lib/name-cuisine';
// `normalizeName` já existe neste arquivo com outro propósito (casamento de
// nomes do Overture), então o da busca entra com nome próprio.
import { buildAliases, normalizeName as normalizeTrgmName } from '../src/places/normalize';
import { FieldSources, readFieldSources } from '../src/places/provenance';
import { GOOGLE_PHOTO_DISTRICTS } from '../src/places/google/photo-policy';

const prisma = new PrismaClient();

const BUCKET_URL = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com';
/** Caixa que contém o município; o filtro fino é pela cidade do endereço. */
const SP_BBOX = { xmin: -46.83, xmax: -46.36, ymin: -24.01, ymax: -23.35 };
/** Até esta distância, nome parecido = mesmo lugar já cadastrado. */
const MATCH_METERS = 80;

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------

/** Dentro de food_and_drink, mas fora do escopo do app. */
/**
 * Nomes que são serviço de evento ou distribuidora, não lugar de sentar e
 * comer. "Buffet" sozinho é buffet de festa; "Restaurante e Buffet" é self-service
 * e fica. Só vale para lugares NOVOS — o que já está no banco não é tocado aqui.
 */
const EVENT_NAME = /\b(buffet|buffets|sal[aã]o de festas|espa[cç]o (de )?(eventos|festas)|cerimonial|eventos)\b/i;
const KEEP_NAME = /\b(restaurante|pizzaria|churrascaria|rod[ií]zio|lanchonete|bar)\b/i;
const DISTRIBUTOR_NAME = /\b(distribuidora|atacadista|atacado|congelados|revenda|f[aá]brica de|ind[uú]stria)\b/i;

const EXCLUDED = new Set([
  'winery',
  'beer_wine_and_spirits',
  'airport_lounge',
  'internet_cafe',
  'food_court',
  'pizza_delivery_service',
  'food_delivery_service',
  'coffee_and_tea_supplies',
]);
const BARS = new Set([
  'bar', 'pub', 'irish_pub', 'sports_bar', 'dive_bar', 'gay_bar', 'hotel_bar', 'lounge',
  'cocktail_bar', 'beer_bar', 'beer_garden', 'brewery', 'hookah_bar', 'whiskey_bar',
  'sake_bar', 'tapas_bar', 'gastropub',
]);
const CAFES = new Set(['cafe', 'coffee_shop', 'tea_room', 'coffee_roastery', 'hong_kong_style_cafe']);
const BAKERIES = new Set(['bakery', 'patisserie_cake_shop']);
/** De "casual_eatery" (doces, sorvete, food truck...), só o que é refeição. */
const CASUAL_MEALS = new Set(['diner', 'sandwich_shop', 'eat_and_drink']);

function resolveCategory(primary: string, hierarchy: string[]): PlaceCategory | null {
  if (EXCLUDED.has(primary)) return null;
  if (primary === 'wine_bar') return PlaceCategory.wine_bar;
  if (primary === 'speakeasy') return PlaceCategory.speakeasy;
  if (BARS.has(primary)) return PlaceCategory.bar;
  if (CAFES.has(primary)) return PlaceCategory.cafe;
  if (BAKERIES.has(primary)) return PlaceCategory.bakery;
  if (hierarchy.includes('restaurant') || CASUAL_MEALS.has(primary)) return PlaceCategory.restaurant;
  if (hierarchy.includes('alcoholic_beverage_venue')) return PlaceCategory.bar;
  return null;
}

const CUISINE_RULES: [RegExp, CuisineType][] = [
  [/italian|pizza/, CuisineType.italiana],
  [/japanese|sushi|ramen|izakaya|sake/, CuisineType.japonesa],
  [/brazilian|barbecue|steakhouse|bar_and_grill|buffet/, CuisineType.brasileira],
  [/french|bistro|creperie/, CuisineType.francesa],
  [/mexican|taco|texmex/, CuisineType.mexicana],
  [/peruvian/, CuisineType.peruana],
  [
    /mediterranean|greek|lebanese|arab|middle_eastern|syrian|turkish|israeli|falafel|moroccan|armenian|persian|egyptian|spanish|tapas|portuguese|basque|iberian/,
    CuisineType.mediterranea,
  ],
  [
    /chinese|thai|asian|korean|vietnamese|poke|noodle|dumpling|dim_sum|taiwanese|indonesian|filipino|mongolian|indian/,
    CuisineType.asiatica,
  ],
  [/vegetarian|vegan|salad|health_food|raw_food/, CuisineType.vegetariana],
  [/beer|brew|pub/, CuisineType.cervejaria],
  [/cocktail|speakeasy|lounge|hookah|whiskey/, CuisineType.coqueteis],
  [/wine/, CuisineType.vinhos],
];

/**
 * A cozinha é lida da hierarquia inteira, não só da folha: um
 * "food_and_drink,restaurant,italian_restaurant,pizza_restaurant" tem o sinal
 * de italiana em dois níveis, e às vezes só num deles.
 */
function resolveCuisines(
  primary: string,
  category: PlaceCategory,
  hierarchy: string[] = [],
  name = '',
): CuisineType[] {
  const haystack = [primary, ...hierarchy].join(' ');
  const found = [...new Set(CUISINE_RULES.filter(([re]) => re.test(haystack)).map(([, c]) => c))];
  if (found.length > 0) return found;
  /*
   * Sem pista na categoria do Overture, o nome decide. Antes todo bar sem pista
   * virava `cervejaria` — 7.878 lugares, de "Hyugo Sushi Bar" a "Bar Brahma" —
   * o que fazia do rótulo um valor padrão e não um sinal. Agora `cervejaria`
   * só aparece quando algo (tipo ou nome) fala de cerveja.
   */
  const fromName = cuisinesFromName(name);
  if (fromName.length > 0) return fromName;
  if (category === PlaceCategory.wine_bar) return [CuisineType.vinhos];
  if (category === PlaceCategory.speakeasy) return [CuisineType.coqueteis];
  if (category === PlaceCategory.bakery) return [CuisineType.brasileira];
  return [CuisineType.contemporanea];
}

function resolvePriceLevel(primary: string): number {
  if (/fast_food|burger|hot_dog|sandwich|diner/.test(primary)) return 1;
  if (/steakhouse|wine_bar|speakeasy|molecular/.test(primary)) return 3;
  return 2;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** A API do DuckDB pode devolver listas como array ou como { items }. */
function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  const items = (value as { items?: unknown[] } | null)?.items;
  return Array.isArray(items) ? items.filter((v): v is string => typeof v === 'string') : [];
}

const STOP_WORDS = /\b(bar|restaurante|restaurant|lanchonete|padaria|cafe|cafeteria|pizzaria|the|o|a|os|as|do|da|dos|das|de|e)\b/g;

function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(STOP_WORDS, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function sameName(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x));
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

/** Grade simples para buscar vizinhos sem comparar com todos os lugares. */
class Grid<T extends { latitude: number; longitude: number }> {
  private cells = new Map<string, T[]>();
  constructor(private readonly size: number) {}
  private key(i: number, j: number) {
    return `${i}:${j}`;
  }
  add(item: T) {
    const k = this.key(Math.floor(item.latitude / this.size), Math.floor(item.longitude / this.size));
    const cell = this.cells.get(k);
    if (cell) cell.push(item);
    else this.cells.set(k, [item]);
  }
  /** Mais próximo dentro do raio que satisfaz o filtro. */
  nearest(lat: number, lng: number, radius: number, accept: (item: T) => boolean): T | null {
    const i0 = Math.floor(lat / this.size);
    const j0 = Math.floor(lng / this.size);
    let best: T | null = null;
    let bestDistance = radius;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (const item of this.cells.get(this.key(i0 + di, j0 + dj)) ?? []) {
          const d = meters(lat, lng, item.latitude, item.longitude);
          if (d <= bestDistance && accept(item)) {
            best = item;
            bestDistance = d;
          }
        }
      }
    }
    return best;
  }
}

function pickInstagram(urls: string[]): string | null {
  for (const url of urls) {
    const match = url.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
    if (match && !['p', 'reel', 'explore', 'stories'].includes(match[1].toLowerCase())) return match[1];
  }
  return null;
}

function pickWebsite(urls: string[]): string | null {
  return urls.find((u) => !/instagram\.com|facebook\.com|wa\.me|whatsapp/i.test(u)) ?? null;
}

// ---------------------------------------------------------------------------
// Overture
// ---------------------------------------------------------------------------

interface OvertureRow {
  id: string;
  name: string;
  primary_category: string | null;
  hierarchy: unknown;
  confidence: number;
  address: string | null;
  latitude: number;
  longitude: number;
  websites: unknown;
  socials: unknown;
  phone: string | null;
  fsq_id: string | null;
}

async function latestRelease(): Promise<string> {
  const response = await fetch(`${BUCKET_URL}/?list-type=2&prefix=release/&delimiter=/`);
  if (!response.ok) throw new Error(`S3 do Overture respondeu ${response.status}`);
  const xml = await response.text();
  const releases = [...xml.matchAll(/<Prefix>release\/([^<]+)\/<\/Prefix>/g)].map((m) => m[1]).sort();
  if (releases.length === 0) throw new Error('Nenhuma release do Overture encontrada no S3.');
  return releases[releases.length - 1];
}

/**
 * Lugares de comida e bebida dentro da caixa de São Paulo.
 *
 * Não filtramos por `addresses[1].locality` aqui de propósito. Esse campo vem
 * vazio em centenas de registros e grafado de formas diferentes em outros, e
 * cada um desses é um lugar real que ficava de fora. Quem decide se o ponto é
 * São Paulo é o `NeighborhoodResolver`, por polígono oficial de distrito —
 * mais preciso que comparação de string, e já roda logo abaixo. A caixa acima
 * só evita ler o planeta inteiro do parquet.
 */
async function fetchOverture(release: string, _city: string, minConfidence: number): Promise<OvertureRow[]> {
  const db = await DuckDBInstance.create(':memory:');
  const con = await db.connect();
  await con.run("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';");
  const reader = await con.runAndReadAll(`
    SELECT id,
           names.primary AS name,
           -- A release 2026-09-23 removeu a coluna categories. O equivalente
           -- mais específico virou o último nível de taxonomy.hierarchy
           -- ("...,casual_eatery,dessert_shop,ice_cream_shop"), mais granular
           -- que basic_category — e é dessa granularidade que o mapeamento de
           -- categoria e cozinha depende.
           coalesce(
             list_extract(taxonomy.hierarchy, len(taxonomy.hierarchy)),
             basic_category
           ) AS primary_category,
           taxonomy.hierarchy AS hierarchy,
           confidence,
           addresses[1].freeform AS address,
           (bbox.ymin + bbox.ymax) / 2 AS latitude,
           (bbox.xmin + bbox.xmax) / 2 AS longitude,
           websites,
           socials,
           phones[1] AS phone,
           list_filter(sources, s -> s.dataset = 'Foursquare')[1].record_id AS fsq_id
    FROM read_parquet('s3://overturemaps-us-west-2/release/${release}/theme=places/type=place/*', hive_partitioning = 1)
    WHERE bbox.xmin > ${SP_BBOX.xmin} AND bbox.xmax < ${SP_BBOX.xmax}
      AND bbox.ymin > ${SP_BBOX.ymin} AND bbox.ymax < ${SP_BBOX.ymax}
      AND list_contains(taxonomy.hierarchy, 'food_and_drink')
      AND confidence >= ${minConfidence}
      AND names.primary IS NOT NULL
    ORDER BY confidence DESC
  `);
  return reader.getRowObjectsJS() as unknown as OvertureRow[];
}

// ---------------------------------------------------------------------------
// Banco
// ---------------------------------------------------------------------------

interface ExistingPlace {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  neighborhood: string;
  foursquareId: string | null;
  phone: string | null;
  website: string | null;
  category: PlaceCategory;
  cuisine: CuisineType[];
  overtureId?: string | null;
  sourceConfidence?: number | null;
  instagram?: string | null;
  /** Procedência por campo — decide o que o import pode atualizar. */
  fieldSources?: unknown;
}

/** Antes da migration as colunas novas não existem — o dry-run ainda funciona. */
async function loadExisting(): Promise<ExistingPlace[]> {
  const base = {
    id: true,
    name: true,
    address: true,
    latitude: true,
    longitude: true,
    neighborhood: true,
    foursquareId: true,
    phone: true,
    website: true,
    category: true,
    cuisine: true,
  } as const;
  try {
    return await prisma.place.findMany({
      select: { ...base, overtureId: true, fieldSources: true, sourceConfidence: true, instagram: true },
    });
  } catch {
    return prisma.place.findMany({ select: base });
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  return {
    release: value('--release'),
    city: value('--city') ?? 'São Paulo',
    /*
     * 0.4, e não 0.6: o corte alto existia porque não havia como conferir se o
     * lugar existe. Hoje há, e de graça — `npm run db:google -- link` casa o
     * `place_id` sem custo, e quem não casa fica fora das vitrines (veja
     * `showcaseWhere`). Confiança baixa agora significa "entra na busca, sobe
     * para o mapa quando se provar", não "entra sujando tudo".
     */
    minConfidence: Number(value('--min-confidence') ?? 0.4),
    limit: value('--limit') ? Number(value('--limit')) : Infinity,
    dryRun: args.includes('--dry-run'),
    reclassify: args.includes('--reclassify'),
    region: value('--region'),
  };
}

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

const seconds = (since: number) => ((Date.now() - since) / 1000).toFixed(1);

/**
 * Pode o import sobrescrever este campo?
 *
 * Sim para o que veio de fonte aberta (é o mesmo tipo de dado, só mais novo) e
 * para o que nunca teve procedência registrada — o catálogo antigo, que é
 * justamente o que queremos atualizar. Não para correção de usuário nem para
 * cache do Google, que tem seu próprio ciclo.
 */
function canOverwrite(sources: FieldSources, field: string): boolean {
  const source = sources[field];
  return source === undefined || source === 'open_data';
}


/**
 * Refaz a cozinha dos lugares que ficaram com o padrão antigo (`{cervejaria}`),
 * agora com a categoria original do Overture e o nome.
 *
 * Só toca em quem tem exatamente `{cervejaria}` — a assinatura do padrão — e
 * só na `cuisine`: nem a categoria nem nenhum outro campo mudam, e o resto do
 * import (novos lugares, endereço, contatos) não roda neste modo.
 */
async function reclassify(
  updates: Map<string, { place: ExistingPlace; row: OvertureRow }>,
  dryRun: boolean,
) {
  const changes: { id: string; name: string; primary: string; to: CuisineType[] }[] = [];
  let intactos = 0;
  for (const { place, row } of updates.values()) {
    const only = place.cuisine.length === 1 && place.cuisine[0] === CuisineType.cervejaria;
    if (!only) continue;
    // "Bar e Restaurante" ficam como estão: decisão pendente do produto.
    if (/restaurante/i.test(place.name)) continue;
    const primary = row.primary_category ?? '';
    const to = resolveCuisines(primary, place.category, list(row.hierarchy), place.name);
    if (to.length === 1 && to[0] === CuisineType.cervejaria) {
      intactos += 1; // cervejaria de verdade: a categoria do Overture confirma
      continue;
    }
    changes.push({ id: place.id, name: place.name, primary, to });
  }
  const byCuisine: Record<string, number> = {};
  for (const c of changes) byCuisine[c.to.join('+')] = (byCuisine[c.to.join('+')] ?? 0) + 1;
  console.log(`   reclassificar: ${changes.length} | cervejaria confirmada: ${intactos}`);
  console.log('   por nova cozinha:', byCuisine);
  const out = process.env.RECLASSIFY_CSV;
  if (out) {
    const { writeFileSync } = await import('fs');
    writeFileSync(out, 'id;nome;categoria_overture;nova_cozinha\n' + changes.map((c) => `${c.id};${c.name};${c.primary};${c.to.join('+')}`).join('\n'));
    console.log('   lista completa em', out);
  }
  if (dryRun) return console.log('\n🧪 dry-run — nada foi gravado.');
  for (const c of changes) await prisma.place.update({ where: { id: c.id }, data: { cuisine: c.to } });
  console.log(`💾 ${changes.length} lugares atualizados`);
}

async function main() {
  const args = parseArgs();
  const release = args.release ?? (await latestRelease());

  console.log(`🔎 Overture ${release} — ${args.city}, confiança ≥ ${args.minConfidence}`);
  const started = Date.now();
  const rows = await fetchOverture(release, args.city, args.minConfidence);
  console.log(`   ${rows.length} lugares de comida e bebida (${seconds(started)}s)`);

  const existing = await loadExisting();
  const matchGrid = new Grid<ExistingPlace>(0.002); // ~220 m
  const byFsq = new Map<string, ExistingPlace>();
  const byOverture = new Map<string, ExistingPlace>();
  for (const place of existing) {
    matchGrid.add(place);
    if (place.foursquareId) byFsq.set(place.foursquareId, place);
    if (place.overtureId) byOverture.set(place.overtureId, place);
  }
  console.log(`   ${existing.length} lugares já no banco para cruzar`);
  const resolver = new NeighborhoodResolver();

  const seen = new Set<string>();
  const creates: Prisma.PlaceCreateManyInput[] = [];
  const updates = new Map<string, { place: ExistingPlace; row: OvertureRow }>();
  const skipped = { foraDoEscopo: 0, duplicado: 0, foraDoMunicipio: 0, foraDaRegiao: 0, buffetOuDistribuidora: 0 };
  if (args.region && args.region !== 'zona-oeste') throw new Error(`região desconhecida: ${args.region} (use zona-oeste)`);
  const regionSet = args.region === 'zona-oeste' ? new Set<string>(GOOGLE_PHOTO_DISTRICTS) : null;

  for (const row of rows) {
    const primary = row.primary_category ?? '';
    const hierarchy = list(row.hierarchy);
    const category = resolveCategory(primary, hierarchy);
    if (!category) {
      skipped.foraDoEscopo += 1;
      continue;
    }

    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    if (regionSet) {
      const d = resolver.district(latitude, longitude);
      if (!d || !regionSet.has(d)) {
        skipped.foraDaRegiao += 1;
        continue;
      }
    }
    const dedupeKey = `${normalizeName(row.name)}|${latitude.toFixed(3)}|${longitude.toFixed(3)}`;
    if (seen.has(dedupeKey)) {
      skipped.duplicado += 1;
      continue;
    }
    seen.add(dedupeKey);

    /*
     * O `overtureId` vem primeiro porque é a identidade estável entre releases.
     *
     * Sem ele a ordem era fsq → geometria, e um lugar cuja coordenada mudou de
     * uma release para outra casava com o VIZINHO em vez de consigo mesmo.
     * Tentávamos então gravar o mesmo `overtureId` em dois registros, e o
     * índice único derrubava a importação inteira no meio da gravação.
     */
    const match =
      byOverture.get(row.id) ??
      (row.fsq_id ? byFsq.get(row.fsq_id) : undefined) ??
      matchGrid.nearest(latitude, longitude, MATCH_METERS, (p) => sameName(p.name, row.name));

    if (match) {
      // Outro registro do Overture já ficou com esse lugar: é duplicado.
      // O terceiro teste é o par do primeiro: este `overtureId` já pertence a
      // outro lugar nosso, então não pode ser carimbado aqui.
      const ownedByAnother = byOverture.get(row.id);
      if (
        (match.overtureId && match.overtureId !== row.id) ||
        updates.has(match.id) ||
        (ownedByAnother && ownedByAnother.id !== match.id)
      ) {
        skipped.duplicado += 1;
      } else {
        updates.set(match.id, { place: match, row });
      }
      continue;
    }

    if (creates.length >= args.limit) continue;

    // Só lugares novos: buffet de evento e distribuidora não são lugar de comer.
    if ((EVENT_NAME.test(row.name) && !KEEP_NAME.test(row.name)) || DISTRIBUTOR_NAME.test(row.name)) {
      skipped.buffetOuDistribuidora += 1;
      continue;
    }

    const websites = list(row.websites);
    const { district, neighborhood } = resolver.resolve(latitude, longitude);
    // O Overture às vezes marca como "São Paulo" lugares da divisa com Osasco,
    // Guarulhos ou Diadema. Fora dos distritos oficiais, não entra.
    if (!district) {
      skipped.foraDoMunicipio += 1;
      continue;
    }
    creates.push({
      id: `ovt_${row.id}`,
      overtureId: row.id,
      name: row.name.trim(),
      normalizedName: normalizeTrgmName(row.name.trim()),
      aliases: buildAliases(row.name.trim()),
      category,
      cuisine: resolveCuisines(primary, category, hierarchy, row.name),
      priceLevel: resolvePriceLevel(primary),
      address: row.address?.trim() || 'Endereço não informado',
      neighborhood: neighborhood ?? district,
      district,
      city: args.city,
      latitude,
      longitude,
      // Sem capa: o Overture não traz foto, e capa genérica de banco de imagem
      // não é foto deste restaurante. Nasce em `fallback` e entra na fila de
      // enriquecimento (veja PlaceEnrichmentService).
      coverImageUrl: null,
      coverImageType: 'fallback' as const,
      photos: [],
      // Dado aberto: nosso para guardar sem prazo, e protegido de ser
      // sobrescrito por uma atualização do Google (veja places/provenance.ts).
      fieldSources: {
        name: 'open_data',
        address: 'open_data',
        neighborhood: 'open_data',
        city: 'open_data',
        latitude: 'open_data',
        longitude: 'open_data',
      },
      phone: row.phone ?? null,
      website: pickWebsite(websites),
      instagram: pickInstagram([...websites, ...list(row.socials)]),
      sourceConfidence: Number(row.confidence),
    });
  }

  const byCategory = creates.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`   novos: ${creates.length} | já existiam (vão receber o overtureId): ${updates.size}`);
  console.log('   ignorados:', skipped);
  console.log('   novos por categoria:', byCategory);

  if (args.reclassify) {
    await reclassify(updates, args.dryRun);
    return;
  }

  if (args.dryRun) {
    console.log('\n🧪 dry-run — nada foi gravado. Amostra dos novos:');
    console.table(
      creates.slice(0, 12).map((p) => ({
        nome: p.name,
        categoria: p.category,
        cozinha: (p.cuisine as CuisineType[]).join(', '),
        bairro: p.neighborhood,
        confiança: Number(p.sourceConfidence).toFixed(2),
      })),
    );
    return;
  }

  console.log('💾 Gravando...');

  // Novos primeiro: é o que o import existe para fazer, e createMany em lotes é
  // rápido. As atualizações de quem já existe (lentas, uma a uma) vêm depois.
  let created = 0;
  for (let i = 0; i < creates.length; i += 1000) {
    const batch = creates.slice(i, i + 1000);
    const result = await prisma.place.createMany({ data: batch, skipDuplicates: true });
    created += result.count;
    process.stdout.write(`\r   ${Math.min(i + 1000, creates.length)}/${creates.length}`);
  }
  console.log(`\n   ${created} novos gravados.`);

  let updated = 0;
  let readdressed = 0;
  let conflicted = 0;
  let unchanged = 0;

  const writeUpdate = async ({ place, row }: { place: ExistingPlace; row: OvertureRow }) => {
    const websites = list(row.websites);

    /*
     * Endereço e coordenada são atualizados — mas só onde a procedência ainda
     * é `open_data`.
     *
     * É aqui que o catálogo deixa de envelhecer. O endereço que está no banco
     * veio de uma release antiga; a de hoje teve meses de correção. Sobrescrever
     * é o certo — exceto onde alguém já corrigiu à mão, porque uma pessoa que
     * esteve no lugar sabe mais que qualquer base, e perder essa correção num
     * import seria o pior resultado possível.
     */
    const sources = readFieldSources({ fieldSources: place.fieldSources ?? {} } as never);
    const address = row.address?.trim();
    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    const moved = resolver.resolve(latitude, longitude);

    const fresher: Record<string, unknown> = {};
    let addressChanged = false;
    if (address && canOverwrite(sources, 'address') && address !== place.address) {
      fresher.address = address;
      addressChanged = true;
    }
    if (
      canOverwrite(sources, 'latitude') &&
      (Math.abs(place.latitude - latitude) > 1e-6 || Math.abs(place.longitude - longitude) > 1e-6)
    ) {
      fresher.latitude = latitude;
      fresher.longitude = longitude;
    }
    // O bairro acompanha a coordenada: mover o ponto e manter o bairro
    // antigo produziria um lugar que diz estar onde não está.
    const nextNeighborhood = moved.neighborhood ?? moved.district;
    if (moved.district && canOverwrite(sources, 'neighborhood') && nextNeighborhood !== place.neighborhood) {
      fresher.neighborhood = nextNeighborhood;
      fresher.district = moved.district;
    }

    const nextInstagram = pickInstagram([...websites, ...list(row.socials)]);
    const nextWebsite = place.website ? null : pickWebsite(websites);
    const confidence = Number(row.confidence);
    const changed =
      place.overtureId !== row.id ||
      Object.keys(fresher).length > 0 ||
      (!place.phone && !!row.phone) ||
      !!nextWebsite ||
      (!!nextInstagram && nextInstagram !== place.instagram) ||
      place.sourceConfidence == null ||
      Math.abs(place.sourceConfidence - confidence) > 0.005;
    // Sem mudança, nada de escrita: regravar 7 mil linhas iguais era o que
    // tornava o import horas mais lento (cada update é uma ida ao banco).
    if (!changed) {
      unchanged += 1;
      return;
    }

    try {
      await prisma.place.update({
        where: { id: place.id },
        data: {
          overtureId: row.id,
          sourceConfidence: confidence,
          ...fresher,
          // Só completa o que falta — não sobrescreve o que já foi cadastrado.
          phone: place.phone ?? row.phone ?? undefined,
          website: place.website ?? pickWebsite(websites) ?? undefined,
          instagram: nextInstagram ?? undefined,
        },
      });
      updated += 1;
      if (addressChanged) readdressed += 1;
    } catch (err) {
      // Uma colisão pontual não pode custar a importação inteira: 27 mil
      // atualizações e 11 mil inserções perdidas porque uma linha bateu num
      // índice único é um péssimo negócio. Conta e segue.
      if ((err as { code?: string })?.code !== 'P2002') throw err;
      conflicted += 1;
    }
  };

  // Em grupos pequenos e em paralelo: a espera é do banco remoto, não da CPU.
  const pending = [...updates.values()];
  const PARALLEL = 8;
  for (let i = 0; i < pending.length; i += PARALLEL) {
    await Promise.all(pending.slice(i, i + PARALLEL).map(writeUpdate));
    if ((i / PARALLEL) % 25 === 0) process.stdout.write(`\r   atualizações: ${Math.min(i + PARALLEL, pending.length)}/${pending.length}`);
  }
  console.log(`\r   ${updated} atualizados, ${unchanged} já estavam iguais.            `);
  if (conflicted > 0) {
    console.log(`   ${conflicted} ignorados por conflito de overtureId (duplicatas do catálogo).`);
  }
  console.log(`   ${readdressed} endereços atualizados a partir da release nova.`);

  console.log(`\n✅ ${created} novos, ${updated} atualizados.`);
  console.log('   Lembre de creditar "© Overture Maps Foundation" no app.');
}

main()
  .catch((err) => {
    console.error(`❌ Falha na importação: ${explain(err)}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
