import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { mapReview } from '../common/serializers';
import { recomputePlaceAggregates } from '../places/place-aggregates';
import { PlaceImagesService } from '../places/place-images.service';
import { AchievementsService } from '../achievements/achievements.service';
import { UsersService } from '../users/users.service';
import { buildPaginatedResult } from '../common/dto/pagination.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ModerationService } from '../moderation/moderation.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly achievementsService: AchievementsService,
    private readonly usersService: UsersService,
    private readonly placeImages: PlaceImagesService,
    private readonly moderation: ModerationService,
  ) {}

  /** Feed de reviews dos amigos (quem o usuário segue). */
  async feed(viewerId: string, page: number, limit: number) {
    const followingIds = await this.usersService.getFollowingIds(viewerId);
    if (followingIds.length === 0) return buildPaginatedResult([], 0, page, limit);
    return this.list({ userId: { in: followingIds } }, viewerId, page, limit);
  }

  /** Reviews de um usuário específico. */
  async byUser(userId: string, viewerId: string | undefined, page: number, limit: number) {
    return this.list({ userId }, viewerId, page, limit);
  }

  private async list(
    filter: Prisma.ReviewWhereInput,
    viewerId: string | undefined,
    page: number,
    limit: number,
  ) {
    // Quem bloqueou ou foi bloqueado some de toda listagem de avaliações.
    const hidden = await this.moderation.hiddenUserIds(viewerId);
    const where: Prisma.ReviewWhereInput = hidden.length
      ? { AND: [filter, { userId: { notIn: hidden } }] }
      : filter;
    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: {
          user: true,
          place: true,
          _count: { select: { likes: true } },
          likes: { where: { userId: viewerId ?? '__none__' }, select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);
    const data = reviews.map((r) => mapReview({ ...r, likedByMe: r.likes.length > 0 }));
    return buildPaginatedResult(data, total, page, limit);
  }

  async create(userId: string, dto: CreateReviewDto) {
    const place = await this.prisma.place.findUnique({ where: { id: dto.placeId } });
    if (!place) throw new NotFoundException('Lugar não encontrado');

    const review = await this.prisma.review.create({
      data: {
        userId,
        placeId: dto.placeId,
        overallRating: dto.overallRating,
        foodRating: dto.foodRating,
        serviceRating: dto.serviceRating,
        atmosphereRating: dto.atmosphereRating,
        pricePerPerson: dto.pricePerPerson ?? 0,
        reviewText: dto.reviewText,
        visitDate: new Date(dto.visitDate),
        companions: (dto.companions ?? []) as unknown as Prisma.InputJsonValue,
        photos: dto.photos ?? [],
        tiktokUrl: dto.tiktokUrl,
        amenities: dto.amenities ?? [],
      },
    });

    await recomputePlaceAggregates(this.prisma, dto.placeId);
    // Foto de usuário tem prioridade sobre a do Google: um lugar que nasceu
    // com imagem emprestada passa a mostrar a foto de quem esteve lá.
    await this.placeImages.addUserPhotos(dto.placeId, dto.photos ?? []);
    await this.achievementsService.recompute(userId);
    return this.findOne(review.id, userId);
  }

  async findOne(id: string, viewerId?: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        user: true,
        place: true,
        _count: { select: { likes: true } },
        likes: { where: { userId: viewerId ?? '__none__' }, select: { id: true } },
      },
    });
    if (!review) throw new NotFoundException('Review não encontrada');
    // Avaliação de quem está bloqueado responde como inexistente: confirmar
    // que ela existe já diria a quem foi bloqueado que o bloqueio aconteceu.
    if (await this.moderation.isHidden(viewerId, review.userId)) {
      throw new NotFoundException('Review não encontrada');
    }
    return mapReview({ ...review, likedByMe: review.likes.length > 0 });
  }

  async update(id: string, userId: string, dto: UpdateReviewDto) {
    const review = await this.assertOwner(id, userId);

    await this.prisma.review.update({
      where: { id },
      data: {
        overallRating: dto.overallRating,
        foodRating: dto.foodRating,
        serviceRating: dto.serviceRating,
        atmosphereRating: dto.atmosphereRating,
        pricePerPerson: dto.pricePerPerson,
        reviewText: dto.reviewText,
        visitDate: dto.visitDate ? new Date(dto.visitDate) : undefined,
        companions: dto.companions
          ? (dto.companions as unknown as Prisma.InputJsonValue)
          : undefined,
        photos: dto.photos,
        // `null` limpa o link; `undefined` deixa como está. Sem essa
        // distinção não haveria como REMOVER um vídeo já associado.
        tiktokUrl: dto.tiktokUrl === '' ? null : dto.tiktokUrl,
        amenities: dto.amenities,
      },
    });

    await recomputePlaceAggregates(this.prisma, review.placeId);
    await this.placeImages.addUserPhotos(review.placeId, dto.photos ?? []);
    return this.findOne(id, userId);
  }

  async remove(id: string, userId: string) {
    const review = await this.assertOwner(id, userId);
    await this.prisma.review.delete({ where: { id } });
    await recomputePlaceAggregates(this.prisma, review.placeId);
    return { deleted: true };
  }

  async like(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review não encontrada');

    await this.prisma.reviewLike.upsert({
      where: { reviewId_userId: { reviewId: id, userId } },
      create: { reviewId: id, userId },
      update: {},
    });
    await this.syncLikesCount(id);
    return this.findOne(id, userId);
  }

  async unlike(id: string, userId: string) {
    await this.prisma.reviewLike.deleteMany({ where: { reviewId: id, userId } });
    await this.syncLikesCount(id);
    return this.findOne(id, userId);
  }

  private async syncLikesCount(reviewId: string) {
    const likesCount = await this.prisma.reviewLike.count({ where: { reviewId } });
    await this.prisma.review.update({ where: { id: reviewId }, data: { likesCount } });
  }

  private async assertOwner(id: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Review não encontrada');
    if (review.userId !== userId) {
      throw new ForbiddenException('Você só pode alterar suas próprias reviews');
    }
    return review;
  }
}
