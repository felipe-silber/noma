/**
 * Filtros do mapa (Explorar-Filtros). SÓ estes cinco, por regra do produto:
 * só onde amigos foram, aberto agora, preço por pessoa (faixa), nota mínima
 * e categorias.
 */
import type { Place } from '@/types';
import { resolvePlaceHours } from '@/utils/placeHours';
import { PRICE_MAX, PRICE_STEP } from '@/ui';
import { DESIGN_CATEGORIES, type DesignCategoryKey } from './designCategories';

export interface MapFilters {
  friendsOnly: boolean;
  openNow: boolean;
  price: [number, number];
  minRating: 0 | 3.5 | 4 | 4.5;
  categories: DesignCategoryKey[];
}

export const DEFAULT_FILTERS: MapFilters = {
  friendsOnly: false,
  openNow: false,
  price: [0, PRICE_MAX],
  minRating: 0,
  categories: [],
};

export function activeCount(f: MapFilters): number {
  return (
    (f.friendsOnly ? 1 : 0) +
    (f.openNow ? 1 : 0) +
    (f.price[0] > 0 || f.price[1] < PRICE_MAX ? 1 : 0) +
    (f.minRating > 0 ? 1 : 0) +
    f.categories.length
  );
}

export function applyMapFilters(places: Place[], f: MapFilters): Place[] {
  const cats = f.categories.length ? DESIGN_CATEGORIES.filter((c) => f.categories.includes(c.key)) : null;
  const priced = f.price[0] > 0 || f.price[1] < PRICE_MAX;
  return places.filter((p) => {
    if (f.friendsOnly && !(p.friendsVisitedIds?.length ?? 0)) return false;
    // Sem horário cadastrado não esconde: ausência de dado não prova que fechou.
    if (f.openNow && resolvePlaceHours(p)?.isOpenNow === false) return false;
    if (priced) {
      const v = p.averagePricePerPerson;
      if (!(v > 0)) return false;
      if (v < f.price[0]) return false;
      if (f.price[1] < PRICE_MAX && v > f.price[1]) return false;
    }
    if (f.minRating > 0 && (p.averageOverallRating || p.rating) < f.minRating) return false;
    if (cats && !cats.some((c) => c.match(p))) return false;
    return true;
  });
}

/** Quantos lugares por degrau de R$ 10 (0…250+) — o histograma do slider. */
export function priceHistogram(places: Place[]): number[] {
  const bins = new Array(PRICE_MAX / PRICE_STEP + 1).fill(0);
  for (const p of places) {
    const v = p.averagePricePerPerson;
    if (!(v > 0)) continue;
    bins[Math.min(bins.length - 1, Math.floor(v / PRICE_STEP))]++;
  }
  return bins;
}
