import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Avatar } from '@/components/Avatar';
import { BookmarkIcon, HeartIcon } from '@/components/icons/Icons';
import type { Review } from '@/types';
import { relativeDate } from '@/utils/format';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { tabularNums, typography } from '../tokens/typography';
import { NomaIconButton } from './NomaIconButton';
import { NomaRatingBadge } from './NomaRatingBadge';
import { PressableScale } from './PressableScale';

interface Props {
  review: Review;
  saved?: boolean;
  onPress?: () => void;
  onPressPlace?: () => void;
  onPressUser?: () => void;
  onToggleLike?: () => void;
  onToggleSave?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Card de atividade de amigo — §7 `NomaFriendActivityCard`.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * DUAS PROIBIÇÕES EXPLÍCITAS DO DESIGN SYSTEM
 *
 * 1. SEM COMENTÁRIOS. O §7, o §9 e o §14 dizem o mesmo três vezes: curtir e
 *    salvar, e nada de responder. Não adicione um ícone de balão aqui.
 *
 * 2. A NOTA É INDIVIDUAL. É a nota que esta pessoa deu, não a média do
 *    lugar — por isso `kind="individual"`, que não mostra contagem. O §8
 *    trata confundir as duas como erro, não como detalhe.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * O §5 acrescenta que "presença ou ausência de comentário não cria espaços
 * vazios": o texto e a foto são blocos condicionais de verdade, e o card
 * fecha em volta do que existe.
 */
export function NomaFriendActivityCard({
  review,
  saved,
  onPress,
  onPressPlace,
  onPressUser,
  onToggleLike,
  onToggleSave,
  style,
}: Props) {
  const t = theme;
  const user = review.user;
  const place = review.place;
  const photo = review.photos?.[0]?.uri;
  const hasText = !!review.reviewText?.trim();

  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <PressableScale
          onPress={onPressUser}
          accessibilityRole="button"
          accessibilityLabel={`Perfil de ${user?.name ?? 'usuário'}`}
        >
          <Avatar uri={user?.avatar} size={38} />
        </PressableScale>

        <View style={styles.headerText}>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name ?? 'Alguém'}
          </Text>

          {/* A ação, não só o nome: "avaliou X" é o que torna o feed legível
              como atividade em vez de uma lista de cards soltos. */}
          <Text style={styles.action} numberOfLines={1}>
            avaliou{' '}
            <Text style={styles.placeName} onPress={onPressPlace}>
              {place?.name ?? 'um lugar'}
            </Text>
          </Text>
        </View>

        <View style={styles.headerRight}>
          <NomaRatingBadge kind="individual" value={review.overallRating} size="md" />
          <Text style={[styles.time, tabularNums]}>{relativeDate(review.createdAt)}</Text>
        </View>
      </View>

      {photo && (
        <PressableScale onPress={onPress} accessibilityRole="imagebutton" accessibilityLabel="Ver avaliação">
          <Image
            source={{ uri: photo }}
            style={styles.photo}
            contentFit="cover"
            transition={180}
            accessibilityIgnoresInvertColors
          />
        </PressableScale>
      )}

      {hasText && (
        <Text style={styles.text} numberOfLines={2} onPress={onPress}>
          {review.reviewText}
        </Text>
      )}

      <View style={styles.actions}>
        <NomaIconButton
          icon={(c, s) => (
            <HeartIcon
              size={s}
              color={review.likedByMe ? t.status.error : c}
              fill={review.likedByMe ? t.status.error : undefined}
            />
          )}
          onPress={onToggleLike}
          active={review.likedByMe}
          size="sm"
          accessibilityLabel={review.likedByMe ? 'Remover curtida' : 'Curtir'}
        />
        {review.likes > 0 && (
          <Text style={[styles.count, tabularNums]}>{review.likes}</Text>
        )}

        <View style={{ flex: 1 }} />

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
          accessibilityLabel={saved ? 'Remover dos salvos' : 'Salvar lugar'}
        />
      </View>
    </View>
  );
}

const styles = styled((t) => ({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    ...typography.bodyMedium,
    color: t.text.primary,
  },
  action: {
    ...typography.caption,
    color: t.text.secondary,
  },
  placeName: {
    ...typography.caption,
    color: t.accent.ink,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  time: {
    ...typography.micro,
    color: t.text.muted,
  },
  photo: {
    width: '100%',
    // Horizontal (§5), não quadrada: o feed é de ambientes e mesas, que são
    // cenas largas.
    aspectRatio: 16 / 10,
    borderRadius: radius.sm,
    backgroundColor: t.bg.surfaceAlt,
  },
  text: {
    ...typography.body,
    color: t.text.primary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  count: {
    ...typography.caption,
    color: t.text.secondary,
  },
}));
