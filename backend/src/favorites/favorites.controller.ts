import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('favorites')
@ApiBearerAuth()
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista os favoritos do usuário' })
  list(@CurrentUser('userId') userId: string) {
    return this.favoritesService.list(userId);
  }

  // Dois segmentos: não colide com as rotas ':placeId' (que são POST/DELETE).
  @Get('user/:userId')
  @Public()
  @ApiOperation({ summary: 'Favoritos de um usuário (perfil público)' })
  byUser(@Param('userId') userId: string) {
    return this.favoritesService.list(userId);
  }

  @Post(':placeId')
  @ApiOperation({ summary: 'Favoritar um lugar' })
  add(@CurrentUser('userId') userId: string, @Param('placeId') placeId: string) {
    return this.favoritesService.add(userId, placeId);
  }

  @Delete(':placeId')
  @ApiOperation({ summary: 'Remover favorito' })
  remove(@CurrentUser('userId') userId: string, @Param('placeId') placeId: string) {
    return this.favoritesService.remove(userId, placeId);
  }
}
