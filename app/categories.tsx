import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftIcon, MapPinIcon } from '@/components/icons/Icons';
import { ScreenLoader } from '@/components/ScreenLoader';
import {
  NomaCategoryCard,
  NomaEmptyState,
  NomaIconButton,
  layout,
  spacing,
  styled,
  typography,
} from '@/design-system';
import { categoriesService, type ApiCategory } from '@/api';
import { useApiData } from '@/api/useApiData';
import { exploreCategories } from '@/data/categories';

const seedCategories = exploreCategories as unknown as ApiCategory[];

/**
 * Todas as categorias.
 *
 * A grade que antes ERA a aba Explorar. Ela saiu de lá quando o Explorar
 * virou uma tela de descoberta (listas, pessoas e uma prévia de
 * categorias) — a grade completa continua existindo, só deixou de ser a
 * primeira coisa que a aba mostra.
 */
export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const { data: categories, initialLoading } = useApiData(
    () => categoriesService.list(),
    seedCategories,
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <Text style={styles.title}>Categorias</Text>
      </View>

      {initialLoading ? (
        <ScreenLoader />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + spacing['4xl'] },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {categories.length === 0 ? (
            <NomaEmptyState
              compact
              icon={(c, s) => <MapPinIcon size={s} color={c} />}
              title="Nenhuma categoria disponível"
              text="Volte em instantes — estamos carregando as cozinhas."
            />
          ) : (
            <View style={styles.grid}>
              {categories.map((c) => (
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
        </ScrollView>
      )}
    </View>
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridItem: {
    width: '48%',
    flexGrow: 1,
  },
}));
