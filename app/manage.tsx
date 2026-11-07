import React, { useMemo } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ListCover } from '@/components/ListCover';
import { useApp } from '@/store/AppContext';
import { getPlaceById } from '@/data/places';
import { categoryLabel, cuisineLabel, formatCurrency } from '@/utils/format';
import { StarIcon, TrashIcon, ListIcon, HeartFilledIcon } from '@/components/icons/Icons';
import { PlaceImage } from '@/components/RestaurantImage';

export default function ManageScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { user, lists, removeList, toggleFavorite } = useApp();

  const favoritePlacesData = useMemo(
    () => user.favoritePlaces.map(getPlaceById).filter(Boolean) as Array<NonNullable<ReturnType<typeof getPlaceById>>>,
    [user.favoritePlaces],
  );

  const myLists = useMemo(() => lists.filter((list) => list.userId === user.id), [lists, user.id]);

  const handleRemoveFavorite = (placeId: string) => {
    Alert.alert('Remover favorito', 'Deseja remover este lugar dos seus favoritos?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => toggleFavorite(placeId) },
    ]);
  };

  const handleRemoveList = (listId: string) => {
    Alert.alert('Excluir lista', 'Essa ação não pode ser desfeita. Deseja continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => removeList(listId) },
    ]);
  };

  const shouldShowFavoritesOnly = mode === 'favorites';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title={shouldShowFavoritesOnly ? 'Favoritos' : 'Gerenciar'} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!shouldShowFavoritesOnly && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Favoritos</Text>
            {favoritePlacesData.length === 0 ? (
              <EmptyState
                compact
                icon={<HeartFilledIcon size={22} color={colors.textTertiary} />}
                title="Nenhum favorito ainda"
                text="Marque um lugar como favorito para gerenciá-lo aqui."
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                {favoritePlacesData.map((place) => (
                  <View key={place.id} style={styles.itemCard}>
                    <PlaceImage place={place} style={styles.itemImage} />
                    <View style={styles.itemBody}>
                      <Text style={styles.itemName} numberOfLines={1}>{place.name}</Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {categoryLabel(place.category)} · {cuisineLabel(place.cuisine[0])}
                      </Text>
                      <View style={styles.itemFooter}>
                        <View style={styles.ratingRow}>
                          {place.reviewCount > 0 ? (
                            <>
                                                      <StarIcon size={11} color={colors.star} />
                                                      <Text style={styles.ratingText}>{place.rating.toFixed(1)}</Text>
                            </>
                          ) : (
                            <Text style={styles.ratingText}>Sem avaliações</Text>
                          )}
                        </View>
                        <Text style={styles.priceText}>{formatCurrency(place.averagePricePerPerson)}</Text>
                      </View>
                    </View>
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => router.push(`/place/${place.id}`)}
                        hitSlop={8}
                        style={styles.iconBtn}
                      >
                        <HeartFilledIcon size={16} color={colors.bordeaux ?? colors.accent} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemoveFavorite(place.id)}
                        hitSlop={8}
                        style={styles.iconBtn}
                      >
                        <TrashIcon size={16} color={colors.textTertiary} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {shouldShowFavoritesOnly ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Favoritos</Text>
            {favoritePlacesData.length === 0 ? (
              <EmptyState
                compact
                icon={<HeartFilledIcon size={22} color={colors.textTertiary} />}
                title="Nenhum favorito ainda"
                text="Marque um lugar como favorito para gerenciá-lo aqui."
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                {favoritePlacesData.map((place) => (
                  <View key={place.id} style={styles.itemCard}>
                    <PlaceImage place={place} style={styles.itemImage} />
                    <View style={styles.itemBody}>
                      <Text style={styles.itemName} numberOfLines={1}>{place.name}</Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {categoryLabel(place.category)} · {cuisineLabel(place.cuisine[0])}
                      </Text>
                      <View style={styles.itemFooter}>
                        <View style={styles.ratingRow}>
                          {place.reviewCount > 0 ? (
                            <>
                                                      <StarIcon size={11} color={colors.star} />
                                                      <Text style={styles.ratingText}>{place.rating.toFixed(1)}</Text>
                            </>
                          ) : (
                            <Text style={styles.ratingText}>Sem avaliações</Text>
                          )}
                        </View>
                        <Text style={styles.priceText}>{formatCurrency(place.averagePricePerPerson)}</Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => handleRemoveFavorite(place.id)}
                      hitSlop={8}
                      style={styles.iconBtn}
                    >
                      <TrashIcon size={16} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Listas</Text>
            {myLists.length === 0 ? (
              <EmptyState
                compact
                icon={<ListIcon size={22} color={colors.textTertiary} />}
                title="Nenhuma lista ainda"
                text="Crie uma lista para reunir seus lugares."
                actionLabel="Criar lista"
                onActionPress={() => router.push('/list/new')}
              />
            ) : (
              <View style={{ gap: spacing.sm }}>
                {myLists.map((list) => (
                  <View key={list.id} style={styles.itemCard}>
                    <ListCover
                      coverImage={list.coverImage}
                      images={list.placeIds.map((id) => getPlaceById(id)?.coverImage)}
                      style={styles.itemImage}
                    />
                    <View style={styles.itemBody}>
                      <Text style={styles.itemName} numberOfLines={1}>{list.title}</Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {list.placeIds.length} {list.placeIds.length === 1 ? 'lugar' : 'lugares'}
                      </Text>
                      <Text style={styles.itemMetaMuted}>{list.isPublic ? 'Pública' : 'Privada'}</Text>
                    </View>
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/list/new', params: { listId: list.id } })}
                        hitSlop={8}
                        style={styles.iconBtn}
                      >
                        <ListIcon size={16} color={colors.textPrimary} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemoveList(list.id)}
                        hitSlop={8}
                        style={styles.iconBtn}
                      >
                        <TrashIcon size={16} color={colors.textTertiary} />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            )}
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
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  section: {
    marginBottom: spacing['2xl'],
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    fontWeight: '400',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  itemImage: {
    width: 68,
    height: 68,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  itemBody: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  itemMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemMetaMuted: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  priceText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
}));
