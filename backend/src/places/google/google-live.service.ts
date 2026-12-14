import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Place } from '@prisma/client';
import { LiveOpeningHours, PLACES_PROVIDER, PlacesProvider } from './places-provider';
import { PLACES_METRICS, PlacesTelemetryService } from './places-telemetry.service';
import { allowsGoogleHours, allowsGooglePhoto } from './photo-policy';

/**
 * Largura pedida ao Google. A foto aparece só na página do lugar, ocupando a
 * largura da tela em aparelho retina — pedir mais é pagar o mesmo por pixel
 * que ninguém vê.
 */
const PHOTO_WIDTH_PX = 1200;

/**
 * Quanto tempo a página espera pelo Google antes de desistir.
 *
 * O provider tenta de novo em falha transitória, com 8s de timeout por
 * tentativa — correto para um job, inaceitável para um render. Aqui a regra é
 * outra: foto e horário são complemento, a página é obrigação. Passou do
 * prazo, a página sai sem eles.
 */
const DEADLINE_MS = 1500;

/**
 * Largura da foto em card. Um card de lista tem 112pt de lado (§5); 640px
 * cobre retina. Pedir 1200 aqui seria pagar o mesmo e baixar o dobro de bytes
 * para a mesma miniatura.
 */
const CARD_PHOTO_WIDTH_PX = 640;

/**
 * Quantos cards de uma listagem recebem foto do Google.
 *
 * Este número é dinheiro. A Home pede 100 lugares para filtrar no cliente e
 * mostra uma dúzia; resolver os 100 seria pagar $0,70 por carregamento para
 * exibir doze fotos. O teto resolve só o começo da lista — que é o que a
 * pessoa vê antes de rolar — e o resto desenha a marca d'água.
 *
 * Ajuste por `GOOGLE_CARD_PHOTO_LIMIT`. Subir multiplica a fatura; descer
 * deixa mais cards com a marca d'água, que é um estado legítimo.
 *
 * 30 no MVP: é também o tamanho máximo de um lote de `GET /places/google-photos`,
 * que o app pede por tela.
 */
const DEFAULT_CARD_PHOTO_LIMIT = 30;

export interface LiveGooglePhoto {
  url: string;
  /** Crédito que o Google exige exibir junto da foto. */
  attributionText?: string;
  attributionUri?: string;
}

export interface LivePlaceExtras {
  photo?: LiveGooglePhoto;
  hours?: LiveOpeningHours;
}

/**
 * O que o Google acrescenta a uma página de lugar, **sem nunca ser gravado**.
 *
 * É o único caminho pelo qual conteúdo da Places API entra no app, e a razão
 * de existir como serviço próprio é tornar essa afirmação verificável: não há
 * `prisma` injetado aqui. Nada neste arquivo pode persistir.
 *
 * ## O que custa
 *
 * Os termos (§3 e §14.3) permitem guardar `place_id` e coordenada; foto e
 * horário não estão na lista. Então os dois são por visualização, para
 * sempre:
 *
 *   - **foto**: busca de referência grátis + $7/1.000 na entrega da mídia;
 *   - **horário**: $20/1.000, porque `regularOpeningHours` é Enterprise e a
 *     cobrança segue o campo mais caro da field mask.
 *
 * Por isso uma chamada só: pedir os dois juntos custa o mesmo que pedir só o
 * horário. E por isso os portões em `photo-policy.ts` são estreitos — Zona
 * Oeste, com vínculo, e só o que ainda falta.
 *
 * Quem reduz essa conta não é código: é foto de usuário entrando no acervo e
 * horário entrando pelo import do OSM, que são guardáveis.
 */
@Injectable()
export class GooglePlaceLiveService {
  private readonly logger = new Logger(GooglePlaceLiveService.name);

  private readonly cardPhotoLimit: number;

  constructor(
    @Inject(PLACES_PROVIDER) private readonly provider: PlacesProvider,
    private readonly telemetry: PlacesTelemetryService,
    config: ConfigService,
  ) {
    this.cardPhotoLimit =
      Number(config.get<string>('GOOGLE_CARD_PHOTO_LIMIT')) || DEFAULT_CARD_PHOTO_LIMIT;
  }

  /**
   * Fotos para os cards de uma listagem — Home e busca, nunca o mapa.
   *
   * Só foto: card não mostra horário, e horário é a chamada cara ($20/1.000
   * contra $7/1.000). Pedir horário aqui multiplicaria a conta por três para
   * um dado que a tela não exibe.
   *
   * **Nunca chame isto a partir de uma tela que tenha mapa.** O §14.2 proíbe
   * exibir conteúdo da Places API junto de mapa que não seja do Google, e o
   * app usa Apple Maps no iOS. A separação hoje é de rota: `GET /places`
   * passa por aqui, o módulo do mapa não — e o verificador garante isso.
   */
  async resolveCardPhotos(places: Place[]): Promise<Map<string, LiveGooglePhoto>> {
    const out = new Map<string, LiveGooglePhoto>();
    if (!this.provider.enabled) return out;

    const elegiveis = places.filter(allowsGooglePhoto).slice(0, this.cardPhotoLimit);
    if (elegiveis.length === 0) return out;

    /*
     * Em paralelo e com prazo único para o lote inteiro: uma listagem não
     * pode esperar doze idas à rede em série. O que não chegou a tempo sai
     * com a marca d'água, e o cache em memória faz a próxima vez ser
     * instantânea — e, mais importante, gratuita.
     */
    const trabalho = Promise.all(
      elegiveis.map(async (place) => {
        const photo = await this.fetchPhoto(place.googlePlaceId!, CARD_PHOTO_WIDTH_PX).catch(
          () => null,
        );
        if (photo) out.set(place.id, photo);
      }),
    );

    await Promise.race([
      trabalho,
      new Promise((resolve) => setTimeout(resolve, DEADLINE_MS).unref?.()),
    ]);
    return out;
  }

  /**
   * Foto e horário deste lugar, ou um objeto vazio — que é um resultado
   * legítimo e comum: lugar fora da Zona Oeste, sem vínculo, ou que já tem
   * foto própria e horário do OSM.
   *
   * Nunca lança. Um erro do Google não pode derrubar a página do lugar.
   */
  async resolve(place: Place): Promise<LivePlaceExtras> {
    if (!this.provider.enabled) return {};

    const wantPhoto = allowsGooglePhoto(place);
    const wantHours = allowsGoogleHours(place);
    if (!wantPhoto && !wantHours) return {};

    try {
      return (await this.withDeadline(this.fetch(place.googlePlaceId!, wantPhoto, wantHours))) ?? {};
    } catch (error) {
      this.logger.warn(`Google não respondeu por ${place.name}: ${(error as Error).message}`);
      return {};
    }
  }

  private async fetch(
    googlePlaceId: string,
    wantPhoto: boolean,
    wantHours: boolean,
  ): Promise<LivePlaceExtras> {
    const live = await this.provider.getPlaceLive(googlePlaceId, { hours: wantHours });
    if (!live) return {};

    const extras: LivePlaceExtras = {};

    if (wantHours && live.hours) {
      extras.hours = live.hours;
      void this.telemetry.increment(PLACES_METRICS.hoursServed);
    }

    if (wantPhoto) {
      const first = live.photos[0];
      if (first) {
        const media = await this.provider.getPlacePhoto(first.resource, {
          maxWidthPx: PHOTO_WIDTH_PX,
        });
        if (media) {
          extras.photo = {
            url: media.url,
            attributionText: first.attributionText,
            attributionUri: first.attributionUri,
          };
          void this.telemetry.increment(PLACES_METRICS.photoServed);
        }
      }
    }

    return extras;
  }

  /**
   * A foto de um lugar, em duas chamadas: referência (grátis) e mídia
   * (cobrada, $7/1.000 no SKU Place Photos).
   */
  private async fetchPhoto(
    googlePlaceId: string,
    width: number,
  ): Promise<LiveGooglePhoto | null> {
    const live = await this.provider.getPlaceLive(googlePlaceId, { hours: false });
    const first = live?.photos[0];
    if (!first) return null;

    const media = await this.provider.getPlacePhoto(first.resource, { maxWidthPx: width });
    if (!media) return null;

    void this.telemetry.increment(PLACES_METRICS.photoServed);
    return {
      url: media.url,
      attributionText: first.attributionText,
      attributionUri: first.attributionUri,
    };
  }

  /** Desiste no prazo, sem cancelar a chamada: ela ainda popula o cache. */
  private withDeadline(work: Promise<LivePlaceExtras>): Promise<LivePlaceExtras | null> {
    return Promise.race([
      work,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), DEADLINE_MS).unref?.()),
    ]);
  }
}
