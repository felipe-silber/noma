import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { StoryReview } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { PlacePhoto, StoryFooter, StoryGlass, StoryUserLine, fmt } from '../StoryParts';
import { t } from './textStyles';

/** Layout 2 · "Mínimo": no card só nome do restaurante, nota geral e o trecho. */
export function ReviewMinimo({ d }: { d: StoryReview }) {
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: '#2a0a12' }}>
      <PlacePhoto uri={d.photoUri} category={d.category} width={STORY_W} height={STORY_H} anchorY={0.3} style={{ position: 'absolute', top: 0, left: 0 }} />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={['rgba(30,6,12,0.40)', 'rgba(30,6,12,0)', 'rgba(30,6,12,0)', 'rgba(30,6,12,0.74)']}
        locations={[0, 0.22, 0.48, 1]}
      />

      <StoryUserLine
        onDark
        username={d.author.username}
        avatarUri={d.author.avatarUri}
        sub={`avaliou em ${d.dateLabel}`}
        style={{ position: 'absolute', left: 96, right: 96, top: 956 }}
      />

      <StoryGlass
        radius={64}
        style={{ position: 'absolute', left: 72, right: 72, top: 1080, paddingHorizontal: 64, paddingTop: 60, paddingBottom: 64, gap: 38 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 30 }}>
          <Text numberOfLines={2} style={[t.name, { flex: 1, fontSize: 86, lineHeight: 88 }]}>
            {d.placeName}
          </Text>
          <Text style={[t.name, { fontSize: 136, lineHeight: 122 }]}>{fmt(d.overall)}</Text>
        </View>
        {!!d.excerpt && (
          <>
            <View style={{ height: 2, backgroundColor: 'rgba(255,255,255,0.28)' }} />
            <Text numberOfLines={3} style={[t.quote, { fontSize: 48, lineHeight: 63 }]}>
              “{d.excerpt}”
            </Text>
          </>
        )}
      </StoryGlass>

      <StoryFooter color={C.white} />
    </View>
  );
}
