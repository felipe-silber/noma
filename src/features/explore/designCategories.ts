/**
 * As categorias do handoff (as 12 originais + cozinhas do banco que ficavam de fora) (filtros do mapa e grade do Explorar) e como
 * cada uma casa com os dados de um lugar (categoria, cozinha, nome).
 */
import type { Place } from '@/types';
import { categoryColors } from '@/theme';
import type { IconName } from '@/ui';

export type DesignCategoryKey = keyof typeof categoryColors;

export interface DesignCategory {
  key: DesignCategoryKey;
  label: string;
  icon: IconName;
  match: (p: Place) => boolean;
}

const name = (p: Place, re: RegExp) => re.test(p.name.toLowerCase());
const has = (p: Place, c: string) => (p.cuisine as string[]).includes(c);

export const DESIGN_CATEGORIES: DesignCategory[] = [
  {
    key: 'bares',
    label: 'Bares',
    icon: 'cocktail',
    match: (p) => ['bar', 'speakeasy', 'rooftop'].includes(p.category) || has(p, 'coqueteis') || has(p, 'cervejaria'),
  },
  { key: 'japones', label: 'Japonês', icon: 'sushi', match: (p) => has(p, 'japonesa') || name(p, /sushi|izakaya|temaki|ramen/) },
  { key: 'pizza', label: 'Pizza', icon: 'pizza', match: (p) => name(p, /pizz/) },
  { key: 'cafes', label: 'Cafés', icon: 'coffee', match: (p) => p.category === 'cafe' || name(p, /caf[eé]/) },
  { key: 'brunch', label: 'Brunch', icon: 'egg', match: (p) => p.category === 'bakery' || name(p, /brunch|padaria|p[aã]es/) },
  { key: 'hamburguer', label: 'Hambúrguer', icon: 'burger', match: (p) => name(p, /burger|burguer|hamb[uú]rg/) },
  { key: 'italiana', label: 'Italiana', icon: 'pizza', match: (p) => has(p, 'italiana') },
  { key: 'contemporanea', label: 'Contemporânea', icon: 'cloche', match: (p) => has(p, 'contemporanea') || has(p, 'francesa') },
  { key: 'doces', label: 'Doces', icon: 'cloche', match: (p) => name(p, /doce|confeit|sorvet|gelato|chocolat|brigadeir/) },
  { key: 'vinhos', label: 'Vinhos', icon: 'wine', match: (p) => p.category === 'wine_bar' || has(p, 'vinhos') },
  { key: 'arabe', label: 'Árabe', icon: 'cloche', match: (p) => name(p, /[aá]rab|libanes|esfiha|sírio|sirio|kebab|shawarma/) || has(p, 'mediterranea') },
  { key: 'vegetariano', label: 'Vegetariano', icon: 'egg', match: (p) => has(p, 'vegetariana') || name(p, /vegan|veget/) },
  { key: 'brasileira', label: 'Brasileira', icon: 'cloche', match: (p) => has(p, 'brasileira') },
  { key: 'asiatica', label: 'Asiática', icon: 'sushi', match: (p) => has(p, 'asiatica') || has(p, 'japonesa') },
  { key: 'latina', label: 'Latina', icon: 'cloche', match: (p) => has(p, 'mexicana') || has(p, 'peruana') },
];

/**
 * A categoria do Explorar que representa uma cozinha, para dar a ela o mesmo
 * ícone e a mesma cor. Cozinhas sem categoria própria usam a "Contemporânea", a mais genérica.
 */
const CUISINE_CATEGORY: Record<string, DesignCategoryKey> = {
  japonesa: 'japones',
  brasileira: 'brasileira',
  asiatica: 'asiatica',
  mexicana: 'latina',
  peruana: 'latina',
  italiana: 'italiana',
  vegetariana: 'vegetariano',
  vinhos: 'vinhos',
  mediterranea: 'arabe',
  francesa: 'contemporanea',
  contemporanea: 'contemporanea',
  cervejaria: 'bares',
  coqueteis: 'bares',
};

export function categoryForCuisine(cuisine: string): DesignCategory {
  return categoryByKey(CUISINE_CATEGORY[cuisine] ?? 'contemporanea') as DesignCategory;
}

/** As 8 que aparecem na grade do Explorar. */
export const EXPLORE_GRID: DesignCategoryKey[] = ['bares', 'japones', 'pizza', 'cafes', 'brunch', 'hamburguer', 'doces', 'vinhos'];

export function categoryByKey(k: string): DesignCategory | undefined {
  return DESIGN_CATEGORIES.find((c) => c.key === k);
}
