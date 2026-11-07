import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AchievementsService } from './achievements.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('achievements')
@ApiBearerAuth()
@Controller('achievements')
export class AchievementsController {
  constructor(private readonly achievementsService: AchievementsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Catálogo de todas as conquistas (progresso zerado)' })
  catalog() {
    return this.achievementsService.getCatalog();
  }

  // O progresso só era recalculado ao criar review, então listas, favoritos,
  // seguidores e reviews apagadas deixavam as conquistas desatualizadas.
  // Recalcular na leitura mantém tudo certo (só grava as linhas que mudaram).

  @Get('me')
  @ApiOperation({ summary: 'Conquistas do usuário autenticado' })
  async me(@CurrentUser('userId') userId: string) {
    await this.achievementsService.recompute(userId);
    return this.achievementsService.getForUser(userId);
  }

  @Get('user/:userId')
  @Public()
  @ApiOperation({ summary: 'Conquistas de um usuário (perfil público)' })
  async byUser(@Param('userId') userId: string) {
    await this.achievementsService.recompute(userId);
    return this.achievementsService.getForUser(userId);
  }
}
