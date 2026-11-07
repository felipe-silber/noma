import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { Collection } from '@/types';
import { Avatar } from './Avatar';
import { HeartFilledIcon } from './icons/Icons';
import { collectionCreator } from '@/data/collections';

interface Props {
  collection: Collection;
}

export function CollectionCard({ collection }: Props) {
  const creator = collectionCreator(collection);
  const count = collection.placeIds.length;

  return (
    <Pressable
      onPress={() => router.push(`/collection/${collection.id}`)}
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1 }]}
    >
      <View style={styles.coverWrap}>
        <Image source={{ uri: collection.coverImage }} style={styles.cover} />
        <View style={styles.countPill}>
          <Text style={styles.countText}>{count} lugares</Text>
        </View>
      </View>
      <Text style={styles.title} numberOfLines={2}>{collection.title}</Text>
      {collection.description && (
        <Text style={styles.desc} numberOfLines={2}>{collection.description}</Text>
      )}
      <View style={styles.footer}>
        <View style={styles.creator}>
          {creator && <Avatar uri={creator.avatar} size={20} />}
          <Text style={styles.creatorName} numberOfLines={1}>
            {creator ? creator.name.split(' ')[0] : 'noma'}
          </Text>
        </View>
        <View style={styles.likes}>
          <HeartFilledIcon size={12} color={colors.accent} />
          <Text style={styles.likesText}>{collection.likes}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  card: {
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
  title: {
    ...typography.h3,
    fontSize: 17,
    color: colors.textPrimary,
  },
  desc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 4,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  creator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  creatorName: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  likes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likesText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '400',
  },
}));
