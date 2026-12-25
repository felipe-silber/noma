/**
 * Conquistas (`docs/06-conquistas.md`): cartas colecionáveis (estilo D) com
 * ilustração sobre a cor própria, nível e barra até a próxima meta. Tocar
 * abre o detalhe (estilo E). Bloqueada = ilustração atrás de um véu.
 *
 * `userId` mostra as conquistas de outra pessoa; `focus` abre uma direto.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import { AchievementArt } from '@/components/achievements/AchievementArt';
import { achievementsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { achievements as catalog } from '@/data/achievements';
import {
  ACHIEVEMENT_GROUPS,
  GROUP_LABEL,
  TIERS,
  TIER_LABEL,
  resolveAchievement,
  type AchievementProgress,
} from '@/data/achievementTiers';
import type { AchievementCategory } from '@/types';
import { colors, fonts, shadow, tiers as tierColors } from '@/theme';
import { Chip, RoundButton, Sheet, TopBar, formatDate } from '@/ui';
import { styled } from '@/design-system';

type Filter = 'all' | AchievementCategory;

export default function AchievementsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { userId, focus } = useLocalSearchParams<{ userId?: string; focus?: string }>();
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(focus ?? null);

  const { data, initialLoading, refetch, loading: fetching } = useApiData(
    () =>
      userId
        ? achievementsService.byUser(userId)
        : achievementsService.me().catch(() => achievementsService.catalog()),
    catalog,
    [userId],
  );
  const refresh = useRefresh([{ refetch, loading: fetching }]);

  const items = useMemo(() => data.map(resolveAchievement), [data]);
  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.achievement.category === filter)),
    [items, filter],
  );
  const earned = items.filter((i) => i.earned).length;
  const selected = items.find((i) => i.achievement.id === open) ?? null;
  const card = Math.floor((width - 40 - 12) / 2);

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Conquistas" subtitle={`${earned} de ${items.length} conquistadas`} />
      {initialLoading ? (
        <ScreenLoader />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={refresh.control}
        >
          <View style={styles.legend}>
            {TIERS.map((t) => (
              <View key={t} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: tierColors[t] }]} />
                <Text style={styles.legendText}>{TIER_LABEL[t]}</Text>
              </View>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip label="Todas" selected={filter === 'all'} onPress={() => setFilter('all')} />
            {ACHIEVEMENT_GROUPS.map((g) => (
              <Chip key={g.id} label={g.label} selected={filter === g.id} onPress={() => setFilter(g.id)} />
            ))}
          </ScrollView>
          <View style={styles.grid}>
            {visible.map((item) => (
              <AchievementTileCard key={item.achievement.id} item={item} width={card} onPress={() => setOpen(item.achievement.id)} />
            ))}
          </View>
        </ScrollView>
      )}
      <Sheet visible={!!selected} onClose={() => setOpen(null)} accessibilityLabel={selected?.achievement.title}>
        {selected ? <AchievementDetail item={selected} onClose={() => setOpen(null)} /> : null}
      </Sheet>
    </View>
  );
}

function ringColor(item: AchievementProgress) {
  return item.tier ? tierColors[item.tier] : item.earned ? colors.gold : colors.line;
}

function progressLine(item: AchievementProgress) {
  if (item.single) return item.earned ? 'Conquista única' : 'Ainda não conquistada';
  if (item.nextTarget === null) return `${item.current} — nível máximo`;
  return `${item.current} de ${item.nextTarget}`;
}

/** Carta do estilo D: arte em cima, título, progresso e barra. */
function AchievementTileCard({ item, width, onPress }: { item: AchievementProgress; width: number; onPress: () => void }) {
  const ring = ringColor(item);
  const label = item.tier ? TIER_LABEL[item.tier] : item.single && item.earned ? 'Conquistada' : null;
  const pct = item.nextTarget ? Math.min(1, item.current / item.nextTarget) : item.earned ? 1 : 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.achievement.title}. ${label ?? 'Bloqueada'}. ${progressLine(item)}`}
      style={({ pressed }) => [styles.card, { width, borderColor: ring }, pressed && styles.pressed]}
    >
      <View style={styles.art}>
        <AchievementArt id={item.achievement.id} variant="square" />
        {!item.earned ? <View style={styles.veil} /> : null}
        {label ? (
          <View style={[styles.badge, { backgroundColor: ring }]}>
            <Text style={styles.badgeText}>{label.toUpperCase()}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.achievement.title}
        </Text>
        <Text style={styles.cardSub} numberOfLines={1}>
          {progressLine(item)}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: item.earned ? ring : colors.inkFaint }]} />
        </View>
      </View>
    </Pressable>
  );
}

/** Detalhe (estilo E). */
function AchievementDetail({ item, onClose }: { item: AchievementProgress; onClose: () => void }) {
  const ring = ringColor(item);
  const nextTier = item.single ? null : TIERS[item.tierIndex + 1];
  const pct = item.nextTarget ? Math.min(1, item.current / item.nextTarget) : 1;
  return (
    <View style={styles.detail}>
      <View style={styles.detailHead}>
        <Text style={styles.detailTitle} accessibilityRole="header">
          {item.achievement.title}
        </Text>
        <RoundButton icon="close" size={40} accessibilityLabel="Fechar" onPress={onClose} />
      </View>
      <View style={[styles.detailCard, { borderColor: ring }]}>
        <View style={styles.detailArt}>
          <AchievementArt id={item.achievement.id} variant="wide" style={styles.wideArt} />
          {!item.earned ? <View style={styles.veil} /> : null}
          {item.tier || item.earned ? (
            <View style={[styles.badge, { backgroundColor: ring }]}>
              <Text style={styles.badgeText}>{(item.tier ? TIER_LABEL[item.tier] : 'Conquistada').toUpperCase()}</Text>
            </View>
          ) : null}
          {item.achievement.unlockedAt ? (
            <Text style={styles.unlocked}>Conquistada em {formatDate(item.achievement.unlockedAt)}</Text>
          ) : null}
        </View>
        <View style={styles.detailBody}>
          <Text style={styles.group}>{GROUP_LABEL[item.achievement.category] ?? ''}</Text>
          <Text style={styles.desc}>{item.achievement.description}</Text>
          {!item.single ? (
            <View style={styles.next}>
              <View style={styles.nextRow}>
                <Text style={styles.nextLabel}>{nextTier ? `Rumo à ${TIER_LABEL[nextTier]}` : 'Nível máximo'}</Text>
                <Text style={styles.nextValue}>{progressLine(item)}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: ring }]} />
              </View>
              <View style={styles.levels}>
                {item.tiers.map((t, i) => (
                  <View key={t} style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: tierColors[TIERS[i]] }, i > item.tierIndex && styles.dotOff]} />
                    <Text style={styles.legendText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  pressed: { opacity: 0.85 },
  legend: { flexDirection: 'row', gap: 14, paddingHorizontal: 20, paddingTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  dotOff: { opacity: 0.35 },
  legendText: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  chips: { paddingHorizontal: 20, gap: 8, paddingVertical: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20 },
  card: {
    borderRadius: 22,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...shadow({ color: colors.ink, opacity: 0.06, radius: 14, y: 4 }, 2),
  },
  art: { height: 130, overflow: 'hidden' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.cream, opacity: 0.55 },
  badge: { position: 'absolute', left: 10, top: 10, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  badgeText: { fontFamily: fonts.bodySemi, fontSize: 10, letterSpacing: 0.8, color: colors.ink },
  cardBody: { padding: 12, gap: 4 },
  cardTitle: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  cardSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  track: { marginTop: 4, height: 5, borderRadius: 3, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  detail: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 14 },
  detailHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailTitle: { fontFamily: fonts.heading, fontSize: 26, color: colors.ink },
  detailCard: { borderRadius: 26, borderWidth: 2, overflow: 'hidden', backgroundColor: colors.surface },
  detailArt: { height: 200, overflow: 'hidden' },
  wideArt: { width: '100%', height: '100%' },
  unlocked: { position: 'absolute', right: 14, top: 14, fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onPhotoMuted },
  detailBody: { padding: 18, gap: 12 },
  group: { fontFamily: fonts.bodySemi, fontSize: 11, letterSpacing: 0.88, textTransform: 'uppercase', color: colors.inkMuted },
  desc: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  next: { gap: 6 },
  nextRow: { flexDirection: 'row', justifyContent: 'space-between' },
  nextLabel: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
  nextValue: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  levels: { flexDirection: 'row', gap: 14, marginTop: 4 },
}));
