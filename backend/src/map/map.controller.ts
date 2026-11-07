import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MapService } from './map.service';
import { MapQueryDto } from './dto/map-query.dto';
import { Public } from '../common/decorators/public.decorator';
import { OptionalFirebaseAuthGuard } from '../auth/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('map')
@Controller('map')
export class MapController {
  constructor(private readonly mapService: MapService) {}

  @Get('places')
  @Public()
  @UseGuards(OptionalFirebaseAuthGuard)
  @ApiOperation({ summary: 'Pins para o mapa' })
  places(@Query() dto: MapQueryDto, @CurrentUser('userId') viewerId?: string) {
    return this.mapService.getPins(dto, viewerId);
  }
}
