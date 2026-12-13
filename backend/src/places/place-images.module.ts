import { Module } from '@nestjs/common';
import { PlaceImagesService } from './place-images.service';

/**
 * O acervo de fotos próprias, em módulo separado.
 *
 * Existe para quebrar um ciclo: `PlacesModule` já importa `UsersModule`, e a
 * exclusão de conta — que é de `UsersModule` — precisa recalcular a capa dos
 * lugares que perderam fotos. Com o serviço num módulo só seu, os dois lados
 * importam daqui e nenhum importa o outro.
 *
 * Isso só é possível porque `PlaceImagesService` depende apenas do Prisma: a
 * foto do Google saiu dele e virou resolução ao vivo em `GooglePhotoService`.
 */
@Module({
  providers: [PlaceImagesService],
  exports: [PlaceImagesService],
})
export class PlaceImagesModule {}
