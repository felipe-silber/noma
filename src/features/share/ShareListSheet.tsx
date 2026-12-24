import React from 'react';
import type { Place, User } from '@/types';
import { ShareStorySheet } from './ShareStorySheet';
import { StoryListCover, StoryListRanking } from './stories';

/** Compartilhar-Lista: estilos "Ranking" e "Capa". */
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
  return (
    <ShareStorySheet
      visible={visible}
      onClose={onClose}
      title="Compartilhar lista"
      path={`/collection/${list.id}`}
      fileName={`noma-lista-${list.id}`}
      message={`Olha a lista “${list.title}” no noma`}
      options={[
        {
          key: 'ranking',
          label: 'Ranking',
          render: () => (
            <StoryListRanking title={list.title} author={author} places={places} ranked={!!list.isRanked} />
          ),
        },
        {
          key: 'capa',
          label: 'Capa',
          render: () => (
            <StoryListCover
              title={list.title}
              description={list.description}
              author={author}
              places={places}
              saves={list.savesCount ?? 0}
              cover={list.coverImage}
            />
          ),
        },
      ]}
    />
  );
}
