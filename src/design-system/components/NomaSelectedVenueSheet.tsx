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
import { PressableScale } from './PressableScale';

interface Props {
  place: Place;
  distanceKm?: number | null;
  onPressDetails: () => void;
  style?: StyleProp<ViewStyle>;
}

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
 */
export function NomaSelectedVenueSheet({ place, distanceKm, onPressDetails, style }: Props) {
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);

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

          {distanceKm != null && (
            <Text style={[styles.distance, tabularNums]}>{formatDistance(distanceKm)}</Text>
          )}
        </View>
      </PressableScale>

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
  distance: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 2,
  },
}));
