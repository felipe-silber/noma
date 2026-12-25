import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AddFavoritesDto, FavoriteCandidatesQueryDto, ReorderFavoritesDto } from './dto/favorites.dto';

@ApiTags('favorites')
@ApiBearerAuth()
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista os favoritos do usuário, na ordem do perfil' })
  list(@CurrentUser('userId') userId: string) {
    return this.favoritesService.list(userId);
  }

  @Get('candidates')
  @ApiOperation({ summary: 'Lugares que dá para favoritar: salvos, visitados, sugeridos ou busca' })
  candidates(@CurrentUser('userId') userId: string, @Query() query: FavoriteCandidatesQueryDto) {
    return this.favoritesService.candidates(userId, query.tab, query.q);
  }

  // Dois segmentos: não colide com as rotas ':placeId' (que são POST/DELETE).
  @Get('user/:userId')
  @Public()
  @ApiOperation({ summary: 'Favoritos de um usuário (perfil público), na ordem dele' })
  byUser(@Param('userId') userId: string) {
    return this.favoritesService.list(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Favoritar vários lugares de uma vez (no fim, na ordem recebida; até 6 no total)' })
  addMany(@CurrentUser('userId') userId: string, @Body() dto: AddFavoritesDto) {
    return this.favoritesService.addMany(userId, dto.placeIds);
  }

  @Put('order')
  @ApiOperation({ summary: 'Reordena: recebe todos os favoritos atuais na nova ordem' })
  reorder(@CurrentUser('userId') userId: string, @Body() dto: ReorderFavoritesDto) {
    return this.favoritesService.reorder(userId, dto.placeIds);
  }

  @Post(':placeId')
  @ApiOperation({ summary: 'Favoritar um lugar (no fim da lista)' })
  add(@CurrentUser('userId') userId: string, @Param('placeId') placeId: string) {
    return this.favoritesService.add(userId, placeId);
  }

  @Delete(':placeId')
  @ApiOperation({ summary: 'Remover favorito (recompacta as posições)' })
  remove(@CurrentUser('userId') userId: string, @Param('placeId') placeId: string) {
    return this.favoritesService.remove(userId, placeId);
  }
}
