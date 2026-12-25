/** Lugares favoritos de uma pessoa (canvas: Perfil-Amigo-Favoritos). */
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { favoritesService, profileService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { PlaceImage } from '@/components/RestaurantImage';
import { getUserById } from '@/data/users';
import { colors, fonts } from '@/theme';
import type { Place, User } from '@/types';
import { EmptyState, Icon, ListPage, ScoreStar, placeRating, placeSubtitle } from '@/ui';
import { styled } from '@/design-system';

export default function UserFavoritesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = String(id);
  const userState = useApiData<User | undefined>(() => profileService.getByUsernameOrId(userId), getUserById(userId), [userId]);
  const favState = useApiData<Place[]>(() => favoritesService.byUser(userId), [], [userId]);
  const ready = useScreenReady(userState, favState);
  const first = userState.data?.name?.split(' ')[0] ?? 'Esta pessoa';

  return (
    <ListPage
      barTitle="Favoritos"
      overline={userState.data ? `@${userState.data.username}` : 'Perfil'}
      title={`Favoritos de ${first}`}
      subtitle="Os lugares que mais ama."
      loading={!ready}
    >
      {favState.data.length === 0 ? (
        <EmptyState compact icon="heart" title="Nenhum favorito ainda" text={`${first} ainda não escolheu favoritos.`} />
      ) : (
        <View style={styles.list}>
          {favState.data.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              style={[styles.row, i < favState.data.length - 1 && styles.line]}
            >
              <View style={styles.thumb}>
                <PlaceImage place={p} borderRadius={20} style={styles.thumbImg} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.title} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {placeSubtitle(p)}
                </Text>
                {placeRating(p) > 0 ? <ScoreStar value={placeRating(p)} style={styles.score} /> : null}
              </View>
              <Icon name="chevronRight" size={18} color={colors.inkMuted} />
            </Pressable>
          ))}
        </View>
      )}
    </ListPage>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1, gap: 4 },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  thumb: { width: 76, height: 76, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.photo },
  thumbImg: { width: 76, height: 76 },
  title: { fontFamily: fonts.heading, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  score: { fontFamily: fonts.heading, fontSize: 14, color: colors.ink },
}));
