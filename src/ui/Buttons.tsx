import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '@/theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './icons';
import { styled } from '@/design-system';

const pressed = (p: boolean) => ({ opacity: p ? 0.86 : 1, transform: [{ scale: p ? 0.98 : 1 }] });

/* ── RoundButton ───────────────────────────────────────────────────────── */

export interface RoundButtonProps {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  /** `light` sobre fundo claro; `clear` sobre foto/bordô. */
  variant?: 'light' | 'clear';
  size?: number;
  iconSize?: number;
  iconColor?: string;
  /** Preenchimento do ícone (salvo/curtido). */
  iconFill?: string;
  /** Bolinha de notificação. */
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Botão redondo de vidro de 44px (voltar, salvar, compartilhar, engrenagem, fechar). */
export function RoundButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'light',
  size = 44,
  iconSize = 20,
  iconColor,
  iconFill,
  badge,
  style,
}: RoundButtonProps) {
  const color = iconColor ?? (variant === 'clear' ? colors.white : colors.ink);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed: p }) => [pressed(p), style]}
    >
      <Glass variant={variant} radius={size / 2} style={[styles.round, { width: size, height: size }]}>
        <Icon name={icon} size={iconSize} color={color} strokeWidth={variant === 'clear' ? 2.1 : 1.9} fill={iconFill} />
        {badge ? <View style={styles.badge} /> : null}
      </Glass>
    </Pressable>
  );
}

/** Pílula de vidro com dois (ou mais) ícones — salvar + compartilhar. */
export function RoundButtonGroup({
  items,
  variant = 'clear',
  style,
}: {
  items: { icon: IconName; onPress?: () => void; accessibilityLabel: string; fill?: string }[];
  variant?: 'light' | 'clear';
  style?: StyleProp<ViewStyle>;
}) {
  const color = variant === 'clear' ? colors.white : colors.ink;
  return (
    <Glass variant={variant} radius={22} style={[styles.group, style]}>
      {items.map((it) => (
        <Pressable
          key={it.accessibilityLabel}
          onPress={it.onPress}
          accessibilityRole="button"
          accessibilityLabel={it.accessibilityLabel}
          style={({ pressed: p }) => [styles.groupItem, { opacity: p ? 0.6 : 1 }]}
        >
          <Icon name={it.icon} size={20} color={color} strokeWidth={2.1} fill={it.fill} />
        </Pressable>
      ))}
    </Glass>
  );
}

/* ── PrimaryButton / SecondaryButton ───────────────────────────────────── */

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  height?: number;
  fontSize?: number;
  /** Largura automática (padrão 26 de respiro) em vez de esticar. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  haptic?: boolean;
  /** Cor do texto do botão secundário. */
  tone?: 'ink' | 'brand';
}

/** Pílula bordô (vidro tint), texto creme 15/600. */
export function PrimaryButton({
  label,
  onPress,
  icon,
  loading,
  disabled,
  height = 54,
  fontSize = 15,
  compact,
  style,
  accessibilityLabel,
  haptic = true,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={() => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.();
      }}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed: p }) => [compact && styles.selfStart, pressed(p), disabled && styles.disabled, style]}
    >
      <Glass variant="tint" radius={height / 2} style={[styles.btn, { height }, compact && styles.compact]}>
        {loading ? (
          <ActivityIndicator color={colors.onFill} />
        ) : (
          <>
            {icon ? <Icon name={icon} size={18} color={colors.onFill} strokeWidth={2.2} /> : null}
            <Text style={[styles.primaryLabel, { fontSize }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
              {label}
            </Text>
          </>
        )}
      </Glass>
    </Pressable>
  );
}

/** Pílula de vidro claro, texto tinta (Rota, Ligar, Limpar). */
export function SecondaryButton({
  label,
  onPress,
  icon,
  loading,
  disabled,
  height = 54,
  fontSize = 15,
  compact,
  style,
  accessibilityLabel,
  tone = 'ink',
}: ButtonProps) {
  const fg = tone === 'brand' ? colors.brand : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed: p }) => [compact && styles.selfStart, pressed(p), disabled && styles.disabled, style]}
    >
      <Glass variant="light" radius={height / 2} style={[styles.btn, { height }, compact && styles.compact]}>
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : (
          <>
            {icon ? <Icon name={icon} size={20} color={fg} strokeWidth={2} /> : null}
            <Text style={[styles.secondaryLabel, { fontSize, color: fg }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
              {label}
            </Text>
          </>
        )}
      </Glass>
    </Pressable>
  );
}

/** Link de texto bordô ("Ver tudo ›", "Esqueci minha senha"). */
export function TextLink({
  label,
  onPress,
  style,
  underline,
  color = colors.brand,
  size = 14,
}: {
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  underline?: boolean;
  color?: string;
  size?: number;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="link" style={style}>
      {({ pressed: p }) => (
        <Text
          style={[
            styles.link,
            { color: p ? colors.brandDark : color, fontSize: size },
            underline && styles.underline,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = styled(() => ({
  round: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: 11,
    top: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.tomato,
    borderWidth: 2,
    borderColor: colors.white,
  },
  group: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  groupItem: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  compact: { paddingHorizontal: 26 },
  selfStart: { alignSelf: 'center' },
  primaryLabel: { fontFamily: fonts.bodySemi, color: colors.onFill },
  secondaryLabel: { fontFamily: fonts.bodySemi, color: colors.ink },
  disabled: { opacity: 0.5 },
  link: { fontFamily: fonts.bodyMedium },
  underline: { textDecorationLine: 'underline', fontFamily: fonts.bodySemi },
}));
