/**
 * Avaliacao-Detalhe: foto do prato com cartão de vidro (nota geral + preço
 * por pessoa), lugar, autor com Seguir, Comida / Serviço / Ambiente em
 * estrelas, texto, "Foi com" e a barra fixa com Ver vídeo (TikTok/Instagram) + curtir.
 * Salvar abre Salvar-Lista (do lugar); compartilhar abre Compartilhar-Avaliacao.
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { profileService, reviewsService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { getPlaceById } from '@/data/places';
import { getReviewById } from '@/data/reviews';
import { getUserById } from '@/data/users';
import { runtimeFriends } from '@/data/runtime';
import { showContentMenu } from '@/features/moderation/contentMenu';
import { SaveToListSheet } from '@/features/place/SaveToListSheet';
import { ShareReviewSheet } from '@/features/share/ShareReviewSheet';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import type { Review } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { colors, fonts, radius } from '@/theme';
import {
  Avatar,
  AvatarStack,
  EmptyState,
  Glass,
  Icon,
  PrimaryButton,
  RatingRows,
  RoundButton,
  RoundButtonGroup,
  Stars,
  formatDate,
  formatScore,
} from '@/ui';
import { styled } from '@/design-system';

const HERO = 360;

export default function ReviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { reviews, user: me, toggleLike, removeReview } = useApp();
  const toast = useToast();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [saveOpen, setSaveOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [following, setFollowing] = useState<boolean | null>(null);
  const [likeOverlay, setLikeOverlay] = useState<{ liked: boolean; likes: number } | null>(null);

  const local = useMemo(() => reviews.find((r) => r.id === id) ?? getReviewById(id ?? ''), [reviews, id]);
  const { data: review, refetch, ready: reviewReady, loading: reviewLoading } = useApiData<Review | undefined>(
    () => reviewsService.detail(id ?? ''),
    local,
    [id],
  );

  const mounted = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!mounted.current) {
        mounted.current = true;
        return;
      }
      refetch();
    }, [refetch]),
  );

  const refresh = useRefresh([{ refetch, loading: reviewLoading }]);
  const ready = useScreenReady({ ready: reviewReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  const author = review ? review.user ?? getUserById(review.userId) : undefined;
  const place = review ? review.place ?? getPlaceById(review.placeId) : undefined;

  if (!review || !author || !place) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="star"
          title="Avaliação não encontrada"
          text="Ela pode ter sido removida pelo autor."
          action={{ label: 'Voltar', onPress: () => router.back() }}
        />
      </View>
    );
  }

  const isMe = author.id === me.id;
  const isFriend = following ?? (runtimeFriends() ?? []).some((f) => f.id === author.id);
  const liked = likeOverlay?.liked ?? review.likedByMe ?? false;
  const likes = likeOverlay?.likes ?? review.likes ?? 0;
  const photos = (review.photos ?? []).map((p) => p.uri).filter(Boolean);
  const companions = review.companions ?? [];

  const onLike = () => {
    setLikeOverlay({ liked: !liked, likes: Math.max(0, likes + (liked ? -1 : 1)) });
    toggleLike(review.id, liked);
  };

  const follow = async () => {
    const next = !isFriend;
    setFollowing(next);
    try {
      await (next ? profileService.follow(author.id) : profileService.unfollow(author.id));
    } catch {
      setFollowing(!next);
    }
  };

  const more = () => {
    if (!isMe) {
      showContentMenu({
        kind: 'review',
        id: review.id,
        label: place.name,
        author: { id: author.id, username: author.username },
        onBlocked: () => router.back(),
        notify: { success: toast.showSuccess, error: toast.showError },
      });
      return;
    }
    const edit = () => router.push({ pathname: '/review/new', params: { reviewId: review.id } });
    const del = () =>
      Alert.alert(
        'Excluir avaliação?',
        'Ela some do seu perfil e do lugar, e a nota do lugar é recalculada. Não dá para desfazer.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Excluir',
            style: 'destructive',
            onPress: async () => {
              if (await removeReview(review.id)) router.back();
            },
          },
        ],
      );
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Editar avaliação', 'Excluir avaliação', 'Cancelar'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (i) => (i === 0 ? edit() : i === 1 ? del() : undefined),
      );
    } else {
      Alert.alert('Sua avaliação', undefined, [
        { text: 'Editar', onPress: edit },
        { text: 'Excluir', style: 'destructive', onPress: del },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  };

  const sub = [place.neighborhood || null, place.cuisine?.[0] ? cuisineLabel(place.cuisine[0]) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        refreshControl={refresh.control}
      >
        {/* Foto do prato */}
        <View style={{ height: HERO }}>
          {photos.length > 0 ? (
            <FlatList
              horizontal
              pagingEnabled
              data={photos}
              keyExtractor={(u, i) => `${i}-${u}`}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={{ width, height: HERO }} contentFit="cover" transition={180} />
              )}
            />
          ) : (
            <PlaceImage place={place} borderRadius={0} style={StyleSheet.absoluteFill} priority />
          )}
          <Glass variant="clear" radius={26} style={styles.scoreCard}>
            <View style={styles.scoreLeft}>
              <Text style={styles.scoreBig}>{formatScore(review.overallRating)}</Text>
              <View style={styles.scoreMeta}>
                <Stars value={review.overallRating} size={13} color={colors.star} off={colors.starOffOnPhoto} />
                <Text style={styles.scoreLabel}>Nota geral</Text>
              </View>
            </View>
            {review.pricePerPerson > 0 ? (
              <View style={styles.priceBox}>
                <Text style={styles.price}>R$ {Math.round(review.pricePerPerson)}</Text>
                <Text style={styles.priceLabel}>por pessoa</Text>
              </View>
            ) : null}
          </Glass>
          {photos.length > 1 ? (
            <View style={styles.dots}>
              {photos.map((_, i) => (
                <View key={i} style={[styles.dotSmall, i === photoIndex && styles.dotOn]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Pressable
            onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
            accessibilityRole="link"
            style={styles.titleBlock}
          >
            <Text style={styles.name}>{place.name}</Text>
            {sub ? <Text style={styles.sub}>{sub}</Text> : null}
          </Pressable>

          <View style={styles.authorRow}>
            <Pressable
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: author.id } })}
              style={styles.author}
              accessibilityRole="link"
            >
              <Avatar uri={author.avatar} name={author.name} size={40} />
              <View style={styles.flex1}>
                <Text style={styles.authorName} numberOfLines={1}>
                  {author.name}
                </Text>
                <Text style={styles.authorMeta} numberOfLines={1}>
                  @{author.username} · {formatDate(review.visitDate || review.createdAt)}
                </Text>
              </View>
            </Pressable>
            {!isMe ? (
              <Pressable onPress={follow} accessibilityRole="button" accessibilityState={{ selected: isFriend }}>
                <Glass variant="light" radius={17} style={styles.followBtn}>
                  <Text style={styles.followText}>{isFriend ? 'Seguindo' : 'Seguir'}</Text>
                </Glass>
              </Pressable>
            ) : null}
          </View>

          <Glass variant="light" radius={24} style={styles.ratings}>
            <RatingRows
              food={review.foodRating}
              service={review.serviceRating}
              ambience={review.atmosphereRating}
              starSize={20}
            />
          </Glass>

          {review.reviewText ? <Text style={styles.text}>{review.reviewText}</Text> : null}

          {companions.length > 0 ? (
            <View style={styles.withRow}>
              <AvatarStack
                people={companions.map((c, i) => ({ id: c.id ?? `g${i}`, name: c.name, avatarUrl: c.id ? getUserById(c.id)?.avatar : null }))}
                size={32}
                max={2}
              />
              <Text style={styles.withText} numberOfLines={1}>
                Foi com{' '}
                <Text style={styles.withBold}>
                  {companions
                    .slice(0, 2)
                    .map((c) => c.name.split(' ')[0])
                    .join(', ')}
                  {companions.length > 2 ? ` +${companions.length - 2}` : ''}
                </Text>
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Topo sobre a foto */}
      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" onPress={() => router.back()} />
        <RoundButtonGroup
          items={[
            { icon: 'bookmark', accessibilityLabel: 'Salvar o lugar', onPress: () => setSaveOpen(true) },
            { icon: 'share', accessibilityLabel: 'Compartilhar avaliação', onPress: () => setShareOpen(true) },
            { icon: 'dots', accessibilityLabel: 'Mais opções', onPress: more },
          ]}
        />
      </View>

      {/* Barra fixa */}
      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) }]}>
        {review.tiktokUrl ? (
          <PrimaryButton
            label={/instagram\.com/i.test(review.tiktokUrl) ? 'Ver vídeo no Instagram' : 'Ver vídeo no TikTok'}
            icon="play"
            height={52}
            onPress={() => Linking.openURL(review.tiktokUrl!).catch(() => undefined)}
            style={styles.flex1}
          />
        ) : (
          <PrimaryButton
            label="Ver o lugar"
            height={52}
            onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
            style={styles.flex1}
          />
        )}
        <Pressable
          onPress={onLike}
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Descurtir' : 'Curtir'}
          accessibilityState={{ selected: liked }}
          style={styles.heart}
        >
          <Icon name="heart" size={22} color={colors.brand} fill={liked ? colors.brand : 'none'} />
          {likes > 0 ? <Text style={styles.likes}>{likes}</Text> : null}
        </Pressable>
      </Glass>

      <SaveToListSheet place={place} visible={saveOpen} onClose={() => setSaveOpen(false)} />
      <ShareReviewSheet
        review={review}
        place={place}
        author={author}
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
  flex1: { flex: 1 },
  scoreCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: HERO - 128,
    height: 76,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scoreBig: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 44, color: colors.white },
  scoreMeta: { gap: 4 },
  scoreLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.88,
    textTransform: 'uppercase',
    color: colors.onPhotoMuted,
  },
  priceBox: { alignItems: 'flex-end', gap: 2 },
  price: { fontFamily: fonts.heading, fontSize: 20, color: colors.white },
  priceLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.onPhotoMuted },
  dots: { position: 'absolute', top: HERO - 40, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dotSmall: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.onPhotoFaint },
  dotOn: { backgroundColor: colors.white, width: 16 },
  body: {
    marginTop: -28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.cream,
    paddingTop: 28,
    paddingHorizontal: 24,
    gap: 26,
  },
  titleBlock: { gap: 6 },
  name: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  authorName: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  authorMeta: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  followBtn: { height: 34, paddingHorizontal: 14, justifyContent: 'center' },
  followText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
  ratings: { padding: 18 },
  text: { fontFamily: fonts.headingMedium, fontSize: 18, lineHeight: 28, color: colors.inkSoft },
  withRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  withText: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  withBold: { fontFamily: fonts.bodySemi, color: colors.ink },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', justifyContent: 'space-between' },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  heart: { minWidth: 52, height: 52, paddingHorizontal: 6, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 },
  likes: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
}));
