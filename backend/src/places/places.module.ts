import { Module } from '@nestjs/common';
import { PlacesService } from './places.service';
import { PlacesController } from './places.controller';
import { PlaceSearchService } from './place-search.service';
import { PlaceImagesService } from './place-images.service';
import { PlaceEnrichmentService } from './place-enrichment.service';
import { PlacesAdminService } from './places-admin.service';
import { GooglePlacesProvider } from './google/google-places.provider';
import { PLACES_PROVIDER } from './google/places-provider';
import { PlacesTelemetryService } from './google/places-telemetry.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [PlacesController],
  providers: [
    PlacesService,
    PlaceSearchService,
    PlaceImagesService,
    PlaceEnrichmentService,
    PlacesAdminService,
    PlacesTelemetryService,
    // O resto da aplicação injeta a interface, nunca a classe do Google —
    // trocar de provedor (ou desligá-lo) é mexer só nesta linha.
    { provide: PLACES_PROVIDER, useClass: GooglePlacesProvider },
  ],
  exports: [PlacesService, PlaceSearchService, PlaceImagesService, PlaceEnrichmentService],
})
export class PlacesModule {}
