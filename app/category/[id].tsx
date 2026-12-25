/**
 * Página de uma categoria (Bares, Japonês…): cabeçalho na cor da categoria,
 * filtros rápidos, os mais bem avaliados em destaque e todos os lugares perto.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { mapService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { places as seedPlaces } from '@/data/places';
import { registerPlaces, runtimeUser } from '@/data/runtime';
import { CategoryIcon } from '@/features/explore/CategoryTile';
import { categoryByKey } from '@/features/explore/designCategories';
import { useUserLocation } from '@/store/location';
import type { Place, User } from '@/types';
import { cuisineLabel, formatDistance } from '@/utils/format';
import { haversineKm } from '@/utils/geo';
import { resolvePlaceHours } from '@/utils/placeHours';
import { categoryColors, colors, fonts, space } from '@/theme';
import { Chip, CornerMark, EmptyState, HighlightCard, RoundButton, SecondaryButton, SectionHeader, formatScore, ScoreStar } from '@/ui';
import { styled } from '@/design-system';

type Quick = 'open' | 'friends' | 'top' | 'cheap';
const QUICK: { key: Quick; label: string; star?: boolean }[] = [
  { key: 'open', label: 'Aberto agora' },
  { key: 'friends', label: 'Amigos foram' },
  { key: 'top', label: '4,0+', star: true },
  { key: 'cheap', label: 'Até R$ 80' },
];

/** Mesmo teto do mapa (sem importar o módulo do mapa nesta tela). */
const PLACE_LIMIT = 500;

const rating = (p: Place) => p.averageOverallRating || p.rating || 0;

export default function CategoryScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const category = categoryByKey(id ?? '');
  const location = useUserLocation();
  const [quick, setQuick] = useState<Set<Quick>>(new Set());

  const { data: places, initialLoading, ready: placesReady, refetch: refetchPlaces, loading: placesLoading } = useApiData<Place[]>(
    () =>
      mapService.places({
        limit: PLACE_LIMIT,
        ...(location ? { latitude: location.latitude, longitude: location.longitude, radius: 12 } : {}),
      }),
    seedPlaces,
    [location ? Math.round(location.latitude * 100) : null, location ? Math.round(location.longitude * 100) : null],
  );

  const inCategory = useMemo(() => {
    if (!category) return [];
    const list = places.filter(category.match);
    registerPlaces(list);
    return list;
  }, [places, category]);

  const shown = useMemo(() => {
    const list = inCategory.filter((p) => {
      if (quick.has('open') && resolvePlaceHours(p)?.isOpenNow !== true) return false;
      if (quick.has('friends') && !(p.friendsVisitedIds?.length ?? 0)) return false;
      if (quick.has('top') && rating(p) < 4) return false;
      if (quick.has('cheap') && !(p.averagePricePerPerson > 0 && p.averagePricePerPerson <= 80)) return false;
      return true;
    });
    return list.sort((a, b) => rating(b) - rating(a) || b.reviewCount - a.reviewCount);
  }, [inCategory, quick]);

  const top = shown.filter((p) => p.reviewCount > 0).slice(0, 5);

  const toggle = (k: Quick) =>
    setQuick((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const refresh = useRefresh([{ refetch: refetchPlaces, loading: placesLoading }]);

  // Antes de qualquer `return`: hooks não podem ficar depois de um retorno antecipado.
  const ready = useScreenReady({ ready: placesReady });

  if (!category) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState icon="search" title="Categoria não encontrada" action={{ label: 'Voltar', onPress: () => router.back() }} />
      </View>
    );
  }

  const tone = categoryColors[category.key];
  const line = (p: Place) =>
    [
      p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null,
      location ? formatDistance(haversineKm(location, p.coordinates)) : p.neighborhood || null,
      p.averagePricePerPerson > 0 ? `R$ ${Math.round(p.averagePricePerPerson)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  const reason = (p: Place) => {
    const friends = (p.friendsVisitedIds ?? []).map((fid) => runtimeUser(fid)).filter((u): u is User => !!u);
    if (friends.length) {
      const first = friends[0].name.split(' ')[0];
      return friends.length > 1 ? `${first} e mais ${friends.length - 1} foram` : `${first} foi`;
    }
    return resolvePlaceHours(p)?.isOpenNow ? 'Aberto agora' : null;
  };

  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        refreshControl={refresh.control}
      >
        {/* Cabeçalho na cor da categoria */}
        <View style={[styles.header, { backgroundColor: tone, paddingTop: insets.top + 72 }]}>
          <CornerMark size={280} right={-90} top={-80} color={colors.onPhotoFaint} />
          <View style={styles.headRow}>
            <CategoryIcon category={category} size={64} />
            <View style={styles.flex1}>
              <Text style={styles.title} accessibilityRole="header">
                {category.label}
              </Text>
              <Text style={styles.count}>
                {initialLoading ? 'Buscando lugares…' : `${inCategory.length} ${inCategory.length === 1 ? 'lugar' : 'lugares'}${location ? ' perto de você' : ''}`}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {QUICK.map((q) => (
            <Chip key={q.key} label={q.label} star={q.star} selected={quick.has(q.key)} onPress={() => toggle(q.key)} />
          ))}
        </ScrollView>

        {shown.length === 0 && !initialLoading ? (
          <EmptyState
            compact
            icon="search"
            title="Nada por aqui"
            text={quick.size ? 'Tente tirar algum filtro.' : 'Ainda não temos lugares dessa categoria perto de você.'}
            style={styles.empty}
          />
        ) : (
          <View style={styles.sections}>
            {top.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title="Mais bem avaliados" action={null} style={styles.pad} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} snapToInterval={262} decelerationRate="fast">
                  {top.map((p, i) => (
                    <HighlightCard
                      key={p.id}
                      place={p}
                      width={250}
                      height={300}
                      badge={i === 0 ? `Nº 1 em ${category.label}` : undefined}
                      onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={[styles.section, styles.pad]}>
              <SectionHeader title={`Todos · ${shown.length}`} action={null} />
              <View>
                {shown.map((p, i) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
                    accessibilityRole="button"
                    accessibilityLabel={p.name}
                    style={({ pressed }) => [styles.item, i > 0 && styles.divider, pressed && styles.pressed]}
                  >
                    <PlaceImage place={p} borderRadius={16} style={styles.thumb} />
                    <View style={styles.flex1}>
                      <Text style={styles.name} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text style={styles.sub} numberOfLines={1}>
                        {line(p)}
                      </Text>
                      {reason(p) ? <Text style={styles.reason}>{reason(p)}</Text> : null}
                    </View>
                    {rating(p) > 0 ? <ScoreStar value={rating(p)} style={styles.score} /> : null}
                  </Pressable>
                ))}
              </View>
              <SecondaryButton
                label="Ver no mapa"
                icon="map"
                tone="brand"
                onPress={() => router.navigate({ pathname: '/(tabs)/explore', params: { view: 'map', category: category.key } })}
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
  flex1: { flex: 1 },
  pad: { paddingHorizontal: space.screenX },
  pressed: { opacity: 0.75 },
  header: {
    paddingHorizontal: space.screenX,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 38, color: colors.onFill, letterSpacing: -0.34 },
  count: { marginTop: 2, fontFamily: fonts.body, fontSize: 14, color: colors.onPhotoMuted },
  chips: { paddingHorizontal: space.screenX, gap: 8, paddingVertical: 18 },
  empty: { marginTop: 40 },
  sections: { gap: 28 },
  section: { gap: 14 },
  row: { paddingHorizontal: space.screenX, gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  thumb: { width: 72, height: 72 },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  sub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  reason: { marginTop: 3, fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  score: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row' },
}));
