import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Animated,
  Dimensions,
  Modal,
  Linking,
  FlatList,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { FriendsVisited } from '@/components/FriendsVisited';
import { RangeSlider, priceSliderBounds } from '@/components/RangeSlider';
import {
  BookmarkIcon,
  ChevronRightIcon,
  CompassIcon,
  ForkKnifeIcon,
  GlassIcon,
  PlateIcon,
  FilterIcon,
  HeartFilledIcon,
  ListIcon,
  MapPinIcon,
  MoneyIcon,
  SearchIcon,
  StarIcon,
  UsersIcon,
} from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { getUserLocation, requestUserLocation, useUserLocation } from '@/store/location';
import { places as seedPlaces } from '@/data/places';
import { exploreCategories } from '@/data/categories';
import { Place, PlaceCategory } from '@/types';
import { categoryLabel, cuisineLabel, formatCurrency, formatPrice } from '@/utils/format';
import { getHoursInfo } from '@/utils/hours';
import { amenities as amenityCatalog, placeAmenities } from '@/data/amenities';
import { matchesApiCategory } from '@/data/categories';
import { FilterRow } from '@/components/FilterRow';
import { useSelection } from '@/store/filterSelection';
import { AmenityId } from '@/types';
import { ApiCategory, categoriesService, mapService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { PlaceImage } from '@/components/RestaurantImage';
import { PlaceRow } from '@/components/PlaceRow';

const seedCategories = exploreCategories as unknown as ApiCategory[];

/** Chaves da seleção compartilhada com `app/filter-options.tsx`. */
const SCREEN_HEIGHT = Dimensions.get('window').height;
/** Alturas do bottom sheet: só o cabeçalho ou aberto. */
const SHEET_COLLAPSED = 96;
const SHEET_EXPANDED = Math.round(SCREEN_HEIGHT * 0.64);
/** Quanto a folha desce para ficar recolhida. */
const SHEET_TRAVEL = SHEET_EXPANDED - SHEET_COLLAPSED;

const CATEGORY_KEY = 'explore:categories';
const AMENITY_KEY = 'explore:amenities';

const SAO_PAULO: Region = {
  latitude: -23.561,
  longitude: -46.658,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

/** Teto de pins carregados de uma vez — São Paulo tem ~4 mil lugares no OSM. */
const MAP_PLACE_LIMIT = 500;

/**
 * Abertura do mapa quando já sabemos onde a pessoa está: ~1,5 km de lado, o
 * suficiente para enxergar a quadra e os arredores sem precisar dar zoom.
 */
const NEARBY_DELTA = 0.014;

/** Raio (km) dos lugares buscados em volta do usuário ao abrir o mapa. */
const NEARBY_RADIUS_KM = 8;

/**
 * Quantos pins aparecem de uma vez com o mapa aberto de perto.
 *
 * O mapa não é um índice: com centenas de pins ninguém lê nenhum. Mostramos os
 * mais relevantes da área visível e a folha de baixo continua listando todos os
 * lugares filtrados.
 */
const MAX_PINS = 30;

/**
 * Relevância de um lugar para disputar uma das vagas de pin: quem tem amigo que
 * foi vem primeiro, depois quem é avaliado, depois a nota.
 */
function pinScore(place: Place): number {
  const friends = place.friendsVisitedIds?.length ?? 0;
  return friends * 100 + Math.min(place.reviewCount, 50) * 2 + place.averageOverallRating;
}

/** Os `MAX_PINS` lugares mais relevantes dentro da área visível do mapa. */
function topPins(list: Place[], region: Region): Place[] {
  const halfLat = region.latitudeDelta / 2;
  const halfLng = region.longitudeDelta / 2;
  const visible = list.filter(
    (p) =>
      Math.abs(p.coordinates.latitude - region.latitude) <= halfLat &&
      Math.abs(p.coordinates.longitude - region.longitude) <= halfLng,
  );
  if (visible.length <= MAX_PINS) return visible;
  return [...visible].sort((a, b) => pinScore(b) - pinScore(a)).slice(0, MAX_PINS);
}

/** Rating axis is fixed; price bounds are derived from the data at runtime. */
const RATING_MIN = 0;
const RATING_MAX = 5;

type FilterPanel = 'price' | 'rating' | null;

/*
 * Clustering por zoom, com poucos níveis de propósito:
 *  - perto (latitudeDelta <= PIN_DELTA): todos os pins;
 *  - médio: células de bairro;
 *  - longe (latitudeDelta > CITY_DELTA): células de cidade.
 * A grade é fixa dentro de cada nível, então dar zoom sem trocar de nível não
 * reorganiza os círculos. Um lugar isolado também vira círculo — nenhum pin
 * fica solto com o mapa afastado.
 */
const PIN_DELTA = 0.22;
const CITY_DELTA = 0.9;
const NEIGHBORHOOD_CELL = 0.08;
const CITY_CELL = 0.5;

const ENABLE_CLUSTERING = true;

type MapItem =
  | { type: 'place'; place: Place }
  | {
      type: 'cluster';
      id: string;
      count: number;
      coordinate: { latitude: number; longitude: number };
      /** Zoom aplicado ao tocar no círculo: desce um nível inteiro de uma vez. */
      zoomTo: number;
    };

function clusterPlaces(list: Place[], region: Region): MapItem[] {
  if (region.latitudeDelta <= PIN_DELTA) {
    // De perto: só os pins que cabem na tela sem virar mancha (veja MAX_PINS).
    return topPins(list, region).map((place) => ({ type: 'place', place }));
  }
  const cityLevel = region.latitudeDelta > CITY_DELTA;
  const cell = cityLevel ? CITY_CELL : NEIGHBORHOOD_CELL;
  // Círculo de cidade leva ao nível de bairros; círculo de bairro, direto aos pins.
  const zoomTo = cityLevel ? CITY_DELTA * 0.6 : PIN_DELTA * 0.75;

  const groups = new Map<string, Place[]>();
  for (const p of list) {
    const key = `${cityLevel ? 'c' : 'n'}:${Math.floor(p.coordinates.latitude / cell)}:${Math.floor(
      p.coordinates.longitude / cell,
    )}`;
    const group = groups.get(key);
    if (group) group.push(p);
    else groups.set(key, [p]);
  }

  const result: MapItem[] = [];
  groups.forEach((group, key) => {
    const lat = group.reduce((sum, p) => sum + p.coordinates.latitude, 0) / group.length;
    const lng = group.reduce((sum, p) => sum + p.coordinates.longitude, 0) / group.length;
    result.push({
      type: 'cluster',
      id: key,
      count: group.length,
      coordinate: { latitude: lat, longitude: lng },
      zoomTo,
    });
  });
  return result;
}

const MARKER_ICON: Record<PlaceCategory, typeof ForkKnifeIcon> = {
  restaurant: ForkKnifeIcon,
  bar: GlassIcon,
  cafe: PlateIcon,
  bakery: PlateIcon,
  rooftop: GlassIcon,
  wine_bar: GlassIcon,
  speakeasy: GlassIcon,
};

/**
 * Pin do mapa, em gota.
 *
 * O ícone diz o tipo do lugar — é o que dá para ler de relance com dezenas de
 * pins na tela, melhor do que a nota, que exige foco. A nota aparece numa
 * etiqueta acima só quando o lugar está selecionado, e o anel claro marca os
 * lugares onde um amigo já esteve.
 */
const PlaceMarkerView = React.memo(function PlaceMarkerView({
  place,
  selected,
  friendVisited,
  favorite,
}: {
  place: Place;
  selected: boolean;
  friendVisited: boolean;
  favorite: boolean;
}) {
  const rated = place.reviewCount > 0;
  return (
    <View style={styles.markerWrap}>
      {selected && rated && (
        <View style={styles.markerPill}>
          <Text style={styles.markerPillPrice}>{formatPrice(place.priceLevel)}</Text>
          <View style={styles.markerPillDot} />
          <Text style={styles.markerPillText} numberOfLines={1}>{place.name}</Text>
        </View>
      )}

      <View style={[styles.markerDrop, selected && styles.markerDropSelected]}>
        {/* A nota é o que decide se vale desviar o caminho — por isso ela, e
            não o ícone da categoria, ocupa o pin. */}
        <Text style={styles.markerScore}>
          {rated ? place.averageOverallRating.toFixed(1) : '—'}
        </Text>
        {favorite && (
          <View style={styles.markerFav}>
            <HeartFilledIcon size={8} color={colors.textInverse} />
          </View>
        )}
        {friendVisited && !favorite && <View style={styles.markerFriendRing} />}
      </View>
      <View style={[styles.markerTip, selected && styles.markerTipSelected]} />
    </View>
  );
});

/**
 * Card do lugar escolhido no mapa.
 *
 * É a ponte entre ver um pin e decidir ir: foto, nome, nota, quem dos seus
 * amigos já foi, se está aberto agora — e as duas ações que importam nesse
 * momento, chegar lá e ver o lugar por dentro.
 */
function PlaceSheet({ place }: { place: Place }) {
  const hours = place.hours ? getHoursInfo(place.hours) : null;
  const friends = place.friendsVisitedIds?.length ?? 0;

  const openDirections = () => {
    const { latitude, longitude } = place.coordinates;
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    ).catch(() => undefined);
  };

  return (
    <View style={styles.floatingCard}>
      <View style={styles.floatingRow}>
        <View style={styles.floatingImgWrap}>
          <PlaceImage place={place} style={styles.floatingImg} borderRadius={12} />
          {place.reviewCount > 0 && place.averageOverallRating >= 4.5 && (
            <View style={styles.floatingBadge}>
              <Text style={styles.floatingBadgeText}>SELEÇÃO</Text>
            </View>
          )}
        </View>

        <Pressable style={styles.floatingBody} onPress={() => router.push(`/place/${place.id}`)}>
          <Text style={styles.floatingOverline} numberOfLines={1}>
            {place.neighborhood} • {cuisineLabel(place.cuisine[0]) || categoryLabel(place.category)}
          </Text>
          <Text style={styles.floatingName} numberOfLines={1}>{place.name}</Text>

          <View style={styles.floatingStats}>
            {place.reviewCount > 0 ? (
              <>
                <StarIcon size={13} color={colors.star} />
                <Text style={styles.floatingStatStrong}>{place.averageOverallRating.toFixed(1)}</Text>
                <View style={styles.floatingDot} />
                <Text style={styles.floatingStat}>{place.reviewCount} avaliações</Text>
              </>
            ) : (
              <Text style={styles.floatingStat}>Ainda sem avaliações</Text>
            )}
            <View style={styles.floatingDot} />
            <Text style={styles.floatingStatStrong}>{formatPrice(place.priceLevel)}</Text>
          </View>

          <FriendsVisited place={place} avatarSize={18} style={{ marginTop: 6 }} />
          {friends === 0 && <View style={{ height: 6 }} />}
        </Pressable>

      </View>

      <View style={styles.floatingActions}>
        {hours?.ok && (
          <Text style={styles.floatingOpen} numberOfLines={2}>
            {hours.isOpenNow ? `Aberto · ${hours.todayLabel}` : 'Fechado agora'}
          </Text>
        )}
        <Pressable onPress={openDirections} style={({ pressed }) => [styles.floatingGhost, { opacity: pressed ? 0.8 : 1 }]}>
          <CompassIcon size={16} color={colors['charcoal-ink'] ?? colors.textPrimary} />
          <Text style={styles.floatingGhostText}>Como chegar</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push(`/place/${place.id}`)}
          style={({ pressed }) => [styles.floatingCta, { opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={styles.floatingCtaText}>Ver o lugar</Text>
          <ChevronRightIcon size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Botão com cara de campo de busca que abre a busca geral (lugares, usuários e
 * listas) — a mesma que ficava na home. Sem TextInput aqui, o teclado não fica
 * preso aberto sobre o mapa.
 */
function SearchTrigger() {
  return (
    <Pressable
      onPress={() => router.push('/review/search')}
      style={({ pressed }) => [styles.searchTrigger, { opacity: pressed ? 0.8 : 1 }]}
      accessibilityRole="search"
      accessibilityLabel="Buscar lugares, usuários e listas"
    >
      <SearchIcon size={18} color={colors.textTertiary} />
      <Text style={styles.searchTriggerText} numberOfLines={1}>
        Buscar culinária, prato ou bistrô
      </Text>
    </Pressable>
  );
}

export default function ExploreScreen() {
  const { user, toggleSaved } = useApp();
  // Pedida no primeiro render: o mapa abre centralizado em quem está olhando.
  const userLocation = useUserLocation();
  // O mapa precisa de todos os pins da região, não de uma página: /map/places
  // não é paginado e devolve o lugar completo (cozinha, bairro, preço). Assim
  // que a posição chega, a busca é refeita em volta dela — a folha de baixo
  // passa a listar o que está perto, não o que está no centro de São Paulo.
  const { data: places, initialLoading: placesLoading } = useApiData(
    () =>
      mapService.places({
        limit: MAP_PLACE_LIMIT,
        ...(userLocation
          ? { ...userLocation, radius: NEARBY_RADIUS_KM }
          : null),
      }),
    seedPlaces,
    [userLocation?.latitude, userLocation?.longitude],
  );
  const { data: categories, initialLoading: categoriesLoading } = useApiData(
    () => categoriesService.list(),
    seedCategories,
  );
  const mapRef = useRef<MapView>(null);
  const [view, setView] = useState<string>('search');
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [ratingRange, setRatingRange] = useState<[number, number] | null>(null);
  const [activePanel, setActivePanel] = useState<FilterPanel>(null);
  const [mapFilterOpen, setMapFilterOpen] = useState(false);
  // As duas seleções múltiplas vivem no store compartilhado com a página
  // `filter-options`, que é quem grava a escolha do usuário.
  const [categoryFilter, setCategoryFilter] = useSelection(CATEGORY_KEY);
  const [amenityFilterRaw, setAmenityFilter] = useSelection(AMENITY_KEY);
  const amenityFilter = amenityFilterRaw as AmenityId[];
  const [region, setRegion] = useState<Region>(SAO_PAULO);
  const liveRegion = useRef<Region>(SAO_PAULO);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const hasLocationPermission = userLocation !== null;

  const favoriteIds = user.favoritePlaces;

  const priceBounds = useMemo(
    () => priceSliderBounds(places.map((p) => p.averagePricePerPerson)),
    [places],
  );

  const filtered = useMemo(() => {
    return places.filter((p) => {
      if (categoryFilter.length > 0) {
        const picked = categories.filter((c) => categoryFilter.includes(String(c.id)));
        if (!picked.some((c) => matchesApiCategory(p, c))) return false;
      }
      if (amenityFilter.length > 0) {
        const has = new Set(placeAmenities(p));
        if (!amenityFilter.every((a) => has.has(a))) return false;
      }
      if (friendsOnly && !(p.friendsVisitedIds?.length ?? 0)) return false;
      // Sem horário cadastrado o lugar não é escondido: ausência de informação
      // não é prova de que está fechado.
      if (openNow && p.hours && !getHoursInfo(p.hours).isOpenNow) return false;
      if (priceRange && (p.averagePricePerPerson < priceRange[0] || p.averagePricePerPerson > priceRange[1]))
        return false;
      if (ratingRange && (p.averageOverallRating < ratingRange[0] || p.averageOverallRating > ratingRange[1]))
        return false;
      return true;
    });
  }, [places, friendsOnly, openNow, priceRange, ratingRange, categoryFilter, amenityFilter, categories]);

  /** Quantos lugares da área têm pelo menos um amigo que já foi. */
  const friendsCount = useMemo(
    () => places.filter((p) => (p.friendsVisitedIds?.length ?? 0) > 0).length,
    [places],
  );

  /** O FAB de filtros acende com qualquer um dos dois filtros do modal. */
  const modalFilterCount = categoryFilter.length + amenityFilter.length;

  /** Rótulos da seleção, na ordem do catálogo, para o resumo das linhas. */
  const categoryLabels = useMemo(
    () => categories.filter((c) => categoryFilter.includes(String(c.id))).map((c) => c.label),
    [categories, categoryFilter],
  );
  const amenityLabels = useMemo(
    () => amenityCatalog.filter((a) => amenityFilter.includes(a.id)).map((a) => a.short),
    [amenityFilter],
  );

  // O seletor é uma tela empilhada e o Modal cobriria ela, então o modal fecha
  // na ida e reabre sozinho quando a tela volta ao foco.
  const reopenFilter = useRef(false);
  const openPicker = useCallback((key: string, type: string, title: string) => {
    reopenFilter.current = true;
    setMapFilterOpen(false);
    router.push(`/filter-options?key=${key}&type=${type}&title=${encodeURIComponent(title)}`);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!reopenFilter.current) return;
      reopenFilter.current = false;
      setMapFilterOpen(true);
    }, []),
  );
  

  const items = useMemo<MapItem[]>(() => {
    const base = ENABLE_CLUSTERING
      ? clusterPlaces(filtered, region)
      : topPins(filtered, region).map<MapItem>((place) => ({ type: 'place', place }));

    // O lugar escolhido na folha de baixo pode não estar entre os mais
    // relevantes da área — mas, tendo sido escolhido, precisa ter pin.
    if (!selectedId) return base;
    const alreadyThere = base.some((i) => i.type === 'place' && i.place.id === selectedId);
    if (alreadyThere) return base;
    const place = filtered.find((p) => p.id === selectedId);
    return place ? [...base, { type: 'place', place }] : base;
  }, [filtered, region, selectedId]);

  const selected = useMemo(
    () => (selectedId ? filtered.find((p) => p.id === selectedId) ?? null : null),
    [selectedId, filtered],
  );

  // Only commit a region change that is meaningful (zoom or pan), so panning
  // micro-movements don't trigger a re-render of the whole map on every frame.
  const handleRegionChangeComplete = useCallback((next: Region) => {
    // O enquadramento real, sempre. O estado abaixo é represado de propósito
    // (para não reagrupar os pins a cada arrasto), então ele NÃO serve para
    // saber o zoom atual — era daí que vinha o mapa "encolhendo" a cada toque.
    liveRegion.current = next;
    setRegion((prev) => {
      const zoomChanged =
        Math.abs(next.latitudeDelta - prev.latitudeDelta) / prev.latitudeDelta > 0.3;
      const moved =
        Math.abs(next.latitude - prev.latitude) > prev.latitudeDelta * 0.35 ||
        Math.abs(next.longitude - prev.longitude) > prev.longitudeDelta * 0.35;
      return zoomChanged || moved ? next : prev;
    });
  }, []);

  // Um chip conta como ativo quando o filtro está aplicado ou o painel dele
  // está aberto — fundo, ícone e texto seguem o mesmo estado.
  const priceActive = !!priceRange || activePanel === 'price';
  const ratingActive = !!ratingRange || activePanel === 'rating';

  // Abre/fecha o painel do próprio chip (Preço ou Nota) — sem barra intermediária.
  const togglePanel = useCallback((panel: Exclude<FilterPanel, null>) => {
    setActivePanel((cur) => (cur === panel ? null : panel));
  }, []);

  /**
   * Altura do bottom sheet. Durante o arraste ela acompanha o dedo; ao soltar,
   * anima para a âncora mais próxima (considerando também a velocidade, para
   * um flick curto abrir/fechar).
   */
  /*
   * A folha tem altura fixa e desliza: `translateY` roda no driver nativo, ou
   * seja, no thread de UI. Animar `height` obrigava cada quadro a passar pelo
   * JS e fazer um novo layout — era de onde vinha o arrasto travado.
   *
   * 0 = aberta; TRAVEL = recolhida.
   */
  const sheetY = useRef(new Animated.Value(SHEET_TRAVEL)).current;
  const sheetYValue = useRef(SHEET_TRAVEL);
  const dragStart = useRef(SHEET_TRAVEL);

  useEffect(() => {
    const sub = sheetY.addListener(({ value }) => {
      sheetYValue.current = value;
    });
    return () => sheetY.removeListener(sub);
  }, [sheetY]);

  const snapSheet = useCallback(
    (to: number) => {
      setSheetExpanded(to === 0);
      Animated.spring(sheetY, {
        toValue: to,
        useNativeDriver: true,
        damping: 22,
        stiffness: 220,
        mass: 0.7,
      }).start();
    },
    [sheetY],
  );

  const toggleSheet = useCallback(() => {
    snapSheet(sheetYValue.current < SHEET_TRAVEL / 2 ? SHEET_TRAVEL : 0);
  }, [snapSheet]);

  const collapseSheet = useCallback(() => snapSheet(SHEET_TRAVEL), [snapSheet]);

  // A marker tap can also bubble to the map's onPress; record it so the map
  // handler can ignore that event and not immediately clear the selection.
  const lastMarkerPress = useRef(0);

  const selectPlace = useCallback((id: string, coordinate: { latitude: number; longitude: number }) => {
    lastMarkerPress.current = Date.now();
    collapseSheet();
    setActivePanel(null);
    setSelectedId(id);
    // Só desliza até o lugar, mantendo o zoom em que a pessoa estava. Trocar o
    // zoom a cada toque desfazia o enquadramento que ela acabou de escolher.
    panTo(coordinate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tapping empty map closes whatever is open (selection, list or filter panel).
  const handleMapPress = useCallback(() => {
    if (Date.now() - lastMarkerPress.current < 300) return;
    setSelectedId(null);
    collapseSheet();
    setActivePanel(null);
  }, []);

  // Swipe the sheet header up to expand it (down to collapse). The capture
  // variants let the drag win over the tap target underneath.

  const sheetGesture = useMemo(() => {
    const shouldSet = (_e: unknown, g: { dy: number; dx: number }) =>
      Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx);
    // Só existem duas alturas. Ao soltar vale onde a folha está: passou da
    // metade do caminho, abre por inteiro; senão, recolhe.
    const settle = (_e: unknown, g: { dy: number; vy: number }) => {
      const y = Math.min(SHEET_TRAVEL, Math.max(0, dragStart.current + g.dy));
      // Um peteleco curto decide pela direção do gesto; parado, vale onde está.
      if (Math.abs(g.vy) > 0.5) return snapSheet(g.vy > 0 ? SHEET_TRAVEL : 0);
      snapSheet(y < SHEET_TRAVEL / 2 ? 0 : SHEET_TRAVEL);
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: shouldSet,
      onMoveShouldSetPanResponderCapture: shouldSet,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        sheetY.stopAnimation((value: number) => {
          dragStart.current = value;
        });
      },
      onPanResponderMove: (_e, g) => {
        // Arrastar para cima (dy negativo) aproxima a folha de 0, que é aberta.
        const next = Math.min(SHEET_TRAVEL, Math.max(0, dragStart.current + g.dy));
        sheetY.setValue(next);
      },
      onPanResponderRelease: settle,
      // Se outro elemento (o próprio mapa) roubar o gesto no meio do caminho, a
      // folha também assenta — antes ela ficava parada na altura do dedo.
      onPanResponderTerminate: settle,
    });
  }, [sheetY, snapSheet]);

  const focus = (coordinate: { latitude: number; longitude: number }, delta = 0.02) => {
    const next = { ...coordinate, latitudeDelta: delta, longitudeDelta: delta };
    liveRegion.current = next;
    mapRef.current?.animateToRegion(next, 450);
  };

  /** Desliza o mapa até o ponto preservando exatamente o zoom atual. */
  const panTo = (coordinate: { latitude: number; longitude: number }) => {
    const { latitudeDelta, longitudeDelta } = liveRegion.current;
    mapRef.current?.animateToRegion(
      { ...coordinate, latitudeDelta, longitudeDelta },
      320,
    );
  };

  // Centraliza o mapa na posição do usuário (pedindo permissão se preciso).
  const centerOnUser = useCallback(async () => {
    const coords = getUserLocation() ?? (await requestUserLocation());
    if (coords) focus(coords, NEARBY_DELTA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /*
   * Entrar no mapa é entrar onde você está. Sempre que a aba ganha foco com a
   * visão de mapa aberta, a câmera volta para a posição do usuário com zoom de
   * quarteirão — sem isso o mapa reabria no último lugar que a pessoa arrastou.
   * Sem permissão de localização nada acontece e o mapa segue em São Paulo.
   */
  useFocusEffect(
    useCallback(() => {
      if (view !== 'map') return;
      void centerOnUser();
    }, [view, centerOnUser]),
  );

  // A posição costuma chegar depois do mapa abrir: centraliza quando chegar.
  const centeredOnLocation = useRef(false);
  useEffect(() => {
    if (view !== 'map' || !userLocation || centeredOnLocation.current) return;
    centeredOnLocation.current = true;
    focus(userLocation, NEARBY_DELTA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, userLocation]);

  if (placesLoading || categoriesLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {view === 'search' ? (
        <>
          {/* Same search bar + toggle layout/position as the map view, so
              switching between Mapa/Busca never shifts these controls. */}
          <View style={styles.searchTopBar}>
            <View style={styles.floatingTopRow}>
              <View style={styles.searchFloating}>
                <SearchTrigger />
              </View>
              <View style={[styles.viewToggle, styles.viewToggleFloating]}>
                <Pressable
                  onPress={() => setView('map')}
                  style={[styles.toggleBtn, String(view) === 'map' && styles.toggleBtnActive]}
                  hitSlop={6}
                >
                  <MapPinIcon size={20} color={String(view) === 'map' ? '#FFFFFF' : colors.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => setView('search')}
                  style={[styles.toggleBtn, view === 'search' && styles.toggleBtnActive]}
                  hitSlop={6}
                >
                  <ListIcon size={20} color={view === 'search' ? '#FFFFFF' : colors.textSecondary} />
                </Pressable>
              </View>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.searchContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <>
                <Text style={styles.sectionTitle}>Categorias</Text>
                {categories.length === 0 && (
                  <EmptyState
                    compact
                    icon={<CompassIcon size={24} color={colors.textTertiary} />}
                    title="Nenhuma categoria disponível"
                    text="Volte em instantes — estamos carregando as cozinhas."
                  />
                )}
                <View style={styles.catGrid}>
                  {categories.map((c) => (
                    <Pressable
                      key={c.id}
                      onPress={() => router.push(`/category/${c.id}`)}
                      style={({ pressed }) => [styles.catCard, { opacity: pressed ? 0.9 : 1 }]}
                    >
                      <Image source={{ uri: c.image }} style={styles.catImage} />
                      {/* Banho bordô sobre a foto inteira, e um reforço no pé
                          para o rótulo branco ter contraste em foto clara. */}
                      <View style={styles.catTint} pointerEvents="none" />
                      <LinearGradient
                        colors={['transparent', 'rgba(61,10,24,0.82)']}
                        locations={[0.35, 1]}
                        style={styles.catOverlay}
                        pointerEvents="none"
                      />
                      <View style={styles.catText}>
                        <Text style={styles.catLabel} numberOfLines={2}>{c.label}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
            </>
            <View style={{ height: spacing['4xl'] }} />
          </ScrollView>
        </>
      ) : (
        <View style={styles.mapScreen}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_DEFAULT}
            style={StyleSheet.absoluteFill}
            initialRegion={
              userLocation
                ? {
                    ...userLocation,
                    latitudeDelta: NEARBY_DELTA,
                    longitudeDelta: NEARBY_DELTA,
                  }
                : SAO_PAULO
            }
            onRegionChangeComplete={handleRegionChangeComplete}
            onPress={handleMapPress}
            showsUserLocation={hasLocationPermission}
            showsMyLocationButton={false}
            showsPointsOfInterests={false}
          >
            {items.map((item) => {
              if (item.type === 'cluster') {
                return (
                  <Marker
                    key={`c-${item.id}-${item.count}`}
                    coordinate={item.coordinate}
                    onPress={() => focus(item.coordinate, item.zoomTo)}
                    tracksViewChanges={false}
                  >
                    <View style={styles.cluster}>
                      <Text style={styles.clusterText}>{item.count}</Text>
                    </View>
                  </Marker>
                );
              }
              const p = item.place;
              const friendVisited = (p.friendsVisitedIds?.length ?? 0) > 0;
              const favorite = favoriteIds.includes(p.id);
              return (
                <Marker
                  key={p.id}
                  coordinate={p.coordinates}
                  onPress={() => selectPlace(p.id, p.coordinates)}
                  tracksViewChanges={false}
                >
                  <PlaceMarkerView
                    place={p}
                    selected={selectedId === p.id}
                    friendVisited={friendVisited}
                    favorite={favorite}
                  />
                </Marker>
              );
            })}
          </MapView>

          {/* Floating top controls: search bar + icon toggle + filters */}
          <View style={styles.floatingTop} pointerEvents="box-none">
            <View style={styles.floatingTopRow}>
              <View style={styles.searchFloating}>
                <SearchTrigger />
              </View>
              <View style={[styles.viewToggle, styles.viewToggleFloating]}>
                <Pressable
                  onPress={() => setView('map')}
                  style={[styles.toggleBtn, view === 'map' && styles.toggleBtnActive]}
                  hitSlop={6}
                >
                  <MapPinIcon size={20} color={view === 'map' ? '#FFFFFF' : colors.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => setView('search')}
                  style={[styles.toggleBtn, view === 'search' && styles.toggleBtnActive]}
                  hitSlop={6}
                >
                  <ListIcon size={20} color={view === 'search' ? '#FFFFFF' : colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            {/* Rolam na horizontal: cabem mais filtros do que a largura da
                tela, e o primeiro continua sendo o que abre todos. */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.floatingChipRow}
              keyboardShouldPersistTaps="handled"
            >
              <Pressable
                onPress={() => setMapFilterOpen(true)}
                style={[
                  styles.chip,
                  styles.chipFloating,
                  (mapFilterOpen || modalFilterCount > 0) && styles.chipActive,
                ]}
              >
                <FilterIcon
                  size={14}
                  color={mapFilterOpen || modalFilterCount > 0 ? '#FFFFFF' : colors.textPrimary}
                />
                <Text
                  style={[
                    styles.chipLabel,
                    (mapFilterOpen || modalFilterCount > 0) && styles.chipLabelActive,
                  ]}
                >
                  Filtros
                </Text>
                {modalFilterCount > 0 && (
                  <View style={styles.chipCount}>
                    <Text style={styles.chipCountText}>{modalFilterCount}</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => setFriendsOnly((v) => !v)}
                style={[styles.chip, styles.chipFloating, friendsOnly && styles.chipActive]}
              >
                <UsersIcon size={14} color={friendsOnly ? '#FFFFFF' : colors.textPrimary} />
                <Text style={[styles.chipLabel, friendsOnly && styles.chipLabelActive]}>
                  Amigos foram
                </Text>
                {friendsCount > 0 && (
                  <View style={[styles.chipCount, friendsOnly && styles.chipCountOn]}>
                    <Text style={[styles.chipCountText, friendsOnly && styles.chipCountTextOn]}>
                      {friendsCount}
                    </Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => setOpenNow((v) => !v)}
                style={[styles.chip, styles.chipFloating, openNow && styles.chipActive]}
              >
                <View style={[styles.openDot, openNow && styles.openDotOn]} />
                <Text style={[styles.chipLabel, openNow && styles.chipLabelActive]}>
                  Abertos agora
                </Text>
              </Pressable>

              <Pressable
                onPress={() => togglePanel('price')}
                style={[styles.chip, styles.chipFloating, priceActive && styles.chipActive]}
              >
                <MoneyIcon size={14} color={priceActive ? '#FFFFFF' : colors.textPrimary} />
                <Text style={[styles.chipLabel, priceActive && styles.chipLabelActive]}>Preço</Text>
              </Pressable>

              <Pressable
                onPress={() => togglePanel('rating')}
                style={[styles.chip, styles.chipFloating, ratingActive && styles.chipActive]}
              >
                <StarIcon size={14} color={ratingActive ? '#FFFFFF' : colors.textPrimary} />
                <Text style={[styles.chipLabel, ratingActive && styles.chipLabelActive]}>Nota</Text>
              </Pressable>
            </ScrollView>

            {activePanel === 'price' && (
              <View style={styles.filterPanel}>
                <View style={styles.filterPanelHead}>
                  <Text style={styles.filterPanelTitle}>Preço médio por pessoa</Text>
                  <Pressable onPress={() => setPriceRange(null)} hitSlop={8}>
                    <Text style={styles.filterClear}>Limpar</Text>
                  </Pressable>
                </View>
                <RangeSlider
                  min={priceBounds.min}
                  max={priceBounds.max}
                  step={5}
                  low={priceRange ? priceRange[0] : priceBounds.min}
                  high={priceRange ? priceRange[1] : priceBounds.max}
                  onChange={(lo, hi) => setPriceRange([lo, hi])}
                  formatLabel={formatCurrency}
                />
              </View>
            )}

            {activePanel === 'rating' && (
              <View style={styles.filterPanel}>
                <View style={styles.filterPanelHead}>
                  <Text style={styles.filterPanelTitle}>Nota geral</Text>
                  <Pressable onPress={() => setRatingRange(null)} hitSlop={8}>
                    <Text style={styles.filterClear}>Limpar</Text>
                  </Pressable>
                </View>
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
              </View>
            )}
          </View>

          {/* Filtros por categoria e por informações do lugar */}
          <Modal visible={mapFilterOpen} animationType="slide" transparent onRequestClose={() => setMapFilterOpen(false)}>
            <Pressable style={styles.modalBackdrop} onPress={() => setMapFilterOpen(false)}>
              <Pressable style={styles.modalSheet} onPress={() => {}}>
                <View style={styles.handle} />
                <Text style={styles.modalTitle}>Filtros</Text>

                <FilterRow
                  label="Categoria"
                  values={categoryLabels}
                  onPress={() => openPicker(CATEGORY_KEY, 'categories', 'Categoria')}
                />
                <FilterRow
                  label="Informações"
                  values={amenityLabels}
                  emptyLabel="Todas"
                  onPress={() => openPicker(AMENITY_KEY, 'amenities', 'Informações')}
                />

                {/* Faixa de preço aqui dentro também: o chip "Preço" do mapa
                    some quando a folha de filtros está aberta. */}
                <View style={styles.modalSliderBlock}>
                  <View style={styles.filterPanelHead}>
                    <Text style={styles.filterPanelTitle}>Preço médio por pessoa</Text>
                    <Pressable onPress={() => setPriceRange(null)} hitSlop={8}>
                      <Text style={styles.filterClear}>Limpar</Text>
                    </Pressable>
                  </View>
                  <RangeSlider
                    min={priceBounds.min}
                    max={priceBounds.max}
                    step={5}
                    low={priceRange ? priceRange[0] : priceBounds.min}
                    high={priceRange ? priceRange[1] : priceBounds.max}
                    onChange={(lo, hi) => setPriceRange([lo, hi])}
                    formatLabel={formatCurrency}
                  />
                </View>

                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => { setCategoryFilter([]); setAmenityFilter([]); setPriceRange(null); }}
                    style={[styles.controlPanel, { flex: 1 }]}
                  >
                    <Text style={styles.controlLabel}>Limpar</Text>
                  </Pressable>
                  <Pressable onPress={() => setMapFilterOpen(false)} style={[styles.controlPanel, { flex: 1 }] }>
                    <Text style={styles.controlLabel}>Ver {filtered.length} lugares</Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </Modal>

          {/* Recenter on the user's location */}
          <Pressable style={styles.locateBtn} onPress={centerOnUser} hitSlop={8}>
            <CompassIcon size={22} color={colors.textPrimary} />
          </Pressable>

        {/* Floating card on pin tap */}
        {selected ? (
          <PlaceSheet place={selected} />
        ) : (
          /* Bottom sheet with the found places */
          <Animated.View
            style={[styles.sheet, { transform: [{ translateY: sheetY }] }]}
          >
            <View style={styles.sheetHandleArea} {...sheetGesture.panHandlers}>
              <View style={styles.sheetHandle} />
              <Pressable style={styles.sheetHeaderRow} onPress={toggleSheet}>
                <Text style={styles.sheetTitle}>{filtered.length} lugares encontrados</Text>
                <View style={[styles.sheetCaret, sheetExpanded && styles.sheetCaretUp]}>
                  <ChevronRightIcon size={16} color={colors.textSecondary} />
                </View>
              </Pressable>
            </View>
            {/*
              * Virtualizada: antes eram até 500 linhas montadas de uma vez,
              * o que travava o arraste da folha inteira. O scroll só liga com
              * a folha aberta, senão briga com o gesto de arrastar.
              */}
            <FlatList
              data={filtered}
              keyExtractor={(p) => p.id}
              scrollEnabled={sheetExpanded}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
              initialNumToRender={8}
              windowSize={7}
              removeClippedSubviews
              ListEmptyComponent={
                <EmptyState
                  compact
                  icon={<MapPinIcon size={22} color={colors.textTertiary} />}
                  title="Nenhum lugar por aqui"
                  text="Ajuste os filtros ou mova o mapa para outra região."
                />
              }
              renderItem={({ item }) => (
                <PlaceRow
                  place={item}
                  showFriends
                  onPress={() => selectPlace(item.id, item.coordinates)}
                />
              )}
              ListFooterComponent={<View style={{ height: spacing.xl }} />}
            />
          </Animated.View>
        )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Strong contrast between the two states: the active side is a bordeaux pill
  // with a white icon, the inactive one sits on the plain surface.
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    padding: 3,
  },
  toggleBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  toggleBtnActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  searchContent: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  resultsCount: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  // Rótulo discreto: quem chega aqui já sabe o que está olhando, então o
  // título cede o destaque para as fotos das categorias.
  sectionTitle: {
    ...typography['body-md'],
    fontSize: 14,
    lineHeight: 18,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    letterSpacing: 0.2,
  },
  catGrid: {
    gap: spacing.md,
  },
  catCard: {
    // Uma por linha: a foto da categoria ganha a largura inteira da tela e o
    // rótulo não disputa espaço com o card vizinho.
    width: '100%',
    height: 112,
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.surfaceAlt,
  },
  catImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  catTint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(93,18,35,0.46)',
  },
  catOverlay: {
    ...StyleSheet.absoluteFill,
  },
  catText: {
    padding: spacing.md,
  },
  catLabel: {
    ...typography['body-lg'],
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '400',
    // Branco sobre o degradê — bordô aqui não teria contraste nenhum.
    color: '#FFFFFF',
  },
  // Search-view top bar — mirrors the map view's floatingTop offsets exactly
  // (top: spacing.sm, horizontal: spacing.md) so the controls don't move.
  searchTopBar: {
    marginTop: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  // Mesmo desenho do SearchBar, para o botão parecer o campo que ele abre.
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  searchTriggerText: {
    ...typography.body,
    color: colors.textTertiary,
    flex: 1,
  },
  search: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    height: 36,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
    borderColor: colors.bordeaux ?? colors.accent,
  },
  chipLabel: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  chipLabelActive: {
    color: '#FFFFFF',
  },
  mapScreen: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
  },
  // floating top controls (full-screen map)
  floatingTop: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    gap: spacing.sm,
  },
  floatingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchFloating: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 0,
    height: 44,
    backgroundColor: 'transparent',
    borderRadius: radius.md,
    borderWidth: 0,
    borderColor: 'transparent',
    paddingLeft: 0,
  },
  viewToggleFloating: {
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 4,
    }),
  },
  floatingChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  chipCount: {
    minWidth: 20,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginLeft: 2,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors['surface-container-high'] ?? colors.surfaceAlt,
  },
  chipCountOn: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  chipCountText: {
    ...typography['meta-data'],
    fontSize: 11,
    fontWeight: '400',
    color: colors.textSecondary,
  },
  chipCountTextOn: {
    color: '#FFFFFF',
  },
  openDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#2E7D4F',
  },
  openDotOn: {
    backgroundColor: '#8FE0AF',
  },
  chipFloating: {
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 5,
      elevation: 2,
    }),
  },
  filterFab: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 5,
      elevation: 3,
    }),
  },
  filterFabActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
    borderColor: colors.bordeaux ?? colors.accent,
  },
  filterPanel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 12,
      elevation: 6,
    }),
  },
  filterPanelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterPanelTitle: {
    ...typography.h3,
    fontSize: 14,
    color: colors.textPrimary,
  },
  filterClear: {
    ...typography.caption,
    color: colors.accentDark,
    fontWeight: '400',
  },
  // markers
  markerWrap: {
    alignItems: 'center',
  },
  markerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.16,
      shadowRadius: 5,
      elevation: 3,
    }),
  },
  markerPillText: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
    maxWidth: 150,
  },
  markerPillPrice: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  markerPillDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors['outline-variant'] ?? colors.textTertiary,
  },
  markerScore: {
    ...typography['meta-data'],
    fontSize: 13,
    fontWeight: '400',
    color: '#FFFFFF',
  },
  markerDrop: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary ?? colors.bordeaux,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.22,
      shadowRadius: 4,
      elevation: 4,
    }),
  },
  markerDropSelected: {
    backgroundColor: colors.surfaceDark,
    transform: [{ scale: 1.12 }],
  },
  /* A ponta da gota: um quadrado girado 45°, com o topo coberto pelo círculo. */
  markerTip: {
    width: 10,
    height: 10,
    marginTop: -6,
    borderRadius: 2,
    backgroundColor: colors.primary ?? colors.bordeaux,
    transform: [{ rotate: '45deg' }],
  },
  markerTipSelected: {
    backgroundColor: colors.surfaceDark,
  },
  markerFav: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.accentDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surface,
  },
  markerFriendRing: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.olive,
    borderWidth: 1,
    borderColor: colors.surface,
  },
  cluster: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bordeaux ?? colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  clusterText: {
    ...typography.h3,
    fontSize: 14,
    color: '#FFFFFF',
  },
  // recenter-on-user button — sits above the floating card / collapsed sheet
  locateBtn: {
    position: 'absolute',
    right: spacing.md,
    bottom: 112,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 8,
      elevation: 5,
    }),
  },
  // floating card
  floatingCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 18,
    padding: spacing.md,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 6,
    }),
  },
  floatingRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  floatingImgWrap: {
    width: 104,
    height: 104,
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.surfaceAlt,
  },
  floatingImg: {
    width: 104,
    height: 104,
  },
  floatingBadge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(28,12,16,0.78)',
  },
  floatingBadgeText: {
    ...typography['meta-caps'],
    fontSize: 9,
    letterSpacing: 1,
    color: '#FFFFFF',
  },
  floatingBody: {
    flex: 1,
    minWidth: 0,
  },
  floatingOverline: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1,
    color: colors.bordeaux ?? colors.accent,
  },
  floatingName: {
    ...typography['headline-lg'],
    fontSize: 22,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
    marginTop: 2,
  },
  floatingStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  floatingStatStrong: {
    ...typography['body-md'],
    fontSize: 14,
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  floatingStat: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors.textSecondary,
  },
  floatingDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 2,
    backgroundColor: colors['outline-variant'] ?? colors.textTertiary,
  },
  floatingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  floatingOpen: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: '#2E7D4F',
    maxWidth: 74,
  },
  floatingGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors['surface-container'] ?? colors.surfaceAlt,
  },
  floatingGhostText: {
    ...typography['body-md'],
    fontWeight: '400',
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  floatingCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  floatingCtaText: {
    ...typography['body-md'],
    fontWeight: '400',
    color: '#FFFFFF',
  },
  floatingBookmark: {
    paddingLeft: spacing.sm,
  },
  floatingScores: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.background,
    padding: spacing.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  filterFabBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bordeaux ?? colors.accent,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  filterFabBadgeText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '400',
    color: colors.textInverse,
  },
  modalSliderBlock: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  controlPanel: {
    backgroundColor: colors.bordeaux ?? '#7a1630',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlLabel: {
    ...typography.bodySmall,
    color: colors.textInverse,
  },
  floatingScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  // Mesmo tratamento da nota nos cards da home (CompactReviewCard).
  floatingScoreText: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  floatingPrice: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  // bottom sheet
  sheet: {
    position: 'absolute',
    overflow: 'hidden',
    left: 0,
    right: 0,
    bottom: 0,
    // Altura fixa: quem se move é o `translateY`, no driver nativo.
    height: SHEET_EXPANDED,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
      elevation: 8,
    }),
  },
  sheetHandleArea: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  sheetCaret: {
    transform: [{ rotate: '-90deg' }],
  },
  sheetCaretUp: {
    transform: [{ rotate: '90deg' }],
  },
  sheetList: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
}));
