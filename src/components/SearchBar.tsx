import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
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
      <SearchIcon size={18} color={colors.textTertiary} />
      <TextInput
        autoFocus={autoFocus}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable onPress={onClear} hitSlop={8}>
          <CloseIcon size={16} color={colors.textTertiary} />
        </Pressable>
      )}
    </View>
  );
}

export default SearchBar;

const styles = themed((c) => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    width: '100%',
  },
  input: {
    flex: 1,
    ...typography.body,
    color: c.textPrimary,
  },
}));
