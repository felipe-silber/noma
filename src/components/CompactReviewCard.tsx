import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from './Avatar';
import { RestaurantImage } from './RestaurantImage';
import { HeartIcon, UsersIcon } from './icons/Icons';
import {
  NomaRatingBadge,
  PressableScale,
  radius,
  spacing,
  styled,
  tabularNums,
  theme,
  typography,
} from '@/design-system';
import { getPlaceById } from '@/data/places';
import { getUserById } from '@/data/users';
import type { Review } from '@/types';
import { relativeDate } from '@/utils/format';
import { visitLabel, type VisitInfo } from '@/utils/visits';
import { useGooglePhoto } from '@/features/googlePhotos/googlePhotos';

interface Props {
  review: Review;
  /**
   * Numeração da visita quando o autor avaliou o mesmo lugar mais de uma vez.
   * Um total de 1 não rende selo — não há o que distinguir.
   */
  visit?: VisitInfo;
  /**
   * Cartão completo — foto grande, texto e curtidas. É o formato de "Últimas
   * avaliações" no perfil, onde a avaliação é o conteúdo da seção e não um
   * item de uma lista de atividade.
   */
  detailed?: boolean;
}

/**
 * Uma avaliação, em dois formatos.
 *
 * A nota é sempre `individual`: é o que ESTA pessoa deu, não a média do
 * lugar. O §8 trata confundir as duas como erro, e este componente aparece
 * lado a lado com médias da comunidade na página do lugar — é justamente
 * onde a confusão aconteceria.
 *
 * Diferente do `NomaFriendActivityCard`, que é a peça do feed: lá a pergunta
 * é "o que meus amigos andaram fazendo", com curtir e salvar. Aqui a
 * pergunta é "o que foi dito sobre este lugar" ou "o que eu escrevi", e a
 * linha é mais densa de propósito.
 */
export function CompactReviewCard({ review, visit, detailed }: Props) {
  const t = theme;
  const user = review.user ?? getUserById(review.userId);
  const place = review.place ?? getPlaceById(review.placeId);
  // Antes do retorno abaixo: hook não pode ficar depois de um `return`. Só
  // pede a foto do Google quando a avaliação não tem foto própria.
  const google = useGooglePhoto(review.photos?.[0]?.uri ? undefined : place);
  if (!user || !place) return null;

  const photo = review.photos?.[0]?.uri;
  const companions = review.companions ?? [];
  const open = () => router.push(`/review/${review.id}`);

  if (detailed) {
    return (
      <PressableScale
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Sua avaliação de ${place.name}`}
        style={styles.card}
      >
        <View style={styles.cardHead}>
          <View style={styles.cardHeadText}>
            <Text style={styles.cardPlace} numberOfLines={1}>
              {place.name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {place.neighborhood} · há {relativeDate(review.createdAt)}
            </Text>
          </View>
          <NomaRatingBadge kind="individual" value={review.overallRating} size="md" />
        </View>

        {/* A proporção mora na caixa, não na imagem.
            O estilo base do RestaurantImage traz `height: '100%'`, que vence
            um `aspectRatio` passado por fora e resolve contra um pai sem
            altura definida — a foto estourava o card. Aqui a caixa tem a
            proporção e recorta, e a imagem só preenche. */}
        <View style={styles.cardPhotoBox}>
          <RestaurantImage
            uri={photo ?? google?.url ?? place.coverImage}
            name={place.name}
            category={place.category}
            source={photo || google ? undefined : place.coverImageSource}
            fromGoogle={!photo && !!google}
            borderRadius={0}
          />
        </View>

        {!!review.reviewText && (
          <Text style={styles.cardText} numberOfLines={6}>
            {review.reviewText}
          </Text>
        )}

        <View style={styles.likes}>
          <HeartIcon size={15} color={t.text.muted} />
          <Text style={[styles.sub, tabularNums]}>{review.likes}</Text>
        </View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Avaliação de ${user.name} sobre ${place.name}`}
      style={styles.row}
    >
      <RestaurantImage
        uri={photo ?? google?.url ?? place.coverImage}
        name={place.name}
        category={place.category}
        source={photo || google ? undefined : place.coverImageSource}
        fromGoogle={!photo && !!google}
        style={styles.thumb}
        borderRadius={radius.sm}
      />

      <View style={styles.body}>
        <View style={styles.whoRow}>
          <Avatar uri={user.avatar} size={20} />
          <Text style={styles.who} numberOfLines={1}>
            {user.username} · há {relativeDate(review.createdAt)}
          </Text>
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {place.name}
        </Text>

        {!!review.reviewText && (
          // Duas linhas, como o §5 pede para o card do feed. Uma só cortava
          // quase toda frase no meio da primeira oração.
          <Text style={styles.excerpt} numberOfLines={2}>
            {review.reviewText}
          </Text>
        )}

        {(companions.length > 0 || (visit && visit.total > 1)) && (
          <View style={styles.subRow}>
            {visit && visit.total > 1 && (
              <Text style={[styles.sub, tabularNums]} numberOfLines={1}>
                {visitLabel(visit.number)} de {visit.total}
              </Text>
            )}
            {companions.length > 0 && (
              <>
                <UsersIcon size={11} color={t.text.muted} />
                <Text style={styles.sub} numberOfLines={1}>
                  {companions.length === 1
                    ? `Com ${companions[0].name}`
                    : `Com ${companions.length} pessoas`}
                </Text>
              </>
            )}
          </View>
        )}
      </View>

      <NomaRatingBadge kind="individual" value={review.overallRating} size="sm" />
    </PressableScale>
  );
}

const styles = styled((t) => ({
  // ── Linha compacta ────────────────────────────────────────────────
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  thumb: {
    width: 72,
    height: 72,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  whoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  who: {
    ...typography.micro,
    color: t.text.muted,
    flexShrink: 1,
  },
  title: {
    ...typography.cardTitle,
    fontSize: 16,
    color: t.text.primary,
  },
  excerpt: {
    ...typography.caption,
    color: t.text.secondary,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 1,
  },
  sub: {
    ...typography.micro,
    color: t.text.muted,
  },

  // ── Cartão completo ───────────────────────────────────────────────
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardHeadText: {
    flex: 1,
    minWidth: 0,
  },
  cardPlace: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  meta: {
    ...typography.caption,
    color: t.text.secondary,
  },
  cardPhotoBox: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: t.bg.surfaceAlt,
  },
  cardText: {
    ...typography.body,
    color: t.text.primary,
  },
  likes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
}));
