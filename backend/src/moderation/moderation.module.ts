import { Module } from '@nestjs/common';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

/**
 * Sem imports de outros módulos de domínio: avaliações, listas, lugares e
 * usuários importam este para filtrar bloqueados, então este não pode
 * importar nenhum deles de volta.
 */
@Module({
  controllers: [ModerationController],
  providers: [ModerationService],
  exports: [ModerationService],
})
export class ModerationModule {}
