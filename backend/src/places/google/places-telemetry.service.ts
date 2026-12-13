import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Métricas de consumo das buscas. Existem para responder uma pergunta só:
 * quanto da descoberta a noma já resolve sozinha, e quanto ainda custa Google.
 */
export const PLACES_METRICS = {
  /** Buscas atendidas pelo catálogo próprio. */
  localSearch: 'local_search',
  /** Buscas locais que devolveram resultado suficiente (sem precisar do Google). */
  localSearchHit: 'local_search_hit',
  /** Chamadas de Autocomplete ao Google. */
  googleAutocomplete: 'google_autocomplete',
  /** Chamadas de Place Details. */
  googlePlaceDetails: 'google_place_details',
  /** Chamadas de Place Photos (resolução de URL de mídia). */
  googlePlacePhoto: 'google_place_photo',
  /** Chamadas evitadas por cache/dedup — o que deixou de ser cobrado. */
  googleCacheHit: 'google_cache_hit',
  /** Lugares criados a partir de um resultado do Google. */
  placeCreatedFromGoogle: 'place_created_from_google',
  /** Erros devolvidos pela API do Google. */
  googleError: 'google_error',
  /** Chamadas barradas pelo teto diário — se aparecer, o teto está apertado
   *  demais ou alguma tela está chamando o que não devia. */
  budgetBlocked: 'google_budget_blocked',
  /**
   * Fotos do Google servidas ao vivo numa página de lugar. É o contador que
   * corresponde 1:1 à cobrança do SKU Place Photos — se este número cresce, a
   * fatura cresce junto, e cada foto de usuário que entra o faz cair.
   */
  photoServed: 'photo_served',
  /**
   * Horários do Google servidos ao vivo. Corresponde 1:1 à cobrança do SKU
   * Place Details Enterprise — $20/1.000, o item mais caro do app. Se este
   * número cresce, a fatura cresce quase três vezes mais rápido que a de
   * foto; o que o derruba é o import do OSM preencher `Place.hours`.
   */
  hoursServed: 'hours_served',
  /** Vínculos `place_id` criados pelo casamento gratuito (Text Search IDs Only). */
  placeIdLinked: 'place_id_linked',
  /** Campos de cache do Google renovados pelo job de refresh. */
  googleRefreshed: 'google_refreshed',
  /** Lugares nunca usados cujo cache venceu e foram descartados. */
  googlePurged: 'google_purged',
} as const;

export type PlacesMetric = (typeof PLACES_METRICS)[keyof typeof PLACES_METRICS];

@Injectable()
export class PlacesTelemetryService {
  private readonly logger = new Logger(PlacesTelemetryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Soma 1 (ou `by`) no contador do dia.
   *
   * Nunca propaga erro: telemetria que derruba a busca é pior do que
   * telemetria faltando. Também não é aguardada pelos chamadores no caminho
   * quente — veja os `void this.telemetry.increment(...)`.
   */
  async increment(metric: PlacesMetric, by = 1): Promise<void> {
    if (by <= 0) return;
    const day = startOfUtcDay();
    try {
      await this.prisma.placesApiUsage.upsert({
        where: { day_metric: { day, metric } },
        create: { day, metric, count: by },
        update: { count: { increment: by } },
      });
    } catch (error) {
      this.logger.warn(`Falha ao registrar métrica ${metric}: ${(error as Error).message}`);
    }
  }

  /** Contadores dos últimos `days` dias, somados por métrica. */
  async summary(days = 30) {
    const since = startOfUtcDay();
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const rows = await this.prisma.placesApiUsage.groupBy({
      by: ['metric'],
      where: { day: { gte: since } },
      _sum: { count: true },
    });

    const totals: Record<string, number> = {};
    for (const row of rows) totals[row.metric] = row._sum.count ?? 0;

    const local = totals[PLACES_METRICS.localSearch] ?? 0;
    const localHits = totals[PLACES_METRICS.localSearchHit] ?? 0;

    return {
      periodDays: days,
      since: since.toISOString().slice(0, 10),
      totals,
      /** A métrica que precisa subir: fração da busca resolvida sem Google. */
      localSearchHitRate: local > 0 ? round4(localHits / local) : null,
      googleFallbackRate: local > 0 ? round4(1 - localHits / local) : null,
    };
  }
}

function startOfUtcDay(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function round4(n: number): number {
  return Number(n.toFixed(4));
}
