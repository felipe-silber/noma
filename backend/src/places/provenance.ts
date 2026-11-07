import { Place, Prisma } from '@prisma/client';

/**
 * Procedência campo a campo.
 *
 * Sem isso a coluna não sabe de onde veio o dado, e aí não dá para responder
 * duas perguntas que o produto precisa responder:
 *
 *  1. **O que posso guardar para sempre?** Endereço vindo do Overture é dado
 *     aberto e fica. O mesmo endereço vindo da Places API é cache com prazo —
 *     o contrato da Google permite guardar indefinidamente só o `place_id`.
 *  2. **O que não posso sobrescrever?** Se alguém corrigiu o bairro, nenhuma
 *     atualização automática pode desfazer isso.
 *
 * A contaminação é por origem, não por conteúdo: "R. Augusta, 1500" é o mesmo
 * texto nas duas fontes, mas só uma das duas versões é nossa para guardar.
 */

export type FieldSource =
  /** Places API — cache com prazo. */
  | 'google'
  /** Overture, OSM, GeoSampa — aberto, fica para sempre. */
  | 'open_data'
  /** Corrigido por quem usa o app. */
  | 'noma_user'
  /** Cadastrado ou corrigido pela administração. */
  | 'noma_admin';

/** Mapa persistido em `Place.fieldSources`. */
export type FieldSources = Partial<Record<string, FieldSource>>;

/**
 * Campos descritivos que a Places API preenche — os únicos que entram no ciclo
 * de expiração. `googlePlaceId` fica fora de propósito: é o ponteiro, e é o
 * único que pode ser guardado indefinidamente.
 */
export const GOOGLE_SOURCED_FIELDS = [
  'name',
  'address',
  'neighborhood',
  'city',
  'latitude',
  'longitude',
  'primaryType',
  'googleTypes',
  'businessStatus',
] as const;

export type GoogleSourcedField = (typeof GOOGLE_SOURCED_FIELDS)[number];

/** Fontes cujo dado é nosso para guardar sem prazo. */
const PERMANENT: FieldSource[] = ['open_data', 'noma_user', 'noma_admin'];

export function readFieldSources(place: Pick<Place, 'fieldSources'>): FieldSources {
  const raw = place.fieldSources;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw as FieldSources;
}

/** Marca um conjunto de campos como vindos de uma fonte. */
export function withFieldSources(
  current: FieldSources,
  fields: readonly string[],
  source: FieldSource,
): Prisma.InputJsonValue {
  const next: FieldSources = { ...current };
  for (const field of fields) next[field] = source;
  return next as Prisma.InputJsonValue;
}

/**
 * Uma atualização automática do Google só pode tocar num campo que ainda é do
 * Google. Campo de fonte aberta ou corrigido por alguém é intocável — e campo
 * sem procedência registrada também, porque na dúvida o certo é não mexer.
 */
export function canGoogleOverwrite(sources: FieldSources, field: string): boolean {
  return sources[field] === 'google';
}

/*
 * Nota deliberada: `businessStatus` NÃO é liberado aqui para lugares de fonte
 * aberta. Guardar o valor cru transformaria 28 mil registros nossos em
 * registros com cache do Google dentro. O que fazemos é outra coisa — ver
 * `closure.ts`: lemos o status, tiramos uma conclusão (esconder ou não) e
 * guardamos só a conclusão, que é nossa e não vence.
 */

/**
 * Um lugar está **emancipado** quando nenhum campo depende mais do Google.
 * Isso acontece sozinho conforme o lugar ganha vida aqui dentro: alguém
 * corrige o bairro, outro manda foto, a categoria é ajustada. A partir daí ele
 * sai do ciclo de refresh e para de custar.
 */
export function isEmancipated(sources: FieldSources): boolean {
  return !GOOGLE_SOURCED_FIELDS.some((field) => sources[field] === 'google');
}

/** Quais campos ainda são cache do Google — os que vencem. */
export function googleCachedFields(sources: FieldSources): GoogleSourcedField[] {
  return GOOGLE_SOURCED_FIELDS.filter((field) => sources[field] === 'google');
}

/** `true` se todo o conteúdo descritivo do lugar veio do Google. */
export function isPurelyGoogle(sources: FieldSources): boolean {
  const described = GOOGLE_SOURCED_FIELDS.filter((field) => sources[field]);
  return described.length > 0 && described.every((field) => sources[field] === 'google');
}

export function isPermanent(source?: FieldSource): boolean {
  return !!source && PERMANENT.includes(source);
}
