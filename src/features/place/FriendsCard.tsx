/**
 * Card "Já foram / Salvaram" do Estabelecimento (`noma-update-ranking`):
 * duas colunas com a contagem de amigos, pilha de até 3 avatares e
 * "[Amigo] e mais N". Contagem 0 → "0 amigos" sem pilha nem texto.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { User } from '@/types';
import { colors, fonts } from '@/theme';
import { AvatarStack, Glass, Icon, type IconName } from '@/ui';
import { styled } from '@/design-system';

function Column({ icon, label, people, onPress }: { icon: IconName; label: string; people: User[]; onPress?: () => void }) {
  const n = people.length;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}: ${n} ${n === 1 ? 'amigo' : 'amigos'}`}
      style={styles.col}
    >
      <View style={styles.labelRow}>
        <Icon name={icon} size={14} color={colors.inkMuted} strokeWidth={2.2} />
        <Text style={styles.label}>{label}</Text>
      </View>
      <View style={styles.countRow}>
        <Text style={styles.count}>{n}</Text>
        <Text style={styles.countUnit}>{n === 1 ? 'amigo' : 'amigos'}</Text>
      </View>
      {n > 0 ? (
        <>
          <AvatarStack people={people.map((p) => ({ id: p.id, avatarUrl: p.avatar, name: p.name }))} size={28} max={3} total={Math.min(n, 3)} />
          <Text style={styles.who} numberOfLines={1}>
            <Text style={styles.whoBold}>{people[0].name.split(' ')[0]}</Text>
            {n > 1 ? ` e mais ${n - 1}` : ''}
          </Text>
        </>
      ) : null}
    </Pressable>
  );
}

export function FriendsCard({ went, saved, placeId }: { went: User[]; saved: User[]; placeId: string }) {
  const open = (tab: 'went' | 'saved') => () =>
    router.push({ pathname: '/place/[id]/friends', params: { id: placeId, tab } });
  return (
    <Glass variant="light" radius={24} style={styles.card}>
      <Column icon="check" label="Já foram" people={went} onPress={open('went')} />
      <View style={styles.split} />
      <Column icon="bookmark" label="Salvaram" people={saved} onPress={open('saved')} />
    </Glass>
  );
}

const styles = styled(() => ({
  card: { flexDirection: 'row', paddingVertical: 16, paddingHorizontal: 18, gap: 16, marginTop: -8 },
  col: { flex: 1, gap: 6 },
  split: { width: 1, backgroundColor: colors.splitLine },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.bodySemi, fontSize: 11, letterSpacing: 0.88, textTransform: 'uppercase', color: colors.inkMuted },
  countRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  count: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 34, color: colors.brand },
  countUnit: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft },
  who: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSoft },
  whoBold: { fontFamily: fonts.bodySemi, color: colors.ink },
}));
