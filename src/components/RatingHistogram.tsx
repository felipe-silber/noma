import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';
import { StarIcon } from './icons/Icons';

interface Props {
  /** Uma entrada por meia estrela (0.5 … 5.0). */
  data: { rating: number; count: number }[];
  title?: string;
}

const BAR_AREA_HEIGHT = 72;
const MIN_BAR_HEIGHT = 3;

/**
 * Uma cor por meia estrela, do rosé (0,5) ao bordô cheio (5,0). A escala de cor
 * repete a informação da altura: mesmo com barras curtas dá para ver de que
 * lado da régua está o peso das notas.
 */
const BAR_RAMP = [
  '#F6DADF',
  '#EFC7CF',
  '#E7B3BF',
  '#DC9CAB',
  '#CE8496',
  '#BB6B80',
  '#A4546A',
  '#8B3F55',
  '#742A40',
  '#5D1223',
];

/**
 * Distribuição das notas no estilo Letterboxd: uma coluna por meia estrela,
 * da nota mais baixa (esquerda) à mais alta (direita), com o total à direita
 * do título e as âncoras de 1 e 5 estrelas embaixo.
 */
export function RatingHistogram({ data, title = 'AVALIAÇÕES' }: Props) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...data.map((item) => item.count), 1);
  /** Nota cuja contagem está sendo exibida enquanto o dedo segura a barra. */
  const [held, setHeld] = useState<number | null>(null);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.total}>{total}</Text>
      </View>
      <View style={styles.divider} />

      {total === 0 ? (
        <Text style={styles.empty}>Publique reviews para ver sua distribuição de notas.</Text>
      ) : (
        <View style={styles.chartRow}>
          <StarIcon size={12} color={colors.star} />

          <View style={styles.bars}>
            {data.map((item, barIndex) => {
              const height = Math.max((item.count / max) * BAR_AREA_HEIGHT, MIN_BAR_HEIGHT);
              const barColor = BAR_RAMP[Math.min(barIndex, BAR_RAMP.length - 1)];
              const showing = held === item.rating;
              return (
                <Pressable
                  key={item.rating}
                  // Toque e segure mostra só a contagem daquela barra.
                  onLongPress={() => setHeld(item.rating)}
                  onPressOut={() => setHeld(null)}
                  delayLongPress={180}
                  style={styles.barColumn}
                >
                  {showing && (
                    <View style={styles.countBubble} pointerEvents="none">
                      <View style={styles.bubbleRating}>
                        <StarIcon size={11} color="#FFFFFF" />
                        <Text style={styles.bubbleRatingText}>
                          {item.rating.toFixed(1).replace('.', ',')}
                        </Text>
                      </View>
                      <Text style={styles.countText}>{item.count}</Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.bar,
                      { height, backgroundColor: barColor },
                      showing && styles.barHeld,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.fiveStars}>
            {[0, 1, 2, 3, 4].map((i) => (
              <StarIcon key={i} size={12} color={colors.star} />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

export default RatingHistogram;

const styles = themed((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.overline,
    color: colors.textSecondary,
    letterSpacing: 1.2,
  },
  total: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontWeight: '400',
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  chartRow: {
    flexDirection: 'row',
    // As estrelas se alinham à base das colunas, como no Letterboxd.
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  bars: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: BAR_AREA_HEIGHT,
  },
  barColumn: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  countBubble: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.md,
    // Fundo escuro fixo: a estrela e o texto são brancos nos dois temas.
    backgroundColor: '#282324',
    alignItems: 'center',
    gap: 1,
  },
  bubbleRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bubbleRatingText: {
    ...typography['meta-data'],
    fontSize: 12,
    fontWeight: '400',
    color: '#FFFFFF',
  },
  countText: {
    ...typography['meta-data'],
    fontSize: 11,
    color: '#FFFFFF',
    opacity: 0.85,
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    opacity: 0.9,
  },
  barHeld: {
    opacity: 1,
  },
  fiveStars: {
    flexDirection: 'row',
    gap: 1,
  },
  empty: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
}));
