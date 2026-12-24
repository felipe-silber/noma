import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  layout,
  spacing,
  styled,
  theme,
} from '@/design-system';
import { EmptyState } from '@/components/EmptyState';
import { UsersIcon } from '@/components/icons/Icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CompactReviewCard } from '@/components/CompactReviewCard';
import { useApp } from '@/store/AppContext';
import { friends } from '@/data/users';
import { reviewsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';

export default function FriendsReviewsScreen() {
  const { reviews, user } = useApp();

  const seedFeed = useMemo(() => {
    const friendIds = friends.map((f) => f.id);
    return reviews
      .filter((r) => friendIds.includes(r.userId) && r.userId !== user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [reviews, user.id]);

  const { data: feed, initialLoading: feedLoading, refetch: refetchFeed, loading: feedFetching } = useApiData(
    () => reviewsService.feed(1, 50).then((r) => r.data),
    seedFeed,
  );

  // O feed do backend já é só de quem o usuário segue. Antes ele era filtrado de
  // novo pela lista de amigos do seed, o que descartava todo review real.
  const friendReviews = useMemo(
    () =>
      [...feed]
        .filter((review) => review.userId !== user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [feed, user.id],
  );

  const refresh = useRefresh([{ refetch: refetchFeed, loading: feedFetching }]);

  if (feedLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Reviews dos amigos" />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Reviews dos amigos" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={refresh.control}
      >
        {friendReviews.length === 0 ? (
          <EmptyState
            icon={<UsersIcon size={26} color={theme.text.muted} />}
            title="Nenhum review por aqui"
            text="Quando as pessoas que você segue avaliarem um lugar, os reviews aparecem aqui."
          />
        ) : (
          <>
            <Text style={styles.count}>{friendReviews.length} reviews</Text>
            <View style={styles.list}>
              {friendReviews.map((review) => (
                <CompactReviewCard key={review.id} review={review} />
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
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    paddingBottom: spacing['4xl'],
  },
  count: {
    ...({
      fontSize: 12,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: t.text.muted,
      fontWeight: '400',
      marginBottom: spacing.md,
    }),
  },
  list: {
    gap: spacing.sm,
  },
}));
