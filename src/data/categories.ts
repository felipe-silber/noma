import { CuisineType, Place, PlaceCategory } from '@/types';
import { places } from './places';

export interface ExploreCategory {
  id: string;
  label: string;
  emoji: string;
  image: string;
  cuisines?: CuisineType[];
  categories?: PlaceCategory[];
}

export const exploreCategories: ExploreCategory[] = [
  { id: 'japones', label: 'Japonês', emoji: '🍣', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800', cuisines: ['japonesa', 'asiatica'] },
  { id: 'italiano', label: 'Italiano', emoji: '🍝', image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=800', cuisines: ['italiana'] },
  { id: 'brasileiro', label: 'Brasileiro', emoji: '🇧🇷', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800', cuisines: ['brasileira'] },
  { id: 'frances', label: 'Francês', emoji: '🥐', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800', cuisines: ['francesa'] },
  { id: 'arabe', label: 'Árabe', emoji: '🧆', image: 'https://images.unsplash.com/photo-1633436375153-d7045cb93e38?w=800', cuisines: ['mediterranea'] },
  { id: 'mexicano', label: 'Mexicano', emoji: '🌮', image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800', cuisines: ['mexicana'] },
  { id: 'pizza', label: 'Pizza', emoji: '🍕', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800', cuisines: ['italiana'] },
  { id: 'burger', label: 'Burger', emoji: '🍔', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800', cuisines: ['cervejaria', 'brasileira'] },
  { id: 'cafe', label: 'Café', emoji: '☕️', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800', categories: ['cafe', 'bakery'] },
  { id: 'bar', label: 'Bar', emoji: '🍸', image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800', categories: ['bar', 'wine_bar', 'speakeasy'], cuisines: ['coqueteis', 'cervejaria', 'vinhos'] },
  { id: 'brunch', label: 'Brunch', emoji: '🥞', image: 'https://images.unsplash.com/photo-1533920379810-6bedac961555?w=800', categories: ['cafe', 'bakery'] },
  { id: 'vegetariano', label: 'Vegetariano', emoji: '🥗', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800', cuisines: ['vegetariana', 'mediterranea'] },
  { id: 'sobremesa', label: 'Sobremesa', emoji: '🍰', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=800', categories: ['bakery'] },
];

export function getExploreCategory(id: string): ExploreCategory | undefined {
  return exploreCategories.find((c) => c.id === id);
}

export function matchesCategory(place: Place, cat: ExploreCategory): boolean {
  const byCuisine = cat.cuisines?.some((c) => place.cuisine.includes(c)) ?? false;
  const byCategory = cat.categories?.includes(place.category) ?? false;
  return byCuisine || byCategory;
}

/**
 * Mesma regra de `matchesCategory`, mas aceitando a categoria como ela chega da
 * API (cozinhas e categorias como `string[]`). Um lugar entra se bater em
 * qualquer uma das duas listas.
 */
export function matchesApiCategory(
  place: Place,
  cat: { cuisines?: string[]; categories?: string[] },
): boolean {
  const byCuisine = cat.cuisines?.some((c) => (place.cuisine as string[]).includes(c)) ?? false;
  const byCategory = cat.categories?.includes(place.category) ?? false;
  return byCuisine || byCategory;
}

export function placesInCategory(id: string): Place[] {
  const cat = getExploreCategory(id);
  if (!cat) return [];
  return places.filter((p) => matchesCategory(p, cat));
}
