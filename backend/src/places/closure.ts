import { PlaceHiddenReason } from '@prisma/client';

/**
 * Lugar fechado some do mapa.
 *
 * A Places API devolve `businessStatus` em todo Place Details que já fazemos —
 * estava vindo de graça e sendo descartado. O que guardamos não é esse valor,
 * e sim a conclusão: *decidimos esconder este lugar*. A diferença não é
 * formalidade — a conclusão é conteúdo da noma, não vence e não depende de
 * contrato com ninguém, enquanto o campo cru seria mais um cache a renovar.
 */

/** `businessStatus` do Google → motivo de ocultação, ou `null` para aberto. */
export function hiddenReasonFor(businessStatus?: string | null): PlaceHiddenReason | null {
  switch (businessStatus) {
    case 'CLOSED_PERMANENTLY':
      return 'closed_permanently';
    case 'CLOSED_TEMPORARILY':
      return 'closed_temporarily';
    default:
      // OPERATIONAL, ausente ou um valor novo que não conhecemos: na dúvida o
      // lugar continua visível. Esconder por engano é pior do que mostrar.
      return null;
  }
}

/**
 * O que gravar em `Place` a partir de um `businessStatus` recém-consultado.
 *
 * Devolve `{}` quando nada muda, para não sujar o `updatedAt` de 28 mil
 * registros num sweep que não encontrou novidade.
 */
export function closureUpdate(
  current: PlaceHiddenReason | null,
  businessStatus?: string | null,
): { hiddenReason?: PlaceHiddenReason | null; hiddenAt?: Date | null } {
  const next = hiddenReasonFor(businessStatus);
  if (next === current) return {};

  // Só mexemos no que nós mesmos concluímos a partir do Google. Um lugar
  // escondido à mão (duplicata, denúncia) não volta a aparecer porque o
  // Google diz que está aberto.
  const ourOwn = current === null || current === 'closed_permanently' || current === 'closed_temporarily';
  if (!ourOwn) return {};

  return next
    ? { hiddenReason: next, hiddenAt: new Date() }
    : { hiddenReason: null, hiddenAt: null };
}
