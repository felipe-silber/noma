/**
 * Criar-Avaliacao: lugar (Trocar → Criar-Buscar-Lugar), nota geral e notas
 * de Comida / Serviço / Ambiente por estrelas (toque), quando foi, preço por
 * pessoa, com quem foi (→ Criar-Marcar-Amigos), fotos, texto e link do
 * vídeo (TikTok ou Instagram). Não existe rascunho: fechar descarta.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateWheelPicker, formatVisitDate } from '@/components/DateWheelPicker';
import { PlaceImage } from '@/components/RestaurantImage';
import { placesService, reviewsService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { getPlaceById } from '@/data/places';
import { getReviewById } from '@/data/reviews';
import { UploadError, uploadImages } from '@/firebase/storage';
import { TagFriendsSheet } from '@/features/review/TagFriendsSheet';
import { useApp } from '@/store/AppContext';
import { clearPickedPlaces, usePickedPlaces } from '@/store/placePicker';
import { useToast } from '@/store/ToastContext';
import type { Companion, Place } from '@/types';
import { cuisineLabel, parseDay } from '@/utils/format';
import { useKeyboardInset } from '@/utils/useKeyboardInset';
import { colors, fonts, radius, shadow } from '@/theme';
import {
  Avatar,
  Field,
  Glass,
  Icon,
  Label,
  PrimaryButton,
  RoundButton,
  Sheet,
  StarInput,
  formatScore,
} from '@/ui';
import { styled } from '@/design-system';

const TIKTOK_URL = /^https:\/\/([a-z0-9-]+\.)?(tiktok\.com|vm\.tiktok\.com|instagram\.com)\//i;
const MAX_TEXT = 1000;
const MAX_PHOTOS = 10;
const HERO = 250;

const WORD = (n: number) =>
  n >= 5 ? 'Perfeito' : n >= 4.5 ? 'Excelente' : n >= 4 ? 'Muito bom' : n >= 3.5 ? 'Bom' : n >= 3 ? 'Ok' : n >= 2 ? 'Fraco' : n > 0 ? 'Ruim' : '';

function dateLabel(date: Date): string {
  const today = new Date();
  const days = Math.round((new Date(today.toDateString()).getTime() - new Date(date.toDateString()).getTime()) / 86_400_000);
  const short = date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
  if (days === 0) return `Hoje, ${short}`;
  if (days === 1) return `Ontem, ${short}`;
  return short;
}

export default function NewReviewScreen() {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardInset();
  const toast = useToast();
  const params = useLocalSearchParams<{ placeId?: string; reviewId?: string }>();
  const reviewId = params.reviewId ?? '';
  const isEditing = reviewId.length > 0;
  const { addReview, reviews, user } = useApp();

  const [placeId, setPlaceId] = useState(params.placeId ?? '');
  const [overall, setOverall] = useState(0);
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [atmosphere, setAtmosphere] = useState(0);
  const [price, setPrice] = useState('');
  const [text, setText] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [visitDate, setVisitDate] = useState(new Date());
  const [dateOpen, setDateOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  // "Trocar" devolve o lugar escolhido pela ponte do seletor.
  const picked = usePickedPlaces();
  useEffect(() => clearPickedPlaces(), []);
  useEffect(() => {
    if (picked.length === 0) return;
    setPlaceId(picked[picked.length - 1]);
    clearPickedPlaces();
  }, [picked]);

  // Edição: preenche com a avaliação existente (comodidades são mantidas).
  const local = useMemo(
    () => (isEditing ? reviews.find((r) => r.id === reviewId) ?? getReviewById(reviewId) : undefined),
    [isEditing, reviews, reviewId],
  );
  const { data: editing, ready: editingReady } = useApiData(
    () => (isEditing ? reviewsService.detail(reviewId) : Promise.resolve(undefined)),
    local,
    [reviewId],
  );
  const prefilled = useRef(false);
  useEffect(() => {
    if (!isEditing || !editing || prefilled.current) return;
    prefilled.current = true;
    setPlaceId(editing.placeId);
    setOverall(editing.overallRating);
    setFood(editing.foodRating);
    setService(editing.serviceRating);
    setAtmosphere(editing.atmosphereRating);
    setPrice(editing.pricePerPerson > 0 ? String(editing.pricePerPerson) : '');
    setText(editing.reviewText ?? '');
    setTiktok(editing.tiktokUrl ?? '');
    setPhotos((editing.photos ?? []).map((p) => p.uri));
    setCompanions(editing.companions ?? []);
    const d = parseDay(editing.visitDate);
    if (!isNaN(d.getTime())) setVisitDate(d);
  }, [isEditing, editing]);

  const cached = getPlaceById(placeId);
  const { data: fetched, ready: placeReady } = useApiData<Place | undefined>(
    () => (placeId && !cached ? placesService.detail(placeId) : Promise.resolve(undefined)),
    undefined,
    [placeId, !!cached],
  );
  const place = cached ?? (fetched?.id === placeId ? fetched : undefined);

  const trimmedTiktok = tiktok.trim();
  const tiktokError = trimmedTiktok && !TIKTOK_URL.test(trimmedTiktok) ? 'Cole um link de vídeo do TikTok ou do Instagram.' : null;
  const priceValue = Math.max(0, Math.round(Number(price.replace(/\D/g, '')) || 0));
  const canSubmit = overall > 0 && food > 0 && service > 0 && atmosphere > 0 && !!place && !tiktokError;

  const pickPlace = () => router.push({ pathname: '/review/search', params: { mode: 'select' } });

  const appendPhotos = (assets: ImagePicker.ImagePickerAsset[]) =>
    setPhotos((cur) => [...cur, ...assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));

  const addPhoto = () =>
    Alert.alert('Adicionar fotos', undefined, [
      {
        text: 'Escolher da galeria',
        onPress: async () => {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) return Alert.alert('Permissão necessária', 'Permita o acesso à galeria para escolher fotos.');
          const res = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: MAX_PHOTOS - photos.length,
            quality: 0.8,
          });
          if (!res.canceled) appendPhotos(res.assets);
        },
      },
      {
        text: 'Tirar foto',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) return Alert.alert('Permissão necessária', 'Permita o acesso à câmera para tirar uma foto.');
          const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
          if (!res.canceled) appendPhotos(res.assets);
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  const close = () => {
    const dirty = overall > 0 || text.trim() || photos.length > 0;
    if (!dirty || isEditing) return router.back();
    // Sem rascunho: fechar descarta, e o app avisa antes.
    Alert.alert('Descartar avaliação?', 'O noma não guarda rascunhos — o que você preencheu será perdido.', [
      { text: 'Continuar', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const submit = async () => {
    if (!place) return pickPlace();
    if (!canSubmit || submitting) {
      if (!overall || !food || !service || !atmosphere) toast.showError('Dê a nota geral e as três notas detalhadas.');
      return;
    }
    setSubmitting(true);
    try {
      let urls = photos;
      const pending = photos.filter((p) => !/^https?:/.test(p));
      if (pending.length > 0) {
        const uploaded = await uploadImages(pending, 'reviews', (done, total) =>
          setUploading(total > 1 ? `Enviando foto ${done} de ${total}…` : 'Enviando foto…'),
        );
        let k = 0;
        urls = photos.map((p) => (/^https?:/.test(p) ? p : uploaded[k++]));
        setUploading(null);
      }
      const base = {
        overallRating: overall,
        foodRating: food,
        serviceRating: service,
        atmosphereRating: atmosphere,
        pricePerPerson: priceValue,
        reviewText: text.trim(),
        companions,
        visitDate: formatVisitDate(visitDate),
      };
      if (isEditing) {
        await reviewsService.update(reviewId, {
          ...base,
          amenities: editing?.amenities ?? [],
          photos: urls,
          tiktokUrl: trimmedTiktok,
        });
        router.back();
        return;
      }
      await addReview({
        ...base,
        placeId: place.id,
        userId: user.id,
        amenities: [],
        photos: urls.map((uri) => ({ uri })),
        tiktokUrl: trimmedTiktok || undefined,
      });
      router.back();
    } catch (e) {
      if (e instanceof UploadError) toast.showError(e.message);
    } finally {
      setUploading(null);
      setSubmitting(false);
    }
  };

  const sub = place
    ? [place.neighborhood || null, place.cuisine?.[0] ? cuisineLabel(place.cuisine[0]) : null].filter(Boolean).join(' · ')
    : '';

  // Editando: a avaliação e o lugar chegam antes do formulário, que já abre
  // preenchido. Nova avaliação: as duas buscas resolvem na hora.
  const ready = useScreenReady({ ready: editingReady }, { ready: placeReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 + kb }}
      >
        {/* Lugar */}
        <View style={{ height: HERO + insets.top * 0.3 }}>
          {place ? (
            <PlaceImage place={place} borderRadius={0} style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.heroEmpty]} />
          )}
          <Pressable onPress={pickPlace} accessibilityRole="button" accessibilityLabel={place ? `Trocar lugar: ${place.name}` : 'Escolher lugar'} style={styles.placeCardWrap}>
            <Glass variant="clear" radius={26} style={styles.placeCard}>
              <View style={styles.flex1}>
                <Text style={styles.placeName} numberOfLines={1}>
                  {place?.name ?? 'Escolha o lugar'}
                </Text>
                {sub ? <Text style={styles.placeSub}>{sub}</Text> : null}
              </View>
              <Text style={styles.swap}>{place ? 'Trocar' : 'Escolher'}</Text>
            </Glass>
          </Pressable>
        </View>

        <View style={styles.body}>
          {/* Nota geral */}
          <View style={styles.block}>
            <Label>Nota geral</Label>
            <Glass variant="light" radius={28} style={styles.overall}>
              <View style={styles.overallTop}>
                <View style={styles.overallScore}>
                  <Text style={styles.big}>{overall > 0 ? formatScore(overall) : '–'}</Text>
                  <Text style={styles.outOf}>/5</Text>
                </View>
                {overall > 0 ? (
                  <View style={styles.wordPill}>
                    <Text style={styles.wordText}>{WORD(overall)}</Text>
                  </View>
                ) : null}
              </View>
              <StarInput value={overall} onChange={setOverall} size={44} accessibilityLabel="Nota geral" />
              <Text style={styles.hint}>Toque ou deslize o dedo nas estrelas. A metade esquerda vale meia nota.</Text>
            </Glass>
          </View>

          {/* Notas detalhadas */}
          <View style={styles.block}>
            <Label>Notas detalhadas</Label>
            <Glass variant="light" radius={28} style={styles.subs}>
              {(
                [
                  ['Comida', food, setFood],
                  ['Serviço', service, setService],
                  ['Ambiente', atmosphere, setAtmosphere],
                ] as const
              ).map(([label, v, set], i) => (
                <View key={label} style={[styles.subRow, i > 0 && styles.divider]}>
                  <Text style={styles.subLabel}>{label}</Text>
                  <StarInput value={v} onChange={set} size={26} accessibilityLabel={label} style={styles.subStars} />
                  <Text style={styles.subValue}>{v > 0 ? formatScore(v).replace(',0', '') : '–'}</Text>
                </View>
              ))}
            </Glass>
          </View>

          {/* Quando foi / Por pessoa */}
          <View style={styles.pair}>
            <View style={[styles.flex1, styles.block]}>
              <Label>Quando foi</Label>
              <Pressable onPress={() => setDateOpen(true)} accessibilityRole="button" accessibilityLabel={`Data da visita: ${dateLabel(visitDate)}`}>
                <View style={styles.fieldBox}>
                  <Icon name="calendar" size={18} color={colors.ink} />
                  <Text style={styles.fieldText}>{dateLabel(visitDate)}</Text>
                </View>
              </Pressable>
            </View>
            <View style={[styles.flex1, styles.block]}>
              <Label>Por pessoa</Label>
              <Field
                prefix="R$"
                placeholder="0,00"
                keyboardType="number-pad"
                value={price}
                onChangeText={(t) => setPrice(t.replace(/\D/g, '').slice(0, 5))}
                accessibilityLabel="Preço por pessoa"
              />
            </View>
          </View>

          {/* Com quem você foi */}
          <View style={styles.block}>
            <Label>Com quem você foi</Label>
            <View style={styles.wrap}>
              {companions.map((c) => (
                <Glass key={c.id ?? c.name} variant="light" radius={20} style={styles.friendChip}>
                  <Avatar name={c.name} size={28} />
                  <Text style={styles.friendName} numberOfLines={1}>
                    {c.name.split(' ')[0]}
                  </Text>
                  <Pressable
                    onPress={() => setCompanions((cur) => cur.filter((x) => x !== c))}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover ${c.name}`}
                  >
                    <Icon name="close" size={14} color={colors.inkMuted} />
                  </Pressable>
                </Glass>
              ))}
              <Pressable onPress={() => setFriendsOpen(true)} accessibilityRole="button" style={({ pressed }) => [styles.tag, pressed && styles.pressed]}>
                <Icon name="plus" size={16} color={colors.brand} strokeWidth={2.2} />
                <Text style={styles.tagText}>Marcar amigos</Text>
              </Pressable>
            </View>
          </View>

          {/* Fotos */}
          <View style={styles.block}>
            <Label>Fotos</Label>
            <View style={styles.photos}>
              {photos.length < MAX_PHOTOS ? (
                <Pressable onPress={addPhoto} accessibilityRole="button" accessibilityLabel="Adicionar fotos" style={styles.photoCell}>
                  <View style={[styles.photoAdd]}>
                    <Icon name="camera" size={22} color={colors.brand} />
                    <Text style={styles.photoAddText}>Adicionar</Text>
                  </View>
                </Pressable>
              ) : null}
              {photos.map((uri, i) => (
                <View key={`${uri}-${i}`} style={styles.photoCell}>
                  <Image source={{ uri }} style={styles.photo} contentFit="cover" />
                  <Pressable
                    onPress={() => setPhotos((cur) => cur.filter((_, k) => k !== i))}
                    style={styles.photoRemove}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Remover foto"
                  >
                    <Glass variant="dark" radius={13} style={styles.photoRemoveInner}>
                      <Icon name="close" size={12} color={colors.white} strokeWidth={2.6} />
                    </Glass>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>

          {/* Texto */}
          <Field
            label="Sua avaliação"
            capsLabel
            placeholder="Conte como foi: o que você pediu, o clima do lugar e se voltaria."
            value={text}
            onChangeText={setText}
            maxLength={MAX_TEXT}
            counter
            multilineHeight={180}
          />

          {/* Vídeo: TikTok ou Instagram */}
          <View style={styles.block}>
            <View style={styles.labelRow}>
              <Label>Vídeo no TikTok ou Instagram</Label>
              <Text style={styles.optional}>(opcional)</Text>
            </View>
            <Field
              icon="link"
              placeholder="Cole o link do vídeo"
              value={tiktok}
              onChangeText={setTiktok}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              error={tiktokError}
            />
          </View>
        </View>
      </ScrollView>

      {/* Topo */}
      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="close" variant="clear" accessibilityLabel="Fechar" onPress={close} />
        <Glass variant="clear" radius={18} style={styles.titlePill}>
          <Text style={styles.titlePillText}>{isEditing ? 'Editar avaliação' : 'Nova avaliação'}</Text>
        </Glass>
        <View style={styles.topSpacer} />
      </View>

      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) + kb }]}>
        <PrimaryButton
          label={uploading ?? (isEditing ? 'Salvar alterações' : 'Publicar avaliação')}
          height={52}
          loading={submitting && !uploading}
          disabled={!canSubmit && !!place}
          onPress={submit}
        />
      </Glass>

      <Sheet visible={dateOpen} onClose={() => setDateOpen(false)} accessibilityLabel="Quando foi">
        <View style={styles.dateSheet}>
          <Text style={styles.dateTitle}>Quando você foi?</Text>
          <DateWheelPicker value={visitDate} onChange={setVisitDate} />
          <PrimaryButton label="Pronto" onPress={() => setDateOpen(false)} />
        </View>
      </Sheet>

      <TagFriendsSheet visible={friendsOpen} onClose={() => setFriendsOpen(false)} value={companions} onChange={setCompanions} />
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex1: { flex: 1 },
  pressed: { opacity: 0.75 },
  heroEmpty: { backgroundColor: colors.brandLight },
  placeCardWrap: { position: 'absolute', left: 16, right: 16, bottom: 44 },
  placeCard: { minHeight: 62, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  placeName: { fontFamily: fonts.heading, fontSize: 20, color: colors.white },
  placeSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.onPhotoMuted },
  swap: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.white },
  body: {
    marginTop: -28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.cream,
    paddingTop: 30,
    paddingHorizontal: 20,
    gap: 26,
  },
  block: { gap: 10 },
  overall: { padding: 20, gap: 16 },
  overallTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overallScore: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  big: { fontFamily: fonts.heading, fontSize: 48, lineHeight: 52, color: colors.brand, letterSpacing: -1 },
  outOf: { fontFamily: fonts.heading, fontSize: 20, color: colors.inkMuted },
  wordPill: { borderRadius: 99, backgroundColor: colors.brandTint, paddingHorizontal: 12, paddingVertical: 6 },
  wordText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  subs: { paddingHorizontal: 18 },
  subRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  subLabel: { width: 78, fontFamily: fonts.body, fontSize: 15, color: colors.inkSoft },
  subStars: { flex: 1 },
  subValue: { width: 30, textAlign: 'right', fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  pair: { flexDirection: 'row', gap: 12 },
  fieldBox: {
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.cardGlass,
    backgroundColor: colors.cardGlass,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 22, y: 8 }, 2),
  },
  fieldText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  friendChip: { height: 40, paddingLeft: 6, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  friendName: { maxWidth: 110, fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  tag: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    backgroundColor: colors.ghost,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.brand },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  photoCell: { width: '31.6%', aspectRatio: 1 },
  photoAdd: {
    flex: 1,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow({ color: colors.ink, opacity: 0.08, radius: 18, y: 6 }, 2),
  },
  photoAddText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
  photo: { flex: 1, borderRadius: radius.card, backgroundColor: colors.photo },
  photoRemove: { position: 'absolute', top: 6, right: 6 },
  photoRemoveInner: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  optional: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topSpacer: { width: 44 },
  titlePill: { height: 36, paddingHorizontal: 16, justifyContent: 'center' },
  titlePillText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.white },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, justifyContent: 'center' },
  dateSheet: { padding: 20, gap: 16 },
  dateTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.ink },
}));
