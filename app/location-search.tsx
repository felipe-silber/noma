import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  layout,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState } from '@/components/EmptyState';
import { MapPinIcon } from '@/components/icons/Icons';
import SearchBar from '@/components/SearchBar';
import {
  LocationOption,
  allLocationOptions,
  cityOptions,
  neighborhoodOptions,
} from '@/data/locations';
import { setRankingLocation, useRankingLocation } from '@/store/rankingLocation';

export default function LocationSearchScreen() {
  const { recents } = useRankingLocation();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return allLocationOptions.filter((o) => o.name.toLowerCase().includes(q));
  }, [query]);

  const select = (option: LocationOption) => {
    setRankingLocation(option);
    router.back();
  };

  const renderRow = (option: LocationOption, key?: string) => (
    <Pressable
      key={key ?? `${option.type}-${option.name}`}
      onPress={() => select(option)}
      style={({ pressed }) => [styles.optionRow, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={styles.optionIcon}>
        <MapPinIcon size={15} color={theme.text.secondary} />
      </View>
      <Text style={styles.optionName} numberOfLines={1}>{option.name}</Text>
      <Text style={styles.optionType}>{option.type === 'city' ? 'Cidade' : 'Bairro'}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader showBack title="Escolher localização" />

      <View style={styles.searchWrapper}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar cidade ou bairro" autoFocus onClear={() => setQuery('')} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {filtered ? (
          filtered.length > 0 ? (
            <View style={styles.section}>{filtered.map((o) => renderRow(o))}</View>
          ) : (
            <EmptyState
              icon={<MapPinIcon size={26} color={theme.text.muted} />}
              title="Nenhum local encontrado"
              text="Tente buscar por outra cidade ou bairro."
            />
          )
        ) : (
          <>
            {recents.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.overline}>Recentes</Text>
                {recents.map((o) => renderRow(o, `recent-${o.type}-${o.name}`))}
              </View>
            )}
            <View style={styles.section}>
              <Text style={styles.overline}>Cidades</Text>
              {cityOptions.map((o) => renderRow(o))}
            </View>
            <View style={styles.section}>
              <Text style={styles.overline}>Bairros</Text>
              {neighborhoodOptions.map((o) => renderRow(o))}
            </View>
          </>
        )}
        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = styled((t) => ({
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  // Breathing room around the search field — same rhythm as the Explore tab.
  searchWrapper: {
    marginHorizontal: layout.screenPaddingH,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  overline: {
    ...typography.micro,
    color: t.text.muted,
    marginBottom: spacing.xs,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  optionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: t.bg.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionName: {
    ...typography.body,
    color: t.text.primary,
    fontWeight: '400',
    flex: 1,
  },
  optionType: {
    ...typography.caption,
    color: t.text.muted,
  },
  empty: {
    ...typography.body,
    color: t.text.secondary,
    textAlign: 'center',
    paddingVertical: spacing['3xl'],
  },
}));
