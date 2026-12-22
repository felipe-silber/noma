import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { layout, radius, spacing, styled, tabularNums, theme, typography } from '@/design-system';
import { AchievementCard } from '@/components/achievements/AchievementCard';
import {
  ACHIEVEMENT_GROUPS,
  TIERS,
  TIER_COLORS,
  TIER_LABEL,
  resolveAchievement,
} from '@/data/achievementTiers';
import { ChevronLeftIcon } from '@/components/icons/Icons';
import { achievements as catalog } from '@/data/achievements';
import { AchievementCategory } from '@/types';
import { achievementsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';

type Filter = 'all' | AchievementCategory;

const TABS: { id: Filter; label: string }[] = [{ id: 'all', label: 'Todas' }, ...ACHIEVEMENT_GROUPS];

export default function AchievementsScreen() {
  const [filter, setFilter] = useState<Filter>('all');

  // Sempre lista o catálogo completo: com sessão vem o progresso real; se a
  // rota autenticada falhar, cai no catálogo público (progresso zerado).
  const { data: achievements, initialLoading } = useApiData(
    () => achievementsService.me().catch(() => achievementsService.catalog()),
    catalog,
  );

  const items = useMemo(() => achievements.map(resolveAchievement), [achievements]);
  const earnedCount = items.filter((i) => i.earned).length;

  // A ordem é a do catálogo — a mesma de sempre, para cada conquista ter o seu
  // lugar fixo e dar para achar de memória.
  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.achievement.category === filter)),
    [items, filter],
  );

  const header = (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={8}
        style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.75 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <ChevronLeftIcon size={22} color={theme.text.primary} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">Conquistas</Text>
      <Text style={styles.subtitle}>
        <Text style={styles.subtitleStrong}>{earnedCount}</Text> de {items.length} conquistadas.
        Quase todas sobem de nível conforme você usa o noma.
      </Text>
      <View style={styles.legend}>
        {TIERS.map((t) => (
          <View key={t} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: TIER_COLORS[t].dot }]} />
            <Text style={styles.legendLabel}>{TIER_LABEL[t]}</Text>
          </View>
        ))}
      </View>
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

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {TABS.map((t) => {
            const active = filter === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setFilter(t.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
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

        <View style={styles.list}>
          {visible.map((item) => (
            <AchievementCard key={item.achievement.id} item={item} />
          ))}
        </View>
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
    paddingBottom: spacing['4xl'],
  },
  header: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    marginLeft: -spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    color: t.text.primary,
    marginTop: spacing.md,
  },
  subtitle: {
    ...typography.body,
    color: t.text.secondary,
    marginTop: spacing.xs,
  },
  subtitleStrong: {
    ...tabularNums,
    fontFamily: typography.bodyMedium.fontFamily,
    fontWeight: '600',
    color: t.text.primary,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  legendLabel: {
    ...typography.caption,
    color: t.text.secondary,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  chip: {
    height: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.surfaceAlt,
  },
  chipActive: {
    backgroundColor: t.accent.ink,
  },
  chipLabel: {
    ...typography.body,
    color: t.text.secondary,
  },
  chipLabelActive: {
    color: t.text.onAccent,
  },
  list: {
    gap: spacing.lg,
    paddingHorizontal: layout.screenPaddingH,
  },
}));
