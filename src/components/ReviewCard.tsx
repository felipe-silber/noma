import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Review } from '@/types';
import { Avatar } from './Avatar';
import { CategoryRatings } from './CategoryRatings';
import { RatingStars } from './RatingStars';
import { HeartIcon } from './icons/Icons';
import { useApp } from '@/store/AppContext';
import { getUserById } from '@/data/users';
import { getPlaceById } from '@/data/places';
import { relativeDate } from '@/utils/format';
import { PlaceImage } from '@/components/RestaurantImage';

interface Props {
  review: Review;
  showPlace?: boolean;
}

export function ReviewCard({ review, showPlace = true }: Props) {
  const { toggleLike } = useApp();
  const user = review.user ?? getUserById(review.userId);
  const place = review.place ?? getPlaceById(review.placeId);

  if (!user || !place) return null;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => router.push(`/user/${user.id}`)}
        style={({ pressed }) => [styles.header, { opacity: pressed ? 0.8 : 1 }]}
      >
        <Avatar uri={user.avatar} size={36} />
        <View style={styles.headerText}>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.timestamp}>{relativeDate(review.createdAt)}</Text>
        </View>
      </Pressable>

      {showPlace && (
        <Pressable
          onPress={() => router.push(`/place/${place.id}`)}
          style={({ pressed }) => [styles.placeRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <PlaceImage place={place} style={styles.placeImage} />
          <View style={styles.placeBody}>
            <Text style={styles.placeName} numberOfLines={1}>{place.name}</Text>
            <Text style={styles.placeMeta} numberOfLines={1}>
              {place.neighborhood} · {place.city}
            </Text>
          </View>
        </Pressable>
      )}

      <View style={styles.ratingRow}>
        <RatingStars value={review.overallRating} size={14} showNumber />
        <Text style={styles.visitDate}>visitou em {relativeDate(review.visitDate)}</Text>
      </View>

      <CategoryRatings
        food={review.foodRating}
        service={review.serviceRating}
        atmosphere={review.atmosphereRating}
      />

      <Text style={styles.text}>{review.reviewText}</Text>

      {review.photos.length > 0 && (
        <View style={styles.photos}>
          {review.photos.slice(0, 3).map((p, i) => (
            <Image key={i} source={{ uri: p.uri }} style={styles.photo} />
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <Pressable
          onPress={() => toggleLike(review.id)}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
        >
          <HeartIcon
            size={18}
            color={review.likedByMe ? theme.status.error : theme.text.secondary}
            fill={review.likedByMe ? theme.status.error : undefined}
          />
          <Text style={styles.actionText}>{review.likes}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    backgroundColor: t.bg.canvas || t.bg.surface,
    borderRadius: (radius as any).DEFAULT ?? radius.md,
    borderWidth: 0.5,
    borderColor: t.border.subtle || t.border.subtle,
    padding: spacing.md,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  userName: {
    ...typography.cardTitle,
    color: t.text.primary || t.text.primary,
  },
  timestamp: {
    ...typography.caption,
    color: t.text.secondary || t.text.muted,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    backgroundColor: t.bg.surface || t.bg.canvas,
    borderRadius: (radius as any).md ?? 6,
  },
  placeImage: {
    width: 44,
    height: 44,
    borderRadius: (radius as any).sm ?? 2,
    backgroundColor: t.bg.surfaceAlt,
  },
  placeBody: {
    flex: 1,
  },
  placeName: {
    ...typography.cardTitle,
    fontSize: 15,
    color: t.text.primary || t.text.primary,
  },
  placeMeta: {
    ...typography.caption,
    color: t.text.secondary || t.text.secondary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  visitDate: {
    ...typography.caption,
    color: t.text.secondary || t.text.muted,
  },
  text: {
    ...typography.body,
    color: t.text.primary || t.text.primary,
  },
  photos: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  photo: {
    flex: 1,
    height: 100,
    borderRadius: (radius as any).sm ?? 2,
    backgroundColor: t.bg.surfaceAlt,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xl,
    paddingTop: spacing.sm,
    borderTopWidth: 0.5,
    borderTopColor: t.border.subtle || t.border.subtle,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionText: {
    ...typography.caption,
    color: t.text.secondary || t.text.secondary,
    fontWeight: '400',
  },
}));
