/** Todas as categorias: a mesma grade de ícones do Explorar,. */
import React from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryTile } from '@/features/explore/CategoryTile';
import { DESIGN_CATEGORIES } from '@/features/explore/designCategories';
import { colors, fonts, space } from '@/theme';
import { TopBar } from '@/ui';
import { styled } from '@/design-system';

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tile = Math.floor((width - space.screenX * 2 - 36) / 4);

  return (
    <View style={styles.screen}>
      <TopBar title="Categorias" />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}>
        <Text style={styles.title} accessibilityRole="header">
          O que você quer comer?
        </Text>
        <Text style={styles.sub}>Escolha uma categoria para ver os lugares perto de você.</Text>
        <View style={styles.grid}>
          {DESIGN_CATEGORIES.map((c) => (
            <CategoryTile
              key={c.key}
              category={c}
              size={tile}
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.key } })}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingHorizontal: space.screenX, paddingTop: 12 },
  title: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, color: colors.ink },
  sub: { marginTop: 6, fontFamily: fonts.body, fontSize: 15, color: colors.inkSoft },
  grid: { marginTop: 28, flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 20 },
}));
