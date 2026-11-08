import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronRightIcon } from '@/components/icons/Icons';
import { PlaceImage } from '@/components/RestaurantImage';
import type { Place } from '@/types';
import { categoryLabel, cuisineLabel, formatDistance } from '@/utils/format';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { NomaButton } from './NomaButton';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PressableScale } from './PressableScale';

interface Props {
  place: Place;
  distanceKm?: number | null;
  onPressDetails: () => void;
  style?: StyleProp<ViewStyle>;
}

const MAX_ADDRESS_LINES = 2;

/**
 * Card do pino selecionado — §7 `NomaSelectedVenueSheet`.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * UMA AÇÃO SÓ: "VER DETALHES".
 *
 * O §7 define o conteúdo — "foto, nome, categoria, bairro, distância e
 * **somente 'Ver detalhes'**" — e o §9 repete em negativo: "Sem Ligar,
 * Rotas ou Compartilhar nesse cartão."
 *
 * O card anterior do Explorar tinha "Como chegar" e "Ver o lugar" lado a
 * lado, além de horário de funcionamento e avatares de amigos. A razão da
 * regra é que este card aparece sobre o mapa, no meio de uma busca: ele
 * responde "é este?" e nada mais. Rotas e telefone pertencem à página do
 * lugar, depois que a pessoa decidiu.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Endereço, nota da comunidade e "amigos foram" são acréscimos pedidos
 * depois, fora da lista do §7. Não conflitam com a regra: o que o §9 proíbe
 * aqui são AÇÕES que pertencem à página do lugar (ligar, rotas,
 * compartilhar). Informação que ajuda a responder "é este?" é justamente o
 * trabalho deste card.
 */
export function NomaSelectedVenueSheet({ place, distanceKm, onPressDetails, style }: Props) {
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);
  const friends = place.friendsVisitedIds?.length ?? 0;

  return (
    <View style={[styles.card, style]}>
      <PressableScale
        onPress={onPressDetails}
        accessibilityRole="button"
        accessibilityLabel={place.name}
        style={styles.row}
      >
        <PlaceImage place={place} style={styles.image} borderRadius={radius.sm} />

        <View style={styles.body}>
          <Text style={styles.overline} numberOfLines={1}>
            {place.neighborhood} · {cuisine}
          </Text>

          <Text style={styles.name} numberOfLines={2}>
            {place.name}
          </Text>

          {!!place.address && (
            <Text style={styles.address} numberOfLines={MAX_ADDRESS_LINES}>
              {place.address}
            </Text>
          )}

          <View style={styles.stats}>
            {place.reviewCount > 0 && (
              <NomaRatingBadge
                kind="community"
                value={place.averageOverallRating}
                count={place.reviewCount}
                size="sm"
              />
            )}
            {distanceKm != null && (
              <>
                {place.reviewCount > 0 && <Text style={styles.dot}>·</Text>}
                <Text style={[styles.distance, tabularNums]}>{formatDistance(distanceKm)}</Text>
              </>
            )}
          </View>
        </View>
      </PressableScale>

      {/* Tag de amigos em linha própria: o §11 pede ícone e texto, não só
          cor, para separar o social da média da comunidade acima. */}
      {friends > 0 && (
        <NomaRatingBadge
          kind="friends"
          value={place.friendsOverallRating ?? place.averageOverallRating}
          count={friends}
          size="sm"
          style={styles.friends}
        />
      )}

      <NomaButton
        label="Ver detalhes"
        onPress={onPressDetails}
        fullWidth
        icon={(c, s) => <ChevronRightIcon size={s} color={c} />}
      />
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: t.bg.surface,
    ...t.elevation.floating,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  image: {
    width: 84,
    height: 84,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  overline: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.accent.ink,
  },
  name: {
    ...typography.h3,
    color: t.text.primary,
  },
  address: {
    ...typography.caption,
    color: t.text.secondary,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
    flexWrap: 'wrap',
  },
  distance: {
    ...typography.caption,
    color: t.text.primary,
  },
  dot: {
    ...typography.caption,
    color: t.text.muted,
  },
  friends: {
    alignSelf: 'flex-start',
    marginTop: -spacing.sm,
  },
}));
