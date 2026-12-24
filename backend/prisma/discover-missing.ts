/**
 * Descoberta de lugares que faltam no catálogo — SOMENTE LEITURA do banco.
 *
 * Em duas fases, para só pagar pelo que for novo:
 *
 *   ids      GRÁTIS.  Buscas de texto por distrito/bairro × tipo de comida/bebida,
 *                     com a field mask `places.id` (SKU "IDs Only"). Compara com
 *                     `Place.googlePlaceId` e grava num arquivo os ids que o
 *                     catálogo ainda não tem.
 *   details  PAGO.    Place Details (Pro) só dos ids novos: nome, local e status.
 *                     Filtra (aberto, comida/bebida, dentro dos distritos, não é
 *                     banco etc.), tira duplicata por nome+distância e grava a
 *                     lista de candidatos. Nada é importado aqui.
 *
 *   locate   BARATO.  Entre as duas, descarta o que cai fora dos distritos (vizinhos de
 *                     SP, Osasco, Cotia...) com Place Details `location` (faixa mais
 *                     barata), antes de pagar a faixa Pro. Em lotes (`--offset/--limit`),
 *                     somando ao arquivo `--out`, para respeitar o teto diário.
 *
 * O arquivo de candidatos contém dados da Places API: é para revisão e deve ser
 * apagado depois. A importação é outro passo, com a lista já aprovada.
 *
 * Uso:
 *   npm run db:discover -- ids --region zona-oeste --out ids.json
 *   npm run db:discover -- ids --district "Vila Leopoldina" --out ids.json --estimate
 *   npm run db:discover -- locate --in ids.json --out located.json --offset 0 --limit 1900
 *   npm run db:discover -- details --in located.json --out candidatos.json --offset 0 --limit 1900
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PLACES_PROVIDER, PlacesProvider, PlacesUnavailableError } from '../src/places/google/places-provider';
import { GOOGLE_PHOTO_DISTRICTS } from '../src/places/google/photo-policy';
import { PrismaService } from '../src/prisma/prisma.service';
import { NeighborhoodResolver } from './lib/neighborhoods';

const SLICES = [
  'restaurantes', 'bares', 'cafés', 'padarias', 'pizzarias', 'hamburguerias',
  'restaurante japonês', 'restaurante italiano', 'restaurante brasileiro', 'churrascarias',
  'restaurante árabe', 'sorveterias', 'confeitarias', 'cervejarias', 'botecos', 'restaurante vegetariano',
];
const MAX_PAGES = 3;

const FOOD_TYPE = /(_restaurant$|^restaurant$|_bar$|^bar$|^pub$|^cafe$|^coffee_shop$|^bakery$|^ice_cream_shop$|^dessert_shop$|^confectionery$|^wine_bar$|^bar_and_grill$|^night_club$|^meal_takeaway$|^food_court$|^sandwich_shop$|^pizza|^tea_house$|^donut_shop$|^juice_shop$|^brewery$|^gastropub$)/;
const BLOCK_TYPE = /^(bank|atm|lodging|hotel|supermarket|grocery_store|convenience_store|gas_station|store|shopping_mall|school|hospital|gym|church|pharmacy|real_estate_agency|event_venue)$/;
const BLOCK_NAME = /(ag[eê]ncia|workcaf|\bbanco\b|\bcaixa eletr|headshop|tabacaria|tabacaria|adega\b)/i;

const norm = (s: string) =>
  (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const similar = (a: string, b: string) => {
  const x = norm(a), y = norm(b);
  return !!x && !!y && (x === y || x.includes(y) || y.includes(x));
};
const meters = (la1: number, lo1: number, la2: number, lo2: number) => {
  const R = 6371000, t = (v: number) => (v * Math.PI) / 180;
  const h = Math.sin(t(la2 - la1) / 2) ** 2 + Math.cos(t(la1)) * Math.cos(t(la2)) * Math.sin(t(lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

function args() {
  const a = process.argv.slice(2);
  const v = (f: string) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : undefined; };
  const district = v('--district');
  const region = v('--region');
  const districts = region === 'zona-oeste' ? [...GOOGLE_PHOTO_DISTRICTS] : district ? [district] : undefined;
  return {
    phase: a.find((x) => !x.startsWith('--')) ?? 'ids',
    districts, out: v('--out'), input: v('--in'),
    limit: Number(v('--limit') ?? 100000), offset: Number(v('--offset') ?? 0), estimate: a.includes('--estimate'),
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const o = args();
  if (!o.out && !o.estimate) throw new Error('informe --out <arquivo>');
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const prisma = app.get(PrismaService);
  const provider = app.get<PlacesProvider>(PLACES_PROVIDER);

  if (o.phase === 'ids') {
    if (!o.districts) throw new Error('ids exige --district ou --region zona-oeste');
    const known = new Set(
      (await prisma.place.findMany({ where: { googlePlaceId: { not: null } }, select: { googlePlaceId: true } })).map((p) => p.googlePlaceId!),
    );
    const result: Record<string, string[]> = {};
    let calls = 0, seen = 0, consecutiveFailures = 0;
    for (const district of o.districts) {
      const hoods = await prisma.place.groupBy({ by: ['neighborhood'], where: { district }, _count: true });
      const areas = [district, ...hoods.filter((h) => h._count >= 5 && h.neighborhood !== district).map((h) => h.neighborhood)];
      const queries = areas.flatMap((area) => SLICES.map((s) => `${s} em ${area}, São Paulo`));
      if (o.estimate) { console.log(`${district}: ${areas.length} áreas × ${SLICES.length} = ${queries.length} buscas (até ${queries.length * MAX_PAGES} chamadas gratuitas)`); continue; }
      const found = new Set<string>();
      for (const q of queries) {
        let token: string | undefined;
        for (let page = 0; page < MAX_PAGES; page++) {
          try {
            const r = await provider.searchPlaceIds(q, token);
            calls++; consecutiveFailures = 0;
            r.ids.forEach((id) => found.add(id));
            token = r.nextPageToken;
          } catch (e) {
            if (!(e instanceof PlacesUnavailableError)) throw e;
            if (++consecutiveFailures >= 8) { console.error('⚠️  falhas seguidas do provedor — parando.'); writeFileSync(o.out!, JSON.stringify(result)); await app.close(); return; }
            await sleep(2000);
            break;
          }
          await sleep(120);
          if (!token) break;
        }
      }
      seen += found.size;
      result[district] = [...found].filter((id) => !known.has(id));
      console.log(`${district}: ${found.size} ids no Google, ${result[district].length} fora do catálogo`);
    }
    if (!o.estimate) {
      writeFileSync(o.out!, JSON.stringify(result));
      console.log(`\n${calls} chamadas (gratuitas). ${Object.values(result).reduce((n, l) => n + l.length, 0)} ids novos em ${o.out}`);
    }
  }

  if (o.phase === 'locate') {
    if (!o.input || !o.out) throw new Error('locate exige --in <ids.json> e --out <located.json>');
    const ids = JSON.parse(readFileSync(o.input, 'utf8')) as Record<string, string[]>;
    const targets = new Set(Object.keys(ids));
    const all = [...new Set(Object.values(ids).flat())];
    let located: Record<string, { lat: number; lng: number; district: string | null }> = {};
    try { located = JSON.parse(readFileSync(o.out, 'utf8')); } catch { /* primeira rodada */ }
    const todo = all.filter((id) => !(id in located)).slice(o.offset, o.offset + o.limit);
    console.log(`Localizando ${todo.length} ids (faixa barata; já localizados: ${Object.keys(located).length}/${all.length})...`);
    const resolver = new NeighborhoodResolver();
    let nulls = 0, done = 0;
    for (const id of todo) {
      const loc = await provider.getPlaceLocation(id).catch((e) => { if (e instanceof PlacesUnavailableError) return undefined; throw e; });
      if (!loc) {
        // Sem resposta: pode ser id inválido ou teto diário. Não grava, para tentar de novo.
        if (++nulls >= 20) { console.error('⚠️  20 ids seguidos sem resposta (teto diário ou falha) — parando.'); break; }
        continue;
      }
      nulls = 0; done++;
      located[id] = { lat: loc.latitude, lng: loc.longitude, district: resolver.district(loc.latitude, loc.longitude) };
    }
    writeFileSync(o.out, JSON.stringify(located));
    const inside = Object.values(located).filter((l) => l.district && targets.has(l.district)).length;
    console.log(`${done} localizados nesta rodada. Total ${Object.keys(located).length}/${all.length}; dentro dos distritos: ${inside}.`);
  }

  if (o.phase === 'details') {
    if (!o.input) throw new Error('details exige --in <located.json>');
    const located = JSON.parse(readFileSync(o.input, 'utf8')) as Record<string, { district: string | null }>;
    const targets = new Set<string>(o.districts ?? GOOGLE_PHOTO_DISTRICTS);
    const all = Object.entries(located)
      .filter(([, l]) => l.district && targets.has(l.district))
      .map(([id]) => id)
      .slice(o.offset, o.offset + o.limit);
    console.log(`Place Details (PAGO, faixa Pro) em ${all.length} ids novos...`);
    if (o.estimate) { await app.close(); return; }
    const resolver = new NeighborhoodResolver();
    const catalog = await prisma.place.findMany({ where: { district: { in: [...targets] } }, select: { name: true, latitude: true, longitude: true } });
    const stats: Record<string, number> = { accepted: 0, closed: 0, notFood: 0, blockedType: 0, blockedName: 0, outsideDistricts: 0, duplicateByName: 0, unresolved: 0 };
    const accepted: Record<string, unknown>[] = [];
    let nulls = 0;
    for (const id of all) {
      const d = await provider.getPlaceDetails(id).catch((e) => { if (e instanceof PlacesUnavailableError) return undefined; throw e; });
      if (!d) { stats.unresolved++; if (++nulls >= 20) { console.error('⚠️  muitos ids sem resposta (teto diário ou falha) — parando.'); break; } continue; }
      nulls = 0;
      if (d.businessStatus && d.businessStatus !== 'OPERATIONAL') { stats.closed++; continue; }
      const types = [d.primaryType, ...d.types].filter(Boolean) as string[];
      if (d.primaryType && BLOCK_TYPE.test(d.primaryType)) { stats.blockedType++; continue; }
      // O tipo principal manda: loja de bebida ou tabacaria listam "bar" só como secundário.
      if (d.primaryType ? !FOOD_TYPE.test(d.primaryType) : !types.some((t) => FOOD_TYPE.test(t))) { stats.notFood++; continue; }
      if (BLOCK_NAME.test(d.name)) { stats.blockedName++; continue; }
      if (d.latitude == null || d.longitude == null) { stats.unresolved++; continue; }
      const loc = resolver.resolve(d.latitude, d.longitude);
      if (!loc.district || !targets.has(loc.district)) { stats.outsideDistricts++; continue; }
      if (catalog.some((c) => similar(c.name, d.name) && meters(c.latitude, c.longitude, d.latitude!, d.longitude!) < 250)) { stats.duplicateByName++; continue; }
      stats.accepted++;
      accepted.push({ id, name: d.name, address: d.formattedAddress, lat: d.latitude, lng: d.longitude, primaryType: d.primaryType, district: loc.district, neighborhood: loc.neighborhood });
    }
    // Lotes somam ao mesmo arquivo (sem repetir id).
    let previous: Record<string, unknown>[] = [];
    try { previous = JSON.parse(readFileSync(o.out!, 'utf8')); } catch { /* primeiro lote */ }
    const have = new Set(previous.map((c) => c.id as string));
    const merged = [...previous, ...accepted.filter((c) => !have.has(c.id as string))];
    writeFileSync(o.out!, JSON.stringify(merged, null, 1));
    console.log(JSON.stringify(stats), `— total de candidatos no arquivo: ${merged.length}`);
    const byDistrict: Record<string, number> = {};
    for (const c of accepted) byDistrict[c.district as string] = (byDistrict[c.district as string] ?? 0) + 1;
    console.table(byDistrict);
  }
  await app.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
