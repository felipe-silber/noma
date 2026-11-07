import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, spacing, typography } from '@/theme';
import { Review } from '@/types';
import { VisitInfo, visitLabel } from '@/utils/visits';
import { Avatar } from './Avatar';
import { HeartIcon, StarIcon, UsersIcon } from './icons/Icons';
import { getUserById } from '@/data/users';
import { getPlaceById } from '@/data/places';
import { relativeDate } from '@/utils/format';
import { RestaurantImage } from '@/components/RestaurantImage';

interface Props {
  review: Review;
  /**
   * Numeração da visita quando o autor avaliou o mesmo lugar mais de uma vez.
   * Um total de 1 não rende selo — não há o que distinguir.
   */
  visit?: VisitInfo;
  /**
   * Cartão completo — foto grande, texto do review e curtidas. É o formato de
   * "Últimas Avaliações" no perfil, onde o review é o conteúdo da seção e não
   * um item de uma lista de atividade.
   */
  detailed?: boolean;
}

/**
 * O review como uma linha de atividade.
 *
 * Quadrado do lugar à esquerda, quem avaliou e quando acima, o nome do lugar em
 * destaque e a nota à direita. A linha responde "quem foi onde, e gostou?" sem
 * pedir uma rolagem inteira por item — é o formato que se repete no feed, nos
 * amigos e na página do lugar.
 */
export function CompactReviewCard({ review, visit, detailed }: Props) {
  const user = review.user ?? getUserById(review.userId);
  const place = review.place ?? getPlaceById(review.placeId);
  if (!user || !place) return null;

  const photo = review.photos?.[0]?.uri;
  const companions = review.companions ?? [];

  if (detailed) {
    return (
      <Pressable
        onPress={() => router.push(`/review/${review.id}`)}
        style={({ pressed }) => [styles.card, { opacity: pressed ? 0.95 : 1 }]}
      >
        <View style={styles.cardHead}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.cardPlace} numberOfLines={1}>
              {place.name}
              <Text style={styles.cardWhen}>{'  ·  '}Há {relativeDate(review.createdAt)}</Text>
            </Text>
            <Text style={styles.cardWhere} numberOfLines={1}>
              {place.neighborhood}, {place.city}
            </Text>
          </View>
          <View style={styles.ratingPill}>
            <StarIcon size={11} color={colors.star} />
            <Text style={styles.ratingPillText}>{review.overallRating.toFixed(1)}</Text>
          </View>
        </View>

        <RestaurantImage
          uri={photo ?? place.coverImage}
          name={place.name}
          category={place.category}
          source={photo ? undefined : place.coverImageSource}
          style={styles.cardPhoto}
          borderRadius={12}
        />

        {!!review.reviewText && (
          <Text style={styles.cardText} numberOfLines={6}>{review.reviewText}</Text>
        )}

        <View style={styles.cardLikes}>
          <HeartIcon size={15} color={colors.textSecondary} />
          <Text style={styles.cardLikesText}>{review.likes}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => router.push(`/review/${review.id}`)}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.9 : 1 }]}
    >
      <RestaurantImage
        uri={photo ?? place.coverImage}
        name={place.name}
        category={place.category}
        source={photo ? undefined : place.coverImageSource}
        style={styles.thumb}
        borderRadius={14}
      />

      <View style={styles.body}>
        <View style={styles.whoRow}>
          <Avatar uri={user.avatar} size={22} />
          <Text style={styles.who} numberOfLines={1}>
            {user.username} · há {relativeDate(review.createdAt)}
          </Text>
        </View>

        <Text style={styles.title} numberOfLines={1}>{place.name}</Text>

        {!!review.reviewText && (
          // Uma linha só, com reticências: dá o tom da avaliação sem transformar
          // a linha de atividade num cartão de texto.
          <Text style={styles.excerpt} numberOfLines={1} ellipsizeMode="tail">
            {review.reviewText}
          </Text>
        )}

        {(companions.length > 0 || (visit && visit.total > 1)) && (
          <View style={styles.subRow}>
            {visit && visit.total > 1 && (
              <Text style={styles.sub} numberOfLines={1}>
                {visitLabel(visit.number)} de {visit.total}
              </Text>
            )}
            {companions.length > 0 && (
              <>
                <UsersIcon size={10} color={colors.textTertiary} />
                <Text style={styles.sub} numberOfLines={1}>
                  {companions.length === 1
                    ? `Com ${companions[0].name}`
                    : `Com ${companions.length} pessoas`}
                </Text>
              </>
            )}
          </View>
        )}
      </View>

      <View style={styles.rating}>
        <StarIcon size={14} color={colors.star} />
        <Text style={styles.ratingText}>
          {review.overallRating.toFixed(1).replace('.', ',')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  // ---- linha de atividade (padrão) ----
  // Cartão branco sobre o creme da página: cada review se separa do vizinho
  // sem precisar de uma régua entre eles.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  whoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  who: {
    ...typography['meta-data'],
    fontSize: 13,
    flex: 1,
    minWidth: 0,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  title: {
    ...typography['body-lg'],
    fontSize: 17,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  excerpt: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sub: {
    ...typography['meta-data'],
    fontSize: 11,
    color: colors.textTertiary,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: spacing.sm,
  },
  ratingText: {
    ...typography['body-lg'],
    fontSize: 17,
    color: colors.primary ?? colors.bordeaux,
  },

  // ---- cartão completo (perfil) ----
  card: {
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  cardPlace: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  cardWhen: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors.textTertiary,
  },
  cardWhere: {
    ...typography['meta-data'],
    fontSize: 12,
    marginTop: 2,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  ratingPillText: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors.primary ?? colors.bordeaux,
  },
  cardPhoto: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
  },
  cardText: {
    ...typography['body-md'],
    fontSize: 14,
    lineHeight: 21,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  cardLikes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardLikesText: {
    ...typography['meta-data'],
    fontSize: 13,
    color: colors.textSecondary,
  },
}));
