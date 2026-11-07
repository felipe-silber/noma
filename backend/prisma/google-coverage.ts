/**
 * Operação da cobertura do catálogo pela Places API.
 *
 * Quatro tarefas, da mais barata para a mais cara:
 *
 *   link     grátis.  Descobre o `place_id` dos lugares que ainda não têm.
 *                     Text Search com field mask `places.id` cai no SKU
 *                     "IDs Only", que não é cobrado — então pode rodar com o
 *                     catálogo inteiro.
 *                     Com `--retry-unmatched`, faz a segunda passada nos que
 *                     não casaram: busca por nome + bairro (o endereço do OSM
 *                     costuma ser o que atrapalha), conferida por coordenada
 *                     para não aceitar homônimo.
 *   photos   pago.    Busca foto para quem está sem. Use `--limit` como
 *                     orçamento: cada lugar custa ~1 Place Details (Pro) +
 *                     1 Place Photos. Rode nos mais relevantes primeiro — é
 *                     a ordem natural da fila.
 *   refresh  pago.    Renova o cache do Google dos lugares vivos cujo prazo
 *                     venceu. Só toca em campo cuja procedência ainda é
 *                     'google'; correção de usuário é intocável.
 *   purge    grátis.  Descarta lugares criados pelo Google, com cache vencido,
 *                     que ninguém nunca usou. Padrão é dry-run.
 *
 * Uso:
 *   npm run db:google -- link --limit 2000
 *   npm run db:google -- link --retry-unmatched --limit 500
 *   npm run db:google -- photos --limit 200
 *   npm run db:google -- refresh --limit 100
 *   npm run db:google -- purge --limit 500 --apply
 *   npm run db:google -- status
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PlaceEnrichmentService } from '../src/places/place-enrichment.service';
import { PlacesAdminService } from '../src/places/places-admin.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { PlacesUnavailableError } from '../src/places/google/places-provider';

type Task = 'link' | 'photos' | 'refresh' | 'purge' | 'status';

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
          where: { googlePlaceId: null, googleMatchedAt: null },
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

  if (args.task === 'photos') {
    const places = await enrichment.photoQueue(args.limit);
    console.log(`Buscando foto para ${places.length} lugares (PAGO)...`);
    let ok = 0;
    await pooled(places, args.concurrency, async (place) => {
      if (await enrichment.enrichPhoto(place)) ok += 1;
    });
    console.log(`${ok}/${places.length} ganharam foto real.`);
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
