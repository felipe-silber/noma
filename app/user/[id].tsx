import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  NomaIconButton,
  layout,
  spacing,
  styled,
  theme,
} from '@/design-system';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ProfileBody } from '@/components/ProfileBody';
import { ScreenHeader } from '@/components/ScreenHeader';
import { DotsIcon, UserIcon } from '@/components/icons/Icons';
import { getUserById } from '@/data/users';
import { getPlaceById } from '@/data/places';
import { getListsByUser } from '@/data/lists';
import { reviews as seedReviews } from '@/data/reviews';
import { computeUserStats } from '@/data/stats';
import { Achievement, Place, PlaceList, Review, User, UserStats } from '@/types';
import {
  achievementsService,
  favoritesService,
  listsService,
  moderationService,
  profileService,
  reviewsService,
} from '@/api';
import { useToast } from '@/store/ToastContext';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { useApp } from '@/store/AppContext';
import { showContentMenu } from '@/features/moderation/contentMenu';

/** Placeholder estável enquanto as conquistas do perfil carregam. */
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
  const { user: me } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = id ?? '';

  const { data: user, initialLoading: userLoading, refetch: refetchUser } = useApiData<(User & { isFollowing?: boolean; blockedByMe?: boolean }) | undefined>(
    () => profileService.getByUsernameOrId(userId),
    getUserById(userId),
    [userId],
  );

  const seedUserReviews = useMemo(
    () =>
      seedReviews
        .filter((r) => r.userId === user?.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [user?.id],
  );
  const { data: userReviews, initialLoading: reviewsLoading } = useApiData(
    () => reviewsService.byUser(userId, 1, 50).then((r) => r.data),
    seedUserReviews,
    [userId],
  );

  const stats = useMemo(
    () => ({ ...computeUserStats(user?.id ?? ''), ...summaryFromReviews(userReviews) }),
    [user?.id, userReviews],
  );
  // Conquistas, favoritos e listas vêm do backend. As buscas esperam o perfil
  // carregar porque a rota aceita @username, e esses endpoints querem o id.
  const profileId = user?.id;
  const { data: achievements } = useApiData(
    () => (profileId ? achievementsService.byUser(profileId) : Promise.resolve(NO_ACHIEVEMENTS)),
    NO_ACHIEVEMENTS,
    [profileId],
  );
  const seedFavorites = useMemo(
    () => (user?.favoritePlaces ?? []).map(getPlaceById).filter((p): p is Place => !!p),
    [user?.favoritePlaces],
  );
  const { data: favorites } = useApiData(
    () => (profileId ? favoritesService.byUser(profileId) : Promise.resolve([] as Place[])),
    seedFavorites,
    [profileId],
  );
  const seedLists = useMemo(
    () => (user ? getListsByUser(user.id).filter((l) => l.isPublic) : []),
    [user],
  );
  const { data: userLists } = useApiData(
    () => (profileId ? listsService.byUser(profileId) : Promise.resolve([] as PlaceList[])),
    seedLists,
    [profileId],
  );

  const toast = useToast();
  const [following, setFollowing] = useState(false);
  useEffect(() => {
    setFollowing(!!(user && 'isFollowing' in user && user.isFollowing));
  }, [user]);

  const toggleFollow = () => {
    if (!user) return;
    const next = !following;
    setFollowing(next);
    const call = next ? profileService.follow(user.id) : profileService.unfollow(user.id);
    call
      .then(() =>
        toast.showSuccess(next ? `Seguindo @${user.username}` : `Deixou de seguir @${user.username}`),
      )
      .catch(() => {
        setFollowing(!next);
        toast.showError('Não foi possível atualizar. Tente de novo.');
      });
  };

  if (userLoading || reviewsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Perfil" />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Perfil" />
        <EmptyState
          icon={<UserIcon size={26} color={theme.text.muted} />}
          title="Usuário não encontrado"
          text="O perfil pode ter sido removido ou o link está incorreto."
        />
      </SafeAreaView>
    );
  }

  /*
   * Perfil que eu bloqueei: só o cartão e o desbloqueio.
   *
   * O backend já não manda conteúdo nesse caso; a tela não tenta mostrar
   * avaliações vazias como se a pessoa não tivesse nenhuma — diz o que
   * aconteceu e oferece o caminho de volta.
   */
  if (user.blockedByMe) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title={`@${user.username}`} />
        <EmptyState
          icon={<UserIcon size={26} color={theme.text.muted} />}
          title={`Você bloqueou @${user.username}`}
          text="Vocês não veem o conteúdo um do outro."
          actionLabel="Desbloquear"
          onActionPress={() =>
            moderationService
              .unblock(user.id)
              .then(() => {
                toast.showSuccess(`@${user.username} foi desbloqueado.`);
                refetchUser();
              })
              .catch(() => toast.showError('Não foi possível desbloquear agora.'))
          }
        />
      </SafeAreaView>
    );
  }

  const isMe = user.id === me.id;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        showBack
        title={`@${user.username}`}
        right={
          // Denunciar e bloquear — diretriz 1.2 da App Store.
          !isMe ? (
            <NomaIconButton
              icon={(c, sz) => <DotsIcon size={sz} color={c} />}
              onPress={() =>
                showContentMenu({
                  kind: 'user',
                  id: user.id,
                  label: user.name,
                  author: { id: user.id, username: user.username },
                  onBlocked: () => router.back(),
                  notify: { success: toast.showSuccess, error: toast.showError },
                })
              }
              accessibilityLabel="Mais opções"
            />
          ) : undefined
        }
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <ProfileBody
          user={user}
          stats={stats}
          achievements={achievements}
          favorites={favorites}
          lists={userLists}
          reviews={userReviews}
          actions={
            <Button
              label={following ? 'Seguindo' : 'Seguir'}
              variant={following ? 'secondary' : 'primary'}
              onPress={toggleFollow}
              fullWidth
            />
          }
        />

        <View style={{ height: spacing['4xl'] }} />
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
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },
}));
