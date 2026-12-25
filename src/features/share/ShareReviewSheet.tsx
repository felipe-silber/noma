import React, { useMemo } from 'react';
import type { Place, Review, User } from '@/types';
import { buildReviewStory } from '@/features/stories/builders';
import { ShareStorySheet } from '@/features/stories/ShareStorySheet';

/** Compartilhar-Avaliacao: os visuais ativos vêm de `ENABLED_STORY_LAYOUTS` (Mínimo e Só o lugar por padrão). */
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
  const data = useMemo(() => buildReviewStory(review, place, author), [review, place, author]);
  return (
    <ShareStorySheet visible={visible} onClose={onClose} data={data} path={`/review/${review.id}`} fileName={`noma-avaliacao-${review.id}`} />
  );
}
