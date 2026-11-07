import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { themed, colors, layout, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { RangeSlider, priceSliderBounds } from '@/components/RangeSlider';
import { ArrowLeftIcon, FilterIcon, StarIcon } from '@/components/icons/Icons';
import { amenities as amenityCatalog, placeAmenities } from '@/data/amenities';
import { useSelection } from '@/store/filterSelection';
import { AmenityId, Place } from '@/types';
import { getExploreCategory, placesInCategory } from '@/data/categories';
import { formatCurrency } from '@/utils/format';
import { useUserLocation } from '@/store/location';
import { haversineKm } from '@/utils/geo';
import { categoriesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { PlaceRow } from '@/components/PlaceRow';

type CatData = { category?: { emoji?: string; label?: string; image?: string }; list: Place[] };

/** Chave da seleção compartilhada com `app/filter-options.tsx`. */
const AMENITY_KEY = 'category:amenities';

const RATING_MIN = 0;
const RATING_MAX = 5;

/** As três leituras da categoria. A aba muda o recorte, não só a ordem. */
type TabId = 'recommended' | 'nearby' | 'friends';

const TABS: { id: TabId; label: string }[] = [
  { id: 'recommended', label: 'Recomendados' },
  { id: 'nearby', label: 'Perto de você' },
  { id: 'friends', label: 'Amigos' },
];

/** Critério de ordenação, escolhido dentro do modal de filtros. */
type SortId = 'rating' | 'reviews' | 'distance';

const SORTS: { id: SortId; label: string }[] = [
  { id: 'rating', label: 'Nota' },
  { id: 'reviews', label: 'Nº de avaliações' },
  { id: 'distance', label: 'Distância' },
];

/**
 * A página de uma categoria.
 *
 * Duas partes, e só duas: uma capa que diz em que categoria você entrou — a
 * foto da própria categoria sob o véu bordô da marca — e, abaixo dela, uma
 * listagem única. Não há seções competindo (destaque, ranking, "perto de
 * você"): é uma lista só, e tudo que antes era uma aba virou um filtro sobre
 * ela, porque o que muda de uma busca para outra é o recorte, não a estrutura.
 */
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [amenityFilterRaw, setAmenityFilter] = useSelection(AMENITY_KEY);
  const amenityFilter = amenityFilterRaw as AmenityId[];

  const [tab, setTab] = useState<TabId>('recommended');
  const [sort, setSort] = useState<SortId>('rating');
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [ratingRange, setRatingRange] = useState<[number, number] | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const userLocation = useUserLocation();

  const fallback = useMemo<CatData>(
    () => ({ category: getExploreCategory(id ?? ''), list: placesInCategory(id ?? '') }),
    [id],
  );
  const { data, initialLoading } = useApiData<CatData>(
    () =>
      categoriesService
        .detail(id ?? '', 1, 100)
        .then((r) => ({ category: r.category, list: r.places.data })),
    fallback,
  );
  const category = data.category;
  const list = data.list;

  const priceBounds = useMemo(
    () => priceSliderBounds(list.map((p) => p.averagePricePerPerson)),
    [list],
  );

  const results = useMemo(() => {
    const filtered = list.filter((p) => {
      // A aba "Amigos" é um recorte, não uma ordenação.
      if ((friendsOnly || tab === 'friends') && !(p.friendsVisitedIds?.length ?? 0)) return false;
      if (amenityFilter.length > 0) {
        const has = new Set(placeAmenities(p));
        if (!amenityFilter.every((a) => has.has(a))) return false;
      }
      if (
        priceRange &&
        (p.averagePricePerPerson < priceRange[0] || p.averagePricePerPerson > priceRange[1])
      )
        return false;
      if (
        ratingRange &&
        (p.averageOverallRating < ratingRange[0] || p.averageOverallRating > ratingRange[1])
      )
        return false;
      return true;
    });

    const byDistance = (a: Place, b: Place) =>
      userLocation
        ? haversineKm(userLocation, a.coordinates) - haversineKm(userLocation, b.coordinates)
        : 0;

    const sorted = [...filtered];
    // A aba manda na ordem; o critério do modal desempata dentro dela.
    if (tab === 'nearby') sorted.sort(byDistance);
    else if (tab === 'friends')
      sorted.sort(
        (a, b) =>
          (b.friendsVisitedIds?.length ?? 0) - (a.friendsVisitedIds?.length ?? 0) ||
          b.rating - a.rating,
      );
    else if (sort === 'reviews') sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    else if (sort === 'distance') sorted.sort(byDistance);
    else sorted.sort((a, b) => b.rating - a.rating);

    return sorted;
  }, [list, tab, friendsOnly, amenityFilter, priceRange, ratingRange, sort, userLocation]);

  const activeCount =
    (priceRange ? 1 : 0) + (ratingRange ? 1 : 0) + (friendsOnly ? 1 : 0) + amenityFilter.length;

  const clearFilters = () => {
    setPriceRange(null);
    setRatingRange(null);
    setFriendsOnly(false);
    setAmenityFilter([]);
  };

  // O seletor de informações é uma tela empilhada; ao voltar, reabre o painel.
  const reopen = useRef(false);
  const openAmenityPicker = useCallback(() => {
    reopen.current = true;
    setFilterOpen(false);
    router.push(
      `/filter-options?key=${AMENITY_KEY}&type=amenities&title=${encodeURIComponent('Informações')}`,
    );
  }, []);
  // O seletor cobre esta tela, então o modal fecha na ida e volta sozinho.
  useFocusEffect(
    useCallback(() => {
      if (!reopen.current) return;
      reopen.current = false;
      setFilterOpen(true);
    }, []),
  );

  const amenityLabel =
    amenityFilter.length === 0
      ? 'Informações'
      : amenityCatalog
          .filter((a) => amenityFilter.includes(a.id))
          .map((a) => a.short)
          .join(', ');

  const hero = (
    <View style={styles.hero}>
      {!!category?.image && (
        <Image source={{ uri: category.image }} style={styles.heroImg} />
      )}
      <View style={styles.heroTint} pointerEvents="none" />
      <LinearGradient
        colors={['rgba(40,12,22,0.25)', 'rgba(61,10,24,0.92)']}
        locations={[0.25, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <SafeAreaView edges={['top']} style={styles.heroBar} pointerEvents="box-none">
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [styles.heroBtn, { opacity: pressed ? 0.75 : 1 }]}
          accessibilityLabel="Voltar"
        >
          <ArrowLeftIcon size={20} color="#FFFFFF" />
        </Pressable>
      </SafeAreaView>

      <View style={styles.heroText}>
        {!!category?.emoji && <Text style={styles.heroEmoji}>{category.emoji}</Text>}
        <Text style={styles.heroTitle} numberOfLines={2}>
          {category?.label ?? 'Categoria'}
        </Text>
        <Text style={styles.heroCount}>
          {list.length} {list.length === 1 ? 'lugar' : 'lugares'} em São Paulo
        </Text>
      </View>
    </View>
  );

  if (initialLoading) {
    return (
      <View style={styles.container}>
        {hero}
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
      >
        {hero}

        {/* Abas à esquerda, filtro à direita — só o ícone. */}
        <View style={styles.filterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabRow}
          >
            {TABS.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[styles.tab, tab === t.id && styles.tabOn]}
              >
                <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>{t.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable
            onPress={() => setFilterOpen(true)}
            style={({ pressed }) => [
              styles.filterBtn,
              activeCount > 0 && styles.filterBtnOn,
              { opacity: pressed ? 0.85 : 1 },
            ]}
            accessibilityLabel={`Filtros${activeCount > 0 ? `, ${activeCount} ativo(s)` : ''}`}
          >
            <FilterIcon
              size={17}
              color={activeCount > 0 ? '#FFFFFF' : colors['charcoal-ink'] ?? colors.textPrimary}
            />
            {activeCount > 0 && <View style={styles.filterDot} />}
          </Pressable>
        </View>

        {/* A listagem única. */}
        <View style={styles.list}>
          <Text style={styles.resultCount}>
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </Text>

          {results.length === 0 ? (
            <EmptyState
              icon={<StarIcon size={26} color={colors.textTertiary} />}
              title="Nada com esses filtros"
              text="Afrouxe o preço ou a nota mínima para ver mais lugares."
              actionLabel={activeCount > 0 ? 'Limpar filtros' : undefined}
              onActionPress={activeCount > 0 ? clearFilters : undefined}
            />
          ) : (
            results.map((p) => <PlaceRow key={p.id} place={p} showFriends />)
          )}
        </View>
      </ScrollView>

      <Modal
        visible={filterOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          {/* Camada de fechar atrás da folha: como Pressable, a folha roubaria
              o gesto dos sliders de preço e nota. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFilterOpen(false)}
            accessibilityLabel="Fechar filtros"
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Filtros</Text>

            <Text style={styles.modalLabel}>Ordenar por</Text>
            <View style={styles.modalChips}>
              {SORTS.map((srt) => (
                <Pressable
                  key={srt.id}
                  onPress={() => setSort(srt.id)}
                  style={[styles.chip, sort === srt.id && styles.chipOn]}
                >
                  <Text style={[styles.chipText, sort === srt.id && styles.chipTextOn]}>
                    {srt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setFriendsOnly((v) => !v)}
              style={[styles.toggleRow, friendsOnly && styles.toggleRowOn]}
            >
              <Text style={[styles.toggleText, friendsOnly && styles.toggleTextOn]}>
                Só lugares onde amigos foram
              </Text>
              <View style={[styles.toggleDot, friendsOnly && styles.toggleDotOn]} />
            </Pressable>

            <Text style={styles.modalLabel}>Preço médio por pessoa</Text>
            <RangeSlider
              min={priceBounds.min}
              max={priceBounds.max}
              step={5}
              low={priceRange ? priceRange[0] : priceBounds.min}
              high={priceRange ? priceRange[1] : priceBounds.max}
              onChange={(lo, hi) => setPriceRange([lo, hi])}
              formatLabel={formatCurrency}
            />

            <Text style={styles.modalLabel}>Nota</Text>
            <RangeSlider
              min={RATING_MIN}
              max={RATING_MAX}
              step={0.1}
              low={ratingRange ? ratingRange[0] : RATING_MIN}
              high={ratingRange ? ratingRange[1] : RATING_MAX}
              onChange={(lo, hi) => setRatingRange([lo, hi])}
              labelIcon={<StarIcon size={11} color={colors.star} />}
              formatLabel={(v) => v.toFixed(1)}
            />

            <Pressable onPress={openAmenityPicker} style={styles.amenityRow}>
              <Text style={styles.toggleText}>Informações</Text>
              <Text style={styles.amenityValue} numberOfLines={1}>{amenityLabel}</Text>
            </Pressable>

            <View style={styles.modalActions}>
              <Pressable onPress={clearFilters} style={[styles.modalBtn, styles.modalBtnGhost]}>
                <Text style={styles.modalBtnGhostText}>Limpar</Text>
              </Pressable>
              <Pressable onPress={() => setFilterOpen(false)} style={styles.modalBtn}>
                <Text style={styles.modalBtnText}>Ver {results.length} lugares</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: spacing['5xl'],
  },

  // ---- capa da categoria ----
  hero: {
    height: 230,
    justifyContent: 'flex-end',
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  heroImg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  heroTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(93,18,35,0.42)',
  },
  heroBar: {
    position: 'absolute',
    top: 0,
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
  },
  heroBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    backgroundColor: 'rgba(40,20,26,0.5)',
  },
  heroText: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.xl,
  },
  heroEmoji: {
    fontSize: 26,
    marginBottom: 2,
  },
  heroTitle: {
    ...typography['display-hero'],
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  heroCount: {
    ...typography['body-md'],
    fontSize: 13,
    marginTop: 4,
    color: 'rgba(255,255,255,0.82)',
  },

  // ---- filtros ----
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: layout.hairline,
    borderBottomColor: colors['divider-silk'] ?? colors.divider,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  tabRow: {
    gap: spacing.sm,
    alignItems: 'center',
    paddingRight: spacing.sm,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  tabOn: {
    backgroundColor: colors.primary ?? colors.bordeaux,
    borderColor: colors.primary ?? colors.bordeaux,
  },
  tabText: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  tabTextOn: {
    color: '#FFFFFF',
  },
  // Só o ícone: o rótulo "Filtros" já é dito pelo próprio desenho.
  filterBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  filterDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  filterBtnOn: {
    backgroundColor: colors.primary ?? colors.bordeaux,
    borderColor: colors.primary ?? colors.bordeaux,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  chipOn: {
    backgroundColor: colors.primary ?? colors.bordeaux,
    borderColor: colors.primary ?? colors.bordeaux,
  },
  chipText: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  chipTextOn: {
    color: '#FFFFFF',
  },

  // ---- modal de filtros ----
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  modalSheet: {
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    paddingBottom: spacing['3xl'],
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.background,
  },
  modalHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
  },
  modalTitle: {
    ...typography['display-hero'],
    fontSize: 24,
    letterSpacing: -0.4,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  modalLabel: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1,
    marginTop: spacing.sm,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  modalChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
  },
  toggleRowOn: {
    borderColor: colors.primary ?? colors.bordeaux,
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
  },
  toggleText: {
    ...typography['body-md'],
    fontSize: 14,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  toggleTextOn: {
    color: colors.primary ?? colors.bordeaux,
  },
  toggleDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors['outline-variant'] ?? colors.border,
  },
  toggleDotOn: {
    borderColor: colors.primary ?? colors.bordeaux,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  amenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
  },
  amenityValue: {
    ...typography['body-md'],
    fontSize: 13,
    flexShrink: 1,
    textAlign: 'right',
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  modalBtnText: {
    ...typography['body-md'],
    fontSize: 14,
    color: '#FFFFFF',
  },
  modalBtnGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
  },
  modalBtnGhostText: {
    ...typography['body-md'],
    fontSize: 14,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },

  // ---- listagem ----
  list: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },
  resultCount: {
    ...typography['meta-data'],
    fontSize: 12,
    marginBottom: 2,
    color: colors.textTertiary,
  },
}));
