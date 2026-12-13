import { Injectable } from '@nestjs/common';
import { CoverImageType, Place, PlaceImage, PlaceImageSource } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Prioridade da capa, da melhor para a pior.
 *
 * Só existe foto da noma aqui. Foto do Google não é gravada (ver
 * `google/photo-policy.ts`): ela é resolvida ao vivo na página do lugar e
 * nunca entra nesta tabela. Por isso `PlaceImage` é, por construção, o acervo
 * próprio — e é ele que faz a dependência do Google cair com o tempo.
 */
const COVER_PRIORITY: PlaceImageSource[] = ['noma_user', 'noma_admin'];

@Injectable()
export class PlaceImagesService {
  constructor(private readonly prisma: PrismaService) {}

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

    if (best?.imageUrl) {
      return {
        url: best.imageUrl,
        source: best.source as unknown as CoverImageType,
        attributionText: best.attributionText ?? undefined,
        attributionUri: best.attributionUri ?? undefined,
      };
    }

    // Catálogo legado (OSM/Foursquare) ainda guarda a capa direto no lugar.
    if (place.coverImageUrl) return { url: place.coverImageUrl, source: 'noma_admin' };
    return { url: null, source: 'fallback' };
  }

  // --------------------------------------------------------------------------
  // Escrita
  // --------------------------------------------------------------------------

  /**
   * Fotos que vieram de uma review. Entram como `noma_user` e viram a capa na
   * recomputação seguinte — é por aqui que o acervo próprio cresce e o lugar
   * deixa de precisar do Google.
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
   * consulta por item. `coverImageType = fallback` significa "nenhuma foto
   * própria ainda" — é o que faz o app desenhar a marca d'água e o que libera
   * a foto ao vivo do Google na página do lugar.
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
  const usable = images.filter((i) => i.imageUrl);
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
