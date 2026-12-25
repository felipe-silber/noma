import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListsService } from './lists.service';
import {
  AddListPlaceDto,
  CreateListDto,
  ReorderListDto,
  SearchListsDto,
  UpdateListDto,
} from './dto/list.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';

@ApiTags('lists')
@Controller('lists')
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cria uma lista' })
  create(@CurrentUser('userId') userId: string, @Body() dto: CreateListDto) {
    return this.listsService.create(userId, dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listas do usuário autenticado' })
  findMine(@CurrentUser('userId') userId: string) {
    return this.listsService.findMine(userId);
  }

  @Get('saved')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listas que o usuário salvou' })
  findSaved(@CurrentUser('userId') userId: string) {
    return this.listsService.listSaved(userId);
  }

  @Get('user/:userId')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Listas públicas de um usuário (perfil público)' })
  findPublicByUser(@Param('userId') userId: string, @CurrentUser('userId') viewerId?: string) {
    return this.listsService.findPublicByUser(userId, viewerId);
  }

  @Post(':id/save')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Salva/remove a lista dos salvos' })
  toggleSaved(@CurrentUser('userId') userId: string, @Param('id') id: string) {
    return this.listsService.toggleSaved(userId, id);
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Curte a lista' })
  like(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.listsService.like(id, userId);
  }

  @Delete(':id/like')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a curtida da lista' })
  unlike(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.listsService.unlike(id, userId);
  }

  // Antes de ':id', senão "friends" seria lido como id.
  @Get('friends')
  @ApiOperation({ summary: 'Listas públicas de quem eu sigo, as mais novas primeiro' })
  friends(@Query() pagination: PaginationDto, @CurrentUser('userId') userId: string) {
    return this.listsService.friendsLists(userId, pagination);
  }

  @Get('recommended')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Coleções recomendadas (listas públicas)' })
  recommended(@Query() pagination: PaginationDto, @CurrentUser('userId') userId?: string) {
    return this.listsService.recommended(userId, pagination);
  }

  // Antes de ':id', senão "search" seria lido como id.
  @Get('search')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Busca listas públicas por título' })
  search(@Query() query: SearchListsDto, @CurrentUser('userId') viewerId?: string) {
    return this.listsService.search(query.q ?? '', query, viewerId);
  }

  @Get(':id')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Detalhes de uma lista' })
  findOne(@Param('id') id: string, @CurrentUser('userId') viewerId?: string) {
    return this.listsService.findOne(id, viewerId);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edita uma lista' })
  update(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateListDto,
  ) {
    return this.listsService.update(id, userId, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Exclui uma lista' })
  remove(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.listsService.remove(id, userId);
  }

  @Post(':id/places')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Adiciona um lugar à lista' })
  addPlace(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: AddListPlaceDto,
  ) {
    return this.listsService.addPlace(id, userId, dto);
  }

  @Patch(':id/places/reorder')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reordena os lugares da lista' })
  reorder(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReorderListDto,
  ) {
    return this.listsService.reorder(id, userId, dto);
  }

  @Delete(':id/places/:placeId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove um lugar da lista' })
  removePlace(
    @Param('id') id: string,
    @Param('placeId') placeId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.listsService.removePlace(id, userId, placeId);
  }
}
