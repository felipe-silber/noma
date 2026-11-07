import { Review } from '@/types';

export interface VisitInfo {
  /** 1-based: esta review é a Nª visita do autor àquele lugar. */
  number: number;
  /** Quantas visitas o autor registrou naquele lugar. */
  total: number;
}

const key = (userId: string, placeId: string) => `${userId}::${placeId}`;

/**
 * Numera as visitas de cada autor por lugar dentro de uma lista de reviews.
 *
 * Como um usuário pode avaliar o mesmo lugar várias vezes, a ordem cronológica
 * da data da visita define o número: a review mais antiga é a visita 1. O
 * resultado é indexado pelo id da review.
 *
 * A lista precisa conter todas as reviews daquele par autor/lugar para os
 * números fecharem — em uma tela que só mostra um recorte, os totais saem
 * menores do que a realidade.
 */
export function visitMap(reviews: Review[]): Map<string, VisitInfo> {
  const groups = new Map<string, Review[]>();
  for (const review of reviews) {
    const k = key(review.userId, review.placeId);
    const group = groups.get(k);
    if (group) group.push(review);
    else groups.set(k, [review]);
  }

  const result = new Map<string, VisitInfo>();
  for (const group of groups.values()) {
    const ordered = [...group].sort(
      (a, b) => a.visitDate.localeCompare(b.visitDate) || a.createdAt.localeCompare(b.createdAt),
    );
    ordered.forEach((review, i) => {
      result.set(review.id, { number: i + 1, total: ordered.length });
    });
  }
  return result;
}

/** Quantas vezes o usuário já avaliou aquele lugar. */
export function countVisits(reviews: Review[], userId: string, placeId: string): number {
  return reviews.filter((r) => r.userId === userId && r.placeId === placeId).length;
}

/** "2ª visita" */
export function visitLabel(number: number): string {
  return `${number}ª visita`;
}

/** "Você já veio aqui 3 vezes" / "Você já veio aqui uma vez" */
export function visitCountLabel(count: number): string {
  if (count === 1) return 'Você já veio aqui uma vez';
  return `Você já veio aqui ${count} vezes`;
}

/** "8 visitas" / "1 visita" */
export function visitsLabel(count: number): string {
  return `${count} ${count === 1 ? 'visita' : 'visitas'}`;
}
