import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookmarkIcon, ListIcon } from '@/components/icons/Icons';
import {
  NomaEmptyState,
  NomaSegmentedControl,
  NomaTrendingListCard,
  NomaVenueListCard,
  layout,
  spacing,
  styled,
  tabularNums,
  typography,
} from '@/design-system';
import { savedService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { getPlaceById } from '@/data/places';
import { useApp } from '@/store/AppContext';
import { useDistanceKm } from '@/store/location';
import type { Place } from '@/types';

type Tab = 'places' | 'lists';

/**
 * Salvos.
 *
 * As abas viraram o `NomaSegmentedControl` — a mesma peça do toggle
 * Lista/Mapa do Explorar. Antes eram dois `Pressable` com estilo próprio,
 * o terceiro desenho diferente para a mesma ideia no app.
 *
 * As linhas usam o `NomaVenueListCard`, igual ao Explorar e aos resultados
 * por categoria: um lugar salvo tem que parecer o mesmo lugar que você viu
 * no mapa.
 */
export default function SavedScreen() {
  const { saved, savedLists, removeSaved, removeSavedList, refreshProfile } = useApp();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('places');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  }, [refreshProfile]);

  /*
   * A lista vem da API, que já devolve o lugar embutido em cada item. Antes a
   * tela resolvia o lugar pelo catálogo em memória — e um lugar salvo pelo
   * mapa não estava lá, então sumia daqui sem deixar rastro. O estado local
   * continua servindo de resposta imediata ao salvar/remover.
   */
  const { data: remoteSaved } = useApiData(() => savedService.list(), [], [saved.length]);

  const items = useMemo(() => {
    const placeById = new Map(
      remoteSaved.filter((r) => r.place).map((r) => [r.placeId, r.place!]),
    );
    const seen = new Set<string>();
    return saved
      .filter((s) => {
        if (seen.has(s.placeId)) return false;
        seen.add(s.placeId);
        return true;
      })
      .map((s) => ({ saved: s, place: placeById.get(s.placeId) ?? getPlaceById(s.placeId) }))
      .filter((i): i is { saved: typeof i.saved; place: NonNullable<typeof i.place> } => !!i.place)
      .sort((a, b) => b.saved.savedAt.localeCompare(a.saved.savedAt));
  }, [saved, remoteSaved]);

  const count = tab === 'places' ? items.length : savedLists.length;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Salvos</Text>
          <Text style={[styles.count, tabularNums]}>
            {count}{' '}
            {tab === 'places'
              ? count === 1
                ? 'lugar'
                : 'lugares'
              : count === 1
                ? 'lista'
                : 'listas'}
          </Text>
        </View>

        <NomaSegmentedControl
          segments={[
            { value: 'places', label: 'Lugares' },
            { value: 'lists', label: 'Listas' },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="Alternar entre lugares e listas salvas"
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: layout.navBarHeight + insets.bottom + spacing['4xl'] },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {tab === 'places' ? (
          items.length === 0 ? (
            <NomaEmptyState
              icon={(c, s) => <BookmarkIcon size={s} color={c} />}
              title="Nada salvo ainda"
              text="Toque no marcador de qualquer lugar para guardá-lo aqui."
              actionLabel="Explorar lugares"
              onAction={() => router.push('/explore')}
            />
          ) : (
            <View style={styles.stack}>
              {items.map(({ place }) => (
                <SavedVenue key={place.id} place={place} onRemove={() => removeSaved(place.id)} />
              ))}
            </View>
          )
        ) : savedLists.length === 0 ? (
          <NomaEmptyState
            icon={(c, s) => <ListIcon size={s} color={c} />}
            title="Nenhuma lista salva"
            text="Abra uma lista e toque em “Salvar lista” para guardá-la aqui."
            actionLabel="Ver listas em alta"
            onAction={() => router.push('/')}
          />
        ) : (
          <View style={styles.stack}>
            {savedLists.map((l) => (
              <NomaTrendingListCard
                key={l.id}
                title={l.title}
                authorName={l.authorName}
                coverImage={l.coverImage}
                placeCount={l.placeCount}
                saved
                onPress={() => router.push(`/collection/${l.id}`)}
                onToggleSave={() => removeSavedList(l.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/**
 * Um lugar salvo.
 *
 * O marcador já preenchido remove dos salvos — é o mesmo gesto que salvou,
 * ao contrário da lixeira de antes, que era uma segunda forma de dizer a
 * mesma coisa e parecia mais destrutiva do que é.
 */
function SavedVenue({ place, onRemove }: { place: Place; onRemove: () => void }) {
  const distanceKm = useDistanceKm(place.coordinates);
  return (
    <NomaVenueListCard
      place={place}
      distanceKm={distanceKm}
      saved
      onPress={() => router.push(`/place/${place.id}`)}
      onToggleSave={onRemove}
    />
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  header: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    ...typography.h1,
    color: t.text.primary,
  },
  count: {
    ...typography.body,
    color: t.text.secondary,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  stack: {
    gap: spacing.md,
  },
}));
