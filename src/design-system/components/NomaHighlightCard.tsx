import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { PlaceImage } from '@/components/RestaurantImage';
import type { Place } from '@/types';
import { categoryLabel, cuisineLabel } from '@/utils/format';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PhotoScrim } from './PhotoScrim';
import { PressableScale } from './PressableScale';

interface Props {
  place: Place;
  /** `carousel` tem largura fixa dada pelo pai; `full` ocupa a coluna. */
  variant?: 'carousel' | 'full';
  width?: number;
  /** Etiqueta editorial no topo — "Destaque da semana". */
  eyebrow?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Card de destaque — §7 `NomaHighlightCard`.
 *
 * "Fotografia + título, categoria, amigos que avaliaram" (§7). É a peça mais
 * editorial do app: a foto ocupa o card inteiro e o texto mora sobre ela, no
 * rodapé, atrás do véu do §10.
 *
 * A nota só aparece quando é de amigos. A média da comunidade fica de fora
 * de propósito: num card de descoberta grande, um número sobre a foto compete
 * com o nome, e quem decide ir a um lugar por indicação olha quem foi, não a
 * média geral — que está a um toque de distância na página do lugar.
 */
export function NomaHighlightCard({
  place,
  variant = 'carousel',
  width,
  eyebrow,
  onPress,
  style,
}: Props) {
  const friends = place.friendsVisitedIds?.length ?? 0;
  const cuisine = place.cuisine[0] ? cuisineLabel(place.cuisine[0]) : categoryLabel(place.category);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={place.name}
      style={[
        styles.card,
        variant === 'carousel' ? styles.carousel : styles.full,
        width ? { width } : null,
        style,
      ]}
    >
      <PlaceImage place={place} style={styles.image} borderRadius={radius.lg} priority />

      <PhotoScrim height={0.7} />

      {!!eyebrow && (
        <View style={styles.eyebrowBox}>
          <Text style={styles.eyebrow} numberOfLines={1}>
            {eyebrow}
          </Text>
        </View>
      )}

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={2}>
          {place.name}
        </Text>

        <Text style={styles.meta} numberOfLines={1}>
          {cuisine} · {place.neighborhood}
        </Text>

        {friends > 0 && (
          <NomaRatingBadge
            kind="friends"
            value={place.friendsOverallRating ?? place.averageOverallRating}
            count={friends}
            size="sm"
            onPhoto
            style={styles.badge}
          />
        )}
      </View>
    </PressableScale>
  );
}

const styles = styled((t) => ({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
    justifyContent: 'flex-end',
  },
  carousel: {
    // Levemente mais alto que largo: dá espaço para o texto no rodapé sem o
    // card virar um banner.
    aspectRatio: 1.15,
  },
  full: {
    aspectRatio: 1.6,
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  eyebrowBox: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: t.accent.fill,
  },
  eyebrow: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.onAccent,
  },
  content: {
    padding: spacing.lg,
    gap: 3,
  },
  name: {
    ...typography.h3,
    color: t.text.onAccent,
  },
  meta: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.82)',
  },
  badge: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
}));
