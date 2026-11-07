import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { SavedRow } from '@/components/SavedRow';
import { BookmarkIcon, ListIcon, TrashIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { getPlaceById } from '@/data/places';
import { savedService } from '@/api';
import { useApiData } from '@/api/useApiData';

type Tab = 'places' | 'lists';

export default function SavedScreen() {
  const { saved, savedLists, removeSaved, removeSavedList, refreshProfile } = useApp();
  const [tab, setTab] = useState<Tab>('places');
  const [refreshing, setRefreshing] = useState(false);

  // Salvos e listas salvas vêm do backend junto com o perfil.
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Salvos</Text>
        <Text style={styles.count}>
          {tab === 'places'
            ? `${count} ${count === 1 ? 'local' : 'locais'}`
            : `${count} ${count === 1 ? 'lista' : 'listas'}`}
        </Text>
      </View>

      <View style={styles.tabs}>
        {([
          { id: 'places' as Tab, label: 'Lugares' },
          { id: 'lists' as Tab, label: 'Listas' },
        ]).map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tab, tab === t.id && styles.tabActive]}
          >
            <Text style={[styles.tabLabel, tab === t.id && styles.tabLabelActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.bordeaux ?? colors.accent}
            colors={[colors.bordeaux ?? colors.accent]}
          />
        }
      >
        {tab === 'places' ? (
          items.length === 0 ? (
            <EmptyState
              icon={<BookmarkIcon size={26} color={colors.textTertiary} />}
              title="Nada salvo ainda"
              text="Toque no marcador de qualquer lugar para salvá-lo aqui."
              actionLabel="Explorar lugares"
              onActionPress={() => router.push('/explore')}
            />
          ) : (
            <View style={{ gap: spacing.md }}>
              {items.map(({ place }) => (
                <SavedRow
                  key={place.id}
                  place={place}
                  onRemove={() => removeSaved(place.id)}
                />
              ))}
            </View>
          )
        ) : savedLists.length === 0 ? (
          <EmptyState
            icon={<ListIcon size={26} color={colors.textTertiary} />}
            title="Nenhuma lista salva"
            text="Abra uma lista e toque em “Salvar lista” para guardá-la aqui."
            actionLabel="Ver listas recomendadas"
            onActionPress={() => router.push('/')}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {savedLists.map((l) => (
              <Pressable
                key={l.id}
                onPress={() => router.push(`/collection/${l.id}`)}
                style={({ pressed }) => [styles.listRow, { opacity: pressed ? 0.85 : 1 }]}
              >
                {l.coverImage ? (
                  <Image source={{ uri: l.coverImage }} style={styles.listImg} />
                ) : (
                  <View style={[styles.listImg, styles.listImgEmpty]}>
                    <ListIcon size={18} color={colors.textTertiary} />
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.listTitle} numberOfLines={1}>{l.title}</Text>
                  <Text style={styles.listMeta} numberOfLines={1}>
                    {l.authorName ? `por ${l.authorName} · ` : ''}
                    {l.placeCount} {l.placeCount === 1 ? 'lugar' : 'lugares'}
                  </Text>
                </View>
                <Pressable onPress={() => removeSavedList(l.id)} hitSlop={8} style={styles.removeBtn}>
                  <TrashIcon size={16} color={colors.textTertiary} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography['body-lg'],
    fontSize: 15,
    lineHeight: 20,
    color: colors.primary ?? colors.bordeaux,
  },
  count: {
    ...typography['body-lg'],
    fontSize: 16,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
    alignSelf: 'flex-start',
    marginHorizontal: layout.screenPaddingH,
    marginBottom: spacing.md,
    padding: 3,
    borderRadius: radius.pill,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  tabActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  tabLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing['4xl'],
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 16,
    padding: spacing.md,
  },
  listImg: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  listImgEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitle: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  listMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  removeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
