import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeftIcon,
  FilterIcon,
  ListIcon,
  MapPinIcon,
  NavigationIcon,
  StarIcon,
  UsersIcon,
} from '@/components/icons/Icons';
import { RangeSlider, priceSliderBounds } from '@/components/RangeSlider';
import { ScreenLoader } from '@/components/ScreenLoader';
import {
  NomaBottomSheet,
  NomaButton,
  NomaEmptyState,
  NomaFilterChip,
  NomaIconButton,
  NomaSegmentedControl,
  NomaSelectedVenueSheet,
  NomaVenueListCard,
  PhotoScrim,
  layout,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
  type NomaBottomSheetRef,
} from '@/design-system';
import { ExploreMap, type ExploreMapHandle } from '@/features/explore/ExploreMap';
import { NEARBY_DELTA } from '@/features/explore/clustering';
import { categoriesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { amenities as amenityCatalog, placeAmenities } from '@/data/amenities';
import { getExploreCategory, placesInCategory } from '@/data/categories';
import { useApp } from '@/store/AppContext';
import { useSelection } from '@/store/filterSelection';
import { getUserLocation, requestUserLocation, useDistanceKm, useUserLocation } from '@/store/location';
import type { AmenityId, Place } from '@/types';
import { formatCurrency } from '@/utils/format';
import { haversineKm } from '@/utils/geo';

type CatData = { category?: { emoji?: string; label?: string; image?: string }; list: Place[] };

/** Chave da seleção compartilhada com `app/filter-options.tsx`. */
const AMENITY_KEY = 'category:amenities';

const RATING_MIN = 0;
const RATING_MAX = 5;

type ViewMode = 'list' | 'map';
type SortId = 'rating' | 'reviews' | 'distance';

const SORTS: { id: SortId; label: string }[] = [
  { id: 'rating', label: 'Nota' },
  { id: 'reviews', label: 'Nº de avaliações' },
  { id: 'distance', label: 'Distância' },
];

/**
 * Resultados de uma categoria.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * O TOGGLE LISTA/MAPA É O MESMO DO EXPLORAR.
 *
 * O §8 exige: "mesmo segmented control, proporção, radii e ícones em
 * Explorar e Resultados por categoria". Aqui ele não existia de forma
 * alguma — a categoria só tinha lista, e ver os japoneses no mapa obrigava
 * a voltar ao Explorar e filtrar de novo.
 *
 * O mapa é o `ExploreMap`, o mesmo componente, alimentado com os lugares
 * desta categoria. É o retorno de ter extraído aquele arquivo de 1.729
 * linhas: a peça existia pronta.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * As abas antigas (Recomendados / Perto de você / Amigos) viraram chips de
 * filtro, porque é o que elas sempre foram: recortes da mesma lista, não
 * seções diferentes.
 */
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { toggleSaved, saved } = useApp();
  const insets = useSafeAreaInsets();
  const userLocation = useUserLocation();
  const t = theme;

  const [view, setView] = useState<ViewMode>('list');
  const [selected, setSelected] = useState<Place | null>(null);
  const [sort, setSort] = useState<SortId>('rating');
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [ratingRange, setRatingRange] = useState<[number, number] | null>(null);
  const [amenityRaw, setAmenityFilter] = useSelection(AMENITY_KEY);
  const amenityFilter = amenityRaw as AmenityId[];

  const mapRef = useRef<ExploreMapHandle>(null);
  const filterRef = useRef<NomaBottomSheetRef>(null);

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

  const savedIds = useMemo(() => new Set(saved.map((s) => s.placeId)), [saved]);

  const results = useMemo(() => {
    const filtered = list.filter((p) => {
      if (friendsOnly && !(p.friendsVisitedIds?.length ?? 0)) return false;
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
    // "Perto de você" é ordenação, não recorte: esconder lugares por
    // distância sem um raio declarado seria inventar um limite.
    if (nearbyOnly || sort === 'distance') sorted.sort(byDistance);
    else if (sort === 'reviews') sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    else sorted.sort((a, b) => b.averageOverallRating - a.averageOverallRating);

    return sorted;
  }, [list, friendsOnly, nearbyOnly, amenityFilter, priceRange, ratingRange, sort, userLocation]);

  const activeCount =
    (priceRange ? 1 : 0) + (ratingRange ? 1 : 0) + amenityFilter.length + (sort !== 'rating' ? 1 : 0);

  const clearFilters = () => {
    setPriceRange(null);
    setRatingRange(null);
    setAmenityFilter([]);
    setSort('rating');
  };

  const selectPlace = (p: Place) => {
    setSelected(p);
    mapRef.current?.panTo(p.coordinates);
  };

  const centerOnUser = async () => {
    const coords = getUserLocation() ?? (await requestUserLocation());
    if (coords) mapRef.current?.focus(coords, NEARBY_DELTA);
  };

  // ── Chrome comum às duas visões ───────────────────────────────────────

  const chips = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      <NomaFilterChip
        label="Filtros"
        selected={activeCount > 0}
        count={activeCount || undefined}
        onPress={() => filterRef.current?.present()}
        icon={(c, s) => <FilterIcon size={s} color={c} />}
      />
      <NomaFilterChip
        label="Amigos foram"
        selected={friendsOnly}
        onPress={() => setFriendsOnly((v) => !v)}
        icon={(c, s) => <UsersIcon size={s} color={c} />}
      />
      <NomaFilterChip
        label="Perto de você"
        selected={nearbyOnly}
        onPress={() => setNearbyOnly((v) => !v)}
        icon={(c, s) => <NavigationIcon size={s} color={c} />}
      />
    </ScrollView>
  );

  const toggle = (
    <NomaSegmentedControl
      segments={[
        { value: 'list', label: 'Lista', icon: (c, s) => <ListIcon size={s} color={c} /> },
        { value: 'map', label: 'Mapa', icon: (c, s) => <MapPinIcon size={s} color={c} /> },
      ]}
      value={view}
      onChange={(v) => {
        setView(v);
        setSelected(null);
      }}
      fullWidth={false}
      accessibilityLabel="Alternar entre lista e mapa"
    />
  );

  const filterSheet = (
    <NomaBottomSheet
      ref={filterRef}
      title="Filtros"
      footer={
        <View style={styles.sheetFooter}>
          <NomaButton
            label="Limpar"
            variant="secondary"
            onPress={clearFilters}
            style={{ flex: 1 }}
          />
          <NomaButton
            label={`Ver ${results.length} ${results.length === 1 ? 'lugar' : 'lugares'}`}
            onPress={() => filterRef.current?.dismiss()}
            style={{ flex: 1.4 }}
          />
        </View>
      }
    >
      <View style={styles.sheetBody}>
        <Group title="Ordenar por">
          {SORTS.map((s) => (
            <NomaFilterChip
              key={s.id}
              label={s.label}
              selected={sort === s.id}
              onPress={() => setSort(s.id)}
            />
          ))}
        </Group>

        <Group title="Informações">
          {amenityCatalog.map((a) => (
            <NomaFilterChip
              key={a.id}
              label={a.short}
              selected={amenityFilter.includes(a.id)}
              onPress={() =>
                setAmenityFilter(
                  amenityFilter.includes(a.id)
                    ? amenityFilter.filter((x) => x !== a.id)
                    : [...amenityFilter, a.id],
                )
              }
            />
          ))}
        </Group>

        <Slider
          title="Preço médio por pessoa"
          onClear={priceRange ? () => setPriceRange(null) : undefined}
        >
          <RangeSlider
            min={priceBounds.min}
            max={priceBounds.max}
            step={5}
            low={priceRange ? priceRange[0] : priceBounds.min}
            high={priceRange ? priceRange[1] : priceBounds.max}
            onChange={(lo, hi) => setPriceRange([lo, hi])}
            formatLabel={formatCurrency}
          />
        </Slider>

        <Slider
          title="Nota da comunidade"
          onClear={ratingRange ? () => setRatingRange(null) : undefined}
        >
          <RangeSlider
            min={RATING_MIN}
            max={RATING_MAX}
            step={0.1}
            low={ratingRange ? ratingRange[0] : RATING_MIN}
            high={ratingRange ? ratingRange[1] : RATING_MAX}
            onChange={(lo, hi) => setRatingRange([lo, hi])}
            labelIcon={<StarIcon size={11} color={t.rating.fill} />}
            formatLabel={(v) => v.toFixed(1).replace('.', ',')}
          />
        </Slider>
      </View>
    </NomaBottomSheet>
  );

  if (initialLoading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  // ── Mapa ──────────────────────────────────────────────────────────────

  if (view === 'map') {
    return (
      <View style={styles.screen}>
        <ExploreMap
          ref={mapRef}
          places={results}
          selectedId={selected?.id ?? null}
          initialCenter={userLocation}
          showUser={userLocation !== null}
          onSelect={selectPlace}
          onPressEmpty={() => setSelected(null)}
        />

        <View style={[styles.mapTop, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
          <View style={styles.mapTopRow}>
            <NomaIconButton
              variant="glass"
              icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
              onPress={() => router.back()}
              accessibilityLabel="Voltar"
            />
            {toggle}
          </View>
          {chips}
        </View>

        <View
          style={[styles.mapControls, { bottom: insets.bottom + spacing['5xl'] }]}
          pointerEvents="box-none"
        >
          <NomaIconButton
            variant="glass"
            size="lg"
            icon={(c, s) => <NavigationIcon size={s} color={c} />}
            onPress={centerOnUser}
            accessibilityLabel="Centralizar na minha localização"
          />
        </View>

        {selected && (
          <View style={[styles.selectedWrap, { paddingBottom: insets.bottom + spacing.lg }]}>
            <NomaSelectedVenueSheet
              place={selected}
              distanceKm={null}
              onPressDetails={() => router.push(`/place/${selected.id}`)}
            />
          </View>
        )}

        {filterSheet}
      </View>
    );
  }

  // ── Lista ─────────────────────────────────────────────────────────────

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['5xl'] }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          {!!category?.image && (
            <Image
              source={{ uri: category.image }}
              style={styles.heroImg}
              contentFit="cover"
              accessibilityIgnoresInvertColors
            />
          )}
          <PhotoScrim height={0.8} dim={0.25} />

          <View style={styles.heroText}>
            <Text style={styles.heroTitle} numberOfLines={2}>
              {category?.label ?? 'Categoria'}
            </Text>
            <Text style={[styles.heroCount, tabularNums]}>
              {list.length} {list.length === 1 ? 'lugar' : 'lugares'} em São Paulo
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          {toggle}
          {chips}
        </View>

        <View style={styles.list}>
          <Text style={[styles.count, tabularNums]}>
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
          </Text>

          {results.length === 0 ? (
            <NomaEmptyState
              icon={(c, s) => <StarIcon size={s} color={c} />}
              title="Nada com esses filtros"
              text="Afrouxe o preço ou a nota mínima para ver mais lugares."
              actionLabel={activeCount > 0 ? 'Limpar filtros' : undefined}
              onAction={activeCount > 0 ? clearFilters : undefined}
            />
          ) : (
            <View style={styles.stack}>
              {results.map((p) => (
                <CategoryRow
                  key={p.id}
                  place={p}
                  saved={savedIds.has(p.id)}
                  onToggleSave={() => toggleSaved(p.id)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Voltar sobre a capa, em vidro — o mesmo chrome da página do lugar. */}
      <View style={[styles.listBack, { top: insets.top + spacing.sm }]} pointerEvents="box-none">
        <NomaIconButton
          variant="glass"
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
      </View>

      {filterSheet}
    </View>
  );
}

function CategoryRow({
  place,
  saved,
  onToggleSave,
}: {
  place: Place;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const distanceKm = useDistanceKm(place.coordinates);
  return (
    <NomaVenueListCard
      place={place}
      distanceKm={distanceKm}
      saved={saved}
      onPress={() => router.push(`/place/${place.id}`)}
      onToggleSave={onToggleSave}
    />
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.groupChips}>{children}</View>
    </View>
  );
}

function Slider({
  title,
  onClear,
  children,
}: {
  title: string;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.sliderHead}>
        <Text style={styles.groupTitle}>{title}</Text>
        {onClear && (
          <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button">
            <Text style={styles.clear}>Limpar</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },

  hero: {
    height: 240,
    justifyContent: 'flex-end',
    backgroundColor: t.accent.strong,
  },
  heroImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroText: {
    padding: layout.screenPaddingH,
    gap: 2,
  },
  heroTitle: {
    ...typography.h1,
    color: t.onPhoto.text,
  },
  heroCount: {
    ...typography.body,
    color: t.onPhoto.textMuted,
  },
  listBack: {
    position: 'absolute',
    left: layout.screenPaddingH,
  },

  controls: {
    paddingTop: spacing.lg,
    paddingLeft: layout.screenPaddingH,
    gap: spacing.md,
  },
  chipRow: {
    gap: spacing.sm,
    paddingRight: layout.screenPaddingH,
  },

  list: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xl,
  },
  count: {
    ...typography.caption,
    color: t.text.secondary,
    marginBottom: spacing.md,
  },
  stack: {
    gap: spacing.md,
  },

  mapTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.sm,
  },
  mapTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
  },
  mapControls: {
    position: 'absolute',
    right: layout.screenPaddingH,
  },
  selectedWrap: {
    position: 'absolute',
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    bottom: 0,
  },

  sheetBody: {
    gap: spacing.xl,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  group: {
    gap: spacing.md,
  },
  groupTitle: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
  },
  groupChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  sliderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clear: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
}));
