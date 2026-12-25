/**
 * Criar-Buscar-Lugar: "Onde você foi?". Busca, atalho "Você está em …?",
 * lugares perto de você e da lista Quero ir. "Sugerir um lugar" busca fora
 * do noma para cadastrar.
 *
 * `mode=select` (vindo do "Trocar" de Criar-Avaliacao): devolve o lugar
 * escolhido para o formulário em vez de abrir um novo.
 */
import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { placesService, usePlaceSearch } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { getPlaceById } from '@/data/places';
import { registerPlace, registerPlaces } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import { useUserLocation } from '@/store/location';
import { pushPickedPlace } from '@/store/placePicker';
import type { Place } from '@/types';
import { formatDistance } from '@/utils/format';
import { haversineKm } from '@/utils/geo';
import { colors, fonts, space } from '@/theme';
import { Glass, Icon, Label, TopBar, placeSubtitle } from '@/ui';
import { styled } from '@/design-system';

/** Até onde "você está em" vale (km). */
const HERE_KM = 0.12;

export default function PickPlaceScreen() {
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const selectMode = mode === 'select';
  const location = useUserLocation();
  const { saved } = useApp();
  const [q, setQ] = useState('');
  const query = q.trim();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const search = usePlaceSearch(query, { latitude: location?.latitude, longitude: location?.longitude, limit: 30 });

  const { data: nearby, initialLoading, ready: nearbyReady } = useApiData<(Place & { distanceKm?: number })[]>(
    () =>
      location
        ? placesService.nearby(location.latitude, location.longitude, 2, { limit: 12 }).then((r) => r.data)
        : placesService.list({ limit: 12 }).then((r) => r.data),
    [],
    [location?.latitude, location?.longitude],
  );

  const near = useMemo(() => {
    registerPlaces(nearby);
    const withKm = nearby.map((p) => ({
      p,
      km: p.distanceKm ?? (location ? haversineKm(location, p.coordinates) : null),
    }));
    return withKm.sort((a, b) => (a.km ?? 99) - (b.km ?? 99));
  }, [nearby, location]);

  const here = near[0] && near[0].km != null && near[0].km <= HERE_KM ? near[0].p : null;

  const wantToGo = useMemo(
    () =>
      saved
        .filter((s) => s.listType === 'want_to_go')
        .map((s) => getPlaceById(s.placeId))
        .filter((p): p is Place => !!p)
        .slice(0, 6),
    [saved],
  );

  const choose = (p: Place) => {
    registerPlace(p);
    Keyboard.dismiss();
    if (selectMode) {
      pushPickedPlace(p.id);
      router.back();
      return;
    }
    router.replace({ pathname: '/review/new', params: { placeId: p.id } });
  };

  const row = (p: Place, sub: string, last: boolean) => (
    <Pressable
      key={p.id}
      onPress={() => choose(p)}
      accessibilityRole="button"
      accessibilityLabel={`${p.name}. ${sub}`}
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <PlaceImage place={p} borderRadius={14} style={styles.thumb} />
      <View style={styles.flex1}>
        <Text style={styles.name} numberOfLines={1}>
          {p.name}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.inkFaint} />
    </Pressable>
  );

  // Os lugares por perto (a sugestão inicial) chegam antes de a tela abrir.
  const ready = useScreenReady({ ready: nearbyReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar title={selectMode ? 'Trocar lugar' : 'Avaliar lugar'} left="close" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
      >
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Onde você foi?
          </Text>
          <Text style={styles.subtitle}>Busque pelo nome ou escolha um lugar abaixo.</Text>
        </View>

        <Glass variant="light" radius={26} style={styles.search}>
          <Icon name="search" size={20} color={colors.inkMuted} />
          <TextInput
            ref={inputRef}
            value={q}
            onChangeText={setQ}
            placeholder="Restaurante, bar ou café"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.brand}
            autoCorrect={false}
            returnKeyType="search"
            style={styles.input}
            accessibilityLabel="Buscar lugar"
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Limpar">
              <Icon name="close" size={14} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </Glass>

        {query.length >= 2 ? (
          <View style={styles.block}>
            {search.loading ? <ActivityIndicator color={colors.brand} style={styles.spinner} /> : null}
            {search.places.map((p, i) =>
              row(
                p,
                placeSubtitle(p, location ? formatDistance(haversineKm(location, p.coordinates)) : undefined),
                i === search.places.length - 1,
              ),
            )}
            {search.externalRequested ? (
              <View style={styles.external}>
                <Label>Fora do noma</Label>
                {search.externalLoading ? <ActivityIndicator color={colors.brand} style={styles.spinner} /> : null}
                {search.external.map((s, i) => (
                  <Pressable
                    key={s.externalId}
                    onPress={async () => {
                      const p = await search.selectExternal(s);
                      if (p) choose(p);
                    }}
                    style={({ pressed }) => [styles.row, i < search.external.length - 1 && styles.divider, pressed && styles.pressed]}
                  >
                    <View style={[styles.thumb, styles.pinThumb]}>
                      {search.resolvingId === s.externalId ? (
                        <ActivityIndicator color={colors.brand} />
                      ) : (
                        <Icon name="pin" size={20} color={colors.brand} />
                      )}
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.name} numberOfLines={1}>
                        {s.name}
                      </Text>
                      <Text style={styles.sub} numberOfLines={1}>
                        {s.secondaryText}
                      </Text>
                    </View>
                  </Pressable>
                ))}
                {search.external.length > 0 ? <Text style={styles.attr}>Resultados do Google</Text> : null}
              </View>
            ) : !search.loading ? (
              <Suggest onPress={search.externalAvailable ? search.requestExternal : undefined} />
            ) : null}
          </View>
        ) : (
          <>
            {here ? (
              <Pressable onPress={() => choose(here)} accessibilityRole="button">
                <Glass variant="light" radius={22} style={styles.here}>
                  <Icon name="pin" size={18} color={colors.brand} />
                  <Text style={styles.hereText} numberOfLines={1}>
                    Você está em <Text style={styles.hereName}>{here.name}</Text>?
                  </Text>
                  <Text style={styles.hereAction}>Avaliar ›</Text>
                </Glass>
              </Pressable>
            ) : null}

            <View style={styles.block}>
              <Label>Perto de você</Label>
              {initialLoading ? <ActivityIndicator color={colors.brand} style={styles.spinner} /> : null}
              {near.slice(0, 5).map(({ p, km }, i, arr) =>
                row(p, placeSubtitle(p, km != null ? formatDistance(km) : undefined), i === arr.length - 1),
              )}
            </View>

            {wantToGo.length > 0 ? (
              <View style={styles.block}>
                <Label>Da sua lista Quero ir</Label>
                {wantToGo.map((p, i) => row(p, `Salvo em Quero ir · ${p.neighborhood}`, i === wantToGo.length - 1))}
              </View>
            ) : null}

            <Suggest onPress={() => inputRef.current?.focus()} hintOnly />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Suggest({ onPress, hintOnly }: { onPress?: () => void; hintOnly?: boolean }) {
  if (!onPress) return null;
  return (
    <Text style={styles.suggest}>
      Não encontrou?{' '}
      <Text style={styles.suggestLink} onPress={onPress} accessibilityRole="link">
        {hintOnly ? 'Busque pelo nome' : 'Sugerir um lugar'}
      </Text>
    </Text>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.7 },
  scroll: { paddingHorizontal: space.screenX, gap: 20 },
  head: { gap: 6, marginTop: 12 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 15, color: colors.inkSoft },
  search: { height: 52, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.ink, paddingVertical: 0 },
  here: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  hereText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  hereName: { color: colors.brand },
  hereAction: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.brand },
  block: { gap: 4 },
  spinner: { marginVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  thumb: { width: 56, height: 56 },
  pinThumb: { borderRadius: 14, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  sub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  external: { marginTop: 16, gap: 4 },
  attr: { marginTop: 6, fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted },
  suggest: { marginTop: 8, textAlign: 'center', fontFamily: fonts.body, fontSize: 15, color: colors.inkSoft },
  suggestLink: { fontFamily: fonts.bodySemi, color: colors.brand, textDecorationLine: 'underline' },
}));
