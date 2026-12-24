/** Perfil próprio (Perfil / Vazio-Perfil). */
import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import { achievementsService, reviewsService, statsService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { achievements as seedAchievements } from '@/data/achievements';
import { getPlaceById } from '@/data/places';
import { userStats as seedStats } from '@/data/stats';
import { ProfileView } from '@/features/profile/ProfileView';
import { useApp } from '@/store/AppContext';
import { colors } from '@/theme';
import { EmptyState } from '@/ui';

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

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    myReviews.refetch();
    achievements.refetch();
    stats.refetch();
    await refreshProfile();
    setRefreshing(false);
  }, [myReviews, achievements, stats, refreshProfile]);

  const favorites = useMemo(
    () => user.favoritePlaces.map(getPlaceById).filter((p): p is NonNullable<typeof p> => !!p),
    [user.favoritePlaces],
  );
  const myLists = useMemo(() => lists.filter((l) => l.userId === user.id), [lists, user.id]);

  const ready = useScreenReady(myReviews, achievements, stats);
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
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cream} colors={[colors.brand]} />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
});
