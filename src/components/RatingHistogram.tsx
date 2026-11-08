import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { StarIcon } from './icons/Icons';
import {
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
                return (
                  // Só leitura. O toque-e-segure que revelava a contagem era
                  // uma interação escondida: nada na tela dizia que existia,
                  // e o número que ela mostrava não muda nenhuma decisão.
                  <View
                    key={item.rating}
                    accessibilityRole="text"
                    accessibilityLabel={`${item.rating.toFixed(1).replace('.', ',')} estrelas: ${
                      item.count
                    } ${item.count === 1 ? 'avaliação' : 'avaliações'}`}
                    style={styles.column}
                  >
                    <View style={[styles.bar, { height, backgroundColor: colors[i] }]} />
                  </View>
                );
              })}
            </View>

            <View style={styles.fiveStars}>
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon key={i} size={10} color={t.rating.fill} />
              ))}
            </View>
          </View>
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
  fiveStars: {
    flexDirection: 'row',
    gap: 1,
  },
  empty: {
    ...typography.body,
    color: t.text.secondary,
    paddingVertical: spacing.md,
  },
}));
