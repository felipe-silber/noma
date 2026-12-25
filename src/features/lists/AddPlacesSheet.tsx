/**
 * Lista-Adicionar-Lugar: busca + abas (Sugestões, Avaliados por você,
 * Salvos, Favoritos) com seleção múltipla e "Adicionar N lugares".
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PlaceImage } from '@/components/RestaurantImage';
import { placesService, usePlaceSearch } from '@/api';
import { useApiData } from '@/api/useApiData';
import { getPlaceById } from '@/data/places';
import { registerPlaces } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import { useUserLocation } from '@/store/location';
import type { Place } from '@/types';
import { colors, fonts, glass, shadow } from '@/theme';
import { Chip, Glass, Icon, PrimaryButton, RoundButton, Sheet, formatScore, placeSubtitle } from '@/ui';
import { styled } from '@/design-system';

type Tab = 'suggest' | 'reviewed' | 'saved' | 'favorites';

export function AddPlacesSheet({
  visible,
  onClose,
  already,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  /** Ids que já estão na lista (aparecem marcados e não contam). */
  already: string[];
  onAdd: (places: Place[]) => void;
}) {
  const { height } = useWindowDimensions();
  const location = useUserLocation();
  const { reviews, user, saved } = useApp();
  const [tab, setTab] = useState<Tab>('suggest');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Map<string, Place>>(new Map());

  useEffect(() => {
    if (visible) {
      setPicked(new Map());
      setQ('');
    }
  }, [visible]);

  const search = usePlaceSearch(q.trim(), { latitude: location?.latitude, longitude: location?.longitude, limit: 30 });
  const { data: suggestions, initialLoading } = useApiData<Place[]>(
    () => placesService.list({ limit: 30 }).then((r) => r.data),
    [],
  );
  useEffect(() => registerPlaces(suggestions), [suggestions]);

  const myReviews = useMemo(() => reviews.filter((r) => r.userId === user.id), [reviews, user.id]);
  const ratingOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of myReviews) if (!m.has(r.placeId)) m.set(r.placeId, r.overallRating);
    return m;
  }, [myReviews]);
  const savedType = useMemo(() => new Map(saved.map((s) => [s.placeId, s.listType])), [saved]);

  const source: Place[] = useMemo(() => {
    if (q.trim().length >= 2) return search.places;
    const ids =
      tab === 'reviewed'
        ? [...ratingOf.keys()]
        : tab === 'saved'
          ? saved.map((s) => s.placeId)
          : tab === 'favorites'
            ? user.favoritePlaces
            : null;
    if (!ids) return suggestions;
    return ids.map((id) => myReviews.find((r) => r.placeId === id)?.place ?? getPlaceById(id)).filter((p): p is Place => !!p);
  }, [q, search.places, tab, ratingOf, saved, user.favoritePlaces, suggestions, myReviews]);

  const why = (p: Place) => {
    const r = ratingOf.get(p.id);
    if (r != null) return `você avaliou ${formatScore(r).replace(',0', '')}`;
    const t = savedType.get(p.id);
    if (t === 'want_to_go') return 'salvo em Quero ir';
    if (user.favoritePlaces.includes(p.id)) return 'salvo em Favoritos';
    return null;
  };

  const toggle = (p: Place) =>
    setPicked((prev) => {
      const next = new Map(prev);
      if (next.has(p.id)) next.delete(p.id);
      else next.set(p.id, p);
      return next;
    });

  const n = picked.size;

  return (
    <Sheet visible={visible} onClose={onClose} size="full" accessibilityLabel="Adicionar lugares"
      header={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Adicionar lugares
          </Text>
          <RoundButton icon="close" accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >
      <View style={styles.searchWrap}>
        <Glass variant="light" radius={26} style={styles.search}>
          <Icon name="search" size={20} color={colors.inkMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Buscar restaurante ou bar"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.brand}
            style={styles.input}
            accessibilityLabel="Buscar lugar"
          />
        </Glass>
      </View>
      {q.trim().length < 2 ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {(
              [
                ['suggest', 'Sugestões'],
                ['reviewed', 'Avaliados por você'],
                ['saved', 'Salvos'],
                ['favorites', 'Favoritos'],
              ] as const
            ).map(([k, label]) => (
              <Chip key={k} label={label} selected={tab === k} onPress={() => setTab(k)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <ScrollView style={{ maxHeight: height * 0.58 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {(initialLoading && tab === 'suggest') || search.loading ? <ActivityIndicator color={colors.brand} style={styles.spinner} /> : null}
        {source.length === 0 && !search.loading ? (
          <Text style={styles.none}>{q.trim().length >= 2 ? 'Nada encontrado.' : 'Nada por aqui ainda.'}</Text>
        ) : (
          <View style={styles.card}>
            {source.map((p, i) => {
              const inList = already.includes(p.id);
              const on = inList || picked.has(p.id);
              const reason = why(p);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => !inList && toggle(p)}
                  disabled={inList}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: inList }}
                  accessibilityLabel={p.name}
                  style={({ pressed }) => [styles.row, i > 0 && styles.divider, (pressed || inList) && styles.dim]}
                >
                  <PlaceImage place={p} borderRadius={14} style={styles.thumb} />
                  <View style={styles.flex1}>
                    <Text style={styles.name} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text style={styles.sub} numberOfLines={2}>
                      {placeSubtitle(p, inList ? 'já na lista' : reason ?? undefined)}
                    </Text>
                  </View>
                  {on ? (
                    <View style={styles.check}>
                      <LinearGradient colors={glass.tint.gradient} style={[StyleSheet.absoluteFill, styles.checkRadius]} />
                      <Icon name="check" size={16} color={colors.onFill} strokeWidth={2.6} />
                    </View>
                  ) : (
                    <View style={styles.uncheck} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={n === 0 ? 'Escolha os lugares' : `Adicionar ${n} ${n === 1 ? 'lugar' : 'lugares'}`}
          disabled={n === 0}
          onPress={() => {
            onAdd([...picked.values()]);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 },
  title: { fontFamily: fonts.heading, fontSize: 24, color: colors.ink },
  searchWrap: { paddingHorizontal: 20, paddingTop: 16 },
  search: { height: 50, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  tabs: { paddingHorizontal: 20, gap: 8, paddingTop: 16 },
  body: { padding: 20, paddingTop: 16 },
  spinner: { marginVertical: 16 },
  none: { textAlign: 'center', padding: 24, fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  card: {
    borderRadius: 22,
    backgroundColor: colors.cardGlass,
    paddingHorizontal: 14,
    ...shadow({ color: colors.ink, opacity: 0.05, radius: 12, y: 3 }, 1),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  dim: { opacity: 0.6 },
  thumb: { width: 52, height: 52 },
  name: { fontFamily: fonts.heading, fontSize: 16, color: colors.ink },
  sub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  check: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  checkRadius: { borderRadius: 14 },
  uncheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
}));
