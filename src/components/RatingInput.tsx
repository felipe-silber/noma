import React, { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import {
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { StarHalfIcon, StarIcon, StarOutline } from './icons/Icons';

interface Props {
  /** Sem rótulo, o componente é só a fileira de estrelas — é como o formulário
   *  de review usa, porque lá o rótulo vem do card em volta. */
  label?: string;
  emoji?: string;
  value: number;
  onChange: (v: number) => void;
  size?: number;
}

const STARS = 5;

/**
 * Letterboxd-style rating: tap a star to set it, or press and slide sideways to
 * sweep the rating (half-point steps) until you lift the finger.
 */
export function RatingInput({ label, emoji, value, onChange, size = 28 }: Props) {
  const rowRef = useRef<ViewInstance>(null);
  // Page-space geometry of the star row, refreshed on layout so the pan handler
  // can turn an absolute touch position into a rating.
  const geom = useRef({ x: 0, width: 0 });
  const lastValue = useRef(value);
  lastValue.current = value;
  // The pan handlers are created once, so read the latest callback from a ref.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const measure = () => {
    rowRef.current?.measureInWindow((x, _y, width) => {
      geom.current = { x, width };
    });
  };

  const apply = (pageX: number) => {
    const { x, width } = geom.current;
    if (!width) return;
    const ratio = (pageX - x) / width;
    // Half-point steps: the left half of a star gives x.5, the right half x+1.
    const next = Math.min(STARS, Math.max(0.5, Math.ceil(ratio * STARS * 2) / 2));
    if (next !== lastValue.current) {
      lastValue.current = next;
      onChangeRef.current(next);
    }
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // Keep the gesture even if a parent ScrollView tries to take over.
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          measure(); // refresh geometry in case the row moved since layout
          apply(e.nativeEvent.pageX);
        },
        onPanResponderMove: (_e, g) => apply(g.moveX),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <View style={styles.row}>
      {!!label && (
        <View style={styles.labelBlock}>
          <Text style={styles.label}>{label}</Text>
        </View>
      )}
      <View
        ref={rowRef}
        onLayout={measure}
        style={styles.stars}
        {...responder.panHandlers}
      >
        {Array.from({ length: STARS }, (_, i) => {
          const filled = value >= i + 1;
          const half = !filled && value >= i + 0.5;
          return (
            <View key={i} style={[styles.starWrap, { width: size, height: size }]}>
              {filled ? (
                <StarIcon size={size} color={theme.rating.fill} />
              ) : half ? (
                <StarHalfIcon
                  size={size}
                  color={theme.rating.fill}
                  trackColor={theme.rating.track ?? theme.text.muted}
                />
              ) : (
                <StarOutline size={size} color={theme.rating.track ?? theme.text.muted} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  row: {
    gap: spacing.xs,
  },
  labelBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emoji: {
    fontSize: 16,
  },
  label: {
    ...typography.body,
    color: t.text.primary,
    fontWeight: '400',
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  starWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
