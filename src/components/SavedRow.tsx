import React from 'react';
import { Pressable } from 'react-native';
import {
  theme,
} from '@/design-system';
import { Place } from '@/types';
import { BookmarkIcon } from './icons/Icons';
import { PlaceRow } from './PlaceRow';

interface Props {
  place: Place;
  onRemove: () => void;
}

/**
 * Uma linha da tela de Salvos: a linha padrão de lugar com o marcador à
 * direita, que é a única ação específica daqui.
 */
export function SavedRow({ place, onRemove }: Props) {
  return (
    <PlaceRow
      place={place}
      trailing={
        <Pressable
          onPress={onRemove}
          hitSlop={10}
          style={({ pressed }) => [{ alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 }]}
          accessibilityLabel={`Remover ${place.name} dos salvos`}
        >
          <BookmarkIcon
            size={20}
            color={theme.accent.ink}
            fill={theme.accent.ink}
          />
        </Pressable>
      }
    />
  );
}
