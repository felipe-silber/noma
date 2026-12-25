/**
 * Avaliação em lista (Estabelecimento-Avaliacoes, avaliações do perfil):
 * autor, selo "Amigo", data, estrelas + nota, trecho em Fraunces, fotos,
 * curtidas, "Foi com" e link do TikTok.
 */
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useApp } from '@/store/AppContext';
import type { Review } from '@/types';
import { colors, fonts, radius } from '@/theme';
import { Avatar, Icon, Stars, formatScore, timeAgo } from '@/ui';
import { styled } from '@/design-system';

const videoSource = (url: string) => (/instagram\.com/i.test(url) ? 'Instagram' : 'TikTok');

export function ReviewItem({
  review,
  friend,
  last,
  showPlace,
}: {
  review: Review;
  /** Autor é alguém que a pessoa segue. */
  friend?: boolean;
  last?: boolean;
  /** Mostra o nome do lugar no lugar do autor (perfil). */
  showPlace?: boolean;
}) {
  const { toggleLike } = useApp();
  const [liked, setLiked] = useState(!!review.likedByMe);
  const [likes, setLikes] = useState(review.likes ?? 0);
  const name = showPlace ? review.place?.name ?? '' : review.user?.name ?? review.user?.username ?? 'Alguém';
  const companions = review.companions ?? [];

  const like = () => {
    toggleLike(review.id, liked);
    setLiked(!liked);
    setLikes((n) => Math.max(0, n + (liked ? -1 : 1)));
  };

  const open = () => router.push({ pathname: '/review/[id]', params: { id: review.id } });

  return (
    <Pressable onPress={open} accessibilityRole="button" style={({ pressed }) => [styles.wrap, !last && styles.divider, pressed && styles.pressed]}>
      <View style={styles.head}>
        <Pressable
          onPress={() =>
            showPlace
              ? review.place && router.push({ pathname: '/place/[id]', params: { id: review.place.id } })
              : review.user && router.push({ pathname: '/user/[id]', params: { id: review.user.id } })
          }
          style={styles.user}
          hitSlop={4}
        >
          {!showPlace ? <Avatar uri={review.user?.avatar} name={name} size={36} /> : null}
          <View style={styles.flex1}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {name}
              </Text>
              {friend ? (
                <View style={styles.friendTag}>
                  <Text style={styles.friendText}>Amigo</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.date}>{timeAgo(review.createdAt)}</Text>
          </View>
        </Pressable>
        <View style={styles.score}>
          <Stars value={review.overallRating} size={11} />
          <Text style={styles.scoreText}>{formatScore(review.overallRating).replace(',0', '')}</Text>
        </View>
      </View>

      {review.reviewText ? (
        <Text style={styles.text} numberOfLines={3}>
          {review.reviewText}
        </Text>
      ) : null}

      {review.photos?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
          {review.photos.map((p, i) => (
            <Image key={`${p.uri}-${i}`} source={{ uri: p.uri }} style={styles.photo} contentFit="cover" transition={150} />
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.foot}>
        <Pressable
          onPress={like}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Descurtir' : 'Curtir'}
          accessibilityState={{ selected: liked }}
          style={styles.likes}
        >
          <Icon name="heart" size={15} color={liked ? colors.brand : colors.inkMuted} fill={liked ? colors.brand : 'none'} />
          <Text style={styles.footText}>{likes}</Text>
        </Pressable>
        {companions.length > 0 ? (
          <Text style={[styles.footText, styles.flex1]} numberOfLines={1}>
            Foi com <Text style={styles.footBold}>{companions.map((c) => c.name.split(' ')[0]).join(', ')}</Text>
          </Text>
        ) : (
          <View style={styles.flex1} />
        )}
        {review.tiktokUrl ? (
          <Pressable
            onPress={() => Linking.openURL(review.tiktokUrl!).catch(() => undefined)}
            hitSlop={10}
            accessibilityRole="link"
            accessibilityLabel={`Ver no ${videoSource(review.tiktokUrl)}`}
            style={styles.tiktok}
          >
            <Icon name="play" size={12} color={colors.brand} />
            <Text style={styles.tiktokText}>{videoSource(review.tiktokUrl)}</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  wrap: { paddingVertical: 20, gap: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  pressed: { opacity: 0.8 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  user: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  friendTag: { borderRadius: 99, backgroundColor: colors.brandTint, paddingHorizontal: 8, paddingVertical: 2 },
  friendText: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.brand },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  score: { alignItems: 'flex-end', gap: 3 },
  scoreText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
  text: { fontFamily: fonts.headingMedium, fontSize: 15, lineHeight: 23, color: colors.inkSoft },
  photos: { gap: 6 },
  photo: { width: 84, height: 84, borderRadius: radius.field, backgroundColor: colors.photo },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footText: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  footBold: { fontFamily: fonts.bodySemi, color: colors.ink },
  tiktok: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tiktokText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
}));
