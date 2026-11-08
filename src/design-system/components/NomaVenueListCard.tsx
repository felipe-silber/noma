import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BookmarkIcon } from '@/components/icons/Icons';
import { PlaceImage } from '@/components/RestaurantImage';
import type { Place } from '@/types';
import { categoryLabel, cuisineLabel, formatDistance, formatPrice } from '@/utils/format';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { NomaIconButton } from './NomaIconButton';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PressableScale } from './PressableScale';

interface Props {
  place: Place;
  /** Distância em km. `null` quando não há localização. */
  distanceKm?: number | null;
  saved?: boolean;
  onPress?: () => void;
  onToggleSave?: () => void;
  /** Número do ranking, quando a lista é ordenada. */
  position?: number;
  /**
   * Por que este lugar está sendo mostrado.
   *
   * Só em contexto de recomendação. Aparece como etiqueta acima do nome,
   * porque o motivo é o que justifica o card estar ali — e sem ele uma
   * sugestão é indistinguível de uma lista qualquer.
   */
  reason?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Linha de lugar — §7 `NomaVenueListCard`.
 *
 * A peça mais repetida do app: busca por categoria, ranking, folha do mapa,
 * Salvos e Próximos a você. É a mesma em todas, porque um restaurante que
 * muda de forma conforme a tela parece um restaurante diferente.
 *
 * A ordem da informação segue a hierarquia do §10 — "nome > contexto
 * (categoria/bairro) > distância > engajamento social > informações
 * secundárias" — e não a ordem em que os campos existem no banco.
 *
 * A nota é `community` e está rotulada como tal: o §8 proíbe que a média do
 * lugar se confunda com a nota de alguém.
 */
export function NomaVenueListCard({
  place,
  distanceKm,
  saved,
  onPress,
  onToggleSave,
  position,
  reason,
  style,
}: Props) {
  const t = theme;
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);
  const friends = place.friendsVisitedIds?.length ?? 0;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={place.name}
      style={[styles.card, style]}
    >
      {position !== undefined && (
        <Text style={styles.position} maxFontSizeMultiplier={1.3}>
          {position}
        </Text>
      )}

      <PlaceImage place={place} style={styles.image} borderRadius={radius.sm} />

      <View style={styles.body}>
        {!!reason && (
          <Text style={styles.reason} numberOfLines={1}>
            {reason}
          </Text>
        )}

        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>

        <Text style={styles.meta} numberOfLines={1}>
          {cuisine} · {place.neighborhood}
        </Text>

        <View style={styles.stats}>
          {place.reviewCount > 0 ? (
            <NomaRatingBadge
              kind="community"
              value={place.averageOverallRating}
              count={place.reviewCount}
              size="sm"
            />
          ) : (
            <Text style={styles.muted}>Sem avaliações</Text>
          )}

          <Text style={styles.dot}>·</Text>
          <Text style={styles.stat}>{formatPrice(place.priceLevel)}</Text>

          {distanceKm != null && (
            <>
              <Text style={styles.dot}>·</Text>
              <Text style={[styles.stat, tabularNums]}>{formatDistance(distanceKm)}</Text>
            </>
          )}
        </View>

        {/* "Amigos avaliaram" (§7) — em linha própria, nunca misturado com a
            média da comunidade acima. */}
        {friends > 0 && (
          <NomaRatingBadge
            kind="friends"
            value={place.friendsOverallRating ?? place.averageOverallRating}
            count={friends}
            size="sm"
            style={styles.friends}
          />
        )}
      </View>

      {onToggleSave && (
        <NomaIconButton
          icon={(c, s) => (
            // Salvo preenche o marcador além de mudar a cor: o §11 não aceita
            // que o estado dependa só do tom.
            <BookmarkIcon
              size={s}
              color={saved ? t.accent.ink : c}
              fill={saved ? t.accent.ink : undefined}
            />
          )}
          onPress={onToggleSave}
          active={saved}
          size="sm"
          accessibilityLabel={saved ? `Remover ${place.name} dos salvos` : `Salvar ${place.name}`}
        />
      )}
    </PressableScale>
  );
}

const styles = styled((t) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  position: {
    ...typography.h3,
    color: t.text.muted,
    minWidth: 22,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  image: {
    width: layout.venueCardImage,
    height: layout.venueCardImage,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  reason: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.accent.ink,
  },
  name: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  meta: {
    ...typography.caption,
    color: t.text.secondary,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  stat: {
    ...typography.caption,
    color: t.text.primary,
  },
  muted: {
    ...typography.caption,
    color: t.text.muted,
  },
  dot: {
    ...typography.caption,
    color: t.text.muted,
  },
  friends: {
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
  },
}));
