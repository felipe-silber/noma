import React from 'react';
import { Text, View } from 'react-native';
import { themed, radius, spacing, typography } from '@/theme';
import { TIERS, TIER_COLORS, TIER_LABEL, TieredProgress } from '@/data/achievementTiers';
import { AchievementMedal } from './AchievementMedal';

interface Props {
  item: TieredProgress;
  /** Peça de grade do perfil: medalha e título, sem a régua de níveis. */
  tile?: boolean;
}

/**
 * Uma trilha de conquista com os seus cinco níveis.
 *
 * A medalha mostra onde você está; a régua abaixo mostra a trilha inteira, com
 * os níveis já passados preenchidos. O número que falta é dito em unidades
 * ("18 de 30 lugares"), não em porcentagem — é o que dá para agir em cima.
 */
export function TieredAchievementCard({ item, tile }: Props) {
  const palette = item.tier ? TIER_COLORS[item.tier] : null;

  if (tile) {
    return (
      <View
        style={[styles.tile, !!item.tier && styles.tileEarned]}
        accessibilityLabel={`${item.title}: ${item.tier ? TIER_LABEL[item.tier] : 'bloqueada'}`}
      >
        <AchievementMedal category={item.category} tier={item.tier} size={52} />
        <Text style={styles.tileTitle} numberOfLines={1}>{item.title}</Text>
        <Text
          style={[styles.tileTier, { color: palette ? palette.ink : undefined }]}
          numberOfLines={1}
        >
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
          <Text style={[styles.tierName, { color: palette ? palette.ink : undefined }]}>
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

const styles = themed((colors) => ({
  card: {
    gap: spacing.md,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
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
    ...typography['body-lg'],
    fontSize: 17,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  description: {
    ...typography['body-md'],
    fontSize: 13,
    lineHeight: 18,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  tierName: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 2,
    color: colors.textTertiary,
  },
  ladder: {
    flexDirection: 'row',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  footnote: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },

  // ---- grade do perfil ----
  tile: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  tileEarned: {
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  tileTitle: {
    ...typography['body-lg'],
    fontSize: 14,
    textAlign: 'center',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  tileTier: {
    ...typography['label-caps'],
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.textTertiary,
  },
}));
