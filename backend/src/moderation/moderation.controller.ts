import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ModerationService } from './moderation.service';
import { CreateContentReportDto, ResolvePlaceReportDto, ResolveReportDto } from './dto/report.dto';

@ApiTags('moderation')
@ApiBearerAuth()
@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Post('reports')
  @ApiOperation({ summary: 'Denuncia uma avaliação, lista ou usuário' })
  report(@CurrentUser('userId') userId: string, @Body() dto: CreateContentReportDto) {
    return this.moderation.report(userId, dto);
  }

  @Get('blocks')
  @ApiOperation({ summary: 'Usuários que eu bloqueei' })
  listBlocked(@CurrentUser('userId') userId: string) {
    return this.moderation.listBlocked(userId);
  }

  @Post('blocks/:userId')
  @ApiOperation({ summary: 'Bloqueia um usuário (e desfaz o seguir nos dois sentidos)' })
  async block(@CurrentUser('userId') userId: string, @Param('userId') target: string) {
    await this.moderation.block(userId, target);
    return { blocked: true };
  }

  @Delete('blocks/:userId')
  @ApiOperation({ summary: 'Desbloqueia um usuário' })
  async unblock(@CurrentUser('userId') userId: string, @Param('userId') target: string) {
    await this.moderation.unblock(userId, target);
    return { blocked: false };
  }

  @Get('admin/reports')
  @ApiOperation({ summary: 'Fila de denúncias abertas (admin)' })
  listReports(@CurrentUser('userId') userId: string) {
    this.moderation.assertAdmin(userId);
    return this.moderation.listReports();
  }

  @Get('admin/status')
  @ApiOperation({ summary: 'Esta conta é de moderação? (nunca dá 403; o app decide se mostra a entrada)' })
  adminStatus(@CurrentUser('userId') userId: string) {
    return { isAdmin: this.moderation.isAdmin(userId) };
  }

  @Get('admin/place-reports')
  @ApiOperation({ summary: 'Fila de sugestões de correção de lugar (admin)' })
  listPlaceReports(@CurrentUser('userId') userId: string) {
    this.moderation.assertAdmin(userId);
    return this.moderation.listPlaceReports();
  }

  @Post('admin/place-reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve uma sugestão de lugar: dispensa, marca como corrigida ou fecha o lugar (admin)' })
  resolvePlaceReport(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: ResolvePlaceReportDto,
  ) {
    this.moderation.assertAdmin(userId);
    return this.moderation.resolvePlaceReport(id, dto.action);
  }

  @Post('admin/reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve uma denúncia: arquiva ou remove o conteúdo (admin)' })
  resolve(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
    @Body() dto: ResolveReportDto,
  ) {
    this.moderation.assertAdmin(userId);
    return this.moderation.resolve(id, dto.action);
  }
}
