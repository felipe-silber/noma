import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RankingsService } from './rankings.service';
import { RankingQueryDto } from './dto/ranking-query.dto';
import { RankingBoardDto } from './dto/ranking-board.dto';
import { RankingBoardService } from './ranking-board.service';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('rankings')
@Controller('rankings')
export class RankingsController {
  constructor(
    private readonly rankingsService: RankingsService,
    private readonly board: RankingBoardService,
  ) {}

  @Get('board')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Ranking de lugares, listas ou pessoas por métrica e período (Home e tela Ranking)' })
  getBoard(@Query() query: RankingBoardDto, @CurrentUser('userId') viewerId?: string) {
    return this.board.board(query, viewerId);
  }

  @Get()
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Rankings por cidade/bairro, restaurantes/bares/amigos' })
  getRanking(@Query() query: RankingQueryDto, @CurrentUser('userId') viewerId?: string) {
    return this.rankingsService.getRanking(query, viewerId);
  }

  @Get('categories/:categorySlug')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Ranking por categoria/cozinha' })
  byCategory(
    @Param('categorySlug') categorySlug: string,
    @Query() pagination: PaginationDto,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.rankingsService.byCategory(categorySlug, pagination, viewerId);
  }
}
