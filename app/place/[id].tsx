/**
 * Estabelecimento: capa com contador de fotos e "Aberto até", nome, cozinha ·
 * bairro · preço, nota no noma, amigos que foram, SÓ os botões Rota e Ligar,
 * "O que a comunidade diz", 2 avaliações + Ver todas, fotos da comunidade e
 * informações. Barra fixa: Avaliar este lugar + coração. Salvar abre a sheet
 * Salvar-Lista.
 *
 * Mapa: esta tela mostra foto e horário do Google, que não podem aparecer ao
 * lado de um mapa que não seja do Google (§14.2). Por isso o bloco de mapa é
 * um cartão que abre a rota no app de mapas, em vez de um mapa embutido.
 */
import React, { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceImage } from '@/components/RestaurantImage';
import { ScreenLoader } from '@/components/ScreenLoader';
import { placesService } from '@/api';
import { useApiData, useScreenReady } from '@/api/useApiData';
import { useRefresh } from '@/api/useRefresh';
import { getPlaceById } from '@/data/places';
import { getVisitedFriends } from '@/data/users';
import { runtimeUser } from '@/data/runtime';
import { FriendsCard } from '@/features/place/FriendsCard';
import { SaveToListSheet } from '@/features/place/SaveToListSheet';
import { useApp } from '@/store/AppContext';
import type { Place, Review, User } from '@/types';
import { cuisineLabel } from '@/utils/format';
import { resolvePlaceHours } from '@/utils/placeHours';
import { colors, fonts, radius } from '@/theme';
import {
  AvatarStack,
  CommunityBars,
  EmptyState,
  Glass,
  Icon,
  PrimaryButton,
  ReviewSnippet,
  RoundButton,
  RoundButtonGroup,
  SecondaryButton,
  SectionHeader,
  Stars,
  formatDate,
  formatScore,
  type IconName,
} from '@/ui';

const HERO = 380;

/** "12:00 – 00:30" → "00h30"; "12h – 23h" → "23h". */
function closingTime(label: string): string | null {
  const m = label.match(/(\d{1,2})[:h](\d{2})?\s*$/);
  if (!m) return null;
  const mm = m[2] && m[2] !== '00' ? m[2] : '';
  return `${Number(m[1])}h${mm}`;
}

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const placeId = id ?? '';
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isSaved, isFavorite, toggleFavorite, lists } = useApp();
  const [saveOpen, setSaveOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [hoursOpen, setHoursOpen] = useState(false);

  const { data: place, ready: placeReady, refetch: refetchPlace, loading: placeLoading } = useApiData<Place | undefined>(
    () => placesService.detail(placeId),
    getPlaceById(placeId),
    [placeId],
  );
  const { data: reviews, ready: reviewsReady, refetch: refetchReviews, loading: reviewsLoading } = useApiData<Review[]>(
    () => placesService.reviews(placeId, 1, 50).then((r) => r.data),
    [],
    [placeId],
  );

  const communityPhotos = useMemo(
    () => reviews.flatMap((r) => (r.photos ?? []).map((p) => ({ uri: p.uri, reviewId: r.id }))),
    [reviews],
  );

  const refresh = useRefresh([
    { refetch: refetchPlace, loading: placeLoading },
    { refetch: refetchReviews, loading: reviewsLoading },
  ]);

  // Lugar e avaliações juntos: a página não abre com as avaliações chegando depois.
  const ready = useScreenReady({ ready: placeReady }, { ready: reviewsReady });
  if (!ready) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  if (!place) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="pin"
          title="Lugar não encontrado"
          text="Ele pode ter sido removido ou o link está errado."
          action={{ label: 'Voltar', onPress: () => router.back() }}
        />
      </View>
    );
  }

  const hours = resolvePlaceHours(place);
  const friends = getVisitedFriends(place.friendsVisitedIds);
  const savedBy = (place.friendsSavedIds ?? []).map((id) => runtimeUser(id)).filter((u): u is User => !!u);
  const rating = place.averageOverallRating || place.rating;
  const saved = isSaved(place.id) || lists.some((l) => l.placeIds.includes(place.id));
  const fav = isFavorite(place.id);

  // Capa: foto do Google (com crédito) quando veio; depois as fotos próprias.
  const heroPhotos: { uri: string; google?: boolean }[] = [
    ...(place.googlePhoto ? [{ uri: place.googlePhoto.url, google: true }] : []),
    ...(place.coverImage && place.coverImageSource !== 'fallback' ? [{ uri: place.coverImage }] : []),
    ...place.photos.filter((p) => p && p !== place.coverImage).map((uri) => ({ uri })),
  ];

  const subtitle = [
    place.cuisine?.[0] ? cuisineLabel(place.cuisine[0]) : null,
    place.neighborhood || null,
    place.averagePricePerPerson > 0 ? `R$ ${Math.round(place.averagePricePerPerson)} por pessoa` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // Endereço completo: rua + bairro + cidade, sem repetir o que já vem na rua.
  const fullAddress = [place.address, place.neighborhood, place.city]
    .map((part) => part?.trim())
    .filter((part): part is string => !!part)
    .reduce<string[]>((acc, part) => {
      const joined = acc.join(', ').toLowerCase();
      return joined.includes(part.toLowerCase()) ? acc : [...acc, part];
    }, [])
    .join(', ');

  const { latitude, longitude } = place.coordinates ?? { latitude: NaN, longitude: NaN };
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  const openDirections = () => {
    if (!hasCoords) return;
    const dest = `${latitude},${longitude}`;
    const apps = [
      { name: 'Google Maps', url: `https://www.google.com/maps/dir/?api=1&destination=${dest}` },
      { name: 'Waze', url: `https://waze.com/ul?ll=${dest}&navigate=yes` },
      ...(Platform.OS === 'ios'
        ? [{ name: 'Mapas da Apple', url: `https://maps.apple.com/?daddr=${dest}&q=${encodeURIComponent(place.name)}` }]
        : []),
    ];
    const open = (url: string) => Linking.openURL(url).catch(() => undefined);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { title: 'Rota', message: place.name, options: [...apps.map((a) => a.name), 'Cancelar'], cancelButtonIndex: apps.length },
        (i) => i < apps.length && open(apps[i].url),
      );
      return;
    }
    Alert.alert('Rota', 'Abrir com', [
      ...apps.map((a) => ({ text: a.name, onPress: () => open(a.url) })),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  };

  const call = () => {
    if (!place.phone) return;
    Linking.openURL(`tel:${place.phone.replace(/[^\d+]/g, '')}`).catch(() => undefined);
  };

  const goReview = () => router.push({ pathname: '/review/new', params: { placeId: place.id } });

  const closing = hours?.isOpenNow ? closingTime(hours.todayLabel) : null;
  const openLabel =
    hours?.isOpenNow == null ? null : hours.isOpenNow ? (closing ? `Aberto até ${closing}` : 'Aberto agora') : 'Fechado agora';


  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        refreshControl={refresh.control}
      >
        {/* Capa */}
        <View style={{ height: HERO }}>
          {heroPhotos.length > 0 ? (
            <FlatList
              horizontal
              pagingEnabled
              data={heroPhotos}
              keyExtractor={(p, i) => `${i}-${p.uri}`}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
              renderItem={({ item }) => (
                <Image
                  source={{ uri: item.uri }}
                  style={{ width, height: HERO }}
                  contentFit="cover"
                  cachePolicy={item.google ? 'memory' : 'memory-disk'}
                  transition={180}
                  accessibilityLabel={item.google ? `${place.name}. Foto do Google Maps` : place.name}
                />
              )}
            />
          ) : (
            <PlaceImage place={place} borderRadius={0} style={StyleSheet.absoluteFill} priority />
          )}
          {heroPhotos[photoIndex]?.google && place.googlePhoto ? (
            <Pressable
              style={styles.credit}
              onPress={() => place.googlePhoto?.attributionUri && Linking.openURL(place.googlePhoto.attributionUri)}
              accessibilityRole="link"
            >
              <Text style={styles.creditText} numberOfLines={1}>
                {place.googlePhoto.attributionText ? `Foto: ${place.googlePhoto.attributionText} · ` : ''}Google Maps
              </Text>
            </Pressable>
          ) : null}
          {openLabel ? (
            <Glass variant="clear" radius={18} style={styles.openBadge}>
              <View style={[styles.dot, !hours?.isOpenNow && styles.dotClosed]} />
              <Text style={styles.badgeText}>{openLabel}</Text>
            </Glass>
          ) : null}
          {heroPhotos.length > 1 ? (
            <Glass variant="clear" radius={18} style={styles.countBadge}>
              <Text style={styles.badgeText}>
                {photoIndex + 1} / {heroPhotos.length} fotos
              </Text>
            </Glass>
          ) : null}
        </View>

        {/* Corpo */}
        <View style={styles.body}>
          <View style={styles.titleBlock}>
            <Text style={styles.name} accessibilityRole="header">
              {place.name}
            </Text>
            {fullAddress ? <Text style={styles.address}>{fullAddress}</Text> : null}
            {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
          </View>

          {place.hiddenReason ? (
            <View style={styles.closed}>
              <Text style={styles.closedTitle}>
                {place.hiddenReason === 'closed_permanently'
                  ? 'Fechado definitivamente'
                  : place.hiddenReason === 'closed_temporarily'
                    ? 'Fechado temporariamente'
                    : 'Fora das listagens'}
              </Text>
              <Text style={styles.closedText}>
                Este lugar não aparece mais nas buscas e no mapa. As avaliações de quem esteve lá continuam aqui.
              </Text>
            </View>
          ) : null}

          <View style={styles.scoreRow}>
            <View style={styles.scoreLeft}>
              <Text style={styles.score}>{rating > 0 ? formatScore(rating) : '–'}</Text>
              <View style={styles.scoreMeta}>
                <Text style={styles.scoreLabel}>Nota no noma</Text>
                <View style={styles.scoreStars}>
                  <Stars value={rating} size={13} />
                  <Text style={styles.scoreCount}>{place.reviewCount}</Text>
                </View>
              </View>
            </View>
          </View>

          <FriendsCard went={friends} saved={savedBy} />

          {/* Somente Rota e Ligar (regra do produto). */}
          <View style={styles.actions}>
            <SecondaryButton label="Rota" icon="pin" onPress={openDirections} disabled={!hasCoords} style={styles.flex1} />
            <SecondaryButton label="Ligar" icon="phone" onPress={call} disabled={!place.phone} style={styles.flex1} />
          </View>

          {place.reviewCount > 0 ? (
            <Glass variant="light" radius={24} style={styles.community}>
              <Text style={styles.communityLabel}>O que a comunidade diz</Text>
              <CommunityBars
                food={place.averageFoodRating}
                service={place.averageServiceRating}
                ambience={place.averageAtmosphereRating}
              />
            </Glass>
          ) : null}

          {/* Avaliações */}
          <View style={styles.section}>
            <SectionHeader
              title="Avaliações"
              action="Ver todas ›"
              onAction={
                reviews.length > 0
                  ? () => router.push({ pathname: '/place/[id]/reviews', params: { id: place.id } })
                  : undefined
              }
            />
            {reviews.length === 0 ? (
              <EmptyState
                compact
                icon="star"
                title="Ninguém avaliou ainda"
                text="Seja a primeira pessoa a contar como foi — e ganhe a conquista Pioneiro."
                action={{ label: 'Avaliar este lugar', onPress: goReview }}
                style={styles.emptyReviews}
              />
            ) : (
              <View>
                {reviews.slice(0, 2).map((r, i, arr) => (
                  <ReviewSnippet
                    key={r.id}
                    name={r.user?.name ?? r.user?.username ?? 'Alguém'}
                    avatarUri={r.user?.avatar}
                    date={formatDate(r.visitDate || r.createdAt)}
                    rating={r.overallRating}
                    text={r.reviewText}
                    last={i === arr.length - 1}
                    onPress={() => router.push({ pathname: '/review/[id]', params: { id: r.id } })}
                    onUserPress={r.user ? () => router.push({ pathname: '/user/[id]', params: { id: r.user!.id } }) : undefined}
                  />
                ))}
              </View>
            )}
          </View>

          {communityPhotos.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Fotos da comunidade" action={null} />
              <View style={styles.photoGrid}>
                {communityPhotos.slice(0, 6).map((p, i) => (
                  <Pressable
                    key={`${p.reviewId}-${i}`}
                    onPress={() => router.push({ pathname: '/review/[id]', params: { id: p.reviewId } })}
                    style={styles.photoCell}
                    accessibilityRole="imagebutton"
                    accessibilityLabel="Foto da comunidade"
                  >
                    <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Informações */}
          <View style={styles.section}>
            <SectionHeader title="Informações" action={null} />
            <Pressable
              onPress={openDirections}
              disabled={!hasCoords}
              accessibilityRole="button"
              accessibilityLabel="Abrir rota no app de mapas"
              style={({ pressed }) => [styles.mapCard, pressed && styles.pressed]}
            >
              <View style={styles.mapRoadH} />
              <View style={styles.mapRoadV} />
              <View style={styles.mapPin}>
                <Icon name="pin" size={22} color={colors.cream} strokeWidth={2.2} />
              </View>
              <Glass variant="light" radius={14} style={styles.mapHint}>
                <Text style={styles.mapHintText}>Ver no mapa</Text>
              </Glass>
            </Pressable>
            <View>
              <InfoRow icon="pin" text={place.address || place.neighborhood} onPress={hasCoords ? openDirections : undefined} />
              {hours ? (
                <Pressable onPress={() => setHoursOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: hoursOpen }}>
                  <View style={[styles.info, styles.infoDivider]}>
                    <Icon name="clock" size={20} color={colors.brand} />
                    <View style={styles.flex1}>
                      <Text style={styles.infoText}>
                        {hours.isOpenNow == null ? '' : hours.isOpenNow ? 'Aberto · ' : 'Fechado · '}
                        Hoje {hours.todayLabel || 'sem horário'}
                      </Text>
                      {hoursOpen
                        ? hours.week.map((d) => (
                            <View key={d.name} style={styles.day}>
                              <Text style={styles.dayName}>{d.name}</Text>
                              <Text style={styles.dayLabel}>{d.label || 'Fechado'}</Text>
                            </View>
                          ))
                        : null}
                      {hours.source === 'google' ? <Text style={styles.hoursCredit}>Horário: Google Maps</Text> : null}
                    </View>
                    <Icon name="chevronDown" size={18} color={colors.inkMuted} />
                  </View>
                </Pressable>
              ) : null}
              {place.instagram ? (
                <InfoRow
                  icon="instagram"
                  text={`@${place.instagram.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '')}`}
                  onPress={() =>
                    Linking.openURL(
                      place.instagram!.startsWith('http')
                        ? place.instagram!
                        : `https://instagram.com/${place.instagram!.replace(/^@/, '')}`,
                    ).catch(() => undefined)
                  }
                  divider={false}
                />
              ) : null}
            </View>
          </View>

          <View style={styles.footer}>
            <Text
              style={styles.report}
              onPress={() => router.push({ pathname: '/report-place', params: { placeId: place.id, name: place.name } })}
              accessibilityRole="link"
            >
              Sugerir correção ou avisar que fechou
            </Text>
            <Text style={styles.credits}>
              Dados: © Overture Maps Foundation · © colaboradores do OpenStreetMap · GeoSampa/PMSP
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Topo sobre a foto */}
      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <RoundButton icon="back" variant="clear" accessibilityLabel="Voltar" onPress={() => router.back()} />
        <RoundButtonGroup
          items={[
            {
              icon: 'bookmark',
              accessibilityLabel: saved ? 'Salvo — mudar listas' : 'Salvar',
              onPress: () => setSaveOpen(true),
              fill: saved ? colors.white : undefined,
            },
          ]}
        />
      </View>

      {/* Barra fixa */}
      <Glass variant="light" radius={32} style={[styles.bar, { bottom: Math.max(insets.bottom - 10, 14) }]}>
        <PrimaryButton label="Avaliar este lugar" icon="plus" height={52} onPress={goReview} style={styles.flex1} />
        <Pressable
          onPress={() => toggleFavorite(place.id)}
          accessibilityRole="button"
          accessibilityLabel={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          accessibilityState={{ selected: fav }}
          style={styles.heart}
        >
          <Icon name="heart" size={22} color={colors.brand} fill={fav ? colors.brand : 'none'} />
        </Pressable>
      </Glass>

      <SaveToListSheet place={place} visible={saveOpen} onClose={() => setSaveOpen(false)} />
    </View>
  );
}

function InfoRow({
  icon,
  text,
  onPress,
  divider = true,
}: {
  icon: IconName;
  text: string;
  onPress?: () => void;
  divider?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'link' : undefined}>
      <View style={[styles.info, divider && styles.infoDivider]}>
        <Icon name={icon} size={20} color={colors.brand} />
        <Text style={[styles.infoText, styles.flex1]}>{text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { justifyContent: 'center' },
  flex1: { flex: 1 },
  pressed: { opacity: 0.8 },
  credit: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: HERO - 108,
    alignItems: 'flex-start',
  },
  creditText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
    color: colors.onPhotoMuted,
    textShadowColor: colors.scrim,
    textShadowRadius: 4,
  },
  openBadge: {
    position: 'absolute',
    left: 16,
    top: HERO - 84,
    height: 36,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countBadge: { position: 'absolute', right: 16, top: HERO - 84, height: 36, paddingHorizontal: 14, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.openDot },
  dotClosed: { backgroundColor: colors.tomato },
  badgeText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white },
  body: {
    marginTop: -28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.cream,
    paddingTop: 28,
    paddingHorizontal: 24,
    gap: 28,
  },
  titleBlock: { gap: 8 },
  name: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 35, letterSpacing: -0.32, color: colors.ink },
  address: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.inkSoft },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  closed: { borderRadius: 16, backgroundColor: colors.brandTint, padding: 14, gap: 4 },
  closedTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.brand },
  closedText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scoreLeft: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  score: { fontFamily: fonts.heading, fontSize: 52, lineHeight: 54, color: colors.brand, letterSpacing: -1 },
  scoreMeta: { gap: 2, paddingBottom: 6 },
  scoreLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  scoreStars: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scoreCount: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  actions: { flexDirection: 'row', gap: 10 },
  community: { padding: 18, gap: 14 },
  communityLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  section: { gap: 14 },
  emptyReviews: { paddingVertical: 8 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoCell: {
    width: '31.6%',
    aspectRatio: 1,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.photo,
  },
  mapCard: {
    height: 140,
    borderRadius: 24,
    backgroundColor: colors.sand,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapRoadH: { position: 'absolute', left: 0, right: 0, top: 52, height: 10, backgroundColor: colors.white, transform: [{ rotate: '-8deg' }] },
  mapRoadV: { position: 'absolute', top: 0, bottom: 0, left: '62%', width: 8, backgroundColor: colors.white },
  mapPin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
  },
  mapHint: { position: 'absolute', right: 12, bottom: 12, height: 30, paddingHorizontal: 12, justifyContent: 'center' },
  mapHintText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.brand },
  info: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', paddingVertical: 14 },
  infoDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink },
  day: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  dayName: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  dayLabel: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  hoursCredit: { marginTop: 6, fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted },
  footer: { gap: 8, paddingTop: 4 },
  report: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand },
  credits: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.inkMuted },
  top: { position: 'absolute', left: 16, right: 16, top: 0, flexDirection: 'row', justifyContent: 'space-between' },
  bar: { position: 'absolute', left: 16, right: 16, height: 64, padding: 6, flexDirection: 'row', alignItems: 'center', gap: 6 },
  heart: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
