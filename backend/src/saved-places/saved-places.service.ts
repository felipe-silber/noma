import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, SavedListType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { ModerationService } from '../moderation/moderation.service';
import { mapUser } from '../common/serializers';
import { buildPaginatedResult, PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class SavedPlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
    private readonly moderation: ModerationService,
  ) {}

  /**
   * Lugares que quem a pessoa segue salvou ("[Amigo] salvou [Lugar]" na
   * Atividade dos amigos da Home). Só "quero ir" e favoritos — "visitado" já
   * aparece como avaliação. Respeita bloqueios nos dois sentidos.
   */
  async friendsFeed(userId: string, pagination: PaginationDto) {
    const [follows, hidden] = await Promise.all([
      this.prisma.userFollow.findMany({ where: { followerId: userId }, select: { followingId: true } }),
      this.moderation.hiddenUserIds(userId),
    ]);
    const hiddenSet = new Set(hidden);
    const friendIds = follows.map((f) => f.followingId).filter((id) => !hiddenSet.has(id));
    if (friendIds.length === 0) return buildPaginatedResult([], 0, pagination.page, pagination.limit);

    const where: Prisma.SavedPlaceWhereInput = {
      userId: { in: friendIds },
      listType: { in: [SavedListType.want_to_go, SavedListType.favorites] },
      place: { hiddenReason: null },
    };
    const [rows, total] = await Promise.all([
      this.prisma.savedPlace.findMany({
        where,
        include: { place: true, user: true },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.savedPlace.count({ where }),
    ]);
    const placesById = new Map(
      (await this.placesService.enrich(rows.map((r) => r.place), userId)).map((p) => [p.id as string, p]),
    );
    const data = rows.map((r) => ({
      id: r.id,
      user: mapUser(r.user),
      place: placesById.get(r.placeId),
      listType: r.listType,
      createdAt: r.createdAt.toISOString(),
    }));
    return buildPaginatedResult(data, total, pagination.page, pagination.limit);
  }

  async list(userId: string, listType?: SavedListType) {
    const where: Prisma.SavedPlaceWhereInput = { userId };
    if (listType) where.listType = listType;

    const rows = await this.prisma.savedPlace.findMany({
      where,
      include: { place: true },
      orderBy: { createdAt: 'desc' },
    });

    const placesById = new Map(
      (await this.placesService.enrich(rows.map((r) => r.place), userId)).map((p) => [
        p.id as string,
        p,
      ]),
    );

    return rows.map((r) => ({
      placeId: r.placeId,
      listType: r.listType,
      savedAt: r.createdAt.toISOString().slice(0, 10),
      place: placesById.get(r.placeId),
    }));
  }

  async save(userId: string, placeId: string, listType: SavedListType = SavedListType.want_to_go) {
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place) throw new NotFoundException('Lugar não encontrado');

    await this.prisma.savedPlace.upsert({
      where: { userId_placeId: { userId, placeId } },
      create: { userId, placeId, listType },
      update: { listType },
    });
    return { saved: true, listType };
  }

  async remove(userId: string, placeId: string) {
    await this.prisma.savedPlace.deleteMany({ where: { userId, placeId } });
    return { saved: false };
  }
}
