import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import { FriendsVisited } from '@/components/FriendsVisited';
import { EmptyState } from '@/components/EmptyState';
import {
  ChevronRightIcon,
  ListIcon,
  MapPinIcon,
  GlobeIcon,
  SearchIcon,
  StarIcon,
  UserIcon,
} from '@/components/icons/Icons';
import { Avatar } from '@/components/Avatar';
import SearchBar from '@/components/SearchBar';
import { places as seedPlaces } from '@/data/places';
import { categoryLabel, formatDistance } from '@/utils/format';
import { getUserLocation, useUserLocation } from '@/store/location';
import { haversineKm } from '@/utils/geo';
import { listsService, placesService, usePlaceSearch } from '@/api';
import type { ExternalSuggestion, PlaceSearchState } from '@/api';
import { RestaurantImage } from '@/components/RestaurantImage';
import type { RecommendedList } from '@/api/services/listsService';
import { profileService } from '@/api/services/profileService';
import { listCoverImage } from '@/data/lists';
import { User } from '@/types';
import { pushPickedPlace } from '@/store/placePicker';
import { useToast } from '@/store/ToastContext';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { PlaceImage } from '@/components/RestaurantImage';
import { PlaceRow } from '@/components/PlaceRow';

type SearchTab = 'places' | 'users' | 'lists';

const SEARCH_TABS: { id: SearchTab; label: string }[] = [
  { id: 'places', label: 'Lugares' },
  { id: 'users', label: 'Usuários' },
  { id: 'lists', label: 'Listas' },
];

export default function ReviewSearchScreen() {
  /**
   * `mode=review` — vem do "+" → "Avaliar lugar": abre direto o formulário.
   * `mode=picker` — vem de "Criar lista": cada toque adiciona o lugar à lista
   * em construção e volta para a tela anterior.
   */
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const reviewMode = mode === 'review';
  const pickerMode = mode === 'picker';
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<SearchTab>('places');
  const userLocation = useUserLocation();
  const toast = useToast();
  /*
   * Busca de lugares em duas camadas (veja `usePlaceSearch`):
   *  - o catálogo da noma responde a cada tecla, de graça;
   *  - o Google só entra quando a pessoa toca em "Ver mais lugares".
   * Com a busca vazia a tela mostra uma vitrine do próprio catálogo, que é
   * também o que o produto quer mostrar: lugares que já têm vida aqui dentro.
   */
  const { data: showcase, initialLoading: placesLoading } = useApiData(
    () => placesService.list({ limit: 40 }).then((r) => r.data),
    seedPlaces,
  );
  const search = usePlaceSearch(query, {
    latitude: userLocation?.latitude,
    longitude: userLocation?.longitude,
  });

  const searching = query.trim().length >= 2;
  const results = searching ? search.places : showcase;

  // As abas só existem na busca geral (a da home). Nos modos de avaliar e de
  // montar lista a tela continua sendo só de lugares.
  const showTabs = !reviewMode && !pickerMode;

  // Usuários e listas vêm do backend, com debounce para não disparar a cada tecla.
  const [remote, setRemote] = useState<{ users: User[]; lists: RecommendedList[]; loading: boolean }>(
    { users: [], lists: [], loading: false },
  );
  useEffect(() => {
    if (tab === 'places') return;
    const q = query.trim();
    if (!q) {
      setRemote({ users: [], lists: [], loading: false });
      return;
    }
    setRemote((r) => ({ ...r, loading: true }));
    let active = true;
    const timer = setTimeout(() => {
      const request =
        tab === 'users'
          ? profileService.search(q).then((res) => ({ users: res.data, lists: [] as RecommendedList[] }))
          : listsService.search(q).then((res) => ({ users: [] as User[], lists: res.data }));
      request
        .then((next) => {
          if (active) setRemote({ ...next, loading: false });
        })
        .catch(() => {
          if (active) setRemote({ users: [], lists: [], loading: false });
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [tab, query]);

  const select = (placeId: string) => {
    if (pickerMode) {
      pushPickedPlace(placeId);
      toast.showSuccess('Lugar adicionado à lista');
      router.back();
      return;
    }
    if (reviewMode) {
      router.push({ pathname: '/review/new', params: { placeId } });
      return;
    }
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  };

  /**
   * Escolher um lugar do Google: o backend cria (ou reaproveita) o lugar na
   * noma e a tela segue o fluxo normal. A pessoa nunca digita endereço nem
   * coordenada — e na próxima busca esse lugar já vem do catálogo.
   */
  const selectExternal = async (suggestion: ExternalSuggestion) => {
    if (suggestion.placeId) {
      select(suggestion.placeId);
      return;
    }
    const place = await search.selectExternal(suggestion);
    if (place) select(place.id);
    else toast.showError('Não foi possível adicionar esse lugar. Tente de novo.');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        showBack
        title={pickerMode ? 'Adicionar lugar' : reviewMode ? 'Avaliar lugar' : 'Buscar'}
      />

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={
            tab === 'users'
              ? 'Buscar por @ ou nome'
              : tab === 'lists'
                ? 'Buscar listas'
                : 'Buscar bar ou restaurante'
          }
          autoFocus
          onClear={() => setQuery('')}
        />
      </View>

      {showTabs && (
        <View style={styles.tabs}>
          {SEARCH_TABS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[styles.tab, tab === t.id && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, tab === t.id && styles.tabLabelActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {tab === 'places' && (placesLoading || (searching && search.loading && results.length === 0) ? (
          <ScreenLoader style={styles.inlineLoader} />
        ) : results.length === 0 && !search.externalRequested ? (
          <>
            <EmptyState
              icon={<SearchIcon size={26} color={colors.textTertiary} />}
              title="Nenhum lugar encontrado"
              text="Tente outro nome, bairro ou endereço — ou procure fora do catálogo."
            />
            <ExternalSearchButton search={search} query={query} />
          </>
        ) : (
        <>
        {results.length > 0 && (
          <Text style={styles.count}>
            {results.length} {results.length === 1 ? 'lugar' : 'lugares'}
          </Text>
        )}
        <View style={{ gap: spacing.sm }}>
          {results.map((p) => (
            <PlaceRow key={p.id} place={p} onPress={() => select(p.id)} showFriends />
          ))}
        </View>

        {/* O Google entra aqui — e só aqui, por toque explícito. */}
        {searching && <ExternalSearchButton search={search} query={query} />}
        {search.externalRequested && (
          <ExternalResults search={search} onSelect={selectExternal} />
        )}
        </>
        ))}

        {tab === 'users' &&
          (remote.loading ? (
            <ScreenLoader style={styles.inlineLoader} />
          ) : remote.users.length === 0 ? (
            <EmptyState
              icon={<UserIcon size={26} color={colors.textTertiary} />}
              title={query.trim() ? 'Nenhum usuário encontrado' : 'Buscar usuários'}
              text={query.trim() ? 'Confira o @ e tente de novo.' : 'Digite o @ ou o nome de alguém.'}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {remote.users.map((u) => (
                <Pressable
                  key={u.id}
                  onPress={() => router.push(`/user/${u.id}`)}
                  style={({ pressed }) => [styles.resultRow, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <Avatar uri={u.avatar} size={44} bordered />
                  <View style={styles.body}>
                    <Text style={styles.name} numberOfLines={1}>@{u.username}</Text>
                    {!!u.city && <Text style={styles.meta} numberOfLines={1}>{u.city}</Text>}
                  </View>
                  <ChevronRightIcon size={16} color={colors.textTertiary} />
                </Pressable>
              ))}
            </View>
          ))}

        {tab === 'lists' &&
          (remote.loading ? (
            <ScreenLoader style={styles.inlineLoader} />
          ) : remote.lists.length === 0 ? (
            <EmptyState
              icon={<ListIcon size={26} color={colors.textTertiary} />}
              title={query.trim() ? 'Nenhuma lista encontrada' : 'Buscar listas'}
              text={query.trim() ? 'Tente outro título.' : 'Digite o nome de uma lista.'}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {remote.lists.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => router.push(`/collection/${l.id}`)}
                  style={({ pressed }) => [styles.resultRow, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <Image source={{ uri: listCoverImage(l) }} style={styles.listCover} />
                  <View style={styles.body}>
                    <Text style={styles.name} numberOfLines={1}>{l.title}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {l.placeIds.length} {l.placeIds.length === 1 ? 'lugar' : 'lugares'}
                      {l.creator ? ` · por @${l.creator.username}` : ''}
                    </Text>
                  </View>
                  <ChevronRightIcon size={16} color={colors.textTertiary} />
                </Pressable>
              ))}
            </View>
          ))}

        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * A única porta da tela para o Google. Fica depois dos resultados da noma, de
 * propósito: o catálogo próprio é o que o produto quer mostrar, e cada toque
 * aqui é uma chamada paga de Autocomplete.
 */
function ExternalSearchButton({
  search,
  query,
}: {
  search: PlaceSearchState;
  query: string;
}) {
  // Sem chave configurada, ou com termo curto demais, o botão nem aparece.
  if (!search.externalAvailable || search.externalRequested) return null;
  if (query.trim().length < 3) return null;

  return (
    <Pressable
      onPress={search.requestExternal}
      style={({ pressed }) => [styles.moreRow, { opacity: pressed ? 0.8 : 1 }]}
    >
      <GlobeIcon size={16} color={colors.textSecondary} />
      <Text style={styles.moreLabel}>Ver mais lugares</Text>
      <ChevronRightIcon size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

/**
 * Candidatos que ainda não existem na noma. Mostram nome, onde ficam e foto —
 * nada de nota do Google: nota, aqui, é sempre nota da noma.
 */
function ExternalResults({
  search,
  onSelect,
}: {
  search: PlaceSearchState;
  onSelect: (suggestion: ExternalSuggestion) => void;
}) {
  return (
    <View style={styles.externalBlock}>
      <Text style={styles.externalTitle}>Outros lugares</Text>

      {search.externalLoading && search.external.length === 0 && (
        <ScreenLoader style={styles.inlineLoader} />
      )}
      {!search.externalLoading && search.external.length === 0 && (
        <Text style={styles.externalEmpty}>Nenhum outro lugar encontrado.</Text>
      )}

      <View style={{ gap: spacing.sm }}>
        {search.external.map((suggestion) => (
          <Pressable
            key={suggestion.externalId}
            onPress={() => onSelect(suggestion)}
            disabled={search.resolvingId !== null}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.85 : 1 }]}
          >
            <RestaurantImage
              uri={suggestion.coverImage}
              name={suggestion.name}
              style={styles.image}
            />
            <View style={styles.body}>
              <Text style={styles.name} numberOfLines={1}>{suggestion.name}</Text>
              {!!suggestion.secondaryText && (
                <Text style={styles.meta} numberOfLines={1}>{suggestion.secondaryText}</Text>
              )}
              <Text style={styles.externalHint}>Ainda sem avaliações na noma</Text>
            </View>
            {search.resolvingId === suggestion.externalId ? (
              <ActivityIndicator size="small" color={colors.textTertiary} />
            ) : (
              <ChevronRightIcon size={16} color={colors.textTertiary} />
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = themed((colors) => ({
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 0.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  moreLabel: {
    ...typography['body-lg'],
    fontWeight: '400',
    color: colors.textPrimary,
    flex: 1,
  },
  externalBlock: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  externalTitle: {
    ...typography['label-caps'],
    color: colors.textTertiary,
  },
  externalEmpty: {
    ...typography['body-md'],
    color: colors.textTertiary,
    paddingVertical: spacing.sm,
  },
  externalHint: {
    ...typography['meta-data'],
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 2,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Breathing room around the search field — same rhythm as the Explore tab.
  searchWrap: {
    marginHorizontal: layout.screenPaddingH,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  // Mesmo segmented control da tela de Salvos.
  tabs: {
    flexDirection: 'row',
    gap: 4,
    marginHorizontal: layout.screenPaddingH,
    marginBottom: spacing.md,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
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
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  listCover: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  // Dentro do ScrollView não há altura para centralizar com flex.
  inlineLoader: {
    minHeight: 320,
  },
  count: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  body: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  friendsSpacing: {
    marginTop: 4,
  },
  name: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: 2,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  // Same treatment as the rating in "Seus reviews" (CompactReviewCard).
  ratingText: {
    ...typography['meta-data'],
    color: colors['charcoal-ink'] || colors.textPrimary,
    fontSize: 12,
  },
  distance: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  distanceText: {
    ...typography.caption,
    color: colors.textTertiary,
    flex: 1,
  },
}));
