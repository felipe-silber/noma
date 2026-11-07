import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, spacing, typography } from '@/theme';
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
const PODIUM = ['#D4A62A', '#A9B0B8', '#B4763C'];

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
                { height: heights[i], backgroundColor: PODIUM[place] },
              ]}
            >
              <Text style={styles.podiumRank}>{place + 1}</Text>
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
          <MapPinIcon size={15} color={colors.primary ?? colors.bordeaux} />
          <Text style={styles.locationName} numberOfLines={1}>{location.name}</Text>
          <ChevronRightIcon size={15} color={colors.textTertiary} />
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
              icon={<TrophyIcon size={26} color={colors.textTertiary} />}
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
                        <StarIcon size={13} color={colors.star} />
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

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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
    ...typography['body-lg'],
    fontSize: 17,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  segment: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 999,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  segmentItemOn: {
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  segmentText: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  segmentTextOn: {
    color: '#FFFFFF',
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
    borderColor: colors['divider-silk'] ?? colors.border,
  },
  periodChipOn: {
    borderColor: colors.primary ?? colors.bordeaux,
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  periodText: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  periodTextOn: {
    color: colors.primary ?? colors.bordeaux,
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
    ...typography['body-lg'],
    fontSize: 13,
    textAlign: 'center',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  podiumSub: {
    ...typography['meta-data'],
    fontSize: 11,
    color: colors.textTertiary,
  },
  podiumBar: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: spacing.sm,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    marginTop: 4,
  },
  podiumRank: {
    ...typography['display-hero'],
    fontSize: 22,
    color: '#FFFFFF',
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
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  friendRank: {
    ...typography['display-hero'],
    fontSize: 17,
    minWidth: 20,
    textAlign: 'center',
    color: colors['outline-variant'] ?? colors.textTertiary,
  },
  friendName: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  friendMeta: {
    ...typography['meta-data'],
    fontSize: 12.5,
    marginTop: 2,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  friendScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  friendScoreText: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
}));
