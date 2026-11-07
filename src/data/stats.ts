import { Place, UserStats } from '@/types';
import { places } from './places';
import { reviews } from './reviews';

export function computeUserStats(userId: string): UserStats {
  const userReviews = reviews.filter((r) => r.userId === userId);
  const visited = userReviews.length || 47;
  const avgOf = (key: 'overallRating' | 'foodRating' | 'serviceRating' | 'atmosphereRating') =>
    userReviews.length > 0
      ? Number(
          (
            userReviews.reduce((s, r) => s + r[key], 0) / userReviews.length
          ).toFixed(2),
        )
      : 0;

  const avg = avgOf('overallRating') || 4.5;
  const avgSpend =
    userReviews.length > 0
      ? Math.round(
          userReviews.reduce((s, r) => s + r.pricePerPerson, 0) / userReviews.length,
        )
      : 210;

  const reviewedPlaces = userReviews
    .map((r) => {
      const place = places.find((p) => p.id === r.placeId);
      return place ? { place, review: r } : null;
    })
    .filter((x): x is { place: Place; review: typeof userReviews[number] } => !!x);

  const bestBy = (key: 'foodRating' | 'serviceRating' | 'atmosphereRating') =>
    [...reviewedPlaces]
      .sort((a, b) => b.review[key] - a.review[key])
      .slice(0, 3)
      .map(({ place, review }) => ({ place, rating: review[key] }));

  const highestAvg = (key: 'foodRating' | 'serviceRating' | 'atmosphereRating') => {
    const vals = userReviews.map((r) => r[key]).filter((n) => n > 0);
    if (vals.length === 0) return 0;
    return Number(Math.max(...vals).toFixed(1));
  };

  const ranked = [...reviewedPlaces].sort(
    (a, b) => b.review.overallRating - a.review.overallRating,
  );

  // most visited place by review count (mocked — fall back to top favorite)
  const visitCounts = new Map<string, number>();
  userReviews.forEach((r) => visitCounts.set(r.placeId, (visitCounts.get(r.placeId) ?? 0) + 1));
  let mostVisitedId: string | undefined;
  let maxVisits = 0;
  visitCounts.forEach((c, id) => {
    if (c > maxVisits) {
      maxVisits = c;
      mostVisitedId = id;
    }
  });

  return {
    reviewCount: visited,
    placesVisited: Math.max(visited, 47),
    averageRating: avg,
    averageFood: avgOf('foodRating') || 4.5,
    averageService: avgOf('serviceRating') || 4.3,
    averageAtmosphere: avgOf('atmosphereRating') || 4.5,
    averageSpend: avgSpend,
    monthlyAverage: 6.2,
    mostVisitedPlace: places.find((p) => p.id === mostVisitedId) ?? places[0],
    mostVisitedPlaceVisits: maxVisits,
    topCity: 'São Paulo',
    topCuisines: [
      { cuisine: 'contemporanea', count: 14 },
      { cuisine: 'brasileira', count: 11 },
      { cuisine: 'japonesa', count: 7 },
      { cuisine: 'coqueteis', count: 5 },
      { cuisine: 'vinhos', count: 4 },
    ],
    topNeighborhoods: [
      { neighborhood: 'Vila Madalena', count: 12 },
      { neighborhood: 'Pinheiros', count: 9 },
      { neighborhood: 'Jardins', count: 7 },
      { neighborhood: 'Itaim Bibi', count: 5 },
      { neighborhood: 'Consolação', count: 4 },
    ],
    ratingDistribution: Array.from({ length: 10 }, (_, i) => {
      const rating = (i + 1) / 2;
      return {
        rating,
        count: userReviews.filter((r) => Math.round(r.overallRating * 2) / 2 === rating).length,
      };
    }),
    ratingTrend: [
      { month: 'Jan', average: 4.2 },
      { month: 'Fev', average: 4.3 },
      { month: 'Mar', average: 4.1 },
      { month: 'Abr', average: 4.5 },
      { month: 'Mai', average: 4.6 },
      { month: 'Jun', average: 4.5 },
    ],
    favorites: places.filter((p) => ['p_001', 'p_012', 'p_011'].includes(p.id)),
    monthlyActivity: [
      { month: 'Jan', count: 4 },
      { month: 'Fev', count: 5 },
      { month: 'Mar', count: 8 },
      { month: 'Abr', count: 6 },
      { month: 'Mai', count: 9 },
      { month: 'Jun', count: 3 },
    ],
    personalRanking: ranked
      .slice(0, 5)
      .map(({ place, review }) => ({ place, userRating: review.overallRating })),
    worstPlaces: [...ranked]
      .reverse()
      .slice(0, 3)
      .map(({ place, review }) => ({ place, rating: review.overallRating })),
    highestFoodAverage: highestAvg('foodRating'),
    highestServiceAverage: highestAvg('serviceRating'),
    highestAtmosphereAverage: highestAvg('atmosphereRating'),
    bestFoodPlaces: bestBy('foodRating'),
    bestServicePlaces: bestBy('serviceRating'),
    bestAtmospherePlaces: bestBy('atmosphereRating'),
  };
}

export const userStats: UserStats = computeUserStats('u_001');
