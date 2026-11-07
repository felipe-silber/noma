import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { AmenityGrid } from '@/components/AmenityGrid';
import { ChevronRightIcon, NavigationIcon } from '@/components/icons/Icons';
import {
  NomaButton,
  NomaSectionHeader,
  radius,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';
import type { Place } from '@/types';
import { formatCurrency } from '@/utils/format';
import { getHoursInfo } from '@/utils/hours';

interface Props {
  place: Place;
  onDirections: () => void;
}

/**
 * Aba "Sobre" — §9.
 *
 * Os dados operacionais do lugar: descrição, faixa de preço, comodidades,
 * horário, endereço e rotas. O §9 os coloca DEPOIS das avaliações dos
 * amigos — por isso eles vivem numa aba própria em vez de empurrar as
 * avaliações para baixo na mesma rolagem.
 */
export function PlaceAbout({ place, onDirections }: Props) {
  const t = theme;
  const [hoursOpen, setHoursOpen] = useState(false);

  const hoursInfo = place.hours ? getHoursInfo(place.hours) : null;

  const { latitude, longitude } = place.coordinates ?? { latitude: NaN, longitude: NaN };
  // Lugares sem coordenada (ou com 0,0 de import quebrado) não ganham mapa.
  const hasCoordinates =
    Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  // Deriva um @ plausível a partir do nome quando o lugar não declara um.
  const instagramHandle = (
    place.instagram ?? place.name.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
  ).replace(/^@/, '');

  const openWebsite = () => {
    if (!place.website) return;
    const url = /^https?:\/\//.test(place.website) ? place.website : `https://${place.website}`;
    Linking.openURL(url).catch(() => undefined);
  };

  return (
    <View style={styles.wrap}>
      {!!place.description && <Text style={styles.description}>{place.description}</Text>}

      <View style={styles.priceRow}>
        <Text style={styles.priceLabel}>Preço médio por pessoa</Text>
        <Text style={[styles.priceValue, tabularNums]}>
          {formatCurrency(place.averagePricePerPerson)}
        </Text>
      </View>

      {!!place.amenities?.length && (
        <View style={styles.section}>
          <NomaSectionHeader title="Comodidades" />
          <AmenityGrid place={place} />
        </View>
      )}

      {/* ── Horário ──────────────────────────────────────────────────── */}
      {hoursInfo?.ok ? (
        <View style={styles.block}>
          <Pressable
            onPress={() => setHoursOpen((v) => !v)}
            style={styles.row}
            accessibilityRole="button"
            accessibilityState={{ expanded: hoursOpen }}
            accessibilityLabel={`Horário, hoje ${hoursInfo.todayLabel}`}
          >
            <Text style={styles.rowLabel}>Horário</Text>
            <View style={styles.rowRight}>
              <Text style={styles.rowValue}>{hoursInfo.todayLabel}</Text>
              <View style={hoursOpen ? styles.chevronUp : styles.chevron}>
                <ChevronRightIcon size={15} color={t.text.muted} />
              </View>
            </View>
          </Pressable>

          {hoursOpen && (
            <View style={styles.week}>
              {hoursInfo.week.map((d) => {
                const isToday = d.name === hoursInfo.todayName;
                return (
                  <View key={d.index} style={styles.dayRow}>
                    <Text style={[styles.dayName, isToday && styles.dayToday]}>{d.name}</Text>
                    <Text
                      style={[
                        styles.dayTime,
                        tabularNums,
                        isToday && styles.dayToday,
                        !d.isOpen && styles.dayClosed,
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
        !!place.hours && (
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Horário</Text>
            <Text style={styles.rowValue}>{place.hours}</Text>
          </View>
        )
      )}

      {!!place.website && (
        <Pressable onPress={openWebsite} style={styles.row} accessibilityRole="link">
          <Text style={styles.rowLabel}>Site</Text>
          <Text style={[styles.rowValue, styles.link]} numberOfLines={1}>
            {place.website}
          </Text>
        </Pressable>
      )}

      <Pressable
        onPress={() => Linking.openURL(`https://instagram.com/${instagramHandle}`)}
        style={styles.row}
        accessibilityRole="link"
      >
        <Text style={styles.rowLabel}>Instagram</Text>
        <Text style={[styles.rowValue, styles.link]} numberOfLines={1}>
          @{instagramHandle}
        </Text>
      </Pressable>

      {!!place.phone && (
        <Pressable
          onPress={() => Linking.openURL(`tel:${place.phone}`)}
          style={styles.row}
          accessibilityRole="link"
        >
          <Text style={styles.rowLabel}>Telefone</Text>
          <Text style={[styles.rowValue, styles.link]}>{place.phone}</Text>
        </Pressable>
      )}

      {/* ── Mapa ─────────────────────────────────────────────────────── */}
      {hasCoordinates && (
        <View style={styles.section}>
          <NomaSectionHeader title="Onde fica" subtitle={place.address || undefined} />
          <Pressable
            onPress={onDirections}
            style={styles.mapCard}
            accessibilityRole="button"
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
                <Marker coordinate={{ latitude, longitude }} pinColor={t.accent.fill} />
              </MapView>
            </View>
          </Pressable>

          <NomaButton
            label="Como chegar"
            variant="secondary"
            fullWidth
            icon={(c, s) => <NavigationIcon size={s} color={c} />}
            onPress={onDirections}
            style={styles.directions}
          />
        </View>
      )}
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    gap: spacing.lg,
  },
  description: {
    ...typography.bodyLg,
    color: t.text.secondary,
  },
  section: {
    marginTop: spacing.lg,
  },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  priceLabel: {
    ...typography.body,
    color: t.text.secondary,
  },
  priceValue: {
    ...typography.cardTitle,
    color: t.text.primary,
  },

  block: {
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: t.border.subtle,
  },
  rowLabel: {
    ...typography.body,
    color: t.text.secondary,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  rowValue: {
    ...typography.bodyMedium,
    color: t.text.primary,
    flexShrink: 1,
    textAlign: 'right',
  },
  link: {
    color: t.accent.ink,
  },
  chevron: {
    transform: [{ rotate: '90deg' }],
  },
  chevronUp: {
    transform: [{ rotate: '-90deg' }],
  },

  week: {
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  dayName: {
    ...typography.caption,
    color: t.text.secondary,
  },
  dayTime: {
    ...typography.caption,
    color: t.text.secondary,
  },
  dayToday: {
    ...typography.bodyMedium,
    fontSize: 12,
    color: t.text.primary,
  },
  dayClosed: {
    color: t.text.muted,
  },

  mapCard: {
    height: 170,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  directions: {
    marginTop: spacing.md,
  },
}));
