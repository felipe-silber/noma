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
