import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';

/** A seção de favoritos do perfil tem quatro espaços. */
export const MAX_FAVORITES = 4;

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
  ) {}

  async list(userId: string) {
    const rows = await this.prisma.favoritePlace.findMany({
      where: { userId },
      include: { place: true },
      orderBy: { createdAt: 'desc' },
    });
    return this.placesService.enrich(rows.map((r) => r.place), userId);
  }

  async add(userId: string, placeId: string) {
    const place = await this.prisma.place.findUnique({ where: { id: placeId } });
    if (!place) throw new NotFoundException('Lugar não encontrado');

    const existing = await this.prisma.favoritePlace.findUnique({
      where: { userId_placeId: { userId, placeId } },
    });
    if (existing) return { favorite: true };

    const count = await this.prisma.favoritePlace.count({ where: { userId } });
    if (count >= MAX_FAVORITES) {
      throw new BadRequestException(`Você pode ter no máximo ${MAX_FAVORITES} favoritos`);
    }

    await this.prisma.favoritePlace.create({ data: { userId, placeId } });
    return { favorite: true };
  }

  async remove(userId: string, placeId: string) {
    await this.prisma.favoritePlace.deleteMany({ where: { userId, placeId } });
    return { favorite: false };
  }
}
