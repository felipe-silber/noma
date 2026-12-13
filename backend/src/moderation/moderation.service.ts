import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContentReportTarget } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { recomputePlaceAggregates } from '../places/place-aggregates';
import { mapUser } from '../common/serializers';
import { CreateContentReportDto } from './dto/report.dto';

/**
 * Denúncia e bloqueio de conteúdo gerado por usuário.
 *
 * Existe pela diretriz 1.2 da App Store, que pede a todo app com conteúdo de
 * usuário três coisas: filtrar conteúdo impróprio (os Termos de Uso), um jeito
 * de denunciar, e um jeito de bloquear quem abusa — mais o compromisso de agir
 * sobre denúncias em até 24 horas. As duas primeiras estão aqui; a terceira é
 * operação, e a fila dela é `listReports()`.
 *
 * Depende só do Prisma, de propósito: os módulos de avaliação, lista, lugar e
 * usuário importam este para filtrar bloqueados, e nenhum deles pode ser
 * importado de volta sem criar ciclo.
 */
@Injectable()
export class ModerationService {
  private readonly logger = new Logger(ModerationService.name);
  private readonly adminIds: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const raw = config.get<string>('ADMIN_USER_IDS') ?? '';
    this.adminIds = new Set(raw.split(',').map((id) => id.trim()).filter(Boolean));
  }

  // --------------------------------------------------------------------------
  // Bloqueio
  // --------------------------------------------------------------------------

  /**
   * Quem some da vista de `viewerId`: quem ele bloqueou e quem o bloqueou.
   *
   * Os dois sentidos porque bloquear alguém e continuar visível para essa
   * pessoa não protege ninguém — quem assedia segue lendo e comentando sobre
   * o que a vítima publica.
   *
   * Lista vazia para visitante sem login: sem identidade não há bloqueio.
   */
  async hiddenUserIds(viewerId?: string): Promise<string[]> {
    if (!viewerId) return [];
    const rows = await this.prisma.userBlock.findMany({
      where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
      select: { blockerId: true, blockedId: true },
    });
    return rows.map((r) => (r.blockerId === viewerId ? r.blockedId : r.blockerId));
  }

  /** `true` quando os dois não devem se ver. */
  async isHidden(viewerId: string | undefined, otherId: string): Promise<boolean> {
    if (!viewerId || viewerId === otherId) return false;
    const count = await this.prisma.userBlock.count({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: otherId },
          { blockerId: otherId, blockedId: viewerId },
        ],
      },
    });
    return count > 0;
  }

  /**
   * Bloqueia, e desfaz o seguir nos dois sentidos.
   *
   * Sem desfazer o seguir, o bloqueado continuaria aparecendo como seguidor
   * no perfil de quem bloqueou — e o seguir é justamente o canal pelo qual o
   * conteúdo de um chega ao feed do outro.
   */
  async block(blockerId: string, blockedId: string): Promise<void> {
    if (blockerId === blockedId) throw new BadRequestException('Não é possível bloquear a si mesmo');
    const target = await this.prisma.user.findUnique({ where: { id: blockedId }, select: { id: true } });
    if (!target) throw new NotFoundException('Usuário não encontrado');

    await this.prisma.$transaction([
      this.prisma.userBlock.upsert({
        where: { blockerId_blockedId: { blockerId, blockedId } },
        create: { blockerId, blockedId },
        update: {},
      }),
      this.prisma.userFollow.deleteMany({
        where: {
          OR: [
            { followerId: blockerId, followingId: blockedId },
            { followerId: blockedId, followingId: blockerId },
          ],
        },
      }),
    ]);
  }

  async unblock(blockerId: string, blockedId: string): Promise<void> {
    await this.prisma.userBlock.deleteMany({ where: { blockerId, blockedId } });
  }

  /** Quem esta pessoa bloqueou — para a tela de Ajustes poder desfazer. */
  async listBlocked(blockerId: string) {
    const rows = await this.prisma.userBlock.findMany({
      where: { blockerId },
      include: { blocked: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => mapUser(r.blocked));
  }

  // --------------------------------------------------------------------------
  // Denúncia
  // --------------------------------------------------------------------------

  /**
   * Registra a denúncia. Denunciar duas vezes o mesmo conteúdo atualiza a
   * primeira em vez de duplicar — a contagem de denúncias tem de significar
   * pessoas, não toques.
   */
  async report(reporterId: string, dto: CreateContentReportDto): Promise<{ ok: true }> {
    const targetUserId = await this.ownerOf(dto.targetType, dto.targetId);
    if (targetUserId === reporterId) {
      throw new BadRequestException('Não é possível denunciar o próprio conteúdo');
    }

    const message = dto.message?.trim() || null;
    await this.prisma.contentReport.upsert({
      where: {
        reporterId_targetType_targetId: {
          reporterId,
          targetType: dto.targetType,
          targetId: dto.targetId,
        },
      },
      create: {
        reporterId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        targetUserId,
        reason: dto.reason,
        message,
      },
      update: { reason: dto.reason, message, resolved: false, resolution: null, resolvedAt: null },
    });

    // Só vai para o log do host. NÃO chega ao Sentry (que captura exceções,
    // não avisos) nem avisa ninguém: hoje a fila só é vista por quem a abre.
    // O compromisso de 24 horas depende de alguém olhar `listReports()` todo
    // dia até existir um alerta de verdade.
    this.logger.warn(`Denúncia: ${dto.targetType} ${dto.targetId} (${dto.reason})`);
    return { ok: true };
  }

  /** Dono do conteúdo, ou 404 se ele não existe. */
  private async ownerOf(type: ContentReportTarget, id: string): Promise<string> {
    if (type === 'user') {
      const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
      if (!user) throw new NotFoundException('Usuário não encontrado');
      return user.id;
    }
    if (type === 'review') {
      const review = await this.prisma.review.findUnique({ where: { id }, select: { userId: true } });
      if (!review) throw new NotFoundException('Avaliação não encontrada');
      return review.userId;
    }
    const list = await this.prisma.list.findUnique({ where: { id }, select: { userId: true } });
    if (!list) throw new NotFoundException('Lista não encontrada');
    return list.userId;
  }

  // --------------------------------------------------------------------------
  // Administração
  // --------------------------------------------------------------------------

  assertAdmin(userId?: string): void {
    if (!userId || !this.adminIds.has(userId)) {
      throw new ForbiddenException('Acesso restrito à moderação');
    }
  }

  /**
   * A fila de trabalho: denúncias abertas, as mais antigas primeiro.
   *
   * Mais antigas primeiro porque o compromisso com a Apple é de prazo — 24
   * horas — e a que está mais perto de estourar é a que importa.
   */
  async listReports() {
    const reports = await this.prisma.contentReport.findMany({
      where: { resolved: false },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: { reporter: { select: { id: true, username: true } } },
    });

    // Quantas denúncias abertas cada autor acumula — o sinal de quem precisa
    // de uma decisão maior que remover um conteúdo.
    const counts = await this.prisma.contentReport.groupBy({
      by: ['targetUserId'],
      where: { resolved: false, targetUserId: { in: reports.map((r) => r.targetUserId ?? '') } },
      _count: { _all: true },
    });
    const byAuthor = new Map(counts.map((c) => [c.targetUserId, c._count._all]));

    return reports.map((r) => ({
      ...r,
      ageHours: Math.round((Date.now() - r.createdAt.getTime()) / 36e5),
      openReportsAgainstAuthor: byAuthor.get(r.targetUserId) ?? 0,
    }));
  }

  /**
   * Resolve uma denúncia. `removed` apaga o conteúdo e fecha junto todas as
   * outras denúncias sobre ele — não há o que decidir sobre algo que não
   * existe mais.
   *
   * Remover um usuário não é feito por aqui: é decisão grave demais para um
   * toque numa fila, e a conta tem cascade sobre tudo. Para isso, a
   * exclusão de conta pelo suporte.
   */
  async resolve(reportId: string, action: 'dismissed' | 'removed'): Promise<{ ok: true }> {
    const report = await this.prisma.contentReport.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Denúncia não encontrada');

    if (action === 'removed') {
      if (report.targetType === 'user') {
        throw new BadRequestException('Conta de usuário não é removida pela fila de denúncias');
      }
      await this.removeContent(report.targetType, report.targetId);
    }

    await this.prisma.contentReport.updateMany({
      where:
        action === 'removed'
          ? { targetType: report.targetType, targetId: report.targetId, resolved: false }
          : { id: reportId },
      data: { resolved: true, resolution: action, resolvedAt: new Date() },
    });
    return { ok: true };
  }

  private async removeContent(type: ContentReportTarget, id: string): Promise<void> {
    if (type === 'review') {
      const review = await this.prisma.review.findUnique({ where: { id }, select: { placeId: true } });
      if (!review) return;
      await this.prisma.review.delete({ where: { id } });
      // A nota do lugar não pode continuar contando uma avaliação removida.
      await recomputePlaceAggregates(this.prisma, review.placeId);
      return;
    }
    await this.prisma.list.deleteMany({ where: { id } });
  }
}
