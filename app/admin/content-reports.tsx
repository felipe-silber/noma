/**
 * Moderação: denúncias de conteúdo (avaliações, listas e perfis).
 *
 * A diretriz 1.2 da App Store exige agir sobre denúncia em até 24 horas. A fila
 * mostra as mais antigas primeiro e marca em destaque o que está perto do
 * prazo. Só contas em `ADMIN_USER_IDS` entram; a entrada fica em Configurações.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import {
  moderationService,
  type AdminContentReport,
  type ContentReportAction,
} from '@/api/services/moderationService';
import { ScreenLoader } from '@/components/ScreenLoader';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { EmptyState, Glass, PrimaryButton, SecondaryButton, TopBar } from '@/ui';
import { styled } from '@/design-system';

const REASON: Record<AdminContentReport['reason'], string> = {
  offensive: 'Ofensivo',
  harassment: 'Assédio',
  fake: 'Falso',
  spam: 'Spam',
  other: 'Outro',
};
const KIND: Record<AdminContentReport['targetType'], string> = {
  review: 'Avaliação',
  list: 'Lista',
  user: 'Perfil',
};

/** A partir daqui o prazo de 24 h da Apple está perto. */
const URGENT_AFTER_HOURS = 18;

const NONE: AdminContentReport[] = [];

function age(hours: number): string {
  if (hours < 1) return 'agora';
  if (hours < 24) return `há ${hours} h`;
  return `há ${Math.round(hours / 24)} d`;
}

function open(r: AdminContentReport) {
  if (r.targetType === 'review') router.push({ pathname: '/review/[id]', params: { id: r.targetId } });
  else if (r.targetType === 'list') router.push({ pathname: '/collection/[id]', params: { id: r.targetId } });
  else router.push({ pathname: '/user/[id]', params: { id: r.targetId } });
}

export default function ContentReportsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const state = useApiData(() => moderationService.contentReports(), NONE);
  const [done, setDone] = useState<Set<string>>(new Set());

  const items = useMemo(() => state.data.filter((r) => !done.has(r.id)), [state.data, done]);

  const resolve = useCallback(
    async (report: AdminContentReport, action: ContentReportAction) => {
      try {
        await moderationService.resolveContentReport(report.id, action);
        setDone((prev) => {
          const next = new Set(prev);
          next.add(report.id);
          // Remover apaga o conteúdo: as outras denúncias sobre ele se encerram junto.
          if (action === 'removed') {
            for (const r of state.data) if (r.targetType === report.targetType && r.targetId === report.targetId) next.add(r.id);
          }
          return next;
        });
        toast.showSuccess(action === 'removed' ? 'Conteúdo removido.' : 'Denúncia dispensada.');
      } catch {
        toast.showError('Não foi possível agora. Tente de novo.');
      }
    },
    [state.data, toast],
  );

  const confirmRemove = (report: AdminContentReport) =>
    Alert.alert(
      'Remover este conteúdo?',
      `${KIND[report.targetType]} de @${report.target?.author ?? 'usuário'} será apagado e não dá para desfazer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Remover', style: 'destructive', onPress: () => resolve(report, 'removed') },
      ],
    );

  // Ao atualizar, as já resolvidas nesta sessão voltam a depender do servidor.
  const refresh = useRefresh([state], { extra: async () => setDone(new Set()) });

  const ready = useScreenReady(state);
  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Denúncias de conteúdo" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Denúncias de conteúdo" subtitle={`${items.length} ${items.length === 1 ? 'aberta' : 'abertas'}`} />
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }]}
        refreshControl={refresh.control}
        ListEmptyComponent={
          state.error ? (
            <EmptyState compact icon="lock" title="Sem acesso" text="Esta conta não é de moderação." />
          ) : (
            <EmptyState compact icon="check" title="Tudo em dia" text="Nenhuma denúncia aberta no momento." />
          )
        }
        renderItem={({ item: r }) => {
          const urgent = r.ageHours >= URGENT_AFTER_HOURS;
          return (
            <Glass variant="light" radius={24} style={styles.card}>
              <View style={styles.top}>
                <View style={styles.tags}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>{KIND[r.targetType]}</Text>
                  </View>
                  <View style={[styles.tag, styles.tagReason]}>
                    <Text style={[styles.tagText, styles.tagReasonText]}>{REASON[r.reason]}</Text>
                  </View>
                </View>
                <Text style={[styles.age, urgent && styles.ageUrgent]}>
                  {urgent ? 'Prazo perto · ' : ''}
                  {age(r.ageHours)}
                </Text>
              </View>

              {r.target ? (
                <>
                  <Text style={styles.headline}>{r.target.headline}</Text>
                  {r.target.body ? <Text style={styles.body}>{r.target.body}</Text> : null}
                  <Text style={styles.meta}>
                    de @{r.target.author}
                    {r.openReportsAgainstAuthor > 1 ? ` · ${r.openReportsAgainstAuthor} denúncias abertas contra essa pessoa` : ''}
                  </Text>
                </>
              ) : (
                <Text style={styles.gone}>Este conteúdo já foi apagado.</Text>
              )}

              {r.message ? <Text style={styles.reporterMsg}>“{r.message}” — @{r.reporter.username}</Text> : null}

              <View style={styles.actions}>
                <SecondaryButton label="Abrir" height={42} compact onPress={() => open(r)} style={styles.flex1} />
                <SecondaryButton label="Manter" height={42} compact onPress={() => resolve(r, 'dismissed')} style={styles.flex1} />
                {r.targetType !== 'user' ? (
                  <PrimaryButton label="Remover" height={42} compact onPress={() => confirmRemove(r)} style={styles.flex1} />
                ) : null}
              </View>
              {r.targetType === 'user' ? (
                <Text style={styles.note}>Conta de usuário não é removida por aqui: decisão grave, feita pelo suporte.</Text>
              ) : null}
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
  tags: { flexDirection: 'row', gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.brandTint },
  tagReason: { backgroundColor: colors.fill },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
  tagReasonText: { color: colors.white },
  age: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  ageUrgent: { fontFamily: fonts.bodySemi, color: colors.brand },
  headline: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink, marginTop: 2 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  gone: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted, marginTop: 4 },
  reporterMsg: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  flex1: { flex: 1 },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
}));
