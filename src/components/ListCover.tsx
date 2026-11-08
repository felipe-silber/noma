import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import {
  styled,
} from '@/design-system';

/** No máximo quatro fotos entram na montagem. */
const MAX_TILES = 4;

interface Props {
  /** Capa escolhida pelo autor. Quando existe, ela vence a montagem. */
  coverImage?: string;
  /** Fotos dos lugares, na ordem da lista. */
  images: (string | undefined)[];
  style?: StyleProp<ViewStyle>;
}

/**
 * Capa de lista. Sem foto escolhida, monta um mosaico com as fotos dos lugares:
 * uma foto ocupa tudo, duas dividem ao meio, três viram uma grande e duas
 * empilhadas, e quatro ou mais formam uma grade 2×2.
 */
export function ListCover({ coverImage, images, style }: Props) {
  if (coverImage) {
    return (
      <View style={[styles.frame, style]}>
        <Image source={{ uri: coverImage }} style={styles.fill} resizeMode="cover" />
      </View>
    );
  }

  const photos = Array.from(new Set(images.filter((uri): uri is string => !!uri))).slice(0, MAX_TILES);
  const tile = (uri: string) => (
    <Image key={uri} source={{ uri }} style={styles.tile} resizeMode="cover" />
  );

  let content: React.ReactNode = null;
  if (photos.length === 1) {
    content = <Image source={{ uri: photos[0] }} style={styles.fill} resizeMode="cover" />;
  } else if (photos.length === 2) {
    content = <View style={styles.row}>{photos.map(tile)}</View>;
  } else if (photos.length === 3) {
    content = (
      <View style={styles.row}>
        {tile(photos[0])}
        <View style={styles.column}>{photos.slice(1).map(tile)}</View>
      </View>
    );
  } else if (photos.length === 4) {
    content = (
      <View style={styles.column}>
        <View style={styles.row}>{photos.slice(0, 2).map(tile)}</View>
        <View style={styles.row}>{photos.slice(2).map(tile)}</View>
      </View>
    );
  }

  return <View style={[styles.frame, style]}>{content}</View>;
}

const styles = styled((t) => ({
  // O fundo aparece nos 2px entre as fotos e serve de divisória.
  frame: {
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  column: {
    flex: 1,
    gap: 2,
  },
  tile: {
    flex: 1,
    backgroundColor: t.bg.surfaceAlt,
  },
}));
