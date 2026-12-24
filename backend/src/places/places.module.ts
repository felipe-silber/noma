import { Module } from '@nestjs/common';
import { PlacesService } from './places.service';
import { PlacesController } from './places.controller';
import { PlaceSearchService } from './place-search.service';
import { PlaceImagesModule } from './place-images.module';
import { PlaceEnrichmentService } from './place-enrichment.service';
import { GooglePlaceLiveService } from './google/google-live.service';
import { PlacesAdminService } from './places-admin.service';
import { PlaceHighlightsService } from './place-highlights.service';
import { GooglePlacesProvider } from './google/google-places.provider';
import { PLACES_PROVIDER } from './google/places-provider';
import { PlacesTelemetryService } from './google/places-telemetry.service';
import { UsersModule } from '../users/users.module';
import { ModerationModule } from '../moderation/moderation.module';

@Module({
  imports: [ModerationModule, UsersModule, PlaceImagesModule],
  controllers: [PlacesController],
  providers: [
    PlacesService,
    PlaceSearchService,
    PlaceEnrichmentService,
    GooglePlaceLiveService,
    PlacesAdminService,
    PlaceHighlightsService,
    PlacesTelemetryService,
    // O resto da aplicação injeta a interface, nunca a classe do Google —
    // trocar de provedor (ou desligá-lo) é mexer só nesta linha.
    { provide: PLACES_PROVIDER, useClass: GooglePlacesProvider },
  ],
  exports: [PlacesService, PlaceSearchService, PlaceImagesModule, PlaceEnrichmentService],
})
export class PlacesModule {}
