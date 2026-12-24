/**
 * Salvos: abas Lugares salvos / Listas salvas. Lugares em grade com filtro
 * (Todos, Quero ir, Já fui, Perto de mim) e atalho "Ver salvos no mapa".
 * Vazio → Vazio-Salvos.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { savedService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { getPlaceById } from '@/data/places';
import { registerPlaces } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import { useUserLocation } from '@/store/location';
import type { Place } from '@/types';
import { haversineKm } from '@/utils/geo';
import { colors, fonts, space } from '@/theme';
import {
  Chip,
  EmptyState,
  Glass,
  Icon,
  ListCover,
  PlaceTile,
  PrimaryButton,
  RoundButton,
  Segmented,
  tabBarClearance,
} from '@/ui';

type Tab = 'places' | 'lists';
type Filter = 'all' | 'want' | 'been' | 'near';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'want', label: 'Quero ir' },
  { key: 'been', label: 'Já fui' },
  { key: 'near', label: 'Perto de mim' },
];

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const { saved, savedLists, lists, user, reviews, removeSaved, refreshProfile } = useApp();
  const location = useUserLocation();
  const [tab, setTab] = useState<Tab>(params.tab === 'lists' ? 'lists' : 'places');
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { data: remote, refetch, ready: remoteReady } = useApiData(() => savedService.list(), [], [saved.length]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    refetch();
    await refreshProfile();
    setRefreshing(false);
  }, [refetch, refreshProfile]);

  const places = useMemo(() => {
    const byId = new Map<string, Place>();
    for (const r of remote) if (r.place) byId.set(r.placeId, r.place);
    registerPlaces([...byId.values()]);
    return saved
      .map((s) => ({ entry: s, place: byId.get(s.placeId) ?? getPlaceById(s.placeId) }))
      .filter((x): x is { entry: (typeof saved)[number]; place: Place } => !!x.place);
  }, [saved, remote]);

  const reviewed = useMemo(
    () => new Set(reviews.filter((r) => r.userId === user.id).map((r) => r.placeId)),
    [reviews, user.id],
  );

  const shown = useMemo(() => {
    let list = places;
    if (filter === 'want') list = list.filter((x) => x.entry.listType === 'want_to_go' && !reviewed.has(x.place.id));
    if (filter === 'been') list = list.filter((x) => x.entry.listType === 'visited' || reviewed.has(x.place.id));
    if (filter === 'near' && location)
      list = [...list].sort((a, b) => haversineKm(location, a.place.coordinates) - haversineKm(location, b.place.coordinates));
    return list;
  }, [places, filter, reviewed, location]);

  const myLists = useMemo(() => lists.filter((l) => l.userId === user.id), [lists, user.id]);
  const listCount = myLists.length + savedLists.length;
  const tile = Math.floor((width - space.screenX * 2 - 12) / 2);
  const empty = tab === 'places' ? places.length === 0 : listCount === 0;

  // Os lugares salvos chegam do servidor com os dados completos de cada lugar.
  const ready = useScreenReady({ ready: remoteReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.head, { paddingTop: insets.top + 16 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            Salvos
          </Text>
          {!empty ? (
            <RoundButton icon="search" accessibilityLabel="Buscar" onPress={() => router.push('/search')} />
          ) : null}
        </View>
        <Segmented
          value={tab}
          onChange={setTab}
          segments={[
            { key: 'places', label: `Lugares · ${places.length}`, icon: 'bookmark' },
            { key: 'lists', label: `Listas · ${listCount}`, icon: 'listRanked' },
          ]}
        />
      </View>

      {empty ? (
        <View style={styles.emptyWrap}>
          {tab === 'places' ? (
            <EmptyState
              icon="bookmark"
              title="Nada salvo ainda"
              text="Toque no marcador de um lugar ou de uma lista para guardar aqui e decidir depois."
              action={{ label: 'Explorar lugares', onPress: () => router.navigate('/(tabs)/explore') }}
            />
          ) : (
            <EmptyState
              icon="listRanked"
              title="Nenhuma lista por aqui"
              text="Crie uma lista com seus lugares ou salve as listas de quem você segue."
              action={{ label: 'Criar lista', onPress: () => router.push('/list/new') }}
              secondary={{ label: 'Explorar listas', onPress: () => router.push({ pathname: '/search', params: { tab: 'lists' } }) }}
            />
          )}
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: tabBarClearance(insets.bottom) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        >
          {tab === 'places' ? (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {FILTERS.map((f) => (
                  <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
                ))}
              </ScrollView>
              <View style={styles.pad}>
                <Pressable
                  onPress={() => router.navigate({ pathname: '/(tabs)/explore', params: { view: 'map', saved: '1' } })}
                  accessibilityRole="button"
                >
                  <Glass variant="light" radius={20} style={styles.mapRow}>
                    <View style={styles.mapIcon}>
                      <Icon name="pin" size={20} color={colors.brand} />
                    </View>
                    <Text style={styles.mapText}>Ver salvos no mapa</Text>
                    <Icon name="chevronRight" size={18} color={colors.inkMuted} />
                  </Glass>
                </Pressable>
                {shown.length === 0 ? (
                  <Text style={styles.none}>Nenhum lugar com esse filtro.</Text>
                ) : (
                  <View style={styles.grid}>
                    {shown.map(({ place }) => (
                      <PlaceTile
                        key={place.id}
                        place={place}
                        width={tile}
                        onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
                        onToggleSave={() => removeSaved(place.id)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          ) : (
            <View style={[styles.pad, styles.lists]}>
              {myLists.length > 0 ? <Text style={styles.group}>Minhas listas</Text> : null}
              {myLists.map((l) => (
                <ListRow
                  key={l.id}
                  title={l.title}
                  meta={`${l.isRanked ? 'Ranqueada · ' : ''}${l.placeIds.length} ${l.placeIds.length === 1 ? 'lugar' : 'lugares'}${l.isPublic ? '' : ' · privada'}`}
                  cover={l.coverImage}
                  onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
                />
              ))}
              {savedLists.length > 0 ? <Text style={[styles.group, myLists.length > 0 && styles.groupGap]}>Listas salvas</Text> : null}
              {savedLists.map((l) => (
                <ListRow
                  key={l.id}
                  title={l.title}
                  meta={`${l.authorUsername ? `por @${l.authorUsername}` : l.authorName ? `por ${l.authorName}` : ''}${
                    l.authorUsername || l.authorName ? ' · ' : ''
                  }${l.isRanked ? 'Ranqueada · ' : ''}${l.placeCount} ${l.placeCount === 1 ? 'lugar' : 'lugares'}`}
                  cover={l.coverImage}
                  onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
                />
              ))}
              <PrimaryButton label="Criar lista" icon="plus" onPress={() => router.push('/list/new')} style={styles.create} />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function ListRow({
  title,
  meta,
  cover,
  onPress,
}: {
  title: string;
  meta: string;
  cover?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}>
      <ListCover cover={cover} width={84} height={84} radius={18} />
      <View style={styles.flex1}>
        <Text style={styles.listTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.listMeta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.inkMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.75 },
  head: { paddingHorizontal: space.screenX, gap: 20, paddingBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 37, letterSpacing: -0.34, color: colors.ink },
  emptyWrap: { flex: 1, justifyContent: 'center', paddingBottom: 110 },
  chips: { paddingHorizontal: space.screenX, gap: 8, paddingBottom: 16 },
  pad: { paddingHorizontal: space.screenX },
  mapRow: { height: 56, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  mapIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' },
  mapText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 20 },
  none: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  lists: { gap: 4 },
  group: { fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 0.96, textTransform: 'uppercase', color: colors.inkMuted, marginBottom: 6 },
  groupGap: { marginTop: 18 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  listTitle: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 22, color: colors.ink },
  listMeta: { marginTop: 3, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  create: { marginTop: 20 },
});
