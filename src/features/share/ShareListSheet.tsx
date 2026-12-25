import React, { useMemo } from 'react';
import type { Place, User } from '@/types';
import { buildListStory } from '@/features/stories/builders';
import { ShareStorySheet } from '@/features/stories/ShareStorySheet';

/** Compartilhar-Lista: por padrão só o "Ranking" (sem seletor, só o botão do Instagram). */
export function ShareListSheet({
  list,
  places,
  author,
  visible,
  onClose,
}: {
  list: { id: string; title: string; description?: string; isRanked?: boolean; savesCount?: number; coverImage?: string };
  places: Place[];
  author?: User;
  visible: boolean;
  onClose: () => void;
}) {
  const data = useMemo(() => buildListStory(list, places, author), [list, places, author]);
  return <ShareStorySheet visible={visible} onClose={onClose} data={data} path={`/collection/${list.id}`} fileName={`noma-lista-${list.id}`} />;
}
