/** Minhas listas (canvas: Minhas-Listas): "Ver tudo" de Listas no Perfil e "Ver todas" em Salvos. */
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import { Icon, ListCover, ListPage } from '@/ui';
import { styled } from '@/design-system';

const CHIPS = ['Todas', 'Ranqueadas', 'Públicas', 'Privadas'];

export default function MyListsScreen() {
  const { user, lists, savedLists } = useApp();
  const [chip, setChip] = useState(0);

  const mine = useMemo(() => lists.filter((l) => l.userId === user.id), [lists, user.id]);
  const shown = useMemo(() => {
    if (chip === 1) return mine.filter((l) => l.isRanked);
    if (chip === 2) return mine.filter((l) => l.isPublic);
    if (chip === 3) return mine.filter((l) => !l.isPublic);
    return mine;
  }, [chip, mine]);

  return (
    <ListPage
      barTitle="Minhas listas"
      overline="Perfil"
      title="Minhas listas"
      subtitle={`${mine.length} ${mine.length === 1 ? 'lista criada' : 'listas criadas'} por você.`}
      chips={CHIPS}
      chip={chip}
      onChip={setChip}
    >
      <Pressable
        onPress={() => router.push('/list/new')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.new, pressed && styles.pressed]}
      >
        <Icon name="plus" size={18} color={colors.brand} strokeWidth={2.2} />
        <Text style={styles.newText}>Nova lista</Text>
      </Pressable>

      <View style={styles.list}>
        {shown.length === 0 ? <Text style={styles.none}>Nenhuma lista com esse filtro.</Text> : null}
        {shown.map((l, i) => (
          <Row
            key={l.id}
            title={l.title}
            cover={l.coverImage}
            meta={`${l.placeIds.length} ${l.placeIds.length === 1 ? 'lugar' : 'lugares'} · ${l.savesCount ?? 0} salvos`}
            tags={[l.isRanked ? 'Ranqueada' : null, l.isPublic ? 'Pública' : 'Privada'].filter(Boolean).join(' · ')}
            last={i === shown.length - 1}
            onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
          />
        ))}
      </View>

      {chip === 0 && savedLists.length > 0 ? (
        <View style={styles.list}>
          <Text style={styles.group}>Listas que você salvou</Text>
          {savedLists.map((l, i) => (
            <Row
              key={l.id}
              title={l.title}
              cover={l.coverImage}
              meta={`${l.authorUsername ? `por @${l.authorUsername} · ` : ''}${l.placeCount} ${l.placeCount === 1 ? 'lugar' : 'lugares'}`}
              tags={l.isRanked ? 'Ranqueada' : ''}
              last={i === savedLists.length - 1}
              onPress={() => router.push({ pathname: '/collection/[id]', params: { id: l.id } })}
            />
          ))}
        </View>
      ) : null}
    </ListPage>
  );
}

function Row({
  title,
  meta,
  tags,
  cover,
  last,
  onPress,
}: {
  title: string;
  meta: string;
  tags: string;
  cover?: string | null;
  last: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.row, !last && styles.line]}>
      <ListCover cover={cover} width={76} height={76} radius={18} />
      <View style={styles.flex1}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
        {tags ? <Text style={styles.tags}>{tags}</Text> : null}
      </View>
      <Icon name="chevronRight" size={18} color={colors.inkMuted} />
    </Pressable>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1, gap: 3 },
  pressed: { opacity: 0.75 },
  new: {
    marginHorizontal: 20,
    height: 64,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    backgroundColor: colors.ghost,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.brand },
  list: { paddingHorizontal: 20 },
  group: { fontFamily: fonts.heading, fontSize: 20, color: colors.ink, marginBottom: 4, marginTop: 8 },
  none: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted, textAlign: 'center', paddingVertical: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 21, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  tags: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
}));
