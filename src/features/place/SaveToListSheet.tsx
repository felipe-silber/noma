/**
 * Salvar-Lista: sheet com "Quero ir" (lista padrão), "Favoritos" e as listas
 * da pessoa, cada uma com um check. "Nova lista" abre Criar-Lista com o lugar
 * já incluído.
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { PlaceImage } from '@/components/RestaurantImage';
import { useApp } from '@/store/AppContext';
import type { Place } from '@/types';
import { colors, fonts, glass, shadow } from '@/theme';
import { Icon, Label, PrimaryButton, RoundButton, Sheet, type IconName } from '@/ui';

interface Row {
  key: string;
  icon: IconName;
  title: string;
  sub: string;
  on: boolean;
  toggle: () => void;
}

export function SaveToListSheet({
  place,
  visible,
  onClose,
}: {
  place: Pick<Place, 'id' | 'name' | 'category' | 'coverImage' | 'coverImageSource' | 'googlePhoto'>;
  visible: boolean;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  const { saved, isSaved, toggleSaved, removeSaved, isFavorite, toggleFavorite, user, lists, setListPlace } = useApp();

  const wantCount = saved.filter((s) => s.listType === 'want_to_go').length;
  const wantOn = isSaved(place.id, 'want_to_go');
  const favOn = isFavorite(place.id);

  const rows: Row[] = [
    {
      key: 'want',
      icon: 'bookmark',
      title: 'Quero ir',
      sub: `Lista padrão · ${wantCount} ${wantCount === 1 ? 'lugar' : 'lugares'}`,
      on: wantOn,
      toggle: () => (wantOn ? removeSaved(place.id) : toggleSaved(place.id, 'want_to_go')),
    },
    {
      key: 'fav',
      icon: 'heart',
      title: 'Favoritos',
      sub: `${user.favoritePlaces.length} ${user.favoritePlaces.length === 1 ? 'lugar' : 'lugares'}`,
      on: favOn,
      toggle: () => toggleFavorite(place.id),
    },
    ...lists.map<Row>((l) => {
      const on = l.placeIds.includes(place.id);
      const n = l.placeIds.length;
      return {
        key: l.id,
        icon: 'listRanked',
        title: l.title,
        sub: `${l.isRanked ? 'Ranqueada · ' : ''}${n} ${n === 1 ? 'lugar' : 'lugares'}`,
        on,
        toggle: () => setListPlace(l.id, place.id, !on),
      };
    }),
  ];

  const count = rows.filter((r) => r.on).length;

  return (
    <Sheet visible={visible} onClose={onClose} accessibilityLabel="Salvar em uma lista"
      header={
        <View style={styles.head}>
          <PlaceImage place={place} borderRadius={12} style={styles.thumb} />
          <View style={styles.headText}>
            <Label>Salvar em</Label>
            <Text style={styles.name} numberOfLines={1}>
              {place.name}
            </Text>
          </View>
          <RoundButton icon="close" accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >

      <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={styles.body}>
        <View style={styles.card}>
          {rows.map((r, i) => (
            <Pressable
              key={r.key}
              onPress={r.toggle}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: r.on }}
              accessibilityLabel={`${r.title}, ${r.sub}`}
              style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.pressed]}
            >
              <View style={styles.iconBox}>
                <Icon name={r.icon} size={20} color={colors.brand} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {r.title}
                </Text>
                <Text style={styles.rowSub}>{r.sub}</Text>
              </View>
              {r.on ? (
                <View style={styles.check}>
                  <LinearGradient
                    colors={glass.tint.gradient}
                    style={[StyleSheet.absoluteFill, styles.checkRadius]}
                  />
                  <Icon name="check" size={16} color={colors.cream} strokeWidth={2.6} />
                </View>
              ) : (
                <View style={styles.uncheck} />
              )}
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={() => {
            onClose();
            router.push({ pathname: '/list/new', params: { placeId: place.id } });
          }}
          accessibilityRole="button"
          style={({ pressed }) => [styles.newList, pressed && styles.pressed]}
        >
          <Icon name="plus" size={18} color={colors.brand} strokeWidth={2.2} />
          <Text style={styles.newListText}>Nova lista</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={count === 0 ? 'Concluído' : `Salvo em ${count} ${count === 1 ? 'lista' : 'listas'}`}
          onPress={onClose}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 14 },
  thumb: { width: 52, height: 52 },
  headText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.heading, fontSize: 20, color: colors.ink },
  body: { paddingHorizontal: 20, gap: 14, paddingBottom: 8 },
  card: {
    borderRadius: 22,
    backgroundColor: colors.cardGlass,
    paddingHorizontal: 14,
    ...shadow({ color: colors.ink, opacity: 0.06, radius: 16, y: 4 }, 2),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { opacity: 0.7 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  check: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  checkRadius: { borderRadius: 14 },
  uncheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
  newList: {
    height: 50,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  newListText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
