/**
 * Seção "Rankings" da Home: chips de métrica (estado local, padrão "Mais
 * visitados"), top 5 da semana num card de vidro e "Ver ranking completo".
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { registerPlace } from '@/data/runtime';
import { colors, fonts, space } from '@/theme';
import { Chip, Glass, PrimaryButton, SectionHeader } from '@/ui';
import { RankRow } from './RankRow';
import { METRICAS, getRanking, type RankItem } from './ranking';
import { styled } from '@/design-system';

export function HomeRankings() {
  const [metrica, setMetrica] = useState(METRICAS.lugares[0].key);
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getRanking({ tipo: 'lugares', metrica, periodo: 'semana', soAmigos: false, limite: 5 })
      .then((r) => alive && setItems(r))
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [metrica]);

  const open = () => router.push('/ranking');

  return (
    <View style={styles.section}>
      <SectionHeader title="Rankings" style={styles.pad} onAction={open} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {METRICAS.lugares.map((m) => (
          <Chip key={m.key} label={m.label} selected={metrica === m.key} onPress={() => setMetrica(m.key)} />
        ))}
      </ScrollView>
      <View style={[styles.pad, styles.body]}>
        <Glass variant="light" radius={24} style={styles.card}>
          {loading ? (
            <ActivityIndicator color={colors.brand} style={styles.spinner} />
          ) : items.length === 0 ? (
            <Text style={styles.none}>Ainda não há atividade nesta semana.</Text>
          ) : (
            items.map((it, i) => (
              <RankRow
                key={it.id}
                item={it}
                tipo="lugares"
                variant="home"
                unit={metrica === 'trending' ? 'na semana' : undefined}
                last={i === items.length - 1}
                onPress={() => {
                  if (it.place) registerPlace(it.place);
                  router.push({ pathname: '/place/[id]', params: { id: it.id } });
                }}
              />
            ))
          )}
        </Glass>
        <PrimaryButton label="Ver ranking completo ›" height={52} onPress={open} />
      </View>
    </View>
  );
}

const styles = styled(() => ({
  section: { gap: 14 },
  pad: { paddingHorizontal: space.screenX },
  chips: { paddingHorizontal: space.screenX, gap: 8 },
  body: { gap: 14 },
  card: { overflow: 'hidden' },
  spinner: { paddingVertical: 32 },
  none: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
}));
