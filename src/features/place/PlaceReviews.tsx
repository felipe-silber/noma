import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { CompactReviewCard } from '@/components/CompactReviewCard';
import { StarIcon } from '@/components/icons/Icons';
import {
  NomaEmptyState,
  NomaRatingBadge,
  NomaSectionHeader,
  radius,
  spacing,
  styled,
  tabularNums,
  typography,
} from '@/design-system';
import type { Place, Review, User } from '@/types';
import { visitMap } from '@/utils/visits';

interface Props {
  place: Place;
  reviews: Review[];
  /** Amigos que já foram — define quais avaliações sobem para o topo. */
  friends: User[];
}

/**
 * Aba "Avaliações" — §9.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * AS AVALIAÇÕES DOS AMIGOS VÊM PRIMEIRO.
 *
 * O §9 é explícito: "avaliações dos amigos acima dos dados operacionais".
 * O §1 explica por quê: "as recomendações e avaliações dos amigos têm
 * distinção visual clara em relação às notas gerais da comunidade" — é a
 * premissa do produto, não uma preferência de layout.
 * ──────────────────────────────────────────────────────────────────────────
 */
export function PlaceReviews({ place, reviews, friends }: Props) {
  const visits = useMemo(() => visitMap(reviews), [reviews]);

  const friendIds = useMemo(() => new Set(friends.map((f) => f.id)), [friends]);
  const friendReviews = useMemo(
    () => reviews.filter((r) => friendIds.has(r.userId)),
    [reviews, friendIds],
  );
  const otherReviews = useMemo(
    () => reviews.filter((r) => !friendIds.has(r.userId)),
    [reviews, friendIds],
  );

  return (
    <View style={styles.wrap}>
      {/* Resumo da comunidade. Rotulado de forma inequívoca (§8): é a média
          do lugar, não a nota de ninguém. */}
      {place.reviewCount > 0 && (
        <View style={styles.summary}>
          <View style={styles.summaryMain}>
            <NomaRatingBadge
              kind="community"
              value={place.averageOverallRating}
              count={place.reviewCount}
              size="lg"
            />
            <Text style={styles.summaryLabel}>média da comunidade</Text>
          </View>

          <View style={styles.breakdown}>
            {[
              { label: 'Comida', value: place.averageFoodRating },
              { label: 'Serviço', value: place.averageServiceRating },
              { label: 'Ambiente', value: place.averageAtmosphereRating },
            ].map((item) => (
              <View key={item.label} style={styles.breakdownItem}>
                <Text style={[styles.breakdownValue, tabularNums]}>
                  {(item.value ?? 0).toFixed(1).replace('.', ',')}
                </Text>
                <Text style={styles.breakdownLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {friendReviews.length > 0 && (
        <View style={styles.section}>
          <NomaSectionHeader
            title="Seus amigos"
            subtitle={`${friendReviews.length} ${
              friendReviews.length === 1 ? 'avaliação' : 'avaliações'
            } de quem você segue`}
          />
          <View style={styles.stack}>
            {friendReviews.map((r) => (
              <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} />
            ))}
          </View>
        </View>
      )}

      <View style={styles.section}>
        <NomaSectionHeader
          title={friendReviews.length > 0 ? 'Da comunidade' : 'O que estão dizendo'}
          subtitle={
            otherReviews.length > 0
              ? `${otherReviews.length} ${otherReviews.length === 1 ? 'avaliação' : 'avaliações'}`
              : undefined
          }
        />
        {otherReviews.length === 0 ? (
          <NomaEmptyState
            compact
            icon={(c, s) => <StarIcon size={s} color={c} />}
            title={
              friendReviews.length > 0
                ? 'Ainda só avaliações de amigos'
                : 'Nenhuma avaliação ainda'
            }
            text="Seja quem conta como foi."
            actionLabel="Avaliar lugar"
            onAction={() =>
              router.push({ pathname: '/review/new', params: { placeId: place.id } })
            }
          />
        ) : (
          <View style={styles.stack}>
            {otherReviews.map((r) => (
              <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    gap: spacing.lg,
  },
  section: {
    marginTop: spacing.lg,
  },
  stack: {
    gap: spacing.md,
  },

  summary: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
    gap: spacing.lg,
  },
  summaryMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  summaryLabel: {
    ...typography.caption,
    color: t.text.secondary,
  },
  breakdown: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  breakdownItem: {
    flex: 1,
  },
  breakdownValue: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  breakdownLabel: {
    ...typography.micro,
    color: t.text.muted,
  },
}));
