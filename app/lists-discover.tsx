/** Listas (canvas: Listas-Descobrir): "Ver tudo" de Listas em alta / Listas para você. */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { listsService, type RecommendedList } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { registerUsers } from '@/data/runtime';
import { colors, fonts, space } from '@/theme';
import { EmptyState, Glass, Icon, ListCover, ListPage } from '@/ui';
import { styled } from '@/design-system';

const CHIPS = ['Todas', 'Em alta', 'Para você', 'Ranqueadas'];

export default function ListsDiscoverScreen() {
  const { width } = useWindowDimensions();
  const [chip, setChip] = useState(0);
  const lists = useApiData<RecommendedList[]>(() => listsService.recommended(1, 60).then((r) => r.data), []);
  const friends = useApiData<RecommendedList[]>(() => listsService.friends(1, 30).then((r) => r.data), []);
  const refresh = useRefresh([lists, friends]);
  const ready = useScreenReady(lists, friends);

  useEffect(() => registerUsers([...lists.data, ...friends.data].map((l) => l.creator)), [lists.data, friends.data]);

  const shown = useMemo(() => {
    if (chip === 1) return [...lists.data].sort((a, b) => (b.savesCount ?? 0) - (a.savesCount ?? 0));
    if (chip === 2) return friends.data;
    if (chip === 3) return lists.data.filter((l) => l.isRanked);
    return lists.data;
  }, [chip, lists.data, friends.data]);

  const tile = Math.floor((width - space.screenX * 2 - 12) / 2);

  return (
    <ListPage
      barTitle="Listas"
      overline="Descobrir"
      title="Listas"
      subtitle="Roteiros feitos por quem entende do assunto."
      chips={CHIPS}
      chip={chip}
      onChip={setChip}
      loading={!ready}
      refreshControl={refresh.control}
    >
      {shown.length === 0 ? (
        <EmptyState compact icon="listRanked" title="Nenhuma lista por aqui" text="Quando houver listas para esse filtro, elas aparecem aqui." />
      ) : (
        <View style={styles.grid}>
          {shown.map((l) => (
            <Pressable
              key={l.id}
              onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
              accessibilityRole="button"
              accessibilityLabel={l.title}
              style={{ width: tile }}
            >
              <View>
                <ListCover cover={l.coverImage} width={tile} height={112} />
                {l.isRanked ? (
                  <Glass variant="dark" radius={13} style={styles.ranked}>
                    <Text style={styles.badgeText}>Ranqueada</Text>
                  </Glass>
                ) : null}
                <Glass variant="clear" radius={13} style={styles.saves}>
                  <Icon name="bookmark" size={12} color={colors.white} strokeWidth={2.2} />
                  <Text style={styles.badgeText}>{l.savesCount ?? 0} salvos</Text>
                </Glass>
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {l.title}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {l.creator ? `por @${l.creator.username} · ` : ''}
                {l.placeIds.length} {l.placeIds.length === 1 ? 'lugar' : 'lugares'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </ListPage>
  );
}

const styles = styled(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 20, paddingHorizontal: space.screenX },
  ranked: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 10, height: 26, justifyContent: 'center' },
  saves: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 10, height: 26, flexDirection: 'row', alignItems: 'center', gap: 5 },
  badgeText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.white },
  title: { marginTop: 8, fontFamily: fonts.heading, fontSize: 16, lineHeight: 20, color: colors.ink },
  meta: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
}));
