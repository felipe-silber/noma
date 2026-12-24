/**
 * Operação da cobertura do catálogo pela Places API.
 *
 * Três tarefas, da mais barata para a mais cara:
 *
 *   link     grátis.  Descobre o `place_id` dos lugares que ainda não têm.
 *                     Text Search com field mask `places.id` cai no SKU
 *                     "IDs Only", que não é cobrado — então pode rodar com o
 *                     catálogo inteiro.
 *                     Com `--retry-unmatched`, faz a segunda passada nos que
 *                     não casaram: busca por nome + bairro (o endereço do OSM
 *                     costuma ser o que atrapalha), conferida por coordenada
 *                     para não aceitar homônimo.
 *   refresh  pago.    Renova o cache do Google dos lugares vivos cujo prazo
 *                     venceu. Só toca em campo cuja procedência ainda é
 *                     'google'; correção de usuário é intocável.
 *   closure  pago.    Varredura de fechados de um distrito (`--district`): consulta só
 *                     o `businessStatus` (Place Details Pro, máscara mínima) e
 *                     esconde o que o Google marca como fechado. Dry-run por padrão.
 *   purge    grátis.  Descarta lugares criados pelo Google, com cache vencido,
 *                     que ninguém nunca usou. Padrão é dry-run.
 *
 * Não existe tarefa de foto. Foto da Places API não é cacheável pelos termos
 * (§3 e §14.3), então não há o que enriquecer: ela é resolvida ao vivo na
 * página do lugar. Ver `src/places/google/photo-policy.ts`.
 *
 * Uso:
 *   npm run db:google -- link --limit 2000
 *   npm run db:google -- link --retry-unmatched --limit 500
 *   npm run db:google -- refresh --limit 100
 *   npm run db:google -- purge --limit 500 --apply
 *   npm run db:google -- closure --district "Itaim Bibi" --limit 2000          (dry-run)
 *   npm run db:google -- closure --district "Itaim Bibi" --limit 2000 --apply
 *   npm run db:google -- status
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PlaceEnrichmentService } from '../src/places/place-enrichment.service';
import { PlacesAdminService } from '../src/places/places-admin.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { readFileSync } from 'node:fs';
import { PlacesUnavailableError } from '../src/places/google/places-provider';
import { GOOGLE_PHOTO_DISTRICTS } from '../src/places/google/photo-policy';

type Task = 'link' | 'refresh' | 'purge' | 'closure' | 'status';

function parseArgs() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const task = (args.find((a) => !a.startsWith('--')) ?? 'status') as Task;
  return {
    task,
    limit: Number(value('--limit') ?? 100),
    apply: args.includes('--apply'),
    concurrency: Number(value('--concurrency') ?? 4),
    /** Segunda passada do `link`, por nome + bairro, conferida por coordenada. */
    retryUnmatched: args.includes('--retry-unmatched'),
    district: value('--district'),
    /** `--region zona-oeste`: os distritos de Pinheiros, Lapa e Butantã (os mesmos da foto do Google). */
    region: value('--region'),
    /** Pula os N primeiros da fila do `closure` (ordem estável) — para retomar uma rodada interrompida. */
    offset: Number(value('--offset') ?? 0),
    /** Só lugares criados a partir desta data (ISO) — para varrer apenas o que acabou de entrar. */
    since: value('--since'),
    /** Só estes ids (JSON com lista de ids) — para varrer apenas o que acabou de ser revinculado. */
    idsFile: value('--ids-file'),
    /** Distritos a pular, separados por vírgula (ex.: os que já foram varridos). */
    except: (value('--except') ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  };
}

/**
 * Executa `worker` sobre `items` com paralelismo limitado, abortando se o
 * provedor parecer fora do ar.
 *
 * O `PlacesUnavailableError` já vem depois das tentativas internas do provider.
 * Vários seguidos significam que insistir não vai ajudar — e continuar varrendo
 * a fila durante uma queda só gasta tempo. Melhor parar e rodar de novo depois:
 * a fila continua intacta, porque nada é marcado em falha.
 */
const ABORT_AFTER_CONSECUTIVE_FAILURES = 8;

async function pooled<T>(items: T[], size: number, worker: (item: T) => Promise<void>) {
  let cursor = 0;
  let consecutiveFailures = 0;
  let aborted = false;

  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (cursor < items.length && !aborted) {
      const item = items[cursor++];
      try {
        await worker(item);
        consecutiveFailures = 0;
      } catch (error) {
        if (!(error instanceof PlacesUnavailableError)) throw error;
        consecutiveFailures += 1;
        if (consecutiveFailures >= ABORT_AFTER_CONSECUTIVE_FAILURES) {
          aborted = true;
          console.error(
            `\n⚠️  ${consecutiveFailures} falhas seguidas do provedor — parando aqui.\n` +
              '   Nada foi marcado como tentado: rode de novo mais tarde e a fila continua de onde parou.',
          );
        }
      }
    }
  });
  await Promise.all(runners);
  return !aborted;
}

function districtsOf(args: ReturnType<typeof parseArgs>): string[] | undefined {
  let list: string[] | undefined;
  if (args.region === 'zona-oeste') list = [...GOOGLE_PHOTO_DISTRICTS];
  else if (args.region) throw new Error(`região desconhecida: ${args.region} (use zona-oeste)`);
  else if (args.district) list = [args.district];
  return list?.filter((d) => !args.except.includes(d));
}

async function main() {
  const args = parseArgs();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['warn', 'error'],
  });
  const enrichment = app.get(PlaceEnrichmentService);
  const admin = app.get(PlacesAdminService);
  const prisma = app.get(PrismaService);

  if (args.task === 'status') {
    const metrics = await admin.metrics(30);
    const semVinculo = await prisma.place.count({ where: { googlePlaceId: null } });
    console.log(JSON.stringify(metrics, null, 2));
    console.log(`\nlugares sem place_id: ${semVinculo} (vinculá-los é gratuito: "link")`);
    await app.close();
    return;
  }

  if (args.task === 'link') {
    const places = args.retryUnmatched
      ? await enrichment.unmatchedQueue(args.limit)
      : await prisma.place.findMany({
          where: {
            googlePlaceId: null,
            googleMatchedAt: null,
            ...(districtsOf(args) ? { district: { in: districtsOf(args) } } : {}),
            ...(args.since ? { createdAt: { gte: new Date(args.since) } } : {}),
          },
          // Quem tem review primeiro: é o que alguém vai abrir.
          orderBy: [
            { totalReviews: 'desc' },
            { sourceConfidence: { sort: 'desc', nulls: 'last' } },
          ],
          take: args.limit,
        });

    console.log(
      args.retryUnmatched
        ? `Segunda passada em ${places.length} lugares que não casaram — busca por nome + bairro,
` +
            'conferida por coordenada (a busca é grátis; a conferência usa a faixa barata do Details).'
        : `Vinculando ${places.length} lugares (gratuito)...`,
    );

    let ok = 0;
    await pooled(places, args.concurrency, async (place) => {
      const id = await enrichment.linkPlaceId(place, { loose: args.retryUnmatched });
      if (id) ok += 1;
      process.stdout.write(ok % 25 === 0 ? '.' : '');
    });
    console.log(`\n${ok}/${places.length} vinculados.`);
  }


  if (args.task === 'refresh') {
    const places = await enrichment.staleQueue(args.limit);
    console.log(`Renovando o cache de ${places.length} lugares vivos (PAGO)...`);
    let ok = 0;
    await pooled(places, args.concurrency, async (place) => {
      if (await enrichment.refreshPlace(place)) ok += 1;
    });
    console.log(`${ok}/${places.length} renovados.`);
  }

  if (args.task === 'closure') {
    const districts = districtsOf(args);
    if (!districts) throw new Error('closure exige --district "Nome" ou --region zona-oeste');
    const places = await enrichment.closureQueue(
      districts,
      args.limit,
      args.offset,
      args.since ? new Date(args.since) : undefined,
      args.idsFile ? (JSON.parse(readFileSync(args.idsFile, 'utf8')) as string[]) : undefined,
    );
    console.log(
      `Varredura de fechados em ${districts.length} distrito(s): ${places.length} lugares vinculados (PAGO, ${args.apply ? 'GRAVANDO' : 'dry-run'}).`,
    );
    const tally = { checked: 0, open: 0, unknown: 0, hide: 0, reveal: 0 };
    const changes: string[] = [];
    await pooled(places, args.concurrency, async (place) => {
      const r = await enrichment.sweepClosure(place, args.apply);
      tally.checked += 1;
      if (r.status === null) tally.unknown += 1;
      else if (r.status === 'OPERATIONAL') tally.open += 1;
      if (r.change) {
        tally[r.change] += 1;
        changes.push(`${r.change === 'hide' ? '⛔' : '↩︎'} ${place.name} (${r.status})`);
      }
    });
    console.log(JSON.stringify(tally));
    for (const c of changes) console.log('  ' + c);
  }

  if (args.task === 'purge') {
    const removed = await enrichment.purgeExpiredUnused(args.limit, !args.apply);
    console.log(
      args.apply
        ? `${removed.length} lugares descartados.`
        : `${removed.length} lugares seriam descartados (use --apply para valer):`,
    );
    for (const place of removed.slice(0, 20)) {
      console.log(`  · ${place.name} — ${place.neighborhood}`);
    }
  }

  await app.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
