import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts } from '@/theme';
import type { StoryReview } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { PlacePhoto, StoryFooter, StoryGlass, StoryStars, StoryUserLine, fmt } from '../StoryParts';
import { t } from './textStyles';

/** Layout 1 · "Com foto": foto cheia + card com nome, nota, trecho e 3 notas secundárias. */
export function ReviewPhoto({ d }: { d: StoryReview }) {
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: '#2a0a12' }}>
      <PlacePhoto uri={d.photoUri} category={d.category} width={STORY_W} height={STORY_H} anchorY={0.3} style={{ position: 'absolute', top: 0, left: 0 }} />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={['rgba(30,6,12,0.45)', 'rgba(30,6,12,0)', 'rgba(30,6,12,0)', 'rgba(30,6,12,0.78)']}
        locations={[0, 0.22, 0.42, 1]}
      />

      <StoryUserLine
        onDark
        username={d.author.username}
        avatarUri={d.author.avatarUri}
        sub={`avaliou em ${d.dateLabel}`}
        style={{ position: 'absolute', left: 96, right: 96, top: 806 }}
      />

      <StoryGlass
        radius={64}
        style={{ position: 'absolute', left: 72, right: 72, top: 930, paddingHorizontal: 64, paddingTop: 60, paddingBottom: 56, gap: 34 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 30 }}>
          <View style={{ flex: 1, gap: 12 }}>
            <Text numberOfLines={2} style={[t.name, { fontSize: 82, lineHeight: 84 }]}>
              {d.placeName}
            </Text>
            {!!d.cuisine && (
              <Text style={t.meta}>
                {d.cuisine} · {d.neighborhood}
              </Text>
            )}
          </View>
          <Text style={[t.name, { fontSize: 132, lineHeight: 120 }]}>{fmt(d.overall)}</Text>
        </View>
        <StoryStars value={d.overall} size={64} on={C.white} off={C.starOffOnDark} gap={10} />
        {!!d.excerpt && (
          <>
            <View style={{ height: 2, backgroundColor: 'rgba(255,255,255,0.28)' }} />
            <Text numberOfLines={3} style={t.quote}>
              “{d.excerpt}”
            </Text>
          </>
        )}
        <View style={{ flexDirection: 'row', gap: 20 }}>
          {([['Comida', d.food], ['Serviço', d.service], ['Ambiente', d.ambience]] as const).map(([l, v]) => (
            <View key={l} style={{ flex: 1, gap: 10 }}>
              <Text style={{ fontFamily: fonts.body, fontSize: 26, color: 'rgba(255,255,255,0.82)' }}>{l}</Text>
              <StoryStars value={v} size={30} on={C.white} off={C.starOffOnDark} gap={4} />
            </View>
          ))}
        </View>
      </StoryGlass>

      <StoryFooter color={C.white} />
    </View>
  );
}
