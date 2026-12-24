/**
 * Lista-Detalhe: capa em colagem com selo "Lista pública · n salvos", título,
 * descrição, autor (Seguir), abas Lista / Mapa, lugares numerados quando a
 * lista é ranqueada. Barra fixa: Salvar lista (ou Adicionar lugares, na
 * própria lista) + atalho para o mapa. Vazia → Vazio-Lista.
 *
 * O mapa desta tela não é do Google, então os cards não podem mostrar foto
 * do Google (§14.2): a tela inteira roda com a política desligada.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { listsService, profileService, type ListDetail } from '@/api';
import { useApiData } from '@/api/useApiData';
import { getPlaceById } from '@/data/places';
import { getUserById } from '@/data/users';
import { runtimeFriends } from '@/data/runtime';
import { ExploreMap } from '@/features/explore/ExploreMap';
import { GooglePhotoPolicy } from '@/features/googlePhotos/googlePhotos';
import { showContentMenu } from '@/features/moderation/contentMenu';
import { ShareListSheet } from '@/features/share/ShareListSheet';
import { useApp } from '@/store/AppContext';
import { useToast } from '@/store/ToastContext';
import type { Place } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { colors, fonts, radius } from '@/theme';
import {
  Avatar,
  EmptyState,
  Glass,
  Icon,
  ListCollage,
  PrimaryButton,
  RoundButton,
  RoundButtonGroup,
  Segmented,
  formatDate,
  formatScore,
} from '@/ui';

const COVER = 330;

type View_ = 'list' | 'map';

export default function ListDetailScreen() {
  return <ListDetailBody />;
}

function ListDetailBody() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const listId = id ?? '';
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user, lists, savedLists, toggleSavedList, removeList } = useApp();
  const [view, setView] = useState<View_>('list');
  const [shareOpen, setShareOpen] = useState(false);
  const [following, setFollowing] = useState<boolean | null>(null);

  const own = lists.find((l) => l.id === listId);
  const fallback = useMemo<ListDetail | undefined>(() => {
    if (!own) return undefined;
    const order = own.isRanked && own.rankedPlaces?.length ? own.rankedPlaces : own.placeIds;
    return {
      ...own,
      creator: getUserById(own.userId) ?? user,
      places: order.map((pid) => getPlaceById(pid)).filter((p): p is Place => !!p),
    };
  }, [own, user]);

  const { data: list, initialLoading, refetch } = useApiData<ListDetail | undefined>(
    () => listsService.detail(listId),
    fallback,
    [listId],
  );
  useFocusEffect(useCallback(() => refetch(), [refetch]));

  if (initialLoading && !list) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  if (!list) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="list"
          title="Lista não encontrada"
          text="Ela pode ter sido removida pelo autor."
          action={{ label: 'Voltar', onPress: () => router.back() }}
        />
      </View>
    );
  }

  const places = list.places ?? [];
  const creator = list.creator;
  const isMine = list.userId === user.id || !!own;
  const saved = savedLists.some((l) => l.id === listId);
  const ranked = !!list.isRanked;
  const isFriend = following ?? (runtimeFriends() ?? []).some((f) => f.id === creator?.id);
  const photos = list.coverPhotos?.length
    ? list.coverPhotos
    : places.map((p) => (p.coverImageSource !== 'fallback' ? p.coverImage : null));

  const onSave = () =>
    toggleSavedList({
      id: listId,
      title: list.title,
      coverImage: list.coverImage || photos[0] || undefined,
      placeCount: places.length,
      authorName: creator?.name,
      authorUsername: creator?.username,
      isRanked: ranked,
      coverPhotos: photos.filter((p): p is string => !!p),
    });

  const follow = async () => {
    if (!creator) return;
    const next = !isFriend;
    setFollowing(next);
    try {
      await (next ? profileService.follow(creator.id) : profileService.unfollow(creator.id));
    } catch {
      setFollowing(!next);
    }
  };

  const addPlaces = () => router.push({ pathname: '/list/new', params: { listId, step: 'places' } });

  const more = () => {
    if (!isMine) {
      showContentMenu({
        kind: 'list',
        id: listId,
        label: list.title,
        author: creator ? { id: creator.id, username: creator.username } : undefined,
        onBlocked: () => router.back(),
        notify: { success: toast.showSuccess, error: toast.showError },
      });
      return;
    }
    const edit = () => router.push({ pathname: '/list/new', params: { listId } });
    const del = () =>
      Alert.alert('Excluir lista?', 'Os lugares continuam no app; só a lista some. Não dá para desfazer.', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            router.back();
            removeList(listId);
          },
        },
      ]);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Editar lista', 'Excluir lista', 'Cancelar'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (i) => (i === 0 ? edit() : i === 1 ? del() : undefined),
      );
    } else {
      Alert.alert(list.title, undefined, [
        { text: 'Editar', onPress: edit },
        { text: 'Excluir', style: 'destructive', onPress: del },
        { text: 'Cancelar', style: 'cancel' },
      ]);
    }
  };

  const savesCount = list.savesCount ?? 0;
  const status = list.isPublic
    ? `Lista pública · ${savesCount} ${savesCount === 1 ? 'salvo' : 'salvos'}`
    : 'Lista privada';

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        {/* Capa */}
        <View style={{ height: COVER }}>
          {places.length === 0 && !list.coverImage ? (
            <View style={[StyleSheet.absoluteFill, styles.stripes]}>
              {Array.from({ length: 24 }).map((_, i) => (
                <View key={i} style={[styles.stripe, { left: i * 28 - 200 }]} />
              ))}
            </View>
          ) : (
            <ListCollage photos={photos} cover={list.coverImage} height={COVER} radius={0} style={StyleSheet.absoluteFill} />
          )}
          {places.length > 0 ? (
            <Glass variant="clear" radius={17} style={styles.status}>
              <Icon name="bookmark" size={14} color={colors.white} strokeWidth={2.2} />
              <Text style={styles.statusText}>{status}</Text>
            </Glass>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.titleBlock}>
            <Text style={styles.title} accessibilityRole="header">
              {list.title}
            </Text>
            {places.length === 0 ? (
              <Text style={styles.meta}>
                {ranked ? 'Ranqueada · ' : ''}
                {list.isPublic ? 'pública' : 'só você vê por enquanto'}
              </Text>
            ) : list.description ? (
              <Text style={styles.desc}>{list.description}</Text>
            ) : null}
          </View>

          {places.length === 0 ? (
            <EmptyState
              icon="listRanked"
              title="Essa lista está vazia"
              text={
                isMine
                  ? 'Adicione os lugares que combinam com o tema. A capa se monta sozinha com as fotos deles.'
                  : 'O autor ainda não adicionou lugares.'
              }
              action={isMine ? { label: 'Adicionar lugares', onPress: addPlaces } : undefined}
              style={styles.empty}
            />
          ) : (
            <>
              {creator ? (
                <View style={styles.authorRow}>
                  <Pressable
                    onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                    style={styles.author}
                    accessibilityRole="link"
                  >
                    <Avatar uri={creator.avatar} name={creator.name} size={36} />
                    <View style={styles.flex1}>
                      <Text style={styles.authorName}>@{creator.username}</Text>
                      <Text style={styles.authorMeta}>
                        {places.length} {places.length === 1 ? 'lugar' : 'lugares'} · atualizada em {formatDate(list.updatedAt)}
                      </Text>
                    </View>
                  </Pressable>
                  {!isMine ? (
                    <Pressable onPress={follow} accessibilityRole="button" accessibilityState={{ selected: isFriend }}>
                      <Glass variant="light" radius={17} style={styles.followBtn}>
                        <Text style={styles.followText}>{isFriend ? 'Seguindo' : 'Seguir'}</Text>
                      </Glass>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              <Segmented
                value={view}
                onChange={setView}
                height={46}
                segments={[
                  { key: 'list', label: 'Lista' },
                  { key: 'map', label: 'Mapa' },
                ]}
              />

              {view === 'list' ? (
                <View>
                  {places.map((p, i) => (
                    <PlaceItem
                      key={p.id}
                      place={{ ...p, note: p.note ?? list.notes?.[p.id] }}
                      index={i}
                      ranked={ranked}
                      last={i === places.length - 1}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.mapWrap}>
                  {/* Só o mapa desliga a foto do Google (§14.2). */}
                  <GooglePhotoPolicy allowed={false}>
                  <ExploreMap
                    places={places}
                    selectedId={null}
                    initialCenter={places[0]?.coordinates ?? null}
                    showUser={false}
                    onSelect={(p) => router.push({ pathname: '/place/[id]', params: { id: p.id } })}
                    onPressEmpty={() => {}}
                  />
                  </GooglePhotoPolicy>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Topo */}
      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" onPress={() => router.back()} />
        {places.length > 0 ? (
          <RoundButtonGroup
            items={[
              { icon: 'share', accessibilityLabel: 'Compartilhar lista', onPress: () => setShareOpen(true) },
              { icon: 'dots', accessibilityLabel: 'Mais opções', onPress: more },
            ]}
          />
        ) : (
          <RoundButton icon="dots" accessibilityLabel="Mais opções" onPress={more} />
        )}
      </View>

      {/* Barra fixa */}
      {places.length > 0 ? (
        <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) }]}>
          {isMine ? (
            <PrimaryButton label="Adicionar lugares" icon="plus" height={52} onPress={addPlaces} style={styles.flex1} />
          ) : (
            <PrimaryButton
              label={saved ? 'Lista salva' : 'Salvar lista'}
              icon={saved ? 'check' : 'bookmark'}
              height={52}
              onPress={onSave}
              style={styles.flex1}
            />
          )}
          <Pressable
            onPress={() => setView(view === 'map' ? 'list' : 'map')}
            accessibilityRole="button"
            accessibilityLabel={view === 'map' ? 'Ver como lista' : 'Ver no mapa'}
            style={styles.mapBtn}
          >
            <Icon name={view === 'map' ? 'list' : 'map'} size={22} color={colors.brand} />
          </Pressable>
        </Glass>
      ) : null}

      <ShareListSheet
        list={{ ...list, savesCount }}
        places={places}
        author={creator}
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </View>
  );
}

function PlaceItem({ place, index, ranked, last }: { place: Place & { note?: string }; index: number; ranked: boolean; last: boolean }) {
  const rating = place.averageOverallRating || place.rating;
  const line = [
    place.cuisine?.[0] ? cuisineLabel(place.cuisine[0]) : null,
    place.neighborhood || null,
    place.averagePricePerPerson > 0 ? `R$ ${Math.round(place.averagePricePerPerson)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${ranked ? `${index + 1}º, ` : ''}${place.name}`}
      style={({ pressed }) => [styles.item, !last && styles.divider, pressed && styles.pressed]}
    >
      {ranked ? <Text style={styles.rank}>{index + 1}</Text> : null}
      <PlaceImage place={place} borderRadius={16} style={styles.thumb} />
      <View style={styles.itemBody}>
        <View style={styles.itemTop}>
          <Text style={styles.itemName} numberOfLines={1}>
            {place.name}
          </Text>
          {rating > 0 ? <Text style={styles.itemScore}>{formatScore(rating)}</Text> : null}
        </View>
        <Text style={styles.itemSub} numberOfLines={1}>
          {line}
        </Text>
        {place.note ? (
          <Text style={styles.note} numberOfLines={2}>
            “{place.note}”
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
  flex1: { flex: 1 },
  pressed: { opacity: 0.75 },
  stripes: { backgroundColor: colors.sand, overflow: 'hidden' },
  stripe: { position: 'absolute', top: -100, bottom: -100, width: 12, backgroundColor: colors.lineSoft, transform: [{ rotate: '35deg' }] },
  status: { position: 'absolute', left: 16, bottom: 46, height: 34, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white },
  body: {
    marginTop: -28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.cream,
    paddingTop: 28,
    paddingHorizontal: 24,
    gap: 22,
  },
  titleBlock: { gap: 8 },
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 35, letterSpacing: -0.32, color: colors.ink },
  desc: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  empty: { paddingTop: 30 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  authorName: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  authorMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  followBtn: { height: 34, paddingHorizontal: 14, justifyContent: 'center' },
  followText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
  item: { flexDirection: 'row', gap: 14, paddingVertical: 16, alignItems: 'flex-start' },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rank: { width: 18, fontFamily: fonts.heading, fontSize: 20, color: colors.inkMuted, marginTop: 4 },
  thumb: { width: 76, height: 76 },
  itemBody: { flex: 1, gap: 3 },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  itemName: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  itemScore: { fontFamily: fonts.heading, fontSize: 16, color: colors.brand },
  itemSub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  note: { fontFamily: fonts.headingItalic, fontSize: 14, lineHeight: 20, color: colors.inkSoft, marginTop: 2 },
  mapWrap: { height: 420, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.sand },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', justifyContent: 'space-between' },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  mapBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
