import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import SearchBar from '@/components/SearchBar';
import { EmptyState } from '@/components/EmptyState';
import { CheckIcon, CloseIcon, PlusIcon, SearchIcon, StarIcon } from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { getPlaceById, places as seedPlaces } from '@/data/places';
import { placesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { Place } from '@/types';
import { PlaceImage } from '@/components/RestaurantImage';

/** A seção de favoritos do perfil tem quatro espaços (o backend impõe o mesmo). */
const MAX_FAVORITES = 4;

/**
 * Edição dos favoritos: os quatro espaços no topo (com remover em cada um) e,
 * embaixo, a busca para preencher os vazios.
 */
export default function FavoritesScreen() {
  const { user, toggleFavorite } = useApp();
  const [query, setQuery] = useState('');
  const { data: places , initialLoading: placesLoading } = useApiData(
    () => placesService.list({ limit: 100 }).then((r) => r.data),
    seedPlaces,
  );

  const favorites = useMemo(
    () =>
      user.favoritePlaces
        .slice(0, MAX_FAVORITES)
        .map((id) => places.find((p) => p.id === id) ?? getPlaceById(id))
        .filter((p): p is Place => !!p),
    [user.favoritePlaces, places],
  );
  const isFull = user.favoritePlaces.length >= MAX_FAVORITES;

  // Sem termo, mostra algumas sugestões para não abrir a tela vazia.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return places.slice(0, 10);
    return places
      .filter(
        (p) => p.name.toLowerCase().includes(q) || p.neighborhood.toLowerCase().includes(q),
      )
      .slice(0, 30);
  }, [query, places]);

  if (placesLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title="Favoritos" />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Favoritos" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>
          {user.favoritePlaces.length}/{MAX_FAVORITES} escolhidos
        </Text>
        <View style={styles.slots}>
          {Array.from({ length: MAX_FAVORITES }, (_, i) => {
            const place = favorites[i];
            if (!place) {
              return (
                <View key={`empty-${i}`} style={[styles.slot, styles.slotEmpty]}>
                  <View style={styles.slotCenter}>
                    <PlusIcon size={20} color={colors.textTertiary} />
                    <Text style={styles.slotEmptyText}>Vazio</Text>
                  </View>
                </View>
              );
            }
            return (
              <View key={place.id} style={styles.slot}>
                <PlaceImage place={place} style={styles.slotImage} />
                <View style={styles.slotShade} />
                <View style={styles.slotCaption}>
                  <Text style={styles.slotName} numberOfLines={2}>{place.name}</Text>
                </View>
                <Pressable
                  onPress={() => toggleFavorite(place.id)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.slotRemove, { opacity: pressed ? 0.7 : 1 }]}
                  accessibilityLabel={`Remover ${place.name} dos favoritos`}
                >
                  <CloseIcon size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Adicionar lugar</Text>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar bar ou restaurante"
          onClear={() => setQuery('')}
        />
        {isFull && (
          <Text style={styles.hint}>
            Você já tem {MAX_FAVORITES} favoritos. Remova um para adicionar outro.
          </Text>
        )}

        <Text style={styles.count}>{query.trim() ? 'Resultados' : 'Sugestões'}</Text>
        {results.length === 0 ? (
          <EmptyState
            compact
            style={styles.emptyState}
            icon={<SearchIcon size={22} color={colors.textTertiary} />}
            title="Nenhum lugar encontrado"
            text="Tente outro nome ou bairro."
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {results.map((p) => {
              const favorite = user.favoritePlaces.includes(p.id);
              const disabled = !favorite && isFull;
              return (
                <View key={p.id} style={styles.row}>
                  <PlaceImage place={p} style={styles.rowImage} />
                  <View style={styles.rowBody}>
                    <Text style={styles.rowName} numberOfLines={1}>{p.name}</Text>
                    <View style={styles.rowMeta}>
                      {p.reviewCount > 0 ? (
                        <>
                                              <StarIcon size={11} color={colors.star} />
                                              <Text style={styles.rowRating}>{p.averageOverallRating.toFixed(1)}</Text>
                        </>
                      ) : (
                        <Text style={styles.rowRating}>Sem avaliações</Text>
                      )}
                      <Text style={styles.rowMetaText} numberOfLines={1}>· {p.neighborhood}</Text>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => toggleFavorite(p.id)}
                    disabled={disabled}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.addBtn,
                      favorite && styles.addBtnActive,
                      { opacity: disabled ? 0.35 : pressed ? 0.7 : 1 },
                    ]}
                    accessibilityLabel={
                      favorite ? `Remover ${p.name} dos favoritos` : `Adicionar ${p.name} aos favoritos`
                    }
                  >
                    {favorite ? (
                      <CheckIcon size={14} color="#FFFFFF" />
                    ) : (
                      <PlusIcon size={14} color={colors.bordeaux ?? colors.accent} />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },
  kicker: {
    ...typography.overline,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  slots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing['2xl'],
  },
  // Sem padding no espaço: com padding, a foto absoluta com width/height em %
  // era medida pela área interna e ficava deslocada. Legenda e conteúdo do
  // vazio têm posicionamento próprio.
  slot: {
    width: '48.5%',
    aspectRatio: 1.2,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  slotEmpty: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong ?? colors.border,
    backgroundColor: 'transparent',
  },
  slotCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  slotEmptyText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  slotImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  slotCaption: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
  },
  slotShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(20,16,14,0.38)',
  },
  slotName: {
    ...typography['headline-md'],
    fontSize: 16,
    lineHeight: 20,
    color: '#FFFFFF',
  },
  slotRemove: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,16,14,0.6)',
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.bordeaux ?? colors.accent,
    marginTop: spacing.sm,
  },
  count: {
    ...typography.overline,
    color: colors.textTertiary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyState: {
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  rowImage: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowName: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rowRating: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  rowMetaText: {
    ...typography['meta-data'],
    color: colors.textSecondary,
    flexShrink: 1,
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.bordeaux ?? colors.accent,
  },
  addBtnActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
}));
