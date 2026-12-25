/**
 * Moderação: sugestões de correção de lugar.
 *
 * Só contas em `ADMIN_USER_IDS` entram (o backend recusa as demais); a entrada
 * fica em Configurações. É a fila do que as pessoas mandam em "Sugerir correção
 * ou avisar que fechou" na página de um lugar. Antes disto, essas sugestões
 * entravam na tabela e ninguém as via.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { moderationService, type AdminPlaceReport, type PlaceReportAction } from '@/api/services/moderationService';
import { ScreenLoader } from '@/components/ScreenLoader';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { EmptyState, Glass, PrimaryButton, SecondaryButton, TopBar } from '@/ui';
import { styled } from '@/design-system';

const TYPE_LABEL = { closed: 'Fechou', wrong_info: 'Informação errada', other: 'Outra coisa' } as const;

const NONE: AdminPlaceReport[] = [];

function age(hours: number): string {
  if (hours < 1) return 'agora';
  if (hours < 24) return `há ${hours} h`;
  return `há ${Math.round(hours / 24)} d`;
}

export default function PlaceReportsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useApiData(() => moderationService.placeReports(), NONE);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const items = useMemo(() => state.data.filter((r) => !done.has(r.id)), [state.data, done]);

  const resolve = useCallback(
    async (report: AdminPlaceReport, action: PlaceReportAction) => {
      setBusy(report.id);
      try {
        await moderationService.resolvePlaceReport(report.id, action);
        // `closed` também encerra as outras sugestões de "fechou" do lugar.
        setDone((prev) => {
          const next = new Set(prev);
          next.add(report.id);
          if (action === 'closed') {
            for (const r of state.data) if (r.place.id === report.place.id && r.type === 'closed') next.add(r.id);
          }
          return next;
        });
        toast.showSuccess(action === 'closed' ? 'Lugar escondido como fechado.' : 'Pronto.');
      } catch {
        toast.showError('Não foi possível agora. Tente de novo.');
      } finally {
        setBusy(null);
      }
    },
    [state.data, toast],
  );

  const confirmClose = (report: AdminPlaceReport) =>
    Alert.alert(
      'Esconder como fechado?',
      `“${report.place.name}” some do mapa, da home e das buscas. Dá para reverter limpando o motivo no banco.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Esconder', style: 'destructive', onPress: () => resolve(report, 'closed') },
      ],
    );

  // Ao atualizar, as já resolvidas nesta sessão voltam a depender do servidor.
  const refresh = useRefresh([state], { extra: async () => setDone(new Set()) });

  const ready = useScreenReady(state);
  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Sugestões de lugares" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar
        overlay
        title="Sugestões de lugares"
        subtitle={`${items.length} ${items.length === 1 ? 'aberta' : 'abertas'}`}
      />
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }]}
        refreshControl={refresh.control}
        ListEmptyComponent={
          state.error ? (
            <EmptyState compact icon="lock" title="Sem acesso" text="Esta conta não é de moderação." />
          ) : (
            <EmptyState compact icon="check" title="Tudo em dia" text="Nenhuma sugestão aberta no momento." />
          )
        }
        renderItem={({ item: r }) => {
          const sameClosed = r.openForPlace.closed ?? 0;
          const disabled = busy === r.id;
          return (
            <Glass variant="light" radius={24} style={styles.card}>
              <View style={styles.top}>
                <View style={[styles.tag, r.type === 'closed' && styles.tagClosed]}>
                  <Text style={[styles.tagText, r.type === 'closed' && styles.tagTextClosed]}>{TYPE_LABEL[r.type]}</Text>
                </View>
                <Text style={styles.age}>{age(r.ageHours)}</Text>
              </View>
              <Text style={styles.name}>{r.place.name}</Text>
              <Text style={styles.addr}>
                {[r.place.address, r.place.neighborhood].filter(Boolean).join(' · ')}
              </Text>
              {r.message ? <Text style={styles.msg}>“{r.message}”</Text> : null}
              <Text style={styles.meta}>
                por @{r.reporter.username}
                {sameClosed > 1 ? ` · ${sameClosed} pessoas dizem que fechou` : ''}
                {r.place.hiddenReason ? ` · já escondido (${r.place.hiddenReason})` : ''}
              </Text>
              <View style={styles.actions}>
                <SecondaryButton
                  label="Abrir lugar"
                  height={42}
                  compact
                  onPress={() => router.push({ pathname: '/place/[id]', params: { id: r.place.id } })}
                  style={styles.flex1}
                />
                <SecondaryButton label="Dispensar" height={42} compact onPress={() => resolve(r, 'dismissed')} style={styles.flex1} />
              </View>
              <View style={styles.actions}>
                <SecondaryButton label="Já corrigi" height={42} compact onPress={() => resolve(r, 'fixed')} style={styles.flex1} />
                <PrimaryButton
                  label="Fechou: esconder"
                  height={42}
                  compact
                  onPress={() => confirmClose(r)}
                  style={styles.flex1}
                />
              </View>
              {disabled ? <Text style={styles.sending}>Enviando…</Text> : null}
            </Glass>
          );
        }}
      />
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  card: { padding: 16, gap: 6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.brandTint },
  tagClosed: { backgroundColor: colors.fill },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
  tagTextClosed: { color: colors.white },
  age: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  name: { fontFamily: fonts.heading, fontSize: 19, color: colors.ink, marginTop: 2 },
  addr: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  msg: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink, marginTop: 4 },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  flex1: { flex: 1 },
  sending: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, textAlign: 'center' },
}));
