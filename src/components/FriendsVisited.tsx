import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, spacing, typography } from '@/theme';
import { Place, User } from '@/types';
import { Avatar } from './Avatar';
import { getVisitedFriends } from '@/data/users';

interface Props {
  place: Place;
  /** avatar diameter — defaults to a discreet 16 */
  avatarSize?: number;
  style?: object;
}

function label(visited: User[]): string {
  const first = (u: User) => u.name.split(' ')[0];
  if (visited.length === 1) return `Visitado por ${first(visited[0])}`;
  if (visited.length === 2) return `Visitado por ${first(visited[0])} e ${first(visited[1])}`;
  return `Visitado por ${visited.length} amigos`;
}

/**
 * Discreet social proof shown on every place card: overlapping friend avatars
 * + secondary-colored text. Tapping opens the place's friend reviews section.
 */
export function FriendsVisited({ place, avatarSize = 16, style }: Props) {
  const visited = getVisitedFriends(place.friendsVisitedIds);
  if (visited.length === 0) return null;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id, focus: 'friends' } })}
      hitSlop={6}
      style={({ pressed }) => [styles.row, style, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={styles.avatars}>
        {visited.slice(0, 3).map((f, i) => (
          <View key={f.id} style={{ marginLeft: i === 0 ? 0 : -avatarSize * 0.42 }}>
            <Avatar uri={f.avatar} size={avatarSize} bordered />
          </View>
        ))}
      </View>
      <Text style={styles.text} numberOfLines={1}>
        {label(visited)}
      </Text>
    </Pressable>
  );
}

const styles = themed((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  avatars: {
    flexDirection: 'row',
  },
  text: {
    ...typography.caption,
    color: colors.accentDark,
    fontWeight: '400',
    flexShrink: 1,
  },
}));
