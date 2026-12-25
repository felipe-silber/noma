import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import {
  achievementsService,
  favoritesService,
  listsService,
  moderationService,
  profileService,
  reviewsService,
} from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { getListsByUser } from '@/data/lists';
import { getPlaceById } from '@/data/places';
import { reviews as seedReviews } from '@/data/reviews';
import { runtimeFriends } from '@/data/runtime';
import { computeUserStats } from '@/data/stats';
import { getUserById } from '@/data/users';
import { StaticTabBar } from '@/features/nav/StaticTabBar';
import { showContentMenu } from '@/features/moderation/contentMenu';
import { ProfileView } from '@/features/profile/ProfileView';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import type { Achievement, Place, PlaceList, Review, User, UserStats } from '@/types';
import { colors } from '@/theme';
import { EmptyState, TopBar } from '@/ui';
import { styled } from '@/design-system';

const NO_ACHIEVEMENTS: Achievement[] = [];

/**
 * O backend só tem estatísticas para o usuário logado (`/stats/me`), e o
 * `computeUserStats` lê o seed local — por isso o "lugar mais visitado" de outro
 * usuário saía errado. O resumo exibido no perfil (lugar mais visitado e
 * distribuição das notas) é derivado aqui das reviews reais dele, com as mesmas
 * regras do backend.
 */
function summaryFromReviews(
  reviews: Review[],
): Pick<UserStats, 'mostVisitedPlace' | 'mostVisitedPlaceVisits' | 'ratingDistribution'> {
  const byPlace = new Map<string, Review[]>();
  for (const review of reviews) {
    const group = byPlace.get(review.placeId);
    if (group) group.push(review);
    else byPlace.set(review.placeId, [review]);
  }

  // Mais reviews vence; no empate, o lugar visitado mais recentemente.
  const latestVisit = (group: Review[]) =>
    group.reduce((max, r) => (r.visitDate > max ? r.visitDate : max), '');
  let top: Review[] | undefined;
  for (const group of byPlace.values()) {
    if (
      !top ||
      group.length > top.length ||
      (group.length === top.length && latestVisit(group) > latestVisit(top))
    ) {
      top = group;
    }
  }
  const sample = top?.find((r) => r.place) ?? top?.[0];

  const toHalf = (value: number) => Math.round(value * 2) / 2;
  const ratingDistribution = Array.from({ length: 10 }, (_, i) => {
    const rating = (i + 1) / 2;
    return { rating, count: reviews.filter((r) => toHalf(r.overallRating) === rating).length };
  });

  return {
    mostVisitedPlace: sample ? sample.place ?? getPlaceById(sample.placeId) : undefined,
    mostVisitedPlaceVisits: top?.length ?? 0,
    ratingDistribution,
  };
}

export default function UserProfileScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user: me } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = id ?? '';

  const { data: user, ready: userReady, refetch: refetchUser, loading: userLoading } = useApiData<
    (User & { isFollowing?: boolean; blockedByMe?: boolean }) | undefined
  >(() => profileService.getByUsernameOrId(userId), getUserById(userId), [userId]);

  const seedUserReviews = useMemo(
    () => seedReviews.filter((r) => r.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [user?.id],
  );
  const { data: userReviews, ready: reviewsReady, refetch: refetchReviews, loading: reviewsLoading } = useApiData(
    () => reviewsService.byUser(userId, 1, 50).then((r) => r.data),
    seedUserReviews,
    [userId],
  );
  const stats = useMemo(
    () => ({ ...computeUserStats(user?.id ?? ''), ...summaryFromReviews(userReviews) }),
    [user?.id, userReviews],
  );
  const profileId = user?.id;
  const { data: achievements, ready: achievementsReady, refetch: refetchAchievements, loading: achievementsLoading } = useApiData(
    () => (profileId ? achievementsService.byUser(profileId) : Promise.resolve(NO_ACHIEVEMENTS)),
    NO_ACHIEVEMENTS,
    [profileId],
  );
  const seedFavorites = useMemo(
    () => (user?.favoritePlaces ?? []).map(getPlaceById).filter((p): p is Place => !!p),
    [user?.favoritePlaces],
  );
  const { data: favorites, ready: favoritesReady, refetch: refetchFavorites, loading: favoritesLoading } = useApiData(
    () => (profileId ? favoritesService.byUser(profileId) : Promise.resolve([] as Place[])),
    seedFavorites,
    [profileId],
  );
  const seedLists = useMemo(() => (user ? getListsByUser(user.id).filter((l) => l.isPublic) : []), [user]);
  const { data: userLists, ready: listsReady, refetch: refetchLists, loading: listsLoading } = useApiData(
    () => (profileId ? listsService.byUser(profileId) : Promise.resolve([] as PlaceList[])),
    seedLists,
    [profileId],
  );

  // "Seguido por": seguidores deste perfil que a pessoa logada segue.
  const { data: followers, ready: followersReady, refetch: refetchFollowers, loading: followersLoading } = useApiData(
    () => (profileId ? profileService.followers(profileId, 1, 100).then((r) => r.data) : Promise.resolve([] as User[])),
    [] as User[],
    [profileId],
  );
  const followedBy = useMemo(() => {
    const mine = new Set((runtimeFriends() ?? []).map((f) => f.id));
    return followers.filter((f) => mine.has(f.id) && f.id !== me.id);
  }, [followers, me.id]);

  const [following, setFollowing] = useState(false);
  useEffect(() => {
    setFollowing(!!user?.isFollowing);
  }, [user]);

  const toggleFollow = () => {
    if (!user) return;
    const next = !following;
    setFollowing(next);
    (next ? profileService.follow(user.id) : profileService.unfollow(user.id))
      .then(() => toast.showSuccess(next ? `Seguindo @${user.username}` : `Deixou de seguir @${user.username}`))
      .catch(() => {
        setFollowing(!next);
        toast.showError('Não foi possível atualizar. Tente de novo.');
      });
  };

  const refresh = useRefresh(
    [
      { refetch: refetchUser, loading: userLoading },
      { refetch: refetchReviews, loading: reviewsLoading },
      { refetch: refetchAchievements, loading: achievementsLoading },
      { refetch: refetchFavorites, loading: favoritesLoading },
      { refetch: refetchLists, loading: listsLoading },
      { refetch: refetchFollowers, loading: followersLoading },
    ],
    // Sobre a faixa bordô do topo, como no perfil próprio.
    { tintColor: colors.onFill },
  );

  // Perfil, avaliações, conquistas, favoritos, listas e seguidores: as quatro
  // últimas só buscam quando o id chega, e a tela espera por elas também.
  const ready = useScreenReady(
    { ready: userReady },
    { ready: reviewsReady },
    { ready: achievementsReady },
    { ready: favoritesReady },
    { ready: listsReady },
    { ready: followersReady },
  );
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.screen}>
        <TopBar title="Perfil" />
        <View style={styles.center}>
          <EmptyState icon="user" title="Usuário não encontrado" text="O perfil pode ter sido removido ou o link está incorreto." />
        </View>
      </View>
    );
  }

  // Bloqueado por mim: não mostra o conteúdo; oferece desbloquear.
  if (user.blockedByMe) {
    return (
      <View style={styles.screen}>
        <TopBar title={`@${user.username}`} />
        <View style={styles.center}>
          <EmptyState
            icon="block"
            title={`Você bloqueou @${user.username}`}
            text="Vocês não veem o conteúdo um do outro."
            action={{
              label: 'Desbloquear',
              onPress: () =>
                moderationService
                  .unblock(user.id)
                  .then(() => {
                    toast.showSuccess(`@${user.username} foi desbloqueado.`);
                    refetchUser();
                  })
                  .catch(() => toast.showError('Não foi possível desbloquear agora.')),
            }}
          />
        </View>
      </View>
    );
  }

  const isMe = user.id === me.id;

  return (
    <View style={styles.screen}>
      <ProfileView
        isMe={isMe}
        withTabBar
        user={user}
        stats={stats}
        achievements={achievements}
        favorites={favorites}
        lists={userLists}
        reviews={userReviews}
        following={following}
        refreshControl={refresh.control}
        onToggleFollow={toggleFollow}
        followedBy={followedBy}
        onMore={
          isMe
            ? undefined
            : () =>
                showContentMenu({
                  kind: 'user',
                  id: user.id,
                  label: user.name,
                  author: { id: user.id, username: user.username },
                  onBlocked: () => router.back(),
                  notify: { success: toast.showSuccess, error: toast.showError },
                })
        }
      />
      <StaticTabBar active="index" />
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center' },
}));
