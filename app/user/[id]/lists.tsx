/** Listas de uma pessoa (canvas: Perfil-Amigo-Listas). */
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { listsService, profileService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { getUserById } from '@/data/users';
import { listMeta } from '@/features/lists/listMeta';
import { colors, fonts } from '@/theme';
import type { PlaceList, User } from '@/types';
import { EmptyState, Icon, ListCover, ListPage } from '@/ui';
import { styled } from '@/design-system';

export default function UserListsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = String(id);
  const userState = useApiData<User | undefined>(() => profileService.getByUsernameOrId(userId), getUserById(userId), [userId]);
  const listsState = useApiData<PlaceList[]>(() => listsService.byUser(userId), [], [userId]);
  const ready = useScreenReady(userState, listsState);
  const first = userState.data?.name?.split(' ')[0] ?? 'Esta pessoa';

  return (
    <ListPage
      barTitle="Listas"
      overline={userState.data ? `@${userState.data.username}` : 'Perfil'}
      title={`Listas de ${first}`}
      subtitle={`${listsState.data.length} ${listsState.data.length === 1 ? 'lista pública' : 'listas públicas'}.`}
      loading={!ready}
    >
      {listsState.data.length === 0 ? (
        <EmptyState compact icon="list" title="Nenhuma lista pública" text={`${first} ainda não criou listas.`} />
      ) : (
        <View style={styles.list}>
          {listsState.data.map((l, i) => (
            <Pressable
              key={l.id}
              onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
              accessibilityRole="button"
              style={[styles.row, i < listsState.data.length - 1 && styles.line]}
            >
              <ListCover cover={l.coverImage} width={76} height={76} radius={18} />
              <View style={styles.flex1}>
                <Text style={styles.title} numberOfLines={2}>
                  {l.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {listMeta(l, { author: false })}
                </Text>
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
  flex1: { flex: 1, gap: 3 },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 21, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
}));
