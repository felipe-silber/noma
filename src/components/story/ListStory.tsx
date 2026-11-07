import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { typography } from '@/theme';
import { Place, User } from '@/types';
import { PlaceImage } from '../RestaurantImage';
import { Avatar } from '../Avatar';
import { INK, INK_FAINT, INK_SOFT, RULE, StoryBackdrop } from './StoryBackdrop';
import { STORY_HEIGHT } from './StoryStage';

/** Quantos lugares do ranking cabem no card. */
const MAX_ROWS = 10;

/*
 * O card tem altura fixa, então as linhas são dimensionadas a partir do espaço
 * que sobra — em vez de faixas fixas que quebram quando a lista cresce. Os
 * valores abaixo são a altura do que não é linha, medida a partir do layout:
 * topo (padding + marca + régua + título de 2 linhas + "N lugares") e rodapé
 * (divisória + avatar + padding).
 */
const CHROME_TOP = 40 + 34 + 14 + 26 + 100 + 22;
const CHROME_BOTTOM = 20 + 1 + 38 + 40;
const ROWS_TOP = 24;
/** Altura da linha "+ N lugares", com o respiro antes do rodapé. */
const REST_BLOCK = 16 + 18 + 20;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Métricas das linhas para caber `rows` itens no espaço restante. */
function density(rows: number, hasRest: boolean) {
  const available =
    STORY_HEIGHT - CHROME_TOP - CHROME_BOTTOM - ROWS_TOP - (hasRest ? REST_BLOCK : 0);
  const perRow = available / Math.max(rows, 1);
  const gap = perRow > 55 ? 12 : perRow > 42 ? 10 : perRow > 32 ? 8 : 5;
  const thumb = clamp(Math.floor(perRow) - gap, 20, 56);
  return {
    gap,
    thumb,
    // O bairro só cabe quando a miniatura ainda é grande o bastante.
    showMeta: thumb >= 42,
    name: clamp(Math.round(thumb / 2.7), 13, 21),
    rank: clamp(Math.round(thumb / 2.2), 13, 26),
  };
}

interface Props {
  title: string;
  places: Place[];
  author?: User;
  /** Total real da lista — pode ser maior do que o que coube no card. */
  totalPlaces: number;
}

/**
 * Story de uma lista: o título domina e embaixo vem o ranking dos lugares,
 * numerado. É a informação que faz alguém querer abrir a lista.
 */
export function ListStory({ title, places, author, totalPlaces }: Props) {
  const rows = places.slice(0, MAX_ROWS);
  const rest = totalPlaces - rows.length;
  const d = density(rows.length, rest > 0);

  return (
    <StoryBackdrop>
      <View style={styles.frame}>
        <Text style={styles.brand}>noma</Text>
        <View style={styles.rule} />

        {/* Duas linhas no máximo: é o que o cálculo de espaço acima assume. */}
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        <Text style={styles.meta}>
          {totalPlaces} {totalPlaces === 1 ? 'lugar' : 'lugares'}
        </Text>

        <View style={[styles.rows, { gap: d.gap }]}>
          {rows.map((place, i) => (
            <View key={place.id} style={styles.row}>
              <Text style={[styles.rank, { fontSize: d.rank, lineHeight: d.rank + 4 }]}>
                {String(i + 1).padStart(2, '0')}
              </Text>
              <PlaceImage
                place={place}
                style={[styles.thumb, { width: d.thumb, height: d.thumb }]}
                borderRadius={d.thumb / 4}
                capture
              />
              <View style={styles.rowBody}>
                <Text
                  style={[styles.placeName, { fontSize: d.name, lineHeight: d.name + 6 }]}
                  numberOfLines={1}
                >
                  {place.name}
                </Text>
                {d.showMeta && (
                  <Text style={styles.rowMetaText} numberOfLines={1}>
                    {place.neighborhood} · {place.city}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>

        {rest > 0 && (
          <Text style={styles.rest}>
            + {rest} {rest === 1 ? 'lugar' : 'lugares'} na lista completa
          </Text>
        )}

        <View style={styles.footer}>
          {author && (
            <View style={styles.avatar}>
              <Avatar uri={author.avatar} size={38} />
            </View>
          )}
          <Text style={styles.author} numberOfLines={1}>
            {author ? `@${author.username}` : 'noma'}
          </Text>
        </View>
      </View>
    </StoryBackdrop>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 40,
    paddingBottom: 40,
  },
  brand: {
    ...typography['display-hero'],
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1.4,
    color: INK,
  },
  rule: {
    height: 1,
    backgroundColor: RULE,
    marginTop: 14,
    marginBottom: 26,
  },
  title: {
    ...typography['display-hero'],
    fontSize: 42,
    lineHeight: 50,
    letterSpacing: -1.4,
    color: INK,
  },
  meta: {
    ...typography['body-lg'],
    fontSize: 15,
    color: INK_SOFT,
    marginTop: 4,
  },
  rows: {
    marginTop: ROWS_TOP,
    // o gap vem de `density`.
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rank: {
    ...typography['display-hero'],
    letterSpacing: -0.5,
    color: INK_FAINT,
    width: 34,
  },
  thumb: {
    backgroundColor: 'rgba(246,239,232,0.12)',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  placeName: {
    ...typography['display-hero'],
    letterSpacing: -0.4,
    color: INK,
  },
  rowMetaText: {
    ...typography['body-md'],
    fontSize: 12,
    color: INK_SOFT,
    flexShrink: 1,
  },
  rest: {
    ...typography['body-md'],
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(246,239,232,0.88)',
    marginTop: 16,
    // Respiro antes da linha do rodapé.
    marginBottom: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 'auto',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: RULE,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: 'rgba(246,239,232,0.15)',
  },
  author: {
    ...typography['body-lg'],
    fontSize: 17,
    fontWeight: '400',
    color: INK,
    flex: 1,
  },
});
