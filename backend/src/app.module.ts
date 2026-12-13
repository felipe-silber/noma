import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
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
import { ModerationModule } from './moderation/moderation.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    /*
     * Teto por cliente.
     *
     * O orçamento diário do Google (`GOOGLE_PLACES_DAILY_BUDGET`) protege a
     * conta, mas é global: um único cliente mal-comportado consome os 2.000
     * do dia e derruba a busca externa para todo mundo. Isto limita por IP,
     * que é a camada que faltava.
     *
     * Duas janelas de propósito: a curta absorve o toque repetido de quem
     * está usando o app de verdade; a longa é a que para um script.
     *
     * Os números são folgados porque o limite é por IP e, no Brasil, o NAT da
     * operadora faz muita gente dividir o mesmo endereço — apertar aqui
     * castiga usuário real antes de incomodar abusador. A proteção de custo
     * de verdade continua sendo `GOOGLE_PLACES_DAILY_BUDGET`; isto é o freio
     * que impede um cliente só de consumi-lo sozinho.
     */
    ThrottlerModule.forRoot([
      { name: 'curta', ttl: 10_000, limit: 60 },
      { name: 'longa', ttl: 60_000, limit: 300 },
    ]),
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
    ModerationModule,
    HealthModule,
  ],
  providers: [
    /*
     * Ordem importa: o limite vem antes da autenticação. Barrar uma enxurrada
     * só depois de validar o token é pagar a verificação de assinatura de
     * cada requisição que vamos recusar de qualquer jeito.
     */
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: FirebaseAuthGuard,
    },
  ],
})
export class AppModule {}
