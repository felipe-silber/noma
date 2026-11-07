import { AchievementCategory, PlaceCategory } from '@prisma/client';

/**
 * Catálogo de conquistas do noma.
 *
 * Cada conquista declara a meta e como o progresso é calculado a partir da
 * atividade real do usuário. Manter a regra junto da definição evita o problema
 * clássico de cadastrar uma conquista no banco e esquecer de somar o progresso.
 */
export interface AchievementStats {
  /** Reviews publicadas pelo usuário, com dados do lugar. */
  reviews: {
    overallRating: number;
    pricePerPerson: number;
    reviewText: string | null;
    photos: string[];
    companions: unknown;
    visitDate: Date;
    createdAt: Date;
    place: {
      id: string;
      category: PlaceCategory;
      cuisine: string[];
      neighborhood: string;
      city: string;
      priceLevel: number;
    };
  }[];
  listCount: number;
  favoriteCount: number;
  followingCount: number;
  savedCount: number;
  likesReceived: number;
}

export interface AchievementDefinition {
  key: string;
  title: string;
  description: string;
  icon: string;
  targetProgress: number;
  category: AchievementCategory;
  /** Progresso atual (o serviço limita ao alvo). */
  progress: (stats: AchievementStats) => number;
}

const BAR_CATEGORIES: PlaceCategory[] = [
  PlaceCategory.bar,
  PlaceCategory.wine_bar,
  PlaceCategory.speakeasy,
];

const countByCuisine = (stats: AchievementStats, cuisine: string) =>
  stats.reviews.filter((r) => r.place.cuisine.includes(cuisine)).length;

const countByCategory = (stats: AchievementStats, categories: PlaceCategory[]) =>
  stats.reviews.filter((r) => categories.includes(r.place.category)).length;

const distinct = <T>(values: T[]) => new Set(values).size;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // ----- primeiros passos -----
  {
    key: 'a_first_review',
    title: 'Primeira Mordida',
    description: 'Publique seu primeiro review.',
    icon: '🍽️',
    targetProgress: 1,
    category: AchievementCategory.reviews,
    progress: (s) => (s.reviews.length > 0 ? 1 : 0),
  },
  {
    key: 'a_first_list',
    title: 'Curador Iniciante',
    description: 'Crie sua primeira lista de lugares.',
    icon: '📋',
    targetProgress: 1,
    category: AchievementCategory.reviews,
    progress: (s) => Math.min(s.listCount, 1),
  },
  {
    key: 'a_first_favorite',
    title: 'Tem Favorito',
    description: 'Marque um lugar como favorito.',
    icon: '❤️',
    targetProgress: 1,
    category: AchievementCategory.exploration,
    progress: (s) => Math.min(s.favoriteCount, 1),
  },

  // ----- volume de reviews -----
  {
    key: 'a_reviewer_10',
    title: 'Crítico de Bolso',
    description: 'Publique 10 reviews.',
    icon: '✍️',
    targetProgress: 10,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.length,
  },
  {
    key: 'a_top_reviewer',
    title: 'Top Reviewer',
    description: 'Publique 30 reviews na comunidade.',
    icon: '⭐',
    targetProgress: 30,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.length,
  },
  {
    key: 'a_reviewer_100',
    title: 'Voz da Cidade',
    description: 'Publique 100 reviews.',
    icon: '🏆',
    targetProgress: 100,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.length,
  },
  {
    key: 'a_storyteller',
    title: 'Contador de Histórias',
    description: 'Escreva 10 reviews com mais de 200 caracteres.',
    icon: '📖',
    targetProgress: 10,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.filter((r) => (r.reviewText?.length ?? 0) > 200).length,
  },
  {
    key: 'a_photographer',
    title: 'Fotógrafo Gastronômico',
    description: 'Publique 15 reviews com foto.',
    icon: '📸',
    targetProgress: 15,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.filter((r) => r.photos.length > 0).length,
  },
  {
    key: 'a_liked',
    title: 'Bem Recomendado',
    description: 'Receba 50 curtidas nos seus reviews.',
    icon: '👏',
    targetProgress: 50,
    category: AchievementCategory.reviews,
    progress: (s) => s.likesReceived,
  },

  // ----- exploração -----
  {
    key: 'a_explorer_sp',
    title: 'Explorador de São Paulo',
    description: 'Avalie 20 lugares diferentes.',
    icon: '🧭',
    targetProgress: 20,
    category: AchievementCategory.exploration,
    progress: (s) => distinct(s.reviews.map((r) => r.place.id)),
  },
  {
    key: 'a_neighborhood_hopper',
    title: 'Andarilho dos Bairros',
    description: 'Avalie lugares em 12 bairros diferentes.',
    icon: '📍',
    targetProgress: 12,
    category: AchievementCategory.exploration,
    progress: (s) => distinct(s.reviews.map((r) => r.place.neighborhood)),
  },
  {
    key: 'a_city_hopper',
    title: 'Fora do Mapa',
    description: 'Avalie lugares em 3 cidades diferentes.',
    icon: '🌎',
    targetProgress: 3,
    category: AchievementCategory.exploration,
    progress: (s) => distinct(s.reviews.map((r) => r.place.city)),
  },
  {
    key: 'a_collector',
    title: 'Colecionador',
    description: 'Crie 5 listas de lugares.',
    icon: '🗂️',
    targetProgress: 5,
    category: AchievementCategory.exploration,
    progress: (s) => s.listCount,
  },
  {
    key: 'a_social',
    title: 'Boa Companhia',
    description: 'Registre 10 reviews com acompanhantes.',
    icon: '👥',
    targetProgress: 10,
    category: AchievementCategory.exploration,
    progress: (s) =>
      s.reviews.filter((r) => Array.isArray(r.companions) && r.companions.length > 0).length,
  },
  {
    key: 'a_follower',
    title: 'Em Boa Roda',
    description: 'Siga 10 pessoas no noma.',
    icon: '🤝',
    targetProgress: 10,
    category: AchievementCategory.exploration,
    progress: (s) => s.followingCount,
  },

  // ----- cozinhas -----
  {
    key: 'a_japanese_expert',
    title: 'Especialista em Japonês',
    description: 'Avalie 8 restaurantes japoneses.',
    icon: '🍣',
    targetProgress: 8,
    category: AchievementCategory.cuisine,
    progress: (s) => countByCuisine(s, 'japonesa'),
  },
  {
    key: 'a_brazilian_soul',
    title: 'Alma Brasileira',
    description: 'Avalie 15 restaurantes de cozinha brasileira.',
    icon: '🇧🇷',
    targetProgress: 15,
    category: AchievementCategory.cuisine,
    progress: (s) => countByCuisine(s, 'brasileira'),
  },
  {
    key: 'a_italian_lover',
    title: 'Andiamo',
    description: 'Avalie 10 restaurantes italianos.',
    icon: '🍝',
    targetProgress: 10,
    category: AchievementCategory.cuisine,
    progress: (s) => countByCuisine(s, 'italiana'),
  },
  {
    key: 'a_cuisine_variety',
    title: 'Paladar Curioso',
    description: 'Avalie lugares de 8 tipos de cozinha diferentes.',
    icon: '🌍',
    targetProgress: 8,
    category: AchievementCategory.cuisine,
    progress: (s) => distinct(s.reviews.flatMap((r) => r.place.cuisine)),
  },
  {
    key: 'a_sweet_tooth',
    title: 'Doce Vida',
    description: 'Avalie 5 padarias ou cafés.',
    icon: '🥐',
    targetProgress: 5,
    category: AchievementCategory.cuisine,
    progress: (s) => countByCategory(s, [PlaceCategory.bakery, PlaceCategory.cafe]),
  },

  // ----- bares -----
  {
    key: 'a_bar_critic',
    title: 'Crítico de Bares',
    description: 'Avalie 10 bares pela cidade.',
    icon: '🍸',
    targetProgress: 10,
    category: AchievementCategory.bars,
    progress: (s) => countByCategory(s, BAR_CATEGORIES),
  },
  {
    key: 'a_wine_lover',
    title: 'Apreciador de Vinhos',
    description: 'Avalie 5 wine bars da cidade.',
    icon: '🍷',
    targetProgress: 5,
    category: AchievementCategory.bars,
    progress: (s) => countByCategory(s, [PlaceCategory.wine_bar]),
  },
  {
    key: 'a_night_owl',
    title: 'Coruja',
    description: 'Avalie 5 speakeasies ou rooftops.',
    icon: '🌙',
    targetProgress: 5,
    category: AchievementCategory.bars,
    progress: (s) => countByCategory(s, [PlaceCategory.speakeasy, PlaceCategory.rooftop]),
  },

  // ----- constância e perfil de gasto -----
  {
    key: 'a_consistent_gourmet',
    title: 'Gourmet Consistente',
    description: 'Publique reviews em 5 meses diferentes.',
    icon: '📅',
    targetProgress: 5,
    category: AchievementCategory.consistency,
    progress: (s) => distinct(s.reviews.map((r) => r.visitDate.toISOString().slice(0, 7))),
  },
  {
    key: 'a_weekly_habit',
    title: 'Rotina Gastronômica',
    description: 'Publique reviews em 8 semanas diferentes.',
    icon: '🔁',
    targetProgress: 8,
    category: AchievementCategory.consistency,
    progress: (s) =>
      distinct(
        s.reviews.map((r) => {
          const date = r.visitDate;
          const week = Math.floor(date.getTime() / (7 * 24 * 60 * 60 * 1000));
          return week;
        }),
      ),
  },
  {
    key: 'a_fine_dining',
    title: 'Alta Gastronomia',
    description: 'Avalie 5 lugares de alto padrão (R$$$$).',
    icon: '🥂',
    targetProgress: 5,
    category: AchievementCategory.consistency,
    progress: (s) => s.reviews.filter((r) => r.place.priceLevel >= 4).length,
  },
  {
    key: 'a_budget_hunter',
    title: 'Caçador de Ofertas',
    description: 'Avalie 10 lugares gastando até R$ 50 por pessoa.',
    icon: '💸',
    targetProgress: 10,
    category: AchievementCategory.consistency,
    progress: (s) =>
      s.reviews.filter((r) => r.pricePerPerson > 0 && r.pricePerPerson <= 50).length,
  },
  {
    key: 'a_tough_critic',
    title: 'Crítico Exigente',
    description: 'Publique 10 reviews com nota abaixo de 3.',
    icon: '🧐',
    targetProgress: 10,
    category: AchievementCategory.reviews,
    progress: (s) => s.reviews.filter((r) => r.overallRating < 3).length,
  },
  {
    key: 'a_saver',
    title: 'Lista de Desejos',
    description: 'Salve 20 lugares para ir depois.',
    icon: '🔖',
    targetProgress: 20,
    category: AchievementCategory.exploration,
    progress: (s) => s.savedCount,
  },
];
