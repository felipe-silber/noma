import { Place, Review, User, List, ListPlace } from '@prisma/client';

/**
 * Conversores Prisma -> formato consumido pelo frontend (src/types).
 * Centralizar aqui evita duplicação e mantém o contrato consistente.
 */

type ReviewWithRelations = Review & {
  user?: User | null;
  place?: Place | null;
  _count?: { likes: number };
  likedByMe?: boolean;
};

export interface FriendAggregates {
  friendsVisitedIds?: string[];
  friendsOverallRating?: number;
  friendsFoodRating?: number;
  friendsServiceRating?: number;
  friendsAtmosphereRating?: number;
}

export function mapUser(user: User, counts?: {
  followers?: number;
  following?: number;
  reviewCount?: number;
  placesVisited?: number;
  averageRating?: number;
  favoriteCuisines?: string[];
  favoritePlaces?: string[];
}): Record<string, unknown> {
  return {
    id: user.id,
    username: user.username,
    name: user.displayName,
    email: user.email,
    bio: user.bio ?? undefined,
    avatar: user.avatarUrl ?? '',
    city: user.city ?? '',
    badges: user.badges ?? [],
    followers: counts?.followers ?? 0,
    following: counts?.following ?? 0,
    reviewCount: counts?.reviewCount ?? 0,
    placesVisited: counts?.placesVisited ?? 0,
    averageRating: counts?.averageRating ?? 0,
    favoriteCuisines: counts?.favoriteCuisines ?? [],
    // Escolhidas em Editar perfil (chaves das categorias do app).
    preferredCuisines: user.favoriteCuisines ?? [],
    instagram: user.instagram ?? undefined,
    tiktok: user.tiktok ?? undefined,
    favoritePlaces: counts?.favoritePlaces ?? [],
    joinedAt: user.createdAt.toISOString().slice(0, 10),
  };
}

export function mapPlace(
  place: Place,
  extra?: FriendAggregates & { rank?: number },
): Record<string, unknown> {
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    cuisine: place.cuisine,
    priceLevel: place.priceLevel,
    rating: place.averageOverallRating,
    reviewCount: place.totalReviews,
    totalVisits: place.totalVisits,
    address: place.address,
    neighborhood: place.neighborhood,
    city: place.city,
    coordinates: { latitude: place.latitude, longitude: place.longitude },
    coverImage: place.coverImageUrl ?? '',
    // Procedência da capa. O app usa para decidir entre foto e fallback da
    // noma — e para nunca passar imagem de terceiro por foto própria.
    coverImageSource: place.coverImageType,
    /// Nulo = funcionando. Preenchido, a tela avisa em vez de fingir que está
    /// tudo normal — alguém pode ter uma review antiga daquele lugar.
    hiddenReason: place.hiddenReason ?? undefined,
    photos: place.photos,
    description: place.description ?? '',
    hours: place.hours ?? undefined,
    phone: place.phone ?? undefined,
    website: place.website ?? undefined,
    instagram: place.instagram ?? undefined,
    googlePlaceId: place.googlePlaceId ?? undefined,
    district: place.district ?? undefined,
    sourceConfidence: place.sourceConfidence ?? undefined,
    amenities: place.amenities,
    rank: extra?.rank,
    friendsVisitedIds: extra?.friendsVisitedIds,
    averageOverallRating: place.averageOverallRating,
    averageFoodRating: place.averageFoodRating,
    averageServiceRating: place.averageServiceRating,
    averageAtmosphereRating: place.averageAtmosphereRating,
    averagePricePerPerson: place.averagePricePerPerson,
    friendsOverallRating: extra?.friendsOverallRating,
    friendsFoodRating: extra?.friendsFoodRating,
    friendsServiceRating: extra?.friendsServiceRating,
    friendsAtmosphereRating: extra?.friendsAtmosphereRating,
  };
}

export function mapReview(review: ReviewWithRelations): Record<string, unknown> {
  return {
    id: review.id,
    userId: review.userId,
    placeId: review.placeId,
    overallRating: review.overallRating,
    foodRating: review.foodRating,
    serviceRating: review.serviceRating,
    atmosphereRating: review.atmosphereRating,
    pricePerPerson: review.pricePerPerson,
    reviewText: review.reviewText ?? '',
    visitDate: review.visitDate.toISOString().slice(0, 10),
    companions: review.companions ?? [],
    photos: (review.photos ?? []).map((uri) => ({ uri })),
    amenities: review.amenities ?? [],
    // Link do vídeo no TikTok. Sem ele aqui a tela de detalhe nunca recebia o campo.
    tiktokUrl: review.tiktokUrl ?? null,
    createdAt: review.createdAt.toISOString().slice(0, 10),
    likes: review._count?.likes ?? review.likesCount,
    likedByMe: review.likedByMe ?? false,
    // Relações embutidas (quando carregadas) para o frontend não precisar
    // resolver autor/lugar separadamente.
    user: review.user ? mapUser(review.user) : undefined,
    place: review.place ? mapPlace(review.place) : undefined,
  };
}

type ListWithPlaces = List & {
  places?: (ListPlace & {
    place?: { coverImageUrl: string | null; coverImageType: string } | null;
  })[];
  _count?: { savedBy?: number };
};

/** Quantas capas a colagem do card de lista usa. */
const COLLAGE_SIZE = 3;

export function mapList(
  list: ListWithPlaces,
  /** Se quem está vendo já curtiu. Indefinido para requisições sem sessão. */
  likedByMe?: boolean,
): Record<string, unknown> {
  const ordered = [...(list.places ?? [])].sort((a, b) => a.position - b.position);
  const placeIds = ordered.map((lp) => lp.placeId);
  return {
    id: list.id,
    userId: list.userId,
    title: list.title,
    description: list.description ?? undefined,
    placeIds,
    // Só listas ranqueadas têm ranking; nas demais a ordem é a de inserção.
    rankedPlaces: list.isRanked ? placeIds : [],
    isRanked: list.isRanked,
    isPublic: list.isPublic,
    coverImage: list.coverImageUrl ?? undefined,
    likes: list.likesCount,
    likedByMe: likedByMe ?? false,
    // Dica de cada lugar ("Peça a mesa da varanda."), por placeId.
    notes: Object.fromEntries(ordered.filter((lp) => !!lp.note).map((lp) => [lp.placeId, lp.note as string])),
    // Quantas pessoas salvaram a lista ("[n] salvos" nos cards).
    savesCount: list._count?.savedBy ?? 0,
    // Capas próprias dos primeiros lugares, para a colagem do card. Só capa
    // da noma (nunca fallback): foto de terceiro não vai para card de lista.
    coverPhotos: ordered
      .map((lp) => lp.place)
      .filter((p): p is NonNullable<typeof p> => !!p?.coverImageUrl && p.coverImageType !== 'fallback')
      .slice(0, COLLAGE_SIZE)
      .map((p) => p.coverImageUrl as string),
    createdAt: list.createdAt.toISOString().slice(0, 10),
    updatedAt: list.updatedAt.toISOString().slice(0, 10),
  };
}
