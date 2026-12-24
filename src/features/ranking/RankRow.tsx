/**
 * Linha de ranking.
 *  - `home`: círculo de 28 com a posição (1º ouro, 2º prata, 3º bronze), foto 48.
 *  - `list` (tela Ranking, 4º ao 10º): posição em Fraunces com a variação
 *    embaixo (▲ 2 / ▼ 1 / — / novo), foto 52.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { PlaceImage } from '@/components/RestaurantImage';
import { colors, fonts } from '@/theme';
import { Avatar } from '@/ui';
import type { RankItem, RankTipo } from './ranking';

export const MEDAL = [colors.gold, colors.silver, colors.bronze] as const;

export function RankPhoto({ item, tipo, size, radius }: { item: RankItem; tipo: RankTipo; size: number; radius: number }) {
  if (tipo === 'pessoas') return <Avatar uri={item.fotoUrl} name={item.nome} size={size} />;
  if (item.place) return <PlaceImage place={item.place} borderRadius={radius} style={{ width: size, height: size }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: colors.photo }}>
      {item.fotoUrl ? <Image source={{ uri: item.fotoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
    </View>
  );
}

function Variation({ v }: { v: RankItem['variacao'] }) {
  if (v === 'novo') return <Text style={[styles.var, { color: colors.brand }]}>novo</Text>;
  if (v == null) return null;
  if (v === 0) return <Text style={[styles.var, { color: colors.inkFaint }]}>—</Text>;
  return (
    <Text style={[styles.var, { color: v > 0 ? colors.rankUp : colors.rankDown }]}>
      {v > 0 ? '▲' : '▼'} {Math.abs(v)}
    </Text>
  );
}

export function RankRow({
  item,
  tipo,
  variant,
  last,
  onPress,
  unit,
}: {
  item: RankItem;
  tipo: RankTipo;
  variant: 'home' | 'list';
  last?: boolean;
  onPress: () => void;
  /** Sobrepõe a unidade (a Home mostra "na semana" no Em alta). */
  unit?: string;
}) {
  const home = variant === 'home';
  const medal = item.posicao <= 3 ? MEDAL[item.posicao - 1] : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.posicao}º, ${item.nome}, ${item.valor} ${unit ?? item.unidade}`}
      style={({ pressed }) => [home ? styles.rowHome : styles.rowList, !last && styles.divider, pressed && styles.pressed]}
    >
      {home ? (
        <View style={[styles.circle, { backgroundColor: medal ?? colors.brandWash }]}>
          <Text style={[styles.circleText, { color: medal ? colors.white : colors.brand }]}>{item.posicao}</Text>
        </View>
      ) : (
        <View style={styles.pos}>
          <Text style={styles.posText}>{item.posicao}</Text>
          <Variation v={item.variacao} />
        </View>
      )}
      <RankPhoto item={item} tipo={tipo} size={home ? 48 : 52} radius={14} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {item.nome}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {item.subtitulo}
        </Text>
      </View>
      <View style={styles.value}>
        <Text style={styles.valueText}>{item.valor}</Text>
        <Text style={styles.unit}>{unit ?? item.unidade}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rowHome: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14 },
  rowList: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  pressed: { opacity: 0.7 },
  circle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  circleText: { fontFamily: fonts.heading, fontSize: 15 },
  pos: { width: 30, alignItems: 'center', gap: 2 },
  posText: { fontFamily: fonts.heading, fontSize: 20, color: colors.brand },
  var: { fontFamily: fonts.bodySemi, fontSize: 10 },
  body: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  value: { alignItems: 'flex-end', gap: 1 },
  valueText: { fontFamily: fonts.heading, fontSize: 16, color: colors.brand },
  unit: { fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted },
});
