/**
 * Pódio do ranking: 2º à esquerda, 1º no centro (maior, anel dourado e
 * coroa), 3º à direita. Medalha numerada sobre a base da foto.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '@/theme';
import { MEDAL, RankPhoto } from './RankRow';
import type { RankItem, RankTipo } from './ranking';
import { styled } from '@/design-system';

function Crown() {
  return (
    <Svg width={24} height={16} viewBox="0 0 24 16">
      <Path d="M2 14h20l-2-10-5 5-3-7-3 7-5-5z" fill={colors.gold} />
    </Svg>
  );
}

export function RankPodium({ items, tipo, onPress }: { items: RankItem[]; tipo: RankTipo; onPress: (it: RankItem) => void }) {
  const order = [items[1], items[0], items[2]];
  const round = tipo === 'pessoas';
  return (
    <View style={styles.panel}>
      <LinearGradient colors={colors.podium} style={[StyleSheet.absoluteFill, styles.radius]} />
      {order.map((it, slot) => {
        if (!it) return <View key={slot} style={styles.col} />;
        const first = it.posicao === 1;
        const size = first ? 112 : 86;
        const r = round ? size / 2 : first ? 30 : 16;
        return (
          <Pressable
            key={it.id}
            onPress={() => onPress(it)}
            accessibilityRole="button"
            accessibilityLabel={`${it.posicao}º, ${it.nome}, ${it.valor}`}
            style={[styles.col, first && styles.colFirst]}
          >
            {first ? <Crown /> : null}
            <View>
              <View style={[first && { borderWidth: 3, borderColor: colors.gold, borderRadius: r + 3 }]}>
                <RankPhoto item={it} tipo={tipo} size={size} radius={r} />
              </View>
              <View style={[styles.medal, { backgroundColor: MEDAL[it.posicao - 1] }]}>
                <Text style={styles.medalText}>{it.posicao}</Text>
              </View>
            </View>
            <Text style={styles.name} numberOfLines={2}>
              {it.nome}
            </Text>
            <Text style={[styles.value, first && styles.valueFirst]}>{it.valor}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = styled(() => ({
  panel: { marginHorizontal: 20, paddingTop: 34, paddingBottom: 22, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 12 },
  radius: { borderRadius: 28 },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  colFirst: { flex: 1.3 },
  medal: {
    position: 'absolute',
    bottom: -14,
    left: '50%',
    marginLeft: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalText: { fontFamily: fonts.heading, fontSize: 14, color: colors.white },
  name: { marginTop: 16, fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink, textAlign: 'center' },
  value: { fontFamily: fonts.heading, fontSize: 15, color: colors.brand },
  valueFirst: { fontSize: 18 },
}));
