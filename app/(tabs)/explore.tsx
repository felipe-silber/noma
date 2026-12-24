/**
 * Explorar.
 *
 *  - Lista (Explorar): cabeçalho bordô com busca e toggle lista/mapa,
 *    categorias, listas para você, pessoas para seguir e "em alta perto de você".
 *  - Mapa (Explorar-Mapa): mapa real com pins de nota, busca + toggle, chips
 *    (Filtros, Amigos foram, Aberto agora), localizar e o card do lugar
 *    escolhido. Sem resultado → Vazio-Mapa.
 *
 * Visão de mapa (não é do Google): foto do Google desligada (§14.2). A
 * visão de lista não tem mapa e mostra as fotos normalmente.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type RefreshControlProps,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { listsService, mapService, profileService, type RecommendedList } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { registerPlaces, registerUsers, runtimeFriends, runtimeUser } from '@/data/runtime';
import { places as seedPlaces } from '@/data/places';
import { categoryByKey, EXPLORE_GRID } from '@/features/explore/designCategories';
import { CategoryTile } from '@/features/explore/CategoryTile';
import { ExploreMap, type ExploreMapHandle } from '@/features/explore/ExploreMap';
import {
  CITYWIDE_RADIUS_KM,
  MAP_PLACE_LIMIT,
  NEARBY_DELTA,
  NEARBY_RADIUS_KM,
  regionRadiusKm,
  type MapRegion,
} from '@/features/explore/clustering';
import { MapFiltersSheet } from '@/features/explore/MapFiltersSheet';
import { DEFAULT_FILTERS, activeCount, applyMapFilters, type MapFilters } from '@/features/explore/mapFilters';
import { GooglePhotoPolicy } from '@/features/googlePhotos/googlePhotos';
import { useApp } from '@/store/AppContext';
import { getUserLocation, requestUserLocation, useUserLocation } from '@/store/location';
import type { Place, User } from '@/types';
import { cuisineLabel, formatDistance } from '@/utils/format';
import { haversineKm } from '@/utils/geo';
import { resolvePlaceHours } from '@/utils/placeHours';
import { categoryColors, colors, fonts, gloss, shadow, space, tabBar } from '@/theme';
import {
  Avatar,
  AvatarStack,
  Chip,
  CornerMark,
  Glass,
  Icon,
  ListCover,
  PrimaryButton,
  RoundButton,
  SectionHeader,
  formatScore,
  tabBarBottom,
  tabBarClearance,
} from '@/ui';

type Mode = 'list' | 'map';


export default function ExploreScreen() {
  return <ExploreBody />;
}

function ExploreBody() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ view?: Mode; saved?: string; category?: string }>();
  const { user, saved } = useApp();
  const location = useUserLocation();
  const [mode, setMode] = useState<Mode>(params.view === 'map' ? 'map' : 'list');
  const [selected, setSelected] = useState<Place | null>(null);
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [savedOnly, setSavedOnly] = useState(params.saved === '1');
  const mapRef = useRef<ExploreMapHandle>(null);

  // Vindo de outra tela com intenção (Salvos → mapa; categoria → mapa filtrado).
  useEffect(() => {
    if (params.view === 'map') setMode('map');
    setSavedOnly(params.saved === '1');
    if (params.category) setFilters({ ...DEFAULT_FILTERS, categories: [params.category as never] });
  }, [params.view, params.saved, params.category]);

  // Busca pela área visível do mapa (ou perto da pessoa, na lista).
  const [region, setRegion] = useState<MapRegion | null>(null);
  const area = useMemo(() => {
    if (!region) return location ? { ...location, radius: NEARBY_RADIUS_KM } : null;
    const radius = regionRadiusKm(region);
    if (radius > CITYWIDE_RADIUS_KM) return null;
    return { latitude: region.latitude, longitude: region.longitude, radius };
  }, [region, location?.latitude, location?.longitude]); // eslint-disable-line react-hooks/exhaustive-deps

  const { data: places, ready: placesReady, refetch: refetchPlaces, loading: placesLoading } = useApiData<Place[]>(
    () => mapService.places({ limit: MAP_PLACE_LIMIT, ...(area ?? {}) }),
    seedPlaces,
    [area ? Math.round(area.latitude * 1000) : null, area ? Math.round(area.longitude * 1000) : null, area ? Math.round(area.radius) : null],
  );
  useEffect(() => registerPlaces(places), [places]);

  const { data: lists, ready: listsReady, refetch: refetchLists, loading: listsLoading } = useApiData<RecommendedList[]>(() => listsService.recommended(1, 12).then((r) => r.data), []);
  useEffect(() => registerUsers(lists.map((l) => l.creator)), [lists]);

  const savedIds = useMemo(() => new Set(saved.map((s) => s.placeId)), [saved]);
  const filtered = useMemo(() => {
    const base = savedOnly ? places.filter((p) => savedIds.has(p.id)) : places;
    return applyMapFilters(base, filters);
  }, [places, filters, savedOnly, savedIds]);

  const count = activeCount(filters) + (savedOnly ? 1 : 0);

  const centerOnUser = useCallback(async () => {
    const coords = getUserLocation() ?? (await requestUserLocation());
    if (coords) mapRef.current?.focus(coords, NEARBY_DELTA);
  }, []);

  const centered = useRef(false);
  useEffect(() => {
    if (mode !== 'map' || !location || centered.current) return;
    centered.current = true;
    mapRef.current?.focus(location, NEARBY_DELTA);
  }, [mode, location]);

  // Lugares e listas prontos antes de abrir (vale para lista e mapa). Depois
  // disso, arrastar o mapa só atualiza os pins — a tela não volta ao loader.
  const refresh = useRefresh([
    { refetch: refetchPlaces, loading: placesLoading },
    { refetch: refetchLists, loading: listsLoading },
  ]);
  const ready = useScreenReady({ ready: placesReady }, { ready: listsReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  const toggle = (
    <Glass variant={mode === 'list' ? 'clear' : 'light'} radius={26} style={styles.toggle}>
      {(['list', 'map'] as const).map((m) => {
        const on = mode === m;
        return (
          <Pressable
            key={m}
            onPress={() => {
              setMode(m);
              setSelected(null);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={m === 'list' ? 'Ver em lista' : 'Ver no mapa'}
            style={[
              styles.toggleItem,
              on && (mode === 'list' ? styles.toggleOnLight : styles.toggleOnBrand),
            ]}
          >
            <Icon
              name={m === 'list' ? 'list' : 'map'}
              size={20}
              color={mode === 'list' ? (on ? colors.brand : colors.onBrand) : on ? colors.cream : colors.ink}
            />
          </Pressable>
        );
      })}
    </Glass>
  );

  if (mode === 'list') {
    return (
      <ExploreList
        insetsTop={insets.top}
        insetsBottom={insets.bottom}
        toggle={toggle}
        refreshControl={refresh.control}
        places={places}
        lists={lists}
        me={user}
        location={location}
        onCategory={(k) => router.push({ pathname: '/category/[id]', params: { id: k } })}
        onShowMap={() => {
          setFilters(DEFAULT_FILTERS);
          setMode('map');
        }}
      />
    );
  }

  const cardBottom = tabBarBottom(insets.bottom) + tabBar.height + 12;

  // Só a visão de mapa desliga a foto do Google (§14.2): a lista não tem mapa.
  return (
    <GooglePhotoPolicy allowed={false}>
    <View style={styles.screen}>
      <ExploreMap
        ref={mapRef}
        places={filtered}
        selectedId={selected?.id ?? null}
        initialCenter={location}
        showUser
        onSelect={(p) => {
          setSelected(p);
          mapRef.current?.panTo(p.coordinates);
        }}
        onPressEmpty={() => setSelected(null)}
        onRegionSettled={setRegion}
      />

      {/* Topo */}
      <View style={[styles.mapTop, { paddingTop: insets.top + 16 }]} pointerEvents="box-none">
        <View style={styles.searchRow}>
          <Pressable onPress={() => router.push('/search')} style={styles.flex1} accessibilityRole="search">
            <Glass variant="light" radius={26} style={styles.mapSearch}>
              <Icon name="search" size={20} color={colors.inkMuted} />
              <Text style={styles.mapSearchText}>Buscar no noma</Text>
            </Glass>
          </Pressable>
          {toggle}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Pressable onPress={() => setFiltersOpen(true)} accessibilityRole="button" accessibilityLabel={`Filtros${count ? `, ${count} ativos` : ''}`}>
            <Glass variant="light" radius={20} style={styles.filterChip}>
              <Icon name="sliders" size={16} color={colors.ink} />
              <Text style={styles.filterText}>Filtros</Text>
              {count > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{count}</Text>
                </View>
              ) : null}
            </Glass>
          </Pressable>
          <Chip
            label="Amigos foram"
            icon="friends"
            selected={filters.friendsOnly}
            onPress={() => setFilters((f) => ({ ...f, friendsOnly: !f.friendsOnly }))}
          />
          <Chip
            label="Aberto agora"
            selected={filters.openNow}
            onPress={() => setFilters((f) => ({ ...f, openNow: !f.openNow }))}
          />
          {savedOnly ? <Chip label="Salvos" icon="bookmark" selected onPress={() => setSavedOnly(false)} /> : null}
        </ScrollView>
      </View>

      <RoundButton
        icon="locate"
        accessibilityLabel="Minha localização"
        onPress={centerOnUser}
        iconColor={colors.ink}
        style={[styles.locate, { bottom: cardBottom + (selected || filtered.length === 0 ? 132 : 0) }]}
      />

      {selected ? (
        <SelectedCard place={selected} bottom={cardBottom} location={location} />
      ) : filtered.length === 0 ? (
        <Glass variant="light" radius={28} style={[styles.emptyCard, { bottom: cardBottom }]}>
          <View style={styles.emptyIcon}>
            <Icon name="pin" size={22} color={colors.brand} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.emptyTitle}>Nenhum lugar por aqui</Text>
            <Text style={styles.emptyText}>
              Com esses filtros não achamos nada nessa área. Afaste o mapa ou limpe os filtros.
            </Text>
            {count > 0 ? (
              <Text
                style={styles.emptyLink}
                onPress={() => {
                  setFilters(DEFAULT_FILTERS);
                  setSavedOnly(false);
                }}
                accessibilityRole="button"
              >
                Limpar filtros
              </Text>
            ) : null}
          </View>
        </Glass>
      ) : null}

      <MapFiltersSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        places={savedOnly ? places.filter((p) => savedIds.has(p.id)) : places}
        value={filters}
        onApply={setFilters}
      />
    </View>
    </GooglePhotoPolicy>
  );
}

function placeLine(p: Place, location: { latitude: number; longitude: number } | null) {
  return [
    p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null,
    location ? formatDistance(haversineKm(location, p.coordinates)) : p.neighborhood || null,
    p.averagePricePerPerson > 0 ? `R$ ${Math.round(p.averagePricePerPerson)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function SelectedCard({
  place,
  bottom,
  location,
}: {
  place: Place;
  bottom: number;
  location: { latitude: number; longitude: number } | null;
}) {
  const friends = (place.friendsVisitedIds ?? []).map((id) => runtimeUser(id)).filter((u): u is User => !!u);
  const rating = place.averageOverallRating || place.rating;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}. Abrir`}
      style={[styles.selected, { bottom }]}
    >
      <Glass variant="light" radius={28} style={styles.selectedInner}>
        <PlaceImage place={place} borderRadius={18} style={styles.selectedThumb} />
        <View style={styles.flex1}>
          <View style={styles.selectedTop}>
            <Text style={styles.selectedName} numberOfLines={1}>
              {place.name}
            </Text>
            {rating > 0 ? <Text style={styles.selectedScore}>{formatScore(rating)}</Text> : null}
          </View>
          <Text style={styles.selectedSub} numberOfLines={1}>
            {placeLine(place, location)}
          </Text>
          {friends.length > 0 ? (
            <View style={styles.selectedFriends}>
              <AvatarStack people={friends.map((f) => ({ id: f.id, avatarUrl: f.avatar, name: f.name }))} size={20} max={2} />
              <Text style={styles.selectedFriendsText} numberOfLines={1}>
                {friends[0].name.split(' ')[0]}
                {friends.length > 1 ? ` e mais ${friends.length - 1} ${friends.length === 2 ? 'amigo' : 'amigos'} foram` : ' foi'}
              </Text>
            </View>
          ) : null}
        </View>
      </Glass>
    </Pressable>
  );
}

/* ── Visão lista ──────────────────────────────────────────────────────── */

function ExploreList({
  insetsTop,
  insetsBottom,
  toggle,
  refreshControl,
  places,
  lists,
  me,
  location,
  onCategory,
  onShowMap,
}: {
  insetsTop: number;
  insetsBottom: number;
  toggle: React.ReactNode;
  refreshControl: React.ReactElement<RefreshControlProps>;
  places: Place[];
  lists: RecommendedList[];
  me: User;
  location: { latitude: number; longitude: number } | null;
  onCategory: (key: string) => void;
  onShowMap: () => void;
}) {
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - space.screenX * 2 - 36) / 4);

  // Pessoas para seguir: autores de listas em alta que a pessoa ainda não segue.
  const following = useMemo(() => new Set((runtimeFriends() ?? []).map((f) => f.id)), []);
  const people = useMemo(() => {
    const seen = new Set<string>();
    const out: { user: User; reason: string }[] = [];
    for (const l of lists) {
      const u = l.creator;
      if (!u || u.id === me.id || following.has(u.id) || seen.has(u.id)) continue;
      seen.add(u.id);
      out.push({ user: u, reason: `Criou “${l.title}”` });
    }
    return out.slice(0, 8);
  }, [lists, me.id, following]);

  const trending = useMemo(() => {
    const scored = places
      .filter((p) => p.reviewCount > 0)
      .map((p) => ({
        p,
        s:
          (p.friendsVisitedIds?.length ?? 0) * 3 +
          p.totalVisits * 0.2 +
          (p.averageOverallRating || 0) -
          (location ? haversineKm(location, p.coordinates) * 0.4 : 0),
      }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((x) => x.p);
    return scored;
  }, [places, location]);

  const reason = (p: Place): string | null => {
    const friends = (p.friendsVisitedIds ?? []).map((id) => runtimeUser(id)).filter((u): u is User => !!u);
    if (friends.length) {
      const first = friends[0].name.split(' ')[0];
      return friends.length > 1 ? `${first} e mais ${friends.length - 1} foram` : `${first} foi`;
    }
    const h = resolvePlaceHours(p);
    if (h?.isOpenNow) return 'Aberto agora';
    if (p.totalVisits > 10) return `${p.totalVisits} visitas no noma`;
    return null;
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={{ paddingBottom: tabBarClearance(insetsBottom) }}
      >
        {/* Cabeçalho bordô */}
        <View style={[styles.header, { paddingTop: insetsTop + 16 }]}>
          <CornerMark size={300} right={-100} top={-90} color={colors.brandLight} />
          <Text style={styles.headerTitle} accessibilityRole="header">
            Explorar
          </Text>
          <View style={styles.searchRow}>
            <Pressable onPress={() => router.push('/search')} style={styles.flex1} accessibilityRole="search">
              <Glass variant="clear" radius={26} style={styles.mapSearch}>
                <Icon name="search" size={20} color={colors.onPhotoMuted} />
                <Text style={styles.headerSearchText}>Buscar no noma</Text>
              </Glass>
            </Pressable>
            {toggle}
          </View>
        </View>

        <View style={styles.sections}>
          {/* Categorias */}
          <View style={styles.section}>
            <SectionHeader title="Categorias" action="Ver todas ›" style={styles.pad} onAction={() => router.push('/categories')} />
            <View style={[styles.pad, styles.grid]}>
              {EXPLORE_GRID.map((k) => (
                <CategoryTile key={k} category={categoryByKey(k)!} size={tile} onPress={() => onCategory(k)} />
              ))}
            </View>
          </View>

          {/* Listas para você */}
          {lists.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Listas para você"
                style={styles.pad}
                onAction={() => router.push({ pathname: '/search', params: { tab: 'lists' } })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {lists.map((l) => (
                  <Pressable
                    key={l.id}
                    onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
                    accessibilityRole="button"
                    accessibilityLabel={l.title}
                    style={styles.listCard}
                  >
                    <View>
                      <ListCover cover={l.coverImage} width={220} height={130} />
                      <Glass variant="clear" radius={13} style={styles.listSaves}>
                        <Icon name="bookmark" size={12} color={colors.white} strokeWidth={2.2} />
                        <Text style={styles.listSavesText}>{l.savesCount ?? 0} salvos</Text>
                      </Glass>
                    </View>
                    <Text style={styles.listTitle} numberOfLines={1}>
                      {l.title}
                    </Text>
                    <Text style={styles.listMeta} numberOfLines={1}>
                      {l.creator ? `por @${l.creator.username} · ` : ''}
                      {l.placeIds.length} {l.placeIds.length === 1 ? 'lugar' : 'lugares'}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Pessoas para seguir */}
          {people.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Pessoas para seguir"
                style={styles.pad}
                onAction={() => router.push({ pathname: '/search', params: { tab: 'people' } })}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {people.map(({ user, reason: r }) => (
                  <PersonCard key={user.id} user={user} reason={r} />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Em alta perto de você */}
          {trending.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Em alta perto de você" action="Ver no mapa ›" style={styles.pad} onAction={onShowMap} />
              <View style={styles.pad}>
                <Glass variant="light" radius={28} style={styles.trendCard}>
                  {trending.map((p, i) => (
                    <Pressable
                      key={p.id}
                      onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.trendRow, i > 0 && styles.trendDivider, pressed && styles.pressed]}
                    >
                      <PlaceImage place={p} borderRadius={16} style={styles.trendThumb} />
                      <View style={styles.flex1}>
                        <Text style={styles.trendName} numberOfLines={1}>
                          {p.name}
                        </Text>
                        <Text style={styles.trendSub} numberOfLines={1}>
                          {placeLine(p, location)}
                        </Text>
                        {reason(p) ? <Text style={styles.trendReason}>{reason(p)}</Text> : null}
                      </View>
                      <Text style={styles.trendScore}>{formatScore(p.averageOverallRating || p.rating)}</Text>
                    </Pressable>
                  ))}
                </Glass>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function PersonCard({ user, reason }: { user: User; reason: string }) {
  const [following, setFollowing] = useState(false);
  const toggle = () => {
    const next = !following;
    setFollowing(next);
    (next ? profileService.follow(user.id) : profileService.unfollow(user.id)).catch(() => setFollowing(!next));
  };
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/user/[id]', params: { id: user.id } })}
      accessibilityRole="button"
      accessibilityLabel={user.name}
    >
      <Glass variant="light" radius={24} style={styles.person}>
        <Avatar uri={user.avatar} name={user.name} size={64} />
        <Text style={styles.personName} numberOfLines={1}>
          {user.name.split(' ')[0]}
        </Text>
        <Text style={styles.personReason} numberOfLines={1}>
          {reason}
        </Text>
        {following ? (
          <PrimaryButton label="Seguindo" height={34} fontSize={13} compact onPress={toggle} haptic={false} style={styles.personBtnOff} />
        ) : (
          <PrimaryButton label="Seguir" height={34} fontSize={14} compact onPress={toggle} />
        )}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pad: { paddingHorizontal: space.screenX },
  pressed: { opacity: 0.75 },
  header: {
    backgroundColor: colors.brand,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingHorizontal: space.screenX,
    paddingBottom: 26,
    gap: 18,
    overflow: 'hidden',
  },
  headerTitle: { fontFamily: fonts.heading, fontSize: 32, color: colors.onBrand, letterSpacing: -0.32 },
  headerSearchText: { fontFamily: fonts.body, fontSize: 15, color: colors.onPhotoMuted },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mapSearch: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mapSearchText: { fontFamily: fonts.body, fontSize: 15, color: colors.inkMuted },
  toggle: { height: 52, padding: 4, flexDirection: 'row', gap: 2 },
  toggleItem: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  toggleOnLight: { backgroundColor: colors.onBrand },
  toggleOnBrand: { backgroundColor: colors.brand },
  sections: { gap: 30, marginTop: 28 },
  section: { gap: 14 },
  row: { paddingHorizontal: space.screenX, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 16 },
  listCard: { width: 220, gap: 8 },
  listSaves: { position: 'absolute', left: 10, bottom: 10, height: 26, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  listSavesText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.white },
  listTitle: { marginTop: 4, fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  listMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  person: { width: 150, paddingVertical: 18, paddingHorizontal: 12, alignItems: 'center', gap: 4 },
  personName: { marginTop: 8, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  personReason: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginBottom: 10 },
  personBtnOff: { opacity: 0.7 },
  trendCard: { paddingHorizontal: 14 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  trendDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  trendThumb: { width: 72, height: 72 },
  trendName: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  trendSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  trendReason: { marginTop: 3, fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  trendScore: { fontFamily: fonts.heading, fontSize: 17, color: colors.brand },
  // Mapa
  mapTop: { position: 'absolute', left: 0, right: 0, top: 0, gap: 12 },
  chips: { paddingHorizontal: 16, gap: 8 },
  filterChip: { height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  badge: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.cream },
  locate: { position: 'absolute', right: 16 },
  selected: { position: 'absolute', left: 16, right: 16 },
  selectedInner: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 14 },
  selectedThumb: { width: 84, height: 84 },
  selectedTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  selectedName: { flex: 1, fontFamily: fonts.heading, fontSize: 18, color: colors.ink },
  selectedScore: { fontFamily: fonts.heading, fontSize: 17, color: colors.brand },
  selectedSub: { marginTop: 3, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  selectedFriends: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectedFriendsText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  emptyCard: { position: 'absolute', left: 16, right: 16, padding: 18, flexDirection: 'row', gap: 14 },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink },
  emptyText: { marginTop: 4, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  emptyLink: { marginTop: 10, fontFamily: fonts.bodySemi, fontSize: 14, color: colors.brand },
});
