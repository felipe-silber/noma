/**
 * Recomendados para você (canvas: Recomendados), o "Ver tudo" da Home.
 * Lista completa dos lugares pontuados por `scorePlaces`, cada um com o
 * motivo da recomendação; chips filtram por motivo.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mapService, placesService, statsService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { registerPlaces } from '@/data/runtime';
import { userStats as seedStats } from '@/data/stats';
import { scorePlaces } from '@/features/recommendations/score';
import { useApp } from '@/store/AppContext';
import { useUserLocation } from '@/store/location';
import { colors, fonts } from '@/theme';
import type { Place } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { Chip, EmptyState, Label, ScoreStar, TopBar, placeRating, placeSubtitle } from '@/ui';
import { styled } from '@/design-system';

const FILTERS = [
  { label: 'Todos', test: () => true },
  { label: 'Perto de você', test: (r: string) => /perto|poucos minutos/i.test(r) },
  { label: 'Amigos adoraram', test: (r: string) => /amigo/i.test(r) },
  { label: 'Seu paladar', test: (r: string) => /cozinha|avalia|onde você mais vai/i.test(r) },
] as const;

export default function RecommendedScreen() {
  const insets = useSafeAreaInsets();
  const { user, reviews, saved } = useApp();
  const location = useUserLocation();
  const [filter, setFilter] = useState(0);

  const places = useApiData<Place[]>(
    () =>
      location
        ? mapService.places({ ...location, radius: 8, limit: 100 })
        : placesService.list({ limit: 100, withPhotos: true }).then((r) => r.data),
    [],
    [location?.latitude, location?.longitude],
  );
  const stats = useApiData(() => statsService.me(), seedStats);
  const refresh = useRefresh([places, stats]);
  const ready = useScreenReady(places, stats);

  const scored = useMemo(() => {
    const reviewed = new Set(reviews.filter((r) => r.userId === user.id).map((r) => r.placeId));
    const savedIds = new Set(saved.map((s) => s.placeId));
    return scorePlaces(
      places.data,
      { stats: stats.data, location, reviewedPlaceIds: reviewed, savedPlaceIds: savedIds },
      cuisineLabel,
    );
  }, [places.data, stats.data, location, reviews, saved, user.id]);

  useEffect(() => registerPlaces(places.data), [places.data]);

  const test = FILTERS[filter].test;
  const shown = useMemo(() => scored.filter((s) => s.reasons.some((r) => test(r.label))), [scored, test]);

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Recomendados" />
      {!ready ? (
        <ScreenLoader />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refresh.control}
          contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40, gap: 16 }}
        >
          <View style={styles.head}>
            <Label>Início</Label>
            <Text style={styles.h1} accessibilityRole="header">
              Recomendados para você
            </Text>
            <Text style={styles.sub}>Escolhidos pelo que você avalia, salva e pelo que seus amigos curtem.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {FILTERS.map((f, i) => (
              <Chip key={f.label} label={f.label} height={38} selected={i === filter} onPress={() => setFilter(i)} />
            ))}
          </ScrollView>
          {shown.length === 0 ? (
            <EmptyState
              compact
              icon="compass"
              title="Nada por aqui ainda"
              text="Avalie e salve lugares para o noma aprender o seu gosto."
            />
          ) : (
            <View style={styles.list}>
              {shown.map(({ item, reasons }, i) => (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: '/place/[id]', params: { id: item.id } })}
                  accessibilityRole="button"
                  style={[styles.row, i < shown.length - 1 && styles.rowLine]}
                >
                  <View style={styles.thumb}>
                    <PlaceImage place={item} borderRadius={20} style={styles.thumbImg} />
                  </View>
                  <View style={styles.body}>
                    <View style={styles.top}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {placeRating(item) > 0 ? <ScoreStar value={placeRating(item)} style={styles.score} /> : null}
                    </View>
                    <Text style={styles.meta} numberOfLines={1}>
                      {placeSubtitle(item)}
                    </Text>
                    {reasons[0] ? (
                      <View style={styles.tag}>
                        <Text style={styles.tagText} numberOfLines={1}>
                          {reasons[0].label}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  head: { paddingHorizontal: 20, gap: 6 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  chips: { paddingHorizontal: 20, gap: 12 },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  thumb: { width: 84, height: 84, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.photo },
  thumbImg: { width: 84, height: 84 },
  body: { flex: 1, gap: 4, justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  score: { fontFamily: fonts.heading, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  tag: { alignSelf: 'flex-start', backgroundColor: colors.brandTint, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, marginTop: 2 },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
}));
