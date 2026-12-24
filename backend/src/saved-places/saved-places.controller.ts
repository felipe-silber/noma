import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SavedPlacesService } from './saved-places.service';
import { QuerySavedDto, SavePlaceDto } from './dto/save-place.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('saved-places')
@ApiBearerAuth()
@Controller('saved-places')
export class SavedPlacesController {
  constructor(private readonly savedPlacesService: SavedPlacesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista lugares salvos do usuário' })
  list(@CurrentUser('userId') userId: string, @Query() query: QuerySavedDto) {
    return this.savedPlacesService.list(userId, query.listType);
  }

  @Get('friends-feed')
  @ApiOperation({ summary: 'Lugares salvos recentemente por quem o usuário segue' })
  friendsFeed(@CurrentUser('userId') userId: string, @Query() pagination: PaginationDto) {
    return this.savedPlacesService.friendsFeed(userId, pagination);
  }

  @Post(':placeId')
  @ApiOperation({ summary: 'Salvar um lugar' })
  save(
    @CurrentUser('userId') userId: string,
    @Param('placeId') placeId: string,
    @Body() dto: SavePlaceDto,
  ) {
    return this.savedPlacesService.save(userId, placeId, dto.listType);
  }

  @Delete(':placeId')
  @ApiOperation({ summary: 'Remover lugar salvo' })
  remove(@CurrentUser('userId') userId: string, @Param('placeId') placeId: string) {
    return this.savedPlacesService.remove(userId, placeId);
  }
}
