import React, { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  RefreshControl,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPinIcon, UsersIcon } from '@/components/icons/Icons';
import { ScreenLoader } from '@/components/ScreenLoader';
import {
  GlassSurface,
  GoogleAttribution,
  NomaEmptyState,
  NomaFriendActivityCard,
  NomaHighlightCard,
  NomaRankingRow,
  NomaSearchTrigger,
  NomaSectionHeader,
  NomaTrendingListCard,
  NomaVenueListCard,
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
  useReducedMotion,
} from '@/design-system';
import {
  listsService,
  mapService,
  placesService,
  reviewsService,
  statsService,
  type RecommendedList,
} from '@/api';
import { useApiData } from '@/api/useApiData';
import { collections as seedCollections } from '@/data/collections';
import { places as seedPlaces } from '@/data/places';
import { registerUsers } from '@/data/runtime';
import { friends } from '@/data/users';
import { scorePlaces } from '@/features/recommendations/score';
import { userStats as seedStats } from '@/data/stats';
import { cuisineLabel } from '@/utils/format';
import { useApp } from '@/store/AppContext';
import { useDistanceKm, useUserLocation } from '@/store/location';
import type { Collection, Place } from '@/types';
import { haversineKm } from '@/utils/geo';

const SCREEN_WIDTH = Dimensions.get('window').width;
const HERO_WIDTH = SCREEN_WIDTH - layout.screenPaddingH * 2;
const HERO_GAP = spacing.md;

/** Altura do cabeçalho de vidro, sem a safe area. */
const HEADER_HEIGHT = 56;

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

/** "Bom dia" / "Boa tarde" / "Boa noite", pela hora do aparelho. */
function timeGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/**
 * Início.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * A ORDEM DAS SEÇÕES É A DO §9.1, E NÃO É ARBITRÁRIA:
 *
 *   1. Destaques da semana      editorial, fotografia grande
 *   2. Atividade dos amigos     o que o Letterboxd ensina — a espinha dorsal
 *   3. Próximos a você          a pergunta prática
 *   4. Lugares mais visitados   o que a cidade está fazendo
 *   5. Listas em alta           curadoria
 *
 * SEM STORIES. O §8 e o §14 dizem duas vezes: "Stories no estilo Instagram:
 * não implementar na Home."
 * ──────────────────────────────────────────────────────────────────────────
 *
 * A atividade dos amigos sobe para a segunda posição e ganha o card cheio
 * (foto, nota individual, curtir e salvar). Antes era a terceira seção com
 * uma linha compacta — era o conteúdo mais social do app tratado como
 * rodapé.
 */
export default function HomeScreen() {
  const { reviews, user, refreshProfile, saved } = useApp();
  const insets = useSafeAreaInsets();
  const userLocation = useUserLocation();

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  // O cabeçalho só vira vidro depois que algo passa por baixo dele. Parado
  // no topo, vidro sobre o canvas é um retângulo levemente diferente sem
  // motivo — o material precisa de conteúdo atrás para fazer sentido.
  //
  // Com Reduce Motion o vidro fica sempre ligado: a transição é que incomoda,
  // não o material. Esconder o cabeçalho seria tirar função, não movimento.
  const reduced = useReducedMotion();
  const headerStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : Math.min(1, Math.max(0, scrollY.value / 40)),
  }));

  const seedFeed = useMemo(() => {
    const friendIds = friends.map((f) => f.id);
    return reviews
      .filter((r) => friendIds.includes(r.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [reviews]);

  const {
    data: allPlaces,
    refetch: refetchPlaces,
    initialLoading: placesLoading,
  } = useApiData(
    () =>
      userLocation
        ? mapService.places({ ...userLocation, radius: 8, limit: 100 })
        : placesService.list({ limit: 100, withPhotos: true }).then((r) => r.data),
    seedPlaces,
    [userLocation?.latitude, userLocation?.longitude],
  );

  const {
    data: feed,
    refetch: refetchFeed,
    initialLoading: feedLoading,
  } = useApiData(() => reviewsService.feed(1, 10).then((r) => r.data), seedFeed);

  const {
    data: collections,
    refetch: refetchCollections,
    initialLoading: collectionsLoading,
  } = useApiData(
    () => listsService.recommended(1, 12).then((r) => r.data.map(toCollection)),
    seedCollections,
  );

  // Usado pela recomendação: não se sugere o que a pessoa já guardou.
  const savedIds = useMemo(() => new Set(saved.map((s) => s.placeId)), [saved]);

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    refetchPlaces();
    refetchFeed();
    refetchCollections();
    await refreshProfile();
    setRefreshing(false);
  }, [refetchPlaces, refetchFeed, refetchCollections, refreshProfile]);

  /*
   * Recomendações.
   *
   * Roda no cliente sobre os lugares que a tela já carregou. O módulo é
   * puro e não sabe que está no app — quando o catálogo crescer, a mesma
   * função vira uma consulta ordenada no backend e esta chamada some.
   */
  const { data: myStats } = useApiData(() => statsService.me(), seedStats);

  const reviewedPlaceIds = useMemo(
    () => new Set(reviews.filter((r) => r.userId === user.id).map((r) => r.placeId)),
    [reviews, user.id],
  );

  const recommended = useMemo(
    () =>
      scorePlaces(
        allPlaces,
        {
          stats: myStats,
          location: userLocation,
          reviewedPlaceIds,
          savedPlaceIds: savedIds,
        },
        cuisineLabel,
      ).slice(0, 5),
    [allPlaces, myStats, userLocation, reviewedPlaceIds, savedIds],
  );

  /** Destaques: as melhores notas da base, com volume de reviews no empate. */
  const highlights = useMemo(
    () =>
      [...allPlaces]
        .filter((p) => p.reviewCount > 0)
        .sort(
          (a, b) =>
            b.averageOverallRating - a.averageOverallRating || b.reviewCount - a.reviewCount,
        )
        .slice(0, 8),
    [allPlaces],
  );

  /** Mais visitados. Ver a nota sobre `countUnit` no JSX. */
  const mostVisited = useMemo(
    () =>
      [...allPlaces]
        .filter((p) => p.reviewCount > 0)
        .sort((a, b) => b.totalVisits - a.totalVisits)
        .slice(0, 5),
    [allPlaces],
  );

  const nearby = useMemo(() => {
    // Mesma regra da vitrine do backend (places/showcase.ts) — vale também
    // quando a home cai na listagem geral, que não aplica o filtro.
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

  const nearbyAreas = useMemo(
    () => [...new Set(nearby.map((p) => p.neighborhood).filter(Boolean))].slice(0, 2).join(' & '),
    [nearby],
  );

  const [heroIndex, setHeroIndex] = useState(0);
  const onHeroScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setHeroIndex(Math.round(e.nativeEvent.contentOffset.x / (HERO_WIDTH + HERO_GAP)));
  };

  if (placesLoading || feedLoading || collectionsLoading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + HEADER_HEIGHT + spacing.md,
            paddingBottom: layout.navBarHeight + insets.bottom + spacing['4xl'],
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            /*
             * Sem isto o indicador nativo nasce no topo absoluto da
             * ScrollView — bem onde o cabeçalho de vidro fica, sobreposto
             * por cima dela. O cabeçalho é um `View` irmão, posicionado
             * depois no JSX, então pinta por cima: o spinner girava
             * escondido atrás dele, e quem arrastava via só a tela parada.
             *
             * O deslocamento empurra o indicador para a folga logo abaixo
             * do cabeçalho — o mesmo respiro que já existe antes do
             * primeiro conteúdo (`spacing.md` do `paddingTop` abaixo).
             */
            progressViewOffset={insets.top + HEADER_HEIGHT}
            tintColor={theme.accent.ink}
            colors={[theme.accent.ink]}
          />
        }
      >
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle} numberOfLines={2}>
            {timeGreeting()}, {user.name.split(' ')[0]}
          </Text>
          <Text style={styles.greetingSub}>Onde vamos comer hoje?</Text>
        </View>

        <NomaSearchTrigger
          onPress={() => router.push('/review/search')}
          label="Buscar restaurantes, bares, listas"
          style={styles.search}
        />

        {/* 1 — Destaques da semana */}
        {highlights.length > 0 && (
          <View style={styles.section}>
            <NomaSectionHeader
              title="Destaques da semana"
              subtitle="As melhores notas da comunidade"
            />
            <FlatList
              horizontal
              data={highlights}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              snapToInterval={HERO_WIDTH + HERO_GAP}
              decelerationRate="fast"
              onMomentumScrollEnd={onHeroScrollEnd}
              contentContainerStyle={styles.carousel}
              ItemSeparatorComponent={() => <View style={{ width: HERO_GAP }} />}
              renderItem={({ item, index }) => (
                <NomaHighlightCard
                  place={item}
                  width={HERO_WIDTH}
                  eyebrow={index === 0 ? 'Destaque da semana' : undefined}
                  onPress={() => router.push(`/place/${item.id}`)}
                />
              )}
            />
            <View style={styles.dots}>
              {highlights.map((p, i) => (
                <View key={p.id} style={[styles.dot, i === heroIndex && styles.dotActive]} />
              ))}
            </View>
          </View>
        )}

        {/* Para você — recomendação com o motivo à mostra */}
        {recommended.length > 0 && (
          <View style={styles.section}>
            <NomaSectionHeader
              title="Para você"
              subtitle="Pelo que seus amigos foram e pelo que você avalia"
            />
            <View style={styles.stack}>
              {recommended.map(({ item, reasons }) => (
                <RecommendedRow key={item.id} place={item} reason={reasons[0]?.label} />
              ))}
            </View>
          </View>
        )}

        {/* 2 — Atividade dos amigos */}
        <View style={styles.section}>
          <NomaSectionHeader
            title="Seus amigos"
            subtitle="O que eles avaliaram"
            actionLabel="Ver tudo"
            onActionPress={() => router.push('/friends-reviews')}
          />
          {feed.length === 0 ? (
            <NomaEmptyState
              compact
              icon={(c, s) => <UsersIcon size={s} color={c} />}
              title="Sem avaliações de amigos"
              text="Siga outras pessoas para acompanhar o que elas estão descobrindo."
            />
          ) : (
            <View style={styles.stack}>
              {feed.slice(0, 4).map((r) => (
                <NomaFriendActivityCard
                  key={r.id}
                  review={r}
                  onPress={() => router.push(`/review/${r.id}`)}
                  onPressUser={() => r.user && router.push(`/user/${r.user.id}`)}
                  onPressPlace={() => r.place && router.push(`/place/${r.place.id}`)}
                />
              ))}
            </View>
          )}
        </View>

        {/* 3 — Próximos a você */}
        <View style={styles.section}>
          <NomaSectionHeader
            title="Próximos a você"
            subtitle={nearbyAreas || undefined}
            actionLabel="Mapa"
            onActionPress={() => router.push('/explore')}
          />
          {nearby.length === 0 ? (
            <NomaEmptyState
              compact
              icon={(c, s) => <MapPinIcon size={s} color={c} />}
              title="Nada por perto ainda"
              text="Assim que houver lugares na sua região, eles aparecem aqui."
            />
          ) : (
            <View style={styles.stack}>
              {nearby.map((p) => (
                <NearbyRow key={p.id} place={p} />
              ))}
            </View>
          )}

          {/* Só quando há foto do Google de fato na tela. Creditar o Google
              numa lista que só mostra foto própria seria afirmar algo falso —
              e omitir quando há é descumprir as políticas da Places API. */}
          {nearby.some((p) => p.googlePhoto) && <GoogleAttribution />}
        </View>

        {/* 4 — Lugares mais visitados */}
        {mostVisited.length > 0 && (
          <View style={styles.section}>
            <NomaSectionHeader
              title="Mais visitados"
              subtitle="O que a cidade está frequentando"
              actionLabel="Ranking"
              onActionPress={() => router.push('/ranking')}
            />
            <View style={styles.card}>
              {mostVisited.map((p, i) => (
                <NomaRankingRow
                  key={p.id}
                  place={p}
                  position={i + 1}
                  visitorCount={p.totalVisits}
                  // `totalVisits` agora é gente distinta, como o §9 pede —
                  // `recomputePlaceAggregates` conta `userId` único. Antes a
                  // coluna nunca era escrita e valia zero em todo o catálogo.
                  countUnit="people"
                  scope="community"
                  onPress={() => router.push(`/place/${p.id}`)}
                />
              ))}
            </View>
          </View>
        )}

        {/* 5 — Listas em alta */}
        {collections.length > 0 && (
          <View style={styles.section}>
            <NomaSectionHeader
              title="Listas em alta"
              subtitle="Curadoria da comunidade"
              actionLabel="Criar lista"
              onActionPress={() => router.push('/list/new')}
            />
            <View style={styles.stack}>
              {collections.slice(0, 4).map((c) => (
                <NomaTrendingListCard
                  key={c.id}
                  title={c.title}
                  coverImage={c.coverImage || undefined}
                  placeCount={c.placeIds.length}
                  savedCount={c.likes}
                  onPress={() => router.push(`/collection/${c.id}`)}
                />
              ))}
            </View>
          </View>
        )}
      </Animated.ScrollView>

      {/* Cabeçalho de vidro: a marca fica sempre visível, e o material só
          aparece quando há conteúdo passando por baixo. */}
      <View style={[styles.header, { height: insets.top + HEADER_HEIGHT }]} pointerEvents="box-none">
        <Animated.View style={[styles.headerGlass, headerStyle]} pointerEvents="none">
          <GlassSurface radius={0} highlight={false} border={false} style={styles.headerFill} />
        </Animated.View>
        <View style={[styles.headerRow, { paddingTop: insets.top }]}>
          <Text style={styles.brand}>noma</Text>
        </View>
      </View>
    </View>
  );
}

/** Linha recomendada: igual à de "Próximos", com o motivo em cima. */
function RecommendedRow({ place, reason }: { place: Place; reason?: string }) {
  const distanceKm = useDistanceKm(place.coordinates);
  return (
    <NomaVenueListCard
      place={place}
      distanceKm={distanceKm}
      reason={reason}
      onPress={() => router.push(`/place/${place.id}`)}
    />
  );
}

/**
 * Linha de "Próximos a você". Existe para poder chamar `useDistanceKm`.
 *
 * Sem marcador de salvar: a Home é para percorrer, e um botão por card
 * convidava a decidir antes de abrir o lugar. Salvar mora na página do
 * lugar e nos Salvos.
 */
function NearbyRow({ place }: { place: Place }) {
  const distanceKm = useDistanceKm(place.coordinates);
  return (
    <NomaVenueListCard
      place={place}
      distanceKm={distanceKm}
      onPress={() => router.push(`/place/${place.id}`)}
    />
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },

  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  headerGlass: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  headerFill: {
    flex: 1,
  },
  headerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingH,
  },
  brand: {
    ...typography.h2,
    // A marca é em caixa baixa (§2). Fraunces 600 no tamanho de seção.
    color: t.accent.ink,
  },

  greeting: {
    marginBottom: spacing.lg,
  },
  greetingTitle: {
    ...typography.h1,
    color: t.text.primary,
  },
  greetingSub: {
    ...typography.bodyLg,
    color: t.text.secondary,
    marginTop: 2,
  },
  search: {
    marginBottom: spacing['3xl'],
  },

  section: {
    marginBottom: spacing['3xl'],
  },
  stack: {
    gap: spacing.md,
  },
  card: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },

  carousel: {
    // O último card precisa de respiro à direita, senão encosta na borda do
    // scroll quando o carrossel chega ao fim.
    paddingRight: spacing.xs,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: t.border.strong,
  },
  dotActive: {
    backgroundColor: t.accent.ink,
    width: 16,
  },
}));
