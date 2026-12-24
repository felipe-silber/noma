/**
 * Auditoria dos vínculos com o Google: o `place_id` de cada lugar aponta para o
 * estabelecimento certo?
 *
 * O `link` antigo usava o endereço só como PREFERÊNCIA de busca, sem conferir a
 * distância depois; um homônimo famoso a quilômetros (ou a outra cidade) ganhava
 * do lugar certo. Aqui, para cada lugar vinculado, pedimos ao Google só a
 * localização do `place_id` (Place Details `location`, a faixa mais barata) e
 * medimos a distância até a nossa coordenada. Acima do limite, o vínculo é de
 * outro lugar.
 *
 *   locate    só lê. Grava `--out` (JSON) com id, nome e distância, em lotes
 *             (`--offset/--limit`) que somam ao mesmo arquivo — o teto diário de
 *             chamadas é por execução.
 *   names     para os que estão entre `--max-meters` e `--sure-meters`, busca o nome
 *             que o Google tem para o `place_id` (Place Details, faixa Pro) e grava no
 *             arquivo. Entre 300 m e 1 km, metade tem o mesmo nome: o vínculo está
 *             certo e é a NOSSA coordenada que está deslocada — desfazê-lo perderia
 *             um vínculo bom. Acima de 1 km quase tudo é outra filial da rede.
 *   apply     usa o arquivo: desfaz o vínculo dos que passam de `--sure-meters`
 *             (padrão 1000) ou passam de `--max-meters` (padrão 300) com NOME
 *             diferente do que o Google tem, e DESFAZ o "fechado" que tenha vindo do vínculo errado
 *             (`hiddenReason` closed_*, que é conclusão nossa e não vale mais).
 *             Grava em `--ids-out` os ids desvinculados, para refazer o vínculo
 *             e a varredura de fechados só neles.
 *
 *   npm run db:audit-links -- locate --region zona-oeste --out links.json --limit 1900
 *   npm run db:audit-links -- names --in links.json
 *   npm run db:audit-links -- apply --in links.json --ids-out unlinked.json [--max-meters 300] [--sure-meters 1000] [--commit]
 *
 * `apply` é dry-run sem `--commit`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PLACES_PROVIDER, PlacesProvider, PlacesUnavailableError } from '../src/places/google/places-provider';
import { GOOGLE_PHOTO_DISTRICTS } from '../src/places/google/photo-policy';
import { PrismaService } from '../src/prisma/prisma.service';
import { haversineKm } from '../src/places/places.service';

type Audit = Record<string, { name: string; meters: number | null; hidden: string | null; gname?: string }>;

const norm = (s: string) =>
  (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const head = (s: string) => norm(String(s).split(/\s[-–—|•]\s/)[0]);
/** Nomes que podem ser do mesmo estabelecimento: um contém o outro, ou dividem palavras. */
function sameName(a: string, b: string): boolean {
  const x = head(a), y = head(b);
  if (!x || !y) return false;
  if (x === y || x.includes(y) || y.includes(x)) return true;
  const A = new Set(x.split(' ').filter((w) => w.length > 2));
  const B = new Set(y.split(' ').filter((w) => w.length > 2));
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  return common >= 1 && common >= Math.min(A.size, B.size) / 2;
}

async function main() {
  const a = process.argv.slice(2);
  const v = (f: string) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : undefined; };
  const task = a.find((x) => !x.startsWith('--')) ?? 'locate';

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const prisma = app.get(PrismaService);
  const provider = app.get<PlacesProvider>(PLACES_PROVIDER);

  if (task === 'locate') {
    if (v('--region') !== 'zona-oeste') throw new Error('use --region zona-oeste');
    const out = v('--out');
    if (!out) throw new Error('informe --out');
    let audit: Audit = {};
    try { audit = JSON.parse(readFileSync(out, 'utf8')); } catch { /* primeira rodada */ }
    const places = await prisma.place.findMany({
      where: { googlePlaceId: { not: null }, district: { in: [...GOOGLE_PHOTO_DISTRICTS] } },
      select: { id: true, name: true, latitude: true, longitude: true, googlePlaceId: true, hiddenReason: true },
      orderBy: { id: 'asc' },
    });
    const todo = places.filter((p) => !(p.id in audit)).slice(0, Number(v('--limit') ?? 1900));
    console.log(`Auditando ${todo.length} vínculos (já feitos: ${Object.keys(audit).length}/${places.length})...`);
    let nulls = 0, done = 0;
    for (const p of todo) {
      const loc = await provider.getPlaceLocation(p.googlePlaceId!).catch((e) => {
        if (e instanceof PlacesUnavailableError) return undefined;
        throw e;
      });
      if (!loc) {
        // Sem resposta: id inválido (o Google não conhece mais) ou teto/falha.
        if (++nulls >= 20) { console.error('⚠️  20 seguidos sem resposta (teto diário ou falha) — parando.'); break; }
        continue;
      }
      nulls = 0; done++;
      audit[p.id] = { name: p.name, meters: Math.round(haversineKm(p.latitude, p.longitude, loc.latitude, loc.longitude) * 1000), hidden: p.hiddenReason };
    }
    writeFileSync(out, JSON.stringify(audit));
    console.log(`${done} auditados nesta rodada. Total ${Object.keys(audit).length}/${places.length}.`);
  }

  if (task === 'names') {
    const input = v('--in');
    if (!input) throw new Error('informe --in');
    const lo = Number(v('--max-meters') ?? 300);
    const hi = Number(v('--sure-meters') ?? 1000);
    const audit = JSON.parse(readFileSync(input, 'utf8')) as Audit;
    const ids = Object.keys(audit).filter((id) => (audit[id].meters ?? 0) > lo && (audit[id].meters ?? 0) <= hi && !audit[id].gname);
    const rows = await prisma.place.findMany({ where: { id: { in: ids } }, select: { id: true, googlePlaceId: true } });
    console.log(`Nome do Google para ${rows.length} vínculos entre ${lo} e ${hi} m (faixa Pro)...`);
    let nulls = 0, done = 0;
    for (const r of rows) {
      const d = await provider.getPlaceDetails(r.googlePlaceId!).catch((e) => {
        if (e instanceof PlacesUnavailableError) return undefined;
        throw e;
      });
      if (!d) { if (++nulls >= 20) { console.error('⚠️  20 seguidos sem resposta — parando.'); break; } continue; }
      nulls = 0; done++;
      audit[r.id].gname = d.name;
    }
    writeFileSync(input, JSON.stringify(audit));
    console.log(`${done} nomes gravados.`);
  }

  if (task === 'apply') {
    const input = v('--in');
    if (!input) throw new Error('informe --in');
    const max = Number(v('--max-meters') ?? 300);
    const sure = Number(v('--sure-meters') ?? 1000);
    const audit = JSON.parse(readFileSync(input, 'utf8')) as Audit;
    // Acima de `sure`: outro lugar. Entre `max` e `sure`: outro lugar só se o nome
    // do Google também for diferente (sem o nome ainda, não decidimos: fica).
    const wrong = Object.entries(audit).filter(
      ([, x]) =>
        x.meters != null &&
        (x.meters > sure || (x.meters > max && x.gname !== undefined && !sameName(x.name, x.gname))),
    );
    const undecided = Object.values(audit).filter((x) => x.meters != null && x.meters > max && x.meters <= sure && x.gname === undefined).length;
    if (undecided) console.log(`⚠️  ${undecided} entre ${max} e ${sure} m sem o nome do Google: rode "names" antes.`);
    const wasClosed = wrong.filter(([, x]) => x.hidden === 'closed_permanently' || x.hidden === 'closed_temporarily');
    const buckets = [100, 300, 500, 1000, 5000].map((m) => `>${m} m: ${Object.values(audit).filter((x) => x.meters != null && x.meters > m).length}`);
    console.log(`Auditados: ${Object.keys(audit).length}. ${buckets.join(' | ')}`);
    console.log(`Vínculos de outro lugar (> ${sure} m, ou > ${max} m com nome diferente): ${wrong.length}, dos quais ${wasClosed.length} estavam escondidos como fechados por causa do vínculo errado.`);
    for (const [, x] of wrong.sort((p, q) => (p[1].meters ?? 0) - (q[1].meters ?? 0)).slice(0, 25)) console.log(`   ${x.meters} m  ${x.name}${x.hidden ? `  [${x.hidden}]` : ''}`);
    if (!a.includes('--commit')) {
      console.log('\n(dry-run: nada foi alterado; use --commit)');
    } else {
      const ids = wrong.map(([id]) => id);
      // Desfaz o vínculo e o "fechado" que veio dele; outros motivos (duplicata,
      // denúncia) são decisões separadas e ficam.
      const unlinked = await prisma.place.updateMany({ where: { id: { in: ids } }, data: { googlePlaceId: null, googleMatchedAt: null } });
      const revealed = await prisma.place.updateMany({
        where: { id: { in: ids }, hiddenReason: { in: ['closed_permanently', 'closed_temporarily'] } },
        data: { hiddenReason: null, hiddenAt: null },
      });
      const idsOut = v('--ids-out');
      if (idsOut) writeFileSync(idsOut, JSON.stringify(ids));
      console.log(`\n✅ ${unlinked.count} desvinculados, ${revealed.count} voltaram a ficar visíveis (o "fechado" vinha do vínculo errado).`);
    }
  }
  await app.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
