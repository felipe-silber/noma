import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { PlaceList } from '@/types';
import { GlobeIcon, LockIcon } from './icons/Icons';
import { getPlaceById } from '@/data/places';
import { ListCover } from './ListCover';

interface Props {
  list: PlaceList;
}

export function ListCard({ list }: Props) {
  const placeImages = list.placeIds.map((id) => getPlaceById(id)?.coverImage);
  return (
    <Pressable
      onPress={() => router.push(`/collection/${list.id}`)}
      style={({ pressed }) => [styles.container, { opacity: pressed ? 0.95 : 1 }]}
    >
      <View style={styles.coverWrap}>
        <ListCover coverImage={list.coverImage} images={placeImages} style={styles.cover} />
        <View style={styles.countPill}>
          <Text style={styles.countText}>
            {list.placeIds.length} {list.placeIds.length === 1 ? 'lugar' : 'lugares'}
          </Text>
        </View>
        <View style={styles.privacy}>
          {list.isPublic ? (
            <GlobeIcon size={12} color={colors.textInverse} />
          ) : (
            <LockIcon size={12} color={colors.textInverse} />
          )}
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>{list.title}</Text>
      {list.description ? (
        <Text style={styles.meta} numberOfLines={2}>{list.description}</Text>
      ) : (
        <Text style={styles.meta}>Sua lista</Text>
      )}
    </Pressable>
  );
}

const styles = themed((colors) => ({
  container: {
    width: 248,
  },
  coverWrap: {
    width: '100%',
    height: 150,
    borderRadius: radius.lg,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: spacing.md,
  },
  cover: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surfaceAlt,
  },
  coverEmpty: {
    backgroundColor: colors.surfaceAlt,
  },
  countPill: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.overlay,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  countText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  privacy: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    fontSize: 17,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  meta: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    minHeight: 18,
  },
}));

