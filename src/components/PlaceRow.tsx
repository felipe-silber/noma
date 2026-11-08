import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Place } from '@/types';
import { StarIcon } from './icons/Icons';
import { FriendsVisited } from './FriendsVisited';
import { categoryLabel, cuisineLabel, formatDistance, formatPrice } from '@/utils/format';
import { useDistanceKm } from '@/store/location';
import { PlaceImage } from './RestaurantImage';

interface Props {
  place: Place;
  /** Número do ranking, quando a lista é ordenada. */
  position?: number;
  /** Ação à direita (marcador, remover...). */
  trailing?: React.ReactNode;
  /** Mostra os amigos que já foram. Desligue em listas longas. */
  showFriends?: boolean;
  onPress?: () => void;
}

/**
 * A linha de um lugar numa lista.
 *
 * É a mesma peça na busca por categoria, no ranking, na folha do mapa e em
 * Salvos. Antes cada tela tinha a sua, com tamanhos e ordem de informação
 * diferentes — o que fazia o mesmo restaurante parecer coisas distintas
 * dependendo de onde você o encontrava.
 *
 * A ordem responde, nesta sequência: que lugar é, de que tipo e onde fica, e
 * só então nota, preço e distância — que são os números de desempate.
 */
export function PlaceRow({ place, position, trailing, showFriends, onPress }: Props) {
  const distanceKm = useDistanceKm(place.coordinates);
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : '';

  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/place/${place.id}`))}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.9 : 1 }]}
    >
      {position !== undefined && <Text style={styles.position}>{position}</Text>}

      <PlaceImage place={place} style={styles.image} borderRadius={12} />

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{place.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {cuisine || categoryLabel(place.category)} · {place.neighborhood}
        </Text>

        {/* Uma linha só: com nome longo e posição de ranking, deixar isto
            quebrar empurrava o card para três alturas diferentes na lista. */}
        <View style={styles.statLine}>
          {place.reviewCount > 0 ? (
            <>
              <StarIcon size={12} color={theme.rating.fill} />
              <Text style={styles.strong}>{place.averageOverallRating.toFixed(1)}</Text>
              <Text style={styles.muted}>({place.reviewCount})</Text>
            </>
          ) : (
            <Text style={styles.muted}>Sem avaliações</Text>
          )}

          <View style={styles.dot} />
          <Text style={styles.strong}>{formatPrice(place.priceLevel)}</Text>

          {distanceKm !== null && (
            <>
              <View style={styles.dot} />
              <Text style={styles.strong}>{formatDistance(distanceKm)}</Text>
            </>
          )}
        </View>

        {showFriends && <FriendsVisited place={place} style={{ marginTop: 4 }} />}
      </View>

      {trailing}
    </Pressable>
  );
}

const styles = styled((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: t.bg.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.border.subtle,
    padding: spacing.sm,
  },
  position: {
    ...typography.display,
    fontSize: 17,
    minWidth: 20,
    textAlign: 'center',
    color: t.border.subtle,
  },
  image: {
    width: 72,
    height: 72,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  name: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.text.primary,
  },
  meta: {
    ...typography.caption,
    fontSize: 12.5,
    color: t.text.secondary,
  },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  strong: {
    ...typography.body,
    fontSize: 12.5,
    color: t.text.primary,
  },
  muted: {
    ...typography.body,
    fontSize: 12.5,
    color: t.text.muted,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    marginHorizontal: 2,
    backgroundColor: t.border.subtle,
  },
}));
