import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Achievement, UserAchievement } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_BY_KEY,
  AchievementStats,
  maxTarget,
} from './achievement-catalog';

@Injectable()
export class AchievementsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AchievementsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * O catálogo vive no código; o banco só guarda as linhas para o progresso
   * de cada pessoa apontar. Sincronizar ao subir evita depender de alguém
   * lembrar de rodar o seed depois de um deploy que muda conquistas.
   */
  async onApplicationBootstrap() {
    try {
      await this.syncCatalog();
    } catch (error) {
      this.logger.error('Falha ao sincronizar o catálogo de conquistas', error as Error);
    }
  }

  /** Cria/atualiza as conquistas do catálogo e apaga as que saíram dele. */
  async syncCatalog() {
    const base = Date.now();
    for (const [index, def] of ACHIEVEMENTS.entries()) {
      const data = {
        title: def.title,
        description: def.description,
        icon: def.icon,
        targetProgress: maxTarget(def),
        category: def.category,
        // A ordem de exibição é a do catálogo, e as listagens ordenam por aqui.
        createdAt: new Date(base + index),
      };
      await this.prisma.achievement.upsert({
        where: { key: def.key },
        create: { key: def.key, ...data },
        update: data,
      });
    }
    const removed = await this.prisma.achievement.deleteMany({
      where: { key: { notIn: ACHIEVEMENTS.map((a) => a.key) } },
    });
    return { total: ACHIEVEMENTS.length, removed: removed.count };
  }

  /**
   * Catálogo completo de conquistas, com progresso zerado. Público — serve para
   * a tela "todas as conquistas" mostrar o que existe mesmo sem sessão.
   */
  async getCatalog() {
    const achievements = await this.prisma.achievement.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return achievements
      .filter((a) => ACHIEVEMENT_BY_KEY.has(a.key))
      .map((a) => this.map(a, { currentProgress: 0, isUnlocked: false, unlockedAt: null }));
  }

  /** Conquistas do usuário (desbloqueadas + bloqueadas + progresso). */
  async getForUser(userId: string) {
    await this.ensureRows(userId);
    const rows = await this.prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
      orderBy: { achievement: { createdAt: 'asc' } },
    });
    return rows
      .filter((r) => ACHIEVEMENT_BY_KEY.has(r.achievement.key))
      .map((r) => this.map(r.achievement, r));
  }

  /**
   * Recalcula o progresso de todas as conquistas a partir da atividade real.
   * As regras ficam no catálogo (achievement-catalog.ts).
   *
   * `isUnlocked` e `unlockedAt` dizem respeito ao PRIMEIRO nível — é quando a
   * conquista passa a existir no perfil. Os níveis seguintes saem do
   * progresso e das metas, sem coluna própria.
   */
  async recompute(userId: string) {
    await this.ensureRows(userId);

    const stats = await this.collectStats(userId);
    if (!stats) return;

    const rows = await this.prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
    });

    for (const row of rows) {
      const definition = ACHIEVEMENT_BY_KEY.get(row.achievement.key);
      if (!definition) continue;

      const currentProgress = Math.min(definition.progress(stats), maxTarget(definition));
      const isUnlocked = currentProgress >= definition.tiers[0];
      if (currentProgress === row.currentProgress && isUnlocked === row.isUnlocked) continue;

      await this.prisma.userAchievement.update({
        where: { id: row.id },
        data: {
          currentProgress,
          isUnlocked,
          unlockedAt: isUnlocked ? (row.unlockedAt ?? new Date()) : null,
        },
      });
    }
  }

  /** Reúne tudo que as regras precisam. */
  private async collectStats(userId: string): Promise<AchievementStats | null> {
    const [user, reviews, publicListCount, likesReceived] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true } }),
      this.prisma.review.findMany({
        where: { userId },
        select: {
          pricePerPerson: true,
          photos: true,
          companions: true,
          createdAt: true,
          place: {
            select: {
              id: true,
              name: true,
              category: true,
              cuisine: true,
              city: true,
              priceLevel: true,
              primaryType: true,
              googleTypes: true,
            },
          },
        },
      }),
      this.prisma.list.count({ where: { userId, isPublic: true } }),
      this.prisma.reviewLike.count({ where: { review: { userId } } }),
    ]);
    if (!user) return null;

    // Pioneiro: dos lugares que a pessoa avaliou, em quantos a primeira
    // review publicada é a dela.
    const placeIds = [...new Set(reviews.map((r) => r.place.id))];
    const firstReviews =
      placeIds.length === 0
        ? []
        : await this.prisma.review.findMany({
            where: { placeId: { in: placeIds } },
            orderBy: { createdAt: 'asc' },
            distinct: ['placeId'],
            select: { userId: true },
          });

    return {
      reviews,
      pioneerCount: firstReviews.filter((r) => r.userId === userId).length,
      publicListCount,
      likesReceived,
      userCreatedAt: user.createdAt,
      now: new Date(),
    };
  }

  private async ensureRows(userId: string) {
    const [achievements, existing] = await Promise.all([
      this.prisma.achievement.findMany({ select: { id: true } }),
      this.prisma.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
    ]);
    const existingIds = new Set(existing.map((e) => e.achievementId));
    const missing = achievements.filter((a) => !existingIds.has(a.id));
    if (missing.length > 0) {
      await this.prisma.userAchievement.createMany({
        data: missing.map((a) => ({ userId, achievementId: a.id, currentProgress: 0 })),
        skipDuplicates: true,
      });
    }
  }

  private map(
    achievement: Achievement,
    ua: Pick<UserAchievement, 'currentProgress' | 'isUnlocked' | 'unlockedAt'>,
  ): Record<string, unknown> {
    const definition = ACHIEVEMENT_BY_KEY.get(achievement.key);
    const tiers = definition?.tiers ?? [achievement.targetProgress];
    return {
      id: achievement.key,
      title: achievement.title,
      description: achievement.description,
      icon: achievement.icon,
      category: achievement.category,
      tiers,
      targetProgress: tiers[tiers.length - 1],
      currentProgress: Math.min(ua.currentProgress, tiers[tiers.length - 1]),
      isUnlocked: ua.isUnlocked,
      unlockedAt: ua.unlockedAt ? ua.unlockedAt.toISOString().slice(0, 10) : undefined,
    };
  }
}
