/** Perfil próprio (Perfil / Vazio-Perfil). */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import { achievementsService, reviewsService, statsService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { useFavorites } from '@/features/favorites/favoritesStore';
import { achievements as seedAchievements } from '@/data/achievements';
import { userStats as seedStats } from '@/data/stats';
import { ProfileView } from '@/features/profile/ProfileView';
import { useApp } from '@/store/AppContext';
import { colors } from '@/theme';
import { EmptyState } from '@/ui';
import { styled } from '@/design-system';

function profileHint(error: string | null): string {
  if (error && /token|401|unauthorized/i.test(error)) return 'Sua sessão expirou. Saia e entre de novo para continuar.';
  return 'Não conseguimos carregar seu perfil agora. Verifique sua conexão e tente de novo.';
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, reviews, lists, profileError, refreshProfile } = useApp();

  const seedMine = useMemo(
    () => reviews.filter((r) => r.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, user.id],
  );
  const myReviews = useApiData(() => reviewsService.byUser(user.id, 1, 50).then((r) => r.data), seedMine, [user.id]);
  const achievements = useApiData(() => achievementsService.me(), seedAchievements);
  const stats = useApiData(() => statsService.me(), seedStats);

  // Os favoritos vêm da store, já na ordem do perfil (o 1º é o destaque).
  const fav = useFavorites();
  const favorites = fav.items;

  // Sobre a faixa bordô do topo: o ícone é claro para aparecer.
  const refresh = useRefresh([myReviews, achievements, stats], {
    extra: async () => {
      await refreshProfile();
      await fav.reload();
    },
    tintColor: colors.onFill,
  });
  const myLists = useMemo(() => lists.filter((l) => l.userId === user.id), [lists, user.id]);

  const ready = useScreenReady(myReviews, achievements, stats, { ready: fav.loaded });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  if (!user.id) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="user"
          title="Não foi possível carregar seu perfil"
          text={profileHint(profileError)}
          action={{ label: 'Tentar novamente', onPress: refreshProfile }}
        />
      </View>
    );
  }

  return (
    <ProfileView
      isMe
      withTabBar
      user={user}
      stats={stats.data}
      achievements={achievements.data}
      favorites={favorites}
      lists={myLists}
      reviews={myReviews.data}
      refreshControl={refresh.control}
    />
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
}));
