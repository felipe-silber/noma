import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cria uma review' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(userId, dto);
  }

  @Get('feed')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Feed de reviews dos amigos' })
  feed(@Query() pagination: PaginationDto, @CurrentUser('userId') userId: string) {
    return this.reviewsService.feed(userId, pagination.page, pagination.limit);
  }

  @Get('user/:userId')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Reviews de um usuário' })
  byUser(
    @Param('userId') userId: string,
    @Query() pagination: PaginationDto,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.reviewsService.byUser(userId, viewerId, pagination.page, pagination.limit);
  }

  @Get(':id')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Detalhes de uma review' })
  findOne(@Param('id') id: string, @CurrentUser('userId') viewerId?: string) {
    return this.reviewsService.findOne(id, viewerId);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edita uma review' })
  update(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, userId, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Exclui uma review' })
  remove(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.reviewsService.remove(id, userId);
  }

  @Post(':id/like')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Curtir uma review' })
  like(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.reviewsService.like(id, userId);
  }

  @Delete(':id/like')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Descurtir uma review' })
  unlike(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.reviewsService.unlike(id, userId);
  }
}
