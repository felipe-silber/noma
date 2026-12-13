import { Module } from '@nestjs/common';
import { ListsService } from './lists.service';
import { ListsController } from './lists.controller';
import { PlacesModule } from '../places/places.module';
import { ModerationModule } from '../moderation/moderation.module';

@Module({
  imports: [ModerationModule, PlacesModule],
  controllers: [ListsController],
  providers: [ListsService],
})
export class ListsModule {}
