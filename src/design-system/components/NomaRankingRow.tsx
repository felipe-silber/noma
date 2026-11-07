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
   * O número que define a ordem da lista.
   *
   * O §9 quer PESSOAS DISTINTAS: "ambos ordenados por visitantes distintos,
   * não por nota". Hoje a API não expõe isso — `/rankings?metric=visited`
   * ordena por `totalVisits`, que conta a mesma pessoa várias vezes. Por
   * isso `countUnit` existe: enquanto o backend não agrupar por usuário,
   * quem chama passa 'visits' e o rótulo diz a verdade.
   */
  visitorCount: number;
  /**
   * O que o número conta. 'people' é o alvo do §9; 'visits' é o que a API
   * entrega hoje. Rotular visitas como pessoas seria informação falsa na
   * tela, não um arredondamento de design.
   */
  countUnit?: 'people' | 'visits';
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
  countUnit = 'people',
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
      accessibilityLabel={`${position}º lugar, ${place.name}, ${visitorCount} ${unitLabel(
        visitorCount,
        countUnit,
        scope,
      )}`}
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
        <Text style={styles.visitorsLabel}>{unitLabel(visitorCount, countUnit, scope)}</Text>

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

/** Substantivo do contador, conforme o que ele de fato conta. */
function unitLabel(n: number, unit: 'people' | 'visits', scope: 'friends' | 'community'): string {
  if (unit === 'visits') return n === 1 ? 'visita' : 'visitas';
  if (scope === 'friends') return n === 1 ? 'amigo' : 'amigos';
  return n === 1 ? 'pessoa' : 'pessoas';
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
