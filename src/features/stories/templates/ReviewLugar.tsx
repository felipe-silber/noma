import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { fonts } from '@/theme';
import type { StoryReview } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { PlacePhoto, StoryAvatar, StoryFooter, fmt } from '../StoryParts';

/**
 * Layout · "Só o lugar" (o mais minimalista).
 * Sem foto de review: fundo creme, foto do LUGAR no centro, nome, nota e o rodapé "Avaliado no noma".
 * Do perfil aparece só a foto (sem @usuário), no topo do bloco.
 * Sem foto do lugar, a arte da marca ocupa o mesmo espaço.
 */
export function ReviewLugar({ d }: { d: StoryReview }) {
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: C.cream }}>
      {/* foto de perfil, sem nome de usuário */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 230, alignItems: 'center' }}>
        <StoryAvatar
          uri={d.author.avatarUri}
          name={d.author.username}
          size={132}
          style={{
            borderWidth: 6,
            borderColor: C.white,
            shadowColor: C.ink,
            shadowOpacity: 0.14,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 10 },
          }}
        />
      </View>

      {/* foto do lugar: 760 × 820, centralizada na horizontal (a sombra fica no invólucro) */}
      <View
        style={{
          position: 'absolute',
          left: 160,
          top: 412,
          width: 760,
          height: 820,
          borderRadius: 56,
          backgroundColor: '#6E2A35',
          shadowColor: C.ink,
          shadowOpacity: 0.22,
          shadowRadius: 70,
          shadowOffset: { width: 0, height: 30 },
        }}
      >
        <PlacePhoto uri={d.placePhotoUri} category={d.category} width={760} height={820} radius={56} />
      </View>

      <View style={{ position: 'absolute', left: 96, right: 96, top: 1278, alignItems: 'center', gap: 26 }}>
        <Text
          numberOfLines={2}
          style={{ fontFamily: fonts.heading, fontSize: 88, lineHeight: 92, color: C.ink, textAlign: 'center', letterSpacing: -0.9 }}
        >
          {d.placeName}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Svg width={64} height={64} viewBox="0 0 24 24">
            <Path
              d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"
              fill={C.brand}
              stroke={C.brand}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </Svg>
          <Text style={{ fontFamily: fonts.heading, fontSize: 104, lineHeight: 94, color: C.brand }}>{fmt(d.overall)}</Text>
        </View>
      </View>

      <StoryFooter color={C.brand} />
    </View>
  );
}
