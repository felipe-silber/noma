import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { PlaceImage } from '@/components/RestaurantImage';
import type { Place } from '@/types';
import { categoryLabel, cuisineLabel } from '@/utils/format';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PressableScale } from './PressableScale';

interface Props {
  place: Place;
  position: number;
  /**
   * Quantas PESSOAS DISTINTAS visitaram — é por isto que a lista é ordenada.
   *
   * O §9 é explícito: "ambos ordenados por visitantes distintos, não por
   * nota". Passar aqui o total de visitas (que conta a mesma pessoa várias
   * vezes) daria um ranking diferente do que o §9 pede.
   */
  visitorCount: number;
  /** De quem é o ranking. Muda o que conta como metadado. */
  scope: 'friends' | 'community';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Linha de ranking — §7 `NomaRankingRow`.
 *
 * Posições 1–3 recebem tratamento distinto das demais (§7): o número cresce e
 * ganha o bordô. É hierarquia tipográfica, não medalha colorida — o §6 não
 * quer emoji e o §11 não quer significado apoiado só em cor, então a posição
 * se lê pelo tamanho e pelo peso antes de se ler pela cor.
 *
 * A nota é metadado opcional e só no escopo da comunidade (§9) — porque a
 * lista não está ordenada por ela, e mostrá-la em destaque faria o usuário
 * ler a ordem errada.
 */
export function NomaRankingRow({
  place,
  position,
  visitorCount,
  scope,
  onPress,
  style,
}: Props) {
  const t = theme;
  const podium = position <= 3;
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${position}º lugar, ${place.name}, ${visitorCount} ${
        visitorCount === 1 ? 'pessoa' : 'pessoas'
      }`}
      style={[styles.row, style]}
    >
      <Text
        style={[
          styles.position,
          podium ? styles.positionPodium : styles.positionRest,
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {position}
      </Text>

      <PlaceImage place={place} style={styles.image} borderRadius={radius.xs} />

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {cuisine} · {place.neighborhood}
        </Text>
      </View>

      <View style={styles.trailing}>
        {/* O número que define a ordem fica em destaque; a nota, se vier,
            fica abaixo e menor. */}
        <Text style={[styles.visitors, tabularNums]}>{visitorCount}</Text>
        <Text style={styles.visitorsLabel}>
          {scope === 'friends'
            ? visitorCount === 1
              ? 'amigo'
              : 'amigos'
            : visitorCount === 1
              ? 'pessoa'
              : 'pessoas'}
        </Text>

        {scope === 'community' && place.reviewCount > 0 && (
          <NomaRatingBadge
            kind="community"
            value={place.averageOverallRating}
            size="sm"
            style={{ marginTop: 2 }}
          />
        )}
      </View>
    </PressableScale>
  );
}

const styles = styled((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  position: {
    minWidth: 30,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  positionPodium: {
    ...typography.h2,
    color: t.accent.ink,
  },
  positionRest: {
    ...typography.cardTitle,
    color: t.text.muted,
  },
  image: {
    width: 52,
    height: 52,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    ...typography.bodyMedium,
    color: t.text.primary,
  },
  meta: {
    ...typography.caption,
    color: t.text.secondary,
  },
  trailing: {
    alignItems: 'flex-end',
  },
  visitors: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  visitorsLabel: {
    ...typography.micro,
    color: t.text.muted,
    marginTop: -2,
  },
}));
