import { Injectable, NotFoundException } from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlacesService } from '../places/places.service';
import { buildPaginatedResult, PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placesService: PlacesService,
  ) {}

  private map(category: Category): Record<string, unknown> {
    return {
      id: category.slug,
      slug: category.slug,
      label: category.name,
      name: category.name,
      emoji: category.emoji ?? '',
      image: category.imageUrl ?? '',
      cuisines: category.cuisines,
      categories: category.categories,
    };
  }

  /**
   * Categorias com pelo menos um lugar, da mais cheia para a mais vazia.
   * Esconder as vazias evita levar o usuário a uma tela sem nenhum resultado.
   */
  async findAll() {
    const categories = await this.prisma.category.findMany({ orderBy: { createdAt: 'asc' } });

    const withCounts = await Promise.all(
      categories.map(async (category) => ({
        category,
        placeCount: await this.prisma.place.count({ where: this.placesWhere(category) }),
      })),
    );

    return withCounts
      .filter((entry) => entry.placeCount > 0)
      .sort((a, b) => b.placeCount - a.placeCount)
      .map((entry) => ({ ...this.map(entry.category), placeCount: entry.placeCount }));
  }

  /** Filtro que liga uma categoria aos lugares (por cozinha ou por tipo). */
  private placesWhere(category: Category): Prisma.PlaceWhereInput {
    const or: Prisma.PlaceWhereInput[] = [];
    if (category.cuisines.length > 0) or.push({ cuisine: { hasSome: category.cuisines } });
    if (category.categories.length > 0) or.push({ category: { in: category.categories } });
    return or.length > 0 ? { OR: or } : {};
  }

  async findBySlug(slug: string, pagination: PaginationDto, viewerId?: string) {
    const category = await this.prisma.category.findUnique({ where: { slug } });
    if (!category) throw new NotFoundException('Categoria não encontrada');

    const where = this.placesWhere(category);

    const [places, total] = await Promise.all([
      this.prisma.place.findMany({
        where,
        orderBy: { averageOverallRating: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.place.count({ where }),
    ]);

    const data = await this.placesService.enrich(places, viewerId);
    return {
      category: this.map(category),
      places: buildPaginatedResult(data, total, pagination.page, pagination.limit),
    };
  }
}
