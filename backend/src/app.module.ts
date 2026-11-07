import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { FirebaseAuthGuard } from './auth/guards/firebase-auth.guard';
import { FirebaseModule } from './firebase/firebase.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PlacesModule } from './places/places.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ListsModule } from './lists/lists.module';
import { FavoritesModule } from './favorites/favorites.module';
import { SavedPlacesModule } from './saved-places/saved-places.module';
import { RankingsModule } from './rankings/rankings.module';
import { StatsModule } from './stats/stats.module';
import { AchievementsModule } from './achievements/achievements.module';
import { CategoriesModule } from './categories/categories.module';
import { MapModule } from './map/map.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    FirebaseModule,
    AuthModule,
    UsersModule,
    PlacesModule,
    ReviewsModule,
    ListsModule,
    FavoritesModule,
    SavedPlacesModule,
    RankingsModule,
    StatsModule,
    AchievementsModule,
    CategoriesModule,
    MapModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: FirebaseAuthGuard,
    },
  ],
})
export class AppModule {}
