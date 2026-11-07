import { Prisma } from '@prisma/client';

/** Confiança mínima (0–1) da fonte aberta para um lugar aparecer nas vitrines. */
export const SHOWCASE_MIN_CONFIDENCE = 0.8;

/**
 * Filtro das vitrines (mapa e home).
 *
 * O índice do Overture mede se o lugar existe, não se está aberto. A vitrine
 * aceita quatro provas de existência, qualquer uma delas:
 *
 *  1. confiança alta na fonte aberta;
 *  2. não veio de fonte com índice (OSM, cadastro próprio);
 *  3. já tem review no app — alguém esteve lá, é a prova mais forte;
 *  4. casou com um `place_id` do Google.
 *
 * A quarta é recente e muda o cálculo do catálogo: casar `place_id` é gratuito
 * (Text Search IDs Only), então dá para importar com confiança baixa sem sujar
 * o mapa. O lugar entra achável na busca e só sobe para a vitrine quando se
 * prova — por casamento, por review, ou nunca.
 *
 * A busca usa `searchableWhere`, mais permissivo.
 */
export function showcaseWhere(): Prisma.PlaceWhereInput {
  return {
    // Lugar que concluímos estar fechado não aparece no mapa nem na home,
    // independentemente da confiança da fonte (veja `closure.ts`).
    hiddenReason: null,
    OR: [
      { sourceConfidence: null },
      { sourceConfidence: { gte: SHOWCASE_MIN_CONFIDENCE } },
      { totalReviews: { gt: 0 } },
      { googlePlaceId: { not: null } },
    ],
  };
}

/**
 * Filtro da busca. Mais permissivo que a vitrine de propósito — quem digita o
 * nome de um lugar quer achar aquele lugar, mesmo que ele seja obscuro. Só o
 * que fechou de vez fica de fora; fechado temporariamente continua achável.
 */
export function searchableWhere(): Prisma.PlaceWhereInput {
  return { NOT: { hiddenReason: 'closed_permanently' } };
}
