import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { BookmarkIcon, ForkKnifeIcon } from '@/components/icons/Icons';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { NomaIconButton } from './NomaIconButton';
import { PressableScale } from './PressableScale';

interface Props {
  title: string;
  /** Quem montou a lista. */
  authorName?: string;
  coverImage?: string | null;
  placeCount: number;
  savedCount?: number;
  saved?: boolean;
  /**
   * Por que esta lista está sendo mostrada. Só em recomendação — substitui
   * o nome do autor na linha de cima, porque o motivo normalmente JÁ cita
   * o autor ("De Helena, que você segue") e repetir seria redundante.
   */
  reason?: string;
  onPress?: () => void;
  onToggleSave?: () => void;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Card de lista em alta — §7 `NomaTrendingListCard`.
 *
 * "Foto, título, criador, lugares, salvos" (§7). Formato horizontal: a lista
 * é um objeto de curadoria, e o nome de quem a montou é parte do que faz
 * alguém abri-la — por isso o autor tem linha própria e não vira metadado
 * espremido no rodapé.
 */
export function NomaTrendingListCard({
  title,
  authorName,
  coverImage,
  placeCount,
  savedCount,
  saved,
  reason,
  onPress,
  onToggleSave,
  width,
  style,
}: Props) {
  const t = theme;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Lista ${title}${authorName ? `, por ${authorName}` : ''}`}
      style={[styles.card, width ? { width } : null, style]}
    >
      <View style={styles.cover}>
        {coverImage ? (
          <Image
            source={{ uri: coverImage }}
            style={styles.image}
            contentFit="cover"
            transition={180}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <ForkKnifeIcon size={22} color={t.text.onAccent} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        {reason ? (
          <Text style={styles.author} numberOfLines={1}>
            {reason}
          </Text>
        ) : (
          !!authorName && (
            <Text style={styles.author} numberOfLines={1}>
              Por {authorName}
            </Text>
          )
        )}

        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>

        <View style={styles.stats}>
          <Text style={[styles.stat, tabularNums]}>
            {placeCount} {placeCount === 1 ? 'lugar' : 'lugares'}
          </Text>
          {savedCount !== undefined && savedCount > 0 && (
            <>
              <Text style={styles.dot}>·</Text>
              <Text style={[styles.stat, tabularNums]}>
                {savedCount} {savedCount === 1 ? 'salvo' : 'salvos'}
              </Text>
            </>
          )}
        </View>
      </View>

      {onToggleSave && (
        <NomaIconButton
          icon={(c, s) => (
            <BookmarkIcon
              size={s}
              color={saved ? t.accent.ink : c}
              fill={saved ? t.accent.ink : undefined}
            />
          )}
          onPress={onToggleSave}
          active={saved}
          size="sm"
          accessibilityLabel={saved ? `Remover lista ${title} dos salvos` : `Salvar lista ${title}`}
        />
      )}
    </PressableScale>
  );
}

const styles = styled((t) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  cover: {
    width: 76,
    height: 76,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    backgroundColor: t.accent.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  author: {
    ...typography.micro,
    color: t.accent.ink,
  },
  title: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: 2,
  },
  stat: {
    ...typography.caption,
    color: t.text.secondary,
  },
  dot: {
    ...typography.caption,
    color: t.text.muted,
  },
}));
