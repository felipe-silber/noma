import { Achievement, AchievementCategory } from '@/types';

/** Os quatro níveis, do primeiro ao último. A ordem é a própria progressão. */
export const TIERS = ['bronze', 'prata', 'ouro', 'platina'] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_LABEL: Record<Tier, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  platina: 'Platina',
};

/**
 * Cores dos níveis.
 *
 * `dot` é a bolinha da régua de metas (igual nos dois temas). `light`/`dark`
 * são a face e a sombra do metal, usadas também pelo pódio do ranking. `ink` é
 * a cor do rótulo SOBRE FUNDO CLARO; no tema escuro use `tierTextColor()`.
 */
export const TIER_COLORS: Record<Tier, { dot: string; light: string; dark: string; ink: string }> = {
  bronze: { dot: '#C8875A', light: '#D79A62', dark: '#8A5223', ink: '#4A2A10' },
  prata: { dot: '#A9AFB5', light: '#DFE3E8', dark: '#9AA3AD', ink: '#4C535B' },
  ouro: { dot: '#D9A93A', light: '#F2CE63', dark: '#BE8C1C', ink: '#5B4208' },
  platina: { dot: '#9CC9CB', light: '#E6F0F2', dark: '#9DB4BB', ink: '#415156' },
};

/** A cor do rótulo do nível, pelo tema. */
export function tierTextColor(tier: Tier, scheme: 'light' | 'dark'): string {
  const palette = TIER_COLORS[tier];
  return scheme === 'dark' ? palette.light : palette.ink;
}

/** Nome de cada grupo, na ordem em que aparecem. */
export const ACHIEVEMENT_GROUPS: { id: AchievementCategory; label: string }[] = [
  { id: 'review', label: 'Avaliar' },
  { id: 'explore', label: 'Explorar' },
  { id: 'occasion', label: 'Ocasiões' },
  { id: 'social', label: 'Social' },
  { id: 'time', label: 'Tempo' },
];

export const GROUP_LABEL = Object.fromEntries(
  ACHIEVEMENT_GROUPS.map((g) => [g.id, g.label]),
) as Record<AchievementCategory, string>;

export interface AchievementProgress {
  achievement: Achievement;
  /** Metas por nível. Um item só = conquista única. */
  tiers: number[];
  single: boolean;
  current: number;
  /** Índice do último nível alcançado (-1 antes do primeiro). */
  tierIndex: number;
  /** Nível alcançado; `null` antes do primeiro e nas conquistas únicas. */
  tier: Tier | null;
  earned: boolean;
  /** Próxima meta, ou null quando já está no topo. */
  nextTarget: number | null;
}

/** Em que nível o progresso de uma conquista cai. */
export function resolveAchievement(achievement: Achievement): AchievementProgress {
  const tiers = achievement.tiers?.length ? achievement.tiers : [achievement.targetProgress];
  const current = achievement.currentProgress ?? 0;

  let tierIndex = -1;
  tiers.forEach((target, i) => {
    if (current >= target) tierIndex = i;
  });

  const single = tiers.length === 1;
  return {
    achievement,
    tiers,
    single,
    current,
    tierIndex,
    tier: !single && tierIndex >= 0 ? TIERS[tierIndex] : null,
    earned: tierIndex >= 0,
    nextTarget: tierIndex + 1 < tiers.length ? tiers[tierIndex + 1] : null,
  };
}

/** Nível mais alto primeiro; no empate, quem está mais perto do próximo. */
export function compareByProgress(a: AchievementProgress, b: AchievementProgress): number {
  const ratio = (p: AchievementProgress) => (p.nextTarget ? p.current / p.nextTarget : 1);
  return b.tierIndex - a.tierIndex || ratio(b) - ratio(a);
}
