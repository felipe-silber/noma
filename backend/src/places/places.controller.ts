import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlacesService } from './places.service';
import { PlaceSearchService } from './place-search.service';
import { PlacesUnavailableError } from './google/places-provider';
import { PlacesAdminService } from './places-admin.service';
import { PlaceHighlightsService } from './place-highlights.service';
import { NearbyPlacesDto, QueryPlacesDto, SearchPlacesDto } from './dto/query-places.dto';
import {
  DiscoverPlacesDto,
  ExternalAutocompleteDto,
  ResolveExternalPlaceDto,
} from './dto/external-places.dto';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreatePlaceReportDto } from './dto/create-place-report.dto';

@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(
    private readonly placesService: PlacesService,
    private readonly placeSearch: PlaceSearchService,
    private readonly admin: PlacesAdminService,
    private readonly highlightsService: PlaceHighlightsService,
  ) {}

  @Get()
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Lista lugares com filtros e paginação' })
  findAll(@Query() query: QueryPlacesDto, @CurrentUser('userId') viewerId?: string) {
    return this.placesService.findAll(query, viewerId);
  }

  // Antes de ':id', senão "google-photos" seria lido como id.
  @Get('google-photos')
  @Public()
  @ApiOperation({
    summary: 'Fotos do Google para os lugares de uma tela (sem mapa; nada é gravado)',
  })
  googlePhotos(@Query('ids') ids?: string) {
    const list = (ids ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => /^[a-z0-9_-]{8,64}$/i.test(id));
    return this.placesService.googlePhotos(list);
  }

  // Antes de ':id', senão "highlights" seria lido como id.
  @Get('highlights')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Destaques da semana (mais avaliado, novidade, em alta)' })
  highlights(@CurrentUser('userId') viewerId?: string) {
    return this.highlightsService.highlights(viewerId);
  }

  @Get('search')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Busca lugares por termo' })
  search(@Query() query: SearchPlacesDto, @CurrentUser('userId') viewerId?: string) {
    return this.placesService.search(query, viewerId);
  }

  @Get('nearby')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Lugares próximos por latitude/longitude' })
  nearby(@Query() dto: NearbyPlacesDto, @CurrentUser('userId') viewerId?: string) {
    return this.placesService.nearby(dto, viewerId);
  }

  /*
   * As três rotas abaixo são a descoberta de lugares. A ordem importa: elas
   * precisam ser declaradas antes de `:id`, senão "discover" vira um id.
   */

  @Get('discover')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({
    summary: 'Busca no catálogo da noma (sem Google)',
    description:
      'Busca tolerante a acento e a erro de digitação. Nunca chama a Places API — ' +
      'a resposta diz, em `hasEnoughLocalResults`, se vale oferecer "Ver mais lugares".',
  })
  discover(@Query() dto: DiscoverPlacesDto, @CurrentUser('userId') viewerId?: string) {
    return this.placeSearch.search(
      dto.q,
      { limit: dto.limit, latitude: dto.latitude, longitude: dto.longitude },
      viewerId,
    );
  }

  @Get('external/autocomplete')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Candidatos do Google (só sob demanda)',
    description:
      'Chamada apenas quando a pessoa pede mais resultados. Exige sessionToken, ' +
      'que precisa ser o mesmo durante toda a sessão de digitação.',
  })
  externalAutocomplete(@Query() dto: ExternalAutocompleteDto) {
    return this.placeSearch.searchExternal(dto.q, dto.sessionToken, {
      latitude: dto.latitude,
      longitude: dto.longitude,
      limit: dto.limit,
    });
  }

  @Post('external/resolve')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cria (ou reaproveita) o lugar da noma para um place_id do Google',
  })
  async resolveExternal(
    @Body() dto: ResolveExternalPlaceDto,
    @CurrentUser('userId') viewerId?: string,
  ) {
    let place: Record<string, unknown> | null;
    try {
      place = await this.placeSearch.resolveExternalPlace(
        dto.externalId,
        dto.sessionToken,
        viewerId,
      );
    } catch (error) {
      // "O Google não respondeu agora" não pode virar "esse lugar não existe":
      // a pessoa acabou de escolher um lugar que ela viu na tela. 503 deixa o
      // app pedir para tentar de novo em vez de fazer ela desistir.
      if (error instanceof PlacesUnavailableError) {
        throw new ServiceUnavailableException(
          'Não consegui falar com o provedor de lugares agora. Tente de novo em instantes.',
        );
      }
      throw error;
    }
    if (!place) throw new NotFoundException('Lugar não encontrado no provedor externo');
    return place;
  }

  @Get('admin/metrics')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consumo da Places API e cobertura de fotografia' })
  adminMetrics(@CurrentUser('userId') userId: string, @Query('days') days?: string) {
    this.admin.assertAdmin(userId);
    return this.admin.metrics(Number(days) || 30);
  }

  @Get('admin/missing-photo')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fila de lugares ainda sem fotografia real' })
  adminMissingPhoto(
    @CurrentUser('userId') userId: string,
    @Query() pagination: PaginationDto,
  ) {
    this.admin.assertAdmin(userId);
    return this.admin.missingPhoto(pagination.page, pagination.limit);
  }

  @Get(':id')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Detalhes de um lugar' })
  findOne(@Param('id') id: string, @CurrentUser('userId') viewerId?: string) {
    return this.placesService.findOne(id, viewerId);
  }

  @Get(':id/reviews')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Reviews de um lugar' })
  reviews(
    @Param('id') id: string,
    @Query() pagination: PaginationDto,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.placesService.listReviews(id, viewerId, pagination.page, pagination.limit);
  }

  @Post(':id/reports')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sugere uma correção ou avisa que o lugar fechou' })
  report(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePlaceReportDto,
  ) {
    return this.placesService.report(id, userId, dto);
  }

  @Get(':id/friends-reviews')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reviews de amigos para um lugar' })
  friendsReviews(
    @Param('id') id: string,
    @Query() pagination: PaginationDto,
    @CurrentUser('userId') viewerId: string,
  ) {
    return this.placesService.friendsReviews(id, viewerId, pagination.page, pagination.limit);
  }

  @Get(':id/friends-visited')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Amigos que visitaram o lugar' })
  friendsVisited(@Param('id') id: string, @CurrentUser('userId') viewerId: string) {
    return this.placesService.friendsVisited(id, viewerId);
  }
}
