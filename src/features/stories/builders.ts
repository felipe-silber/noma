import { cuisineLabel } from '@/utils/format';
import { formatDate } from '@/ui';
import type { Place, Review, User } from '@/types';
import type { StoryList, StoryReview } from './types';

/**
 * A capa PRÓPRIA do lugar, se houver. Nunca a foto do Google: um story é uma imagem
 * exportada para o Instagram, e os termos da Places API não permitem reutilizá-la
 * fora do app. Sem foto própria devolve `null` e o template desenha a arte da marca.
 */
export function ownCover(place: Pick<Place, 'coverImage' | 'coverImageSource'>): string | null {
  return place.coverImageSource !== 'fallback' && place.coverImage ? place.coverImage : null;
}

const cuisineOf = (p: Place) => (p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : '');

/** ≈140 caracteres, cortando na última palavra inteira e fechando com "…". */
export function excerptOf(text?: string | null, max = 140): string {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).trimEnd()}…`;
}

/** Avaliação → dados do story. A foto da avaliação vem primeiro; depois a capa própria do lugar. */
export function buildReviewStory(review: Review, place: Place, author: User): StoryReview {
  const reviewPhoto = review.photos?.[0]?.uri ?? null;
  const cover = ownCover(place);
  const companions = review.companions ?? [];
  const withLabel = companions.length
    ? `${companions
        .slice(0, 2)
        .map((c) => c.name.split(' ')[0])
        .join(' e ')}${companions.length > 2 ? ` +${companions.length - 2}` : ''}`
    : undefined;
  return {
    kind: 'review',
    placeName: place.name,
    category: place.category,
    overall: review.overallRating,
    excerpt: excerptOf(review.reviewText),
    photoUri: reviewPhoto ?? cover,
    placePhotoUri: cover ?? reviewPhoto,
    cuisine: cuisineOf(place) || undefined,
    neighborhood: place.neighborhood || undefined,
    author: { username: author.username, avatarUri: author.avatar },
    dateLabel: formatDate(review.visitDate || review.createdAt),
    withLabel,
    food: review.foodRating,
    service: review.serviceRating,
    ambience: review.atmosphereRating,
  };
}

/** Lista → dados do story. */
export function buildListStory(
  list: { title: string; description?: string; isRanked?: boolean; coverImage?: string },
  places: Place[],
  author?: User,
): StoryList {
  return {
    kind: 'list',
    title: list.title,
    description: list.description || undefined,
    author: { username: author?.username ?? 'noma' },
    ranked: !!list.isRanked,
    coverUri: list.coverImage ?? null,
    places: places.map((p) => ({
      name: p.name,
      category: p.category,
      cuisine: cuisineOf(p),
      neighborhood: p.neighborhood,
      rating: p.averageOverallRating || p.rating || 0,
      photoUri: ownCover(p),
    })),
  };
}
