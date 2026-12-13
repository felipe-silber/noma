import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { UploadError, uploadImages } from '@/firebase/storage';
import { useToast } from '@/store/ToastContext';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Avatar } from '@/components/Avatar';
import { CompanionPicker } from '@/components/CompanionPicker';
import { DateWheelPicker, formatVisitDate } from '@/components/DateWheelPicker';
import { NomaIconButton } from '@/design-system';
import { RatingInput } from '@/components/RatingInput';
import { useApp } from '@/store/AppContext';
import { getPlaceById, places as seedPlaces } from '@/data/places';
import { getReviewById } from '@/data/reviews';
import { AmenityId, Companion } from '@/types';
import { amenities as amenityCatalog } from '@/data/amenities';
import { placesService, reviewsService } from '@/api';
import { useApiData } from '@/api/useApiData';
import {
  CalendarIcon,
  CameraIcon,
  CloseIcon,
  ClocheIcon,
  EditIcon,
  ForkKnifeIcon,
  SofaIcon,
} from '@/components/icons/Icons';
import { PlaceImage } from '@/components/RestaurantImage';
import { bandForValue, categoryLabel, cuisineLabel } from '@/utils/format';

/** Teto do texto da review — o contador do topo do card usa o mesmo número. */
/** Mesma regra do backend: lista de permissão, não de bloqueio. */
const TIKTOK_URL = /^https:\/\/([a-z0-9-]+\.)?(tiktok\.com|vm\.tiktok\.com)\//i;

const MAX_TEXT = 1000;

/** "Ontem, 24 de outubro" — a forma que o layout usa para a data da visita. */
function friendlyDate(date: Date): string {
  const today = new Date();
  const days = Math.round(
    (new Date(today.toDateString()).getTime() - new Date(date.toDateString()).getTime()) / 86_400_000,
  );
  const long = date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
  if (days === 0) return `Hoje, ${long}`;
  if (days === 1) return `Ontem, ${long}`;
  return long.charAt(0).toUpperCase() + long.slice(1);
}

/** Limite de fotos por avaliação. */
const MAX_PHOTOS = 10;

export default function NewReviewScreen() {
  const params = useLocalSearchParams<{ placeId?: string; reviewId?: string }>();
  const reviewId = params.reviewId ?? '';
  const isEditing = reviewId.length > 0;
  const { addReview, reviews, user } = useApp();
  const { data: places } = useApiData(
    () => placesService.list({ limit: 20 }).then((r) => r.data),
    seedPlaces,
  );
  const [placeId, setPlaceId] = useState(params.placeId ?? '');
  const [overall, setOverall] = useState(0);
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [atmosphere, setAtmosphere] = useState(0);
  const [price, setPrice] = useState(0);
  const [text, setText] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [companionsState, setCompanionsState] = useState<Companion[]>([]);
  const [amenities, setAmenities] = useState<AmenityId[]>([]);
  const toggleAmenity = (id: AmenityId) =>
    setAmenities((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const [visitDate, setVisitDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // ---- edição: carrega o review e preenche o formulário uma única vez ----
  const localReview = useMemo(
    () => (isEditing ? reviews.find((r) => r.id === reviewId) ?? getReviewById(reviewId) : undefined),
    [isEditing, reviews, reviewId],
  );
  const { data: editing } = useApiData(
    () => (isEditing ? reviewsService.detail(reviewId) : Promise.resolve(undefined)),
    localReview,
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
    setPrice(editing.pricePerPerson);
    setText(editing.reviewText ?? '');
    setTiktokUrl(editing.tiktokUrl ?? '');
    setPhotos((editing.photos ?? []).map((p) => p.uri));
    setCompanionsState(editing.companions ?? []);
    setAmenities(editing.amenities ?? []);
    const parsed = new Date(editing.visitDate);
    if (!isNaN(parsed.getTime())) setVisitDate(parsed);
  }, [isEditing, editing]);

  // O catálogo em memória só conhece os lugares que alguma tela registrou (a
  // busca, por exemplo); vindo da página do lugar ele pode não estar lá, então
  // busca o lugar no backend quando o lookup local falha.
  const cachedPlace = useMemo(
    () => getPlaceById(placeId) ?? places.find((p) => p.id === placeId),
    [placeId, places],
  );
  const { data: fetchedPlace } = useApiData(
    () => (placeId && !cachedPlace ? placesService.detail(placeId) : Promise.resolve(undefined)),
    undefined,
    [placeId, !!cachedPlace],
  );
  const place = cachedPlace ?? (fetchedPlace?.id === placeId ? fetchedPlace : undefined);
  // Só as notas são obrigatórias (o lugar é implícito: sem ele não há review).
  const canSubmit =
    overall > 0 &&
    food > 0 &&
    service > 0 &&
    atmosphere > 0 &&
    !!place;

  // Como a foto de perfil e a capa de lista, guarda o URI local escolhido.
  const appendPhotos = (assets: ImagePicker.ImagePickerAsset[]) =>
    setPhotos((cur) => [...cur, ...assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Permita o acesso à galeria para escolher fotos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
      quality: 0.8,
    });
    if (!res.canceled) appendPhotos(res.assets);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Permita o acesso à câmera para tirar uma foto.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) appendPhotos(res.assets);
  };

  const addPhoto = () =>
    Alert.alert('Adicionar fotos', undefined, [
      { text: 'Escolher da galeria', onPress: pickFromLibrary },
      { text: 'Tirar foto', onPress: takePhoto },
      { text: 'Cancelar', style: 'cancel' },
    ]);

  const removePhoto = (index: number) =>
    setPhotos((cur) => cur.filter((_, i) => i !== index));

  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  /** "2 de 3" enquanto as fotos sobem — o passo mais lento do envio. */
  const [uploading, setUploading] = useState<string | null>(null);

  const submit = async () => {
    if (!canSubmit || !place || submitting || tiktokError) return;
    setSubmitting(true);
    try {
      /*
       * As fotos sobem ANTES de a review ser gravada.
       *
       * O que o picker devolve é um caminho local — só existe neste aparelho.
       * Gravar isso como foto da review era o que fazia a imagem não aparecer
       * para mais ninguém. Aqui ela vai para o Firebase Storage e o que segue
       * para o backend é a URL pública.
       *
       * Se o envio falhar, a review não é criada: melhor o formulário
       * continuar aberto com tudo preenchido do que gravar uma avaliação sem
       * as fotos que a pessoa escolheu.
       */
      let photoUrls = photos;
      if (photos.length > 0) {
        photoUrls = await uploadImages(photos, 'reviews', (done, total) =>
          setUploading(total > 1 ? `Enviando foto ${done} de ${total}…` : 'Enviando foto…'),
        );
        setUploading(null);
      }

      if (isEditing) {
        await reviewsService.update(reviewId, {
          overallRating: overall,
          foodRating: food,
          serviceRating: service,
          atmosphereRating: atmosphere,
          pricePerPerson: price,
          reviewText: text,
          companions: companionsState,
          amenities,
          photos: photoUrls,
          // String vazia é o sinal de "remova o vídeo" (ver o DTO).
          tiktokUrl: trimmedTiktok,
          visitDate: formatVisitDate(visitDate),
        });
        router.back();
        return;
      }
      await addReview({
        placeId: place.id,
        userId: user.id,
        overallRating: overall,
        foodRating: food,
        serviceRating: service,
        atmosphereRating: atmosphere,
        pricePerPerson: price,
        reviewText: text,
        companions: companionsState,
        amenities,
        photos: photoUrls.map((uri) => ({ uri })),
        tiktokUrl: trimmedTiktok || undefined,
        visitDate: formatVisitDate(visitDate),
      });
      router.back();
    } catch (error) {
      // Falha de envio de foto é nossa de avisar; o resto o store já avisou.
      if (error instanceof UploadError) toast.showError(error.message);
    } finally {
      setUploading(null);
      setSubmitting(false);
    }
  };

  /*
   * Validação do link, espelhando a do backend.
   *
   * Checar aqui não substitui o servidor — é ele que decide. Mas descobrir
   * que o link é inválido só depois de tocar em "Publicar", com o
   * formulário todo preenchido, é o pior momento possível.
   */
  const trimmedTiktok = tiktokUrl.trim();
  const tiktokError =
    trimmedTiktok.length > 0 && !TIKTOK_URL.test(trimmedTiktok)
      ? 'Cole um link de vídeo do TikTok.'
      : null;

  const band = price > 0 ? bandForValue(price) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Fechar, não voltar: o formulário é uma tarefa que se abandona. */}
      <View style={styles.topBar}>
        <NomaIconButton
          variant="glass"
          icon={(c, s) => <CloseIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Fechar"
        />
        <Text style={styles.topTitle} numberOfLines={1}>
          {isEditing ? 'Editar Avaliação' : 'Nova Avaliação'}
        </Text>
        {/* Espelha a largura do X para o título ficar mesmo no centro. */}
        <View style={styles.topSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ---------------- lugar ---------------- */}
          {!params.placeId && !isEditing && (
            <View style={styles.card}>
              <Text style={[styles.cardTitle, styles.cardTitleSpaced]}>Lugar</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.sm }}
              >
                {places.slice(0, 8).map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setPlaceId(p.id)}
                    style={[styles.placeOption, placeId === p.id && styles.placeOptionActive]}
                  >
                    <Text
                      style={[
                        styles.placeOptionText,
                        placeId === p.id && styles.placeOptionTextActive,
                      ]}
                    >
                      {p.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {place && (
            <View style={[styles.card, styles.placeCard]}>
              <PlaceImage place={place} style={styles.placeCardImage} borderRadius={12} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.placeCardName} numberOfLines={1}>{place.name}</Text>
                <Text style={styles.placeCardMeta} numberOfLines={1}>
                  {cuisineLabel(place.cuisine[0]) || categoryLabel(place.category)} •{' '}
                  {place.neighborhood}, {place.city}
                </Text>
              </View>
            </View>
          )}

          {/* ---------------- notas ---------------- */}
          <View style={styles.card}>
            <Text style={styles.overlineCenter}>Sua impressão geral</Text>
            <View style={styles.overallStars}>
              <RatingInput value={overall} onChange={setOverall} size={46} />
            </View>

            <View style={styles.cardDivider} />

            <View style={{ gap: spacing.lg }}>
              <SubRating
                icon={ForkKnifeIcon}
                label={'Comida &\nMenu'}
                value={food}
                onChange={setFood}
              />
              <SubRating
                icon={ClocheIcon}
                label={'Serviço &\nAtendimento'}
                value={service}
                onChange={setService}
              />
              <SubRating
                icon={SofaIcon}
                label={'Ambiente &\nClima'}
                value={atmosphere}
                onChange={setAtmosphere}
              />
            </View>
          </View>

          {/* ---------------- data ---------------- */}
          <View style={styles.card}>
            <View style={styles.dateRow}>
              <View style={styles.dateIcon}>
                <CalendarIcon size={18} color={theme.accent.ink} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.overline}>Data da visita</Text>
                <Text style={styles.dateValue} numberOfLines={2}>{friendlyDate(visitDate)}</Text>
              </View>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={({ pressed }) => [styles.ghostBtn, { opacity: pressed ? 0.8 : 1 }]}
              >
                <Text style={styles.ghostBtnText}>Alterar data</Text>
              </Pressable>
            </View>
          </View>

          {/* ---------------- companhia ---------------- */}
          <View style={styles.card}>
            <Text style={[styles.cardTitle, styles.cardTitleSpaced]}>Com quem você foi?</Text>
            <CompanionPicker value={companionsState} onChange={setCompanionsState} />
          </View>

          {/* ---------------- preço ---------------- */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Quanto gastou</Text>
              <Text style={styles.cardHint}>Por pessoa</Text>
            </View>

            <View style={styles.priceInputWrap}>
              <Text style={styles.currencyPrefix}>R$</Text>
              <TextInput
                value={price > 0 ? String(price) : ''}
                onChangeText={(t) => setPrice(Number(t.replace(/[^0-9]/g, '') || 0))}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={theme.text.muted}
                style={styles.priceInput}
              />
              <Text style={styles.priceUnit}>/ pessoa</Text>
              {!!band && <Text style={styles.priceBand}>{band.label}</Text>}
            </View>
          </View>

          {/* ---------------- texto ---------------- */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Sua Avaliação</Text>
              <Text style={styles.cardHint}>
                {text.length} / {MAX_TEXT}
              </Text>
            </View>
            <TextInput
              multiline
              value={text}
              onChangeText={(t) => setText(t.slice(0, MAX_TEXT))}
              placeholder="Conte como foi. O que comeu, o ambiente, o serviço…"
              placeholderTextColor={theme.text.muted}
              style={styles.textArea}
            />
          </View>

          {/* ---------------- vídeo ---------------- */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Vídeo no TikTok</Text>
              <Text style={styles.cardHint}>opcional</Text>
            </View>
            <TextInput
              value={tiktokUrl}
              onChangeText={setTiktokUrl}
              placeholder="https://www.tiktok.com/@voce/video/..."
              placeholderTextColor={theme.text.muted}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.linkInput, !!tiktokError && styles.linkInputError]}
            />
            <Text style={tiktokError ? styles.linkError : styles.linkHint}>
              {tiktokError ?? 'Cole o link do vídeo. Ele abre no TikTok a partir da avaliação.'}
            </Text>
          </View>

          {/* ---------------- fotos ---------------- */}
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Fotos da Experiência</Text>
              <Text style={styles.cardHint}>
                {photos.length} {photos.length === 1 ? 'adicionada' : 'adicionadas'}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.photosRow}
            >
              {photos.length < MAX_PHOTOS && (
                <Pressable
                  onPress={addPhoto}
                  style={({ pressed }) => [styles.addPhoto, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <CameraIcon size={20} color={theme.accent.ink} />
                  <Text style={styles.addPhotoText}>Adicionar</Text>
                </Pressable>
              )}
              {photos.map((uri, i) => (
                <View key={`${uri}-${i}`} style={styles.photo}>
                  <Image source={{ uri }} style={styles.photoImg} />
                  <Pressable onPress={() => removePhoto(i)} hitSlop={8} style={styles.photoRemove}>
                    <CloseIcon size={11} color={theme.text.onAccent} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>

          {/* ---------------- comodidades ---------------- */}
          {/* Alimenta as comodidades do lugar — as fontes abertas não trazem isso. */}
          <View style={styles.card}>
            <Text style={[styles.cardTitle, styles.cardTitleSpaced]}>O que tinha por lá?</Text>
            <View style={styles.amenityChips}>
              {amenityCatalog.map(({ id, short, icon: Icon }) => {
                const active = amenities.includes(id);
                return (
                  <Pressable
                    key={id}
                    onPress={() => toggleAmenity(id)}
                    style={[styles.amenityChip, active && styles.amenityChipActive]}
                  >
                    <Icon size={14} color={active ? theme.text.onAccent : theme.accent.ink} />
                    <Text style={[styles.amenityChipText, active && styles.amenityChipTextActive]}>
                      {short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ height: spacing['3xl'] }} />
        </ScrollView>

        {/* ---------------- publicar ---------------- */}
        <View style={styles.bottomBar}>
          <Pressable
            onPress={submit}
            disabled={!canSubmit || submitting}
            style={({ pressed }) => [
              styles.publishBtn,
              { opacity: !canSubmit || submitting ? 0.45 : pressed ? 0.88 : 1 },
            ]}
          >
            <EditIcon size={18} color={theme.text.onAccent} />
            <Text style={styles.publishText}>
              {uploading ?? (submitting ? 'Enviando…' : isEditing ? 'Salvar alterações' : 'Publicar')}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <Modal
        visible={showDatePicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={styles.dateBackdrop}>
          {/* O toque para fechar vive numa camada atrás da folha. Antes a folha
              era um Pressable e disputava o gesto com as colunas do seletor,
              que por isso não rolavam. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowDatePicker(false)}
            accessibilityLabel="Fechar seletor de data"
          />
          <View style={styles.dateSheet}>
            <View style={styles.dateHandle} />
            <View style={styles.dateSheetHead}>
              <Text style={styles.dateSheetTitle}>Data da visita</Text>
              <Pressable onPress={() => setShowDatePicker(false)} hitSlop={10}>
                <Text style={styles.dateSheetDone}>Pronto</Text>
              </Pressable>
            </View>
            <DateWheelPicker value={visitDate} onChange={setVisitDate} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/** Uma sub-nota: ícone, rótulo em duas linhas e as estrelas. */
function SubRating({
  icon: Icon,
  label,
  value,
  onChange,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.subRow}>
      <Icon size={18} color={theme.accent.ink} />
      <Text style={styles.subLabel}>{label}</Text>
      <View style={{ flex: 1 }} />
      <RatingInput value={value} onChange={onChange} size={36} />
    </View>
  );
}

const styles = styled((t) => ({
  topSpacer: {
    width: 28,
  },
  // Folha de data: sobe de baixo e ocupa pouco mais de um terço da tela.
  dateBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: t.overlay.scrim,
  },
  dateSheet: {
    height: '38%',
    minHeight: 300,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: t.bg.canvas,
  },
  dateHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.md,
    backgroundColor: t.border.strong,
  },
  dateSheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  dateSheetTitle: {
    ...typography.bodyLg,
    fontSize: 17,
    color: t.text.primary,
  },
  dateSheetDone: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.accent.ink,
  },

  // A barra encostava nas margens: 12pt na lateral e 4pt no topo. Agora
  // usa a margem de tela do §5 (20pt) e respiro vertical de verdade.
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: t.bg.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: t.border.subtle,
  },
  topIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    // Compensa a caixa de 40pt para o ícone alinhar com a margem do texto
    // abaixo, em vez de parecer recuado.
    marginLeft: -10,
  },
  topTitle: {
    flex: 1,
    ...typography.bodyLg,
    fontSize: 17,
    lineHeight: 22,
    color: t.accent.ink,
    textAlign: 'center',
  },
  card: {
    backgroundColor: t.bg.surface,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  cardTitle: {
    ...typography.bodyLg,
    fontSize: 17,
    color: t.text.primary,
  },
  cardTitleSpaced: {
    marginBottom: spacing.lg,
  },
  cardHint: {
    ...typography.caption,
    color: t.text.muted,
  },
  cardDivider: {
    height: 1,
    marginVertical: spacing.lg,
    backgroundColor: t.border.subtle,
  },
  overline: {
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 1,
    color: t.text.secondary,
  },
  overlineCenter: {
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 1.2,
    textAlign: 'center',
    color: t.text.secondary,
  },
  overallStars: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  subLabel: {
    ...typography.bodyLg,
    fontSize: 15,
    fontWeight: '400',
    color: t.text.primary,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dateIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle ?? t.bg.surfaceAlt,
  },
  dateValue: {
    ...typography.bodyLg,
    fontSize: 16,
    fontWeight: '400',
    color: t.text.primary,
    marginTop: 2,
  },
  ghostBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: t.bg.surfaceAlt,
  },
  ghostBtnText: {
    ...typography.body,
    fontWeight: '400',
    color: t.text.primary,
  },
  priceUnit: {
    ...typography.body,
    color: t.text.secondary,
  },
  priceBand: {
    ...typography.caption,
    color: t.text.muted,
    marginLeft: 'auto',
  },
  bottomBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: t.bg.surface,
    borderTopWidth: 0.5,
    borderTopColor: t.border.subtle,
  },
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: t.accent.ink,
  },
  publishText: {
    ...typography.bodyLg,
    fontSize: 16,
    fontWeight: '400',
    color: t.text.onAccent,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  userName: {
    ...typography.h3,
    color: t.text.primary,
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  placeCardInfo: {
    flex: 1,
  },
  placeCardName: {
    ...typography.h3,
    color: t.text.primary,
  },
  placeCardMeta: {
    ...typography.caption,
    color: t.text.secondary,
    marginTop: 2,
  },
  placeCardImage: {
    width: 72,
    height: 72,
    borderRadius: radius.sm,
    backgroundColor: t.bg.surfaceAlt,
  },
  section: {
    marginTop: spacing.xl,
  },
  label: {
    ...typography.micro,
    color: t.text.muted,
    marginBottom: spacing.sm,
  },
  amenityChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: t.accent.ink,
  },
  amenityChipActive: {
    backgroundColor: t.accent.ink,
  },
  amenityChipText: {
    ...typography.body,
    fontWeight: '400',
    color: t.accent.ink,
  },
  amenityChipTextActive: {
    color: t.text.onAccent,
  },
  ratingsBox: {
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  ratingDivider: {
    height: 1,
    backgroundColor: t.border.subtle,
    marginVertical: 2,
  },
  linkInput: {
    ...typography.bodyLg,
    color: t.text.primary,
    borderWidth: 1,
    borderColor: t.border.subtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
  linkInputError: {
    borderColor: t.status.error,
  },
  linkHint: {
    ...typography.caption,
    color: t.text.muted,
    marginTop: spacing.sm,
  },
  linkError: {
    ...typography.caption,
    color: t.status.error,
    marginTop: spacing.sm,
  },
  textArea: {
    ...typography.body,
    color: t.text.primary,
    minHeight: 140,
    padding: spacing.md,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    textAlignVertical: 'top',
  },
  helpText: {
    ...typography.caption,
    color: t.text.muted,
    marginTop: 4,
    textAlign: 'right',
  },
  priceInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  currencyPrefix: {
    ...typography.body,
    color: t.text.secondary,
    fontWeight: '400',
  },
  priceInput: {
    ...typography.body,
    color: t.text.primary,
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
  },
  dateTrigger: {
    backgroundColor: t.bg.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  dateTriggerText: {
    ...typography.body,
    color: t.text.primary,
    fontWeight: '400',
  },
  photosRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  photo: {
    width: 88,
    height: 88,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.overlay.scrim,
  },
  addPhoto: {
    width: 88,
    height: 88,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: t.accent.ink,
    backgroundColor: t.accent.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    ...typography.caption,
    color: t.accent.ink,
    fontSize: 11,
    fontWeight: '400',
  },
  placeOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  placeOptionActive: {
    backgroundColor: t.text.primary,
    borderColor: t.text.primary,
  },
  placeOptionText: {
    ...typography.body,
    color: t.text.primary,
  },
  placeOptionTextActive: {
    color: t.bg.surface,
  },
}));
