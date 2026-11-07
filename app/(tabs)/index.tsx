import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { PlaceRow } from '@/components/PlaceRow';
import { CollectionCard } from '@/components/CollectionCard';
import { CompactReviewCard } from '@/components/CompactReviewCard';
import { RatingStars } from '@/components/RatingStars';
import { SectionHeader } from '@/components/SectionHeader';
import {
  ChevronRightIcon,
  ListIcon,
  MapPinIcon,
  SearchIcon,
  TrophyIcon,
  UsersIcon,
  StarIcon,
} from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { friends } from '@/data/users';
import { collections as seedCollections } from '@/data/collections';
import { places as seedPlaces } from '@/data/places';
import { registerUsers } from '@/data/runtime';
import { Collection, Place } from '@/types';
import { categoryLabel, cuisineLabel, formatCurrency } from '@/utils/format';
import { useUserLocation } from '@/store/location';
import { haversineKm } from '@/utils/geo';
import { listsService, mapService, placesService, reviewsService, RecommendedList } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { PlaceImage } from '@/components/RestaurantImage';

function toCollection(list: RecommendedList): Collection {
  if (list.creator) registerUsers([list.creator]);
  return {
    id: list.id,
    title: list.title,
    description: list.description,
    coverImage: list.coverImage ?? '',
    creatorId: list.creator?.id ?? list.userId,
    placeIds: list.placeIds,
    isRanked: false,
    likes: list.likes ?? 0,
  };
}

const HERO_CARD_WIDTH = Dimensions.get('window').width - layout.screenPaddingH * 2;


function HeroCarouselCard({ place, position }: { place: Place; position: number }) {
  return (
    <Pressable
      onPress={() => router.push(`/place/${place.id}`)}
      style={({ pressed }) => [styles.heroCard, { width: HERO_CARD_WIDTH, opacity: pressed ? 0.96 : 1 }]}
    >
      <PlaceImage place={place} style={styles.heroImage} />
      <LinearGradient
        colors={['transparent', 'rgba(28,27,23,0.15)', 'rgba(28,27,23,0.92)']}
        style={styles.heroOverlay}
      />
      <View style={styles.heroBadge}>
        <Text style={styles.heroBadgeText}>{String(position).padStart(2, '0')}</Text>
      </View>
      <View style={styles.heroContent}>
        <View style={styles.heroRatingRow}>
          <RatingStars
            value={place.averageOverallRating}
            size={13}
            showNumber
            starColor={colors.star}
            numberColor="#F2ECDF"
          />
          <View style={styles.heroDot} />
          <Text style={styles.heroPrice}>{formatCurrency(place.averagePricePerPerson)}/pessoa</Text>
        </View>
        <Text style={styles.heroName} numberOfLines={1}>{place.name}</Text>
        <Text style={styles.heroMeta} numberOfLines={1}>
          {categoryLabel(place.category)} · {cuisineLabel(place.cuisine[0])} · {place.neighborhood}
        </Text>
      </View>
    </Pressable>
  );
}

/** "Bom dia" / "Boa tarde" / "Boa noite", pela hora do aparelho. */
function timeGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function HomeScreen() {
  const { reviews, user, refreshProfile } = useApp();
  const userLocation = useUserLocation();

  const seedFeed = useMemo(() => {
    const friendIds = friends.map((f) => f.id);
    return reviews
      .filter((r) => friendIds.includes(r.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [reviews]);

  // Com posição, pede ao backend os lugares mais próximos (ele ordena por
  // distância); sem ela, cai na listagem geral.
  const { data: allPlaces, refetch: refetchPlaces, initialLoading: placesLoading } = useApiData(
    () =>
      userLocation
        ? mapService.places({
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
            radius: 8,
            limit: 100,
          })
        : placesService.list({ limit: 100 }).then((r) => r.data),
    seedPlaces,
    [userLocation?.latitude, userLocation?.longitude],
  );
  const { data: feed, refetch: refetchFeed, initialLoading: feedLoading } = useApiData(
    () => reviewsService.feed(1, 10).then((r) => r.data),
    seedFeed,
  );
  const { data: collections, refetch: refetchCollections, initialLoading: collectionsLoading } = useApiData(
    () => listsService.recommended(1, 12).then((r) => r.data.map(toCollection)),
    seedCollections,
  );

  // Puxar para baixo recarrega tudo que a tela mostra.
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    refetchPlaces();
    refetchFeed();
    refetchCollections();
    await refreshProfile();
    setRefreshing(false);
  }, [refetchPlaces, refetchFeed, refetchCollections, refreshProfile]);

  const trending = useMemo(
    () =>
      // Destaque só com lugares avaliados no app — sem nota não há "top".
      allPlaces
        .filter((p) => p.reviewCount > 0)
        .sort((a, b) => b.averageOverallRating - a.averageOverallRating)
        .slice(0, 5),
    [allPlaces],
  );

  const popularReviews = useMemo(() => {
    const friendIds = new Set(friends.map((f) => f.id));
    return reviews
      .filter((r) => r.userId !== user.id && !friendIds.has(r.userId))
      .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
      .slice(0, 5);
  }, [reviews, user.id]);

  const recListRef = useRef<FlatList<Place>>(null);
  const [recIndex, setRecIndex] = useState(0);
  const onRecScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const interval = HERO_CARD_WIDTH + spacing.md;
    setRecIndex(Math.round(e.nativeEvent.contentOffset.x / interval));
  };

  const heroListRef = useRef<FlatList<Place>>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const heroData = useMemo(
    () => (trending.length > 1 ? [...trending, trending[0]] : trending),
    [trending],
  );
  const onHeroScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const interval = HERO_CARD_WIDTH + spacing.md;
    const idx = Math.round(e.nativeEvent.contentOffset.x / interval);
    if (idx >= trending.length) {
      heroListRef.current?.scrollToOffset({ offset: 0, animated: false });
      setHeroIndex(0);
    } else {
      setHeroIndex(idx);
    }
  };

  // Só ordena por distância quando há posição; sem ela, mostra os mais bem
  // avaliados (em vez de uma ordem inventada).
  const nearby = useMemo(() => {
    // Vitrine: mesma regra do backend (places/showcase.ts) — vale também quando a
    // home cai na listagem geral, que não aplica o filtro.
    const candidates = allPlaces.filter(
      (p) =>
        (p.category === 'restaurant' || p.category === 'bar') &&
        (p.reviewCount > 0 || (p.sourceConfidence ?? 1) >= 0.8),
    );
    const sorted = userLocation
      ? [...candidates].sort(
          (a, b) =>
            haversineKm(userLocation, a.coordinates) - haversineKm(userLocation, b.coordinates),
        )
      : [...candidates].sort((a, b) => b.averageOverallRating - a.averageOverallRating);
    return sorted.slice(0, 4);
  }, [allPlaces, userLocation]);

  /** "Jardins & Pinheiros" — os bairros que a lista de perto está cobrindo. */
  /** Recomendados: as melhores notas da base, com volume de reviews no empate. */
  const recommended = useMemo(
    () =>
      [...allPlaces]
        .filter((p) => p.reviewCount > 0)
        .sort(
          (a, b) =>
            b.averageOverallRating - a.averageOverallRating || b.reviewCount - a.reviewCount,
        )
        .slice(0, 10),
    [allPlaces],
  );

  const nearbyAreas = useMemo(() => {
    const areas = [...new Set(nearby.map((p) => p.neighborhood).filter(Boolean))].slice(0, 2);
    return areas.join(' & ');
  }, [nearby]);

  // A marca não depende da API: fica na tela enquanto o resto carrega. A busca
  // mora na aba Explorar.
  const top = (
    <View style={styles.header}>
      <Image
        source={require('../../assets/splash-logo.png')}
        style={styles.brandLogo}
        resizeMode="contain"
        accessibilityLabel="noma"
      />
    </View>
  );

  /**
   * Saudação: o nome de quem abriu o app e a hora do dia.
   *
   * Vem logo abaixo da marca porque é o que dá contexto ao resto da tela — a
   * pergunta "onde comer hoje?" muda conforme é almoço ou noite, e a etiqueta
   * à direita deixa isso explícito sem ocupar uma linha inteira.
   */
  const greeting = (
    <View style={styles.greetingRow}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.greeting} numberOfLines={1}>
          {timeGreeting()}, {user.name.split(' ')[0]}
        </Text>
        <Text style={styles.greetingSub}>Onde vamos comer hoje?</Text>
      </View>
    </View>
  );

  /** Campo de busca com cara de campo, mas que abre a tela de busca. */
  const search = (
    <Pressable
      onPress={() => router.push('/review/search')}
      style={({ pressed }) => [styles.searchTrigger, { opacity: pressed ? 0.85 : 1 }]}
      accessibilityRole="search"
    >
      <SearchIcon size={18} color={colors.textTertiary} />
      <Text style={styles.searchText} numberOfLines={1}>
        Buscar restaurantes, bares, listas…
      </Text>
    </Pressable>
  );

  if (placesLoading || feedLoading || collectionsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingTop}>{top}</View>
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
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
        {top}
        {greeting}
        {search}

        {recommended.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Recomendados para você"
              overline="As melhores notas da comunidade"
            />
            <FlatList
              ref={recListRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              data={recommended}
              keyExtractor={(item) => item.id}
              onMomentumScrollEnd={onRecScrollEnd}
              renderItem={({ item, index }) => (
                <HeroCarouselCard place={item} position={index + 1} />
              )}
            />
            <View style={styles.dots}>
              {recommended.map((_, i) => (
                <View key={i} style={[styles.dot, i === recIndex && styles.dotActive]} />
              ))}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <SectionHeader
            title="Atividades de amigos"
            actionLabel="Ver todos"
            onActionPress={() => router.push('/friends-reviews')}
          />
          {feed.length === 0 ? (
            <EmptyState
              compact
              icon={<UsersIcon size={22} color={colors.textTertiary} />}
              title="Sem reviews de amigos"
              text="Siga outras pessoas para acompanhar o que elas estão avaliando."
            />
          ) : (
            <View style={{ gap: spacing.md }}>
              {feed.slice(0, 5).map((r) => (
                <CompactReviewCard key={r.id} review={r} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Próximos a Você"
            overline={nearbyAreas || undefined}
          />
          {nearby.length === 0 ? (
            <EmptyState
              compact
              icon={<MapPinIcon size={22} color={colors.textTertiary} />}
              title="Nada por perto ainda"
              text="Assim que houver lugares na sua região, eles aparecem aqui."
            />
          ) : (
            <View style={{ gap: spacing.md }}>
              {nearby.map((p) => (
                <PlaceRow key={p.id} place={p} showFriends />
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Listas em alta"
          />
          {collections.length === 0 ? (
            <EmptyState
              compact
              icon={<ListIcon size={22} color={colors.textTertiary} />}
              title="Nenhuma lista por enquanto"
              text="As listas recomendadas aparecem aqui assim que forem publicadas."
            />
          ) : (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={collections}
              keyExtractor={(item) => item.id}
              ItemSeparatorComponent={() => <View style={{ width: spacing.lg }} />}
              contentContainerStyle={{ paddingRight: spacing.xl }}
              renderItem={({ item }) => <CollectionCard collection={item} />}
            />
          )}
        </View>

        {popularReviews.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Reviews populares" overline="O que a comunidade mais curtiu" />
            <View style={{ gap: spacing.md }}>
              {popularReviews.map((r) => (
                <CompactReviewCard key={r.id} review={r} />
              ))}
            </View>
          </View>
        )}

        {trending.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Lugares Mais Visitados"
              overline="Mais frequentados pela comunidade este mês"
            />
            <FlatList
              ref={heroListRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              data={trending}
              keyExtractor={(item) => item.id}
              onMomentumScrollEnd={onHeroScrollEnd}
              renderItem={({ item, index }) => (
                <HeroCarouselCard place={item} position={index + 1} />
              )}
            />
            <View style={styles.dots}>
              {trending.map((_, i) => (
                <View key={i} style={[styles.dot, i === heroIndex && styles.dotActive]} />
              ))}
            </View>

            <Pressable
              onPress={() => router.push('/ranking')}
              style={({ pressed }) => [styles.rankingCta, { opacity: pressed ? 0.92 : 1 }]}
            >
              <TrophyIcon size={18} color={colors.bordeaux ?? colors.accent} />
              <Text style={styles.rankingTitle}>Ver ranking completo</Text>
              <ChevronRightIcon size={16} color={colors.bordeaux ?? colors.accent} />
            </Pressable>
          </View>
        )}

        <View style={{ height: spacing['3xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  // ---- carrossel de recomendados ----

  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPaddingH,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  searchText: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors.textTertiary,
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    marginBottom: spacing.lg,
  },
  greeting: {
    ...typography['display-hero'],
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.5,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  greetingSub: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
    marginTop: 2,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  loadingTop: {
    paddingHorizontal: layout.screenPaddingH,
  },
  header: {
    paddingTop: spacing.md,
    marginBottom: spacing.lg,
  },
  // Mesmo arquivo do splash (wordmark branco com fundo transparente), tingido
  // com a cor do texto — escuro no tema claro, claro no escuro.
  brandLogo: {
    height: 40,
    aspectRatio: 920 / 258,
    alignSelf: 'center',
    tintColor: colors.textPrimary,
  },
  section: {
    marginTop: spacing['3xl'],
  },
  heroHeader: {
    marginBottom: spacing.lg,
  },
  heroOverline: {
    ...typography.overline,
    color: colors.accent,
    marginBottom: 4,
  },
  heroTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  heroCard: {
    width: '100%',
    height: 280,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
    heroOverlay: {
      ...StyleSheet.absoluteFill,
  },
  heroBadge: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadgeText: {
    ...typography.h3,
    fontSize: 18,
    color: colors.textInverse,
    fontFamily: undefined,
  },
  heroContent: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  heroRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: 'rgba(20,19,16,0.6)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#F2ECDF',
    opacity: 0.7,
  },
  heroPrice: {
    ...typography.bodySmall,
    color: '#F2ECDF',
    fontWeight: '400',
  },
  heroName: {
    ...typography.display,
    fontSize: 30,
    color: '#F2ECDF',
  },
  heroMeta: {
    ...typography.bodySmall,
    color: '#F2ECDF',
    opacity: 0.85,
    marginTop: 2,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.accent,
  },
  rankingCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  rankingIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(247,244,236,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankingTitle: {
    ...typography['body-lg'],
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  rankingSubtitle: {
    ...typography.caption,
    color: colors.textInverse,
    opacity: 0.7,
    marginTop: 2,
  },
}));
