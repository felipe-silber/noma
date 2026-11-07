import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CheckIcon } from '@/components/icons/Icons';
import { amenities as amenityCatalog } from '@/data/amenities';
import { exploreCategories } from '@/data/categories';
import { ApiCategory, categoriesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { getSelection, setSelection } from '@/store/filterSelection';

export type FilterOptionsType = 'categories' | 'amenities';

/** O seed local tem os campos que a lista usa (id/label/emoji), mas não o resto do DTO. */
const seedCategories = exploreCategories as unknown as ApiCategory[];

interface Option {
  id: string;
  label: string;
  icon?: (props: { size?: number; color?: string }) => React.ReactElement;
}

/**
 * Lista de escolha múltipla aberta a partir de uma linha de filtro.
 *
 * A tela de origem grava a seleção atual em `filterSelection` sob `key` e
 * navega para cá; "Salvar" grava a nova seleção na mesma chave e volta.
 * Sair pelo "voltar" descarta o rascunho.
 */
export default function FilterOptionsScreen() {
  const { key, type, title } = useLocalSearchParams<{
    key: string;
    type: FilterOptionsType;
    title?: string;
  }>();

  const [draft, setDraft] = useState<string[]>(() => getSelection(key ?? ''));

  const { data: apiCategories, initialLoading: categoriesLoading } = useApiData(
    () => (type === 'categories' ? categoriesService.list() : Promise.resolve([])),
    seedCategories,
    [type],
  );

  const options = useMemo<Option[]>(() => {
    if (type === 'amenities') {
      return amenityCatalog.map((a) => ({ id: a.id, label: a.label, icon: a.icon }));
    }
    const source = apiCategories.length > 0 ? apiCategories : seedCategories;
    return source.map((c) => ({ id: String(c.id), label: c.label }));
  }, [type, apiCategories]);

  const toggle = (id: string) =>
    setDraft((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const save = () => {
    setSelection(key ?? '', draft);
    router.back();
  };

  if (categoriesLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack title={title ?? 'Filtrar'} />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        showBack
        title={title ?? 'Filtrar'}
        right={
          <Pressable
            onPress={save}
            hitSlop={8}
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={styles.save}>Salvar</Text>
          </Pressable>
        }
      />

      <View style={styles.summaryRow}>
        <Text style={styles.summary}>
          {draft.length === 0
            ? 'Nenhuma opção selecionada'
            : `${draft.length} ${draft.length === 1 ? 'selecionada' : 'selecionadas'}`}
        </Text>
        {draft.length > 0 && (
          <Pressable onPress={() => setDraft([])} hitSlop={8}>
            <Text style={styles.clear}>Limpar</Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {options.map(({ id, label, icon: Icon }) => {
          const active = draft.includes(id);
          return (
            <Pressable
              key={id}
              onPress={() => toggle(id)}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
            >
              {Icon && (
                <View style={styles.iconWrap}>
                  <Icon size={18} color={colors.bordeaux ?? colors.accent} />
                </View>
              )}
              <Text style={styles.rowLabel} numberOfLines={1}>{label}</Text>
              <View style={[styles.box, active && styles.boxActive]}>
                {active && <CheckIcon size={13} color="#FFFFFF" />}
              </View>
            </Pressable>
          );
        })}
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
  save: {
    ...typography['body-lg'],
    fontSize: 15,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  summary: {
    ...typography.overline,
    color: colors.textTertiary,
  },
  clear: {
    ...typography.bodySmall,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    borderBottomWidth: layout.hairline,
    borderBottomColor: colors['divider-silk'] ?? colors.border,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bordeauxSoft ?? colors.accentSoft,
  },
  rowLabel: {
    ...typography['body-lg'],
    color: colors['charcoal-ink'] ?? colors.textPrimary,
    flex: 1,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.DEFAULT + 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong ?? colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
    borderColor: colors.bordeaux ?? colors.accent,
  },
}));
