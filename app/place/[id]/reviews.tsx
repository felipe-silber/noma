/**
 * Estabelecimento-Avaliacoes: resumo da nota (média, distribuição 1–5,
 * Comida/Serviço/Ambiente), filtros e a lista completa. Barra fixa para
 * avaliar.
 */
import React, { useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { placesService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { getPlaceById } from '@/data/places';
import { runtimeFriends } from '@/data/runtime';
import { ReviewItem } from '@/features/review/ReviewItem';
import type { Place, Review } from '@/types';
import { colors, fonts, space } from '@/theme';
import { Chip, EmptyState, Glass, PrimaryButton, RoundButton, Stars, TopBar, formatScore } from '@/ui';
import { styled } from '@/design-system';

type Filter = 'recent' | 'friends' | 'photos' | 'video';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'recent', label: 'Mais recentes' },
  { key: 'friends', label: 'Amigos' },
  { key: 'photos', label: 'Com fotos' },
  { key: 'video', label: 'Vídeo no TikTok ou Instagram' },
];

export default function PlaceReviewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const placeId = id ?? '';
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('recent');

  const placeState = useApiData<Place | undefined>(() => placesService.detail(placeId), getPlaceById(placeId), [placeId]);
  const reviewsState = useApiData<Review[]>(
    () => placesService.reviews(placeId, 1, 100).then((r) => r.data),
    [],
    [placeId],
  );
  const place = placeState.data;
  const reviews = reviewsState.data;
  const initialLoading = !reviewsState.ready;

  const friendIds = useMemo(() => new Set((runtimeFriends() ?? []).map((f) => f.id)), []);

  const dist = useMemo(() => {
    const d = [0, 0, 0, 0, 0];
    for (const r of reviews) d[Math.min(4, Math.max(0, Math.round(r.overallRating) - 1))]++;
    return d;
  }, [reviews]);
  const maxDist = Math.max(1, ...dist);

  const shown = useMemo(() => {
    const sorted = [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === 'friends') return sorted.filter((r) => friendIds.has(r.userId));
    if (filter === 'photos') return sorted.filter((r) => r.photos?.length);
    if (filter === 'video') return sorted.filter((r) => !!r.tiktokUrl);
    return sorted;
  }, [reviews, filter, friendIds]);

  const rating = place?.averageOverallRating || place?.rating || 0;
  const goReview = () => router.push({ pathname: '/review/new', params: { placeId } });

  const more = () => {
    const report = () =>
      router.push({ pathname: '/report-place', params: { placeId, name: place?.name ?? '' } });
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Sugerir correção do lugar', 'Cancelar'], cancelButtonIndex: 1 },
        (i) => i === 0 && report(),
      );
    } else {
      Alert.alert(place?.name ?? 'Lugar', undefined, [
        { text: 'Sugerir correção do lugar', onPress: report },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  };

  const header = (
    <View style={styles.headerWrap}>
      {reviews.length > 0 ? (
        <Glass variant="light" radius={28} style={styles.summary}>
          <View style={styles.summaryTop}>
            <View style={styles.big}>
              <Text style={styles.bigScore}>{formatScore(rating)}</Text>
              <Stars value={rating} size={12} />
              <Text style={styles.bigCount}>
                {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
              </Text>
            </View>
            <View style={styles.dist}>
              {[5, 4, 3, 2, 1].map((n) => (
                <View key={n} style={styles.distRow}>
                  <Text style={styles.distN}>{n}</Text>
                  <Text style={styles.distStar}>★</Text>
                  <View style={styles.distTrack}>
                    <View style={[styles.distFill, { width: `${(dist[n - 1] / maxDist) * 100}%` }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.subs}>
            {(
              [
                ['Comida', place?.averageFoodRating ?? 0],
                ['Serviço', place?.averageServiceRating ?? 0],
                ['Ambiente', place?.averageAtmosphereRating ?? 0],
              ] as const
            ).map(([label, v]) => (
              <View key={label} style={styles.subItem}>
                <Text style={styles.subValue}>{formatScore(v)}</Text>
                <Text style={styles.subLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </Glass>
      ) : null}
      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        renderItem={({ item }) => (
          <Chip label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        )}
      />
    </View>
  );

  // Resumo e lista juntos: a tela só abre com o lugar e as avaliações prontos.
  const refresh = useRefresh([placeState, reviewsState]);
  const ready = useScreenReady(placeState, reviewsState);
  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Avaliações" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar
        title="Avaliações"
        subtitle={place?.name}
        right={<RoundButton icon="dots" accessibilityLabel="Mais opções" onPress={more} />}
      />
      {!initialLoading && reviews.length === 0 ? (
        <View style={styles.empty}>
          <EmptyState
            icon="star"
            title="Ninguém avaliou ainda"
            text="Seja a primeira pessoa a contar como foi — e ganhe a conquista Pioneiro."
            action={{ label: 'Avaliar este lugar', onPress: goReview }}
            secondary={{ label: 'Voltar ao lugar', onPress: () => router.back() }}
          />
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(r) => r.id}
          ListHeaderComponent={header}
          refreshControl={refresh.control}
          contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
          ListEmptyComponent={
            initialLoading ? undefined : <Text style={styles.none}>Nenhuma avaliação com esse filtro.</Text>
          }
          renderItem={({ item, index }) => (
            <View style={styles.pad}>
              <ReviewItem review={item} friend={friendIds.has(item.userId)} last={index === shown.length - 1} />
            </View>
          )}
        />
      )}
      {reviews.length > 0 ? (
        <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) }]}>
          <PrimaryButton label="Avaliar este lugar" icon="plus" height={52} onPress={goReview} />
        </Glass>
      ) : null}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  pad: { paddingHorizontal: space.screenX },
  headerWrap: { gap: 16, paddingTop: 8 },
  summary: { marginHorizontal: space.screenX, padding: 20, gap: 18 },
  summaryTop: { flexDirection: 'row', gap: 20 },
  big: { gap: 4 },
  bigScore: { fontFamily: fonts.heading, fontSize: 48, lineHeight: 52, color: colors.ink, letterSpacing: -1 },
  bigCount: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 4 },
  dist: { flex: 1, gap: 6, justifyContent: 'center' },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  distN: { width: 10, fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.ink },
  distStar: { fontSize: 10, color: colors.brand },
  distTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  distFill: { height: '100%', borderRadius: 3, backgroundColor: colors.fill },
  subs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 16 },
  subItem: { flex: 1, alignItems: 'center', gap: 2 },
  subValue: { fontFamily: fonts.heading, fontSize: 20, color: colors.ink },
  subLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  chips: { paddingHorizontal: space.screenX, gap: 8, paddingBottom: 4 },
  empty: { flex: 1, justifyContent: 'center', paddingBottom: 60 },
  none: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, justifyContent: 'center' },
}));
