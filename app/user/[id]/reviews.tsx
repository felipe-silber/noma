import React, { useMemo } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, View, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { themed, colors, layout, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { StarIcon } from '@/components/icons/Icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CompactReviewCard } from '@/components/CompactReviewCard';
import { useApp } from '@/store/AppContext';
import { reviewsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { visitMap } from '@/utils/visits';

export default function UserReviewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reviews, user } = useApp();

  // O estado local só tem o que foi publicado nesta sessão: a lista completa
  // vem do backend.
  const localReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.userId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, id],
  );
  const { data: myReviews , initialLoading: reviewsLoading } = useApiData(
    () => reviewsService.byUser(id ?? '', 1, 100).then((r) => r.data),
    localReviews,
    [id],
  );
  const isMe = id === user.id;
  // A lista traz todas as reviews do usuário, então os totais por lugar fecham.
  const visits = useMemo(() => visitMap(myReviews), [myReviews]);

  if (reviewsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title={isMe ? 'Seus reviews' : 'Reviews'} />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title={isMe ? 'Seus reviews' : 'Reviews'} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {myReviews.length === 0 ? (
          <EmptyState
            icon={<StarIcon size={26} color={colors.textTertiary} />}
            title="Nenhum review ainda"
            text="Os reviews publicados aparecem aqui."
            actionLabel={isMe ? 'Avaliar um lugar' : undefined}
            onActionPress={() =>
              router.push({ pathname: '/review/search', params: { mode: 'review' } })
            }
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {myReviews.map((r) => (
              <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: layout.screenPaddingH, paddingTop: spacing.lg },
  empty: { ...typography.bodySmall, color: colors.textSecondary, textAlign: 'center', paddingVertical: spacing.xl },
}));
