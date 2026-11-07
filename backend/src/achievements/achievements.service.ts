import { Injectable } from '@nestjs/common';
import { Achievement, UserAchievement } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ACHIEVEMENTS, AchievementStats } from './achievement-catalog';

@Injectable()
export class AchievementsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Catálogo completo de conquistas, com progresso zerado. Público — serve para
   * a tela "todas as conquistas" mostrar o que existe mesmo sem sessão.
   */
  async getCatalog() {
    const achievements = await this.prisma.achievement.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return achievements.map((a) =>
      this.map(a, { currentProgress: 0, isUnlocked: false, unlockedAt: null }),
    );
  }

  /** Conquistas do usuário (desbloqueadas + bloqueadas + progresso). */
  async getForUser(userId: string) {
    await this.ensureRows(userId);
    const rows = await this.prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
      orderBy: { achievement: { createdAt: 'asc' } },
    });
    return rows.map((r) => this.map(r.achievement, r));
  }

  /**
   * Recalcula o progresso de todas as conquistas a partir da atividade real.
   * As regras ficam no catálogo (achievement-catalog.ts), então adicionar uma
   * conquista nova é só declarar a definição e rodar o seed.
   */
  async recompute(userId: string) {
    await this.ensureRows(userId);

    const stats = await this.collectStats(userId);
    const rows = await this.prisma.userAchievement.findMany({
      where: { userId },
      include: { achievement: true },
    });

    for (const row of rows) {
      const definition = ACHIEVEMENTS.find((a) => a.key === row.achievement.key);
      if (!definition) continue;

      const computed = definition.progress(stats);
      const currentProgress = Math.min(computed, row.achievement.targetProgress);
      const isUnlocked = currentProgress >= row.achievement.targetProgress;
      if (currentProgress === row.currentProgress && isUnlocked === row.isUnlocked) continue;

      await this.prisma.userAchievement.update({
        where: { id: row.id },
        data: {
          currentProgress,
          isUnlocked,
          unlockedAt: isUnlocked && !row.unlockedAt ? new Date() : row.unlockedAt,
        },
      });
    }
  }

  /** Reúne, numa consulta só, tudo que as regras precisam. */
  private async collectStats(userId: string): Promise<AchievementStats> {
    const [reviews, listCount, favoriteCount, followingCount, savedCount, likesReceived] =
      await Promise.all([
        this.prisma.review.findMany({
          where: { userId },
          select: {
            overallRating: true,
            pricePerPerson: true,
            reviewText: true,
            photos: true,
            companions: true,
            visitDate: true,
            createdAt: true,
            place: {
              select: {
                id: true,
                category: true,
                cuisine: true,
                neighborhood: true,
                city: true,
                priceLevel: true,
              },
            },
          },
        }),
        this.prisma.list.count({ where: { userId } }),
        this.prisma.favoritePlace.count({ where: { userId } }),
        this.prisma.userFollow.count({ where: { followerId: userId } }),
        this.prisma.savedPlace.count({ where: { userId } }),
        this.prisma.reviewLike.count({ where: { review: { userId } } }),
      ]);

    return {
      reviews,
      listCount,
      favoriteCount,
      followingCount,
      savedCount,
      likesReceived,
    };
  }

  private async ensureRows(userId: string) {
    const [achievements, existing] = await Promise.all([
      this.prisma.achievement.findMany(),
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
    return {
      id: achievement.key,
      title: achievement.title,
      description: achievement.description,
      icon: achievement.icon,
      category: achievement.category,
      targetProgress: achievement.targetProgress,
      currentProgress: Math.min(ua.currentProgress, achievement.targetProgress),
      isUnlocked: ua.isUnlocked,
      unlockedAt: ua.unlockedAt ? ua.unlockedAt.toISOString().slice(0, 10) : undefined,
    };
  }
}
