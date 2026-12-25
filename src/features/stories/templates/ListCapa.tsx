import React from 'react';
import { Text, View } from 'react-native';
import { fonts } from '@/theme';
import { ListCover } from '@/ui';
import type { StoryList } from '../types';
import { C, STORY_H, STORY_W } from '../constants';
import { StoryFooter, StoryGlass } from '../StoryParts';

/**
 * Layout 5 · lista "Capa".
 * A capa é a escolhida para a lista; sem ela, a imagem PADRÃO do app (degradê bordô
 * com prato mordido), não mais a colagem de fotos. Bloco de 860px de altura.
 */
export function ListCapa({ d }: { d: StoryList }) {
  return (
    <View style={{ width: STORY_W, height: STORY_H, backgroundColor: C.cream, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 72, right: 72, top: 250, height: 860, borderRadius: 64, overflow: 'hidden' }}>
        <ListCover cover={d.coverUri} height={860} width={STORY_W - 144} radius={0} />
      </View>
      <StoryGlass radius={99} style={{ position: 'absolute', left: 112, top: 290, height: 64, paddingHorizontal: 28, justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 27, color: C.white }}>{d.ranked ? 'LISTA RANQUEADA' : 'LISTA'}</Text>
      </StoryGlass>

      <StoryGlass light radius={52} style={{ position: 'absolute', left: 112, right: 112, top: 960, paddingHorizontal: 56, paddingVertical: 52, gap: 22 }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 26, letterSpacing: 2, color: C.inkMuted }}>LISTA · {d.places.length} LUGARES</Text>
        <Text numberOfLines={3} style={{ fontFamily: fonts.heading, fontSize: 96, lineHeight: 98, letterSpacing: -0.96, color: C.ink }}>
          {d.title}
        </Text>
        {!!d.description && (
          <Text numberOfLines={2} style={{ fontFamily: fonts.body, fontSize: 32, lineHeight: 46, color: '#5a3a40' }}>
            {d.description}
          </Text>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {d.places.slice(0, 4).map((p, i) => (
            <View key={i} style={{ height: 60, paddingHorizontal: 24, borderRadius: 99, backgroundColor: 'rgba(93,18,35,0.07)', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 27, color: C.brand }}>{p.name}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: fonts.body, fontSize: 28, color: C.inkMuted }}>
          por <Text style={{ fontFamily: fonts.bodySemi, color: C.ink }}>@{d.author.username}</Text>
        </Text>
      </StoryGlass>

      <StoryFooter color={C.brand} />
    </View>
  );
}
