import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';
import { PhotoScrim } from './PhotoScrim';
import { PressableScale } from './PressableScale';

interface Props {
  title: string;
  image?: string | null;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Card de categoria — §7 `NomaCategoryCard`.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * APENAS FOTO E TÍTULO.
 *
 * O §6 é explícito: "as categorias fotográficas exibem apenas foto e título,
 * **sem ícone nem contador**". O §7 completa proibindo a seção "Mais
 * categorias". Não adicione aqui um badge de quantos lugares a categoria
 * tem, nem o ícone de talher — a foto já diz o que é, e o contador envelhece
 * errado assim que o catálogo muda.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Proporção de 1,2:1 com altura adaptável e título no rodapé sobre gradiente
 * (§5).
 */
export function NomaCategoryCard({ title, image, onPress, style }: Props) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[styles.card, style]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          style={styles.image}
          contentFit="cover"
          transition={180}
          accessibilityIgnoresInvertColors
        />
      ) : (
        // Sem foto, o §10 pede "visual tipográfico neutro", não uma imagem
        // quebrada nem um cinza vazio.
        <View style={[styles.image, styles.placeholder]} />
      )}

      <PhotoScrim />

      <View style={styles.titleBox}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = styled((t) => ({
  card: {
    aspectRatio: layout.categoryCardAspect,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
    justifyContent: 'flex-end',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  placeholder: {
    backgroundColor: t.accent.strong,
  },
  titleBox: {
    padding: spacing.md,
  },
  title: {
    ...typography.cardTitle,
    color: t.text.onAccent,
  },
}));
