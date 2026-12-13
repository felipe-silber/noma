import React, { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Linking,
  Platform,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeftIcon,
  BookmarkIcon,
  EditIcon,
  MapPinIcon,
} from '@/components/icons/Icons';
import { ScreenLoader } from '@/components/ScreenLoader';
import {
  NomaButton,
  NomaEmptyState,
  NomaIconButton,
  NomaTabs,
  NomaVenueHero,
  layout,
  radius,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';
import { PlaceAbout } from '@/features/place/PlaceAbout';
import { PlaceReviews } from '@/features/place/PlaceReviews';
import { placesService } from '@/api';
import { useApiData } from '@/api/useApiData';
import { getPlaceById } from '@/data/places';
import { getVisitedFriends } from '@/data/users';
import { useApp } from '@/store/AppContext';
import { useDistanceKm } from '@/store/location';
import { formatCurrency } from '@/utils/format';
import { resolvePlaceHours } from '@/utils/placeHours';
import { countVisits } from '@/utils/visits';

type Tab = 'about' | 'reviews';

/**
 * Página do lugar — §9.
 *
 * Hero fotográfico com parallax, chrome de vidro flutuando sobre a foto, e
 * as TRÊS abas que o §9 pede: Sobre / Avaliações / Fotos. A tela anterior
 * tinha duas (Avaliações e Informações) e nenhuma galeria — as fotos
 * ficavam enterradas dentro de cada card de avaliação.
 *
 * O §9 também manda as avaliações dos amigos virem acima dos dados
 * operacionais. A aba "Avaliações" abre primeiro por isso, e dentro dela os
 * amigos vêm antes da comunidade.
 *
 * As ações diretas (ligar, rotas) saíram do cabeçalho e foram para a aba
 * "Sobre", onde moram os dados operacionais. O rodapé fixo guarda as duas
 * do §9: Avaliar e Salvar.
 */
export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string; focus?: string }>();
  const placeId = id ?? '';
  const { reviews, isSaved, toggleSaved, user: me } = useApp();
  const insets = useSafeAreaInsets();
  const t = theme;

  const [tab, setTab] = useState<Tab>('reviews');

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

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

  const myVisits = useMemo(
    () => countVisits(placeReviews, me.id, placeId),
    [placeReviews, me.id, placeId],
  );

  const distanceKm = useDistanceKm(place?.coordinates);
  const hours = place ? resolvePlaceHours(place) : null;

  if (placeLoading || reviewsLoading) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <ScreenLoader />
      </View>
    );
  }

  if (!place) {
    return (
      <View style={[styles.screen, styles.missing, { paddingTop: insets.top + spacing['4xl'] }]}>
        <NomaEmptyState
          icon={(c, s) => <MapPinIcon size={s} color={c} />}
          title="Lugar não encontrado"
          text="Ele pode ter sido removido ou o link está errado."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const saved = isSaved(place.id);
  const visitedFriends = getVisitedFriends(place.friendsVisitedIds);

  const { latitude, longitude } = place.coordinates ?? { latitude: NaN, longitude: NaN };
  const hasCoordinates =
    Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  /**
   * "Como chegar" pergunta em qual app abrir. Os links universais (https)
   * abrem o app quando ele está instalado e caem no navegador quando não
   * está, então não precisamos declarar esquemas de URL no Info.plist.
   */
  const openDirections = () => {
    if (!hasCoordinates) return;
    const destination = `${latitude},${longitude}`;
    const apps = [
      {
        name: 'Google Maps',
        url: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
      },
      { name: 'Waze', url: `https://waze.com/ul?ll=${destination}&navigate=yes` },
      ...(Platform.OS === 'ios'
        ? [
            {
              name: 'Mapas da Apple',
              url: `https://maps.apple.com/?daddr=${destination}&q=${encodeURIComponent(place.name)}`,
            },
          ]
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

  const goReview = () =>
    router.push({ pathname: '/review/new', params: { placeId: place.id } });

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 + spacing['4xl'] }}
      >
        <NomaVenueHero
          place={place}
          distanceKm={distanceKm}
          friends={visitedFriends}
          googlePhoto={place.googlePhoto}
          scrollY={scrollY}
          height={340}
        />

        {/* Faixa de contexto imediato: se dá para ir agora e quanto custa.
            São as duas perguntas que vêm antes de qualquer avaliação, e
            estavam enterradas na aba "Sobre". */}
        <View style={styles.strip}>
          {/* Só aparece quando dá para afirmar. `isOpenNow` nulo significa
              que a fonte não permitiu concluir — e dizer "fechado" sem saber
              é pior do que não dizer nada, porque manda a pessoa embora. */}
          {hours?.isOpenNow != null && (
            <View style={[styles.statusTag, hours.isOpenNow ? styles.open : styles.closedTag]}>
              {/* Ponto além da cor: o §11 não aceita aberto/fechado
                  distinguidos só pelo tom. */}
              <View
                style={[styles.statusDot, hours.isOpenNow ? styles.dotOpen : styles.dotClosed]}
              />
              <Text
                style={[styles.statusText, hours.isOpenNow ? styles.textOpen : styles.textClosed]}
                numberOfLines={1}
              >
                {hours.isOpenNow ? `Aberto · ${hours.todayLabel}` : 'Fechado agora'}
              </Text>
            </View>
          )}

          <View style={styles.priceTag}>
            <Text style={styles.priceLabel}>Média por pessoa</Text>
            <Text style={[styles.priceValue, tabularNums]}>
              {formatCurrency(place.averagePricePerPerson)}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          {/* Lugar fechado continua existindo, para quem tem avaliação antiga
              — mas a tela precisa dizer isso antes de qualquer outra coisa. */}
          {!!place.hiddenReason && (
            <View style={styles.closed}>
              <Text style={styles.closedTitle}>
                {place.hiddenReason === 'closed_permanently'
                  ? 'Fechado definitivamente'
                  : place.hiddenReason === 'closed_temporarily'
                    ? 'Fechado temporariamente'
                    : 'Fora das listagens'}
              </Text>
              <Text style={styles.closedText}>
                Este lugar não aparece mais nas buscas e no mapa. As avaliações de
                quem esteve lá continuam aqui.
              </Text>
            </View>
          )}

          {myVisits > 0 && (
            <View style={styles.myVisits}>
              <Text style={styles.myVisitsText}>
                {myVisits === 1
                  ? 'Você já veio aqui uma vez'
                  : `Você já veio aqui ${myVisits} vezes`}
              </Text>
            </View>
          )}

          <NomaTabs
            tabs={[
              { value: 'reviews', label: 'Avaliações', count: placeReviews.length || undefined },
              { value: 'about', label: 'Sobre' },
            ]}
            value={tab}
            onChange={setTab}
            style={styles.tabs}
          />

          {tab === 'reviews' && (
            <PlaceReviews place={place} reviews={placeReviews} friends={visitedFriends} />
          )}
          {tab === 'about' && <PlaceAbout place={place} onDirections={openDirections} />}

          <View style={styles.footer}>
            <Text
              style={styles.report}
              onPress={() =>
                router.push({
                  pathname: '/report-place',
                  params: { placeId: place.id, name: place.name },
                })
              }
            >
              Sugerir correção ou avisar que fechou
            </Text>
            <Text style={styles.credits}>
              Dados: © Overture Maps Foundation · © colaboradores do OpenStreetMap ·
              GeoSampa/PMSP
            </Text>
          </View>
        </View>
      </Animated.ScrollView>

      {/* Chrome de vidro sobre a foto. Fica fora do ScrollView para não
          rolar junto — é chrome, não conteúdo. */}
      <View style={[styles.topChrome, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <NomaIconButton
          variant="glass"
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
        <NomaIconButton
          variant="glass"
          icon={(c, s) => (
            <BookmarkIcon
              size={s}
              color={saved ? t.accent.ink : c}
              fill={saved ? t.accent.ink : undefined}
            />
          )}
          active={saved}
          onPress={() => toggleSaved(place.id, 'want_to_go')}
          accessibilityLabel={saved ? 'Remover dos salvos' : 'Salvar lugar'}
        />
      </View>

      {/* Rodapé fixo com as duas ações do §9. */}
      <View style={[styles.cta, { paddingBottom: insets.bottom + spacing.md }]}>
        <NomaButton
          label={saved ? 'Salvo' : 'Salvar'}
          variant="secondary"
          icon={(c, s) => (
            <BookmarkIcon
              size={s}
              color={c}
              fill={saved ? t.accent.ink : undefined}
            />
          )}
          onPress={() => toggleSaved(place.id, 'want_to_go')}
          style={{ flex: 1 }}
        />
        <NomaButton
          label={myVisits > 0 ? 'Avaliar de novo' : 'Avaliar'}
          icon={(c, s) => <EditIcon size={s} color={c} />}
          onPress={goReview}
          style={{ flex: 1.3 }}
        />
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  screen: {
    flex: 1,
    backgroundColor: t.bg.canvas,
  },
  missing: {
    paddingHorizontal: layout.screenPaddingH,
  },
  body: {
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.lg,
  },

  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingVertical: spacing.lg,
    backgroundColor: t.bg.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  open: {
    backgroundColor: t.bg.surfaceAlt,
  },
  closedTag: {
    backgroundColor: t.bg.surfaceAlt,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  dotOpen: {
    backgroundColor: t.status.success,
  },
  dotClosed: {
    backgroundColor: t.status.error,
  },
  statusText: {
    ...typography.bodyMedium,
  },
  textOpen: {
    color: t.status.success,
  },
  textClosed: {
    color: t.status.error,
  },
  priceTag: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    ...typography.micro,
    color: t.text.muted,
  },
  priceValue: {
    ...typography.h3,
    color: t.text.primary,
  },

  topChrome: {
    position: 'absolute',
    top: 0,
    left: layout.screenPaddingH,
    right: layout.screenPaddingH,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  closed: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.accent.subtle,
    marginBottom: spacing.lg,
    gap: 2,
  },
  closedTitle: {
    ...typography.bodyMedium,
    color: t.accent.ink,
  },
  closedText: {
    ...typography.caption,
    color: t.text.secondary,
  },

  myVisits: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: t.accent.subtle,
    marginBottom: spacing.md,
  },
  myVisitsText: {
    ...typography.micro,
    color: t.accent.ink,
  },

  tabs: {
    marginBottom: spacing.xl,
  },

  footer: {
    marginTop: spacing['4xl'],
    gap: spacing.md,
  },
  report: {
    ...typography.body,
    color: t.accent.ink,
  },
  credits: {
    ...typography.micro,
    color: t.text.muted,
  },

  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    backgroundColor: t.bg.surface,
    borderTopWidth: 1,
    borderTopColor: t.border.subtle,
    ...t.elevation.floating,
  },
}));
