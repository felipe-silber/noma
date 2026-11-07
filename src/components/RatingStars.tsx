import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { themed, colors, typography } from '@/theme';
import { StarHalfIcon, StarIcon, StarOutline } from './icons/Icons';

interface Props {
  value: number;
  size?: number;
  showNumber?: boolean;
  count?: number;
  starColor?: string;
  /** Cor da estrela vazia (e do "trilho" da meia estrela). */
  emptyColor?: string;
  numberColor?: string;
  /**
   * 'display' (default) is the serif number; 'meta' matches the rating shown in
   * the review cards (Inter, 12px).
   */
  numberVariant?: 'display' | 'meta';
}

export function RatingStars({
  value,
  size = 13,
  showNumber = true,
  count,
  starColor,
  emptyColor,
  numberColor,
  numberVariant = 'display',
}: Props) {
  const stars = Array.from({ length: 5 }, (_, i) => {
    const filled = value >= i + 1;
    const half = !filled && value >= i + 0.5;
    return half ? 'half' : filled ? 'full' : 'empty';
  });
  const activeStarColor = starColor ?? colors.star;
  const trackColor = emptyColor ?? colors.starTrack ?? colors.textTertiary;
  const activeNumberColor = numberColor ?? colors['charcoal-ink'] ?? colors.textPrimary;

  return (
    <View style={styles.row}>
      <View style={styles.starsRow}>
        {stars.map((state, idx) => (
          <View key={idx} style={{ marginRight: 1 }}>
            {state === 'empty' ? (
              <StarOutline size={size} color={trackColor} />
            ) : state === 'half' ? (
              <StarHalfIcon
                size={size}
                color={activeStarColor}
                trackColor={trackColor}
              />
            ) : (
              <StarIcon size={size} color={activeStarColor} />
            )}
          </View>
        ))}
      </View>
      {showNumber && (
        <Text
          style={[
            numberVariant === 'meta' ? styles.numberMeta : styles.number,
            numberVariant === 'meta'
              ? { color: activeNumberColor }
              : { fontSize: Math.max(11, size - 1), color: activeNumberColor },
          ]}
        >
          {value.toFixed(1)}
          {count !== undefined && (
            <Text style={[styles.count, { color: activeNumberColor }]}>
              {' · '}
              {count}
            </Text>
          )}
        </Text>
      )}
    </View>
  );
}

const styles = themed((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    ...typography['headline-md'],
    color: colors['charcoal-ink'] || colors.textPrimary,
  },
  // Same treatment as the rating in the review cards (CompactReviewCard).
  numberMeta: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors['charcoal-ink'] || colors.textPrimary,
  },
  count: {
    color: colors['on-surface-variant'] || colors.textTertiary,
    fontWeight: '400',
  },
}));
