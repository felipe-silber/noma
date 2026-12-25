/**
 * Destaques da semana (canvas: Destaques-Semana), o "Ver tudo" da Home.
 * Todos os destaques de `GET /places/highlights`; chips filtram pelo selo.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { placesService, type PlaceHighlight } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { registerPlaces } from '@/data/runtime';
import { colors, fonts } from '@/theme';
import { Chip, EmptyState, HighlightCard, Label, TopBar } from '@/ui';
import { styled } from '@/design-system';

const FILTERS: { label: string; badge: PlaceHighlight['badge'] | null }[] = [
  { label: 'Todos', badge: null },
  { label: 'Mais avaliados', badge: 'top_week' },
  { label: 'Novidades', badge: 'new' },
  { label: 'Em alta', badge: 'trending' },
];

export default function HighlightsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState(0);
  const highlights = useApiData<PlaceHighlight[]>(() => placesService.highlights(), []);
  const refresh = useRefresh([highlights]);
  const ready = useScreenReady(highlights);

  useEffect(() => registerPlaces(highlights.data.map((h) => h.place)), [highlights.data]);

  const wanted = FILTERS[filter].badge;
  const shown = useMemo(() => highlights.data.filter((h) => !wanted || h.badge === wanted), [highlights.data, wanted]);

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Destaques" />
      {!ready ? (
        <ScreenLoader />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refresh.control}
          contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40, gap: 16 }}
        >
          <View style={styles.head}>
            <Label>Início</Label>
            <Text style={styles.h1} accessibilityRole="header">
              Destaques da semana
            </Text>
            <Text style={styles.sub}>Os lugares que mais chamaram atenção nos últimos 7 dias.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {FILTERS.map((f, i) => (
              <Chip key={f.label} label={f.label} height={38} selected={i === filter} onPress={() => setFilter(i)} />
            ))}
          </ScrollView>
          {shown.length === 0 ? (
            <EmptyState compact icon="compass" title="Sem destaques por enquanto" text="Volte em breve: eles mudam toda semana." />
          ) : (
            <View style={styles.list}>
              {shown.map((h) => (
                <HighlightCard
                  key={h.place.id}
                  place={h.place}
                  badge={h.badgeLabel}
                  width={width - 40}
                  height={260}
                  onPress={() => router.push({ pathname: '/place/[id]', params: { id: h.place.id } })}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  head: { paddingHorizontal: 20, gap: 6 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  chips: { paddingHorizontal: 20, gap: 12 },
  list: { paddingHorizontal: 20, gap: 20 },
}));
