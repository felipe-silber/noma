import { Inject, Injectable, Logger } from '@nestjs/common';
import { Place, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlaceImagesService } from './place-images.service';
import { haversineKm } from './places.service';
import { PLACES_PROVIDER, PlacesProvider, PlacesUnavailableError } from './google/places-provider';
import { PLACES_METRICS, PlacesTelemetryService } from './google/places-telemetry.service';
import { parseBrazilianAddress } from './google/google-mapping';
import { closureUpdate } from './closure';
import {
  canGoogleOverwrite,
  isPurelyGoogle,
  readFieldSources,
  withFieldSources,
  GOOGLE_SOURCED_FIELDS,
} from './provenance';

/**
 * Cobertura do catálogo ao menor custo possível.
 *
 * A estratégia tem três movimentos, do mais barato para o mais caro:
 *
 *  1. **Vincular o `place_id`** — grátis (Text Search IDs Only). Dá para fazer
 *     com o catálogo inteiro. É o que abre a porta para tudo o mais.
 *  2. **Buscar foto quando alguém olha** — pago, mas só para o lugar que uma
 *     pessoa de verdade abriu. Fotografar 28 mil lugares preventivamente
 *     custaria uma fortuna para que ninguém visse a maioria delas; fotografar
 *     os que são abertos concentra o gasto exatamente onde ele vira produto.
 *  3. **Renovar o cache** — pago, e só para lugares vivos (com review, salvo
 *     ou em lista). Lugar que ninguém tocou e cujo cache venceu é descartado.
 */

/** Dias até o cache de um campo do Google precisar ser renovado. */
const REFRESH_AFTER_DAYS = 25;
/** Dias até um lugar nunca usado, criado pelo Google, ser descartado. */
const PURGE_AFTER_DAYS = 30;
/** Espera antes de tentar foto de novo num lugar que não tinha nenhuma. */
const PHOTO_RETRY_DAYS = 30;

/**
 * Distância máxima entre o nosso ponto e o do candidato do Google para a
 * segunda passada aceitar o casamento.
 *
 * 400 m é generoso para um endereço impreciso do OSM e apertado o bastante
 * para não aceitar outra unidade de uma rede no bairro vizinho. Vincular o
 * lugar errado é pior do que não vincular: a foto e o refresh passam a ser de
 * outro estabelecimento, e ninguém percebe.
 */
const LOOSE_MATCH_MAX_METERS = 400;

@Injectable()
export class PlaceEnrichmentService {
  private readonly logger = new Logger(PlaceEnrichmentService.name);

  /**
   * Lugares com enriquecimento em voo. Uma página aberta por dez pessoas ao
   * mesmo tempo é uma chamada, não dez.
   */
  private readonly inFlight = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly images: PlaceImagesService,
    private readonly telemetry: PlacesTelemetryService,
    @Inject(PLACES_PROVIDER) private readonly provider: PlacesProvider,
  ) {}

  // --------------------------------------------------------------------------
  // 1. Vínculo com o place_id — gratuito
  // --------------------------------------------------------------------------

  /**
   * Descobre o `place_id` de um lugar que já temos. Não custa nada, então vale
   * para qualquer lugar — e o `place_id` é o único campo do Google que pode
   * ficar guardado indefinidamente.
   */
  async linkPlaceId(place: Place, options: { loose?: boolean } = {}): Promise<string | null> {
    if (place.googlePlaceId) return place.googlePlaceId;
    if (!this.provider.enabled) return null;

    /*
     * Duas formas de perguntar:
     *
     *  - normal: nome + endereço completo. Precisa, e é a que acerta quando o
     *    endereço do catálogo está bom.
     *  - frouxa: nome + bairro. É a segunda passada, para quando o endereço do
     *    OSM está errado ou abreviado de um jeito que o Google não reconhece —
     *    que é a causa mais comum de um lugar real não casar.
     *
     * A frouxa casa mais e erra mais, então ela é conferida por coordenada
     * antes de ser aceita.
     */
    const query = options.loose
      ? [place.name, place.neighborhood, place.city].filter(Boolean).join(', ')
      : [place.name, place.address, place.neighborhood, place.city].filter(Boolean).join(', ');

    // `null` aqui significa "procurei e não achou". Indisponibilidade sobe
    // como exceção e não deve deixar marca nenhuma no lugar.
    const placeId = await this.provider.findPlaceId(query, {
      latitude: place.latitude,
      longitude: place.longitude,
      radiusMeters: options.loose ? 1500 : 500,
    });

    if (placeId && options.loose && !(await this.isSameSpot(place, placeId))) {
      // Achou alguém com esse nome, mas em outro lugar. Melhor ficar sem.
      await this.prisma.place.update({
        where: { id: place.id },
        data: { googleMatchedAt: new Date() },
      });
      return null;
    }

    if (!placeId) {
      // Marca a tentativa para não repetir a cada abertura da página.
      await this.prisma.place.update({
        where: { id: place.id },
        data: { googleMatchedAt: new Date() },
      });
      return null;
    }

    try {
      await this.prisma.place.update({
        where: { id: place.id },
        data: { googlePlaceId: placeId, googleMatchedAt: new Date() },
      });
      void this.telemetry.increment(PLACES_METRICS.placeIdLinked);
      return placeId;
    } catch (error) {
      // Índice único: outro lugar nosso já reivindicou esse place_id. São
      // duplicatas do catálogo aberto — fica para a fila de moderação.
      if ((error as Prisma.PrismaClientKnownRequestError)?.code === 'P2002') {
        await this.prisma.place.update({
          where: { id: place.id },
          data: { googleMatchedAt: new Date() },
        });
        return null;
      }
      throw error;
    }
  }

  /**
   * O candidato do Google está onde o nosso lugar está?
   *
   * Uma chamada de Place Details pedindo só `location` — a faixa mais barata.
   * Sem ela, a busca frouxa por nome aceitaria o homônimo mais bem ranqueado
   * da cidade, que é exatamente o erro que a segunda passada poderia
   * introduzir em massa.
   */
  private async isSameSpot(place: Place, externalId: string): Promise<boolean> {
    const location = await this.provider.getPlaceLocation(externalId);
    // Sem resposta, não arriscamos: na dúvida o lugar fica sem vínculo.
    if (!location) return false;
    const meters =
      haversineKm(place.latitude, place.longitude, location.latitude, location.longitude) * 1000;
    return meters <= LOOSE_MATCH_MAX_METERS;
  }

  /** Lugares que a primeira passada não conseguiu vincular. */
  async unmatchedQueue(limit: number): Promise<Place[]> {
    return this.prisma.place.findMany({
      where: { googlePlaceId: null, googleMatchedAt: { not: null } },
      orderBy: [{ totalReviews: 'desc' }, { sourceConfidence: { sort: 'desc', nulls: 'last' } }],
      take: limit,
    });
  }

  // --------------------------------------------------------------------------
  // 2. Foto sob demanda
  // --------------------------------------------------------------------------

  /** Vale a pena gastar uma chamada de foto por este lugar agora? */
  private needsPhoto(place: Place): boolean {
    if (place.coverImageType !== 'fallback') return false;
    if (!place.photoEnrichedAt) return true;
    const age = Date.now() - place.photoEnrichedAt.getTime();
    return age > PHOTO_RETRY_DAYS * 24 * 60 * 60 * 1000;
  }

  /**
   * Consegue uma foto para um lugar que está sendo aberto agora.
   *
   * Não é esperada por quem chamou: a página responde na hora com o fallback e
   * a foto aparece na próxima abertura. Trocar latência de página por foto
   * seria um mau negócio — e um erro do Google não pode derrubar a tela.
   */
  enrichPhotoInBackground(place: Place): void {
    if (!this.provider.enabled || !this.needsPhoto(place)) return;
    if (this.inFlight.has(place.id)) return;
    this.inFlight.add(place.id);

    void this.enrichPhoto(place)
      .catch((error) => {
        // Transitório: o lugar segue na fila e a próxima visita tenta de novo.
        const transient = error instanceof PlacesUnavailableError;
        this.logger.warn(
          `Enriquecimento de ${place.name} ${transient ? 'adiado' : 'falhou'}: ${(error as Error).message}`,
        );
      })
      .finally(() => this.inFlight.delete(place.id));
  }

  /**
   * O trabalho de verdade — também exposto para o script de backfill.
   *
   * `photoEnrichedAt` só é gravado quando a pergunta foi efetivamente feita e
   * respondida. Marcar a tentativa depois de uma falha de comunicação tiraria
   * o lugar da fila por 30 dias por causa de um 503 de um minuto — dano
   * silencioso, do tipo que só aparece quando alguém nota que a cobertura
   * parou de crescer.
   *
   * Por isso a indisponibilidade sobe como `PlacesUnavailableError`: quem
   * chamou tenta de novo depois, e o lugar continua na fila.
   */
  async enrichPhoto(place: Place): Promise<boolean> {
    const placeId = place.googlePlaceId ?? (await this.linkPlaceId(place));
    // Sem vínculo não há foto possível; a tentativa fica registrada mesmo
    // assim, para não repetir a busca a cada visita.
    if (!placeId) {
      await this.markPhotoAttempt(place.id);
      return false;
    }

    const details = await this.provider.getPlaceDetails(placeId);

    /*
     * Carona: `businessStatus` já vem nesta resposta — está na field mask
     * desde o começo e é cobrado junto. Descobrir que o lugar fechou sai de
     * graça aqui; pedir isso numa chamada separada seria pagar duas vezes pela
     * mesma informação.
     */
    await this.applyClosure(place, details?.businessStatus);

    const photo = details?.photos?.[0];
    if (!photo) {
      // Resposta legítima: este lugar não tem foto no Google. Marca e sai.
      await this.markPhotoAttempt(place.id);
      return false;
    }

    await this.images.attachGoogleCover(place.id, photo);
    await this.markPhotoAttempt(place.id);
    void this.telemetry.increment(PLACES_METRICS.photoEnriched);
    return true;
  }

  /**
   * Esconde (ou revela) o lugar conforme o que o Google diz do funcionamento.
   *
   * Guardamos a conclusão, não o `businessStatus`: um lugar escondido continua
   * no banco com os dados abertos intactos — só para de aparecer no mapa e nas
   * vitrines. Nada é apagado, porque "fechou" é uma informação reversível e
   * errar escondendo é menos grave do que errar apagando.
   */
  private async applyClosure(place: Place, businessStatus?: string | null): Promise<void> {
    const update = closureUpdate(place.hiddenReason, businessStatus);
    if (Object.keys(update).length === 0) return;
    await this.prisma.place.update({ where: { id: place.id }, data: update });
    if (update.hiddenReason) {
      this.logger.log(`"${place.name}" escondido: ${update.hiddenReason}`);
    }
  }

  private markPhotoAttempt(placeId: string) {
    return this.prisma.place.update({
      where: { id: placeId },
      data: { photoEnrichedAt: new Date() },
    });
  }

  /**
   * Fila de enriquecimento por foto, na ordem em que importa: quem tem review,
   * depois quem está em lista ou salvo, depois o resto.
   */
  async photoQueue(limit: number): Promise<Place[]> {
    const cutoff = new Date(Date.now() - PHOTO_RETRY_DAYS * 24 * 60 * 60 * 1000);
    return this.prisma.place.findMany({
      where: {
        coverImageType: 'fallback',
        OR: [{ photoEnrichedAt: null }, { photoEnrichedAt: { lt: cutoff } }],
      },
      orderBy: [{ totalReviews: 'desc' }, { sourceConfidence: { sort: 'desc', nulls: 'last' } }],
      take: limit,
    });
  }

  // --------------------------------------------------------------------------
  // 3. Renovação e descarte do cache do Google
  // --------------------------------------------------------------------------

  /** Lugares vivos cujo cache do Google passou da validade. */
  async staleQueue(limit: number): Promise<Place[]> {
    const cutoff = new Date(Date.now() - REFRESH_AFTER_DAYS * 24 * 60 * 60 * 1000);
    return this.prisma.place.findMany({
      where: {
        googlePlaceId: { not: null },
        googleMatchedAt: { lt: cutoff },
        // Só o que alguém usa justifica pagar a renovação.
        OR: [
          { totalReviews: { gt: 0 } },
          { savedPlaces: { some: {} } },
          { listPlaces: { some: {} } },
          { favoritePlaces: { some: {} } },
        ],
      },
      orderBy: { googleMatchedAt: 'asc' },
      take: limit,
    });
  }

  /**
   * Renova os campos que ainda são cache do Google — e só esses. Um bairro
   * corrigido por alguém, ou um endereço que veio do Overture, não é tocado:
   * a procedência manda.
   */
  async refreshPlace(place: Place): Promise<boolean> {
    if (!place.googlePlaceId) return false;
    const sources = readFieldSources(place);

    // Indisponibilidade sobe como exceção e NÃO reinicia o relógio: se
    // marcássemos `googleMatchedAt` numa falha, o cache venceria sem nunca ter
    // sido renovado e o lugar sairia da fila achando que está em dia.
    const details = await this.provider.getPlaceDetails(place.googlePlaceId);
    if (!details) {
      // Resposta legítima e vazia: o lugar sumiu do Google. Não apagamos nada
      // por isso — some de lá não é prova de que fechou.
      await this.prisma.place.update({
        where: { id: place.id },
        data: { googleMatchedAt: new Date() },
      });
      return false;
    }

    const address = parseBrazilianAddress(details.formattedAddress);
    const candidates: Record<string, unknown> = {
      name: details.name || undefined,
      address: address.street || details.formattedAddress || undefined,
      neighborhood: address.neighborhood || undefined,
      city: address.city || undefined,
      latitude: details.latitude,
      longitude: details.longitude,
      primaryType: details.primaryType,
      googleTypes: details.types,
      businessStatus: details.businessStatus,
    };

    await this.applyClosure(place, details.businessStatus);

    const data: Prisma.PlaceUpdateInput = { googleMatchedAt: new Date() };
    for (const field of GOOGLE_SOURCED_FIELDS) {
      const value = candidates[field];
      if (value === undefined || value === null) continue;
      if (!canGoogleOverwrite(sources, field)) continue;
      (data as Record<string, unknown>)[field] = value;
    }

    await this.prisma.place.update({ where: { id: place.id }, data });
    void this.telemetry.increment(PLACES_METRICS.googleRefreshed);
    return true;
  }

  /**
   * Descarta lugares que só existem por causa do Google, cujo cache venceu e
   * que ninguém nunca usou.
   *
   * É o lado incômodo mas necessário da regra de cache: se não posso guardar a
   * descrição para sempre e ninguém olhou para ela em um mês, o lugar não é
   * catálogo — é um resquício de uma busca. Ele volta na primeira pesquisa que
   * alguém fizer. Nada com review, foto, salvo ou lista é tocado.
   */
  async purgeExpiredUnused(limit: number, dryRun = false): Promise<Place[]> {
    const cutoff = new Date(Date.now() - PURGE_AFTER_DAYS * 24 * 60 * 60 * 1000);
    const candidates = await this.prisma.place.findMany({
      where: {
        googlePlaceId: { not: null },
        googleMatchedAt: { lt: cutoff },
        totalReviews: 0,
        savedPlaces: { none: {} },
        listPlaces: { none: {} },
        favoritePlaces: { none: {} },
        images: { none: { source: { in: ['noma_user', 'noma_admin'] } } },
      },
      take: limit,
    });

    // Último filtro, o mais importante: só sai o que é puramente do Google. Um
    // lugar do Overture que ganhou um place_id continua sendo dado aberto.
    const expendable = candidates.filter((place) => isPurelyGoogle(readFieldSources(place)));
    if (dryRun || expendable.length === 0) return expendable;

    await this.prisma.place.deleteMany({ where: { id: { in: expendable.map((p) => p.id) } } });
    void this.telemetry.increment(PLACES_METRICS.googlePurged, expendable.length);
    return expendable;
  }

  // --------------------------------------------------------------------------
  // Procedência
  // --------------------------------------------------------------------------

  /** Registra que estes campos passaram a ser de uma fonte nossa. */
  async markFieldsAsOwn(
    placeId: string,
    fields: readonly string[],
    source: 'noma_user' | 'noma_admin',
  ): Promise<void> {
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place) return;
    await this.prisma.place.update({
      where: { id: placeId },
      data: { fieldSources: withFieldSources(readFieldSources(place), fields, source) },
    });
  }
}
