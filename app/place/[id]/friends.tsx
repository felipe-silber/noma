/** Amigos neste lugar (canvas: Estabelecimento-Amigos): quem já foi e quem salvou. */
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { placesService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { getPlaceById } from '@/data/places';
import { getVisitedFriends } from '@/data/users';
import { runtimeUser } from '@/data/runtime';
import { colors, fonts } from '@/theme';
import type { Place, Review, User } from '@/types';
import { Avatar, EmptyState, ListPage, Stars, timeAgo } from '@/ui';
import { styled } from '@/design-system';

export default function PlaceFriendsScreen() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const placeId = String(id);
  const [chip, setChip] = useState(tab === 'saved' ? 1 : 0);

  const placeState = useApiData<Place | undefined>(() => placesService.detail(placeId), getPlaceById(placeId), [placeId]);
  const reviewsState = useApiData<Review[]>(() => placesService.reviews(placeId, 1, 100).then((r) => r.data), [], [placeId]);
  const ready = useScreenReady(placeState, reviewsState);

  const place = placeState.data;
  const went = useMemo(() => getVisitedFriends(place?.friendsVisitedIds), [place]);
  const saved = useMemo(
    () => (place?.friendsSavedIds ?? []).map((u) => runtimeUser(u)).filter((u): u is User => !!u),
    [place],
  );
  const reviewOf = (userId: string) => reviewsState.data.find((r) => r.userId === userId);
  const people = chip === 0 ? went : saved;

  return (
    <ListPage
      barTitle="Amigos"
      overline={place?.name ?? 'Lugar'}
      title="Amigos neste lugar"
      subtitle="Quem você segue e já passou por aqui."
      chips={[`Já foram · ${went.length}`, `Salvaram · ${saved.length}`]}
      chip={chip}
      onChip={setChip}
      loading={!ready}
    >
      {people.length === 0 ? (
        <EmptyState
          compact
          icon="users"
          title={chip === 0 ? 'Nenhum amigo foi ainda' : 'Nenhum amigo salvou ainda'}
          text="Quando quem você segue passar por aqui, aparece nesta lista."
        />
      ) : (
        <View style={styles.list}>
          {people.map((u, i) => {
            const r = chip === 0 ? reviewOf(u.id) : undefined;
            return (
              <View key={u.id} style={[styles.row, i < people.length - 1 && styles.line]}>
                <Pressable
                  onPress={() => router.push({ pathname: '/user/[id]', params: { id: u.id } })}
                  accessibilityRole="button"
                  style={styles.who}
                >
                  <Avatar uri={u.avatar} name={u.name} size={52} />
                  <View style={styles.flex1}>
                    <Text style={styles.name} numberOfLines={1}>
                      {u.name}
                    </Text>
                    {r ? (
                      <View style={styles.meta}>
                        <Stars value={r.overallRating} size={12} />
                        <Text style={styles.time}>{timeAgo(r.createdAt)}</Text>
                      </View>
                    ) : (
                      <Text style={styles.time}>@{u.username}</Text>
                    )}
                  </View>
                </Pressable>
                {r ? (
                  <Pressable
                    onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
                    accessibilityRole="button"
                    hitSlop={8}
                  >
                    <Text style={styles.link}>Ver avaliação</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </ListPage>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1, gap: 4 },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  link: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
}));
