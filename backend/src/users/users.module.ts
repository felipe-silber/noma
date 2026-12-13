import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PlaceImagesModule } from '../places/place-images.module';
import { ModerationModule } from '../moderation/moderation.module';

@Module({
  imports: [ModerationModule, PlaceImagesModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
