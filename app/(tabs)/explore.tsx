import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FilterIcon,
  ListIcon,
  MapPinIcon,
  NavigationIcon,
  UsersIcon,
} from '@/components/icons/Icons';
import { ScreenLoader } from '@/components/ScreenLoader';
import { priceSliderBounds } from '@/components/RangeSlider';
import {
  categoriesService,
  listsService,
  mapService,
  profileService,
  statsService,
  type ApiCategory,
} from '@/api';
import { useApiData } from '@/api/useApiData';
import { exploreCategories } from '@/data/categories';
import { getPlaceById, places as seedPlaces } from '@/data/places';
import { userStats as seedStats } from '@/data/stats';
import { scoreLists } from '@/features/recommendations/score';
import { cuisineLabel } from '@/utils/format';
import { friends as seedFriends } from '@/data/users';
import {
  NomaCategoryCard,
  NomaEmptyState,
  NomaFilterChip,
  NomaIconButton,
  NomaPersonCard,
  NomaSearchTrigger,
  NomaSectionHeader,
  NomaSegmentedControl,
  NomaSelectedVenueSheet,
  NomaTrendingListCard,
  NomaVenueListCard,
  layout,
  radius,
  sheetDetents,
  spacing,
  styled,
  typography,
  type NomaBottomSheetRef,
} from '@/design-system';
import { ExploreFilterSheet } from '@/features/explore/ExploreFilterSheet';
import { ExploreMap, type ExploreMapHandle } from '@/features/explore/ExploreMap';
import {
  CITYWIDE_RADIUS_KM,
  type MapRegion,
  MAP_PLACE_LIMIT,
  NEARBY_DELTA,
  NEARBY_RADIUS_KM,
  regionRadiusKm,
} from '@/features/explore/clustering';
import {
  CATEGORY_KEY,
  useExploreFilters,
  useFilteredPlaces,
} from '@/features/explore/useExploreFilters';
import { useApp } from '@/store/AppContext';
import {
  getUserLocation,
  requestUserLocation,
  useDistanceKm,
  useUserLocation,
} from '@/store/location';
import type { Place } from '@/types';
import { GooglePhotoPolicy } from '@/features/googlePhotos/googlePhotos';

const seedCategories = exploreCategories as unknown as ApiCategory[];

/** Modo de visualização. Não chamar de `View`: colide com o do RN. */
type ExploreView = 'list' | 'map';

/**
 * Explorar.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * ARQUITETURA: o mapa é a tela, não um componente dentro dela.
 *
 * Tudo que não é mapa flutua por cima em vidro — busca, toggle, filtros,
 * controles — e o conteúdo mora numa folha com detents ancorada no rodapé.
 * É o modelo do Apple Maps, e é o que a regra do redesign pede: conteúdo
 * opaco, chrome de vidro.
 *
 * A tela anterior tinha 1.729 linhas com a matemática de clustering, o
 * estado dos filtros, um bottom sheet feito à mão com PanResponder e um
 * modal de filtros no mesmo arquivo. Agora:
 *
 *   features/explore/clustering.ts        a matemática, pura e testável
 *   features/explore/useExploreFilters.ts estado e aplicação dos filtros
 *   features/explore/ExploreMap.tsx       mapa, pins e enquadramento
 *   features/explore/ExploreFilterSheet   a folha de filtros do §8
 *   este arquivo                          composição e navegação
 * ──────────────────────────────────────────────────────────────────────────
 */
export default function ExploreScreen() {
  const { toggleSaved, saved, savedLists, user } = useApp();
  const insets = useSafeAreaInsets();
  const userLocation = useUserLocation();

  const [view, setView] = useState<ExploreView>('map');
  const [selected, setSelected] = useState<Place | null>(null);

  const mapRef = useRef<ExploreMapHandle>(null);
  const listSheetRef = useRef<BottomSheet>(null);
  const filterSheetRef = useRef<NomaBottomSheetRef>(null);

  // /map/places não é paginado e devolve o lugar completo: o mapa precisa de
  // todos os pins da área de uma vez, não de uma página.
  /*
   * A busca segue a área visível, não a localização da pessoa.
   *
   * Antes o mapa buscava uma vez, num raio de 8 km em volta de onde o usuário
   * estava, limitado a 500 pins ordenados por distância. Em bairro denso os
   * 500 se esgotavam a poucos quarteirões: arrastar para o lado levava a um
   * mapa vazio, e não havia nada que o trouxesse de volta.
   *
   * `region` vem represado pelo próprio mapa — o mesmo critério que decide
   * reagrupar os pins decide refazer a busca, então arrastar não vira uma
   * requisição por quadro.
   */
  const [region, setRegion] = useState<MapRegion | null>(null);

  const area = useMemo(() => {
    if (!region) {
      // Primeira carga, antes de o mapa reportar: usa a localização quando ela
      // já chegou, senão deixa o backend devolver os melhores da cidade.
      return userLocation ? { ...userLocation, radius: NEARBY_RADIUS_KM } : null;
    }
    const radius = regionRadiusKm(region);
    if (radius > CITYWIDE_RADIUS_KM) return null;
    return { latitude: region.latitude, longitude: region.longitude, radius };
  }, [region, userLocation?.latitude, userLocation?.longitude]);

  const { data: places, initialLoading: placesLoading } = useApiData(
    () => mapService.places({ limit: MAP_PLACE_LIMIT, ...(area ?? {}) }),
    seedPlaces,
    // Arredondado para a busca não se repetir por micromovimento que o
    // represamento do mapa deixou passar.
    [
      area ? Math.round(area.latitude * 1000) : null,
      area ? Math.round(area.longitude * 1000) : null,
      area ? Math.round(area.radius) : null,
    ],
  );

  const { data: categories, initialLoading: categoriesLoading } = useApiData(
    () => categoriesService.list(),
    seedCategories,
  );

  // Listas e pessoas alimentam a aba de descoberta.
  const { data: rawLists } = useApiData(
    () => listsService.recommended(1, 20).then((r) => r.data),
    [],
  );
  const { data: myStats } = useApiData(() => statsService.me(), seedStats);

  // Quem a pessoa segue — é o sinal que mais pesa na ordem das listas.
  const { data: following } = useApiData(
    () => profileService.following(user.id).then((r) => r.data),
    seedFriends,
    [user.id],
  );

  /*
   * Listas ordenadas por AUTORIA, não por gosto.
   *
   * A melhor recomendação de lista é "de alguém que você segue" — curadoria
   * vale pelo curador. O peso disso sozinho supera qualquer combinação de
   * afinidade de cozinha, por isso uma lista de quem você segue sempre
   * aparece antes de uma popular de um desconhecido.
   */
  const lists = useMemo(() => {
    const followingIds = new Set<string>(following.map((u) => u.id));
    const savedListIds = new Set<string>(savedLists.map((l) => l.id));

    const scored = scoreLists(
      rawLists.map((l) => ({
        id: l.id,
        title: l.title,
        creatorId: l.creator?.id ?? l.userId,
        creatorName: l.creator?.name,
        coverImage: l.coverImage,
        placeIds: l.placeIds,
        likes: l.likes ?? undefined,
      })),
      getPlaceById,
      { followingIds, savedListIds, viewerId: user.id, stats: myStats },
      cuisineLabel,
    );

    // Sem sinal nenhum (ninguém seguido, sem estatísticas), a pontuação não
    // separa nada — então cai na ordem que a API devolveu, que já é a
    // recomendação do backend.
    return scored.length > 0
      ? scored
      : rawLists.map((l) => ({
          item: {
            id: l.id,
            title: l.title,
            creatorName: l.creator?.name,
            coverImage: l.coverImage,
            placeIds: l.placeIds,
            likes: l.likes ?? undefined,
          },
          score: 0,
          reasons: [],
        }));
  }, [rawLists, following, savedLists, user.id, myStats]);

  /*
   * Pessoas — de quem o usuário segue, e só.
   *
   * A primeira versão desta seção mostrava `communityUsers`, que é SEED:
   * gente inventada com foto de pravatar, renderizada sem passar pelo
   * portão do `USE_MOCKS`. Era conteúdo fictício exibido como real, que é
   * exatamente o que o app evita em todo o resto.
   *
   * Não existe endpoint de sugestão de perfis. Então a seção usa o que é
   * verdadeiro e já está em mãos — quem a pessoa segue, ordenado por volume
   * de avaliações — e o título diz isso. Vira descoberta de verdade no dia
   * em que houver `/users/suggested`; aqui muda a fonte, nada mais.
   */
  const people = useMemo(
    () => [...following].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 8),
    [following],
  );

  const filters = useExploreFilters();
  const filtered = useFilteredPlaces(places, categories, filters);

  const priceBounds = useMemo(
    () => priceSliderBounds(places.map((p) => p.averagePricePerPerson)),
    [places],
  );

  /** Quantos lugares da área têm pelo menos um amigo que já foi. */
  const friendsCount = useMemo(
    () => places.filter((p) => (p.friendsVisitedIds?.length ?? 0) > 0).length,
    [places],
  );

  const savedIds = useMemo(() => new Set(saved.map((s) => s.placeId)), [saved]);

  // A navbar flutua por cima da folha, então o estado recolhido precisa
  // começar acima dela para a alça ficar alcançável.
  const collapsedHeight = COLLAPSED_PEEK + layout.navBarHeight + insets.bottom;

  // Distância até o lugar selecionado. Chamado no topo e não dentro do JSX
  // condicional, porque é hook — com `undefined` ele devolve null sozinho.
  const selectedDistanceKm = useDistanceKm(selected?.coordinates);

  // ── Câmera ────────────────────────────────────────────────────────────

  const centerOnUser = useCallback(async () => {
    const coords = getUserLocation() ?? (await requestUserLocation());
    if (coords) mapRef.current?.focus(coords, NEARBY_DELTA);
  }, []);

  /*
   * Entrar no mapa é entrar onde você está. Sem isso o mapa reabre no último
   * lugar que a pessoa arrastou. Sem permissão de localização nada acontece
   * e o mapa segue em São Paulo.
   */
  useFocusEffect(
    useCallback(() => {
      if (view !== 'map') return;
      void centerOnUser();
    }, [view, centerOnUser]),
  );

  // A posição costuma chegar depois de o mapa abrir.
  const centered = useRef(false);
  useEffect(() => {
    if (view !== 'map' || !userLocation || centered.current) return;
    centered.current = true;
    mapRef.current?.focus(userLocation, NEARBY_DELTA);
  }, [view, userLocation]);

  // ── Seleção ───────────────────────────────────────────────────────────

  const selectPlace = useCallback((place: Place) => {
    setSelected(place);
    // A folha de resultados recolhe para o card do lugar ter o rodapé só
    // para ele — os dois disputariam a mesma borda.
    listSheetRef.current?.snapToIndex(0);
    mapRef.current?.panTo(place.coordinates);
  }, []);

  const clearSelection = useCallback(() => setSelected(null), []);

  /*
   * Escolher culinária abre uma tela empilhada, e uma tela empilhada cobre
   * a folha. Então a folha fecha na ida e volta sozinha quando a tela
   * recupera o foco — sem isso, voltar da seleção deixaria o usuário no
   * mapa, sem o filtro que ele estava montando.
   */
  const reopenFilters = useRef(false);
  const openCuisinePicker = useCallback(() => {
    reopenFilters.current = true;
    filterSheetRef.current?.dismiss();
    router.push({
      pathname: '/filter-options',
      params: { key: CATEGORY_KEY, type: 'categories', title: 'Culinária' },
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!reopenFilters.current) return;
      reopenFilters.current = false;
      filterSheetRef.current?.present();
    }, []),
  );

  // ── Chrome ────────────────────────────────────────────────────────────

  const topChrome = (
    <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
      {/* Busca e toggle na mesma linha: o toggle só com ícones, que é o que
          permite os dois caberem sem espremer o campo. */}
      <View style={styles.topRow}>
        <NomaSearchTrigger
          glass={view === 'map'}
          onPress={() => router.push('/review/search')}
          label="Buscar culinária, prato ou lugar"
          style={styles.search}
        />
        <NomaSegmentedControl
          segments={[
            { value: 'list', label: 'Lista', icon: (c, s) => <ListIcon size={s} color={c} /> },
            { value: 'map', label: 'Mapa', icon: (c, s) => <MapPinIcon size={s} color={c} /> },
          ]}
          value={view}
          onChange={(v) => {
            setView(v);
            clearSelection();
          }}
          fullWidth={false}
          iconOnly
          accessibilityLabel="Alternar entre lista e mapa"
        />
      </View>

      {view === 'map' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          keyboardShouldPersistTaps="handled"
        >
          <NomaFilterChip
            label="Filtros"
            selected={filters.activeCount > 0}
            count={filters.activeCount || undefined}
            onPress={() => filterSheetRef.current?.present()}
            icon={(c, s) => <FilterIcon size={s} color={c} />}
          />
          <NomaFilterChip
            label="Amigos foram"
            count={friendsCount || undefined}
            selected={filters.friendsOnly}
            onPress={() => filters.setFriendsOnly(!filters.friendsOnly)}
            icon={(c, s) => <UsersIcon size={s} color={c} />}
          />
          <NomaFilterChip
            label="Abertos agora"
            selected={filters.openNow}
            onPress={() => filters.setOpenNow(!filters.openNow)}
          />
        </ScrollView>
      )}
    </View>
  );

  // ── Carregando ────────────────────────────────────────────────────────

  if (placesLoading || categoriesLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  // ── Lista: descoberta ────────────────────────────────────────────────

  /*
   * A aba deixou de ser só a grade de categorias.
   *
   * Categoria responde "quero japonês"; listas e pessoas respondem "não sei
   * o que quero, me mostra algo". A grade completa continua existindo em
   * /categories — aqui entra só uma prévia, porque ela é o caminho mais
   * estreito dos três.
   */
  if (view === 'list') {
    return (
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: insets.top + 84, paddingBottom: layout.navBarHeight + spacing['4xl'] },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Listas ─────────────────────────────────────────────── */}
          <View style={styles.section}>
            <NomaSectionHeader
              title="Listas para explorar"
              subtitle="Curadoria de quem usa o noma"
            />
            {lists.length === 0 ? (
              <NomaEmptyState
                compact
                icon={(c, s) => <ListIcon size={s} color={c} />}
                title="Nenhuma lista ainda"
                text="As listas publicadas pela comunidade aparecem aqui."
              />
            ) : (
              <View style={styles.stack}>
                {lists.slice(0, 5).map(({ item, reasons }) => (
                  <NomaTrendingListCard
                    key={item.id}
                    title={item.title}
                    authorName={item.creatorName}
                    coverImage={item.coverImage ?? undefined}
                    placeCount={item.placeIds.length}
                    savedCount={item.likes}
                    reason={reasons[0]?.label}
                    onPress={() => router.push(`/collection/${item.id}`)}
                  />
                ))}
              </View>
            )}
          </View>

          {/* ── Pessoas ────────────────────────────────────────────── */}
          {people.length > 0 && (
            <View style={styles.section}>
              <NomaSectionHeader
                title="Quem você segue"
                subtitle="Ordenado por quem mais avalia"
                actionLabel="Ver perfil"
                onActionPress={() => router.push('/profile')}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.peopleRow}
              >
                {people.map((u) => (
                  <NomaPersonCard
                    key={u.id}
                    user={u}
                    onPress={() => router.push(`/user/${u.id}`)}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          {/* ── Categorias (prévia) ────────────────────────────────── */}
          <View style={styles.section}>
            <NomaSectionHeader
              title="Por cozinha"
              actionLabel="Ver todas"
              onActionPress={() => router.push('/categories')}
            />
            {categories.length === 0 ? (
              <NomaEmptyState
                compact
                icon={(c, s) => <MapPinIcon size={s} color={c} />}
                title="Nenhuma categoria disponível"
                text="Volte em instantes — estamos carregando as cozinhas."
              />
            ) : (
              <View style={styles.grid}>
                {categories.slice(0, 4).map((c) => (
                  <NomaCategoryCard
                    key={c.id}
                    title={c.label}
                    image={c.image}
                    onPress={() => router.push(`/category/${c.id}`)}
                    style={styles.gridItem}
                  />
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {topChrome}
      </View>
    );
  }

  // ── Mapa ──────────────────────────────────────────────────────────────

  /*
   * Sem foto do Google em nada que apareça junto do mapa.
   *
   * O §14.2 dos Termos do Google Maps proíbe exibir conteúdo da Places API
   * ao lado de um mapa que não seja do Google, e este é o mapa da Apple. A
   * trava vale para a folha de lugares e o card do pino; os cards caem na
   * foto própria ou na marca d'água. Na aba de descoberta, que não desenha
   * mapa, as fotos aparecem normalmente.
   */
  return (
    <GooglePhotoPolicy allowed={false}>
      <View style={styles.screen}>
        <ExploreMap
          ref={mapRef}
          places={filtered}
          selectedId={selected?.id ?? null}
          initialCenter={userLocation}
          showUser={userLocation !== null}
          onSelect={selectPlace}
          onPressEmpty={clearSelection}
          onRegionSettled={setRegion}
        />

        {topChrome}

        {/* Cluster de controles à direita, no estilo Apple Maps. Fica acima da
            folha recolhida para não ser coberto por ela. */}
        <View
          style={[styles.sideControls, { bottom: collapsedHeight + spacing.lg }]}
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

        {selected ? (
          <View style={[styles.selectedWrap, { paddingBottom: insets.bottom + layout.navBarHeight }]}>
            <NomaSelectedVenueSheet
              place={selected}
              distanceKm={selectedDistanceKm}
              onPressDetails={() => router.push(`/place/${selected.id}`)}
            />
          </View>
        ) : (
          <BottomSheet
            ref={listSheetRef}
            index={0}
            snapPoints={[
              collapsedHeight,
              `${Math.round(sheetDetents.medium * 100)}%`,
              `${Math.round(sheetDetents.expanded * 100)}%`,
            ]}
            // A folha é permanente sobre o mapa: não fecha, só recolhe.
            enablePanDownToClose={false}
            /*
             * `enableDynamicSizing` vem LIGADO por padrão no gorhom v5, e
             * acrescenta um ponto de parada na altura do conteúdo. Com uma
             * lista de centenas de lugares esse ponto é a tela inteira — era
             * por isso que arrastar para cima passava dos 70% e ia até o topo,
             * ignorando os snapPoints declarados aqui.
             */
            enableDynamicSizing={false}
            handleIndicatorStyle={styles.handle}
            backgroundStyle={styles.sheetBg}
            style={styles.sheet}
          >
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>
                {filtered.length} {filtered.length === 1 ? 'lugar' : 'lugares'}
              </Text>
              {filters.activeCount > 0 && (
                <Text style={styles.sheetSub}>
                  {filters.activeCount}{' '}
                  {filters.activeCount === 1 ? 'filtro aplicado' : 'filtros aplicados'}
                </Text>
              )}
            </View>

            <BottomSheetFlatList
              data={filtered}
              keyExtractor={(p) => p.id}
              contentContainerStyle={[
                styles.sheetList,
                { paddingBottom: insets.bottom + layout.navBarHeight + spacing.xl },
              ]}
              showsVerticalScrollIndicator={false}
              initialNumToRender={8}
              windowSize={7}
              removeClippedSubviews
              ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
              ListEmptyComponent={
                <NomaEmptyState
                  compact
                  icon={(c, s) => <MapPinIcon size={s} color={c} />}
                  title="Nenhum lugar por aqui"
                  text="Ajuste os filtros ou mova o mapa para outra região."
                  actionLabel={filters.activeCount > 0 ? 'Limpar filtros' : undefined}
                  onAction={filters.activeCount > 0 ? filters.clearAll : undefined}
                />
              }
              renderItem={({ item }) => (
                <VenueRow
                  place={item}
                  saved={savedIds.has(item.id)}
                  onPress={() => selectPlace(item)}
                  onToggleSave={() => toggleSaved(item.id)}
                />
              )}
            />
          </BottomSheet>
        )}

        <ExploreFilterSheet
          ref={filterSheetRef}
          filters={filters}
          categories={categories}
          resultCount={filtered.length}
          priceBounds={priceBounds}
          onApply={() => filterSheetRef.current?.dismiss()}
          onOpenCuisines={openCuisinePicker}
        />
      </View>
    </GooglePhotoPolicy>
  );
}

/**
 * Uma linha da folha.
 *
 * Existe só para chamar `useDistanceKm`, que é um hook e portanto não pode
 * rodar dentro do `renderItem`.
 */
function VenueRow({
  place,
  saved,
  onPress,
  onToggleSave,
}: {
  place: Place;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}) {
  const distanceKm = useDistanceKm(place.coordinates);
  return (
    <NomaVenueListCard
      place={place}
      distanceKm={distanceKm}
      saved={saved}
      onPress={onPress}
      onToggleSave={onToggleSave}
    />
  );
}

/**
 * Altura da folha recolhida.
 *
 * Em pontos, não em fração da tela. O detent de 14% dava ~120pt, e a navbar
 * flutuante ocupa quase isso — a folha recolhida ficava inteira atrás dela,
 * sem alça visível para arrastar.
 *
 * Agora é a altura da navbar mais o que o cabeçalho da folha precisa: alça,
 * contagem de lugares e a primeira linha espiando, que é o que convida a
 * puxar.
 */
const COLLAPSED_PEEK = 148;

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },

  // ── Chrome superior ──────────────────────────────────────────────────
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
  },
  search: {
    flex: 1,
  },
  chipRow: {
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: spacing.xs,
  },

  sideControls: {
    position: 'absolute',
    right: layout.screenPaddingH,
    gap: spacing.sm,
  },

  // ── Folha de resultados ──────────────────────────────────────────────
  sheet: {
    ...t.elevation.floating,
  },
  sheetBg: {
    backgroundColor: t.bg.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  handle: {
    backgroundColor: t.border.strong,
    width: 36,
    height: 4,
  },
  sheetHead: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  sheetTitle: {
    ...typography.h3,
    color: t.text.primary,
  },
  sheetSub: {
    ...typography.caption,
    color: t.accent.ink,
    marginTop: 1,
  },
  sheetList: {
    paddingHorizontal: layout.screenPaddingH,
  },

  selectedWrap: {
    position: 'absolute',
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    bottom: 0,
  },

  // ── Lista de categorias ──────────────────────────────────────────────
  listContent: {
    paddingHorizontal: layout.screenPaddingH,
  },
  section: {
    marginBottom: spacing['3xl'],
  },
  stack: {
    gap: spacing.md,
  },
  peopleRow: {
    gap: spacing.md,
    paddingRight: layout.screenPaddingH,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridItem: {
    // Duas colunas (§5). `48%` em vez de `50%` abre o respiro do gap sem
    // depender de medir a largura da tela.
    width: '48%',
    flexGrow: 1,
  },
}));
