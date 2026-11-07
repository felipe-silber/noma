import React, { useEffect, useMemo, useRef } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { themed, colors, radius, spacing, typography } from '@/theme';

const ITEM_HEIGHT = 36;
const VISIBLE_ITEMS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

const MONTH_NAMES = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  maxDate?: Date;
}

interface ColumnProps {
  items: string[];
  selectedIndex: number;
  onChange: (i: number) => void;
}

function WheelColumn({ items, selectedIndex, onChange }: ColumnProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const lastIndexRef = useRef(selectedIndex);

  useEffect(() => {
    ref.current?.scrollTo({ y: selectedIndex * ITEM_HEIGHT, animated: false });
    lastIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  const handleMomentum = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    if (clamped !== lastIndexRef.current) {
      lastIndexRef.current = clamped;
      onChange(clamped);
    }
  };

  return (
    <View style={styles.column}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onMomentumScrollEnd={handleMomentum}
        contentContainerStyle={{
          paddingVertical: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
        }}
      >
        {items.map((label, i) => {
          const active = i === selectedIndex;
          return (
            <View key={`${label}-${i}`} style={styles.itemRow}>
              <Text style={[styles.itemText, active && styles.itemTextActive]}>
                {label}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function DateWheelPicker({ value, onChange, maxDate }: Props) {
  const max = maxDate ?? new Date();
  const today = new Date(max.getFullYear(), max.getMonth(), max.getDate());

  const year = value.getFullYear();
  const month = value.getMonth();
  const day = value.getDate();

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = today.getFullYear() - 10; y <= today.getFullYear(); y++) arr.push(y);
    return arr;
  }, [today]);

  const months = useMemo(() => {
    const limit = year === today.getFullYear() ? today.getMonth() : 11;
    return MONTH_NAMES.slice(0, limit + 1);
  }, [year, today]);

  const daysInMonth = useMemo(() => {
    const last = new Date(year, month + 1, 0).getDate();
    const maxDay =
      year === today.getFullYear() && month === today.getMonth()
        ? today.getDate()
        : last;
    return Array.from({ length: maxDay }, (_, i) => i + 1);
  }, [year, month, today]);

  const yearIndex = years.indexOf(year);
  const monthIndex = Math.min(month, months.length - 1);
  const dayIndex = Math.min(day, daysInMonth.length) - 1;

  const update = (y: number, m: number, d: number) => {
    const maxLastDay = new Date(y, m + 1, 0).getDate();
    let safeDay = Math.min(d, maxLastDay);
    if (y === today.getFullYear() && m === today.getMonth()) {
      safeDay = Math.min(safeDay, today.getDate());
    }
    let safeMonth = m;
    if (y === today.getFullYear() && m > today.getMonth()) {
      safeMonth = today.getMonth();
    }
    onChange(new Date(y, safeMonth, safeDay));
  };

  return (
    <View style={styles.container}>
      <View style={styles.highlight} pointerEvents="none" />
      <WheelColumn
        items={daysInMonth.map((d) => String(d).padStart(2, '0'))}
        selectedIndex={dayIndex}
        onChange={(i) => update(year, month, daysInMonth[i])}
      />
      <WheelColumn
        items={months}
        selectedIndex={monthIndex}
        onChange={(i) => update(year, i, day)}
      />
      <WheelColumn
        items={years.map((y) => String(y))}
        selectedIndex={yearIndex}
        onChange={(i) => update(years[i], month, day)}
      />
    </View>
  );
}

const styles = themed((colors) => ({
  container: {
    flexDirection: 'row',
    height: PICKER_HEIGHT,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  highlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
    height: ITEM_HEIGHT,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.divider,
    zIndex: 0,
  },
  column: {
    flex: 1,
  },
  itemRow: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    ...typography.body,
    color: colors.textTertiary,
    fontSize: 16,
  },
  itemTextActive: {
    color: colors.textPrimary,
    fontWeight: '400',
  },
}));

export function formatVisitDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
