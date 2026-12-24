import React from 'react';
import type { Place, Review, User } from '@/types';
import { ShareStorySheet } from './ShareStorySheet';
import { StoryReviewPhoto, StoryReviewText, storyPhotoFor } from './stories';

/** Compartilhar-Avaliacao: estilos "Com foto" e "Em destaque". */
export function ShareReviewSheet({
  review,
  place,
  author,
  visible,
  onClose,
}: {
  review: Review;
  place: Place;
  author: User;
  visible: boolean;
  onClose: () => void;
}) {
  // As duas versões usam a mesma foto: a da avaliação, ou a capa própria do lugar.
  const photo = storyPhotoFor(review, place);
  return (
    <ShareStorySheet
      visible={visible}
      onClose={onClose}
      title="Compartilhar avaliação"
      path={`/review/${review.id}`}
      fileName={`noma-avaliacao-${review.id}`}
      message={`Olha o que achei de ${place.name} no noma`}
      options={[
        { key: 'foto', label: 'Com foto', images: [photo, author.avatar], render: () => <StoryReviewPhoto review={review} place={place} author={author} /> },
        { key: 'texto', label: 'Em destaque', images: [photo, author.avatar], render: () => <StoryReviewText review={review} place={place} author={author} /> },
      ]}
    />
  );
}
