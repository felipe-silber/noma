import { Module } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { AchievementsModule } from '../achievements/achievements.module';
import { UsersModule } from '../users/users.module';
import { PlacesModule } from '../places/places.module';
import { ModerationModule } from '../moderation/moderation.module';

@Module({
  imports: [ModerationModule, AchievementsModule, UsersModule, PlacesModule],
  controllers: [ReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
