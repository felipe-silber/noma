/**
 * Criar-Lista (e edição): capa automática com os lugares (ou escolhida),
 * nome sobre a capa, descrição, tipo Ranqueada / Sem ordem, lugares com
 * arrastar para ordenar e dica por lugar, e "Lista pública".
 * "Adicionar lugar" abre Lista-Adicionar-Lugar.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { NomaReorderableList, type ReorderRenderArgs, styled } from '@/design-system';
import { UploadError, uploadImage } from '@/firebase/storage';
import { listsService } from '@/api';
import { getPlaceById } from '@/data/places';
import { registerPlaces } from '@/data/runtime';
import { AddPlacesSheet } from '@/features/lists/AddPlacesSheet';
import { useApp } from '@/store/AppContext';
import type { Place } from '@/types';
import { useKeyboardInset } from '@/utils/useKeyboardInset';
import { colors, fonts, radius, shadow } from '@/theme';
import {
  Field,
  Glass,
  Icon,
  Label,
  ListCover,
  PrimaryButton,
  RoundButton,
  Segmented,
  Switch,
  placeSubtitle,
} from '@/ui';

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 300;
const COVER = 260;
const ROW = 94;

export default function ListEditorScreen() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardInset();
  const params = useLocalSearchParams<{ placeId?: string; listId?: string; step?: string }>();
  const { addList, updateList, lists } = useApp();
  const listId = params.listId;
  const existing = useMemo(() => (listId ? lists.find((l) => l.id === listId) : undefined), [listId, lists]);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [cover, setCover] = useState(existing?.coverImage ?? '');
  const [isPublic, setIsPublic] = useState(existing?.isPublic ?? true);
  const [ranked, setRanked] = useState(existing ? existing.isRanked ?? existing.rankedPlaces.length > 0 : true);
  const [ids, setIds] = useState<string[]>(existing?.placeIds ?? (params.placeId ? [params.placeId] : []));
  const [notes, setNotes] = useState<Record<string, string>>(existing?.notes ?? {});
  const [extra, setExtra] = useState<Map<string, Place>>(new Map());
  const [adding, setAdding] = useState(params.step === 'places');
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Rolagem desligada enquanto o dedo está numa alça de arraste.
  const [dragging, setDragging] = useState(false);

  const places = useMemo(
    () => ids.map((id) => extra.get(id) ?? getPlaceById(id)).filter((p): p is Place => !!p),
    [ids, extra],
  );
  const canSave = title.trim().length > 1;

  const addPlaces = (ps: Place[]) => {
    registerPlaces(ps);
    setExtra((prev) => {
      const next = new Map(prev);
      ps.forEach((p) => next.set(p.id, p));
      return next;
    });
    setIds((cur) => [...cur, ...ps.map((p) => p.id).filter((id) => !cur.includes(id))]);
  };

  const remove = useCallback((id: string) => setIds((cur) => cur.filter((x) => x !== id)), []);

  const pickCover = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]) setCover(res.assets[0].uri);
    } catch {
      Alert.alert('Não foi possível abrir a galeria', 'Verifique a permissão de fotos nos ajustes.');
    }
  };

  const coverMenu = () => {
    if (!cover) return pickCover();
    Alert.alert('Capa da lista', undefined, [
      { text: 'Escolher outra foto', onPress: pickCover },
      { text: 'Usar a capa padrão', onPress: () => setCover('') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const save = async () => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      const uploaded = cover && !/^https?:/.test(cover) ? await uploadImage(cover, 'lists') : cover;
      const cleanNotes = Object.fromEntries(ids.map((id) => [id, (notes[id] ?? '').trim()]));
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        coverImage: uploaded || (listId ? '' : undefined),
        placeIds: ids,
        rankedPlaces: ranked ? ids : [],
        isRanked: ranked,
        isPublic,
        notes: cleanNotes,
      };
      if (listId) {
        updateList(listId, payload);
        router.back();
        return;
      }
      const id = addList(payload);
      router.replace({ pathname: '/collection/[id]', params: { id } });
    } catch (e) {
      Alert.alert('Não foi possível salvar', e instanceof UploadError ? e.message : 'Tente de novo em instantes.');
    } finally {
      setSaving(false);
    }
  };

  // Fechar sem salvar pede confirmação quando já há algo escrito.
  const close = () => {
    const dirty = title.trim() || ids.length > 0 || description.trim();
    if (!dirty || listId) return router.back();
    Alert.alert('Descartar lista?', 'O que você preencheu será perdido.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  useEffect(() => {
    if (params.step === 'places') setAdding(true);
  }, [params.step]);

  // Editando: carrega os lugares e as dicas do servidor (o catálogo local
  // pode não ter todos os lugares da lista).
  useEffect(() => {
    if (!listId) return;
    listsService
      .detail(listId)
      .then((d) => {
        const ps = d.places ?? [];
        registerPlaces(ps);
        setExtra((prev) => {
          const next = new Map(prev);
          ps.forEach((p) => next.set(p.id, p));
          return next;
        });
        setNotes((cur) => ({
          ...Object.fromEntries(ps.filter((p) => p.note).map((p) => [p.id, p.note as string])),
          ...cur,
        }));
      })
      .catch(() => undefined);
  }, [listId]);

  const renderRow = useCallback(
    ({ item, index, isActive, drag }: ReorderRenderArgs<Place>) => (
      <View style={[styles.row, index > 0 && styles.divider, isActive && styles.rowActive]}>
        {ranked ? <Text style={styles.rank}>{index + 1}</Text> : null}
        <PlaceImage place={item} borderRadius={14} style={styles.thumb} />
        <View style={styles.flex1}>
          <View style={styles.rowTop}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <Pressable onPress={() => remove(item.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remover ${item.name}`}>
              <Icon name="close" size={14} color={colors.inkFaint} />
            </Pressable>
          </View>
          <Text style={styles.sub} numberOfLines={1}>
            {placeSubtitle(item)}
          </Text>
          <TextInput
            value={notes[item.id] ?? ''}
            onChangeText={(t) => setNotes((n) => ({ ...n, [item.id]: t }))}
            placeholder="+ Adicionar uma dica"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.brand}
            maxLength={280}
            style={styles.note}
            accessibilityLabel={`Dica sobre ${item.name}`}
          />
        </View>
        <GestureDetector gesture={drag}>
          <View style={styles.grip} accessibilityLabel={`Arrastar ${item.name} para reordenar`}>
            <Icon name="grip" size={18} color={colors.inkFaint} />
          </View>
        </GestureDetector>
      </View>
    ),
    [ranked, notes, remove],
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!dragging}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 + kb }}
      >
        {/* Capa + nome */}
        <View style={{ height: COVER + insets.top * 0.3 }}>
          <ListCover cover={cover} height={COVER + insets.top * 0.3} radius={0} style={StyleSheet.absoluteFill} />
          <View style={styles.coverBottom}>
            {!cover ? (
              <Pressable onPress={coverMenu} accessibilityRole="button" style={styles.autoPillWrap}>
                <Glass variant="clear" radius={14} style={styles.autoPill}>
                  <Icon name="camera" size={12} color={colors.white} />
                  <Text style={styles.autoText}>Capa padrão · toque para escolher uma foto</Text>
                </Glass>
              </Pressable>
            ) : null}
            <Glass variant="clear" radius={26} style={styles.nameField}>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Nome da lista"
                placeholderTextColor={colors.onPhotoFaint}
                selectionColor={colors.white}
                maxLength={MAX_TITLE}
                style={styles.nameInput}
                accessibilityLabel="Nome da lista"
              />
              <Icon name="edit" size={18} color={colors.white} />
            </Glass>
          </View>
        </View>

        <View style={styles.body}>
          <Field
            label="Descrição"
            capsLabel
            placeholder="Para quem é essa lista? Conte o clima dos lugares."
            value={description}
            onChangeText={setDescription}
            maxLength={MAX_DESCRIPTION}
            multilineHeight={86}
          />

          <View style={styles.block}>
            <Label>Tipo de lista</Label>
            <Segmented
              value={ranked ? 'ranked' : 'free'}
              onChange={(k) => setRanked(k === 'ranked')}
              segments={[
                { key: 'ranked', label: 'Ranqueada', icon: 'listRanked' },
                { key: 'free', label: 'Sem ordem', icon: 'grid' },
              ]}
            />
            <Text style={styles.hint}>
              {ranked
                ? 'Os lugares aparecem numerados, do 1º ao último. Arraste pela alça ⋮⋮ para mudar a ordem.'
                : 'Os lugares aparecem sem numeração, na ordem em que você adicionou.'}
            </Text>
          </View>

          <View style={styles.block}>
            <View style={styles.rowBetween}>
              <Label>Lugares · {places.length}</Label>
              {places.length > 1 ? <Text style={styles.hintSmall}>Arraste pela alça para ordenar</Text> : null}
            </View>
            {places.length > 0 ? (
              <View style={styles.card}>
                <NomaReorderableList
                  data={places}
                  keyExtractor={(p) => p.id}
                  rowHeight={ROW}
                  onReorder={(next) => setIds(next.map((p) => p.id))}
                  renderItem={renderRow}
                  onDragStateChange={setDragging}
                />
              </View>
            ) : null}
            <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
              <Icon name="plus" size={18} color={colors.brand} strokeWidth={2.2} />
              <Text style={styles.addText}>Adicionar lugar</Text>
            </Pressable>
          </View>

          <View style={styles.block}>
            <Label>Quem pode ver</Label>
            <View style={styles.card}>
              <View style={styles.toggle}>
                <View style={styles.flex1}>
                  <Text style={styles.toggleTitle}>Lista pública</Text>
                  <Text style={styles.toggleSub}>Aparece no seu perfil e pode ser salva por outras pessoas.</Text>
                </View>
                <Switch value={isPublic} onValueChange={setIsPublic} accessibilityLabel="Lista pública" />
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="close" variant="clear" accessibilityLabel="Fechar" onPress={close} />
        <Glass variant="clear" radius={18} style={styles.titlePill}>
          <Text style={styles.titlePillText}>{listId ? 'Editar lista' : 'Nova lista'}</Text>
        </Glass>
        <RoundButton icon="camera" variant="clear" accessibilityLabel="Escolher capa" onPress={coverMenu} />
      </View>

      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) + kb }]}>
        <PrimaryButton
          label={listId ? 'Salvar alterações' : 'Criar lista'}
          height={52}
          disabled={!canSave}
          loading={saving}
          onPress={save}
        />
      </Glass>

      <AddPlacesSheet visible={adding} onClose={() => setAdding(false)} already={ids} onAdd={addPlaces} />
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.75 },
  coverBottom: { position: 'absolute', left: 16, right: 16, bottom: 44, gap: 10 },
  autoPillWrap: { alignSelf: 'flex-start' },
  autoPill: { alignSelf: 'flex-start', height: 28, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  autoText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.white },
  nameField: { height: 62, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameInput: { flex: 1, fontFamily: fonts.heading, fontSize: 22, color: colors.white, paddingVertical: 0 },
  body: {
    marginTop: -28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.cream,
    paddingTop: 28,
    paddingHorizontal: 20,
    gap: 28,
  },
  block: { gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  hintSmall: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  card: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 22, y: 8 }, 2),
  },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface },
  rowActive: { ...shadow({ color: colors.ink, opacity: 0.18, radius: 18, y: 6 }, 8) },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  rank: { width: 18, fontFamily: fonts.heading, fontSize: 20, color: colors.brand, textAlign: 'center' },
  thumb: { width: 60, height: 60 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  note: { marginTop: 4, fontFamily: fonts.headingItalic, fontSize: 13, color: colors.inkSoft, paddingVertical: 0 },
  grip: { width: 28, height: 44, alignItems: 'center', justifyContent: 'center' },
  add: {
    height: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  toggleTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  toggleSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.inkMuted },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titlePill: { height: 36, paddingHorizontal: 16, justifyContent: 'center' },
  titlePillText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.white },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, justifyContent: 'center' },
}));
