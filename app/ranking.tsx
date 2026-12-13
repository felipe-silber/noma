import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  layout,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ChevronRightIcon, MapPinIcon, StarIcon, TrophyIcon } from '@/components/icons/Icons';
import { places } from '@/data/places';
import { friends, currentUser } from '@/data/users';
import { reviews } from '@/data/reviews';
import { useRankingLocation } from '@/store/rankingLocation';
import { FriendRanking, Place, RankingEntry, RankingTab, User } from '@/types';
import { rankingsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { PlaceRow } from '@/components/PlaceRow';
import { TIER_COLORS } from '@/data/achievementTiers';

type FriendEntry = {
  user: User;
  reviewCount: number;
  placesVisited: number;
  averageRating: number;
};

const TABS: { id: RankingTab; label: string }[] = [
  { id: 'restaurants', label: 'Lugares' },
  { id: 'friends', label: 'Pessoas' },
];

const PERIODS: { id: 'weekly' | 'monthly' | 'yearly'; label: string }[] = [
  { id: 'weekly', label: 'Semana' },
  { id: 'monthly', label: 'Mês' },
  { id: 'yearly', label: 'Ano' },
];

/** Metal do lugar no pódio — ouro, prata, bronze; o resto é neutro. */
/**
 * As três medalhas do pódio.
 *
 * Eram três hexadecimais soltos (`#D4A62A`, `#A9B0B8`, `#B4763C`) com o
 * número em branco por cima — 2,19 a 3,75:1, reprovado nos três. Agora saem
 * de `TIER_COLORS`, que é onde as medalhas do app já moram, e o número usa o
 * tom `ink` da própria medalha: 5,33 a 6,19:1.
 *
 * A face clara vale nos dois temas: uma medalha não inverte com o tema, e
 * sobre a tela escura ela já contrasta 12:1. O aro em `ink` é o que define a
 * borda sobre o creme, onde a face sozinha ficaria em 1,19:1.
 */
const PODIUM_TIERS = ['ouro', 'prata', 'bronze'] as const;

/**
 * O pódio: os três primeiros, com o campeão no meio e mais alto.
 *
 * O ranking inteiro é uma lista, mas as três primeiras posições são o que a
 * página existe para dizer — então elas saem da lista e viram desenho, com a
 * altura das colunas repetindo a ordem que os números já dão.
 */
function Podium({
  entries,
  onPress,
}: {
  entries: { id: string; name: string; sub: string; avatar?: string }[];
  onPress: (id: string) => void;
}) {
  if (entries.length === 0) return null;
  // Ordem visual: 2º, 1º, 3º.
  const order = [entries[1], entries[0], entries[2]].filter(Boolean);
  const heights = [78, 104, 62];

  return (
    <View style={styles.podium}>
      {order.map((entry, i) => {
        // i=0 é o segundo colocado, i=1 o primeiro, i=2 o terceiro.
        const place = i === 0 ? 1 : i === 1 ? 0 : 2;
        return (
          <Pressable
            key={entry.id}
            onPress={() => onPress(entry.id)}
            style={({ pressed }) => [styles.podiumCol, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Avatar uri={entry.avatar} size={place === 0 ? 64 : 52} bordered />
            <Text style={styles.podiumName} numberOfLines={1}>{entry.name}</Text>
            <Text style={styles.podiumSub} numberOfLines={1}>{entry.sub}</Text>
            <View
              style={[
                styles.podiumBar,
                {
                  height: heights[i],
                  backgroundColor: TIER_COLORS[PODIUM_TIERS[place]].light,
                  borderColor: TIER_COLORS[PODIUM_TIERS[place]].ink,
                },
              ]}
            >
              <Text
                style={[
                  styles.podiumRank,
                  { color: TIER_COLORS[PODIUM_TIERS[place]].ink },
                ]}
              >
                {place + 1}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A página de rankings.
 *
 * Uma pergunta por vez: onde, quem, e em que janela de tempo. As três escolhas
 * ficam numa fila só no topo; abaixo vem o pódio e, emendado nele, o resto da
 * lista a partir do quarto lugar — sem cartões intermediários separando as
 * posições 3 e 4, que são vizinhas e devem parecer vizinhas.
 */
export default function RankingScreen() {
  const { location } = useRankingLocation();
  const [tab, setTab] = useState<RankingTab>('restaurants');
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');

  const scopedPlaces = useMemo(() => {
    if (location.type === 'city') return places.filter((p) => p.city === location.name);
    return places.filter((p) => p.neighborhood === location.name);
  }, [location]);

  const placeFallback = useMemo(
    () => [...scopedPlaces].sort((a, b) => b.averageOverallRating - a.averageOverallRating).slice(0, 20),
    [scopedPlaces],
  );

  const friendsFallback = useMemo<FriendEntry[]>(() => {
    const all = [currentUser, ...friends];
    const scoped = location.type === 'city' ? all.filter((u) => u.city === location.name) : all;
    return scoped
      .map((u) => {
        const userReviews = reviews.filter((r) => r.userId === u.id);
        const avg =
          userReviews.length > 0
            ? userReviews.reduce((s, r) => s + r.overallRating, 0) / userReviews.length
            : u.averageRating;
        return { user: u, reviewCount: u.reviewCount, placesVisited: u.placesVisited, averageRating: avg };
      })
      .sort((a, b) => b.reviewCount - a.reviewCount);
  }, [location]);

  const locationFilters = {
    locationType: location.type,
    city: location.type === 'city' ? location.name : undefined,
    neighborhood: location.type === 'neighborhood' ? location.name : undefined,
  } as const;

  const { data: placeRanking, initialLoading: placesLoading } = useApiData<Place[]>(
    () =>
      tab === 'friends'
        ? Promise.resolve([])
        : rankingsService
            .get({ ...locationFilters, tab, period, metric: 'rated', limit: 20 })
            .then((r) => (r.data as RankingEntry[]).map((e) => e.place)),
    placeFallback,
    [location.type, location.name, tab, period],
  );

  const { data: friendsRanking, initialLoading: friendsLoading } = useApiData<FriendEntry[]>(
    () =>
      rankingsService
        .get({ ...locationFilters, tab: 'friends', limit: 50 })
        .then((r) =>
          (r.data as FriendRanking[]).map((e) => ({
            user: e.user,
            reviewCount: e.reviewCount,
            placesVisited: e.placesVisited,
            averageRating: e.averageRating,
          })),
        ),
    friendsFallback,
    [location.type, location.name],
  );

  const podiumEntries = useMemo(() => {
    if (tab === 'friends') {
      return friendsRanking.slice(0, 3).map((f) => ({
        id: f.user.id,
        name: f.user.username ?? f.user.name,
        sub: `${f.reviewCount} reviews`,
        avatar: f.user.avatar,
      }));
    }
    return placeRanking.slice(0, 3).map((p) => ({
      id: p.id,
      name: p.name,
      sub: p.averageOverallRating > 0 ? `${p.averageOverallRating.toFixed(1)} ★` : 'Sem nota',
      avatar: p.coverImage,
    }));
  }, [tab, placeRanking, friendsRanking]);

  const openEntry = (id: string) =>
    router.push(tab === 'friends' ? `/user/${id}` : `/place/${id}`);

  const header = (
    <>
      <ScreenHeader showBack title="Rankings" />

      <View style={styles.controls}>
        <Pressable
          onPress={() => router.push('/location-search')}
          style={({ pressed }) => [styles.locationBtn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <MapPinIcon size={15} color={theme.accent.ink} />
          <Text style={styles.locationName} numberOfLines={1}>{location.name}</Text>
          <ChevronRightIcon size={15} color={theme.text.muted} />
        </Pressable>

        <View style={styles.segment}>
          {TABS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[styles.segmentItem, tab === t.id && styles.segmentItemOn]}
            >
              <Text style={[styles.segmentText, tab === t.id && styles.segmentTextOn]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'restaurants' && (
          <View style={styles.periodRow}>
            {PERIODS.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => setPeriod(p.id)}
                style={[styles.periodChip, period === p.id && styles.periodChipOn]}
              >
                <Text style={[styles.periodText, period === p.id && styles.periodTextOn]}>
                  {p.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </>
  );

  if (placesLoading || friendsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {header}
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  const restPlaces = placeRanking.slice(3);
  const restFriends = friendsRanking.slice(3);
  const isEmpty = tab === 'friends' ? friendsRanking.length === 0 : placeRanking.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {header}

        {isEmpty ? (
          <View style={styles.list}>
            <EmptyState
              icon={<TrophyIcon size={26} color={theme.text.muted} />}
              title="Sem ranking por aqui"
              text="Escolha outra região ou período para ver as posições."
            />
          </View>
        ) : (
          <>
            <Podium entries={podiumEntries} onPress={openEntry} />

            <View style={styles.list}>
              {tab === 'restaurants'
                ? restPlaces.map((p, i) => (
                    <PlaceRow key={p.id} place={p} position={i + 4} showFriends />
                  ))
                : restFriends.map((f, i) => (
                    <Pressable
                      key={f.user.id}
                      onPress={() => router.push(`/user/${f.user.id}`)}
                      style={({ pressed }) => [styles.friendRow, { opacity: pressed ? 0.9 : 1 }]}
                    >
                      <Text style={styles.friendRank}>{i + 4}</Text>
                      <Avatar uri={f.user.avatar} size={44} bordered />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.friendName} numberOfLines={1}>
                          {f.user.username ?? f.user.name}
                        </Text>
                        <Text style={styles.friendMeta} numberOfLines={1}>
                          {f.reviewCount} reviews · {f.placesVisited} lugares
                        </Text>
                      </View>
                      <View style={styles.friendScore}>
                        <StarIcon size={13} color={theme.rating.fill} />
                        <Text style={styles.friendScoreText}>{f.averageRating.toFixed(1)}</Text>
                      </View>
                    </Pressable>
                  ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = styled((t) => ({
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingBottom: spacing['5xl'],
  },

  // ---- controles ----
  controls: {
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  locationName: {
    ...typography.bodyLg,
    fontSize: 17,
    color: t.text.primary,
  },
  segment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    backgroundColor: t.bg.surfaceAlt,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  segmentItemOn: {
    backgroundColor: t.accent.ink,
  },
  segmentText: {
    ...typography.body,
    fontSize: 13,
    color: t.text.secondary,
  },
  segmentTextOn: {
    color: t.text.onAccent,
  },
  periodRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  periodChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  periodChipOn: {
    borderColor: t.accent.ink,
    backgroundColor: t.accent.subtle ?? t.bg.surfaceAlt,
  },
  periodText: {
    ...typography.caption,
    fontSize: 12,
    color: t.text.secondary,
  },
  periodTextOn: {
    color: t.accent.ink,
  },

  // ---- pódio ----
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    marginTop: spacing.xl,
  },
  podiumCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  podiumName: {
    ...typography.bodyLg,
    fontSize: 13,
    textAlign: 'center',
    color: t.text.primary,
  },
  podiumSub: {
    ...typography.caption,
    fontSize: 11,
    color: t.text.muted,
  },
  podiumBar: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: spacing.sm,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    marginTop: 4,
    // O aro define a borda da medalha sobre o creme, onde a face clara
    // sozinha ficaria em 1,19:1. A cor vem da medalha, por linha.
    borderWidth: 1,
  },
  podiumRank: {
    ...typography.display,
    fontSize: 22,
    // Definido por linha, a partir da medalha — ver PODIUM_TIERS.
  },

  // ---- listagem ----
  list: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.border.subtle,
    backgroundColor: t.bg.surface,
  },
  friendRank: {
    ...typography.display,
    fontSize: 17,
    minWidth: 20,
    textAlign: 'center',
    color: t.border.subtle,
  },
  friendName: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.text.primary,
  },
  friendMeta: {
    ...typography.caption,
    fontSize: 12.5,
    marginTop: 2,
    color: t.text.secondary,
  },
  friendScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  friendScoreText: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.text.primary,
  },
}));
