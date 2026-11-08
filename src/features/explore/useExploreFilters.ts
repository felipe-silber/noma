import { useMemo, useState } from 'react';
import type { ApiCategory } from '@/api';
import { placeAmenities } from '@/data/amenities';
import { matchesApiCategory } from '@/data/categories';
import { useSelection } from '@/store/filterSelection';
import type { AmenityId, Place } from '@/types';
import { getHoursInfo } from '@/utils/hours';

/**
 * Chaves da seleção compartilhada.
 *
 * O mesmo store alimenta `app/filter-options.tsx`, que `app/category/[id]`
 * ainda usa. Mudar estas chaves desliga o filtro de comodidades daquela tela.
 */
export const CATEGORY_KEY = 'explore:categories';
export const AMENITY_KEY = 'explore:amenities';

export const RATING_MIN = 0;
export const RATING_MAX = 5;

export interface ExploreFilters {
  categoryIds: string[];
  setCategoryIds: (v: string[]) => void;
  amenityIds: AmenityId[];
  setAmenityIds: (v: string[]) => void;
  friendsOnly: boolean;
  setFriendsOnly: (v: boolean) => void;
  openNow: boolean;
  setOpenNow: (v: boolean) => void;
  priceRange: [number, number] | null;
  setPriceRange: (v: [number, number] | null) => void;
  /** Nota mínima da comunidade. `null` = qualquer. */
  minRating: number | null;
  setMinRating: (v: number | null) => void;
  /** Quantos filtros estão aplicados — alimenta o contador do chip. */
  activeCount: number;
  clearAll: () => void;
}

export function useExploreFilters(): ExploreFilters {
  const [categoryIds, setCategoryIds] = useSelection(CATEGORY_KEY);
  const [amenityRaw, setAmenityIds] = useSelection(AMENITY_KEY);
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number] | null>(null);
  const [minRating, setMinRating] = useState<number | null>(null);

  const amenityIds = amenityRaw as AmenityId[];

  const activeCount =
    categoryIds.length +
    amenityIds.length +
    (friendsOnly ? 1 : 0) +
    (openNow ? 1 : 0) +
    (priceRange ? 1 : 0) +
    (minRating ? 1 : 0);

  return {
    categoryIds,
    setCategoryIds,
    amenityIds,
    setAmenityIds,
    friendsOnly,
    setFriendsOnly,
    openNow,
    setOpenNow,
    priceRange,
    setPriceRange,
    minRating,
    setMinRating,
    activeCount,
    clearAll: () => {
      setCategoryIds([]);
      setAmenityIds([]);
      setFriendsOnly(false);
      setOpenNow(false);
      setPriceRange(null);
      setMinRating(null);
    },
  };
}

/** Aplica os filtros à lista de lugares. */
export function applyFilters(
  places: Place[],
  categories: ApiCategory[],
  f: Pick<
    ExploreFilters,
    'categoryIds' | 'amenityIds' | 'friendsOnly' | 'openNow' | 'priceRange' | 'minRating'
  >,
): Place[] {
  const picked =
    f.categoryIds.length > 0
      ? categories.filter((c) => f.categoryIds.includes(String(c.id)))
      : null;

  return places.filter((p) => {
    if (picked && !picked.some((c) => matchesApiCategory(p, c))) return false;

    if (f.amenityIds.length > 0) {
      const has = new Set(placeAmenities(p));
      if (!f.amenityIds.every((a) => has.has(a))) return false;
    }

    if (f.friendsOnly && !(p.friendsVisitedIds?.length ?? 0)) return false;

    // Sem horário cadastrado o lugar não é escondido: ausência de informação
    // não é prova de que está fechado.
    if (f.openNow && p.hours && !getHoursInfo(p.hours).isOpenNow) return false;

    if (
      f.priceRange &&
      (p.averagePricePerPerson < f.priceRange[0] || p.averagePricePerPerson > f.priceRange[1])
    ) {
      return false;
    }

    // Nota mínima, não faixa: ninguém procura "entre 3 e 4 estrelas".
    // Lugar sem avaliação não passa no filtro — não há nota para comparar.
    if (f.minRating !== null && p.averageOverallRating < f.minRating) return false;

    return true;
  });
}

/** Hook de conveniência: memoiza `applyFilters` com as dependências certas. */
export function useFilteredPlaces(
  places: Place[],
  categories: ApiCategory[],
  f: ExploreFilters,
): Place[] {
  return useMemo(
    () => applyFilters(places, categories, f),
    // Dependências explícitas: `f` é recriado a cada render, então depender
    // do objeto refaria o filtro de 500 lugares em toda digitação da tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      places,
      categories,
      f.categoryIds,
      f.amenityIds,
      f.friendsOnly,
      f.openNow,
      f.priceRange,
      f.minRating,
    ],
  );
}
