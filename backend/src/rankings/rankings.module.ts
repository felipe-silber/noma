import { Module } from '@nestjs/common';
import { RankingsService } from './rankings.service';
import { RankingsController } from './rankings.controller';
import { PlacesModule } from '../places/places.module';
import { UsersModule } from '../users/users.module';
import { ModerationModule } from '../moderation/moderation.module';
import { RankingBoardService } from './ranking-board.service';

@Module({
  imports: [PlacesModule, UsersModule, ModerationModule],
  controllers: [RankingsController],
  providers: [RankingsService, RankingBoardService],
})
export class RankingsModule {}
