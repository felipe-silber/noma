import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, SavedListType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';

@Injectable()
export class SavedPlacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
  ) {}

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
