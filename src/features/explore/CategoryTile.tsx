/** Ícone "gloss" de categoria do Explorar (cor própria + brilho + ícone creme). */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { categoryColors, colors, fonts, gloss, shadow } from '@/theme';
import { Icon } from '@/ui';
import type { DesignCategory } from './designCategories';
import { styled } from '@/design-system';

export function CategoryIcon({ category, size, iconSize }: { category: DesignCategory; size: number; iconSize?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.28, backgroundColor: categoryColors[category.key] }]}>
      <LinearGradient
        colors={gloss.sheen}
        locations={[0, 0.45, 0.6]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Icon name={category.icon} size={iconSize ?? Math.round(size * 0.36)} color={colors.onFill} />
    </View>
  );
}

export function CategoryTile({ category, size, onPress }: { category: DesignCategory; size: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={category.label}
      style={({ pressed }) => [styles.wrap, { width: size }, pressed && styles.pressed]}
    >
      <CategoryIcon category={category} size={size} />
      <Text style={styles.label} numberOfLines={1}>
        {category.label}
      </Text>
    </Pressable>
  );
}

const styles = styled(() => ({
  wrap: { alignItems: 'center', gap: 8 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: gloss.border,
    ...shadow({ color: colors.ink, opacity: 0.18, radius: 18, y: 8 }, 4),
  },
  label: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.ink },
}));
