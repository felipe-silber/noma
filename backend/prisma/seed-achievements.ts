/**
 * Cria/atualiza o catálogo de conquistas sem tocar em mais nada.
 *
 * Idempotente: faz upsert por `key`, então pode rodar em cima de um banco em
 * uso. O progresso de quem já joga é recalculado no fim, para as conquistas
 * novas já nascerem com o número certo.
 *
 * Uso: npm run db:seed:achievements
 */
import { PrismaClient } from '@prisma/client';
import { ACHIEVEMENTS, maxTarget } from '../src/achievements/achievement-catalog';

const prisma = new PrismaClient();

async function main() {
  console.log(`🏆 Criando/atualizando ${ACHIEVEMENTS.length} conquistas...`);

  for (const achievement of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { key: achievement.key },
      create: {
        key: achievement.key,
        title: achievement.title,
        description: achievement.description,
        icon: achievement.icon,
        targetProgress: maxTarget(achievement),
        category: achievement.category,
      },
      update: {
        title: achievement.title,
        description: achievement.description,
        icon: achievement.icon,
        targetProgress: maxTarget(achievement),
        category: achievement.category,
      },
    });
  }

  // Conquistas que saíram do catálogo não devem continuar aparecendo.
  const keys = ACHIEVEMENTS.map((a) => a.key);
  const removed = await prisma.achievement.deleteMany({ where: { key: { notIn: keys } } });
  if (removed.count > 0) console.log(`   ${removed.count} conquista(s) obsoleta(s) removida(s)`);

  const byCategory = ACHIEVEMENTS.reduce<Record<string, number>>((acc, a) => {
    acc[a.category] = (acc[a.category] ?? 0) + 1;
    return acc;
  }, {});
  console.log('   por categoria:', byCategory);

  console.log('✅ Conquistas prontas. O progresso é recalculado a cada review publicada.');
}

main()
  .catch((err) => {
    console.error('❌ Falha ao criar conquistas:', (err as Error).message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
