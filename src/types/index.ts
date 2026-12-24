export type PlaceCategory =
  | 'restaurant'
  | 'bar'
  | 'cafe'
  | 'bakery'
  | 'rooftop'
  | 'wine_bar'
  | 'speakeasy';

export type PriceLevel = 1 | 2 | 3 | 4;

export type CuisineType =
  | 'italiana'
  | 'japonesa'
  | 'brasileira'
  | 'francesa'
  | 'mexicana'
  | 'peruana'
  | 'mediterranea'
  | 'contemporanea'
  | 'asiatica'
  | 'vegetariana'
  | 'cervejaria'
  | 'coqueteis'
  | 'vinhos';

export type SavedListType = 'want_to_go' | 'favorites' | 'visited';

/**
 * Comodidades do lugar, exibidas na aba "Informações" e usadas como filtro de
 * múltipla escolha no Explorar. O rótulo e o ícone de cada uma vivem em
 * `src/data/amenities.ts`.
 */
export type AmenityId =
  | 'vale_refeicao'
  | 'estacionamento'
  | 'reservas'
  | 'area_externa'
  | 'pet_friendly'
  | 'acessivel'
  | 'wifi'
  | 'ar_condicionado'
  | 'vegetariano'
  | 'musica_ao_vivo'
  | 'delivery'
  | 'cartao';

/** Snapshot of a list the user saved, so "Salvos" renders without a lookup. */
export interface SavedList {
  id: string;
  title: string;
  coverImage?: string;
  placeCount: number;
  authorName?: string;
  authorUsername?: string;
  isRanked?: boolean;
  /** Capas dos primeiros lugares, para a colagem. */
  coverPhotos?: string[];
  savedAt: string;
}

/** Por que um lugar saiu das vitrines. Espelha o enum do backend. */
export type PlaceHiddenReason =
  | 'closed_permanently'
  | 'closed_temporarily'
  | 'duplicate'
  | 'reported';

/** Quem está servindo a capa de um lugar hoje. Espelha o enum do backend. */
export type CoverImageSource = 'noma_user' | 'noma_admin' | 'fallback';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  bio?: string;
  avatar: string;
  followers: number;
  following: number;
  reviewCount: number;
  placesVisited: number;
  city: string;
  badges: BadgeId[];
  favoriteCuisines: CuisineType[];
  /** Escolhidas em Editar perfil (chaves das categorias do app). */
  preferredCuisines?: string[];
  /** @ sem arroba. */
  instagram?: string;
  tiktok?: string;
  favoritePlaces: string[];
  averageRating: number;
  joinedAt: string;
}

export type BadgeId =
  | 'explorer'
  | 'bar_critic'
  | 'top_reviewer'
  | 'early_adopter'
  | 'gourmet'
  | 'night_owl'
  | 'globetrotter';

export interface Badge {
  id: BadgeId;
  label: string;
  description: string;
  icon: string;
}

export type AchievementCategory = 'review' | 'explore' | 'occasion' | 'social' | 'time';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  isUnlocked: boolean;
  currentProgress: number;
  targetProgress: number;
  /** Meta de cada nível (bronze → platina). Um item só = conquista única. */
  tiers?: number[];
  unlockedAt?: string;
  category: AchievementCategory;
}

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  cuisine: CuisineType[];
  priceLevel: PriceLevel;
  rating: number;
  reviewCount: number;
  totalVisits: number;
  address: string;
  neighborhood: string;
  city: string;
  coordinates: Coordinates;
  coverImage: string;
  /**
   * Procedência da capa. `fallback` significa que nenhuma foto real existe —
   * o `RestaurantImage` desenha a peça da marca em vez de uma imagem quebrada.
   */
  coverImageSource?: CoverImageSource;
  /** Preenchido quando o lugar saiu das vitrines (fechou, duplicata...). */
  hiddenReason?: PlaceHiddenReason;
  /** Crédito exigido pela fonte da foto — exibido na página do lugar. */
  coverAttributionText?: string;
  coverAttributionUri?: string;
  /**
   * Foto do Google resolvida ao vivo pelo backend, só na página do lugar e só
   * na Zona Oeste.
   *
   * Fica em campo separado de `coverImage` de propósito: é conteúdo de
   * terceiro, exige o crédito visível que vem junto, e não pode ser
   * reaproveitado em card, lista ou compartilhamento. A URL tem validade e não
   * deve ser guardada — chega a cada abertura da página.
   */
  googlePhoto?: {
    url: string;
    attributionText?: string;
    attributionUri?: string;
  };
  /**
   * Horário de funcionamento vindo do Google, resolvido ao vivo pelo backend,
   * só na página do lugar e só na Zona Oeste.
   *
   * Separado de `hours` de propósito: `hours` vem do OpenStreetMap e pode ser
   * guardado; este não pode, chega a cada abertura da página e exige crédito
   * ao Google Maps onde aparece. Use `resolvePlaceHours()` para ler os dois
   * sem a tela precisar saber qual é qual.
   */
  googleHours?: {
    /** Já calculado pelo Google no fuso do estabelecimento. */
    openNow?: boolean;
    /** Uma linha por dia, em pt-BR, começando na segunda. */
    weekdayDescriptions: string[];
  };
  photos: string[];
  description: string;
  hours?: string;
  phone?: string;
  website?: string;
  instagram?: string;
  /** place_id do Google — usado no card do Places UI Kit e no link do Maps. */
  googlePlaceId?: string;
  /** Distrito oficial (GeoSampa) — o bairro de exibição fica em `neighborhood`. */
  district?: string;
  /** Confiança (0–1) da fonte aberta de que o lugar existe. */
  sourceConfidence?: number;
  amenities?: AmenityId[];
  rank?: number;
  friendsVisitedIds?: string[];
  /** Amigos que têm o lugar em Salvos (só no detalhe do lugar). */
  friendsSavedIds?: string[];
  averageOverallRating: number;
  averageFoodRating: number;
  averageServiceRating: number;
  averageAtmosphereRating: number;
  averagePricePerPerson: number;
  friendsOverallRating?: number;
  friendsFoodRating?: number;
  friendsServiceRating?: number;
  friendsAtmosphereRating?: number;
}

export interface ReviewPhoto {
  uri: string;
}

export interface Companion {
  /** userId when the companion is a friend on noma, undefined for a guest */
  id?: string;
  name: string;
}

export interface Review {
  id: string;
  userId: string;
  placeId: string;
  overallRating: number;
  foodRating: number;
  serviceRating: number;
  atmosphereRating: number;
  pricePerPerson: number;
  reviewText: string;
  visitDate: string;
  companions: Companion[];
  photos: ReviewPhoto[];
  /** Comodidades que a pessoa viu no lugar. */
  amenities?: AmenityId[];
  /**
   * Link de um vídeo do TikTok sobre a visita.
   *
   * Só o link — o app abre o TikTok, não reproduz nada embutido. O backend
   * valida o host; aqui é só transporte.
   */
  tiktokUrl?: string | null;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  /** relações embutidas quando vindas do backend */
  user?: User;
  place?: Place;
}

export interface SavedPlace {
  placeId: string;
  listType: SavedListType;
  savedAt: string;
}

export interface PlaceList {
  id: string;
  userId: string;
  title: string;
  description?: string;
  /** ordered place ids — index defines the manual ranking */
  placeIds: string[];
  rankedPlaces: string[];
  /** true quando a ordem de placeIds é um ranking (persistido no backend). */
  isRanked?: boolean;
  isPublic: boolean;
  coverImage?: string;
  /** Quantas pessoas salvaram a lista. */
  savesCount?: number;
  /** Dica de cada lugar, por placeId. */
  notes?: Record<string, string>;
  /** Capas próprias dos primeiros lugares (colagem do card). */
  coverPhotos?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  title: string;
  description?: string;
  coverImage: string;
  creatorId: string;
  /** ordered place ids — index defines the ranking when isRanked */
  placeIds: string[];
  isRanked: boolean;
  likes: number;
}

export interface UserStats {
  reviewCount: number;
  placesVisited: number;
  averageRating: number;
  averageFood: number;
  averageService: number;
  averageAtmosphere: number;
  averageSpend: number;
  monthlyAverage: number;
  mostVisitedPlace?: Place;
  /** Quantas vezes o usuário avaliou o lugar mais visitado. */
  mostVisitedPlaceVisits?: number;
  topCity?: string;
  topCuisines: { cuisine: CuisineType; count: number }[];
  topNeighborhoods: { neighborhood: string; count: number }[];
  ratingDistribution: { rating: number; count: number }[];
  ratingTrend: { month: string; average: number }[];
  favorites: Place[];
  monthlyActivity: { month: string; count: number }[];
  personalRanking: { place: Place; userRating: number }[];
  worstPlaces: { place: Place; rating: number }[];
  highestFoodAverage: number;
  highestServiceAverage: number;
  highestAtmosphereAverage: number;
  bestFoodPlaces: { place: Place; rating: number }[];
  bestServicePlaces: { place: Place; rating: number }[];
  bestAtmospherePlaces: { place: Place; rating: number }[];
}

export interface RankingEntry {
  rank: number;
  place: Place;
  averageRating: number;
  reviewCount: number;
}

export interface FriendRanking {
  rank: number;
  user: User;
  reviewCount: number;
  placesVisited: number;
  averageRating: number;
}

export type RankingScope = 'city' | 'neighborhood';
export type RankingTab = 'restaurants' | 'bars' | 'friends';

export interface RankingFilter {
  scopeType: RankingScope;
  selectedCity: string;
  selectedNeighborhood: string;
  selectedTab: RankingTab;
}
