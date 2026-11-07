import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Dimensions,
  findNodeHandle,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  UIManager,
  View,
  type ViewInstance,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, colors, layout, radius, spacing, typography } from '@/theme';
import { AmenityGrid } from '@/components/AmenityGrid';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Divider } from '@/components/Divider';
import { CompactReviewCard } from '@/components/CompactReviewCard';
import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  EditIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  ChevronRightIcon,
  StarIcon,
} from '@/components/icons/Icons';
import { useApp } from '@/store/AppContext';
import { getPlaceById } from '@/data/places';
import { getVisitedFriends } from '@/data/users';
import {
  categoryLabel,
  cuisineLabel,
  formatCurrency,
  formatDistance,
  formatFullDate,
  formatPrice,
  formatRating,
} from '@/utils/format';
import { useDistanceKm } from '@/store/location';
import { getHoursInfo } from '@/utils/hours';
import { placesService } from '@/api';
import { countVisits, visitCountLabel, visitMap } from '@/utils/visits';
import { useApiData } from '@/api/useApiData';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ScreenLoader } from '@/components/ScreenLoader';
import { RestaurantImage, RestaurantImageFallback } from '@/components/RestaurantImage';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function PlaceDetailScreen() {
  const { id, focus } = useLocalSearchParams<{ id: string; focus?: string }>();
  const placeId = id ?? '';
  const { reviews, isSaved, toggleSaved, user: me } = useApp();

  const { data: place, initialLoading: placeLoading } = useApiData(
    () => placesService.detail(placeId),
    getPlaceById(placeId),
    [placeId],
  );

  const seedPlaceReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.placeId === placeId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, placeId],
  );
  const { data: placeReviews, initialLoading: reviewsLoading } = useApiData(
    () => placesService.reviews(placeId, 1, 50).then((r) => r.data),
    seedPlaceReviews,
    [placeId],
  );

  // Um usuário pode avaliar o mesmo lugar várias vezes: numera as visitas de
  // cada autor e conta quantas são as minhas.
  const visits = useMemo(() => visitMap(placeReviews), [placeReviews]);
  const myVisits = useMemo(
    () => countVisits(placeReviews, me.id, placeId),
    [placeReviews, me.id, placeId],
  );

  const scrollRef = useRef<ScrollViewInstance>(null);
  const friendsRef = useRef<ViewInstance>(null);
  const [tab, setTab] = useState<'reviews' | 'info'>('reviews');
  const [hoursOpen, setHoursOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const distanceKm = useDistanceKm(place?.coordinates);

  const hoursInfo = useMemo(
    () => (place?.hours ? getHoursInfo(place.hours) : null),
    [place?.hours],
  );

  useEffect(() => {
    if (focus !== 'friends') return;
    const t = setTimeout(() => {
      const scrollNode = scrollRef.current ? findNodeHandle(scrollRef.current) : null;
      const friendsNode = friendsRef.current ? findNodeHandle(friendsRef.current) : null;

      if (!scrollNode || !friendsNode) return;

      UIManager.measureLayout(
        friendsNode,
        scrollNode,
        () => undefined,
        (_x, y) => {
          scrollRef.current?.scrollTo({ y: Math.max(y - 16, 0), animated: true });
        },
      );
    }, 450);
    return () => clearTimeout(t);
  }, [focus, id]);

  if (placeLoading || reviewsLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader showBack transparent />
        <ScreenLoader />
      </SafeAreaView>
    );
  }

  if (!place) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <EmptyState
          icon={<MapPinIcon size={26} color={colors.textTertiary} />}
          title="Lugar não encontrado"
          text="Ele pode ter saído do ar ou o link está incorreto."
        />
      </SafeAreaView>
    );
  }

  const visitedFriends = getVisitedFriends(place.friendsVisitedIds);

  // Cover + gallery, de-duplicated, so the header can be swiped through.
  const coverPhotos = Array.from(
    new Set([place.coverImage, ...(place.photos ?? [])].filter(Boolean)),
  );

  const saved = isSaved(place.id);

  const { latitude, longitude } = place.coordinates ?? { latitude: NaN, longitude: NaN };
  // Lugares sem coordenada (ou com 0,0 de import quebrado) não ganham mapa.
  const hasCoordinates =
    Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  /**
   * "Como chegar" pergunta em qual app abrir. Os links universais (https) abrem
   * o app quando ele está instalado e caem no navegador quando não está, então
   * não precisamos declarar esquemas de URL no Info.plist.
   */
  const openDirections = () => {
    if (!hasCoordinates) return;
    const destination = `${latitude},${longitude}`;
    const apps = [
      { name: 'Google Maps', url: `https://www.google.com/maps/dir/?api=1&destination=${destination}` },
      { name: 'Waze', url: `https://waze.com/ul?ll=${destination}&navigate=yes` },
      ...(Platform.OS === 'ios'
        ? [{ name: 'Mapas da Apple', url: `https://maps.apple.com/?daddr=${destination}&q=${encodeURIComponent(place.name)}` }]
        : []),
    ];
    const open = (url: string) => Linking.openURL(url).catch(() => undefined);

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: 'Como chegar',
          message: place.name,
          options: [...apps.map((a) => a.name), 'Cancelar'],
          cancelButtonIndex: apps.length,
        },
        (index) => {
          if (index < apps.length) open(apps[index].url);
        },
      );
      return;
    }
    Alert.alert('Como chegar', 'Abrir com', [
      ...apps.map((a) => ({ text: a.name, onPress: () => open(a.url) })),
      { text: 'Cancelar', style: 'cancel' as const },
    ]);
  };

  // Derive a plausible @handle from the place name when none is provided.
  const instagramHandle = (
    place.instagram ?? place.name.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
  ).replace(/^@/, '');
  const openInstagram = () => Linking.openURL(`https://instagram.com/${instagramHandle}`);
  const openWebsite = () => {
    if (!place.website) return;
    const url = /^https?:\/\//.test(place.website) ? place.website : `https://${place.website}`;
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.cover}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))
            }
          >
            {coverPhotos.length === 0 ? (
              // Lugar ainda sem fotografia real: a capa é a peça da marca, não
              // um retângulo vazio nem a foto de outro restaurante.
              <RestaurantImageFallback
                name={place.name}
                category={place.category}
                style={styles.coverImg}
                borderRadius={0}
              />
            ) : (
              coverPhotos.map((uri, i) => (
                <RestaurantImage
                  key={`${uri}-${i}`}
                  uri={uri}
                  name={place.name}
                  category={place.category}
                  style={styles.coverImg}
                  borderRadius={0}
                  priority={i === 0}
                />
              ))
            )}
          </ScrollView>
          {/* Crédito da fonte da foto, quando ela exige um. */}
          {!!place.coverAttributionText && (
            <View style={styles.coverCredit} pointerEvents="none">
              <Text style={styles.coverCreditText} numberOfLines={1}>
                Foto: {place.coverAttributionText}
              </Text>
            </View>
          )}
          {coverPhotos.length > 1 && (
            <View style={styles.coverDots} pointerEvents="none">
              {coverPhotos.map((_, i) => (
                <View key={i} style={[styles.coverDot, i === photoIndex && styles.coverDotActive]} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          {/* Lugar fechado continua existindo, para quem tem review antiga —
              mas a tela precisa dizer isso antes de qualquer outra coisa. */}
          {!!place.hiddenReason && (
            <View style={styles.closedBanner}>
              <Text style={styles.closedTitle}>
                {place.hiddenReason === 'closed_permanently'
                  ? 'Fechado definitivamente'
                  : place.hiddenReason === 'closed_temporarily'
                    ? 'Fechado temporariamente'
                    : 'Fora das listagens'}
              </Text>
              <Text style={styles.closedText}>
                Este lugar não aparece mais nas buscas e no mapa. As avaliações
                de quem esteve lá continuam aqui.
              </Text>
            </View>
          )}

          {/* Cartão de cabeçalho: preço e status, o nome, onde fica, as notas
              e as duas ações diretas — ligar e traçar rota. */}
          <View style={styles.headCard}>
            <View style={styles.headTopRow}>
              <Text style={styles.headPrice}>{formatPrice(place.priceLevel)}</Text>
              {hoursInfo && hoursInfo.ok && (
                <View
                  style={[
                    styles.statusTag,
                    hoursInfo.isOpenNow ? styles.statusOpen : styles.statusClosed,
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      hoursInfo.isOpenNow ? styles.statusDotOpen : styles.statusDotClosed,
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      hoursInfo.isOpenNow ? styles.statusTextOpen : styles.statusTextClosed,
                    ]}
                  >
                    {hoursInfo.isOpenNow ? 'Aberto agora' : 'Fechado'}
                  </Text>
                </View>
              )}
            </View>

            <Text style={styles.headOverline} numberOfLines={1}>
              {place.cuisine.map(cuisineLabel).join(' · ') || categoryLabel(place.category)}
            </Text>
            <Text style={styles.name}>{place.name}</Text>

            <View style={styles.headLocRow}>
              <MapPinIcon size={13} color={colors['on-surface-variant'] ?? colors.textSecondary} />
              <Text style={styles.headLocText} numberOfLines={1}>
                {place.neighborhood}, {place.city}
                {distanceKm !== null ? `  •  ${formatDistance(distanceKm)} de você` : ''}
              </Text>
            </View>

            <View style={styles.headDivider} />

            <View style={styles.headScoreRow}>
              {place.reviewCount > 0 ? (
                <View style={styles.headScoreMain}>
                  <Text style={styles.headScoreValue}>{formatRating(place.rating)}</Text>
                  <StarIcon size={15} color={colors.star} />
                  <Text style={styles.headScoreCount}>({place.reviewCount})</Text>
                </View>
              ) : (
                <View style={styles.headScoreMain}>
                  <Text style={styles.headScoreEmpty}>Sem avaliações</Text>
                </View>
              )}

              <View style={styles.headBreakdown}>
                {[
                  { label: 'Comida', value: place.averageFoodRating },
                  { label: 'Serviço', value: place.averageServiceRating },
                  { label: 'Ambiente', value: place.averageAtmosphereRating },
                ].map((item) => (
                  <View key={item.label} style={styles.headBreakdownItem}>
                    <Text style={styles.headBreakdownLabel}>{item.label.toUpperCase()}</Text>
                    <Text style={styles.headBreakdownValue}>{(item.value ?? 0).toFixed(1)}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.headActions}>
              {!!place.phone && (
                <Pressable
                  onPress={() => Linking.openURL(`tel:${place.phone}`)}
                  style={({ pressed }) => [styles.headAction, { opacity: pressed ? 0.88 : 1 }]}
                >
                  <PhoneIcon size={16} color="#FFFFFF" />
                  <Text style={styles.headActionText}>Ligar</Text>
                </Pressable>
              )}
              <Pressable
                onPress={openDirections}
                style={({ pressed }) => [styles.headAction, { opacity: pressed ? 0.88 : 1 }]}
              >
                <NavigationIcon size={16} color="#FFFFFF" />
                <Text style={styles.headActionText}>Como chegar</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Preço médio por pessoa</Text>
            <Text style={styles.priceValue}>
              {formatCurrency(place.averagePricePerPerson)}
            </Text>
          </View>

          <Text style={styles.description}>{place.description}</Text>

          {myVisits > 0 && (
            <View style={styles.myVisits}>
              <Text style={styles.myVisitsText}>{visitCountLabel(myVisits)}</Text>
            </View>
          )}

          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setTab('reviews')}
              style={[styles.tab, tab === 'reviews' && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, tab === 'reviews' && styles.tabLabelActive]}>
                Reviews
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('info')}
              style={[styles.tab, tab === 'info' && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, tab === 'info' && styles.tabLabelActive]}>
                Informações
              </Text>
            </Pressable>
          </View>

          {tab === 'info' && (
            <View style={styles.section}>
              <AmenityGrid place={place} />
            </View>
          )}

          {tab === 'reviews' && (
            <>
            {/* hours / website / instagram moved further down to keep main content first */}

            {visitedFriends.length > 0 && (
              <View ref={friendsRef} style={styles.section}>
                <SectionHeader overline="opinião dos amigos" title="Reviews dos amigos" />
                <View style={{ gap: spacing.sm }}>
                  {placeReviews
                    .filter((r) => visitedFriends.some((f) => f.id === r.userId))
                    .map((r) => (
                      <CompactReviewCard key={r.id} review={r} />
                    ))}
                </View>
              </View>
            )}

            <Divider style={{ marginVertical: spacing.xl }} />

            <SectionHeader overline={`${placeReviews.length} reviews`} title="O que estão dizendo" />
            <View style={{ gap: spacing.sm }}>
              {placeReviews.length === 0 ? (
                <EmptyState
                  compact
                  icon={<StarIcon size={22} color={colors.textTertiary} />}
                  title="Nenhum review ainda"
                  text="Seja o primeiro a contar como foi."
                  actionLabel="Avaliar lugar"
                  onActionPress={() =>
                    router.push({ pathname: '/review/new', params: { placeId: place.id } })
                  }
                />
              ) : (
                placeReviews.map((r) => (
                  <CompactReviewCard key={r.id} review={r} visit={visits.get(r.id)} />
                ))
              )}
            </View>

            {/* moved contact/info details here so they're shown after reviews */}
            {hoursInfo && hoursInfo.ok ? (
              <View style={styles.hoursBlock}>
                <Pressable
                  onPress={() => setHoursOpen((v) => !v)}
                  style={styles.hoursHeader}
                >
                  <Text style={styles.infoLabel}>Horário</Text>
                  <View style={styles.hoursHeaderRight}>
                    <Text style={styles.hoursToday}>{hoursInfo.todayLabel}</Text>
                    <View style={[styles.hoursChevron, hoursOpen && styles.hoursChevronUp]}>
                      <ChevronRightIcon size={15} color={colors.textTertiary} />
                    </View>
                  </View>
                </Pressable>
                {hoursOpen && (
                  <View style={styles.hoursWeek}>
                    {hoursInfo.week.map((d) => {
                      const isToday = d.name === hoursInfo.todayName;
                      return (
                        <View key={d.index} style={styles.hoursDayRow}>
                          <Text style={[styles.hoursDayName, isToday && styles.hoursDayToday]}>
                            {d.name}
                          </Text>
                          <Text
                            style={[
                              styles.hoursDayTime,
                              isToday && styles.hoursDayToday,
                              !d.isOpen && styles.hoursDayClosed,
                            ]}
                          >
                            {d.timeLabel}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : (
              place.hours && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Horário</Text>
                  <Text style={styles.infoValue}>{place.hours}</Text>
                </View>
              )
            )}
            {place.website && (
              <Pressable
                onPress={openWebsite}
                style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
              >
                <Text style={styles.infoLabel}>Site</Text>
                <Text style={[styles.infoValue, styles.infoLink]} numberOfLines={1}>
                  {place.website}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={openInstagram}
              style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={styles.infoLabel}>Instagram</Text>
              <Text style={[styles.infoValue, styles.infoLink]} numberOfLines={1}>
                @{instagramHandle}
              </Text>
            </Pressable>
            </>
          )}

          {/* Mapa — última seção, visível nas duas abas. Tocar abre o "como chegar". */}
          {hasCoordinates && (
            <View style={styles.section}>
              <SectionHeader
                overline="localização"
                title="No mapa"
                actionLabel="como chegar"
                onActionPress={openDirections}
              />
              <Pressable
                onPress={openDirections}
                style={({ pressed }) => [styles.mapCard, { opacity: pressed ? 0.9 : 1 }]}
                accessibilityLabel={`Como chegar em ${place.name}`}
              >
                {/* O mapa é só uma prévia: os gestos ficam com o scroll da página. */}
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <MapView
                    provider={PROVIDER_DEFAULT}
                    style={StyleSheet.absoluteFill}
                    initialRegion={{
                      latitude,
                      longitude,
                      latitudeDelta: 0.006,
                      longitudeDelta: 0.006,
                    }}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    rotateEnabled={false}
                    pitchEnabled={false}
                    toolbarEnabled={false}
                    liteMode
                  >
                    <Marker coordinate={{ latitude, longitude }} pinColor={colors.bordeaux ?? colors.accent} />
                  </MapView>
                </View>
              </Pressable>
              {!!place.address && <Text style={styles.mapAddress}>{place.address}</Text>}
            </View>
          )}

          <Pressable
            onPress={() =>
              router.push({ pathname: '/report-place', params: { placeId: place.id, name: place.name } })
            }
            style={({ pressed }) => [styles.reportBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={styles.reportText}>Sugerir correção ou avisar que fechou</Text>
          </Pressable>
          <Text style={styles.credits}>
            Dados: © Overture Maps Foundation · © colaboradores do OpenStreetMap · GeoSampa/PMSP
          </Text>

          <View style={{ height: spacing['5xl'] }} />
        </View>
      </ScrollView>

      {/* Fixed top controls — stay put while the page scrolls */}
      <SafeAreaView edges={['top']} style={styles.coverHeader} pointerEvents="box-none">
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.coverBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <ArrowLeftIcon size={20} color={colors.textPrimary} />
        </Pressable>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.cta}>
        <Pressable
          onPress={() => toggleSaved(place.id, 'want_to_go')}
          style={({ pressed }) => [styles.saveCta, { opacity: pressed ? 0.8 : 1 }]}
        >
          <BookmarkIcon
            size={18}
            color={saved ? colors.primary ?? colors.bordeaux : colors['charcoal-ink'] ?? colors.textPrimary}
            fill={saved ? colors.primary ?? colors.bordeaux : undefined}
          />
          <Text style={[styles.saveCtaText, saved && styles.saveCtaTextOn]}>
            {saved ? 'Salvo' : 'Salvar'}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/review/new', params: { placeId: place.id } })}
          style={({ pressed }) => [styles.reviewBtn, { opacity: pressed ? 0.85 : 1 }]}
        >
          <EditIcon size={17} color={colors.textInverse} />
          <Text style={styles.reviewBtnText}>{myVisits > 0 ? 'Avaliar de novo' : 'Avaliar'}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = themed((colors) => ({
  // Cartão que monta sobre a foto de capa.
  headCard: {
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
    borderRadius: 20,
    padding: spacing.xl,
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  headTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headPrice: {
    ...typography['body-lg'],
    fontSize: 16,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotOpen: {
    backgroundColor: colors.success ?? colors.olive,
  },
  statusDotClosed: {
    backgroundColor: colors.danger ?? colors.error,
  },
  headOverline: {
    ...typography['label-caps'],
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  headLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headLocText: {
    ...typography['body-md'],
    fontSize: 13,
    flex: 1,
    minWidth: 0,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  headDivider: {
    height: 1,
    backgroundColor: colors['divider-silk'] ?? colors.divider,
    marginVertical: spacing.sm,
  },
  headScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headScoreMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headScoreValue: {
    ...typography['display-hero'],
    fontSize: 26,
    lineHeight: 30,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  headScoreCount: {
    ...typography['meta-data'],
    fontSize: 12,
    color: colors.textTertiary,
  },
  headScoreEmpty: {
    ...typography['body-md'],
    fontSize: 13,
    color: colors.textTertiary,
  },
  headBreakdown: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  headBreakdownItem: {
    alignItems: 'center',
    gap: 1,
  },
  headBreakdownLabel: {
    ...typography['label-caps'],
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors['on-surface-variant'] ?? colors.textSecondary,
  },
  headBreakdownValue: {
    ...typography['body-lg'],
    fontSize: 15,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  headActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  headAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: colors.primary ?? colors.bordeaux,
  },
  headActionText: {
    ...typography['body-md'],
    fontSize: 14,
    color: '#FFFFFF',
  },
  saveCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: spacing.xl,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors['surface-container-lowest'] ?? colors.surface,
  },
  saveCtaText: {
    ...typography['body-md'],
    fontSize: 14,
    color: colors['charcoal-ink'] ?? colors.textPrimary,
  },
  saveCtaTextOn: {
    color: colors.primary ?? colors.bordeaux,
  },
  closedBanner: {
    backgroundColor: colors.bordeauxSoft ?? colors.surfaceAlt,
    borderRadius: radius.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.bordeaux ?? colors.accent,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  closedTitle: {
    ...typography['headline-md'],
    fontSize: 15,
    color: colors.bordeaux ?? colors.accent,
  },
  closedText: {
    ...typography['body-md'],
    color: colors.textSecondary,
  },
  coverCredit: {
    position: 'absolute',
    left: 12,
    bottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.42)',
    maxWidth: '70%',
  },
  coverCreditText: {
    ...typography['meta-caps'],
    fontSize: 9,
    color: 'rgba(255,255,255,0.88)',
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: 0,
  },
  cover: {
    width: '100%',
    height: 320,
    position: 'relative',
  },
  coverImg: {
    width: SCREEN_WIDTH,
    height: '100%',
    backgroundColor: colors.surfaceAlt,
  },
  coverDots: {
    position: 'absolute',
    bottom: spacing['2xl'],
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  coverDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  coverDotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
  coverHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
  },
  coverBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...({
      shadowColor: '#1C1B17',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.16,
      shadowRadius: 6,
      elevation: 4,
    }),
  },
  body: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    marginTop: -20,
  },
  name: {
    ...typography.display,
    fontSize: 28,
    color: colors.bordeaux ?? colors.textPrimary,
  },
  divider: {
    width: 1,
    height: '80%',
    backgroundColor: colors.divider,
    marginHorizontal: spacing.lg,
  },
  description: {
    ...typography.body,
    color: colors.textPrimary,
    marginTop: spacing.lg,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  priceLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  priceValue: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  scoreCompare: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
  },
  scoreCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  scoreLabel: {
    ...typography.overline,
    color: colors.textTertiary,
  },
  scoreLabelFriends: {
    color: colors.accent,
  },
  scoreValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  scoreValue: {
    ...typography.display,
    fontSize: 28,
    color: colors.textPrimary,
  },
  scoreValueFriends: {
    color: colors.accentDark,
  },
  scoreDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.divider,
  },
  friendList: {
    gap: spacing.sm,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  friendMiddle: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  friendName: {
    ...typography.h3,
    fontSize: 15,
    color: colors.textPrimary,
  },
  friendMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  friendSnippet: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 19,
    marginTop: 2,
  },
  friendRatingRight: {
    alignItems: 'center',
    gap: 2,
    paddingLeft: spacing.sm,
  },
  friendRatingBig: {
    ...typography.h2,
    fontSize: 22,
    color: colors.textPrimary,
  },
  friendVisited: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  friendsAvgBlock: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  friendsAvgTitle: {
    ...typography.overline,
    color: colors.accentDark,
  },
  friendsOverall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  friendsOverallEmoji: {
    fontSize: 16,
  },
  friendsOverallLabel: {
    ...typography.bodySmall,
    color: colors.accentDark,
    fontWeight: '400',
    flex: 1,
  },
  friendsOverallValue: {
    ...typography.h2,
    fontSize: 20,
    color: colors.accentDark,
  },
  infoRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    marginTop: spacing.xs,
  },
  infoLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    width: 100,
  },
  infoValue: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  infoLink: {
    color: colors.accent,
    fontWeight: '400',
  },
  hoursBlock: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    marginTop: spacing.xs,
  },
  hoursHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  hoursHeaderRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  statusTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  statusOpen: {
    backgroundColor: colors.oliveSoft,
  },
  statusClosed: {
    backgroundColor: colors.surfaceAlt,
  },
  statusText: {
    ...typography.bodySmall,
    fontSize: 13,
    fontWeight: '400',
  },
  statusTextOpen: {
    color: colors.success,
  },
  statusTextClosed: {
    color: colors.danger,
  },
  hoursToday: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
  hoursChevron: {
    transform: [{ rotate: '90deg' }],
  },
  hoursChevronUp: {
    transform: [{ rotate: '-90deg' }],
  },
  hoursWeek: {
    paddingBottom: spacing.sm,
    gap: 6,
  },
  hoursDayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hoursDayName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  hoursDayTime: {
    ...typography.bodySmall,
    color: colors.textPrimary,
  },
  hoursDayToday: {
    fontWeight: '400',
    color: colors.textPrimary,
  },
  hoursDayClosed: {
    color: colors.textTertiary,
  },
  friendsBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    gap: spacing.md,
  },
  avatarsRow: {
    flexDirection: 'row',
  },
  avatarStack: {
    borderRadius: 14,
  },
  friendsText: {
    ...typography.bodySmall,
    color: colors.accentDark,
    fontWeight: '400',
    flex: 1,
  },
  section: {
    marginTop: spacing.xl,
  },
  mapCard: {
    height: 180,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceAlt,
  },
  mapAddress: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  myVisits: {
    alignSelf: 'flex-start',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.bordeauxSoft ?? colors.accentSoft,
  },
  myVisitsText: {
    ...typography.bodySmall,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  reportBtn: {
    alignSelf: 'center',
    marginTop: spacing['2xl'],
    paddingVertical: spacing.sm,
  },
  reportText: {
    ...typography.bodySmall,
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  credits: {
    ...typography['meta-data'],
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  // Mesmo segmented control da tela de Salvos.
  tabBar: {
    flexDirection: 'row',
    gap: 4,
    marginTop: spacing.xl,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
  },
  tabActive: {
    backgroundColor: colors.bordeaux ?? colors.accent,
  },
  tabLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  empty: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  cta: {
    flexDirection: 'row',
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    gap: spacing.md,
  },
  reviewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.bordeaux ?? colors.accent,
    gap: 6,
  },
  reviewBtnText: {
    ...typography.h3,
    color: colors.textInverse,
    fontSize: 15,
  },
  notFound: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing['5xl'],
  },
}));
