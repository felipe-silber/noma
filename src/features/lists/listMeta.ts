/** "por @usuario · 8 lugares · 12 salvos" — legenda dos cards de lista. */
export function listMeta(
  l: { creator?: { username?: string }; placeIds: string[]; savesCount?: number },
  opts: { author?: boolean } = {},
): string {
  const n = l.placeIds.length;
  const saves = l.savesCount ?? 0;
  return [
    opts.author !== false && l.creator?.username ? `por @${l.creator.username}` : null,
    `${n} ${n === 1 ? 'lugar' : 'lugares'}`,
    `${saves} ${saves === 1 ? 'salvo' : 'salvos'}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

import { getPlaceById } from '@/data/places';

/** Capas da colagem: as que a API manda ou, sem elas, as dos lugares em cache. */
export function listPhotos(l: { coverPhotos?: string[]; placeIds: string[] }): (string | null | undefined)[] {
  if (l.coverPhotos?.length) return l.coverPhotos;
  return l.placeIds.slice(0, 3).map((id) => {
    const p = getPlaceById(id);
    return p && p.coverImageSource !== 'fallback' ? p.coverImage : null;
  });
}
