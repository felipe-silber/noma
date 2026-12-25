/**
 * Cards do handoff: destaque, lugar, tile de lugar salvo, lista (colagem),
 * linha de atividade e trecho de avaliação.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { PlaceImage } from '@/components/RestaurantImage';
import { cuisineLabel } from '@/utils/format';
import type { Place } from '@/types';
import { colors, fonts, radius } from '@/theme';
import { Avatar } from './Avatar';
import { BiteMark } from './Brand';
import { Glass } from './Glass';
import { Icon } from './icons';
import { PartialStar, ScoreStar, Stars } from './Stars';
import { formatScore } from './format';
import { styled } from '@/design-system';

type PlaceLike = Pick<
  Place,
  'id' | 'name' | 'category' | 'coverImage' | 'coverImageSource' | 'googlePhoto' | 'cuisine' | 'neighborhood'
> &
  Partial<Pick<Place, 'rating' | 'averageOverallRating'>>;

/** "[Cozinha] · [Bairro]". */
export function placeSubtitle(p: Pick<Place, 'cuisine' | 'neighborhood'>, extra?: string): string {
  const parts = [p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null, p.neighborhood || null, extra || null];
  return parts.filter(Boolean).join(' · ');
}

export function placeRating(p: Partial<Pick<Place, 'rating' | 'averageOverallRating'>>): number {
  return p.averageOverallRating || p.rating || 0;
}

const press = (p: boolean) => ({ opacity: p ? 0.9 : 1, transform: [{ scale: p ? 0.985 : 1 }] });

/* ── Destaque (300×360) ───────────────────────────────────────────────── */

export function HighlightCard({
  place,
  badge,
  onPress,
  width = 300,
  height = 360,
}: {
  place: PlaceLike;
  badge?: string;
  onPress?: () => void;
  width?: number;
  height?: number;
}) {
  const rating = placeRating(place);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}. ${placeSubtitle(place)}. Nota ${formatScore(rating)}`}
      style={({ pressed }) => [{ width, height }, press(pressed)]}
    >
      <PlaceImage place={place} borderRadius={radius.cardLg} style={StyleSheet.absoluteFill} priority />
      {badge ? (
        <Glass variant="clear" radius={15} shadowed={false} style={styles.hlBadge}>
          <Text style={styles.hlBadgeText}>{badge}</Text>
        </Glass>
      ) : null}
      <Glass variant="clear" radius={radius.inner} style={styles.hlCard}>
        <View style={styles.hlText}>
          <Text style={styles.hlName} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={styles.hlSub} numberOfLines={1}>
            {placeSubtitle(place)}
          </Text>
        </View>
        {rating > 0 ? (
          <View style={styles.hlRating}>
            <PartialStar fraction={1} size={12} color={colors.star} off={colors.star} />
            <Text style={styles.hlRatingText}>{formatScore(rating)}</Text>
          </View>
        ) : null}
      </Glass>
    </Pressable>
  );
}

/* ── Card de lugar (160) ──────────────────────────────────────────────── */

export function PlaceCard({
  place,
  caption,
  onPress,
  width = 160,
  photoHeight,
}: {
  place: PlaceLike;
  /** Linha de apoio ("Porque você ama contemporânea"). Padrão: cozinha · bairro. */
  caption?: string;
  onPress?: () => void;
  width?: number;
  photoHeight?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={place.name}
      style={({ pressed }) => [{ width, gap: 8 }, press(pressed)]}
    >
      <PlaceImage place={place} borderRadius={radius.card} style={{ width, height: photoHeight ?? width }} />
      <View style={styles.pcText}>
        <Text style={styles.pcName} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.pcCaption} numberOfLines={2}>
          {caption ?? placeSubtitle(place)}
        </Text>
      </View>
    </Pressable>
  );
}

/* ── Tile de lugar salvo (grade de Salvos) ─────────────────────────────── */

export function PlaceTile({
  place,
  onPress,
  onToggleSave,
  saved = true,
  width,
}: {
  place: PlaceLike;
  onPress?: () => void;
  onToggleSave?: () => void;
  saved?: boolean;
  width: number;
}) {
  const rating = placeRating(place);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={place.name}
      style={({ pressed }) => [{ width, gap: 8 }, press(pressed)]}
    >
      <View style={{ width, height: width }}>
        <PlaceImage place={place} borderRadius={radius.card} style={StyleSheet.absoluteFill} />
        {onToggleSave ? (
          <Pressable
            onPress={onToggleSave}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={saved ? 'Remover dos salvos' : 'Salvar'}
            style={styles.tileSave}
          >
            <Glass variant="dark" radius={17} style={styles.tileSaveGlass}>
              <Icon name="bookmark" size={16} color={colors.white} fill={saved ? colors.white : 'none'} />
            </Glass>
          </Pressable>
        ) : null}
        {rating > 0 ? (
          <Glass variant="dark" radius={14} style={styles.tileRating}>
            <PartialStar fraction={1} size={11} color={colors.star} off={colors.star} />
            <Text style={styles.tileRatingText}>{formatScore(rating)}</Text>
          </Glass>
        ) : null}
      </View>
      <View style={styles.pcText}>
        <Text style={styles.pcName} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.pcCaption} numberOfLines={1}>
          {placeSubtitle(place)}
        </Text>
      </View>
    </Pressable>
  );
}

/* ── Capa de lista ────────────────────────────────────────────────────── */

/**
 * Capa de lista: a foto escolhida por quem criou ou, sem ela, a capa padrão
 * da noma (degradê bordô com o "o" mordido e o ícone de lista). Não há mais
 * montagem automática com as fotos dos lugares.
 */
export function ListCover({
  cover,
  height = 150,
  width,
  style,
  radius: r = radius.card,
}: {
  cover?: string | null;
  height?: number;
  width?: number | `${number}%`;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}) {
  const [failed, setFailed] = React.useState(false);
  const box = [{ height, width, borderRadius: r, overflow: 'hidden' as const }, style];
  if (cover && !failed) {
    return (
      <View style={[box, { backgroundColor: colors.photo }]}>
        <Image
          source={{ uri: cover }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          onError={() => setFailed(true)}
        />
      </View>
    );
  }
  // Tamanho do símbolo acompanha a menor dimensão da capa (cabe em miniatura).
  const side = typeof width === 'number' ? Math.min(width, height) : height;
  const mark = Math.max(80, side * 1.5);
  return (
    <View style={[box, styles.defaultCover]} accessibilityLabel="Capa padrão da lista">
      <LinearGradient
        colors={[colors.brandLight, colors.brand, colors.brandDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <BiteMark
        size={mark}
        color={colors.onPhotoFaint}
        strokeWidth={16}
        style={[styles.defaultMark, { right: -mark * 0.3, top: -mark * 0.28, opacity: 0.22 }]}
      />
      <Icon name="listRanked" size={Math.max(18, Math.min(34, side * 0.22))} color={colors.onBrand} strokeWidth={2} />
    </View>
  );
}

export function ListCard({
  title,
  meta,
  cover,
  onPress,
  width = 240,
}: {
  title: string;
  meta: string;
  cover?: string | null;
  onPress?: () => void;
  width?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${meta}`}
      style={({ pressed }) => [{ width, gap: 10 }, press(pressed)]}
    >
      <ListCover cover={cover} width={width} />
      <View style={styles.lcText}>
        <Text style={styles.lcTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.pcCaption} numberOfLines={1}>
          {meta}
        </Text>
      </View>
    </Pressable>
  );
}

/* ── Linha de atividade ───────────────────────────────────────────────── */

/** Texto com trechos em negrito: `[['Ana', true], [' avaliou ', false], ...]`. */
export function RichLine({
  parts,
  style,
  numberOfLines,
}: {
  parts: [string, boolean][];
  style?: StyleProp<any>;
  numberOfLines?: number;
}) {
  return (
    <Text style={[styles.richLine, style]} numberOfLines={numberOfLines}>
      {parts.map(([t, b], i) =>
        b ? (
          <Text key={i} style={styles.richBold}>
            {t}
          </Text>
        ) : (
          t
        ),
      )}
    </Text>
  );
}

export function ActivityRow({
  avatarUri,
  avatarName,
  parts,
  time,
  score,
  thumb,
  onPress,
  last,
  onAvatarPress,
}: {
  avatarUri?: string | null;
  avatarName?: string;
  parts: [string, boolean][];
  time: string;
  score?: number;
  thumb?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  onAvatarPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.actRow, !last && styles.actDivider, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Pressable onPress={onAvatarPress} disabled={!onAvatarPress} hitSlop={4}>
        <Avatar uri={avatarUri} name={avatarName} size={40} />
      </Pressable>
      <View style={styles.actBody}>
        <RichLine parts={parts} numberOfLines={3} />
        <Text style={styles.actTime}>{time}</Text>
      </View>
      {score != null && score > 0 ? (
        <ScoreStar value={score} style={styles.actScore} />
      ) : thumb ? (
        <View style={styles.actThumb}>{thumb}</View>
      ) : null}
    </Pressable>
  );
}

/* ── Trecho de avaliação ──────────────────────────────────────────────── */

export function ReviewSnippet({
  name,
  avatarUri,
  date,
  rating,
  text,
  onPress,
  onUserPress,
  last,
  lines = 3,
}: {
  name: string;
  avatarUri?: string | null;
  date: string;
  rating: number;
  text?: string;
  onPress?: () => void;
  onUserPress?: () => void;
  last?: boolean;
  lines?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.rvWrap, !last && styles.actDivider, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.rvHead}>
        <Pressable onPress={onUserPress} disabled={!onUserPress} style={styles.rvUser} hitSlop={4}>
          <Avatar uri={avatarUri} name={name} size={32} />
          <View style={styles.flex1}>
            <Text style={styles.rvName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.rvDate}>{date}</Text>
          </View>
        </Pressable>
        <View style={styles.rvScore}>
          <Stars value={rating} size={11} />
          <Text style={styles.rvScoreText}>{formatScore(rating)}</Text>
        </View>
      </View>
      {text ? (
        <Text style={styles.rvText} numberOfLines={lines}>
          {text}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = styled(() => ({
  flex1: { flex: 1 },
  fill: { width: '100%', height: '100%' },
  hlBadge: { position: 'absolute', left: 14, top: 14, height: 30, paddingHorizontal: 12, justifyContent: 'center' },
  hlBadgeText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.white },
  hlCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  hlText: { flex: 1, minWidth: 0, gap: 3 },
  hlName: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 25, color: colors.white },
  hlSub: { fontFamily: fonts.body, fontSize: 12, color: colors.onPhotoMuted },
  hlRating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hlRatingText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.white, fontVariant: ['tabular-nums'] },
  pcText: { gap: 2 },
  pcName: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  pcCaption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.inkMuted },
  tileSave: { position: 'absolute', top: 8, right: 8 },
  tileSaveGlass: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  tileRating: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    height: 28,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tileRatingText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.white },
  defaultCover: { alignItems: 'center', justifyContent: 'center' },
  defaultMark: { position: 'absolute' },
  lcText: { gap: 4 },
  lcTitle: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 22, color: colors.ink },
  richLine: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  richBold: { fontFamily: fonts.bodySemi, color: colors.ink },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  actDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  actBody: { flex: 1, minWidth: 0, gap: 2 },
  actTime: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  actScore: { fontFamily: fonts.heading, fontSize: 18, color: colors.ink, fontVariant: ['tabular-nums'] },
  actThumb: { width: 44, height: 44, borderRadius: radius.thumb, overflow: 'hidden', backgroundColor: colors.photo },
  rvWrap: { paddingVertical: 16, gap: 10 },
  rvHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rvUser: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rvName: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  rvDate: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  rvScore: { alignItems: 'flex-end', gap: 2 },
  rvScoreText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink, fontVariant: ['tabular-nums'] },
  rvText: { fontFamily: fonts.headingMedium, fontSize: 15, lineHeight: 23, color: colors.inkSoft },
}));
