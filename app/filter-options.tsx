import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  NomaButton,
  NomaIconButton,
  layout,
  radius,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';
import { ArrowLeftIcon, CheckIcon } from '@/components/icons/Icons';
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
  const insets = useSafeAreaInsets();
  const t = theme;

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

  const allSelected = options.length > 0 && draft.length === options.length;

  const toggle = (id: string) =>
    setDraft((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const toggleAll = () => setDraft(allSelected ? [] : options.map((o) => o.id));

  const save = () => {
    setSelection(key ?? '', draft);
    router.back();
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar sem salvar"
        />
        <Text style={styles.title} numberOfLines={1}>
          {title ?? 'Filtrar'}
        </Text>
      </View>

      {categoriesLoading ? (
        <ScreenLoader />
      ) : (
        <>
          <View style={styles.summaryRow}>
            <Text style={[styles.summary, tabularNums]}>
              {draft.length === 0
                ? 'Nenhuma selecionada'
                : `${draft.length} ${draft.length === 1 ? 'selecionada' : 'selecionadas'}`}
            </Text>
            <Pressable onPress={toggleAll} hitSlop={10} accessibilityRole="button">
              <Text style={styles.action}>
                {allSelected ? 'Limpar tudo' : 'Selecionar todas'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {options.map(({ id, label, icon: Icon }, i) => {
              const active = draft.includes(id);
              return (
                <Pressable
                  key={id}
                  onPress={() => toggle(id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={label}
                  style={({ pressed }) => [
                    styles.row,
                    i > 0 && styles.rowDivided,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  {Icon && (
                    <View style={styles.iconWrap}>
                      <Icon size={18} color={t.accent.ink} />
                    </View>
                  )}
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {label}
                  </Text>
                  {/* Caixa marcada, não só cor de fundo: o §11 não aceita
                      estado comunicado apenas pelo tom. */}
                  <View style={[styles.box, active && styles.boxActive]}>
                    {active && <CheckIcon size={13} color={t.text.onAccent} />}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
            <NomaButton label="Confirmar" fullWidth onPress={save} />
          </View>
        </>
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
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing.md,
  },
  summary: {
    ...typography.caption,
    color: t.text.secondary,
  },
  action: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing['4xl'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget + 8,
    paddingVertical: spacing.md,
  },
  rowDivided: {
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle,
  },
  rowLabel: {
    ...typography.bodyLg,
    color: t.text.primary,
    flex: 1,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderColor: t.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    backgroundColor: t.accent.fill,
    borderColor: t.accent.fill,
  },
  footer: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    backgroundColor: t.bg.surface,
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
  },
}));
