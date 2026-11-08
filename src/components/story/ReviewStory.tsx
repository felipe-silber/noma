import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { lightTheme, typography } from '@/design-system';
import { Place, Review, User } from '@/types';
import { StarIcon, StarOutline, StarHalfIcon } from '../icons/Icons';
import { PlaceImage } from '../RestaurantImage';
import { Avatar } from '../Avatar';
import { INK, INK_SOFT, StoryBackdrop } from './StoryBackdrop';
import { STORY_WIDTH } from './StoryStage';

/*
 * Sempre o ouro do tema CLARO.
 *
 * O story é uma imagem exportada, não uma tela: ele é visto no Instagram de
 * outra pessoa, fora de qualquer tema. Usar o token ativo faria a mesma
 * avaliação gerar duas artes diferentes dependendo de como quem compartilha
 * configurou o próprio app.
 */
const GOLD = lightTheme.rating.fill;

/** Largura da foto — o card respira nas laterais em vez de sangrar na borda. */
const PHOTO_WIDTH = STORY_WIDTH - 72;
/** A foto é levemente mais larga do que alta, como no layout aprovado. */
const PHOTO_HEIGHT = Math.round(PHOTO_WIDTH / 1.2);
const AVATAR = 58;

const score = (v: number) => v.toFixed(1).replace('.', ',');

function Stars({ value }: { value: number }) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: 5 }, (_, i) => {
        const filled = value >= i + 1;
        const half = !filled && value >= i + 0.5;
        if (filled) return <StarIcon key={i} size={26} color={GOLD} />;
        if (half) return <StarHalfIcon key={i} size={26} color={GOLD} trackColor={INK_SOFT} />;
        return <StarOutline key={i} size={26} color={INK_SOFT} />;
      })}
    </View>
  );
}

interface Props {
  review: Review;
  place: Place;
  author: User;
}

/**
 * Story de um review.
 *
 * O card é um retrato do lugar: foto, nome, onde fica e a nota — nessa ordem de
 * importância, centralizados. O avatar de quem avaliou fica sobre a foto, que é
 * a única pista de autoria que a peça precisa. Sub-notas e texto ficam de fora
 * de propósito: numa tela de story o que é lido em um segundo é a nota.
 */
export function ReviewStory({ review, place, author }: Props) {
  return (
    <StoryBackdrop>
      <View style={styles.frame}>
        <Text style={styles.brand}>noma</Text>

        <View style={styles.body}>
          <View style={styles.photoBlock}>
            <PlaceImage place={place} style={styles.photo} borderRadius={26} capture />
            {/* Metade do avatar passa da borda de cima da foto. */}
            <View style={styles.avatar}>
              <Avatar uri={author.avatar} size={AVATAR - 6} />
            </View>
          </View>

          <Text style={styles.place} numberOfLines={2}>{place.name}</Text>
          <Text style={styles.placeMeta} numberOfLines={1}>
            {place.neighborhood} · {place.city}
          </Text>

          <Text style={styles.rating}>{score(review.overallRating)}</Text>
          <Stars value={review.overallRating} />
        </View>
      </View>
    </StoryBackdrop>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 40,
    paddingBottom: 44,
  },
  brand: {
    ...typography.display,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -1.2,
    color: INK,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBlock: {
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
    borderRadius: 26,
    backgroundColor: 'rgba(246,239,232,0.10)',
    // O avatar é desenhado para fora do bloco, então nada pode ser cortado aqui.
    marginTop: AVATAR / 2,
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 26,
  },
  avatar: {
    position: 'absolute',
    top: -AVATAR / 2,
    alignSelf: 'center',
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 3,
    borderColor: INK,
    backgroundColor: 'rgba(246,239,232,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  place: {
    ...typography.display,
    fontSize: 38,
    lineHeight: 46,
    letterSpacing: -0.8,
    color: INK,
    textAlign: 'center',
    marginTop: 26,
  },
  placeMeta: {
    ...typography.bodyLg,
    fontSize: 15,
    color: INK_SOFT,
    textAlign: 'center',
    marginTop: 2,
  },
  rating: {
    ...typography.display,
    fontSize: 84,
    lineHeight: 96,
    letterSpacing: -3,
    color: INK,
    textAlign: 'center',
    marginTop: 26,
  },
  stars: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
});
