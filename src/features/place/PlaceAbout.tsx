import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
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
import { resolvePlaceHours } from '@/utils/placeHours';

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

  const hoursInfo = resolvePlaceHours(place);

  const { latitude, longitude } = place.coordinates ?? { latitude: NaN, longitude: NaN };
  // Lugares sem coordenada (ou com 0,0 de import quebrado) não ganham mapa.
  const hasCoordinates =
    Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  // Só mostra Instagram quando o lugar tem um registrado. Antes o app inventava
  // um @ a partir do nome, e mais de 90% dos lugares exibiam um perfil que não
  // era deles — dado falso apresentado como fato.
  const instagramHandle = place.instagram?.replace(/^@/, '').trim() || null;

  const openWebsite = () => {
    if (!place.website) return;
    const url = /^https?:\/\//.test(place.website) ? place.website : `https://${place.website}`;
    Linking.openURL(url).catch(() => undefined);
  };

  return (
    <View style={styles.wrap}>
      {!!place.description && <Text style={styles.description}>{place.description}</Text>}

      {!!place.amenities?.length && (
        <View style={styles.section}>
          <NomaSectionHeader title="Comodidades" />
          <AmenityGrid place={place} />
        </View>
      )}

      {/* ── Horário ──────────────────────────────────────────────────── */}
      {hoursInfo ? (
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
                const isToday = d.label === hoursInfo.todayLabel && d.label !== '';
                const fechado = /fechado/i.test(d.label) || d.label === '';
                return (
                  <View key={d.name} style={styles.dayRow}>
                    <Text style={[styles.dayName, isToday && styles.dayToday]}>{d.name}</Text>
                    <Text
                      style={[
                        styles.dayTime,
                        tabularNums,
                        isToday && styles.dayToday,
                        fechado && styles.dayClosed,
                      ]}
                    >
                      {d.label || 'Fechado'}
                    </Text>
                  </View>
                );
              })}

              {/* Crédito exigido pelas políticas da Places API: conteúdo do
                  Google exibido fora de um mapa do Google precisa atribuir ao
                  "Google Maps". Só aparece quando o horário veio de lá — o do
                  OpenStreetMap já é creditado em Ajustes › Créditos. */}
              {hoursInfo.source === 'google' && (
                <Text style={styles.hoursCredit}>Horário: Google Maps</Text>
              )}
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

      {!!instagramHandle && (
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
      )}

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

      {/* ── Onde fica ─────────────────────────────────────────────────
          Sem prévia de mapa, de propósito.

          O app usa Apple Maps (`PROVIDER_DEFAULT`), e o §14.2 dos Termos
          Específicos do Google Maps proíbe exibir conteúdo da Places API
          junto de um mapa que não seja do Google. Esta tela é a única que
          mostra foto do Google — então ela não pode ter mapa.

          A perda é pequena: a prévia era decorativa (`pointerEvents="none"`)
          e só levava ao mesmo lugar que o botão abaixo. O endereço continua
          no subtítulo, e "Como chegar" abre o mapa do sistema, num app
          separado — o que o §14.2 não alcança. */}
      {hasCoordinates && (
        <View style={styles.section}>
          <NomaSectionHeader title="Onde fica" subtitle={place.address || undefined} />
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
  hoursCredit: {
    ...typography.micro,
    color: t.text.muted,
    marginTop: spacing.sm,
  },

  directions: {
    marginTop: spacing.md,
  },
}));
