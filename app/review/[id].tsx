import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  View,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { PlaceImage, RestaurantImage } from '@/components/RestaurantImage';
import { RatingStars } from '@/components/RatingStars';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  CameraIcon,
  ChevronLeftIcon,
  ForkKnifeIcon,
  GlassIcon,
  HeartIcon,
  HeartFilledIcon,
  PlateIcon,
  ArrowLeftIcon,
  ChevronRightIcon,
  EditIcon,
  DotsIcon,
  ShareIcon,
  SofaIcon,
  StarIcon,
} from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { getReviewById } from '@/data/reviews';
import { getUserById } from '@/data/users';
import { getPlaceById } from '@/data/places';
import { badges as badgeCatalog } from '@/data/badges';
import { categoryLabel, cuisineLabel, formatCurrency } from '@/utils/format';
import { placesService, profileService, reviewsService } from '@/api';
import { visitLabel, visitMap } from '@/utils/visits';
import { NomaButton, NomaIconButton, PressableScale } from '@/design-system';
import { ReviewStory } from '@/components/story/ReviewStory';
import { StoryStage, useStoryShare } from '@/components/story/StoryStage';
import { useApiData } from '@/api/useApiData';
import { ScreenLoader } from '@/components/ScreenLoader';
import { Companion, Place, PlaceCategory, Review } from '@/types';
import { useToast } from '@/store/ToastContext';
import { showContentMenu } from '@/features/moderation/contentMenu';

/** Só o domínio do link — o caminho de um vídeo não informa nada. */
function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return 'tiktok.com';
  }
}

const SCREEN_WIDTH = Dimensions.get('window').width;
const GUTTER = spacing.md;
/** Largura útil de um card — a galeria pagina exatamente nesta medida. */
const CARD_WIDTH = SCREEN_WIDTH - GUTTER * 2;
const HERO_HEIGHT = Math.round(CARD_WIDTH * 0.78);
const THUMB_SIZE = Math.round((CARD_WIDTH - spacing.sm * 3) / 4);

/** Nota no formato do layout ("4.8"). */
const score = (value: number) => value.toFixed(1);

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "18 de outubro de 2026" — a data por extenso que o layout usa. */
function fullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

/** "Há 2 dias" — a forma longa que o layout usa, diferente de `relativeDate`. */
function longAgo(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return 'Hoje';
  if (days === 1) return 'Há 1 dia';
  if (days < 30) return `Há ${days} dias`;
  const months = Math.floor(days / 30);
  if (months < 12) return `Há ${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(days / 365);
  return `Há ${years} ${years === 1 ? 'ano' : 'anos'}`;
}

const CATEGORY_ICON: Record<PlaceCategory, typeof ForkKnifeIcon> = {
  restaurant: ForkKnifeIcon,
  bar: GlassIcon,
  cafe: PlateIcon,
  bakery: PlateIcon,
  rooftop: GlassIcon,
  wine_bar: GlassIcon,
  speakeasy: GlassIcon,
};

/**
 * As imagens da capa.
 *
 * Regra do produto: as fotos de quem avaliou vêm primeiro — são o testemunho
 * da visita. Sem nenhuma foto na review, a capa é a do restaurante, pelo
 * `RestaurantImage`, que por sua vez cai no fallback da marca se o lugar
 * também não tiver foto. Em nenhum caminho a tela fica com um retângulo vazio.
 */
function useHeroImages(review: Review, place: Place) {
  return useMemo(() => {
    const own = (review.photos ?? []).map((p) => p.uri).filter(Boolean);
    return { uris: own, fromReview: own.length > 0, place };
  }, [review.photos, place]);
}

export default function ReviewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const story = useStoryShare();
  const { reviews, user: me, toggleLike } = useApp();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [following, setFollowing] = useState(false);

  const localReview = useMemo(
    () => reviews.find((r) => r.id === id) ?? getReviewById(id ?? ''),
    [reviews, id],
  );
  const { data: review, loading, refetch, initialLoading: reviewLoading } = useApiData(
    () => reviewsService.detail(id ?? ''),
    localReview,
    [id],
  );

  // Ao voltar da edição, relê o review para não mostrar os valores antigos.
  const mounted = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!mounted.current) {
        mounted.current = true;
        return;
      }
      refetch();
    }, [refetch]),
  );

  const placeId = review?.placeId ?? '';
  const { data: placeReviews } = useApiData(
    () => (placeId ? placesService.reviews(placeId, 1, 50).then((r) => r.data) : Promise.resolve([])),
    [],
    [placeId],
  );
  const visit = useMemo(() => visitMap(placeReviews).get(id ?? ''), [placeReviews, id]);

  const user = review ? review.user ?? getUserById(review.userId) : undefined;
  const place = review ? review.place ?? getPlaceById(review.placeId) : undefined;

  if (reviewLoading) {
    return (
      <View style={styles.container}>
        <View style={{ height: insets.top }} />
        <ScreenHeader showBack title="Avaliação" />
        <ScreenLoader />
      </View>
    );
  }

  if (!review || !user || !place) {
    return (
      <View style={styles.container}>
        <View style={{ height: insets.top }} />
        <ScreenHeader showBack title="Avaliação" />
        {loading ? (
          <ActivityIndicator style={{ marginTop: spacing['4xl'] }} color={theme.accent.ink} />
        ) : (
          <EmptyState
            icon={<StarIcon size={26} color={theme.text.muted} />}
            title="Review não encontrado"
            text="Ele pode ter sido removido pelo autor."
          />
        )}
      </View>
    );
  }

  return (
    <ReviewDetail
      review={review}
      place={place}
      author={user}
      visit={visit}
      meId={me.id}
      photoIndex={photoIndex}
      onPhotoIndex={setPhotoIndex}
      following={following}
      onFollowing={setFollowing}
      story={story}
      insets={insets}
      toggleLike={toggleLike}
    />
  );
}

/**
 * Separado do carregamento para o corpo da tela poder assumir que review,
 * lugar e autor existem — sem `?.` em cada linha do layout.
 */
function ReviewDetail({
  review,
  place,
  author,
  visit,
  meId,
  photoIndex,
  onPhotoIndex,
  following,
  onFollowing,
  story,
  insets,
  toggleLike,
}: {
  review: Review;
  place: Place;
  author: ReturnType<typeof getUserById> & {};
  visit?: { number: number; total: number };
  meId: string;
  photoIndex: number;
  onPhotoIndex: (i: number) => void;
  following: boolean;
  onFollowing: (v: boolean) => void;
  story: ReturnType<typeof useStoryShare>;
  insets: { top: number; bottom: number };
  toggleLike: (reviewId: string, liked?: boolean) => void;
}) {
  const hero = useHeroImages(review, place);
  const total = Math.max(hero.uris.length, 1);
  const companions = review.companions ?? [];
  const photos = (review.photos ?? []).map((ph) => ph.uri).filter(Boolean);

  /*
   * Curtida otimista, sobreposta ao que veio do servidor.
   *
   * `toggleLike` do store atualiza `state.reviews`, mas esta tela não lê de
   * lá: ela lê o objeto que `reviewsService.detail` devolveu. O resultado era
   * um coração que só mudava depois de sair e voltar — a escrita acontecia,
   * só não aparecia.
   *
   * A sobreposição é descartada quando a tela passa a mostrar outra
   * avaliação; enquanto for a mesma, ela vence o servidor, porque representa
   * o toque que a pessoa acabou de dar.
   */
  const [likeOverlay, setLikeOverlay] = useState<{ liked: boolean; likes: number } | null>(null);
  useEffect(() => setLikeOverlay(null), [review.id]);

  const liked = likeOverlay?.liked ?? review.likedByMe ?? false;
  const likes = likeOverlay?.likes ?? review.likes;

  const onToggleLike = () => {
    const next = !liked;
    setLikeOverlay({ liked: next, likes: Math.max(0, likes + (next ? 1 : -1)) });
    toggleLike(review.id, liked);
  };
  const CategoryIcon = CATEGORY_ICON[place.category] ?? ForkKnifeIcon;
  const isMe = author.id === meId;
  const toast = useToast();

  const badge = author.badges?.[0] ? badgeCatalog[author.badges[0]] : undefined;

  const follow = async () => {
    const next = !following;
    onFollowing(next);
    try {
      await (next ? profileService.follow(author.id) : profileService.unfollow(author.id));
    } catch {
      onFollowing(!next);
    }
  };

  return (
    <View style={styles.container}>
      {/* Chrome de vidro, como na capa da categoria e na página do lugar:
          flutua sobre o conteúdo em vez de ocupar uma barra própria. */}
      <View style={[styles.topChrome, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <NomaIconButton
          variant="glass"
          icon={(c, sz) => <ArrowLeftIcon size={sz} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <View style={styles.topRight}>
          {isMe && (
            <NomaIconButton
              variant="glass"
              icon={(c, sz) => <EditIcon size={sz} color={c} />}
              onPress={() =>
                router.push({ pathname: '/review/new', params: { reviewId: review.id } })
              }
              accessibilityLabel="Editar avaliação"
            />
          )}
          <NomaIconButton
            variant="glass"
            icon={(c, sz) => <ShareIcon size={sz} color={c} />}
            onPress={() => story.share(`noma-review-${review.id}.png`)}
            disabled={story.sharing}
            accessibilityLabel="Compartilhar avaliação nos stories"
          />
          {/* Denunciar e bloquear: exigidos pela diretriz 1.2 da App Store
              para conteúdo de outra pessoa. Na própria avaliação não há o
              que denunciar. */}
          {!isMe && (
            <NomaIconButton
              variant="glass"
              icon={(c, sz) => <DotsIcon size={sz} color={c} />}
              onPress={() =>
                showContentMenu({
                  kind: 'review',
                  id: review.id,
                  label: place.name,
                  author: { id: author.id, username: author.username },
                  onBlocked: () => router.back(),
                  notify: { success: toast.showSuccess, error: toast.showError },
                })
              }
              accessibilityLabel="Mais opções"
            />
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 96 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ---------------- quem avaliou ---------------- */}
        <View style={styles.authorRow}>
          <Pressable onPress={() => router.push(`/user/${author.id}`)}>
            <Avatar uri={author.avatar} size={52} bordered />
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.authorName} numberOfLines={1}>{author.username}</Text>
            <Text style={styles.authorDate}>{fullDate(review.createdAt)}</Text>
          </View>
          <RatingStars value={review.overallRating} size={22} showNumber={false} />
        </View>

        {/* ---------------- o lugar ---------------- */}
        <Pressable
          onPress={() => router.push(`/place/${place.id}`)}
          style={({ pressed }) => [styles.placeCard, { opacity: pressed ? 0.9 : 1 }]}
        >
          <PlaceImage place={place} style={styles.placeThumb} borderRadius={14} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.placeName} numberOfLines={1}>{place.name}</Text>
            <Text style={styles.placeMeta} numberOfLines={1}>
              {cuisineLabel(place.cuisine[0]) || categoryLabel(place.category)} · {place.neighborhood}
            </Text>
          </View>
        </Pressable>

        {/* ---------------- notas, sem ícones ---------------- */}
        <View style={styles.scoreRow}>
          {[
            { label: 'Comida', value: review.foodRating },
            { label: 'Serviço', value: review.serviceRating },
            { label: 'Ambiente', value: review.atmosphereRating },
          ].map((item) => (
            <View key={item.label} style={styles.scoreBox}>
              <Text style={styles.scoreValue}>{score(item.value).replace('.', ',')}</Text>
              <Text style={styles.scoreLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* ---------------- texto ---------------- */}
        {review.reviewText.length > 0 &&
          review.reviewText
            .split(/\n{2,}/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean)
            .map((paragraph, i) => (
              <Text key={i} style={[styles.body, i > 0 && { marginTop: spacing.md }]}>
                {paragraph}
              </Text>
            ))}

        {/* ---------------- vídeo ---------------- */}
        {!!review.tiktokUrl && (
          <PressableScale
            onPress={() => Linking.openURL(review.tiktokUrl!).catch(() => undefined)}
            accessibilityRole="link"
            accessibilityLabel="Ver o vídeo desta avaliação no TikTok"
            style={styles.tiktokCard}
          >
            <View style={styles.tiktokIcon}>
              <Text style={styles.tiktokGlyph}>▶</Text>
            </View>
            <View style={styles.tiktokText}>
              <Text style={styles.tiktokTitle}>Ver no TikTok</Text>
              <Text style={styles.tiktokHint} numberOfLines={1}>
                {/* O domínio, não a URL inteira: o caminho de um vídeo do
                    TikTok é um número de 19 dígitos que não diz nada. */}
                {hostOf(review.tiktokUrl)}
              </Text>
            </View>
            <ChevronRightIcon size={18} color={styles.tiktokHint.color} />
          </PressableScale>
        )}

        {/* ---------------- fotos da visita ---------------- */}
        {photos.length > 0 && (
          <View style={styles.photoRow}>
            {photos.map((uri, i) => (
              <Image key={`${uri}-${i}`} source={{ uri }} style={styles.photo} contentFit="cover" />
            ))}
          </View>
        )}

        {/* ---------------- companhia ---------------- */}
        {companions.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Com quem eu fui</Text>
            <View style={styles.companionList}>
              {companions.map((c, i) => (
                <CompanionRow key={`${c.name}-${i}`} companion={c} />
              ))}
            </View>
          </>
        )}

        {/* ---------------- curtidas ---------------- */}
        <Pressable
          onPress={onToggleLike}
          style={({ pressed }) => [styles.likesRow, { opacity: pressed ? 0.7 : 1 }]}
          accessibilityLabel={liked ? 'Remover curtida' : 'Curtir'}
        >
          {liked ? (
            <HeartFilledIcon size={20} color={theme.accent.ink} />
          ) : (
            <HeartIcon size={20} color={theme.accent.ink} />
          )}
          <Text style={styles.likesText}>
            {likes} {likes === 1 ? 'curtida' : 'curtidas'}
          </Text>
        </Pressable>
      </ScrollView>

      {/* ---------------- barra inferior ---------------- */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom || spacing.md }]}>
        {/* Os dois destinos que a avaliação aponta: quem escreveu e onde
            foi. Salvar saiu — é ação do lugar, e a página dele tem a sua. */}
        <NomaButton
          label="Ver perfil"
          variant="secondary"
          onPress={() => router.push(`/user/${author.id}`)}
          style={{ flex: 1 }}
        />
        <NomaButton
          label="Ver lugar"
          onPress={() => router.push(`/place/${place.id}`)}
          style={{ flex: 1 }}
        />
      </View>

      <StoryStage innerRef={story.ref}>
        <ReviewStory review={review} place={place} author={author} />
      </StoryStage>
    </View>
  );
}


/**
 * Um acompanhante da visita. `Companion` guarda só nome e, quando a pessoa está
 * na noma, o id — então o avatar e o @ vêm do usuário, com o nome como queda.
 */
function CompanionRow({ companion }: { companion: Companion }) {
  const friend = companion.id ? getUserById(companion.id) : undefined;
  return (
    <View style={styles.companionRow}>
      <Avatar uri={friend?.avatar} size={36} />
      <Text style={styles.companionName} numberOfLines={1}>
        {friend?.username ?? companion.name}
      </Text>
    </View>
  );
}

const styles = styled((t) => ({
  // ---- cabeçalho da avaliação ----
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  authorDate: {
    ...typography.body,
    fontSize: 13,
    marginTop: 2,
    color: t.text.muted,
  },
  // ---- o lugar ----
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 16,
    marginTop: spacing.lg,
    backgroundColor: t.bg.surfaceAlt,
  },
  placeThumb: {
    width: 62,
    height: 62,
    borderRadius: 14,
    backgroundColor: t.bg.surfaceAlt,
  },
  placeMeta: {
    ...typography.body,
    fontSize: 14,
    marginTop: 2,
    color: t.text.secondary,
  },
  // ---- notas, sem ícones ----
  scoreRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  scoreBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.lg,
    borderRadius: 14,
    backgroundColor: t.bg.surfaceAlt,
  },
  scoreLabel: {
    ...typography.body,
    fontSize: 13,
    color: t.text.secondary,
  },
  // ---- fotos ----
  photoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  photo: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 16,
    backgroundColor: t.bg.surfaceAlt,
  },
  // ---- companhia ----
  companionList: {
    gap: spacing.sm,
  },
  companionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: 14,
    backgroundColor: t.bg.surfaceAlt,
  },
  companionName: {
    ...typography.bodyLg,
    fontSize: 15,
    flex: 1,
    minWidth: 0,
    color: t.text.primary,
  },
  // ---- curtidas ----
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
  },
  tiktokCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  tiktokIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle,
  },
  tiktokGlyph: {
    fontSize: 16,
    color: t.accent.ink,
  },
  tiktokText: {
    flex: 1,
    minWidth: 0,
  },
  tiktokTitle: {
    ...typography.bodyLg,
    color: t.text.primary,
  },
  tiktokHint: {
    ...typography.caption,
    color: t.text.muted,
  },
  likesText: {
    ...typography.bodyLg,
    fontSize: 15,
    color: t.accent.ink,
  },
  container: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  scroll: {
    paddingHorizontal: layout.screenPaddingH,
    paddingBottom: spacing['4xl'],
  },

  // ---------------- barra superior ----------------

  // ---------------- capa ----------------
  hero: {
    width: CARD_WIDTH,
    height: HERO_HEIGHT,
    marginHorizontal: GUTTER,
    marginTop: spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
  },
  heroImg: {
    width: CARD_WIDTH,
    height: HERO_HEIGHT,
  },
  heroScrim: {
    ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const),
  },
  heroTag: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: t.accent.ink,
  },
  heroTagText: {
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 0.6,
    color: t.bg.surface,
    textTransform: 'none',
  },
  heroCount: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: t.overlay.scrim,
  },
  heroCountText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '400',
    color: t.bg.surface,
  },
  heroFoot: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
  },
  heroTitle: {
    ...typography.h2,
    fontSize: 22,
    color: t.text.onAccent,
  },
  heroSub: {
    ...typography.body,
    color: t.onPhoto.textMuted,
    marginTop: 2,
  },

  thumbs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: GUTTER,
    marginTop: spacing.sm,
  },
  thumb: {
    width: THUMB_SIZE,
    height: Math.round(THUMB_SIZE * 0.78),
    borderRadius: 10,
    backgroundColor: t.bg.surfaceAlt,
  },
  thumbActive: {
    borderWidth: 2,
    borderColor: t.accent.ink,
  },

  // ---------------- cards ----------------
  card: {
    backgroundColor: t.bg.surface,
    marginHorizontal: GUTTER,
    marginTop: spacing.md,
    borderRadius: 16,
    padding: spacing.lg,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  overline: {
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 1.1,
    color: t.text.muted,
    marginBottom: 6,
  },
  placeName: {
    ...typography.h2,
    fontSize: 23,
    color: t.text.primary,
  },
  sectionTitle: {
    ...typography.h2,
    fontSize: 21,
    color: t.text.primary,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle ?? t.bg.surfaceAlt,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: t.bg.surfaceAlt,
  },
  innerLabel: {
    ...typography.micro,
    fontSize: 10,
    letterSpacing: 0.9,
    color: t.text.secondary,
  },
  innerValueWrap: {
    alignItems: 'flex-end',
  },
  innerValue: {
    ...typography.cardTitle,
    fontSize: 19,
    color: t.text.primary,
  },
  innerUnit: {
    ...typography.caption,
    color: t.text.muted,
  },

  // ---------------- autor ----------------
  authorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  authorName: {
    ...typography.cardTitle,
    fontSize: 17,
    color: t.text.primary,
  },
  badgePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
    backgroundColor: t.accent.subtle ?? t.bg.surfaceAlt,
  },
  badgeText: {
    ...typography.micro,
    fontSize: 9,
    letterSpacing: 0.8,
    color: t.accent.ink,
  },
  authorMeta: {
    ...typography.caption,
    color: t.text.muted,
    marginTop: 4,
  },
  followBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: t.accent.ink,
  },
  followBtnOn: {
    backgroundColor: t.bg.surfaceAlt,
  },
  followText: {
    ...typography.body,
    fontWeight: '400',
    color: t.bg.surface,
  },
  followTextOn: {
    color: t.text.secondary,
  },

  // ---------------- notas ----------------
  overallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: t.accent.ink,
  },
  overallValue: {
    ...typography.cardTitle,
    fontSize: 19,
    color: t.text.onAccent,
  },
  overallMax: {
    ...typography.caption,
    fontSize: 11,
    color: t.onPhoto.textMuted,
  },
  scoreList: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  scoreHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreValue: {
    ...typography.bodyLg,
    fontSize: 22,
    lineHeight: 27,
    color: t.accent.ink,
  },
  scoreMax: {
    ...typography.caption,
    fontSize: 11,
    color: t.text.muted,
    marginLeft: 2,
  },
  scoreTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: t.bg.surfaceAlt,
    overflow: 'hidden',
  },
  scoreFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: t.accent.ink,
  },

  body: {
    ...typography.bodyLg,
    fontSize: 15,
    lineHeight: 24,
    color: t.text.secondary,
    marginTop: spacing.sm,
  },

  // ---------------- companhia ----------------
  stack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackItem: {
    borderRadius: 999,
  },
  companionMeta: {
    ...typography.caption,
    color: t.text.muted,
    marginTop: 1,
  },
  ghostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: t.bg.surface,
  },
  ghostBtnText: {
    ...typography.caption,
    fontWeight: '400',
    color: t.text.primary,
  },

  // ---------------- barra inferior ----------------
  topRight: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  topChrome: {
    position: 'absolute',
    top: 0,
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: t.bg.surface,
    borderTopWidth: 0.5,
    borderTopColor: t.border.subtle,
  },
}));
