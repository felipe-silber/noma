/**
 * Os 4 layouts de story do Instagram (`docs/05-stories-instagram.md`).
 *
 * Montados em 360×640 e exportados em 3× (1080×1920). Zonas seguras: ~83pt
 * livres no topo (nome do perfil do Instagram) e embaixo (campo de resposta);
 * a marca fica no rodapé com espaço acima para a figurinha de link.
 *
 * O vidro aqui é só degradê translúcido: a captura é offscreen e o blur
 * nativo nem sempre entra no PNG.
 */
import React from 'react';
import { Image as RNImage, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Place, PlaceCategory, Review, User } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { colors, fonts, story } from '@/theme';
import { BiteMark, Icon, ListCover, Stars, Wordmark, formatDate, formatScore } from '@/ui';

export const STORY_W = 360;
export const STORY_H = 640;

const sub = (p: Place, withPrice?: number) =>
  [
    p.neighborhood || null,
    withPrice ? `R$ ${Math.round(withPrice)} por pessoa` : p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null,
  ]
    .filter(Boolean)
    .join(' · ');

/** Ícone da categoria, para a arte do lugar quando ele não tem foto. */
const CATEGORY_ICON: Record<PlaceCategory, 'cloche' | 'wine' | 'coffee'> = {
  restaurant: 'cloche',
  bar: 'wine',
  wine_bar: 'wine',
  speakeasy: 'wine',
  rooftop: 'wine',
  cafe: 'coffee',
  bakery: 'coffee',
};

/**
 * A foto a usar para um lugar num story: a da avaliação primeiro, depois a capa
 * própria do lugar. Nunca a foto do Google: ela é conteúdo de terceiro e os
 * termos da Places API não permitem reutilizá-la fora do app (um story é uma
 * imagem exportada para o Instagram). Sem nenhuma das duas, devolve `null` e
 * quem chama desenha `PlaceArt`.
 */
export function storyPhotoFor(review: Review, place: Place): string | null {
  return review.photos?.[0]?.uri || (place.coverImageSource !== 'fallback' && place.coverImage ? place.coverImage : null);
}

/**
 * Arte do lugar sem foto: o degradê bordô da marca, o "o" mordido saindo pelo
 * canto e o ícone da categoria. É a mesma linguagem da imagem padrão do app, e
 * ocupa o espaço da foto (tela cheia ou miniatura), sem texto.
 */
function PlaceArt({ place, style, compact }: { place: Place; style: ViewStyle; compact?: boolean }) {
  const iconName = CATEGORY_ICON[place.category] ?? 'cloche';
  return (
    <View style={[style, { overflow: 'hidden', backgroundColor: colors.brand }]}>
      <LinearGradient
        colors={['#7A2236', '#5D1223', '#330C17']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,236,228,0.16)', 'rgba(255,236,228,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.7 }}
        style={StyleSheet.absoluteFill}
      />
      <BiteMark
        size={compact ? 90 : 520}
        color="rgba(246,239,232,0.10)"
        strokeWidth={10}
        style={compact ? { position: 'absolute', right: -30, bottom: -30 } : { position: 'absolute', right: -180, bottom: -150 }}
      />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: compact ? 'center' : 'flex-start' }]}>
        <View
          style={[
            {
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.08)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.22)',
            },
            compact
              ? { width: 36, height: 36, borderRadius: 18 }
              : { width: 132, height: 132, borderRadius: 66, marginTop: 96 },
          ]}
        >
          <Icon name={iconName} size={compact ? 18 : 58} color="rgba(246,239,232,0.92)" />
        </View>
      </View>
    </View>
  );
}

function Photo({ uri, style }: { uri?: string | null; style: ViewStyle }) {
  return uri ? (
    <RNImage source={{ uri }} style={[style as object, { backgroundColor: colors.photo }]} resizeMode="cover" />
  ) : (
    <View style={[style, { backgroundColor: colors.brandLight }]} />
  );
}

/** Vidro "renderizado como imagem": degradê translúcido + borda + brilho. */
function StoryGlass({
  children,
  style,
  tone,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  tone: 'brand' | 'light';
}) {
  return (
    <View style={[styles.glass, style]}>
      <LinearGradient
        colors={
tone === 'brand' ? story.glassBrand : story.glassLight
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={story.sheen}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 0.45 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, styles.glassEdge, tone === 'light' && styles.glassEdgeLight]} />
      {children}
    </View>
  );
}

function Footer({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <View style={styles.footer}>
      <Wordmark width={62} color={dark ? colors.white : colors.brand} />
      <View style={[styles.seal, dark ? styles.sealLight : styles.sealBrand]}>
        <Text style={[styles.sealText, { color: dark ? colors.brand : colors.cream }]}>{label}</Text>
      </View>
    </View>
  );
}

/* ── Story-Avaliacao-Foto ─────────────────────────────────────────────── */

export function StoryReviewPhoto({ review, place, author }: { review: Review; place: Place; author: User }) {
  const photo = storyPhotoFor(review, place);
  return (
    <View style={styles.canvas}>
      {photo ? <Photo uri={photo} style={styles.fullBleed} /> : <PlaceArt place={place} style={styles.fullBleed} />}
      <LinearGradient
        colors={story.photoVeil}
        locations={[0, 0.3, 0.6, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.authorRow}>
        <Photo uri={author.avatar} style={styles.avatarRing} />
        <View>
          <Text style={styles.handleLight}>@{author.username}</Text>
          <Text style={styles.metaLight}>avaliou em {formatDate(review.visitDate || review.createdAt)}</Text>
        </View>
      </View>
      <StoryGlass tone="brand" style={styles.photoCard}>
        <View style={styles.photoCardTop}>
          <View style={styles.flex1}>
            <Text style={styles.cardNameLight} numberOfLines={2}>
              {place.name}
            </Text>
            <Text style={styles.cardSubLight}>{sub(place)}</Text>
          </View>
          <Text style={styles.cardScoreLight}>{formatScore(review.overallRating)}</Text>
        </View>
        <Stars value={review.overallRating} size={15} gap={9} color={colors.white} off={colors.starOffOnPhoto} />
        <View style={styles.hr} />
        {review.reviewText ? (
          <Text style={styles.quoteLight} numberOfLines={3}>
            “{review.reviewText}”
          </Text>
        ) : null}
        <View style={styles.subsRow}>
          {(
            [
              ['Comida', review.foodRating],
              ['Serviço', review.serviceRating],
              ['Ambiente', review.atmosphereRating],
            ] as const
          ).map(([label, v]) => (
            <View key={label} style={styles.flex1}>
              <Text style={styles.subLabelLight}>{label}</Text>
              <Stars value={v} size={8} gap={3} color={colors.white} off={colors.starOffOnPhoto} />
            </View>
          ))}
        </View>
      </StoryGlass>
      <Footer label="Avaliado no noma" dark />
    </View>
  );
}

/* ── Story-Avaliacao-Texto ────────────────────────────────────────────── */

export function StoryReviewText({ review, place, author }: { review: Review; place: Place; author: User }) {
  const companions = review.companions ?? [];
  const meta =
    companions.length > 0
      ? `foi com ${companions
          .slice(0, 2)
          .map((c) => c.name.split(' ')[0])
          .join(' e ')}${companions.length > 2 ? ` +${companions.length - 2}` : ''}`
      : `avaliou em ${formatDate(review.visitDate || review.createdAt)}`;
  const quote = (review.reviewText || '').split(/(?<=[.!?])\s/)[0] || review.reviewText;
  const photo = storyPhotoFor(review, place);
  return (
    <View style={[styles.canvas, { backgroundColor: colors.cream }]}>
      <BiteMark size={260} color={colors.haloMark} strokeWidth={22} style={styles.cornerMark} />
      <View style={styles.authorRow}>
        <Photo uri={author.avatar} style={styles.avatar} />
        <View>
          <Text style={styles.handle}>@{author.username}</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
      </View>
      <Text style={styles.quoteMark}>“</Text>
      <Text style={styles.bigQuote} numberOfLines={5}>
        {quote || place.name}
      </Text>
      <View style={styles.textStars}>
        <Stars value={review.overallRating} size={15} gap={7} />
        <Text style={styles.textScore}>{formatScore(review.overallRating)}</Text>
      </View>
      <StoryGlass tone="light" style={styles.placeCard}>
        {photo ? (
          <Photo uri={photo} style={styles.placeThumb} />
        ) : (
          <PlaceArt place={place} style={styles.placeThumb} compact />
        )}
        <View style={styles.flex1}>
          <Text style={styles.placeName} numberOfLines={2}>
            {place.name}
          </Text>
          <Text style={styles.placeSub}>{sub(place, review.pricePerPerson)}</Text>
        </View>
      </StoryGlass>
      <Footer label="Avaliado no noma" />
    </View>
  );
}

/* ── Story-Lista-Ranking ──────────────────────────────────────────────── */

export function StoryListRanking({
  title,
  author,
  places,
  ranked,
}: {
  title: string;
  author?: User;
  places: Place[];
  ranked: boolean;
}) {
  const top = places.slice(0, 5);
  return (
    <View style={[styles.canvas, { backgroundColor: colors.brandDeep }]}>
      <BiteMark size={290} color={colors.brandRing} strokeWidth={16} style={styles.cornerMarkDark} />
      <View style={styles.rankHead}>
        <StoryGlass tone="brand" style={styles.rankPill}>
          <Icon name="listRanked" size={10} color={colors.white} strokeWidth={2.4} />
          <Text style={styles.rankPillText}>
            {ranked ? `TOP ${top.length} · LISTA RANQUEADA` : `${places.length} LUGARES · LISTA`}
          </Text>
        </StoryGlass>
        <Text style={styles.rankTitle} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.rankBy}>
          {author ? `por @${author.username} · ` : ''}
          {places.length} {places.length === 1 ? 'lugar' : 'lugares'}
        </Text>
      </View>
      <StoryGlass tone="brand" style={styles.rankCard}>
        {top.map((p, i) => (
          <View key={p.id} style={[styles.rankRow, i > 0 && styles.rankDivider]}>
            {ranked ? <Text style={styles.rankN}>{i + 1}</Text> : null}
            <Photo uri={p.coverImageSource !== 'fallback' ? p.coverImage : null} style={styles.rankThumb} />
            <View style={styles.flex1}>
              <Text style={styles.rankName} numberOfLines={1}>
                {p.name}
              </Text>
              <Text style={styles.rankSub} numberOfLines={1}>
                {[p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null, p.neighborhood].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <Text style={styles.rankScore}>{formatScore(p.averageOverallRating || p.rating)}</Text>
          </View>
        ))}
      </StoryGlass>
      <Footer label="Lista no noma" dark />
    </View>
  );
}

/* ── Story-Lista-Capa ─────────────────────────────────────────────────── */

export function StoryListCover({
  title,
  description,
  author,
  places,
  saves,
  cover,
}: {
  title: string;
  description?: string;
  author?: User;
  places: Place[];
  saves: number;
  cover?: string | null;
}) {
  return (
    <View style={[styles.canvas, { backgroundColor: colors.cream }]}>
      <View style={styles.collage}>
        {/* Capa escolhida (RN Image: entra na captura) ou a capa padrão. */}
        {cover ? (
          <RNImage source={{ uri: cover }} style={styles.fullBleed} resizeMode="cover" />
        ) : (
          <ListCover height={288} radius={0} style={styles.fullBleed} />
        )}
        {saves > 0 ? (
          <StoryGlass tone="brand" style={styles.savesPill}>
            <Icon name="bookmark" size={9} color={colors.white} strokeWidth={2.4} />
            <Text style={styles.savesText}>
              {saves} {saves === 1 ? 'pessoa salvou' : 'pessoas salvaram'}
            </Text>
          </StoryGlass>
        ) : null}
      </View>
      <StoryGlass tone="light" style={styles.coverCard}>
        <Text style={styles.coverLabel}>
          LISTA · {places.length} {places.length === 1 ? 'LUGAR' : 'LUGARES'}
        </Text>
        <Text style={styles.coverTitle} numberOfLines={3}>
          {title}
        </Text>
        {description ? (
          <Text style={styles.coverDesc} numberOfLines={2}>
            {description}
          </Text>
        ) : null}
        <View style={styles.tags}>
          {places.slice(0, 4).map((p) => (
            <View key={p.id} style={styles.tag}>
              <Text style={styles.tagText} numberOfLines={1}>
                {p.name}
              </Text>
            </View>
          ))}
        </View>
        {author ? (
          <Text style={styles.coverBy}>
            por <Text style={styles.coverByBold}>@{author.username}</Text>
          </Text>
        ) : null}
      </StoryGlass>
      <Footer label="Lista no noma" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  fullBleed: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  canvas: { width: STORY_W, height: STORY_H, overflow: 'hidden', backgroundColor: colors.brand },
  glass: { overflow: 'hidden', borderRadius: 20 },
  glassEdge: { borderRadius: 20, borderWidth: 0.7, borderColor: story.edge },
  glassEdgeLight: { borderColor: story.edgeLight },
  footer: {
    position: 'absolute',
    left: 32,
    right: 32,
    top: 568,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seal: { height: 22, paddingHorizontal: 10, borderRadius: 11, justifyContent: 'center' },
  sealLight: { backgroundColor: colors.cream },
  sealBrand: { backgroundColor: colors.brand },
  sealText: { fontFamily: fonts.bodySemi, fontSize: 9 },
  authorRow: { position: 'absolute', left: 32, top: 83, flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 30, height: 30, borderRadius: 15 },
  avatarRing: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: colors.white },
  handle: { fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 9.5, color: colors.inkMuted },
  handleLight: { fontFamily: fonts.bodySemi, fontSize: 11.5, color: colors.white },
  metaLight: { fontFamily: fonts.body, fontSize: 9.5, color: colors.onPhotoMuted },
  photoCard: { position: 'absolute', left: 24, right: 24, top: 310, padding: 21, gap: 10 },
  photoCardTop: { flexDirection: 'row', gap: 10 },
  cardNameLight: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 28, color: colors.white },
  cardSubLight: { fontFamily: fonts.body, fontSize: 10, color: colors.onPhotoMuted, marginTop: 2 },
  cardScoreLight: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 42, color: colors.white },
  hr: { height: 0.6, backgroundColor: story.hr, marginVertical: 2 },
  quoteLight: { fontFamily: fonts.headingItalic, fontSize: 13.5, lineHeight: 19, color: colors.white },
  subsRow: { flexDirection: 'row', gap: 8 },
  subLabelLight: { fontFamily: fonts.body, fontSize: 8.5, color: colors.onPhotoMuted, marginBottom: 3 },
  cornerMark: { position: 'absolute', right: -90, top: -115 },
  cornerMarkDark: { position: 'absolute', right: -95, top: -70 },
  quoteMark: { position: 'absolute', left: 32, top: 150, fontFamily: fonts.heading, fontSize: 64, color: colors.brand },
  bigQuote: {
    position: 'absolute',
    left: 32,
    right: 40,
    top: 222,
    fontFamily: fonts.headingMedium,
    fontSize: 26,
    lineHeight: 31,
    color: colors.ink,
  },
  textStars: { position: 'absolute', left: 32, top: 326, flexDirection: 'row', alignItems: 'center', gap: 10 },
  textScore: { fontFamily: fonts.heading, fontSize: 18, color: colors.brand },
  placeCard: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 430,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  placeThumb: { width: 66, height: 66, borderRadius: 14 },
  placeName: { fontFamily: fonts.heading, fontSize: 16, color: colors.ink },
  placeSub: { fontFamily: fonts.body, fontSize: 9.5, color: colors.inkMuted, marginTop: 2 },
  rankHead: { position: 'absolute', left: 32, right: 32, top: 83, gap: 8 },
  rankPill: {
    alignSelf: 'flex-start',
    height: 21,
    paddingHorizontal: 10,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rankPillText: { fontFamily: fonts.bodySemi, fontSize: 8.5, letterSpacing: 0.8, color: colors.white },
  rankTitle: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 42, color: colors.cream, letterSpacing: -0.6 },
  rankBy: { fontFamily: fonts.body, fontSize: 10, color: colors.onBrandMuted },
  rankCard: { position: 'absolute', left: 24, right: 24, top: 207, paddingHorizontal: 15, paddingVertical: 4 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 56 },
  rankDivider: { borderTopWidth: 0.6, borderTopColor: story.rowDivider },
  rankN: { width: 14, fontFamily: fonts.heading, fontSize: 20, color: colors.cream, textAlign: 'center' },
  rankThumb: { width: 41, height: 41, borderRadius: 10 },
  rankName: { fontFamily: fonts.bodySemi, fontSize: 12.5, color: colors.white },
  rankSub: { fontFamily: fonts.body, fontSize: 9, color: colors.onPhotoMuted, marginTop: 1 },
  rankScore: { fontFamily: fonts.heading, fontSize: 13, color: colors.white },
  collage: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 83,
    height: 288,
    borderRadius: 20,
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  tile: { width: 154.5, height: 142.5 },
  savesPill: {
    position: 'absolute',
    left: 13,
    top: 13,
    height: 21,
    paddingHorizontal: 10,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  savesText: { fontFamily: fonts.bodySemi, fontSize: 9.5, color: colors.white },
  coverCard: { position: 'absolute', left: 37, right: 37, top: 320, padding: 19, gap: 8 },
  coverLabel: { fontFamily: fonts.bodySemi, fontSize: 8.5, letterSpacing: 1, color: colors.inkMuted },
  coverTitle: { fontFamily: fonts.heading, fontSize: 31, lineHeight: 33, color: colors.ink, letterSpacing: -0.4 },
  coverDesc: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 15, color: colors.inkSoft },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: { height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.sand, justifyContent: 'center', maxWidth: 120 },
  tagText: { fontFamily: fonts.bodyMedium, fontSize: 9, color: colors.inkSoft },
  coverBy: { fontFamily: fonts.body, fontSize: 10, color: colors.inkMuted },
  coverByBold: { fontFamily: fonts.bodySemi, color: colors.ink },
});
