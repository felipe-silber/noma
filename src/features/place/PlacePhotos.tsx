import React, { useMemo, useState } from 'react';
import { Dimensions, Modal, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { CameraIcon, CloseIcon } from '@/components/icons/Icons';
import {
  NomaEmptyState,
  NomaIconButton,
  layout,
  radius,
  spacing,
  styled,
  typography,
} from '@/design-system';
import type { Place, Review } from '@/types';

interface Props {
  place: Place;
  reviews: Review[];
  onAddPhoto: () => void;
}

const GUTTER = spacing.xs;
const COLUMNS = 3;
const TILE =
  (Dimensions.get('window').width - layout.screenPaddingH * 2 - GUTTER * (COLUMNS - 1)) / COLUMNS;

interface Photo {
  uri: string;
  /** Quem enviou. `undefined` quando a foto é a capa do lugar. */
  authorName?: string;
}

/**
 * Aba "Fotos" — §9.
 *
 * Não existia no app: a página do lugar tinha só duas abas (Avaliações e
 * Informações), e as fotos das avaliações ficavam enterradas dentro de cada
 * card. O §9 pede as três abas, e o §1 diz que "fotografia protagoniza" —
 * uma grade é o único lugar onde ela de fato protagoniza.
 *
 * Reúne a capa, a galeria do lugar e as fotos que as pessoas anexaram às
 * avaliações, nessa ordem e sem repetir.
 */
export function PlacePhotos({ place, reviews, onAddPhoto }: Props) {
  const [open, setOpen] = useState<number | null>(null);

  const photos = useMemo<Photo[]>(() => {
    const seen = new Set<string>();
    const out: Photo[] = [];

    const push = (uri?: string | null, authorName?: string) => {
      if (!uri || seen.has(uri)) return;
      seen.add(uri);
      out.push({ uri, authorName });
    };

    push(place.coverImage);
    for (const uri of place.photos ?? []) push(uri);
    for (const r of reviews) {
      for (const p of r.photos ?? []) push(p.uri, r.user?.name);
    }
    return out;
  }, [place.coverImage, place.photos, reviews]);

  if (photos.length === 0) {
    return (
      <NomaEmptyState
        icon={(c, s) => <CameraIcon size={s} color={c} />}
        title="Nenhuma foto ainda"
        text="As fotos que as pessoas anexam às avaliações aparecem aqui."
        actionLabel="Avaliar e enviar foto"
        onAction={onAddPhoto}
      />
    );
  }

  const current = open !== null ? photos[open] : null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.count}>
        {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
      </Text>

      <View style={styles.grid}>
        {photos.map((p, i) => (
          <Pressable
            key={p.uri}
            onPress={() => setOpen(i)}
            accessibilityRole="imagebutton"
            accessibilityLabel={
              p.authorName ? `Foto de ${p.authorName}` : `Foto de ${place.name}`
            }
          >
            <Image
              source={{ uri: p.uri }}
              style={styles.tile}
              contentFit="cover"
              transition={150}
              accessibilityIgnoresInvertColors
            />
          </Pressable>
        ))}
      </View>

      {/* Visor em tela cheia. Fundo quase opaco: a foto é o conteúdo, e
          qualquer coisa atrás dela compete. */}
      <Modal
        visible={current !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(null)}
      >
        <View style={styles.viewer}>
          <Pressable style={styles.viewerBackdrop} onPress={() => setOpen(null)} />

          {current && (
            <Image
              source={{ uri: current.uri }}
              style={styles.viewerImage}
              contentFit="contain"
              accessibilityIgnoresInvertColors
            />
          )}

          <View style={styles.viewerTop}>
            <NomaIconButton
              variant="glass"
              icon={(c, s) => <CloseIcon size={s} color={c} />}
              onPress={() => setOpen(null)}
              accessibilityLabel="Fechar foto"
            />
          </View>

          {!!current?.authorName && (
            <View style={styles.viewerCaption} pointerEvents="none">
              <Text style={styles.viewerCaptionText}>Foto de {current.authorName}</Text>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    gap: spacing.md,
  },
  count: {
    ...typography.caption,
    color: t.text.secondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GUTTER,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: radius.xs,
    backgroundColor: t.bg.surfaceAlt,
  },

  viewer: {
    flex: 1,
    backgroundColor: 'rgba(8,5,6,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  viewerImage: {
    width: '100%',
    height: '80%',
  },
  viewerTop: {
    position: 'absolute',
    top: 56,
    right: layout.screenPaddingH,
  },
  viewerCaption: {
    position: 'absolute',
    bottom: 56,
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    alignItems: 'center',
  },
  viewerCaptionText: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.86)',
  },
}));
