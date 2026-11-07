import { Inject, Injectable, Logger } from '@nestjs/common';
import { CoverImageType, Place, PlaceImage, PlaceImageSource } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PLACES_PROVIDER, PlacesProvider } from './google/places-provider';

/**
 * Prioridade da capa, da melhor para a pior. É uma regra de produto: foto da
 * noma sempre ganha do Google, porque é o acervo que o produto quer construir.
 * Assim que alguém manda uma foto própria, ela substitui a do Google sozinha.
 */
const COVER_PRIORITY: PlaceImageSource[] = ['noma_user', 'noma_admin', 'google_places'];

/** Tamanho pedido ao Google: capa de card, não pôster. */
export const CARD_PHOTO_WIDTH = 640;
/** Página do lugar — a foto ocupa a largura da tela em telas retina. */
export const DETAIL_PHOTO_WIDTH = 1200;

/** Margem antes do vencimento para já pedir uma URL nova. */
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

@Injectable()
export class PlaceImagesService {
  private readonly logger = new Logger(PlaceImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PLACES_PROVIDER) private readonly provider: PlacesProvider,
  ) {}

  // --------------------------------------------------------------------------
  // Leitura
  // --------------------------------------------------------------------------

  /**
   * A foto que deve aparecer para este lugar — ou `null` quando ainda não
   * existe nenhuma de verdade e o app precisa desenhar o fallback.
   *
   * Nunca inventa imagem: um lugar sem foto devolve `null` e é o componente
   * `RestaurantImage` do app que mostra a marca d'água da noma. Mostrar a foto
   * de outro restaurante seria mentir sobre o lugar.
   */
  async resolveCover(place: Place): Promise<{
    url: string | null;
    source: CoverImageType;
    attributionText?: string;
    attributionUri?: string;
  }> {
    const images = await this.prisma.placeImage.findMany({ where: { placeId: place.id } });
    const best = pickCover(images);

    if (best) {
      const url = await this.servableUrl(best);
      if (url) {
        return {
          url,
          source: best.source as unknown as CoverImageType,
          attributionText: best.attributionText ?? undefined,
          attributionUri: best.attributionUri ?? undefined,
        };
      }
    }

    // Catálogo legado (OSM/Foursquare) ainda guarda a capa direto no lugar.
    if (place.coverImageUrl) return { url: place.coverImageUrl, source: 'noma_admin' };
    return { url: null, source: 'fallback' };
  }

  /**
   * URL servível de uma foto. Para o Google, a URL de mídia vence; quando isso
   * acontece pedimos outra pelo recurso da foto, que é estável.
   */
  async servableUrl(image: PlaceImage): Promise<string | null> {
    const fresh =
      !!image.imageUrl &&
      (!image.imageUrlExpiresAt ||
        image.imageUrlExpiresAt.getTime() - REFRESH_MARGIN_MS > Date.now());
    if (fresh) return image.imageUrl;

    if (!image.googlePhotoResource) return image.imageUrl;

    // Renovar a URL é melhor-esforço: se o Google não responde agora, a URL
    // vencida ainda costuma carregar por um tempo, e mesmo que não carregue o
    // `RestaurantImage` cai no fallback. Nada disso justifica derrubar a
    // página do lugar.
    const photo = await this.provider
      .getPlacePhoto(image.googlePhotoResource, { maxWidthPx: CARD_PHOTO_WIDTH })
      .catch((error) => {
        this.logger.warn(`Não renovei a foto de ${image.placeId}: ${(error as Error).message}`);
        return null;
      });
    if (!photo) return image.imageUrl;

    await this.prisma.placeImage.update({
      where: { id: image.id },
      data: { imageUrl: photo.url, imageUrlExpiresAt: photo.expiresAt },
    });
    return photo.url;
  }

  // --------------------------------------------------------------------------
  // Escrita
  // --------------------------------------------------------------------------

  /**
   * Registra a primeira foto do Google de um lugar, se ele ainda não tem foto
   * real. Só a primeira: um card precisa de uma capa, não de um álbum — e cada
   * foto a mais é uma chamada de Place Photos a mais.
   */
  async attachGoogleCover(
    placeId: string,
    photo: {
      resource: string;
      width?: number;
      height?: number;
      attributionText?: string;
      attributionUri?: string;
    },
    options: { maxWidthPx?: number } = {},
  ): Promise<PlaceImage | null> {
    const media = await this.provider.getPlacePhoto(photo.resource, {
      maxWidthPx: options.maxWidthPx ?? CARD_PHOTO_WIDTH,
    });
    if (!media) return null;

    const image = await this.prisma.placeImage.upsert({
      where: { placeId_googlePhotoResource: { placeId, googlePhotoResource: photo.resource } },
      create: {
        placeId,
        source: 'google_places',
        googlePhotoResource: photo.resource,
        imageUrl: media.url,
        imageUrlExpiresAt: media.expiresAt,
        width: photo.width,
        height: photo.height,
        attributionText: photo.attributionText,
        attributionUri: photo.attributionUri,
      },
      update: { imageUrl: media.url, imageUrlExpiresAt: media.expiresAt },
    });

    await this.recomputeCover(placeId);
    return image;
  }

  /**
   * Fotos que vieram de uma review. Entram como `noma_user` e, por prioridade,
   * passam na frente da foto do Google na próxima recomputação da capa.
   */
  async addUserPhotos(placeId: string, urls: string[]): Promise<void> {
    const clean = urls.map((u) => u.trim()).filter(Boolean);
    if (clean.length === 0) return;

    const existing = await this.prisma.placeImage.findMany({
      where: { placeId, source: 'noma_user' },
      select: { imageUrl: true },
    });
    const known = new Set(existing.map((i) => i.imageUrl));
    const novel = clean.filter((url) => !known.has(url));
    if (novel.length === 0) return;

    await this.prisma.placeImage.createMany({
      data: novel.map((url) => ({ placeId, source: 'noma_user' as const, imageUrl: url })),
    });
    await this.recomputeCover(placeId);
  }

  /** Marca uma foto específica como capa (painel administrativo). */
  async setCover(placeId: string, imageId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.placeImage.updateMany({ where: { placeId }, data: { isCover: false } }),
      this.prisma.placeImage.update({ where: { id: imageId }, data: { isCover: true } }),
    ]);
    await this.recomputeCover(placeId);
  }

  /**
   * Recalcula a capa do lugar e grava o resultado em `Place`.
   *
   * O valor fica desnormalizado em `coverImageUrl`/`coverImageType` porque toda
   * listagem precisa dele: resolver imagem por lugar em cada card seria uma
   * consulta por item. `coverImageType = fallback` é o que põe o lugar na fila
   * de enriquecimento.
   */
  async recomputeCover(placeId: string): Promise<void> {
    const [place, images] = await Promise.all([
      this.prisma.place.findUnique({ where: { id: placeId } }),
      this.prisma.placeImage.findMany({ where: { placeId } }),
    ]);
    if (!place) return;

    const best = pickCover(images);
    if (best?.imageUrl) {
      await this.prisma.place.update({
        where: { id: placeId },
        data: {
          coverImageUrl: best.imageUrl,
          coverImageType: best.source as unknown as CoverImageType,
          coverImageId: best.id,
        },
      });
      return;
    }

    // Sem PlaceImage utilizável: sobra o que o catálogo legado já tinha.
    const hasLegacy = !!place.coverImageUrl;
    await this.prisma.place.update({
      where: { id: placeId },
      data: {
        coverImageType: hasLegacy ? 'noma_admin' : 'fallback',
        coverImageId: null,
      },
    });
  }
}

/**
 * A melhor foto disponível: a marcada como capa vence; senão, a de melhor
 * procedência; empatando, a mais recente.
 */
export function pickCover(images: PlaceImage[]): PlaceImage | null {
  const usable = images.filter((i) => i.imageUrl || i.googlePhotoResource);
  if (usable.length === 0) return null;

  const marked = usable.find((i) => i.isCover);
  if (marked) return marked;

  return [...usable].sort((a, b) => {
    const bySource =
      COVER_PRIORITY.indexOf(a.source) - COVER_PRIORITY.indexOf(b.source);
    if (bySource !== 0) return bySource;
    return b.createdAt.getTime() - a.createdAt.getTime();
  })[0];
}
