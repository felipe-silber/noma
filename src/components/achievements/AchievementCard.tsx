import React from 'react';
import { Text, View } from 'react-native';
import { radius, spacing, styled, tabularNums, theme, typography } from '@/design-system';
import {
  GROUP_LABEL,
  TIERS,
  TIER_COLORS,
  TIER_LABEL,
  tierTextColor,
  type AchievementProgress,
} from '@/data/achievementTiers';
import { AchievementArt } from './AchievementArt';

interface Props {
  item: AchievementProgress;
}

/** Nem conquistada ainda: a ilustração fica atrás de um véu, e não some. */
const LOCKED_VEIL = 0.5;

function statusLine(item: AchievementProgress): string {
  const { single, current, nextTarget } = item;
  if (single) return item.earned ? 'Conquistada' : 'Ainda não conquistada';
  if (nextTarget === null) return `${current} — nível máximo`;
  return `${current} de ${nextTarget} para ${TIER_LABEL[TIERS[item.tierIndex + 1]]}`;
}

/**
 * Uma conquista do catálogo: ilustração no topo, grupo, nome, descrição e a
 * régua de metas por nível — os números de cada nível ficam à vista, como no
 * catálogo. Os níveis já alcançados ganham a bolinha cheia e o número forte.
 */
export function AchievementCard({ item }: Props) {
  const { achievement, single, tiers, tierIndex, tier, earned } = item;
  const tierColor = tier ? tierTextColor(tier, theme.scheme) : undefined;

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${achievement.title}. ${achievement.description} ${
        tier ? `Nível ${TIER_LABEL[tier]}.` : earned ? 'Conquistada.' : 'Bloqueada.'
      } ${statusLine(item)}.`}
    >
      <View style={styles.art}>
        <AchievementArt id={achievement.id} />
        {!earned && <View style={[styles.veil, { opacity: LOCKED_VEIL }]} />}
        {tier && (
          <View style={[styles.tierBadge, { backgroundColor: TIER_COLORS[tier].light }]}>
            <Text style={[styles.tierBadgeText, { color: TIER_COLORS[tier].ink }]}>
              {TIER_LABEL[tier]}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.group}>{GROUP_LABEL[achievement.category] ?? ''}</Text>
        <Text style={styles.title} numberOfLines={1}>{achievement.title}</Text>
        <Text style={styles.description}>{achievement.description}</Text>

        {single ? (
          <View style={[styles.singlePill, earned && styles.singlePillEarned]}>
            <Text style={[styles.singleText, earned && styles.singleTextEarned]}>
              {earned ? 'Conquistada' : 'Conquista única'}
            </Text>
          </View>
        ) : (
          <View style={styles.tiers}>
            {tiers.map((target, i) => {
              const reached = i <= tierIndex;
              const t = TIERS[i];
              return (
                <View key={t} style={styles.tierItem}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: TIER_COLORS[t].dot },
                      !reached && styles.dotPending,
                    ]}
                  />
                  <Text style={[styles.tierTarget, reached && styles.tierTargetReached]}>
                    {target}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {!single && (
          <Text style={[styles.status, tierColor && item.nextTarget === null ? { color: tierColor } : null]}>
            {statusLine(item)}
          </Text>
        )}
      </View>
    </View>
  );
}

/**
 * A peça da grade do perfil: a ilustração em quadrado, o nome e o nível.
 */
export function AchievementTile({ item }: Props) {
  const { achievement, tier, earned, single } = item;
  const tierColor = tier ? tierTextColor(tier, theme.scheme) : undefined;
  const label = tier ? TIER_LABEL[tier] : single && earned ? 'Conquistada' : 'Bloqueada';

  return (
    <View style={styles.tile} accessible accessibilityLabel={`${achievement.title}: ${label}`}>
      <View style={styles.tileArt}>
        <AchievementArt id={achievement.id} variant="square" />
        {!earned && <View style={[styles.veil, { opacity: LOCKED_VEIL }]} />}
      </View>
      <Text style={styles.tileTitle} numberOfLines={2}>{achievement.title}</Text>
      <Text style={[styles.tileTier, tierColor ? { color: tierColor } : null]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    backgroundColor: t.bg.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: t.border.subtle,
    overflow: 'hidden',
  },
  art: {
    width: '100%',
    aspectRatio: 345 / 180,
  },
  veil: {
    ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const),
    backgroundColor: t.bg.surface,
  },
  tierBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  tierBadgeText: {
    ...typography.micro,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  group: {
    ...typography.micro,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: t.text.muted,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  description: {
    ...typography.body,
    fontSize: 13,
    lineHeight: 19,
    color: t.text.secondary,
  },
  tiers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    rowGap: spacing.xs,
    marginTop: spacing.sm,
  },
  tierItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotPending: {
    opacity: 0.4,
  },
  tierTarget: {
    ...typography.caption,
    ...tabularNums,
    color: t.text.muted,
  },
  tierTargetReached: {
    fontFamily: typography.bodyMedium.fontFamily,
    fontWeight: '600',
    color: t.text.primary,
  },
  status: {
    ...typography.caption,
    ...tabularNums,
    color: t.text.secondary,
    marginTop: 2,
  },
  singlePill: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: t.accent.subtle,
  },
  singlePillEarned: {
    backgroundColor: t.accent.ink,
  },
  singleText: {
    ...typography.micro,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: t.accent.ink,
  },
  singleTextEarned: {
    color: t.text.onAccent,
  },

  // ---- grade do perfil ----
  tile: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  tileArt: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  tileTitle: {
    ...typography.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
    color: t.text.primary,
  },
  tileTier: {
    ...typography.micro,
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: t.text.muted,
  },
}));
