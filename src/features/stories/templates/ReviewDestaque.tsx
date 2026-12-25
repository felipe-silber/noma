import React from 'react';
import { Text, View } from 'react-native';
import { fonts } from '@/theme';
import { BiteMark } from '@/ui';
import type { StoryReview } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { PlacePhoto, StoryFooter, StoryGlass, StoryStars, StoryUserLine, fmt } from '../StoryParts';

/** Layout 3 · "Em destaque": fundo creme, aspas grandes, a frase e um card com o lugar. */
export function ReviewDestaque({ d }: { d: StoryReview }) {
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: C.cream, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -260, top: -200 }}>
        <BiteMark size={900} color="#F0E1DB" strokeWidth={16} />
      </View>

      <StoryUserLine
        onDark={false}
        username={d.author.username}
        avatarUri={d.author.avatarUri}
        sub={d.withLabel ? `foi com ${d.withLabel}` : `avaliou em ${d.dateLabel}`}
        style={{ position: 'absolute', left: 96, right: 96, top: 380 }}
      />

      <View style={{ position: 'absolute', left: 96, right: 96, top: 520, gap: 40 }}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 240, lineHeight: 240, height: 110, color: C.brand }}>“</Text>
        {!!d.excerpt && (
          <Text
            numberOfLines={5}
            style={{ fontFamily: fonts.headingMedium, fontSize: 76, lineHeight: 90, color: C.ink, letterSpacing: -0.76 }}
          >
            {d.excerpt}
          </Text>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
          <StoryStars value={d.overall} size={58} on={C.brand} off={C.starOffOnLight} gap={8} />
          <Text style={{ fontFamily: fonts.heading, fontSize: 58, color: C.brand }}>{fmt(d.overall)}</Text>
        </View>
      </View>

      <StoryGlass
        light
        radius={52}
        style={{ position: 'absolute', left: 72, right: 72, top: 1290, padding: 30, flexDirection: 'row', alignItems: 'center', gap: 34 }}
      >
        <PlacePhoto uri={d.placePhotoUri} category={d.category} width={200} height={200} radius={36} />
        <View style={{ flex: 1, gap: 12 }}>
          <Text numberOfLines={2} style={{ fontFamily: fonts.heading, fontSize: 56, lineHeight: 59, color: C.ink }}>
            {d.placeName}
          </Text>
          {!!d.cuisine && (
            <Text style={{ fontFamily: fonts.body, fontSize: 30, color: C.inkMuted }}>
              {d.cuisine} · {d.neighborhood}
            </Text>
          )}
        </View>
      </StoryGlass>

      <StoryFooter color={C.brand} />
    </View>
  );
}
