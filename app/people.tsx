/** Pessoas para seguir (canvas: Pessoas-Sugeridas): "Ver tudo" do Explorar. */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { listsService, profileService, type RecommendedList } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { registerUsers, runtimeFriends } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import type { User } from '@/types';
import { Avatar, EmptyState, ListPage, PrimaryButton } from '@/ui';
import { styled } from '@/design-system';

interface Suggestion {
  user: User;
  reason: string;
}

export default function PeopleScreen() {
  const { user: me } = useApp();
  const lists = useApiData<RecommendedList[]>(() => listsService.recommended(1, 60).then((r) => r.data), []);
  const refresh = useRefresh([lists]);
  const ready = useScreenReady(lists);

  const people = useMemo(() => {
    const following = new Set((runtimeFriends() ?? []).map((f) => f.id));
    const seen = new Set<string>();
    const out: Suggestion[] = [];
    for (const l of lists.data) {
      const u = l.creator;
      if (!u || u.id === me.id || following.has(u.id) || seen.has(u.id)) continue;
      seen.add(u.id);
      out.push({ user: u, reason: `Criou “${l.title}”` });
    }
    return out;
  }, [lists.data, me.id]);

  useEffect(() => registerUsers(people.map((p) => p.user)), [people]);

  return (
    <ListPage
      barTitle="Pessoas"
      overline="Explorar"
      title="Pessoas para seguir"
      subtitle="Gente com gosto parecido com o seu."
      loading={!ready}
      refreshControl={refresh.control}
    >
      {people.length === 0 ? (
        <EmptyState compact icon="users" title="Sem sugestões por enquanto" text="Volte depois: novas pessoas aparecem conforme o noma aprende seu gosto." />
      ) : (
        <View style={styles.list}>
          {people.map((p, i) => (
            <Row key={p.user.id} s={p} last={i === people.length - 1} />
          ))}
        </View>
      )}
    </ListPage>
  );
}

function Row({ s, last }: { s: Suggestion; last: boolean }) {
  const [following, setFollowing] = useState(false);
  const toggle = () => {
    const next = !following;
    setFollowing(next);
    (next ? profileService.follow(s.user.id) : profileService.unfollow(s.user.id)).catch(() => setFollowing(!next));
  };
  return (
    <View style={[styles.row, !last && styles.line]}>
      <Pressable
        onPress={() => router.push({ pathname: '/user/[id]', params: { id: s.user.id } })}
        accessibilityRole="button"
        style={styles.who}
      >
        <Avatar uri={s.user.avatar} name={s.user.name} size={56} />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>
            {s.user.name}
          </Text>
          <Text style={styles.handle} numberOfLines={1}>
            @{s.user.username}
          </Text>
          <Text style={styles.reason} numberOfLines={1}>
            {s.reason}
          </Text>
        </View>
      </Pressable>
      <PrimaryButton
        label={following ? 'Seguindo' : 'Seguir'}
        height={40}
        fontSize={14}
        compact
        onPress={toggle}
        haptic={!following}
        style={following ? styles.off : undefined}
      />
    </View>
  );
}

const styles = styled(() => ({
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  handle: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  reason: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  off: { opacity: 0.6 },
}));
