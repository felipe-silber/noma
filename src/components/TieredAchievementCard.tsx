import React from 'react';
import { Text, View } from 'react-native';
import { radius, spacing, styled, tabularNums, theme, typography } from '@/design-system';
import {
  TIERS,
  TIER_COLORS,
  TIER_LABEL,
  tierTextColor,
  type TieredProgress,
} from '@/data/achievementTiers';
import { AchievementMedal } from './AchievementMedal';

interface Props {
  item: TieredProgress;
  /** Peça de grade do perfil: medalha e título, sem a régua de níveis. */
  tile?: boolean;
}

/**
 * Uma trilha de conquista com os seus cinco níveis.
 *
 * `TIER_COLORS` fica fora do tema de propósito: bronze, prata, ouro,
 * platina e diamante são materiais, não papéis de interface. Um token
 * semântico não descreve "a cor do ouro" — e trocá-los pelo acento faria os
 * cinco níveis ficarem indistinguíveis, que é justamente o oposto do que o
 * §11 pede.
 *
 * A medalha mostra onde você está; a régua abaixo mostra a trilha inteira, com
 * os níveis já passados preenchidos. O número que falta é dito em unidades
 * ("18 de 30 lugares"), não em porcentagem — é o que dá para agir em cima.
 */
export function TieredAchievementCard({ item, tile }: Props) {
  // `ink` das medalhas é cor para fundo claro; no escuro ela desaparece.
  const tierColor = item.tier ? tierTextColor(item.tier, theme.scheme) : undefined;

  if (tile) {
    return (
      <View
        style={[styles.tile, !!item.tier && styles.tileEarned]}
        accessibilityLabel={`${item.title}: ${item.tier ? TIER_LABEL[item.tier] : 'bloqueada'}`}
      >
        <AchievementMedal category={item.category} tier={item.tier} size={52} />
        <Text style={styles.tileTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={[styles.tileTier, tierColor ? { color: tierColor } : null]} numberOfLines={1}>
          {item.tier ? TIER_LABEL[item.tier] : 'Bloqueada'}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={styles.card}
      accessibilityLabel={`${item.title}: ${item.tier ? TIER_LABEL[item.tier] : 'bloqueada'}, ${item.current} ${item.unit}`}
    >
      <View style={styles.head}>
        <AchievementMedal category={item.category} tier={item.tier} size={60} />
        <View style={styles.headText}>
          <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
          <Text style={[styles.tierName, tierColor ? { color: tierColor } : null]}>
            {item.tier ? TIER_LABEL[item.tier] : 'Sem nível ainda'}
          </Text>
        </View>
      </View>

      {/* A trilha inteira: um degrau por nível, os vencidos preenchidos. */}
      <View style={styles.ladder}>
        {TIERS.map((t, i) => (
          <View
            key={t}
            style={[
              styles.step,
              i <= item.tierIndex && { backgroundColor: TIER_COLORS[t].dark },
            ]}
          />
        ))}
      </View>

      <Text style={styles.footnote}>
        {item.nextThreshold === null
          ? `${item.current} ${item.unit} — nível máximo`
          : `${item.current} de ${item.nextThreshold} ${item.unit} para ${
              TIER_LABEL[TIERS[item.tierIndex + 1]]
            }`}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    gap: spacing.md,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    padding: spacing.lg,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  headText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    ...typography.cardTitle,
    fontSize: 17,
    color: t.text.primary,
  },
  description: {
    ...typography.caption,
    color: t.text.secondary,
  },
  tierName: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 2,
    color: t.text.muted,
  },
  ladder: {
    flexDirection: 'row',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: t.bg.surfaceAlt,
  },
  footnote: {
    ...typography.caption,
    ...tabularNums,
    color: t.text.secondary,
  },

  // ---- grade do perfil ----
  tile: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  tileEarned: {
    backgroundColor: t.accent.subtle,
    borderColor: t.accent.subtle,
  },
  tileTitle: {
    ...typography.bodyMedium,
    textAlign: 'center',
    color: t.text.primary,
  },
  tileTier: {
    ...typography.micro,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
  },
}));
