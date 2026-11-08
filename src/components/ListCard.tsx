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
            <GlobeIcon size={12} color={theme.bg.surface} />
          ) : (
            <LockIcon size={12} color={theme.bg.surface} />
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

const styles = styled((t) => ({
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
    backgroundColor: t.bg.surfaceAlt,
  },
  coverEmpty: {
    backgroundColor: t.bg.surfaceAlt,
  },
  countPill: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    backgroundColor: t.overlay.scrim,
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
    backgroundColor: t.overlay.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
    fontSize: 17,
    color: t.text.primary,
    marginBottom: 4,
  },
  meta: {
    ...typography.body,
    color: t.text.secondary,
    minHeight: 18,
  },
}));

