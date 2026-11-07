import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { CloseIcon, SearchIcon } from '@/components/icons/Icons';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { GlassSurface } from './GlassSurface';

interface BaseProps {
  placeholder?: string;
  /** Vidro, para quando a barra flutua sobre mapa ou foto. */
  glass?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Ação à direita — tipicamente o toggle Lista/Mapa ou o botão de filtros. */
  trailing?: React.ReactNode;
}

interface InputProps extends BaseProps {
  value: string;
  onChangeText: (v: string) => void;
  onClear?: () => void;
  autoFocus?: boolean;
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  returnKeyType?: TextInputProps['returnKeyType'];
}

/**
 * Campo de busca — §7 `NomaSearchBar`.
 *
 * O §7 e o §14 pedem a mesma coisa duas vezes: **apenas lupa, sem
 * microfone**. Não há ditado aqui, e não deve haver.
 */
/** O tipo da instância do TextInput, derivado do componente — o RN 0.88 não
 *  exporta mais um nome estável para ele. */
export type TextInputHandle = React.ComponentRef<typeof TextInput>;

export const NomaSearchBar = forwardRef<TextInputHandle, InputProps>(function NomaSearchBar(
  {
    value,
    onChangeText,
    onClear,
    placeholder = 'Buscar',
    autoFocus,
    glass,
    style,
    trailing,
    onSubmitEditing,
    returnKeyType = 'search',
  },
  ref,
) {
  const t = theme;
  const [focused, setFocused] = useState(false);

  const body = (
    <View style={styles.row}>
      <SearchIcon size={19} color={focused ? t.accent.ink : t.text.muted} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={t.text.muted}
        autoFocus={autoFocus}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        keyboardAppearance={t.scheme}
        style={styles.input}
        accessibilityLabel={placeholder}
      />
      {value.length > 0 && (
        <Pressable
          onPress={onClear}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Limpar busca"
        >
          <CloseIcon size={17} color={t.text.secondary} />
        </Pressable>
      )}
      {trailing}
    </View>
  );

  if (glass) {
    return (
      <GlassSurface radius={radius.pill} style={style} contentStyle={styles.glassInner}>
        {body}
      </GlassSurface>
    );
  }

  return (
    <View
      style={[
        styles.solid,
        { borderColor: focused ? t.accent.ink : t.border.subtle },
        style,
      ]}
    >
      {body}
    </View>
  );
});

interface TriggerProps extends BaseProps {
  onPress: () => void;
  /** Texto exibido no lugar do valor digitado. */
  label?: string;
}

/**
 * A mesma barra, mas como botão que abre a tela de busca.
 *
 * Existe porque um `TextInput` de verdade sobre o mapa prende o teclado
 * aberto em cima do conteúdo. Visualmente idêntica à versão com input — é o
 * ponto: o usuário não precisa saber que são duas peças.
 */
export function NomaSearchTrigger({
  onPress,
  label = 'Buscar',
  glass,
  style,
  trailing,
}: TriggerProps) {
  const t = theme;

  const body = (
    <View style={styles.row}>
      <SearchIcon size={19} color={t.text.muted} />
      <Text style={[styles.input, styles.placeholder]} numberOfLines={1}>
        {label}
      </Text>
      {trailing}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="search"
      accessibilityLabel={label}
      style={style}
    >
      {glass ? (
        <GlassSurface radius={radius.pill} contentStyle={styles.glassInner}>
          {body}
        </GlassSurface>
      ) : (
        <View style={[styles.solid, { borderColor: t.border.subtle }]}>{body}</View>
      )}
    </Pressable>
  );
}

const styles = styled((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
  },
  glassInner: {
    // O vidro já desenha a borda; aqui só o respiro interno.
    paddingVertical: 2,
  },
  solid: {
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: t.bg.surface,
  },
  input: {
    flex: 1,
    ...typography.bodyLg,
    color: t.text.primary,
    // Sem isto o Android dá ao TextInput um padding vertical próprio que
    // desalinha o texto da lupa.
    paddingVertical: 0,
  },
  placeholder: {
    color: t.text.muted,
  },
}));
