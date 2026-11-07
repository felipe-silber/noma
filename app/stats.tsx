import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ActivityChart } from '@/components/ActivityChart';
import { CuisineBar } from '@/components/CuisineBar';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { useApp } from '@/store/AppContext';
import { Review } from '@/types';
import { userStats } from '@/data/stats';
import { formatCurrency, formatRating } from '@/utils/format';
import { statsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';

function BigStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.bigStat}>
      <Text style={styles.bigValue}>{value}</Text>
      <Text style={styles.bigLabel}>{label}</Text>
    </View>
  );
}

function NeighborhoodBars({ data }: { data: { neighborhood: string; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <View style={{ gap: spacing.sm }}>
      {data.map((item) => (
        <View key={item.neighborhood} style={styles.nbRow}>
          <Text style={styles.nbLabel} numberOfLines={1}>{item.neighborhood}</Text>
          <View style={styles.nbTrack}>
            <View style={[styles.nbFill, { width: `${(item.count / max) * 100}%` }]} />
          </View>
          <Text style={styles.nbCount}>{item.count}</Text>
        </View>
      ))}
    </View>
  );
}

function RatingDistribution({ data }: { data: { rating: number; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <View style={{ gap: spacing.sm }}>
      {data.map((item) => (
        <View key={item.rating} style={styles.distRow}>
          <Text style={styles.distLabel}>{item.rating}★</Text>
          <View style={styles.distTrack}>
            <View style={[styles.distFill, { width: `${(item.count / max) * 100}%` }]} />
          </View>
          <Text style={styles.distCount}>{item.count}</Text>
        </View>
      ))}
    </View>
  );
}

function TrendChart({ data }: { data: { month: string; average: number }[] }) {
  const min = 3.5;
  const max = 5;
  return (
    <View style={styles.trendRow}>
      {data.map((item) => {
        const pct = ((item.average - min) / (max - min)) * 100;
        return (
          <View key={item.month} style={styles.trendCol}>
            <Text style={styles.trendValue}>{item.average.toFixed(1)}</Text>
            <View style={styles.trendBarWrap}>
              <View style={[styles.trendBar, { height: `${Math.max(pct, 8)}%` }]} />
            </View>
            <Text style={styles.trendMonth}>{item.month}</Text>
          </View>
        );
      })}
    </View>
  );
}

function RankList({
  title,
  entries,
}: {
  title: string;
  entries: { place: { id: string; name: string; neighborhood: string }; rating: number }[];
}) {
  return (
    <View style={styles.rankCard}>
      <Text style={styles.rankTitle}>{title}</Text>
      {entries.map((e, idx) => (
        <Pressable
          key={`${e.place.id}-${idx}`}
          onPress={() => router.push(`/place/${e.place.id}`)}
          style={({ pressed }) => [styles.rankRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={styles.rankNum}>{idx + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rankName} numberOfLines={1}>{e.place.name}</Text>
            <Text style={styles.rankMeta}>{e.place.neighborhood}</Text>
          </View>
          <Text style={styles.rankRating}>{e.rating.toFixed(1)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

interface CompanionStat {
  key: string;
  name: string;
  outings: number;
  places: number;
  avg: number;
}

interface SocialStats {
  distinctPeople: number;
  outings: number;
  placesWithPeople: number;
  companions: CompanionStat[];
  topCompanion?: CompanionStat;
  bestRated?: CompanionStat;
  explorer?: CompanionStat;
  monthly: { month: string; count: number }[];
}

const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** Aggregates social/companionship metrics from the current user's own reviews. */
function computeSocialStats(reviews: Review[], userId: string): SocialStats {
  const mine = reviews.filter((r) => r.userId === userId);

  const agg = new Map<string, { name: string; outings: number; places: Set<string>; sum: number }>();
  const placesWithPeople = new Set<string>();
  const monthlyPeople = new Map<string, Set<string>>();
  let outings = 0;

  for (const r of mine) {
    const seen = new Set<string>();
    for (const c of r.companions) {
      const key = c.id ?? `name:${c.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = agg.get(key) ?? { name: c.name, outings: 0, places: new Set<string>(), sum: 0 };
      entry.outings += 1;
      entry.places.add(r.placeId);
      entry.sum += r.overallRating;
      agg.set(key, entry);

      const ym = r.visitDate.slice(0, 7);
      const monthSet = monthlyPeople.get(ym) ?? new Set<string>();
      monthSet.add(key);
      monthlyPeople.set(ym, monthSet);
    }
    if (seen.size > 0) {
      outings += 1;
      placesWithPeople.add(r.placeId);
    }
  }

  const companions: CompanionStat[] = Array.from(agg.entries())
    .map(([key, e]) => ({
      key,
      name: e.name,
      outings: e.outings,
      places: e.places.size,
      avg: e.sum / e.outings,
    }))
    .sort((a, b) => b.outings - a.outings || b.places - a.places);

  const bestRated = companions.length
    ? companions.reduce((best, c) => (c.avg > best.avg ? c : best))
    : undefined;
  const explorer = companions.length
    ? companions.reduce((best, c) => (c.places > best.places ? c : best))
    : undefined;

  const monthly = Array.from(monthlyPeople.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([ym, people]) => ({ month: MONTHS_PT[Number(ym.slice(5, 7)) - 1] ?? ym, count: people.size }));

  return {
    distinctPeople: companions.length,
    outings,
    placesWithPeople: placesWithPeople.size,
    companions,
    topCompanion: companions[0],
    bestRated,
    explorer,
    monthly,
  };
}

function CompanionRank({ entries }: { entries: CompanionStat[] }) {
  return (
    <View style={styles.rankCard}>
      <Text style={styles.rankTitle}>Pessoas com quem mais saí</Text>
      {entries.slice(0, 6).map((e, idx) => (
        <View key={e.key} style={styles.rankRow}>
          <Text style={styles.rankNum}>{idx + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.rankName} numberOfLines={1}>{e.name}</Text>
            <Text style={styles.rankMeta}>
              {e.outings} {e.outings === 1 ? 'saída' : 'saídas'} · {e.places}{' '}
              {e.places === 1 ? 'lugar' : 'lugares'}
            </Text>
          </View>
          <Text style={styles.rankRating}>{e.avg.toFixed(1)}</Text>
        </View>
      ))}
    </View>
  );
}

function PeopleTrend({ data }: { data: { month: string; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <View style={styles.trendRow}>
      {data.map((item, idx) => {
        const pct = (item.count / max) * 100;
        return (
          <View key={`${item.month}-${idx}`} style={styles.trendCol}>
            <Text style={styles.trendValue}>{item.count}</Text>
            <View style={styles.trendBarWrap}>
              <View style={[styles.trendBar, styles.peopleBar, { height: `${Math.max(pct, 8)}%` }]} />
            </View>
            <Text style={styles.trendMonth}>{item.month}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function StatsScreen() {
  const { user, reviews } = useApp();
  const { data: s , initialLoading: statsLoading } = useApiData(() => statsService.me(), userStats);
  const social = useMemo(() => computeSocialStats(reviews, user.id), [reviews, user.id]);

  if (statsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Estatísticas" />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Estatísticas" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text style={styles.introTitle}>Sua jornada gastronômica</Text>
          <Text style={styles.introText}>
            {s.reviewCount} reviews · {s.placesVisited} lugares visitados
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="médias" title="Suas notas" />
          <View style={styles.bigGrid}>
            <BigStat label="Geral" value={formatRating(s.averageRating)} />
            <BigStat label="Comida" value={formatRating(s.averageFood)} />
            <BigStat label="Serviço" value={formatRating(s.averageService)} />
            <BigStat label="Ambiente" value={formatRating(s.averageAtmosphere)} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="bolso" title="Hábitos" />
          <View style={styles.habitRow}>
            <View style={styles.habitCard}>
              <Text style={styles.habitValue}>{formatCurrency(s.averageSpend)}</Text>
              <Text style={styles.habitLabel}>gasto médio / pessoa</Text>
            </View>
            <View style={styles.habitCard}>
              <Text style={styles.habitValue} numberOfLines={1}>{s.topCity ?? '—'}</Text>
              <Text style={styles.habitLabel}>cidade mais visitada</Text>
            </View>
          </View>
          <View style={[styles.habitRow, { marginTop: spacing.sm }]}>
            <View style={styles.habitCard}>
              <Text style={styles.habitValue}>{s.monthlyAverage.toFixed(1)}</Text>
              <Text style={styles.habitLabel}>reviews por mês</Text>
            </View>
            <View style={styles.habitCard}>
              <Text style={styles.habitValue} numberOfLines={1}>
                {s.mostVisitedPlace?.name ?? '—'}
              </Text>
              <Text style={styles.habitLabel}>lugar mais visitado</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="atividade" title="Reviews por mês" />
          <View style={styles.chartWrap}>
            <ActivityChart data={s.monthlyActivity} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="paladar" title="Cozinhas favoritas" />
          <View style={styles.chartWrap}>
            <CuisineBar data={s.topCuisines} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="território" title="Bairros mais visitados" />
          <View style={styles.chartWrap}>
            <NeighborhoodBars data={s.topNeighborhoods} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="notas" title="Distribuição de notas" />
          <View style={styles.chartWrap}>
            <RatingDistribution data={s.ratingDistribution} />
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader overline="evolução" title="Nota média ao longo do tempo" />
          <View style={styles.chartWrap}>
            <TrendChart data={s.ratingTrend} />
          </View>
        </View>

        {s.personalRanking.length > 0 && (
          <View style={styles.section}>
            <SectionHeader overline="destaques" title="Melhores avaliados" />
            <RankList
              title="🏆 Suas maiores notas"
              entries={s.personalRanking.map((p) => ({ place: p.place, rating: p.userRating }))}
            />
          </View>
        )}

        {s.worstPlaces.length > 0 && (
          <View style={styles.section}>
            <RankList title="📉 Menores notas" entries={s.worstPlaces} />
          </View>
        )}

        <View style={styles.section}>
          <SectionHeader overline="companhia" title="Com quem você sai" />
          {social.outings === 0 ? (
            <View style={styles.chartWrap}>
              <Text style={styles.emptyText}>
                Adicione pessoas nas suas avaliações para ver com quem você mais sai.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.bigGrid}>
                <BigStat label="pessoas diferentes" value={String(social.distinctPeople)} />
                <BigStat label="lugares acompanhado" value={String(social.placesWithPeople)} />
              </View>

              <View style={[styles.habitRow, { marginTop: spacing.sm }]}>
                <View style={styles.habitCard}>
                  <Text style={styles.habitValue} numberOfLines={1}>
                    {social.topCompanion?.name ?? '—'}
                  </Text>
                  <Text style={styles.habitLabel}>companhia mais frequente</Text>
                </View>
                <View style={styles.habitCard}>
                  <Text style={styles.habitValue} numberOfLines={1}>
                    {social.explorer?.name ?? '—'}
                  </Text>
                  <Text style={styles.habitLabel}>mais lugares novos juntos</Text>
                </View>
              </View>

              <View style={[styles.habitRow, { marginTop: spacing.sm }]}>
                <View style={styles.habitCard}>
                  <Text style={styles.habitValue} numberOfLines={1}>
                    {social.bestRated?.name ?? '—'}
                  </Text>
                  <Text style={styles.habitLabel}>
                    melhor média juntos
                    {social.bestRated ? ` · ${social.bestRated.avg.toFixed(1)}★` : ''}
                  </Text>
                </View>
                <View style={styles.habitCard}>
                  <Text style={styles.habitValue}>{social.outings}</Text>
                  <Text style={styles.habitLabel}>saídas acompanhado</Text>
                </View>
              </View>

              <View style={{ height: spacing.md }} />
              <CompanionRank entries={social.companions} />

              {social.monthly.length > 1 && (
                <>
                  <View style={{ height: spacing.md }} />
                  <View style={styles.chartWrap}>
                    <Text style={styles.rankTitle}>Pessoas diferentes por mês</Text>
                    <View style={{ height: spacing.md }} />
                    <PeopleTrend data={social.monthly} />
                  </View>
                </>
              )}
            </>
          )}
        </View>

        <View style={{ height: spacing['4xl'] }} />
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
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
  },
  intro: {
    marginBottom: spacing.sm,
  },
  introTitle: {
    ...typography.h1,
    fontSize: 26,
    color: colors.textPrimary,
  },
  introText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  section: {
    marginTop: spacing['2xl'],
  },
  bigGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  bigStat: {
    width: '47.8%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'flex-start',
  },
  bigValue: {
    ...typography.display,
    fontSize: 34,
    color: colors.textPrimary,
  },
  bigLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  habitRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  habitCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 2,
  },
  habitValue: {
    ...typography.h2,
    fontSize: 19,
    color: colors.textPrimary,
  },
  habitLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chartWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  rankCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rankTitle: {
    ...typography.h3,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 6,
  },
  rankNum: {
    ...typography.h3,
    color: colors.textTertiary,
    width: 18,
    fontSize: 13,
  },
  rankName: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  rankMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rankRating: {
    ...typography.h3,
    color: colors.star,
    fontSize: 14,
  },
  nbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  nbLabel: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    width: 110,
  },
  nbTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  nbFill: {
    height: '100%',
    backgroundColor: colors.olive,
    borderRadius: radius.pill,
  },
  nbCount: {
    ...typography.caption,
    color: colors.textSecondary,
    width: 24,
    textAlign: 'right',
    fontWeight: '400',
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  distLabel: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    width: 32,
    fontWeight: '400',
  },
  distTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    backgroundColor: colors.star,
    borderRadius: radius.pill,
  },
  distCount: {
    ...typography.caption,
    color: colors.textSecondary,
    width: 24,
    textAlign: 'right',
    fontWeight: '400',
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    height: 150,
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
  },
  trendValue: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '400',
    marginBottom: 4,
  },
  trendBarWrap: {
    width: '100%',
    height: 100,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  trendBar: {
    width: '55%',
    backgroundColor: colors.accent,
    borderTopLeftRadius: radius.sm,
    borderTopRightRadius: radius.sm,
  },
  peopleBar: {
    backgroundColor: colors.olive,
  },
  emptyText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  trendMonth: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 6,
  },
}));
