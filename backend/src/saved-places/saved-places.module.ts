import { Module } from '@nestjs/common';
import { SavedPlacesService } from './saved-places.service';
import { SavedPlacesController } from './saved-places.controller';
import { PlacesModule } from '../places/places.module';
import { ModerationModule } from '../moderation/moderation.module';

@Module({
  imports: [PlacesModule, ModerationModule],
  controllers: [SavedPlacesController],
  providers: [SavedPlacesService],
})
export class SavedPlacesModule {}
