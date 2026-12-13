import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CoverImageType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesTelemetryService } from './google/places-telemetry.service';
import { GOOGLE_PHOTO_DISTRICTS } from './google/photo-policy';
import { buildPaginatedResult } from '../common/dto/pagination.dto';

/**
 * Painel de operação do catálogo: quanto a busca já resolve sozinha, quanta
 * foto é própria e quais lugares ainda estão sem imagem de verdade.
 *
 * Não há sistema de papéis no backend, então o acesso é por lista explícita de
 * ids em `ADMIN_USER_IDS`. Sem a variável configurada ninguém entra — é o
 * padrão seguro: um painel que mostra consumo e permite editar o catálogo não
 * pode cair no colo de qualquer conta autenticada.
 */
@Injectable()
export class PlacesAdminService {
  private readonly adminIds: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly telemetry: PlacesTelemetryService,
    config: ConfigService,
  ) {
    const raw = config.get<string>('ADMIN_USER_IDS') ?? '';
    this.adminIds = new Set(raw.split(',').map((id) => id.trim()).filter(Boolean));
  }

  assertAdmin(userId?: string): void {
    if (!userId || !this.adminIds.has(userId)) {
      throw new ForbiddenException('Acesso restrito à administração do catálogo');
    }
  }

  /**
   * Consumo da Places API, hit rate da busca local e cobertura de fotografia.
   *
   * `googlePhotoCoverage` não existe mais e não pode existir: foto do Google
   * não é gravada, então não há como contá-la no banco. O que mede a
   * dependência do Google é `photo_served` em `usage` — chamadas cobradas no
   * período —, e o que a derruba é `nomaPhotoCoverage` subir.
   */
  async metrics(days = 30) {
    const [usage, coverage, totalPlaces, linked, googlePhotoEligible] = await Promise.all([
      this.telemetry.summary(days),
      this.prisma.place.groupBy({ by: ['coverImageType'], _count: { _all: true } }),
      this.prisma.place.count(),
      this.prisma.place.count({ where: { googlePlaceId: { not: null } } }),
      // Lugares que, abertos hoje, geram uma chamada cobrada de Place Photos.
      this.prisma.place.count({
        where: {
          coverImageType: 'fallback',
          googlePlaceId: { not: null },
          district: { in: [...GOOGLE_PHOTO_DISTRICTS] },
        },
      }),
    ]);

    const byType = Object.fromEntries(
      coverage.map((row) => [row.coverImageType, row._count._all]),
    ) as Record<CoverImageType, number | undefined>;

    const share = (n: number | undefined) => (totalPlaces > 0 ? Number(((n ?? 0) / totalPlaces).toFixed(4)) : 0);
    const nomaPhotos = (byType.noma_user ?? 0) + (byType.noma_admin ?? 0);

    return {
      ...usage,
      photoCoverage: {
        totalPlaces,
        /**
         * Fração com foto PRÓPRIA. É o único número de cobertura que significa
         * algo durável — foto do Google não é acervo, é aluguel por exibição.
         */
        nomaPhotoCoverage: share(nomaPhotos),
        /** Meta: abaixo de 0,05, depois abaixo de 0,01. */
        fallbackRate: share(byType.fallback),
        byType,
      },
      coverage: {
        /** Vínculo com o Google é gratuito: isto deveria tender a 1. */
        placeIdLinkRate: share(linked),
        linkedPlaces: linked,
        /**
         * Quantos lugares ainda dependem do Google para ter foto. Cada foto de
         * usuário que entra na Zona Oeste tira um daqui — e da fatura.
         */
        googlePhotoEligible,
      },
    };
  }

  /**
   * Fila de enriquecimento: lugares que o app está desenhando com o fallback
   * da noma porque nenhuma foto real existe. É a lista de trabalho de quem
   * cuida do catálogo — e a métrica `fallbackRate` acima é o placar dela.
   */
  async missingPhoto(page = 1, limit = 50) {
    const where = { coverImageType: CoverImageType.fallback };
    const [places, total] = await Promise.all([
      this.prisma.place.findMany({
        where,
        // Lugar com review é o que mais incomoda sem foto: aparece primeiro.
        orderBy: [{ totalReviews: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          name: true,
          category: true,
          neighborhood: true,
          city: true,
          googlePlaceId: true,
          totalReviews: true,
          createdAt: true,
        },
      }),
      this.prisma.place.count({ where }),
    ]);
    return buildPaginatedResult(places, total, page, limit);
  }
}
