import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@/design-system';
import type { Place, User } from '@/types';
import { Avatar } from '../Avatar';
import { PlaceImage } from '../RestaurantImage';
import { INK, INK_FAINT, INK_SOFT, RULE, StoryBackdrop } from './StoryBackdrop';

/**
 * Quantos lugares entram no card.
 *
 * Eram dez, com as linhas encolhendo para caber — a miniatura chegava a
 * 20pt e o bairro sumia. Cinco cabem no tamanho certo, e o que fica de fora
 * vira o convite para abrir a lista, que é o trabalho de um story.
 */
const MAX_ROWS = 5;

const THUMB = 56;

interface Props {
  title: string;
  places: Place[];
  author?: User;
  /** Total real da lista — maior do que o que cabe no card. */
  totalPlaces: number;
}

/**
 * Story de uma lista.
 *
 * Com cinco linhas de tamanho fixo some todo o cálculo de densidade que a
 * versão anterior precisava: não há mais miniatura de 20pt nem fonte
 * interpolada. O card tem a mesma hierarquia do app — Fraunces no título,
 * numeração em bordô claro, metadados em Inter.
 */
export function ListStory({ title, places, author, totalPlaces }: Props) {
  const rows = places.slice(0, MAX_ROWS);
  const rest = Math.max(0, totalPlaces - rows.length);

  return (
    <StoryBackdrop>
      <View style={styles.frame}>
        <View style={styles.head}>
          <Text style={styles.brand}>noma</Text>
          <Text style={styles.kicker}>LISTA</Text>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={3}>
            {title}
          </Text>
          <Text style={styles.meta}>
            {totalPlaces} {totalPlaces === 1 ? 'lugar' : 'lugares'}
          </Text>
        </View>

        <View style={styles.rows}>
          {rows.map((place, i) => (
            <View key={place.id} style={styles.row}>
              <Text style={styles.rank}>{String(i + 1).padStart(2, '0')}</Text>
              <PlaceImage
                place={place}
                style={styles.thumb}
                borderRadius={14}
                capture
              />
              <View style={styles.rowBody}>
                <Text style={styles.placeName} numberOfLines={1}>
                  {place.name}
                </Text>
                <Text style={styles.rowMeta} numberOfLines={1}>
                  {place.neighborhood}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {rest > 0 && (
          <View style={styles.restBlock}>
            <Text style={styles.restCount}>+{rest}</Text>
            <Text style={styles.restText}>
              {rest === 1 ? 'outro lugar na lista' : 'outros lugares na lista'}
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          {author && (
            <View style={styles.avatar}>
              <Avatar uri={author.avatar} size={40} />
            </View>
          )}
          <View style={styles.footerText}>
            <Text style={styles.footerLabel}>Lista de</Text>
            <Text style={styles.author} numberOfLines={1}>
              {author ? `@${author.username}` : 'noma'}
            </Text>
          </View>
        </View>
      </View>
    </StoryBackdrop>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 44,
    paddingBottom: 44,
  },

  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  brand: {
    ...typography.h2,
    fontSize: 28,
    letterSpacing: -1,
    color: INK,
  },
  kicker: {
    ...typography.micro,
    letterSpacing: 2.4,
    color: INK_FAINT,
  },

  titleBlock: {
    marginTop: 36,
    gap: 6,
  },
  title: {
    ...typography.display,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.4,
    color: INK,
  },
  meta: {
    ...typography.bodyLg,
    color: INK_SOFT,
  },

  rows: {
    marginTop: 40,
    gap: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  rank: {
    ...typography.h3,
    fontSize: 18,
    letterSpacing: 0,
    color: INK_FAINT,
    width: 26,
    fontVariant: ['tabular-nums'],
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    backgroundColor: 'rgba(246,239,232,0.12)',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  placeName: {
    ...typography.cardTitle,
    fontSize: 19,
    color: INK,
  },
  rowMeta: {
    ...typography.caption,
    color: INK_SOFT,
  },

  restBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: RULE,
  },
  restCount: {
    ...typography.h3,
    color: INK,
    fontVariant: ['tabular-nums'],
  },
  restText: {
    ...typography.body,
    color: INK_SOFT,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 'auto',
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: RULE,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(246,239,232,0.15)',
  },
  footerText: {
    flex: 1,
    minWidth: 0,
  },
  footerLabel: {
    ...typography.micro,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: INK_FAINT,
  },
  author: {
    ...typography.cardTitle,
    fontSize: 18,
    color: INK,
  },
});
