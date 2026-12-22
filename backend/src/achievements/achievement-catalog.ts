import { AchievementCategory, PlaceCategory } from '@prisma/client';

/**
 * Catálogo de conquistas do noma.
 *
 * São 18 conquistas em 5 grupos (avaliar, explorar, ocasiões, social, tempo).
 * Quase todas sobem de nível — bronze, prata, ouro e platina — e `tiers` traz a
 * meta de cada um, em ordem. "Primeira mordida" é a única de nível único.
 *
 * Manter a regra de progresso junto da definição evita o problema clássico de
 * cadastrar uma conquista no banco e esquecer de somar o progresso.
 */
export interface AchievementStats {
  /** Reviews publicadas pelo usuário, com dados do lugar. */
  reviews: {
    pricePerPerson: number;
    photos: string[];
    companions: unknown;
    createdAt: Date;
    place: {
      id: string;
      name: string;
      category: PlaceCategory;
      cuisine: string[];
      city: string;
      priceLevel: number;
      primaryType: string | null;
      googleTypes: string[];
    };
  }[];
  /** Lugares em que a primeira review publicada é deste usuário. */
  pioneerCount: number;
  publicListCount: number;
  likesReceived: number;
  userCreatedAt: Date;
  now: Date;
}

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  /** Mantido no banco por compatibilidade; o app desenha a ilustração pela `key`. */
  icon: string;
  category: AchievementCategory;
  /** Meta de cada nível, crescente. Um item só = conquista única. */
  tiers: number[];
  progress: (stats: AchievementStats) => number;
}

// ---------------------------------------------------------------------------
// Classificação dos lugares
// ---------------------------------------------------------------------------

type ReviewedPlace = AchievementStats['reviews'][number]['place'];

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const hasType = (p: ReviewedPlace, types: string[]) =>
  types.some((t) => p.primaryType === t || p.googleTypes.includes(t));

const nameMatches = (p: ReviewedPlace, pattern: RegExp) => pattern.test(normalize(p.name));

/** Cafés, padarias e brunches. */
const isMorning = (p: ReviewedPlace) =>
  p.category === PlaceCategory.cafe ||
  p.category === PlaceCategory.bakery ||
  hasType(p, ['brunch_restaurant', 'breakfast_restaurant', 'coffee_shop', 'cafe', 'bakery']) ||
  nameMatches(p, /\bbrunch\b/);

/** Bares e coquetelarias. */
const isNightlife = (p: ReviewedPlace) =>
  p.category === PlaceCategory.bar ||
  p.category === PlaceCategory.wine_bar ||
  p.category === PlaceCategory.speakeasy ||
  p.category === PlaceCategory.rooftop ||
  p.cuisine.includes('coqueteis');

/**
 * Botecos. Não há categoria própria nas fontes abertas nem no Google, então
 * vale o nome ("Boteco", "Botequim", "Buteco") ou o bar simples de comida
 * brasileira ou cervejaria.
 */
const isBoteco = (p: ReviewedPlace) =>
  nameMatches(p, /\b(boteco|botequim|buteco|botiquim)\b/) ||
  (p.category === PlaceCategory.bar &&
    p.priceLevel <= 2 &&
    (p.cuisine.includes('brasileira') || p.cuisine.includes('cervejaria')));

/** Sobremesas e docerias. */
const isDessert = (p: ReviewedPlace) =>
  hasType(p, [
    'dessert_shop',
    'dessert_restaurant',
    'ice_cream_shop',
    'confectionery',
    'chocolate_shop',
    'candy_store',
    'donut_shop',
  ]) || nameMatches(p, /\b(doceria|confeitaria|sorveteria|gelato|gelateria|brigaderia|chocolateria|patisserie|doces)\b/);

/** Alta gastronomia e menus-degustação. */
const isFineDining = (p: ReviewedPlace) =>
  p.priceLevel >= 4 || hasType(p, ['fine_dining_restaurant']);

const countPlaces = (s: AchievementStats, test: (p: ReviewedPlace) => boolean) =>
  s.reviews.filter((r) => test(r.place)).length;

const distinct = <T>(values: T[]) => new Set(values).size;

// ---------------------------------------------------------------------------
// Contas que não são um simples filtro
// ---------------------------------------------------------------------------

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * A maior sequência de semanas seguidas com pelo menos uma review publicada.
 * A semana começa na segunda (o epoch cai numa quinta, daí os 3 dias).
 * É a maior sequência já feita, não a atual — conquista não regride.
 */
function longestWeekStreak(s: AchievementStats): number {
  const weeks = [
    ...new Set(
      s.reviews.map((r) => Math.floor((r.createdAt.getTime() + 3 * 24 * 60 * 60 * 1000) / WEEK_MS)),
    ),
  ].sort((a, b) => a - b);

  let best = 0;
  let run = 0;
  for (let i = 0; i < weeks.length; i += 1) {
    run = i > 0 && weeks[i] === weeks[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** O maior número de reviews num mesmo lugar. */
function mostVisits(s: AchievementStats): number {
  const byPlace = new Map<string, number>();
  for (const r of s.reviews) byPlace.set(r.place.id, (byPlace.get(r.place.id) ?? 0) + 1);
  return Math.max(0, ...byPlace.values());
}

function yearsOnNoma(s: AchievementStats): number {
  const ms = s.now.getTime() - s.userCreatedAt.getTime();
  return Math.max(0, Math.floor(ms / (365.25 * 24 * 60 * 60 * 1000)));
}

const hasCompanions = (companions: unknown) =>
  Array.isArray(companions) && companions.length > 0;

// ---------------------------------------------------------------------------
// O catálogo — na ordem em que aparece no app.
// ---------------------------------------------------------------------------

const { review, explore, occasion, social, time } = AchievementCategory;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // ----- avaliar -----
  {
    key: 'first_bite',
    title: 'Primeira mordida',
    description: 'Publicou a primeira avaliação no noma. O começo de tudo.',
    icon: 'first_bite',
    category: review,
    tiers: [1],
    progress: (s) => (s.reviews.length > 0 ? 1 : 0),
  },
  {
    key: 'critic',
    title: 'Crítico',
    description: 'Avaliações publicadas. Cada lugar ganha a sua opinião.',
    icon: 'critic',
    category: review,
    tiers: [5, 25, 50, 100],
    progress: (s) => s.reviews.length,
  },
  {
    key: 'photographer',
    title: 'Fotógrafo',
    description: 'Fotos publicadas nas avaliações. Quem vê, já sente o sabor.',
    icon: 'photographer',
    category: review,
    tiers: [10, 50, 150, 400],
    progress: (s) => s.reviews.reduce((sum, r) => sum + r.photos.length, 0),
  },
  {
    key: 'pioneer',
    title: 'Pioneiro',
    description: 'Foi a primeira pessoa a avaliar um lugar no noma.',
    icon: 'pioneer',
    category: review,
    tiers: [1, 5, 15, 30],
    progress: (s) => s.pioneerCount,
  },
  {
    key: 'streak',
    title: 'Constância',
    description: 'Semanas seguidas com pelo menos uma avaliação.',
    icon: 'streak',
    category: review,
    tiers: [4, 12, 26, 52],
    progress: longestWeekStreak,
  },

  // ----- explorar -----
  {
    key: 'explorer',
    title: 'Explorador',
    description: 'Lugares diferentes visitados e avaliados.',
    icon: 'explorer',
    category: explore,
    tiers: [10, 30, 75, 150],
    progress: (s) => distinct(s.reviews.map((r) => r.place.id)),
  },
  {
    key: 'traveler',
    title: 'Viajante',
    description: 'Cidades diferentes com pelo menos uma avaliação.',
    icon: 'traveler',
    category: explore,
    tiers: [2, 5, 10, 20],
    progress: (s) => distinct(s.reviews.map((r) => normalize(r.place.city.trim()))),
  },
  {
    key: 'palate',
    title: 'Paladar',
    description: 'Tipos de cozinha diferentes avaliados.',
    icon: 'palate',
    category: explore,
    tiers: [3, 8, 15, 25],
    progress: (s) => distinct(s.reviews.flatMap((r) => r.place.cuisine)),
  },
  {
    key: 'regular',
    title: 'Freguês',
    description: 'Visitas ao mesmo lugar. A casa já sabe o seu pedido.',
    icon: 'regular',
    category: explore,
    tiers: [3, 5, 10, 20],
    progress: mostVisits,
  },

  // ----- ocasiões -----
  {
    key: 'early_bird',
    title: 'Madrugador',
    description: 'Avaliações de cafés, padarias e brunches.',
    icon: 'early_bird',
    category: occasion,
    tiers: [3, 10, 25, 50],
    progress: (s) => countPlaces(s, isMorning),
  },
  {
    key: 'bohemian',
    title: 'Boêmio',
    description: 'Noites em bares e coquetelarias.',
    icon: 'bohemian',
    category: occasion,
    tiers: [5, 20, 50, 100],
    progress: (s) => countPlaces(s, isNightlife),
  },
  {
    key: 'boteco',
    title: 'Boteco raiz',
    description: 'Botecos avaliados: chope gelado e petisco no balcão.',
    icon: 'boteco',
    category: occasion,
    tiers: [3, 10, 25, 50],
    progress: (s) => countPlaces(s, isBoteco),
  },
  {
    key: 'sweet_tooth',
    title: 'Formiguinha',
    description: 'Sobremesas e docerias avaliadas.',
    icon: 'sweet_tooth',
    category: occasion,
    tiers: [3, 10, 25, 50],
    progress: (s) => countPlaces(s, isDessert),
  },
  {
    key: 'gourmet',
    title: 'Gourmet',
    description: 'Restaurantes de alta gastronomia e menus-degustação.',
    icon: 'gourmet',
    category: occasion,
    tiers: [1, 5, 10, 25],
    progress: (s) => countPlaces(s, isFineDining),
  },

  // ----- social -----
  {
    key: 'influencer',
    title: 'Influente',
    description: 'Curtidas recebidas nas suas avaliações.',
    icon: 'influencer',
    category: social,
    tiers: [25, 100, 500, 2000],
    progress: (s) => s.likesReceived,
  },
  {
    key: 'full_table',
    title: 'Mesa cheia',
    description: 'Visitas com amigos marcados na avaliação.',
    icon: 'full_table',
    category: social,
    tiers: [3, 10, 25, 60],
    progress: (s) => s.reviews.filter((r) => hasCompanions(r.companions)).length,
  },
  {
    key: 'curator',
    title: 'Curador',
    description: 'Listas públicas criadas para outras pessoas seguirem.',
    icon: 'curator',
    category: social,
    tiers: [1, 3, 10, 25],
    progress: (s) => s.publicListCount,
  },

  // ----- tempo -----
  {
    key: 'veteran',
    title: 'Veterano',
    description: 'Anos de noma. Como um bom vinho, melhora com o tempo.',
    icon: 'veteran',
    category: time,
    tiers: [1, 2, 3, 5],
    progress: yearsOnNoma,
  },
];

export const ACHIEVEMENT_BY_KEY = new Map(ACHIEVEMENTS.map((a) => [a.key, a]));

/** A meta do último nível — é até onde o progresso é contado. */
export const maxTarget = (def: AchievementDefinition) => def.tiers[def.tiers.length - 1];
