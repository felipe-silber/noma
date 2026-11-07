import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { haversineKm, PlacesService } from '../places/places.service';
import { mapPlace } from '../common/serializers';
import { MapQueryDto } from './dto/map-query.dto';
import { showcaseWhere } from '../places/showcase';

/** Caixa de latitude/longitude que contém um círculo de `radiusKm`. */
function boundingBox(latitude: number, longitude: number, radiusKm: number): Prisma.PlaceWhereInput {
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.01));
  return {
    latitude: { gte: latitude - dLat, lte: latitude + dLat },
    longitude: { gte: longitude - dLng, lte: longitude + dLng },
  };
}

@Injectable()
export class MapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
  ) {}

  /**
   * Lugares para o mapa e para a busca do Explorar.
   *
   * Diferente de `/places`, esta rota não é paginada — o mapa precisa de todos
   * os pins da região de uma vez. Devolve o `Place` completo (mesmo formato de
   * `/places`) para as telas mostrarem cozinha, bairro e preço sem uma segunda
   * requisição. Quando vem coordenada, ordena do mais perto para o mais longe.
   */
  async getPins(dto: MapQueryDto, viewerId?: string) {
    const where: Prisma.PlaceWhereInput = {};
    if (dto.category) where.category = dto.category as Prisma.PlaceWhereInput['category'];
    // Mapa e home são vitrine: só lugares confiáveis (veja places/showcase.ts).
    where.AND = [showcaseWhere()];

    let places;
    const hasOrigin = dto.latitude != null && dto.longitude != null;
    if (hasOrigin) {
      // Pré-filtra no banco pela caixa que contém o raio: com dezenas de milhares
      // de lugares, trazer a tabela inteira para filtrar em memória não escala.
      Object.assign(where, boundingBox(dto.latitude!, dto.longitude!, dto.radius));
      const candidates = await this.prisma.place.findMany({ where });
      places = candidates
        .map((p) => ({
          place: p,
          distance: haversineKm(dto.latitude!, dto.longitude!, p.latitude, p.longitude),
        }))
        .filter((entry) => entry.distance <= dto.radius)
        .sort((a, b) => a.distance - b.distance)
        .map((entry) => entry.place);
    } else {
      places = await this.prisma.place.findMany({
        where,
        orderBy: [
          { averageOverallRating: 'desc' },
          { sourceConfidence: { sort: 'desc', nulls: 'last' } },
        ],
        // O filtro de amigos precisa olhar todos antes de cortar.
        take: dto.friendsVisited ? undefined : dto.limit,
      });
    }

    // Os agregados de amigos só são calculados para o que vai ser devolvido.
    if (!dto.friendsVisited) places = places.slice(0, dto.limit);
    const friends = await this.placesService.buildFriendAggregates(
      places.map((p) => p.id),
      viewerId,
    );
    if (dto.friendsVisited) {
      places = places
        .filter((p) => (friends.get(p.id)?.friendsVisitedIds?.length ?? 0) > 0)
        .slice(0, dto.limit);
    }

    return places.map((p) => mapPlace(p, friends.get(p.id)));
  }
}
