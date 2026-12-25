/**
 * Criar-Marcar-Amigos: "Com quem você foi?" — busca, quem você mais segue
 * (com "foram juntos N vezes"), seleção múltipla e "Marcar N amigos".
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { profileService } from '@/api';
import { USE_MOCKS } from '@/api/config';
import { runtimeFriends } from '@/data/runtime';
import { friends as seedFriends } from '@/data/users';
import { useApp } from '@/store/AppContext';
import type { Companion, User } from '@/types';
import { colors, fonts, glass, shadow } from '@/theme';
import { Avatar, Glass, Icon, Label, PrimaryButton, RoundButton, Sheet } from '@/ui';
import { styled } from '@/design-system';

export function TagFriendsSheet({
  visible,
  onClose,
  value,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  value: Companion[];
  onChange: (c: Companion[]) => void;
}) {
  const { height } = useWindowDimensions();
  const { user: me, reviews } = useApp();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Companion[]>(value);
  const [results, setResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (visible) {
      setPicked(value);
      setQ('');
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // Quantas vezes a pessoa já foi com cada amigo (pelas próprias avaliações).
  const together = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of reviews) {
      if (r.userId !== me.id) continue;
      for (const c of r.companions ?? []) if (c.id) m.set(c.id, (m.get(c.id) ?? 0) + 1);
    }
    return m;
  }, [reviews, me.id]);

  const following = useMemo(() => {
    const list = runtimeFriends() ?? (USE_MOCKS ? seedFriends : []);
    return [...list].sort((a, b) => (together.get(b.id) ?? 0) - (together.get(a.id) ?? 0));
  }, [together]);

  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) {
      setResults([]);
      return;
    }
    let alive = true;
    setSearching(true);
    const t = setTimeout(() => {
      profileService
        .search(term.replace(/^@/, ''), 1, 20)
        .then((r) => alive && setResults(r.data.filter((u) => u.id !== me.id)))
        .catch(() => alive && setResults([]))
        .finally(() => alive && setSearching(false));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [term, me.id]);

  const list: User[] = term.length >= 2 ? results : following;
  const isOn = (u: User) => picked.some((c) => c.id === u.id);
  const toggle = (u: User) =>
    setPicked((cur) => (isOn(u) ? cur.filter((c) => c.id !== u.id) : [...cur, { id: u.id, name: u.name }]));

  const n = picked.length;

  return (
    <Sheet visible={visible} onClose={onClose} size="full" accessibilityLabel="Marcar amigos"
      header={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Com quem você foi?
          </Text>
          <RoundButton icon="close" accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >
      <View style={styles.pad}>
        <Glass variant="light" radius={26} style={styles.search}>
          <Icon name="search" size={20} color={colors.inkMuted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Buscar amigos"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.brand}
            autoCapitalize="none"
            style={styles.input}
            accessibilityLabel="Buscar amigos"
          />
        </Glass>
        <Label style={styles.label}>{term.length >= 2 ? 'Resultados' : 'Quem você mais segue'}</Label>
      </View>

      <ScrollView style={{ maxHeight: height * 0.52 }} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {searching ? <ActivityIndicator color={colors.brand} style={styles.spinner} /> : null}
        {list.length === 0 && !searching ? (
          <Text style={styles.none}>
            {term.length >= 2 ? 'Ninguém com esse nome.' : 'Siga seus amigos para marcá-los nas avaliações.'}
          </Text>
        ) : (
          <View style={styles.card}>
            {list.map((u, i) => {
              const on = isOn(u);
              const times = together.get(u.id) ?? 0;
              return (
                <Pressable
                  key={u.id}
                  onPress={() => toggle(u)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={u.name}
                  style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.pressed]}
                >
                  <Avatar uri={u.avatar} name={u.name} size={44} />
                  <View style={styles.flex1}>
                    <Text style={styles.name} numberOfLines={1}>
                      {u.name}
                    </Text>
                    <Text style={styles.sub} numberOfLines={1}>
                      @{u.username}
                      {times > 1 ? ` · foram juntos ${times} vezes` : times === 1 ? ' · foram juntos 1 vez' : ''}
                    </Text>
                  </View>
                  {on ? (
                    <View style={styles.check}>
                      <LinearGradient colors={glass.tint.gradient} style={[StyleSheet.absoluteFill, styles.checkRadius]} />
                      <Icon name="check" size={16} color={colors.onFill} strokeWidth={2.6} />
                    </View>
                  ) : (
                    <View style={styles.uncheck} />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
        <Text style={styles.note}>Quem você marcar aparece na avaliação como “foi junto”.</Text>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={n === 0 ? 'Concluído' : `Marcar ${n} ${n === 1 ? 'amigo' : 'amigos'}`}
          onPress={() => {
            onChange(picked);
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  pressed: { opacity: 0.7 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 },
  title: { fontFamily: fonts.heading, fontSize: 24, color: colors.ink },
  pad: { paddingHorizontal: 20, paddingTop: 16, gap: 18 },
  search: { height: 50, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 0 },
  label: {},
  body: { padding: 20, paddingTop: 10, gap: 14 },
  spinner: { marginVertical: 12 },
  none: { textAlign: 'center', padding: 20, fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  card: {
    borderRadius: 22,
    backgroundColor: colors.cardGlass,
    paddingHorizontal: 14,
    ...shadow({ color: colors.ink, opacity: 0.05, radius: 12, y: 3 }, 1),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  name: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  sub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  check: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  checkRadius: { borderRadius: 14 },
  uncheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.inkMuted },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
}));
