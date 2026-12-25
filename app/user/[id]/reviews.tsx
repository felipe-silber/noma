/**
 * Minhas avaliações (canvas: Minhas-Avaliacoes), o "Ver tudo" de "Últimas
 * avaliações" no perfil. Serve também para o perfil de outra pessoa, só com o
 * título trocado para "Avaliações".
 *
 * Topo: rótulo "Perfil" + título; cartão de vidro com nº de avaliações, nota
 * média e nº de lugares distintos; chips de ordem (Mais recentes · Maiores
 * notas · Menores notas — empate: a mais recente primeiro); linhas com foto
 * 72, nome + nota, estrelas + data e o trecho em até duas linhas.
 */
import React, { useMemo, useState } from 'react';
import { Image as RNImage, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { reviewsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import type { Review } from '@/types';
import { Chip, EmptyState, Glass, Label, Stars, TopBar, formatCount, formatDate, formatScore, ScoreStar } from '@/ui';
import { styled } from '@/design-system';

const SORTS = ['Mais recentes', 'Maiores notas', 'Menores notas'] as const;

export default function UserReviewsScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reviews, user } = useApp();
  const isMe = id === user.id;
  const title = isMe ? 'Minhas avaliações' : 'Avaliações';
  const [sort, setSort] = useState(0);

  // O estado local só tem o que foi publicado nesta sessão: a lista completa
  // vem do backend.
  const localReviews = useMemo(
    () => reviews.filter((r) => r.userId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, id],
  );
  const list = useApiData<Review[]>(
    () => reviewsService.byUser(id ?? '', 1, 100).then((r) => r.data),
    localReviews,
    [id],
  );
  const refresh = useRefresh([list]);

  const recent = useMemo(() => [...list.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [list.data]);
  const shown = useMemo(() => {
    if (sort === 0) return recent;
    // `recent` já está do mais novo ao mais antigo; o sort é estável, então o
    // empate de nota mantém a mais recente primeiro.
    const dir = sort === 1 ? -1 : 1;
    return [...recent].sort((a, b) => dir * (a.overallRating - b.overallRating));
  }, [recent, sort]);

  const stats = useMemo(() => {
    const n = recent.length;
    const avg = n ? recent.reduce((s, r) => s + r.overallRating, 0) / n : null;
    const places = new Set(recent.map((r) => r.placeId ?? r.place?.id).filter(Boolean)).size;
    return { n, avg, places };
  }, [recent]);

  if (list.initialLoading) {
    return (
      <View style={styles.screen}>
        <TopBar title={title} />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar overlay title={title} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refresh.control}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }]}
      >
        <View style={styles.head}>
          <Label>Perfil</Label>
          <Text style={styles.h1} accessibilityRole="header">
            {title}
          </Text>
        </View>

        {recent.length === 0 ? (
          <EmptyState
            compact
            icon="star"
            title={isMe ? 'Sua primeira mordida' : 'Nenhuma avaliação ainda'}
            text={isMe ? 'Avalie um lugar e ele aparece aqui.' : 'As avaliações publicadas aparecem aqui.'}
            action={isMe ? { label: 'Avaliar um lugar', onPress: () => router.push('/review/search') } : undefined}
          />
        ) : (
          <>
            <View style={styles.pad}>
              <Glass radius={24} style={styles.stats}>
                <Stat value={formatCount(stats.n)} label={stats.n === 1 ? 'avaliação' : 'avaliações'} />
                <View style={styles.statLine} />
                <Stat value={formatScore(stats.avg)} label="nota média" />
                <View style={styles.statLine} />
                <Stat value={formatCount(stats.places)} label={stats.places === 1 ? 'lugar' : 'lugares'} />
              </Glass>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {SORTS.map((label, i) => (
                <Chip key={label} label={label} height={38} selected={i === sort} onPress={() => setSort(i)} />
              ))}
            </ScrollView>

            <View style={styles.pad}>
              {shown.map((r, i) => (
                <ReviewRow key={r.id} review={r} last={i === shown.length - 1} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ReviewRow({ review: r, last }: { review: Review; last: boolean }) {
  const photo = r.photos?.[0]?.uri;
  const text = r.reviewText?.trim();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.thumb}>
        {photo ? (
          <RNImage source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : r.place ? (
          <PlaceImage place={r.place} borderRadius={18} style={StyleSheet.absoluteFill} />
        ) : null}
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={1}>
            {r.place?.name ?? 'Lugar'}
          </Text>
          <ScoreStar value={r.overallRating} style={styles.score} />
        </View>
        <View style={styles.meta}>
          <Stars value={r.overallRating} size={13} />
          <Text style={styles.date}>{formatDate(r.visitDate || r.createdAt)}</Text>
        </View>
        {text ? (
          <Text style={styles.excerpt} numberOfLines={2}>
            {text}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingTop: 8, gap: 18 },
  head: { paddingHorizontal: 20, gap: 6 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  pad: { paddingHorizontal: 20 },
  stats: { flexDirection: 'row', paddingVertical: 18, paddingHorizontal: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 32, color: colors.brand },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  statLine: { width: 1, backgroundColor: colors.lineSoft, marginVertical: 4 },
  chips: { paddingHorizontal: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  thumb: { width: 72, height: 72, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.photo },
  body: { flex: 1, minWidth: 0, gap: 5 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  name: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  score: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  excerpt: { fontFamily: fonts.headingMedium, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
}));
