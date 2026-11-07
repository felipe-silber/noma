import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StarIcon } from './icons/Icons';
import {
  radius,
  ramp,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';

interface Props {
  /** Uma entrada por meia estrela (0,5 … 5,0). */
  data: { rating: number; count: number }[];
  title?: string;
}

const BAR_AREA_HEIGHT = 80;
const MIN_BAR_HEIGHT = 3;

/**
 * Distribuição das notas, no espírito do Letterboxd: uma coluna por meia
 * estrela, da nota mais baixa à mais alta.
 *
 * A rampa de cor — do acento suave ao acento cheio — repete a informação da
 * altura. Mesmo com barras curtas dá para ver de que lado da régua está o
 * peso das notas, e quem não distingue bem as alturas tem o tom como
 * segunda pista (§11).
 *
 * Antes eram dez hexadecimais cravados no arquivo, o que além de violar o
 * §13 dava uma rampa que não mudava no tema escuro: dez tons claros de rosé
 * sobre fundo tinta.
 */
export function RatingHistogram({ data, title = 'Avaliações' }: Props) {
  const t = theme;
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...data.map((item) => item.count), 1);

  /** Nota cuja contagem está sendo exibida enquanto o dedo segura a barra. */
  const [held, setHeld] = useState<number | null>(null);

  const colors = useMemo(
    () => ramp(t.accent.subtle, t.accent.fill, Math.max(data.length, 2)),
    [data.length, t.accent.subtle, t.accent.fill],
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.total, tabularNums]}>{total}</Text>
      </View>

      {total === 0 ? (
        <Text style={styles.empty}>Publique avaliações para ver sua distribuição de notas.</Text>
      ) : (
        <>
          <View style={styles.chartRow}>
            <StarIcon size={12} color={t.rating.fill} />

            <View style={styles.bars}>
              {data.map((item, i) => {
                const height = Math.max((item.count / max) * BAR_AREA_HEIGHT, MIN_BAR_HEIGHT);
                const showing = held === item.rating;
                return (
                  <Pressable
                    key={item.rating}
                    // Toque e segure mostra só a contagem daquela barra.
                    onLongPress={() => setHeld(item.rating)}
                    onPressOut={() => setHeld(null)}
                    delayLongPress={180}
                    accessibilityRole="text"
                    accessibilityLabel={`${item.rating.toFixed(1).replace('.', ',')} estrelas: ${
                      item.count
                    } ${item.count === 1 ? 'avaliação' : 'avaliações'}`}
                    style={styles.column}
                  >
                    {showing && (
                      <View style={styles.bubble} pointerEvents="none">
                        <Text style={[styles.bubbleRating, tabularNums]}>
                          {item.rating.toFixed(1).replace('.', ',')}
                        </Text>
                        <Text style={[styles.bubbleCount, tabularNums]}>{item.count}</Text>
                      </View>
                    )}
                    <View
                      style={[
                        styles.bar,
                        { height, backgroundColor: colors[i] },
                        showing && styles.barHeld,
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.fiveStars}>
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon key={i} size={10} color={t.rating.fill} />
              ))}
            </View>
          </View>

          <Text style={styles.hint}>Toque e segure uma barra para ver a contagem</Text>
        </>
      )}
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: t.text.muted,
  },
  total: {
    ...typography.bodyMedium,
    color: t.text.primary,
  },
  chartRow: {
    flexDirection: 'row',
    // As estrelas alinham com a base das colunas.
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
  column: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  barHeld: {
    // O destaque é a borda, não mais opacidade: a rampa já usa o tom para
    // informar, e mexer nele de novo confundiria as duas leituras.
    borderWidth: 1.5,
    borderColor: t.text.primary,
  },
  bubble: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    backgroundColor: t.text.primary,
    alignItems: 'center',
  },
  bubbleRating: {
    ...typography.micro,
    color: t.bg.surface,
  },
  bubbleCount: {
    ...typography.bodyMedium,
    fontSize: 13,
    color: t.bg.surface,
  },
  fiveStars: {
    flexDirection: 'row',
    gap: 1,
  },
  hint: {
    ...typography.micro,
    color: t.text.muted,
  },
  empty: {
    ...typography.body,
    color: t.text.secondary,
    paddingVertical: spacing.md,
  },
}));
