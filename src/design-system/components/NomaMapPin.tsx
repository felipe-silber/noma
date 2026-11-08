import React from 'react';
import { Text, View } from 'react-native';
import { ForkKnifeIcon, GlassIcon, PlateIcon } from '@/components/icons/Icons';
import type { PlaceCategory } from '@/types';
import { styled, theme } from '../runtime';
import { radius } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';

const SIZE = 38;
const SELECTED_SIZE = 50;
/**
 * Caixa do marcador.
 *
 * Só o necessário para o pino selecionado e o halo caberem. Era 2,2× o
 * tamanho do pino, o que criava uma área transparente de 84pt em volta de
 * CADA pino — e num mapa com dezenas delas, as caixas se sobrepõem. O toque
 * ia para a área invisível do pino vizinho, que estava por cima, e o pino
 * que a pessoa mirou não reagia. Era a principal causa de "cliquei e não
 * abriu".
 */
const BOX = SELECTED_SIZE + 8;

const CATEGORY_ICON: Record<PlaceCategory, (c: string, s: number) => React.ReactNode> = {
  restaurant: (c, s) => <ForkKnifeIcon size={s} color={c} />,
  bar: (c, s) => <GlassIcon size={s} color={c} />,
  cafe: (c, s) => <PlateIcon size={s} color={c} />,
  bakery: (c, s) => <PlateIcon size={s} color={c} />,
  rooftop: (c, s) => <GlassIcon size={s} color={c} />,
  wine_bar: (c, s) => <GlassIcon size={s} color={c} />,
  speakeasy: (c, s) => <GlassIcon size={s} color={c} />,
};

interface PinProps {
  category: PlaceCategory;
  selected?: boolean;
}

/**
 * Pino do mapa — §7 `NomaMapPin`.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * ESTÁTICO DE PROPÓSITO, SEM REANIMATED.
 *
 * O §8 pede que o pino selecionado cresça com mola. A primeira versão fazia
 * isso, e o pino frequentemente não mudava ao ser tocado: o
 * `react-native-maps` tira um snapshot da view do marcador e só o atualiza
 * enquanto `tracksViewChanges` está ligado. A animação rodava na thread de
 * UI, fora do ciclo que dispara o snapshot, então o mapa continuava
 * desenhando o pino antigo.
 *
 * Aqui o selecionado é outro desenho, não o mesmo desenho animado — maior,
 * mais escuro e com halo. O `ExploreMap` liga `tracksViewChanges` por uma
 * janela curta a cada troca de seleção, o que basta para o mapa redesenhar.
 * Um pino que responde sempre vale mais que um que às vezes tem mola.
 * ──────────────────────────────────────────────────────────────────────────
 */
export function NomaMapPin({ category, selected }: PinProps) {
  const t = theme;
  const size = selected ? SELECTED_SIZE : SIZE;

  return (
    <View style={styles.box}>
      {selected && <View style={styles.halo} pointerEvents="none" />}
      <View
        style={[
          styles.pin,
          { width: size, height: size },
          selected && styles.pinSelected,
        ]}
      >
        {CATEGORY_ICON[category](t.text.onAccent, selected ? 24 : 18)}
      </View>
    </View>
  );
}

interface ClusterProps {
  count: number;
}

/**
 * Agrupamento de pinos — variante `clustered` do §7.
 *
 * Cresce com a quantidade, mas em três degraus e não continuamente: um
 * círculo proporcional a 400 lugares cobriria meio mapa.
 */
export function NomaMapCluster({ count }: ClusterProps) {
  const size = count >= 100 ? 54 : count >= 20 ? 46 : 40;

  return (
    <View style={[styles.cluster, { width: size, height: size }]}>
      <Text style={[styles.clusterText, tabularNums]} maxFontSizeMultiplier={1.2}>
        {count > 999 ? '999+' : count}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  box: {
    width: BOX,
    height: BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: BOX,
    height: BOX,
    borderRadius: radius.pill,
    backgroundColor: t.accent.fill,
    opacity: 0.28,
  },
  pin: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.fill,
    borderWidth: 2,
    borderColor: t.text.onAccent,
    ...t.elevation.card,
  },
  pinSelected: {
    backgroundColor: t.accent.strong,
    borderWidth: 3,
    ...t.elevation.floating,
  },
  cluster: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.bg.surface,
    borderWidth: 2,
    borderColor: t.accent.fill,
    ...t.elevation.card,
  },
  clusterText: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
}));
