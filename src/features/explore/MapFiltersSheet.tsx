/** Explorar-Filtros: sheet sobre o mapa com os 5 filtros e "Ver N lugares". */
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Place } from '@/types';
import { colors, fonts, shadow } from '@/theme';
import {
  Chip,
  Icon,
  Label,
  PRICE_MAX,
  PriceRangeSlider,
  PrimaryButton,
  RoundButton,
  SecondaryButton,
  Sheet,
  Switch,
  formatPrice,
  type IconName,
} from '@/ui';
import { DESIGN_CATEGORIES } from './designCategories';
import { DEFAULT_FILTERS, applyMapFilters, priceHistogram, type MapFilters } from './mapFilters';
import { styled } from '@/design-system';

const RATINGS: { value: MapFilters['minRating']; label: string }[] = [
  { value: 0, label: 'Qualquer' },
  { value: 3.5, label: '3,5+' },
  { value: 4, label: '4,0+' },
  { value: 4.5, label: '4,5+' },
];

export function MapFiltersSheet({
  visible,
  onClose,
  places,
  value,
  onApply,
}: {
  visible: boolean;
  onClose: () => void;
  /** Lugares carregados na área (para a contagem real e o histograma). */
  places: Place[];
  value: MapFilters;
  onApply: (f: MapFilters) => void;
}) {
  const [draft, setDraft] = useState<MapFilters>(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const hist = useMemo(() => priceHistogram(places), [places]);
  const count = useMemo(() => applyMapFilters(places, draft).length, [places, draft]);
  const set = (patch: Partial<MapFilters>) => setDraft((d) => ({ ...d, ...patch }));

  const toggleCat = (k: MapFilters['categories'][number]) =>
    set({ categories: draft.categories.includes(k) ? draft.categories.filter((c) => c !== k) : [...draft.categories, k] });

  return (
    <Sheet visible={visible} onClose={onClose} size="full" accessibilityLabel="Filtros do mapa"
      header={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Filtros
          </Text>
          <RoundButton icon="close" size={40} accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >

      <ScrollView style={styles.flex1} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.toggles}>
          <ToggleRow
            icon="users"
            title="Só onde amigos foram"
            sub="Lugares avaliados por quem você segue"
            value={draft.friendsOnly}
            onChange={(v) => set({ friendsOnly: v })}
          />
          <View style={styles.divider} />
          <ToggleRow
            icon="clock"
            title="Aberto agora"
            sub="Esconde o que está fechado neste horário"
            value={draft.openNow}
            onChange={(v) => set({ openNow: v })}
          />
        </View>

        <View style={styles.block}>
          <View style={styles.rowBetween}>
            <Label>Preço por pessoa</Label>
            <Text style={styles.price}>
              {formatPrice(draft.price[0])} – {formatPrice(draft.price[1])}
            </Text>
          </View>
          <PriceRangeSlider
            low={draft.price[0]}
            high={draft.price[1]}
            histogram={hist}
            onChange={(l, h) => set({ price: [l, Math.min(h, PRICE_MAX)] })}
          />
        </View>

        <View style={styles.block}>
          <Label>Nota mínima</Label>
          <View style={styles.ratingRow}>
            {RATINGS.map((r) => (
              <Chip
                key={r.label}
                label={r.label}
                star={r.value > 0}
                selected={draft.minRating === r.value}
                onPress={() => set({ minRating: r.value })}
                fill
              />
            ))}
          </View>
        </View>

        <View style={styles.block}>
          <View style={styles.rowBetween}>
            <Label>Categorias</Label>
            <Text style={styles.catCount}>
              {draft.categories.length === 0
                ? 'Todas'
                : `${draft.categories.length} ${draft.categories.length === 1 ? 'escolhida' : 'escolhidas'}`}
            </Text>
          </View>
          <View style={styles.wrap}>
            {DESIGN_CATEGORIES.map((c) => (
              <Chip key={c.key} label={c.label} selected={draft.categories.includes(c.key)} onPress={() => toggleCat(c.key)} />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <SecondaryButton label="Limpar" onPress={() => setDraft(DEFAULT_FILTERS)} style={styles.clear} />
        <PrimaryButton
          label={`Ver ${count} ${count === 1 ? 'lugar' : 'lugares'}`}
          onPress={() => {
            onApply(draft);
            onClose();
          }}
          style={styles.apply}
        />
      </View>
    </Sheet>
  );
}

function ToggleRow({
  icon,
  title,
  sub,
  value,
  onChange,
}: {
  icon: IconName;
  title: string;
  sub: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <View style={styles.toggleIcon}>
        <Icon name={icon} size={20} color={colors.brand} />
      </View>
      <View style={styles.flex1}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleSub}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={title} />
    </View>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 },
  title: { fontFamily: fonts.heading, fontSize: 26, color: colors.ink },
  body: { padding: 20, paddingTop: 16, gap: 24 },
  toggles: {
    borderRadius: 22,
    backgroundColor: colors.cardGlass,
    paddingHorizontal: 14,
    ...shadow({ color: colors.ink, opacity: 0.05, radius: 10, y: 2 }, 1),
  },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  toggleIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' },
  toggleTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  toggleSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.divider },
  block: { gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  price: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  ratingRow: { flexDirection: 'row', gap: 8 },
  catCount: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 14 },
  clear: { flex: 1 },
  apply: { flex: 2 },
}));
