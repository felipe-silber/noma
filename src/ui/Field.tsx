import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, shadow } from '@/theme';
import { Icon, type IconName } from './icons';
import { styled } from '@/design-system';

export interface FieldProps extends Omit<TextInputProps, 'style'> {
  /** Rótulo acima do campo (13/600 inkSoft). */
  label?: string;
  /** Rótulo em caixa alta (estilo das seções de Criar). */
  capsLabel?: boolean;
  icon?: IconName;
  /** Prefixo fixo ("R$"). */
  prefix?: string;
  error?: string | null;
  hint?: string;
  /** Senha com botão de mostrar/ocultar. */
  password?: boolean;
  multilineHeight?: number;
  /** Contador "0 / 1000" no canto. */
  counter?: boolean;
  style?: StyleProp<ViewStyle>;
  right?: React.ReactNode;
}

/** Campo de texto em vidro claro, 54 de altura, raio 18. */
export const Field = forwardRef<React.ComponentRef<typeof TextInput>, FieldProps>(function Field(
  {
    label,
    capsLabel,
    icon,
    prefix,
    error,
    hint,
    password,
    multilineHeight,
    counter,
    style,
    right,
    value,
    maxLength,
    ...input
  },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const multiline = !!multilineHeight;
  return (
    <View style={[styles.wrap, style]}>
      {label ? (
        <Text style={capsLabel ? styles.caps : styles.label} nativeID={label}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          multiline && { height: multilineHeight, alignItems: 'flex-start', paddingTop: 16, paddingBottom: 28 },
          focused && styles.focused,
          !!error && styles.errorBorder,
        ]}
      >
        {icon ? <Icon name={icon} size={18} color={colors.inkMuted} /> : null}
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          ref={ref}
          value={value}
          maxLength={maxLength}
          placeholderTextColor={colors.inkFaint}
          selectionColor={colors.brand}
          secureTextEntry={password ? hidden : undefined}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          accessibilityLabelledBy={label}
          accessibilityLabel={input.accessibilityLabel ?? label}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.multiline]}
          {...input}
        />
        {password ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar senha' : 'Ocultar senha'}
            hitSlop={8}
            style={styles.eye}
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} color={colors.inkMuted} />
          </Pressable>
        ) : null}
        {right}
        {counter && maxLength ? (
          <Text style={styles.counter}>
            {(value ?? '').length} / {maxLength}
          </Text>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
});

const styles = styled(() => ({
  wrap: { gap: 8 },
  label: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.inkSoft },
  caps: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  field: {
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.glassFillEdge,
    backgroundColor: colors.glassFillStrong,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 22, y: 8 }, 2),
  },
  focused: { borderColor: colors.line },
  errorBorder: { borderColor: colors.tomato },
  prefix: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.inkMuted },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
  },
  multiline: { fontFamily: fonts.headingMedium, fontSize: 16, lineHeight: 24 },
  eye: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  counter: {
    position: 'absolute',
    right: 16,
    bottom: 12,
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkMuted,
  },
  error: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.tomato },
  hint: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
}));
