import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { TieredAchievementCard } from '@/components/TieredAchievementCard';
import { buildTieredAchievements } from '@/data/achievementTiers';
import { EmptyState } from '@/components/EmptyState';
import { ChevronLeftIcon, TrophyIcon } from '@/components/icons/Icons';
import { achievements as seedAchievements } from '@/data/achievements';
import { AchievementCategory } from '@/types';
import { achievementsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';

type Filter = 'all' | AchievementCategory;

export default function AchievementsScreen() {
  const [filter, setFilter] = useState<Filter>('all');

  // Sempre lista o catálogo completo: com sessão vem o progresso real; se a
  // rota autenticada falhar, cai no catálogo público (progresso zerado).
  const { data: achievements, initialLoading } = useApiData(
    () => achievementsService.me().catch(() => achievementsService.catalog()),
    seedAchievements,
  );

  /** As cinco trilhas, com o nível calculado a partir do progresso real. */
  const tracks = useMemo(() => buildTieredAchievements(achievements), [achievements]);

  const tabs = useMemo<{ id: Filter; label: string }[]>(
    () => [
      { id: 'all', label: 'Todas' },
      ...tracks.map((t) => ({ id: t.category as Filter, label: t.title })),
    ],
    [tracks],
  );

  /** Nível mais alto primeiro; dentro do mesmo nível, quem está mais perto. */
  const visible = useMemo(() => {
    const list = filter === 'all' ? tracks : tracks.filter((t) => t.category === filter);
    return [...list].sort((a, b) => b.tierIndex - a.tierIndex || b.progress - a.progress);
  }, [tracks, filter]);

  const header = (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={8}
        style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.75 : 1 }]}
        accessibilityLabel="Voltar"
      >
        <ChevronLeftIcon size={22} color={colors['charcoal-ink'] ?? colors.textPrimary} />
      </Pressable>
      <Text style={styles.title}>Conquistas</Text>
      <Text style={styles.subtitle}>Cada trilha sobe de bronze a diamante.</Text>
    </View>
  );

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {header}
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {header}

        {achievements.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {tabs.map((t) => {
              const active = filter === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setFilter(t.id)}
                  style={({ pressed }) => [
                    styles.chip,
                    active && styles.chipActive,
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.list}>
          {visible.length === 0 ? (
            <EmptyState
              icon={<TrophyIcon size={26} color={colors.textTertiary} />}
              title="Nenhuma conquista ainda"
              text="Avalie lugares para começar a desbloquear conquistas."
            />
          ) : (
            visible.map((t) => <TieredAchievementCard key={t.category} item={t} />)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  // Fundo um tom abaixo dos cards, que são brancos e sem borda.
  container: {
    flex: 1,
    backgroundColor: colors['surface-container-low'] ?? colors.background,
  },
  scroll: {
    paddingBottom: spacing['4xl'],
  },
  header: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  title: {
    ...typography['body-lg'],
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.primary ?? colors.bordeaux,
  },
  subtitle: {
    ...typography['body-lg'],
    fontSize: 17,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  chip: {
    height: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors['surface-container-high'] ?? colors.surfaceAlt,
  },
  chipActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  chipLabel: {
    ...typography['body-md'],
    fontSize: 15,
    color: colors.textSecondary,
  },
  chipLabelActive: {
    color: '#FFFFFF',
    fontWeight: '400',
  },
  list: {
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
  },
}));
