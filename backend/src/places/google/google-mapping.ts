import { CuisineType, PlaceCategory } from '@prisma/client';
import { ExternalPlace } from './places-provider';

/**
 * Tradução do vocabulário do Google para o da noma.
 *
 * O Google tem centenas de `types`; a noma tem sete categorias e treze
 * cozinhas, porque é o que cabe num filtro que alguém usa. O que não casa vira
 * `restaurant` sem cozinha — melhor um lugar sem etiqueta do que um lugar com
 * etiqueta errada, que o usuário vê e perde confiança no catálogo.
 */

const CATEGORY_BY_TYPE: Record<string, PlaceCategory> = {
  bar: 'bar',
  pub: 'bar',
  night_club: 'bar',
  bar_and_grill: 'bar',
  wine_bar: 'wine_bar',
  cafe: 'cafe',
  coffee_shop: 'cafe',
  cat_cafe: 'cafe',
  dog_cafe: 'cafe',
  tea_house: 'cafe',
  bakery: 'bakery',
  dessert_shop: 'bakery',
  donut_shop: 'bakery',
  confectionery: 'bakery',
};

const CUISINE_BY_TYPE: Record<string, CuisineType> = {
  italian_restaurant: 'italiana',
  pizza_restaurant: 'italiana',
  japanese_restaurant: 'japonesa',
  sushi_restaurant: 'japonesa',
  ramen_restaurant: 'japonesa',
  brazilian_restaurant: 'brasileira',
  barbecue_restaurant: 'brasileira',
  french_restaurant: 'francesa',
  mexican_restaurant: 'mexicana',
  mediterranean_restaurant: 'mediterranea',
  greek_restaurant: 'mediterranea',
  middle_eastern_restaurant: 'mediterranea',
  lebanese_restaurant: 'mediterranea',
  turkish_restaurant: 'mediterranea',
  chinese_restaurant: 'asiatica',
  thai_restaurant: 'asiatica',
  korean_restaurant: 'asiatica',
  vietnamese_restaurant: 'asiatica',
  indonesian_restaurant: 'asiatica',
  asian_restaurant: 'asiatica',
  indian_restaurant: 'asiatica',
  vegetarian_restaurant: 'vegetariana',
  vegan_restaurant: 'vegetariana',
  wine_bar: 'vinhos',
  pub: 'cervejaria',
};

/** Categoria da noma para um lugar do Google. */
export function categoryFromGoogle(place: ExternalPlace): PlaceCategory {
  const types = [place.primaryType, ...place.types].filter(Boolean) as string[];
  for (const type of types) {
    const category = CATEGORY_BY_TYPE[type];
    if (category) return category;
  }
  return 'restaurant';
}

/** Cozinhas deduzidas dos `types` — pode vir vazio, e tudo bem. */
export function cuisineFromGoogle(place: ExternalPlace): CuisineType[] {
  const types = [place.primaryType, ...place.types].filter(Boolean) as string[];
  const found = new Set<CuisineType>();
  for (const type of types) {
    const cuisine = CUISINE_BY_TYPE[type];
    if (cuisine) found.add(cuisine);
  }
  return [...found];
}

export interface ParsedAddress {
  street: string;
  neighborhood: string;
  city: string;
  state?: string;
  country?: string;
}

/**
 * Quebra o `formattedAddress` do Google no formato brasileiro.
 *
 * "R. Fradique Coutinho, 1376 - Pinheiros, São Paulo - SP, 05416-001, Brasil"
 *  → rua "R. Fradique Coutinho, 1376", bairro "Pinheiros", cidade "São Paulo".
 *
 * É heurística: o Google não devolve os componentes separados na field mask
 * barata, e pedir `addressComponents` sobe a faixa de preço da chamada. Quando
 * a heurística falha, bairro e cidade ficam vazios — o lugar continua válido e
 * o painel administrativo pode corrigir.
 */
export function parseBrazilianAddress(formatted?: string): ParsedAddress {
  const empty: ParsedAddress = { street: '', neighborhood: '', city: '' };
  if (!formatted) return empty;

  const parts = formatted.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return empty;

  const result: ParsedAddress = { ...empty, street: parts[0] };

  if (parts[parts.length - 1]?.toLowerCase() === 'brasil' || parts[parts.length - 1]?.toLowerCase() === 'brazil') {
    result.country = 'Brasil';
    parts.pop();
  }

  // CEP ("05416-001") é descartável e só serve para marcar o fim do endereço.
  if (/^\d{5}-?\d{3}$/.test(parts[parts.length - 1] ?? '')) parts.pop();

  // "São Paulo - SP" costuma ser o último trecho restante.
  const cityPart = parts.pop();
  if (cityPart) {
    const [city, state] = cityPart.split(' - ').map((p) => p.trim());
    result.city = city ?? '';
    if (state) result.state = state;
  }

  // "1376 - Pinheiros": o bairro vem depois do traço no trecho do número.
  const dashIndex = parts.findIndex((p) => p.includes(' - '));
  if (dashIndex >= 0) {
    const [beforeDash, neighborhood] = parts[dashIndex].split(' - ').map((p) => p.trim());
    result.neighborhood = neighborhood ?? '';
    result.street = [...parts.slice(0, dashIndex), beforeDash].filter(Boolean).join(', ');
  } else {
    result.street = parts.join(', ');
  }

  return result;
}
