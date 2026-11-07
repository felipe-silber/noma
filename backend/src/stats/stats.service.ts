import { Injectable } from '@nestjs/common';
import { Place, Review } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { mapPlace } from '../common/serializers';

type ReviewWithPlace = Review & { place: Place };

function round2(n: number): number {
  return Number(n.toFixed(2));
}

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserStats(userId: string) {
    const reviews = (await this.prisma.review.findMany({
      where: { userId },
      include: { place: true },
      orderBy: { visitDate: 'asc' },
    })) as ReviewWithPlace[];

    const favorites = await this.prisma.favoritePlace.findMany({
      where: { userId },
      include: { place: true },
    });

    const count = reviews.length;
    const avgOf = (key: keyof Review) =>
      count > 0 ? round2(reviews.reduce((s, r) => s + (r[key] as number), 0) / count) : 0;

    const placesVisited = new Set(reviews.map((r) => r.placeId)).size;
    const averageSpend =
      count > 0 ? Math.round(reviews.reduce((s, r) => s + r.pricePerPerson, 0) / count) : 0;

    // Distribuição em meias estrelas (0.5 .. 5.0) — mesma granularidade que o
    // app permite dar na avaliação.
    const toHalf = (value: number) => Math.round(value * 2) / 2;
    const ratingDistribution = Array.from({ length: 10 }, (_, i) => {
      const rating = (i + 1) / 2;
      return {
        rating,
        count: reviews.filter((r) => toHalf(r.overallRating) === rating).length,
      };
    });

    // atividade e média por mês (YYYY-MM)
    const monthlyMap = new Map<string, { sum: number; count: number }>();
    for (const r of reviews) {
      const month = r.visitDate.toISOString().slice(0, 7);
      const entry = monthlyMap.get(month) ?? { sum: 0, count: 0 };
      entry.sum += r.overallRating;
      entry.count += 1;
      monthlyMap.set(month, entry);
    }
    const months = [...monthlyMap.keys()].sort();
    const monthlyActivity = months.map((month) => ({
      month,
      count: monthlyMap.get(month)!.count,
    }));
    const ratingTrend = months.map((month) => {
      const e = monthlyMap.get(month)!;
      return { month, average: round2(e.sum / e.count) };
    });
    const monthlyAverage =
      monthlyActivity.length > 0
        ? round2(count / monthlyActivity.length)
        : 0;

    // contagens por cozinha / bairro / cidade
    const cuisineCount = new Map<string, number>();
    const neighborhoodCount = new Map<string, number>();
    const cityCount = new Map<string, number>();
    const visitCount = new Map<string, number>();
    for (const r of reviews) {
      for (const c of r.place.cuisine) cuisineCount.set(c, (cuisineCount.get(c) ?? 0) + 1);
      neighborhoodCount.set(
        r.place.neighborhood,
        (neighborhoodCount.get(r.place.neighborhood) ?? 0) + 1,
      );
      cityCount.set(r.place.city, (cityCount.get(r.place.city) ?? 0) + 1);
      visitCount.set(r.placeId, (visitCount.get(r.placeId) ?? 0) + 1);
    }

    const topEntries = (map: Map<string, number>, n: number) =>
      [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

    const topCuisines = topEntries(cuisineCount, 5).map(([cuisine, c]) => ({ cuisine, count: c }));
    const topNeighborhoods = topEntries(neighborhoodCount, 5).map(([neighborhood, c]) => ({
      neighborhood,
      count: c,
    }));
    const topCity = topEntries(cityCount, 1)[0]?.[0];

    const mostVisitedEntry = topEntries(visitCount, 1)[0];
    const mostVisitedPlaceId = mostVisitedEntry?.[0];
    const mostVisitedPlace = mostVisitedPlaceId
      ? reviews.find((r) => r.placeId === mostVisitedPlaceId)?.place
      : undefined;
    // Quantas reviews o usuário deixou nesse lugar — um mesmo lugar pode ser
    // avaliado várias vezes.
    const mostVisitedPlaceVisits = mostVisitedEntry?.[1] ?? 0;

    // melhores/piores por nota dada pelo usuário
    const byOverall = [...reviews].sort((a, b) => b.overallRating - a.overallRating);
    const personalRanking = byOverall.slice(0, 10).map((r) => ({
      place: mapPlace(r.place),
      userRating: r.overallRating,
    }));
    const worstPlaces = [...byOverall]
      .reverse()
      .slice(0, 5)
      .map((r) => ({ place: mapPlace(r.place), rating: r.overallRating }));

    const bestBy = (key: keyof Review) =>
      [...reviews]
        .sort((a, b) => (b[key] as number) - (a[key] as number))
        .slice(0, 3)
        .map((r) => ({ place: mapPlace(r.place), rating: r[key] as number }));

    const highestAvg = (key: keyof Review) => {
      const vals = reviews.map((r) => r[key] as number).filter((n) => n > 0);
      return vals.length ? round2(Math.max(...vals)) : 0;
    };

    return {
      reviewCount: count,
      placesVisited,
      averageRating: avgOf('overallRating'),
      averageFood: avgOf('foodRating'),
      averageService: avgOf('serviceRating'),
      averageAtmosphere: avgOf('atmosphereRating'),
      averageSpend,
      monthlyAverage,
      mostVisitedPlace: mostVisitedPlace ? mapPlace(mostVisitedPlace) : undefined,
      mostVisitedPlaceVisits,
      topCity,
      topCuisines,
      topNeighborhoods,
      ratingDistribution,
      ratingTrend,
      favorites: favorites.map((f) => mapPlace(f.place)),
      monthlyActivity,
      personalRanking,
      worstPlaces,
      highestFoodAverage: highestAvg('foodRating'),
      highestServiceAverage: highestAvg('serviceRating'),
      highestAtmosphereAverage: highestAvg('atmosphereRating'),
      bestFoodPlaces: bestBy('foodRating'),
      bestServicePlaces: bestBy('serviceRating'),
      bestAtmospherePlaces: bestBy('atmosphereRating'),
    };
  }
}
