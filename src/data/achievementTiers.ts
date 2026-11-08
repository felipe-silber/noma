import { Achievement, AchievementCategory } from '@/types';

/** Os cinco níveis, do primeiro ao último. A ordem é a própria progressão. */
export const TIERS = ['bronze', 'prata', 'ouro', 'platina', 'diamante'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_LABEL: Record<Tier, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  platina: 'Platina',
  diamante: 'Diamante',
};

/** Par de cores da medalha (clara → escura), para o degradê metálico. */
/**
 * Cores das medalhas.
 *
 * `ink` é a cor do rótulo SOBRE FUNDO CLARO — todas escuras por definição.
 * No tema escuro elas ficam entre 1,4 e 2,3:1 e somem; use `tierTextColor()`
 * em vez de ler `ink` direto.
 */
export const TIER_COLORS: Record<Tier, { light: string; dark: string; ink: string }> = {
  bronze: { light: '#D79A62', dark: '#8A5223', ink: '#4A2A10' },
  prata: { light: '#DFE3E8', dark: '#9AA3AD', ink: '#4C535B' },
  ouro: { light: '#F2CE63', dark: '#BE8C1C', ink: '#5B4208' },
  platina: { light: '#E6F0F2', dark: '#9DB4BB', ink: '#415156' },
  diamante: { light: '#BFEAF7', dark: '#5FA8C9', ink: '#1F4C61' },
};

/**
 * A cor do rótulo do nível, pelo tema.
 *
 * Claro usa `ink` (escuro sobre creme); escuro usa `light`, que é o tom
 * claro da mesma medalha — 5,7 a 11,8:1 sobre as superfícies escuras,
 * contra os 1,4–2,3:1 que `ink` dava ali.
 */
export function tierTextColor(tier: Tier, scheme: 'light' | 'dark'): string {
  const palette = TIER_COLORS[tier];
  return scheme === 'dark' ? palette.light : palette.ink;
}

/**
 * Uma conquista com níveis.
 *
 * Em vez de muitas medalhas que acendem uma vez, são poucas que sobem de nível:
 * cada categoria vira uma trilha só, e o que muda com o tempo é a medalha. Os
 * limiares são cumulativos — passar do quarto é ter chegado ao diamante.
 */
export interface TieredDefinition {
  category: AchievementCategory;
  title: string;
  /** O que precisa ser feito, em uma linha. */
  description: string;
  /** Unidade contada, para o rodapé ("12 de 30 lugares"). */
  unit: string;
  /** Limiar de cada nível, na ordem de TIERS. */
  thresholds: [number, number, number, number, number];
}

export const TIERED_ACHIEVEMENTS: TieredDefinition[] = [
  {
    category: 'exploration',
    title: 'Explorador',
    description: 'Lugares diferentes que você visitou pela cidade.',
    unit: 'lugares',
    thresholds: [5, 15, 30, 60, 100],
  },
  {
    category: 'reviews',
    title: 'Crítico',
    description: 'Avaliações publicadas na comunidade.',
    unit: 'reviews',
    thresholds: [5, 20, 50, 100, 250],
  },
  {
    category: 'cuisine',
    title: 'Paladar',
    description: 'Cozinhas diferentes que você já avaliou.',
    unit: 'cozinhas',
    thresholds: [3, 8, 15, 25, 40],
  },
  {
    category: 'bars',
    title: 'Sommelier',
    description: 'Bares e casas de vinho avaliados.',
    unit: 'bares',
    thresholds: [3, 10, 25, 50, 100],
  },
  {
    category: 'consistency',
    title: 'Constância',
    description: 'Semanas seguidas avaliando algum lugar.',
    unit: 'semanas',
    thresholds: [2, 6, 12, 26, 52],
  },
];

export interface TieredProgress {
  category: AchievementCategory;
  title: string;
  description: string;
  unit: string;
  /** Total acumulado na trilha. */
  current: number;
  /** Nível atual; `null` enquanto o primeiro limiar não cai. */
  tier: Tier | null;
  /** Índice do nível atual (-1 antes do bronze). */
  tierIndex: number;
  /** Próximo limiar, ou null no diamante. */
  nextThreshold: number | null;
  /** 0–1 dentro do nível em curso. */
  progress: number;
  thresholds: number[];
}

/** Em que nível `current` cai, e quanto falta para o próximo. */
export function resolveTier(current: number, thresholds: number[]): {
  tier: Tier | null;
  tierIndex: number;
  nextThreshold: number | null;
  progress: number;
} {
  let tierIndex = -1;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (current >= thresholds[i]) tierIndex = i;
  }

  const tier = tierIndex >= 0 ? TIERS[tierIndex] : null;
  const nextThreshold = tierIndex + 1 < thresholds.length ? thresholds[tierIndex + 1] : null;

  // Progresso dentro do nível: do limiar atual (ou 0) até o próximo.
  const floor = tierIndex >= 0 ? thresholds[tierIndex] : 0;
  const progress =
    nextThreshold === null
      ? 1
      : Math.max(0, Math.min(1, (current - floor) / Math.max(1, nextThreshold - floor)));

  return { tier, tierIndex, nextThreshold, progress };
}

/**
 * Converte as conquistas vindas da API nas cinco trilhas com nível.
 *
 * O progresso de cada trilha é a soma do que já foi contado nas conquistas
 * daquela categoria — assim os números reais do backend continuam valendo sem
 * precisar de um catálogo novo do outro lado.
 */
export function buildTieredAchievements(achievements: Achievement[]): TieredProgress[] {
  return TIERED_ACHIEVEMENTS.map((def) => {
    const current = achievements
      .filter((a) => a.category === def.category)
      .reduce((sum, a) => sum + (a.currentProgress ?? 0), 0);

    const { tier, tierIndex, nextThreshold, progress } = resolveTier(current, def.thresholds);

    return {
      category: def.category,
      title: def.title,
      description: def.description,
      unit: def.unit,
      current,
      tier,
      tierIndex,
      nextThreshold,
      progress,
      thresholds: def.thresholds,
    };
  });
}
