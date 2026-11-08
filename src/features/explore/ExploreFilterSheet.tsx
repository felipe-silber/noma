import React, { forwardRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { ApiCategory } from '@/api';
import { amenities as amenityCatalog } from '@/data/amenities';
import { RangeSlider, priceSliderBounds } from '@/components/RangeSlider';
import { StarIcon, UsersIcon } from '@/components/icons/Icons';
import {
  NomaBottomSheet,
  NomaButton,
  NomaFilterChip,
  spacing,
  styled,
  theme,
  typography,
  type NomaBottomSheetRef,
} from '@/design-system';
import { formatCurrency } from '@/utils/format';
import type { AmenityId } from '@/types';
import { RATING_MAX, RATING_MIN, type ExploreFilters } from './useExploreFilters';

interface Props {
  filters: ExploreFilters;
  categories: ApiCategory[];
  /** Quantos lugares a seleção atual devolve — vai no rótulo do Aplicar. */
  resultCount: number;
  priceBounds: ReturnType<typeof priceSliderBounds>;
  onApply: () => void;
}

/**
 * Folha de filtros do Explorar — §8.
 *
 * O §8 descreve exatamente esta peça: "medium sheet em aproximadamente 55–60%
 * da altura útil, parte inferior alinhada à borda inferior da tela e botão
 * Aplicar fixo; nunca modal central". O `NomaBottomSheet` já entrega os
 * detents e o rodapé; aqui mora só o conteúdo.
 *
 * Categoria e comodidades viraram chips aqui dentro. Antes cada uma abria uma
 * tela empilhada (`/filter-options`), o que obrigava o modal a se fechar na
 * ida e se reabrir no foco de volta — um remendo que existia só porque o
 * modal não sabia conviver com navegação. Aquela tela continua de pé para
 * `app/category/[id]`, que ainda a usa.
 */
export const ExploreFilterSheet = forwardRef<NomaBottomSheetRef, Props>(
  function ExploreFilterSheet({ filters, categories, resultCount, priceBounds, onApply }, ref) {
    const t = theme;

    const toggle = (list: string[], id: string) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

    return (
      <NomaBottomSheet
        ref={ref}
        title="Filtros"
        footer={
          <View style={styles.footer}>
            <NomaButton
              label="Limpar"
              variant="secondary"
              onPress={filters.clearAll}
              style={{ flex: 1 }}
            />
            <NomaButton
              label={`Ver ${resultCount} ${resultCount === 1 ? 'lugar' : 'lugares'}`}
              onPress={onApply}
              style={{ flex: 1.4 }}
            />
          </View>
        }
      >
        <View style={styles.body}>
          {/* Preço primeiro: é o filtro que mais estreita a lista, e embaixo
              obrigava a rolar a folha toda para chegar nele. */}
          <Slider
            title="Preço médio por pessoa"
            onClear={filters.priceRange ? () => filters.setPriceRange(null) : undefined}
          >
            <RangeSlider
              min={priceBounds.min}
              max={priceBounds.max}
              step={5}
              low={filters.priceRange ? filters.priceRange[0] : priceBounds.min}
              high={filters.priceRange ? filters.priceRange[1] : priceBounds.max}
              onChange={(lo, hi) => filters.setPriceRange([lo, hi])}
              formatLabel={formatCurrency}
            />
          </Slider>

          <Group title="Social">
            <NomaFilterChip
              label="Avaliado por amigos"
              selected={filters.friendsOnly}
              onPress={() => filters.setFriendsOnly(!filters.friendsOnly)}
              icon={(c, s) => <UsersIcon size={s} color={c} />}
            />
            <NomaFilterChip
              label="Abertos agora"
              selected={filters.openNow}
              onPress={() => filters.setOpenNow(!filters.openNow)}
            />
          </Group>

          {categories.length > 0 && (
            <Group title="Culinária">
              {categories.map((c) => (
                <NomaFilterChip
                  key={c.id}
                  label={c.label}
                  selected={filters.categoryIds.includes(String(c.id))}
                  onPress={() =>
                    filters.setCategoryIds(toggle(filters.categoryIds, String(c.id)))
                  }
                />
              ))}
            </Group>
          )}

          <Group title="Informações">
            {amenityCatalog.map((a) => (
              <NomaFilterChip
                key={a.id}
                label={a.short}
                selected={filters.amenityIds.includes(a.id as AmenityId)}
                onPress={() => filters.setAmenityIds(toggle(filters.amenityIds, a.id))}
              />
            ))}
          </Group>

          <Slider
            title="Nota da comunidade"
            onClear={filters.ratingRange ? () => filters.setRatingRange(null) : undefined}
          >
            <RangeSlider
              min={RATING_MIN}
              max={RATING_MAX}
              step={0.1}
              low={filters.ratingRange ? filters.ratingRange[0] : RATING_MIN}
              high={filters.ratingRange ? filters.ratingRange[1] : RATING_MAX}
              onChange={(lo, hi) => filters.setRatingRange([lo, hi])}
              labelIcon={<StarIcon size={11} color={t.rating.fill} />}
              formatLabel={(v) => v.toFixed(1).replace('.', ',')}
            />
          </Slider>
        </View>
      </NomaBottomSheet>
    );
  },
);

/**
 * Um grupo de chips.
 *
 * Rolagem horizontal, não quebra de linha. Com `flexWrap`, marcar um chip
 * muda a largura dele (entra o check) e isso empurrava o vizinho para a
 * linha de baixo — o grupo pulava de altura a cada toque. Numa fila que
 * rola, a seleção não reposiciona nada.
 */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <BottomSheetScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {children}
      </BottomSheetScrollView>
    </View>
  );
}

function Slider({
  title,
  onClear,
  children,
}: {
  title: string;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.sliderHead}>
        <Text style={styles.groupTitle}>{title}</Text>
        {onClear && (
          <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button">
            <Text style={styles.clear}>Limpar</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = styled((t) => ({
  body: {
    gap: spacing.xl,
  },
  group: {
    gap: spacing.md,
  },
  groupTitle: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sliderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clear: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
}));
