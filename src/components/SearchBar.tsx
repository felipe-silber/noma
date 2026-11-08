import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import {
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { SearchIcon, CloseIcon } from './icons/Icons';

interface Props {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onClear?: () => void;
}

export function SearchBar({ value, onChangeText, placeholder = 'Buscar...', autoFocus, onClear }: Props) {
  // styles defined at module scope for consistent typing

  return (
    <View style={styles.wrap}>
      <SearchIcon size={18} color={theme.text.muted} />
      <TextInput
        autoFocus={autoFocus}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.text.muted}
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable onPress={onClear} hitSlop={8}>
          <CloseIcon size={16} color={theme.text.muted} />
        </Pressable>
      )}
    </View>
  );
}

export default SearchBar;

const styles = styled((t) => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    width: '100%',
  },
  input: {
    flex: 1,
    ...typography.body,
    color: t.text.primary,
  },
}));
