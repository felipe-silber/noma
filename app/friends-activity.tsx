/**
 * Atividade dos amigos (canvas: Atividade-Amigos), o "Ver tudo" da Home.
 *
 * Quatro tipos de atividade, agrupados por dia (Hoje · Ontem · Esta semana · Mais
 * antigas) e filtráveis por chips: Tudo · Avaliações · Salvos · Listas · Marcações.
 * Dados: avaliações e salvos de quem a pessoa segue, as listas novas deles, e as
 * avaliações em que ela foi marcada.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Image as RNImage, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listsService, reviewsService, savedService, type FriendSave, type RecommendedList } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { registerPlaces, registerUsers } from '@/data/runtime';
import { FriendActivityRow } from '@/features/activity/FriendActivityRow';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import type { Place, Review } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { Chip, EmptyState, Label, TopBar, timeAgo } from '@/ui';
import { styled } from '@/design-system';

type Kind = 'review' | 'save' | 'list' | 'tagged';
type Activity =
  | { kind: 'review' | 'tagged'; at: string; review: Review }
  | { kind: 'save'; at: string; save: FriendSave }
  | { kind: 'list'; at: string; list: RecommendedList };

const FILTERS: { label: string; kind: Kind | null; empty: string }[] = [
  { label: 'Tudo', kind: null, empty: '' },
  { label: 'Avaliações', kind: 'review', empty: 'Nenhuma avaliação dos seus amigos por enquanto.' },
  { label: 'Salvos', kind: 'save', empty: 'Nenhum lugar salvo pelos seus amigos por enquanto.' },
  { label: 'Listas', kind: 'list', empty: 'Seus amigos ainda não criaram listas.' },
  { label: 'Marcações', kind: 'tagged', empty: 'Ninguém marcou você em uma avaliação por enquanto.' },
];

const GROUPS = ['Hoje', 'Ontem', 'Esta semana', 'Mais antigas'] as const;
type Group = (typeof GROUPS)[number];

/** Dia de calendário (não "há 24 h"): uma atividade das 23h de ontem é "Ontem" às 8h de hoje. */
function groupOf(iso: string): Group {
  const d = new Date(iso);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = Math.floor((start.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return 'Hoje';
  if (days === 1) return 'Ontem';
  if (days < 7) return 'Esta semana';
  return 'Mais antigas';
}

const NONE_SAVES: FriendSave[] = [];
const NONE_REVIEWS: Review[] = [];
const NONE_LISTS: RecommendedList[] = [];

export default function FriendsActivityScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const [filter, setFilter] = useState(0);

  const feed = useApiData<Review[]>(() => reviewsService.feed(1, 50).then((r) => r.data), NONE_REVIEWS);
  const saves = useApiData<FriendSave[]>(() => savedService.friendsFeed(1, 50).then((r) => r.data), NONE_SAVES);
  const lists = useApiData<RecommendedList[]>(() => listsService.friends(1, 30).then((r) => r.data), NONE_LISTS);

  const refresh = useRefresh([feed, saves, lists]);
  const ready = useScreenReady(feed, saves, lists);

  // Registra no catálogo local para as telas de detalhe abrirem sem esperar.
  useEffect(() => {
    registerUsers([...feed.data.map((r) => r.user), ...lists.data.map((l) => l.creator), ...saves.data.map((s) => s.user)]);
    registerPlaces([...feed.data.map((r) => r.place), ...saves.data.map((s) => s.place)].filter((p): p is Place => !!p));
  }, [feed.data, saves.data, lists.data]);

  const activity = useMemo<Activity[]>(() => {
    const items: Activity[] = [];
    for (const r of feed.data) {
      const tagged = r.companions?.some((c) => c.id === user.id);
      items.push({ kind: tagged ? 'tagged' : 'review', at: r.createdAt, review: r });
    }
    for (const s of saves.data) if (s.place) items.push({ kind: 'save', at: s.createdAt, save: s });
    for (const l of lists.data) items.push({ kind: 'list', at: l.createdAt, list: l });
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [feed.data, saves.data, lists.data, user.id]);

  const wanted = FILTERS[filter].kind;
  const shown = useMemo(() => activity.filter((a) => !wanted || a.kind === wanted), [activity, wanted]);
  const grouped = useMemo(
    () =>
      GROUPS.map((g) => ({ title: g, items: shown.filter((a) => groupOf(a.at) === g) })).filter((g) => g.items.length > 0),
    [shown],
  );

  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Amigos" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Amigos" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refresh.control}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }]}
      >
        <View style={styles.head}>
          <Label>Início</Label>
          <Text style={styles.h1} accessibilityRole="header">
            Atividade dos amigos
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {FILTERS.map((f, i) => (
            <Chip key={f.label} label={f.label} height={38} selected={i === filter} onPress={() => setFilter(i)} />
          ))}
        </ScrollView>

        {activity.length === 0 ? (
          <EmptyState
            compact
            icon="users"
            title="Sem atividade por enquanto"
            text="Quando quem você segue avaliar, salvar ou criar uma lista, aparece aqui."
            action={{ label: 'Encontrar amigos', onPress: () => router.push({ pathname: '/search', params: { tab: 'people' } }) }}
          />
        ) : grouped.length === 0 ? (
          <Text style={styles.none}>{FILTERS[filter].empty}</Text>
        ) : (
          <View style={styles.groups}>
            {grouped.map((g) => (
              <View key={g.title}>
                <Text style={styles.groupTitle}>{g.title}</Text>
                {g.items.map((a, i) => (
                  <Row key={`${a.kind}-${rowId(a)}`} a={a} last={i === g.items.length - 1} />
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function rowId(a: Activity): string {
  return a.kind === 'save' ? a.save.id : a.kind === 'list' ? a.list.id : a.review.id;
}

function Row({ a, last }: { a: Activity; last: boolean }) {
  const openUser = (id?: string) => (id ? () => router.push({ pathname: '/user/[id]', params: { id } }) : undefined);

  if (a.kind === 'list') {
    const l = a.list;
    const n = l.placeIds.length;
    const name = l.creator?.name || l.creator?.username || 'Alguém';
    return (
      <FriendActivityRow
        avatarUri={l.creator?.avatar}
        avatarName={name}
        parts={[
          [name, true],
          [' criou a lista ', false],
          [l.title, true],
        ]}
        time={timeAgo(a.at)}
        meta={`${n} ${n === 1 ? 'lugar' : 'lugares'}${l.isRanked ? ' · ranqueada' : ''}`}
        listIcon={l.isRanked ? 'listRanked' : 'list'}
        onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
        onAvatarPress={openUser(l.creator?.id)}
        last={last}
      />
    );
  }

  if (a.kind === 'save') {
    const s = a.save;
    const p = s.place!;
    const name = s.user.name || s.user.username;
    return (
      <FriendActivityRow
        avatarUri={s.user.avatar}
        avatarName={name}
        parts={[
          [name, true],
          [' salvou ', false],
          [p.name, true],
        ]}
        time={timeAgo(a.at)}
        meta={[p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null, p.neighborhood].filter(Boolean).join(' · ')}
        thumb={<PlaceImage place={p} borderRadius={16} style={StyleSheet.absoluteFill} />}
        onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
        onAvatarPress={openUser(s.user.id)}
        last={last}
      />
    );
  }

  const r = a.review;
  const name = r.user?.name || r.user?.username || 'Alguém';
  const place = r.place;
  const photo = r.photos?.[0]?.uri;
  const thumb = photo ? (
    <RNImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
  ) : place ? (
    <PlaceImage place={place} borderRadius={16} style={StyleSheet.absoluteFill} />
  ) : undefined;

  return (
    <FriendActivityRow
      avatarUri={r.user?.avatar}
      avatarName={name}
      parts={
        a.kind === 'tagged'
          ? [
              [name, true],
              [' marcou você em ', false],
              [place?.name ?? '', true],
            ]
          : [
              [name, true],
              [' avaliou ', false],
              [place?.name ?? '', true],
            ]
      }
      time={timeAgo(a.at)}
      rating={a.kind === 'review' ? r.overallRating : undefined}
      excerpt={a.kind === 'review' ? r.reviewText?.trim() : undefined}
      tag={a.kind === 'tagged' ? 'Marcou você' : undefined}
      thumb={thumb}
      onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
      onAvatarPress={openUser(r.user?.id)}
      last={last}
    />
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingTop: 8, gap: 18 },
  head: { paddingHorizontal: 20, gap: 6 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  chips: { paddingHorizontal: 20, gap: 12 },
  groups: { paddingHorizontal: 20, gap: 22 },
  groupTitle: { fontFamily: fonts.heading, fontSize: 20, color: colors.ink, marginBottom: 2 },
  none: { paddingHorizontal: 32, paddingTop: 24, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted, textAlign: 'center' },
}));
