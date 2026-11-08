import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  radius,
  spacing,
  styled,
  typography,
} from '@/design-system';

interface Props {
  data: { month: string; count: number }[];
}

export function ActivityChart({ data }: Props) {
  const max = Math.max(...data.map((d) => d.count), 1);

  return (
    <View style={styles.container}>
      {data.map((item) => {
        const heightPct = (item.count / max) * 100;
        return (
          <View key={item.month} style={styles.column}>
            <View style={styles.barWrapper}>
              <View
                style={[
                  styles.bar,
                  { height: `${Math.max(heightPct, 6)}%` },
                ]}
              />
            </View>
            <Text style={styles.label}>{item.month}</Text>
            <Text style={styles.count}>{item.count}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = styled((t) => ({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    height: 140,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    width: '100%',
    height: 90,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '60%',
    backgroundColor: t.text.primary,
    borderTopLeftRadius: radius.sm,
    borderTopRightRadius: radius.sm,
  },
  label: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 6,
  },
  count: {
    ...typography.caption,
    color: t.text.primary,
    fontWeight: '400',
  },
}));
