import React, { forwardRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { ApiCategory } from '@/api';
import { amenities as amenityCatalog } from '@/data/amenities';
import { RangeSlider, priceSliderBounds } from '@/components/RangeSlider';
import { ChevronRightIcon, StarIcon, UsersIcon } from '@/components/icons/Icons';
import {
  NomaBottomSheet,
  NomaButton,
  NomaFilterChip,
  layout,
  spacing,
  styled,
  theme,
  typography,
  type NomaBottomSheetRef,
} from '@/design-system';
import { formatCurrency } from '@/utils/format';
import type { AmenityId } from '@/types';
import { type ExploreFilters } from './useExploreFilters';

/** Degraus de nota mínima. `null` é "qualquer nota". */
const MIN_RATINGS: (number | null)[] = [null, 3.5, 4, 4.5];

interface Props {
  filters: ExploreFilters;
  categories: ApiCategory[];
  /** Abre a tela de seleção de culinárias. */
  onOpenCuisines: () => void;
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
  function ExploreFilterSheet(
    { filters, categories, resultCount, priceBounds, onApply, onOpenCuisines },
    ref,
  ) {
    const t = theme;

    const toggle = (list: string[], id: string) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

    const n = filters.categoryIds.length;
    const cuisineSummary =
      n === 0
        ? 'Todas'
        : n === 1
          ? categories.find((c) => String(c.id) === filters.categoryIds[0])?.label ??
            '1 selecionada'
          : `${n} selecionadas`;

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

          {/* Culinária abre uma tela própria.
              São mais de uma dezena de opções: numa fila de chips dentro da
              folha, escolher três exigia rolar a fila inteira duas vezes. */}
          <Pressable
            onPress={onOpenCuisines}
            accessibilityRole="button"
            accessibilityLabel={`Culinária, ${cuisineSummary}`}
            style={({ pressed }) => [styles.pickerRow, { opacity: pressed ? 0.7 : 1 }]}
          >
            <View style={styles.pickerText}>
              <Text style={styles.groupTitle}>Culinária</Text>
              <Text style={styles.pickerValue} numberOfLines={1}>
                {cuisineSummary}
              </Text>
            </View>
            <ChevronRightIcon size={18} color={t.text.muted} />
          </Pressable>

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

          {/* Nota MÍNIMA, não faixa: ninguém procura "entre 3 e 4
              estrelas". Em degraus fixos em vez de slider — meia estrela é a
              menor diferença que muda alguma coisa. */}
          <Group title="Nota mínima">
            {MIN_RATINGS.map((r) => (
              <NomaFilterChip
                key={String(r)}
                label={r === null ? 'Qualquer' : `${r.toFixed(1).replace('.', ',')}+`}
                selected={filters.minRating === r}
                onPress={() => filters.setMinRating(r)}
                icon={
                  r === null ? undefined : (c, sz) => <StarIcon size={sz} color={c} />
                }
              />
            ))}
          </Group>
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
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    paddingVertical: spacing.sm,
  },
  pickerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  pickerValue: {
    ...typography.bodyLg,
    color: t.text.primary,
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
