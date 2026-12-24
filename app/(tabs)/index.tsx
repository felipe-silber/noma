/**
 * Home: wordmark + avatar, saudação, busca (→ Busca), Destaques da
 * semana, Recomendados para você, Atividade dos amigos, Listas em alta e
 * Rankings.
 * Sem lista de categorias abaixo da busca (regra do produto).
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { ContributeSheet } from '@/features/contribute/ContributeSheet';
import {
  listsService,
  mapService,
  placesService,
  reviewsService,
  savedService,
  statsService,
  type FriendSave,
  type PlaceHighlight,
  type RecommendedList,
} from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { registerPlaces, registerUsers } from '@/data/runtime';
import { userStats as seedStats } from '@/data/stats';
import { scorePlaces } from '@/features/recommendations/score';
import { useApp } from '@/store/AppContext';
import { useUserLocation } from '@/store/location';
import type { Place, Review } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { listMeta } from '@/features/lists/listMeta';
import { HomeRankings } from '@/features/ranking/HomeRankings';
import { colors, fonts, space } from '@/theme';
import {
  ActivityRow,
  Avatar,
  Glass,
  HighlightCard,
  Icon,
  ListCard,
  PlaceCard,
  RoundButton,
  SectionHeader,
  Wordmark,
  greeting,
  tabBarClearance,
  timeAgo,
} from '@/ui';

type Activity =
  | { kind: 'review'; at: string; review: Review }
  | { kind: 'tagged'; at: string; review: Review }
  | { kind: 'save'; at: string; save: FriendSave };

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, reviews, saved, refreshProfile } = useApp();
  const location = useUserLocation();

  const highlights = useApiData<PlaceHighlight[]>(() => placesService.highlights(), []);
  const places = useApiData<Place[]>(
    () =>
      location
        ? mapService.places({ ...location, radius: 8, limit: 100 })
        : placesService.list({ limit: 100, withPhotos: true }).then((r) => r.data),
    [],
    [location?.latitude, location?.longitude],
  );
  const feed = useApiData<Review[]>(() => reviewsService.feed(1, 10).then((r) => r.data), []);
  const saves = useApiData<FriendSave[]>(() => savedService.friendsFeed(1, 10).then((r) => r.data), []);
  const lists = useApiData<RecommendedList[]>(() => listsService.recommended(1, 10).then((r) => r.data), []);
  const stats = useApiData(() => statsService.me(), seedStats);

  const [refreshing, setRefreshing] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    highlights.refetch();
    places.refetch();
    feed.refetch();
    saves.refetch();
    lists.refetch();
    await refreshProfile();
    setRefreshing(false);
  }, [highlights, places, feed, saves, lists, refreshProfile]);

  const recommended = useMemo(() => {
    const reviewed = new Set(reviews.filter((r) => r.userId === user.id).map((r) => r.placeId));
    const savedIds = new Set(saved.map((s) => s.placeId));
    return scorePlaces(
      places.data,
      { stats: stats.data, location, reviewedPlaceIds: reviewed, savedPlaceIds: savedIds },
      cuisineLabel,
    ).slice(0, 8);
  }, [places.data, stats.data, location, reviews, saved, user.id]);

  const activity = useMemo<Activity[]>(() => {
    const items: Activity[] = [];
    for (const r of feed.data) {
      const tagged = r.companions?.some((c) => c.id === user.id);
      items.push({ kind: tagged ? 'tagged' : 'review', at: r.createdAt, review: r });
    }
    for (const s of saves.data) if (s.place) items.push({ kind: 'save', at: s.createdAt, save: s });
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  }, [feed.data, saves.data, user.id]);

  // Registra no catálogo local para as telas de detalhe abrirem sem esperar.
  useEffect(() => {
    registerPlaces(highlights.data.map((h) => h.place));
    registerPlaces(places.data);
    registerUsers(feed.data.map((r) => r.user));
    registerUsers(lists.data.map((l) => l.creator));
  }, [highlights.data, places.data, feed.data, lists.data]);

  // A tela só abre com todas as seções prontas (destaques, lugares, feed,
  // salvos de amigos, listas e números) — nada de seção aparecendo depois.
  const ready = useScreenReady(highlights, places, feed, saves, lists, stats);
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  const firstName = user.name?.split(' ')[0] || user.username;
  const openPlace = (id: string) => router.push({ pathname: '/place/[id]', params: { id } });

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: tabBarClearance(insets.bottom) }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />
        }
      >
        <View style={styles.stack}>
          {/* Topo */}
          <View style={[styles.pad, styles.top]}>
            <Wordmark width={86} />
            <View style={styles.topRight}>
              <RoundButton
                icon="heart"
                iconColor={colors.brand}
                accessibilityLabel="Ajude a construir o noma"
                onPress={() => setContributeOpen(true)}
              />
              <Pressable
                onPress={() => router.navigate('/(tabs)/profile')}
                accessibilityRole="button"
                accessibilityLabel="Seu perfil"
              >
                <Avatar uri={user.avatar} name={user.name} size={44} />
              </Pressable>
            </View>
          </View>

          {/* Saudação e busca */}
          <View style={[styles.pad, styles.hello]}>
            <View style={styles.helloText}>
              <Text style={styles.greet}>
                {greeting()}, {firstName}
              </Text>
              <Text style={styles.display} accessibilityRole="header">
                Onde vamos comer hoje?
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/search')}
              accessibilityRole="search"
              accessibilityLabel="Buscar restaurante, prato, bairro"
            >
              <Glass variant="light" radius={26} style={styles.search}>
                <Icon name="search" size={20} color={colors.inkMuted} />
                <Text style={styles.searchText}>Restaurante, prato, bairro…</Text>
              </Glass>
            </Pressable>
          </View>

          {/* Destaques da semana */}
          {highlights.data.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Destaques da semana"
                style={styles.pad}
                onAction={() => router.push({ pathname: '/search', params: { sort: 'rating' } })}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.row}
                snapToInterval={312}
                decelerationRate="fast"
              >
                {highlights.data.map((h) => (
                  <HighlightCard
                    key={h.place.id}
                    place={h.place}
                    badge={h.badgeLabel}
                    height={300}
                    onPress={() => openPlace(h.place.id)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Recomendados para você */}
          {recommended.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Recomendados para você"
                style={styles.pad}
                onAction={() => router.push('/(tabs)/explore')}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {recommended.map(({ item, reasons }) => (
                  <PlaceCard
                    key={item.id}
                    place={item}
                    caption={reasons[0]?.label}
                    onPress={() => openPlace(item.id)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Atividade dos amigos */}
          {activity.length > 0 ? (
            <View style={styles.sectionTight}>
              <SectionHeader
                title="Atividade dos amigos"
                style={styles.pad}
                onAction={() => router.push('/friends-reviews')}
              />
              <View style={styles.pad}>
                {activity.map((a, i) => {
                  const last = i === activity.length - 1;
                  if (a.kind === 'save') {
                    const p = a.save.place!;
                    return (
                      <ActivityRow
                        key={`s-${a.save.id}`}
                        avatarUri={a.save.user.avatar}
                        avatarName={a.save.user.name}
                        parts={[
                          [a.save.user.name || a.save.user.username, true],
                          [' salvou ', false],
                          [p.name, true],
                        ]}
                        time={timeAgo(a.at)}
                        thumb={<PlaceImage place={p} borderRadius={12} style={StyleSheet.absoluteFill} />}
                        onPress={() => openPlace(p.id)}
                        onAvatarPress={() => router.push({ pathname: '/user/[id]', params: { id: a.save.user.id } })}
                        last={last}
                      />
                    );
                  }
                  const r = a.review;
                  const name = r.user?.name || r.user?.username || 'Alguém';
                  const placeName = r.place?.name ?? '';
                  return (
                    <ActivityRow
                      key={`r-${r.id}`}
                      avatarUri={r.user?.avatar}
                      avatarName={name}
                      parts={
                        a.kind === 'tagged'
                          ? [
                              [name, true],
                              [' marcou você em ', false],
                              [placeName, true],
                            ]
                          : [
                              [name, true],
                              [' avaliou ', false],
                              [placeName, true],
                            ]
                      }
                      time={timeAgo(a.at)}
                      score={a.kind === 'review' ? r.overallRating : undefined}
                      thumb={
                        a.kind === 'tagged' && r.place ? (
                          <PlaceImage place={r.place} borderRadius={12} style={StyleSheet.absoluteFill} />
                        ) : undefined
                      }
                      onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
                      onAvatarPress={
                        r.user ? () => router.push({ pathname: '/user/[id]', params: { id: r.user!.id } }) : undefined
                      }
                      last={last}
                    />
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Listas em alta */}
          {lists.data.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Listas em alta"
                style={styles.pad}
                onAction={() => router.push({ pathname: '/search', params: { tab: 'lists' } })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {lists.data.map((l) => (
                  <ListCard
                    key={l.id}
                    title={l.title}
                    meta={listMeta(l)}
                    cover={l.coverImage}
                    onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Rankings — última seção da rolagem. */}
          <HomeRankings />
        </View>
      </ScrollView>

      <ContributeSheet visible={contributeOpen} onClose={() => setContributeOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  stack: { gap: space.section },
  pad: { paddingHorizontal: space.screenX },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', gap: 8 },
  hello: { gap: 16 },
  helloText: { gap: 4 },
  greet: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  display: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 35, letterSpacing: -0.32, color: colors.ink },
  search: { height: 52, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchText: { fontFamily: fonts.body, fontSize: 15, color: colors.inkMuted },
  section: { gap: 14 },
  sectionTight: { gap: 4 },
  row: { paddingHorizontal: space.screenX, gap: 12 },
});
