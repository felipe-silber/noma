/**
 * Seguidores: busca na lista, atalho "Encontrar amigos" e cada seguidor com
 * "Seguir de volta" (ou "Seguir") / "Seguindo".
 */
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { profileService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { ScreenLoader } from '@/components/ScreenLoader';
import { runtimeFriends } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import type { User } from '@/types';
import { colors, fonts, glass, space } from '@/theme';
import { Avatar, Chip, EmptyState, Glass, Icon, TopBar } from '@/ui';
import { styled } from '@/design-system';

export default function FollowersScreen() {
  const insets = useSafeAreaInsets();
  const { user: me } = useApp();
  const { userId } = useLocalSearchParams<{ userId?: string; name?: string }>();
  const target = userId || me.id;
  const isMine = target === me.id;
  const [q, setQ] = useState('');

  const { data, initialLoading, ready: followersReady, refetch: refetchFollowers, loading: followersLoading } = useApiData<User[]>(
    () => profileService.followers(target, 1, 100).then((r) => r.data),
    [],
    [target],
  );
  const mine = useMemo(() => new Set((runtimeFriends() ?? []).map((f) => f.id)), []);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return data;
    return data.filter((u) => u.name.toLowerCase().includes(t) || u.username.toLowerCase().includes(t));
  }, [data, q]);

  const refresh = useRefresh([{ refetch: refetchFollowers, loading: followersLoading }]);
  const ready = useScreenReady({ ready: followersReady });
  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="Seguidores" />
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar overlay title="Seguidores" subtitle={`${data.length} ${data.length === 1 ? 'pessoa' : 'pessoas'}`} />
      <FlatList
        data={shown}
        keyExtractor={(u) => u.id}
        keyboardShouldPersistTaps="handled"
        refreshControl={refresh.control}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 40 }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Glass variant="light" radius={26} style={styles.search}>
              <Icon name="search" size={20} color={colors.inkMuted} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Buscar seguidores"
                placeholderTextColor={colors.inkMuted}
                selectionColor={colors.brand}
                style={styles.input}
                accessibilityLabel="Buscar seguidores"
              />
            </Glass>
            <Pressable
              onPress={() => router.push({ pathname: '/search', params: { tab: 'people' } })}
              accessibilityRole="button"
            >
              <Glass variant="light" radius={22} style={styles.find}>
                <View style={styles.findIcon}>
                  <LinearGradient colors={glass.tint.gradient} style={[StyleSheet.absoluteFill, styles.findRadius]} />
                  <Icon name="users" size={20} color={colors.onFill} />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.findTitle}>Encontrar amigos</Text>
                  <Text style={styles.findSub}>Pelo nome ou pelo @</Text>
                </View>
                <Icon name="chevronRight" size={18} color={colors.inkMuted} />
              </Glass>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          initialLoading ? (
            <ActivityIndicator color={colors.brand} style={styles.spinner} />
          ) : (
            <EmptyState
              compact
              icon="users"
              title={q ? 'Ninguém com esse nome' : 'Ainda sem seguidores'}
              text={q ? 'Confira a grafia.' : 'Avalie lugares e compartilhe suas listas — quem curtir segue você.'}
            />
          )
        }
        renderItem={({ item, index }) => (
          <FollowerRow
            user={item}
            initiallyFollowing={mine.has(item.id)}
            followBackLabel={isMine}
            isMe={item.id === me.id}
            last={index === shown.length - 1}
          />
        )}
      />
    </View>
  );
}

function FollowerRow({
  user,
  initiallyFollowing,
  followBackLabel,
  isMe,
  last,
}: {
  user: User;
  initiallyFollowing: boolean;
  followBackLabel: boolean;
  isMe: boolean;
  last: boolean;
}) {
  const [following, setFollowing] = useState(initiallyFollowing);
  const toggle = () => {
    const next = !following;
    setFollowing(next);
    (next ? profileService.follow(user.id) : profileService.unfollow(user.id)).catch(() => setFollowing(!next));
  };
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/user/[id]', params: { id: user.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, pressed && styles.pressed]}
    >
      <Avatar uri={user.avatar} name={user.name} size={46} />
      <View style={styles.flex1}>
        <Text style={styles.name} numberOfLines={1}>
          {user.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          @{user.username} · {user.reviewCount} {user.reviewCount === 1 ? 'avaliação' : 'avaliações'}
        </Text>
      </View>
      {!isMe ? (
        <Chip
          label={following ? 'Seguindo' : followBackLabel ? 'Seguir de volta' : 'Seguir'}
          selected={!following}
          onPress={toggle}
          height={36}
        />
      ) : null}
    </Pressable>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.7 },
  list: { paddingHorizontal: space.screenX },
  header: { gap: 16, paddingTop: 8, paddingBottom: 8 },
  search: { height: 50, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  find: { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  findIcon: { width: 40, height: 40, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  findRadius: { borderRadius: 12 },
  findTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  findSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  spinner: { marginTop: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
}));
