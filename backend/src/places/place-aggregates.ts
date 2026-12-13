import { Amenity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

function round2(n: number): number {
  return Number(n.toFixed(2));
}

/**
 * Recalcula as médias e contadores de um lugar a partir das suas reviews.
 * Chamado sempre que uma review é criada, editada ou removida.
 */
export async function recomputePlaceAggregates(
  prisma: PrismaService,
  placeId: string,
): Promise<void> {
  const reviews = await prisma.review.findMany({
    where: { placeId },
    select: {
      userId: true,
      overallRating: true,
      foodRating: true,
      serviceRating: true,
      atmosphereRating: true,
      pricePerPerson: true,
      amenities: true,
    },
  });

  const count = reviews.length;
  const avg = (key: keyof (typeof reviews)[number]) =>
    count > 0 ? round2(reviews.reduce((s, r) => s + (r[key] as number), 0) / count) : 0;

  // Comodidades: entra no lugar o que aparece em pelo menos 1/3 das reviews que
  // responderam a lista (e ao menos uma vez). Quem não marcou nada não conta,
  // para uma review sem resposta não "apagar" o que outras informaram.
  const answered = reviews.filter((r) => r.amenities.length > 0);
  const tally = new Map<Amenity, number>();
  for (const review of answered) {
    for (const amenity of review.amenities) tally.set(amenity, (tally.get(amenity) ?? 0) + 1);
  }
  const threshold = Math.max(1, Math.ceil(answered.length / 3));
  const amenities = [...tally.entries()].filter(([, n]) => n >= threshold).map(([a]) => a);

  await prisma.place.update({
    where: { id: placeId },
    data: {
      totalReviews: count,
      /*
       * Visitantes distintos, não avaliações.
       *
       * `totalVisits` existia na tabela e nunca era escrito: os 39.514
       * lugares tinham zero, e a seção "Mais visitados" da Home ordenava por
       * uma coluna morta — a ordem que aparecia era a que o banco devolvia.
       *
       * O §9 pede visitantes distintos, que é o número que diz algo diferente
       * de `totalReviews`: duas avaliações da mesma pessoa no mesmo lugar são
       * uma pessoa que voltou, não duas que foram.
       */
      totalVisits: new Set(reviews.map((r) => r.userId)).size,
      averageOverallRating: avg('overallRating'),
      averageFoodRating: avg('foodRating'),
      averageServiceRating: avg('serviceRating'),
      averageAtmosphereRating: avg('atmosphereRating'),
      averagePricePerPerson: Math.round(avg('pricePerPerson')),
      amenities,
    },
  });
}
