/**
 * Ranking (`noma-update-ranking`): tipo (Lugares / Listas / Pessoas),
 * métrica, período, "Só entre meus amigos", pódio do 1º ao 3º e lista do 4º
 * ao 10º com a variação de posição.
 */
import React, { useEffect, useState } from 'react';
import { useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { registerPlace } from '@/data/runtime';
import { RankPodium } from '@/features/ranking/RankPodium';
import { RankRow } from '@/features/ranking/RankRow';
import { METRICAS, PERIODOS, getRanking, type RankItem, type RankPeriodo, type RankTipo } from '@/features/ranking/ranking';
import { colors, fonts, space } from '@/theme';
import { Chip, EmptyState, Glass, Icon, Label, Segmented, Switch, TopBar } from '@/ui';
import { styled } from '@/design-system';

export default function RankingScreen() {
  const insets = useSafeAreaInsets();
  const [tipo, setTipo] = useState<RankTipo>('lugares');
  const [metrica, setMetrica] = useState(METRICAS.lugares[0].key);
  const [periodo, setPeriodo] = useState<RankPeriodo>('semana');
  const [soAmigos, setSoAmigos] = useState(false);
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Puxar para atualizar refaz a busca sem trocar nenhum filtro.
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    getRanking({ tipo, metrica, periodo, soAmigos, limite: 10 })
      .then((r) => alive && setItems(r))
      .catch(() => {
        if (!alive) return;
        setItems([]);
        setFailed(true);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tipo, metrica, periodo, soAmigos, nonce]);

  const refresh = useRefresh([{ refetch: () => setNonce((n) => n + 1), loading }]);

  const def = METRICAS[tipo].find((m) => m.key === metrica) ?? METRICAS[tipo][0];
  const caption = `${soAmigos ? 'Entre amigos' : 'Geral'} · ${PERIODOS.find((p) => p.key === periodo)!.caption}`;

  const open = (it: RankItem) => {
    if (tipo === 'lugares') {
      if (it.place) registerPlace(it.place);
      router.push({ pathname: '/place/[id]', params: { id: it.id } });
    } else if (tipo === 'listas') router.push({ pathname: '/collection/[id]', params: { id: it.id } });
    else router.push({ pathname: '/user/[id]', params: { id: it.id } });
  };

  // Primeira carga em tela inteira; trocar filtro depois mostra o indicador no lugar.
  const ready = useScreenReady({ ready: !loading });
  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Ranking" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Ranking" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={refresh.control}
        contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }}
      >
        <View style={styles.head}>
          <Label>{caption}</Label>
          <Text style={styles.title} accessibilityRole="header">
            {def.title}
          </Text>
        </View>

        <View style={styles.pad}>
          <Segmented
            value={tipo}
            height={48}
            onChange={(t) => {
              setTipo(t);
              // Trocar o tipo volta para a primeira métrica dele.
              setMetrica(METRICAS[t][0].key);
            }}
            segments={[
              { key: 'lugares', label: 'Lugares' },
              { key: 'listas', label: 'Listas' },
              { key: 'pessoas', label: 'Pessoas' },
            ]}
          />
        </View>

        <Label style={styles.sortLabel}>Ordenar por</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {METRICAS[tipo].map((m) => (
            <Chip key={m.key} label={m.label} selected={metrica === m.key} onPress={() => setMetrica(m.key)} />
          ))}
        </ScrollView>

        <View style={[styles.pad, styles.controls]}>
          <Segmented
            value={periodo}
            height={40}
            onChange={setPeriodo}
            segments={PERIODOS.map((p) => ({ key: p.key, label: p.label }))}
          />
          <Glass variant="light" radius={26} style={styles.friends}>
            <Icon name="users" size={20} color={colors.ink} />
            <View style={styles.flex1}>
              <Text style={styles.friendsTitle}>Só entre meus amigos</Text>
              <Text style={styles.friendsSub}>Ranking de quem você segue</Text>
            </View>
            <Switch value={soAmigos} onValueChange={setSoAmigos} accessibilityLabel="Só entre meus amigos" />
          </Glass>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.brand} style={styles.spinner} />
        ) : items.length === 0 ? (
          <EmptyState
            compact
            icon="trophy"
            title={failed ? 'Não deu para carregar' : 'Ninguém no ranking ainda'}
            text={
              failed
                ? 'Verifique sua conexão e tente de novo.'
                : soAmigos
                  ? 'Seus amigos ainda não têm atividade nesse período. Tente outro período ou o ranking geral.'
                  : 'Ainda não há atividade nesse período. Tente um período maior.'
            }
            style={styles.empty}
          />
        ) : (
          <>
            <RankPodium items={items.slice(0, 3)} tipo={tipo} onPress={open} />
            <View style={[styles.pad, styles.list]}>
              {items.slice(3).map((it, i, arr) => (
                <RankRow key={it.id} item={it} tipo={tipo} variant="list" last={i === arr.length - 1} onPress={() => open(it)} />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pad: { paddingHorizontal: space.screenX },
  head: { paddingHorizontal: space.screenX, paddingTop: 6, paddingBottom: 18, gap: 4 },
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 36, letterSpacing: -0.32, color: colors.ink },
  sortLabel: { paddingHorizontal: space.screenX, marginTop: 22 },
  chips: { paddingHorizontal: space.screenX, gap: 8, paddingTop: 10, paddingBottom: 18 },
  controls: { gap: 12, marginBottom: 22 },
  friends: { height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  friendsTitle: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  friendsSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  spinner: { marginTop: 40 },
  empty: { marginTop: 20 },
  list: { marginTop: 18 },
}));
