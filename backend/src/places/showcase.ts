import { Prisma } from '@prisma/client';

/** Confiança mínima (0–1) da fonte aberta para um lugar aparecer nas vitrines. */
export const SHOWCASE_MIN_CONFIDENCE = 0.8;
/** Confiança exigida de quem o Google tentou casar e não reconheceu. */
export const SHOWCASE_STRICT_CONFIDENCE = 0.9;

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
      { totalReviews: { gt: 0 } },
      { googlePlaceId: { not: null } },
      // Confiança muito alta basta, mesmo sem o Google ter confirmado.
      { sourceConfidence: { gte: SHOWCASE_STRICT_CONFIDENCE } },
      // Confiança alta basta só enquanto ninguém tentou casar com o Google. Se
      // a tentativa foi feita e o Google não reconhece o lugar, exigimos mais:
      // nos importados do Overture, a varredura achou ~40% fechados.
      { sourceConfidence: { gte: SHOWCASE_MIN_CONFIDENCE }, googleMatchedAt: null },
    ],
  };
}

/**
 * Filtro da busca. Mais permissivo que a vitrine de propósito — quem digita o
 * nome de um lugar quer achar aquele lugar, mesmo que ele seja obscuro. Só o
 * que fechou de vez e as duplicatas ficam de fora; fechado temporariamente
 * continua achável.
 */
export function searchableWhere(): Prisma.PlaceWhereInput {
  // Duplicata também some da busca: o lugar verdadeiro é o outro, e achar os dois
  // era o mesmo problema dos dois pinos empilhados.
  // `hiddenReason: null` precisa entrar de forma explícita: `NOT ... IN (...)` em
  // SQL descarta os nulos (NULL não é "diferente de" nada), e quase todo lugar
  // tem o motivo nulo. Sem isto a busca por `contains` devolvia zero lugares.
  return { OR: [{ hiddenReason: null }, { hiddenReason: { notIn: ['closed_permanently', 'duplicate'] } }] };
}
