import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, shadow } from '@/theme';
import type { PlaceCategory } from '@/types';
import { styled } from '@/design-system';

/**
 * Pino do mapa (Explorar-Mapa): pílula branca com a nota; quando um amigo
 * foi, a inicial dele à esquerda. Selecionado: a MESMA pílula, só que bordô —
 * o formato e o tamanho não mudam, então o toque não faz o pino "pular" nem
 * muda a área de toque dos vizinhos.
 *
 * Sem imagem de rede dentro do marcador: o react-native-maps tira um retrato
 * da view e a foto não carregaria a tempo — a inicial sempre aparece.
 */
interface PinProps {
  category: PlaceCategory;
  selected?: boolean;
  rating?: number;
  /** Nome do amigo que foi (mostra a inicial). */
  friend?: string | null;
}

const fmt = (v?: number) => (v && v > 0 ? v.toFixed(1).replace('.', ',') : '•');

export function NomaMapPin({ selected, rating, friend }: PinProps) {
  const initial = friend?.trim()?.[0]?.toUpperCase();
  return (
    <View style={styles.box}>
      <View style={[styles.pill, selected && styles.pillOn]}>
        {initial ? (
          <View style={[styles.dot, selected && styles.dotOn]}>
            <Text style={[styles.dotText, selected && styles.dotTextOn]}>{initial}</Text>
          </View>
        ) : null}
        <Text style={[styles.value, selected && styles.valueOn]} maxFontSizeMultiplier={1.2}>
          {fmt(rating)}
        </Text>
      </View>
    </View>
  );
}

export function NomaMapCluster({ count }: { count: number }) {
  const size = count >= 100 ? 50 : count >= 20 ? 44 : 38;
  return (
    <View style={[styles.cluster, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={styles.clusterText} maxFontSizeMultiplier={1.2}>
        {count > 999 ? '999+' : count}
      </Text>
    </View>
  );
}

const styles = styled(() => ({
  // A caixa abraça a pílula, com folga só para a sombra. Ela É a área de toque
  // do marcador no MapKit: a caixa fixa de 96×54 que existia antes (do tamanho
  // do pino selecionado) era invisível, se sobrepunha aos vizinhos num bairro
  // denso e roubava o toque. Como o pino selecionado tem o mesmo tamanho do
  // normal, a caixa nunca muda; só a cor muda, e o ExploreMap liga
  // `tracksViewChanges` por um instante a cada troca de seleção para repintar.
  box: { padding: 5, alignItems: 'center', justifyContent: 'center' },
  pill: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    ...shadow({ color: colors.ink, opacity: 0.16, radius: 10, y: 3 }, 4),
  },
  pillOn: {
    backgroundColor: colors.fill,
    borderColor: colors.brandLight,
    ...shadow({ color: colors.brand, opacity: 0.35, radius: 14, y: 5 }, 8),
  },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: colors.photo },
  dotText: { fontFamily: fonts.bodySemi, fontSize: 10, color: colors.inkMuted },
  dotTextOn: { color: colors.brand },
  value: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink, fontVariant: ['tabular-nums'] },
  valueOn: { color: colors.white },
  cluster: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.brand,
    ...shadow({ color: colors.ink, opacity: 0.16, radius: 10, y: 3 }, 4),
  },
  clusterText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.brand },
}));
