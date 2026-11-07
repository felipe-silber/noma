import { Module } from '@nestjs/common';
import { RankingsService } from './rankings.service';
import { RankingsController } from './rankings.controller';
import { PlacesModule } from '../places/places.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [PlacesModule, UsersModule],
  controllers: [RankingsController],
  providers: [RankingsService],
})
export class RankingsModule {}
