import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, fonts, glass, shadow } from '@/theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './icons';
import { styled } from '@/design-system';

/* ── Chip ─────────────────────────────────────────────────────────────── */

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Prefixo "★ " das notas mínimas. */
  star?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
  /** Estica para dividir a linha (grade da nota mínima). */
  fill?: boolean;
}

/** Pílula; selecionada = tint com texto creme; não selecionada = branca com borda. */
export function Chip({ label, selected, onPress, icon, star, height = 40, style, fill }: ChipProps) {
  const fg = selected ? colors.onFill : colors.ink;
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [fill && styles.flex1, { opacity: pressed ? 0.85 : 1 }, style]}
    >
      <View
        style={[
          styles.chip,
          { height, borderRadius: height / 2 },
          selected ? styles.chipOn : styles.chipOff,
          fill && styles.chipFill,
        ]}
      >
        {selected ? (
          <LinearGradient
            colors={glass.tint.gradient}
            locations={[0, 0.72]}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: height / 2 }]}
          />
        ) : null}
        {icon ? <Icon name={icon} size={16} color={fg} /> : null}
        <Text style={[styles.chipLabel, { color: fg }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
          {star ? '★ ' : ''}
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/* ── Switch ───────────────────────────────────────────────────────────── */

/** Chave 52×32: bordô ligada, cinza desligada. */
export function Switch({
  value,
  onValueChange,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (v: boolean) => void;
  accessibilityLabel: string;
}) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: value ? 1 : 0, useNativeDriver: true, speed: 22, bounciness: 6 }).start();
  }, [value, x]);
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onValueChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
    >
      <View style={[styles.switch, !value && styles.switchOff]}>
        {value ? (
          <LinearGradient
            colors={glass.tint.gradient}
            locations={[0, 0.72]}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 16 }]}
          />
        ) : null}
        <Animated.View
          style={[
            styles.knob,
            { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] },
          ]}
        />
      </View>
    </Pressable>
  );
}

/* ── Segmented ────────────────────────────────────────────────────────── */

export interface Segment<K extends string> {
  key: K;
  label: string;
  icon?: IconName;
}

/** Controle segmentado em vidro com o segmento ativo em tint (Salvos, Criar-Lista). */
export function Segmented<K extends string>({
  segments,
  value,
  onChange,
  height = 50,
  style,
}: {
  segments: Segment<K>[];
  value: K;
  onChange: (k: K) => void;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Glass variant="light" radius={height / 2} style={[styles.seg, { height }, style]}>
      {segments.map((s) => {
        const on = s.key === value;
        const fg = on ? colors.onFill : colors.inkSoft;
        const content = (
          <>
            {s.icon ? <Icon name={s.icon} size={16} color={fg} /> : null}
            <Text style={[styles.segLabel, { color: fg }]} numberOfLines={1}>
              {s.label}
            </Text>
          </>
        );
        return (
          <Pressable
            key={s.key}
            onPress={() => {
              if (!on) Haptics.selectionAsync().catch(() => {});
              onChange(s.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={styles.flex1}
          >
            {on ? (
              <Glass variant="tint" radius={(height - 8) / 2} style={styles.segItem}>
                {content}
              </Glass>
            ) : (
              <View style={styles.segItem}>{content}</View>
            )}
          </Pressable>
        );
      })}
    </Glass>
  );
}

/* ── Label (caixa alta) e SectionHeader ───────────────────────────────── */

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<any> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

export function SectionHeader({
  title,
  action = 'Ver tudo ›',
  onAction,
  style,
}: {
  title: string;
  action?: string | null;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.section, style]}>
      <Text style={styles.sectionTitle} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="link">
          {({ pressed }) => (
            <Text style={[styles.sectionAction, pressed && { color: colors.brandDark }]}>{action}</Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

/** Divisor de 1px entre linhas de lista. */
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  chipFill: { paddingHorizontal: 6 },
  chipOn: { ...shadow({ color: colors.brand, opacity: 0.25, radius: 12, y: 4 }, 3) },
  chipOff: {
    backgroundColor: colors.glassFill,
    borderWidth: 1,
    borderColor: colors.glassFillEdge,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 12, y: 4 }, 2),
  },
  chipLabel: { fontFamily: fonts.bodySemi, fontSize: 14 },
  switch: {
    width: 52,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    padding: 2,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  switchOff: { backgroundColor: 'rgba(120,90,90,0.18)' },
  knob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.97)',
    ...shadow({ color: colors.ink, opacity: 0.25, radius: 8, y: 3 }, 3),
  },
  seg: { flexDirection: 'row', padding: 4 },
  segItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segLabel: { fontFamily: fonts.bodySemi, fontSize: 14 },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  section: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  sectionTitle: { flexShrink: 1, fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, color: colors.ink },
  sectionAction: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.brand },
  divider: { height: 1, backgroundColor: colors.divider },
}));
