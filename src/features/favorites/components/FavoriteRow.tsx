import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PlaceImage } from '@/components/RestaurantImage';
import { cuisineLabel } from '@/utils/format';
import { colors, fonts } from '@/theme';
import { Icon } from '@/ui';
import type { Place } from '@/types';
import { styled } from '@/design-system';

export const placeMeta = (p: Place) => [p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null, p.neighborhood].filter(Boolean).join(' · ');

/** Linha da tela "Gerenciar favoritos": alça · posição · foto 52 · nome/cozinha · seta ↑ · remover. */
export function FavoriteRow({
  place,
  index,
  onMoveUp,
  onRemove,
}: {
  place: Place;
  index: number;
  onMoveUp: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={[styles.row, index > 0 && styles.divider]}>
      {/* A alça é só visual: a ordem muda pelas setas. */}
      <Icon name="grip" size={18} color={colors.inkFaint} />
      <Text style={styles.pos}>{index + 1}</Text>
      <PlaceImage place={place} borderRadius={16} style={styles.photo} />
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.name}>
          {place.name}
        </Text>
        <Text numberOfLines={1} style={styles.meta}>
          {placeMeta(place)}
        </Text>
      </View>
      {/* O 1º item não tem seta para cima. */}
      {index > 0 ? (
        <Pressable
          onPress={onMoveUp}
          accessibilityRole="button"
          accessibilityLabel={`Mover ${place.name} para cima`}
          hitSlop={6}
          style={[styles.round, { backgroundColor: colors.brandWash }]}
        >
          <Icon name="chevronUp" size={16} color={colors.brand} strokeWidth={2.2} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remover ${place.name} dos favoritos`}
        hitSlop={6}
        style={[styles.round, { backgroundColor: colors.brandWash }]}
      >
        <Icon name="minus" size={16} color={colors.rankDown} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = styled(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingLeft: 6, paddingRight: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pos: { width: 18, textAlign: 'center', fontFamily: fonts.heading, fontSize: 18, color: colors.brand },
  photo: { width: 52, height: 52 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  round: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
}));
