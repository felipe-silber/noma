/**
 * Busca: campo de vidro com voltar, abas Lugares / Listas / Pessoas, chips de
 * filtro rápido e resultados. Sem resultado → Vazio-Busca, com "Sugerir um
 * lugar novo" (busca externa para cadastrar o lugar).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { listsService, profileService, usePlaceSearch, type RecommendedList } from '@/api';
import { registerPlace, registerUsers, runtimeUser } from '@/data/runtime';
import { StaticTabBar } from '@/features/nav/StaticTabBar';
import { useUserLocation } from '@/store/location';
import type { Place, User } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { resolvePlaceHours } from '@/utils/placeHours';
import { colors, fonts, space } from '@/theme';
import {
  Avatar,
  Chip,
  EmptyState,
  Glass,
  Icon,
  ListCover,
  RoundButton,
  Segmented,
  Stars,
  TextLink,
  formatScore,
  tabBarClearance,
} from '@/ui';
import { listMeta } from '@/features/lists/listMeta';
import { styled } from '@/design-system';

type Tab = 'places' | 'lists' | 'people';
type QuickFilter = 'open' | 'cheap' | 'top' | 'friends';

const QUICK: { key: QuickFilter; label: string }[] = [
  { key: 'open', label: 'Aberto agora' },
  { key: 'cheap', label: 'Até R$ 80' },
  { key: 'top', label: '4,5+' },
  { key: 'friends', label: 'Amigos foram' },
];

function placeLine(p: Place): string {
  const friend = p.friendsVisitedIds?.map((id) => runtimeUser(id)).find(Boolean);
  return [
    p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null,
    p.neighborhood || null,
    p.averagePricePerPerson > 0 ? `R$ ${Math.round(p.averagePricePerPerson)}` : null,
    friend ? `${friend.name.split(' ')[0]} foi` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: Tab; q?: string }>();
  const location = useUserLocation();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [query, setQuery] = useState(params.q ?? '');
  const [tab, setTab] = useState<Tab>(params.tab ?? 'places');
  const [quick, setQuick] = useState<Set<QuickFilter>>(new Set());
  const q = query.trim();

  const search = usePlaceSearch(tab === 'places' ? q : '', {
    latitude: location?.latitude,
    longitude: location?.longitude,
    limit: 40,
  });

  const [lists, setLists] = useState<RecommendedList[]>([]);
  const [people, setPeople] = useState<(User & { isFollowing?: boolean })[]>([]);
  const [loadingOther, setLoadingOther] = useState(false);

  useEffect(() => {
    if (tab === 'places' || q.length < 2) {
      setLists([]);
      setPeople([]);
      return;
    }
    setLoadingOther(true);
    let alive = true;
    const t = setTimeout(() => {
      const p =
        tab === 'lists'
          ? listsService.search(q, 1, 30).then((r) => {
              if (!alive) return;
              registerUsers(r.data.map((l) => l.creator));
              setLists(r.data);
            })
          : profileService.search(q.replace(/^@/, ''), 1, 30).then((r) => alive && setPeople(r.data));
      p.catch(() => {}).finally(() => alive && setLoadingOther(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, tab]);

  const places = useMemo(() => {
    return search.places.filter((p) => {
      if (quick.has('open') && resolvePlaceHours(p)?.isOpenNow !== true) return false;
      if (quick.has('cheap') && !(p.averagePricePerPerson > 0 && p.averagePricePerPerson <= 80)) return false;
      if (quick.has('top') && (p.averageOverallRating || p.rating) < 4.5) return false;
      if (quick.has('friends') && !(p.friendsVisitedIds?.length)) return false;
      return true;
    });
  }, [search.places, quick]);

  const toggleQuick = (k: QuickFilter) =>
    setQuick((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const openPlace = (p: Place) => {
    registerPlace(p);
    router.push({ pathname: '/place/[id]', params: { id: p.id } });
  };

  const loading = tab === 'places' ? search.loading : loadingOther;
  const count = tab === 'places' ? places.length : tab === 'lists' ? lists.length : people.length;
  const showEmpty = q.length >= 2 && !loading && count === 0;

  const header = (
    <View style={[styles.head, { paddingTop: insets.top + 16 }]}>
      <View style={styles.searchRow}>
        <RoundButton icon="back" accessibilityLabel="Voltar" onPress={() => router.back()} />
        <Glass variant="light" radius={26} style={styles.field}>
          <Icon name="search" size={20} color={colors.inkMuted} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Restaurante, prato, bairro…"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.brand}
            autoFocus={!params.q && !params.tab}
            returnKeyType="search"
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel="Buscar"
          />
          {query ? (
            <Pressable
              onPress={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              style={styles.clear}
            >
              <Icon name="close" size={12} color={colors.brand} strokeWidth={2.6} />
            </Pressable>
          ) : null}
        </Glass>
      </View>
      <Segmented
        value={tab}
        onChange={setTab}
        segments={[
          { key: 'places', label: 'Lugares' },
          { key: 'lists', label: 'Listas' },
          { key: 'people', label: 'Pessoas' },
        ]}
      />
    </View>
  );

  return (
    <View style={styles.screen}>
      {header}
      {tab === 'places' ? (
        <View>
          <FlatList
            horizontal
            data={QUICK}
            keyExtractor={(i) => i.key}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            renderItem={({ item }) => (
              <Chip label={item.label} selected={quick.has(item.key)} onPress={() => toggleQuick(item.key)} />
            )}
          />
        </View>
      ) : null}

      {showEmpty ? (
        <View style={styles.emptyWrap}>
          {tab === 'places' && search.externalRequested ? (
            <ExternalResults search={search} onPick={openPlace} />
          ) : (
            <EmptyState
              icon="search"
              title={`Nada para “${q}”`}
              text="Confira a grafia ou tente algo mais amplo, como o tipo de cozinha ou o bairro."
              secondary={
                tab === 'places' && search.externalAvailable
                  ? { label: 'Sugerir um lugar novo', onPress: search.requestExternal }
                  : undefined
              }
            />
          )}
        </View>
      ) : (
        <FlatList<Place | RecommendedList | User>
          data={(tab === 'places' ? places : tab === 'lists' ? lists : people) as (Place | RecommendedList | User)[]}
          keyExtractor={(i) => i.id}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={Keyboard.dismiss}
          contentContainerStyle={[styles.list, { paddingBottom: tabBarClearance(insets.bottom) }]}
          ListHeaderComponent={
            q.length >= 2 ? (
              <Text style={styles.count}>
                {loading ? 'Buscando…' : `${count} ${resultWord(tab, count)} para “${q}”`}
              </Text>
            ) : (
              <Text style={styles.count}>
                {tab === 'people' ? 'Busque por nome ou @usuário' : 'Digite pelo menos 2 letras'}
              </Text>
            )
          }
          ListFooterComponent={
            loading ? (
              <ActivityIndicator color={colors.brand} style={styles.spinner} />
            ) : tab === 'places' && q.length >= 3 && search.externalAvailable ? (
              search.externalRequested ? (
                <ExternalResults search={search} onPick={openPlace} />
              ) : (
                <View style={styles.notFound}>
                  <Text style={styles.count}>Não achou o lugar que procurava?</Text>
                  <TextLink label="Sugerir um lugar novo" onPress={search.requestExternal} underline />
                </View>
              )
            ) : undefined
          }
          renderItem={({ item, index }) => {
            const last = index === count - 1;
            if (tab === 'places') return <PlaceRow place={item as Place} onPress={() => openPlace(item as Place)} last={last} />;
            if (tab === 'lists') return <ListRow list={item as RecommendedList} last={last} />;
            return <PersonRow user={item as User & { isFollowing?: boolean }} last={last} />;
          }}
        />
      )}
      <StaticTabBar active="explore" />
    </View>
  );
}

function resultWord(tab: Tab, n: number) {
  if (tab === 'places') return n === 1 ? 'lugar' : 'lugares';
  if (tab === 'lists') return n === 1 ? 'lista' : 'listas';
  return n === 1 ? 'pessoa' : 'pessoas';
}

function PlaceRow({ place, onPress, last }: { place: Place; onPress: () => void; last: boolean }) {
  const rating = place.averageOverallRating || place.rating;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, nota ${formatScore(rating)}`}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <PlaceImage place={place} borderRadius={16} style={styles.thumb} />
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {place.name}
        </Text>
        {rating > 0 ? (
          <View style={styles.rating}>
            <Stars value={rating} size={12} />
            <Text style={styles.ratingText}>{formatScore(rating)}</Text>
          </View>
        ) : null}
        <Text style={styles.rowSub} numberOfLines={1}>
          {placeLine(place)}
        </Text>
      </View>
    </Pressable>
  );
}

function ListRow({ list, last }: { list: RecommendedList; last: boolean }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/collection/[id]', params: { id: list.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <ListCover cover={list.coverImage} width={64} height={64} radius={16} />
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {list.title}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {listMeta(list)}
        </Text>
      </View>
    </Pressable>
  );
}

function PersonRow({ user, last }: { user: User & { isFollowing?: boolean }; last: boolean }) {
  const [following, setFollowing] = useState(!!user.isFollowing);
  const toggle = () => {
    const next = !following;
    setFollowing(next);
    (next ? profileService.follow(user.id) : profileService.unfollow(user.id)).catch(() => setFollowing(!next));
  };
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/user/[id]', params: { id: user.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <Avatar uri={user.avatar} name={user.name} size={52} />
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {user.name}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          @{user.username} · {user.reviewCount} {user.reviewCount === 1 ? 'avaliação' : 'avaliações'}
        </Text>
      </View>
      <Chip label={following ? 'Seguindo' : 'Seguir'} selected={!following} onPress={toggle} height={36} />
    </Pressable>
  );
}

function ExternalResults({
  search,
  onPick,
}: {
  search: ReturnType<typeof usePlaceSearch>;
  onPick: (p: Place) => void;
}) {
  return (
    <View style={styles.external}>
      <Text style={styles.count}>Lugares encontrados fora do noma</Text>
      {search.externalLoading ? <ActivityIndicator color={colors.brand} /> : null}
      {search.external.map((s, i) => (
        <Pressable
          key={s.externalId}
          onPress={async () => {
            const p = await search.selectExternal(s);
            if (p) onPick(p);
          }}
          style={({ pressed }) => [styles.row, i < search.external.length - 1 && styles.divider, pressed && styles.pressed]}
        >
          <View style={[styles.thumb, styles.pinThumb]}>
            {search.resolvingId === s.externalId ? (
              <ActivityIndicator color={colors.brand} />
            ) : (
              <Icon name="pin" size={22} color={colors.brand} />
            )}
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              {s.name}
            </Text>
            <Text style={styles.rowSub} numberOfLines={1}>
              {s.secondaryText}
            </Text>
          </View>
        </Pressable>
      ))}
      {search.external.some((s) => s.attributionText) ? <Text style={styles.attr}>Resultados do Google</Text> : null}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  head: { paddingHorizontal: space.screenX, gap: 16, paddingBottom: 14 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  field: { flex: 1, height: 52, paddingLeft: 18, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.ink, paddingVertical: 0 },
  clear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { paddingHorizontal: space.screenX, gap: 8, paddingBottom: 12 },
  list: { paddingHorizontal: space.screenX },
  notFound: { alignItems: 'center', gap: 6, paddingVertical: 20 },
  count: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted, paddingTop: 4, paddingBottom: 6 },
  spinner: { marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  pressed: { opacity: 0.7 },
  thumb: { width: 64, height: 64, borderRadius: 16 },
  pinThumb: { backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ratingText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  emptyWrap: { flex: 1, justifyContent: 'center', paddingBottom: 120 },
  external: { flex: 1, paddingHorizontal: space.screenX, alignSelf: 'stretch' },
  attr: { fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted, marginTop: 8 },
}));
