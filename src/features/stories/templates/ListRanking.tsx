import React from 'react';
import { Text, View } from 'react-native';
import { fonts } from '@/theme';
import { BiteMark } from '@/ui';
import type { StoryList } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { PlacePhoto, StoryFooter, StoryGlass, fmt } from '../StoryParts';

/** Layout 4 · lista "Ranking": fundo bordô, título grande e card com o top 5. */
export function ListRanking({ d }: { d: StoryList }) {
  const top = d.places.slice(0, 5);
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: C.brand, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -330, top: -260 }}>
        <BiteMark size={980} color="#6E1B2D" strokeWidth={16} />
      </View>

      <View style={{ position: 'absolute', left: 96, right: 96, top: 250, gap: 26 }}>
        <StoryGlass radius={99} style={{ alignSelf: 'flex-start', height: 64, paddingHorizontal: 28, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 26, letterSpacing: 1.6, color: C.white }}>
            {d.ranked ? `TOP ${top.length} · LISTA RANQUEADA` : `${top.length} LUGARES · LISTA`}
          </Text>
        </StoryGlass>
        <Text numberOfLines={2} style={{ fontFamily: fonts.heading, fontSize: 120, lineHeight: 120, letterSpacing: -1.8, color: C.sand }}>
          {d.title}
        </Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 32, color: 'rgba(247,240,234,0.8)' }}>
          por @{d.author.username} · {d.places.length} {d.places.length === 1 ? 'lugar' : 'lugares'}
        </Text>
      </View>

      {/* O card começa em 720 de propósito: acima disso ele cobriria a linha "por @usuário". */}
      <StoryGlass radius={56} style={{ position: 'absolute', left: 72, right: 72, top: 720, paddingHorizontal: 44, paddingVertical: 14 }}>
        {top.map((p, i) => (
          <View
            key={i}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 30,
              paddingVertical: 22,
              borderBottomWidth: i < top.length - 1 ? 2 : 0,
              borderBottomColor: 'rgba(255,255,255,0.14)',
            }}
          >
            <Text style={{ width: 60, textAlign: 'center', fontFamily: fonts.heading, fontSize: 72, lineHeight: 72, color: C.sand }}>{i + 1}</Text>
            <PlacePhoto uri={p.photoUri} category={p.category} width={124} height={124} radius={30} />
            <View style={{ flex: 1, gap: 8 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.bodySemi, fontSize: 40, color: C.white }}>
                {p.name}
              </Text>
              <Text numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: 27, color: 'rgba(247,240,234,0.75)' }}>
                {p.cuisine} · {p.neighborhood}
              </Text>
            </View>
            {p.rating > 0 ? <Text style={{ fontFamily: fonts.heading, fontSize: 44, color: C.sand }}>{fmt(p.rating)}</Text> : null}
          </View>
        ))}
      </StoryGlass>

      <StoryFooter color={C.sand} />
    </View>
  );
}
