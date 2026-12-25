import React, { ReactNode } from 'react';
import { Image as RNImage, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PlaceCategory } from '@/types';
import { fonts } from '@/theme';
import { BiteMark, Icon, Stars, Wordmark } from '@/ui';
import { C, FOOTER_BOTTOM } from './constants';

/**
 * Vidro dos stories.
 * ATENÇÃO: BlurView NÃO é capturado de forma confiável pelo react-native-view-shot
 * (o blur some ou fica preto). Por isso o "vidro" aqui é um degradê translúcido +
 * borda + sombra. Sobre foto escura o resultado fica muito próximo do canvas.
 */
export function StoryGlass({
  light,
  radius,
  style,
  children,
}: {
  light?: boolean;
  radius: number;
  style?: ViewStyle;
  children: ReactNode;
}) {
  const colors = light
    ? (['rgba(255,255,255,0.92)', 'rgba(255,255,255,0.72)'] as const)
    : (['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.18)'] as const);
  return (
    <View
      style={[
        {
          borderRadius: radius,
          shadowColor: '#2a0a12',
          shadowOpacity: light ? 0.12 : 0.22,
          shadowRadius: 30,
          shadowOffset: { width: 0, height: 12 },
          elevation: 8,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={colors as unknown as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, borderWidth: 1.5, borderColor: light ? 'rgba(255,255,255,0.96)' : 'rgba(255,255,255,0.48)' },
        ]}
      />
      {/* brilho no canto superior esquerdo */}
      <LinearGradient
        colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.6, y: 0.6 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

/** Rodapé: texto "Avaliado no" + logo, centralizados, a 150px da base. */
export function StoryFooter({ color }: { color: string }) {
  return (
    <View style={s.footer}>
      <Text style={[s.footerText, { color }]}>Avaliado no</Text>
      <Wordmark width={220} color={color} />
    </View>
  );
}

/** Foto de perfil: a imagem, ou um círculo com a inicial quando a pessoa não tem foto. */
export function StoryAvatar({
  uri,
  name,
  size,
  style,
}: {
  uri?: string | null;
  name: string;
  size: number;
  style?: ViewStyle;
}) {
  const base = { width: size, height: size, borderRadius: size / 2, backgroundColor: '#EADBD3' } as const;
  if (uri) return <RNImage source={{ uri }} style={[base, style as object]} resizeMode="cover" />;
  return (
    <View style={[base, { alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ fontFamily: fonts.heading, fontSize: size * 0.42, color: C.brand }}>{name.trim()[0]?.toUpperCase() ?? ''}</Text>
    </View>
  );
}

/** Foto de perfil (88px) + @usuário + linha de apoio. Fica COLADO no conteúdo principal. */
export function StoryUserLine({
  username,
  avatarUri,
  sub,
  onDark,
  style,
}: {
  username: string;
  avatarUri?: string | null;
  sub: string;
  onDark: boolean;
  style: ViewStyle;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 22 }, style]}>
      <StoryAvatar
        uri={avatarUri}
        name={username}
        size={88}
        style={{ borderWidth: onDark ? 4 : 0, borderColor: 'rgba(255,255,255,0.9)' }}
      />
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 34, color: onDark ? C.white : C.ink }}>@{username}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 26, color: onDark ? 'rgba(255,255,255,0.85)' : C.inkMuted }}>{sub}</Text>
      </View>
    </View>
  );
}

/** Estrelas (meia estrela incluída) no tamanho do story: as mesmas do app. */
export function StoryStars({ value, size, on, off, gap }: { value: number; size: number; on: string; off: string; gap: number }) {
  return <Stars value={value} size={size} gap={gap} color={on} off={off} />;
}

export const fmt = (n: number) => n.toFixed(1).replace('.', ','); // 4.5 → "4,5"

/** Imagem remota do story. RN `Image` (e não expo-image): é a que entra na captura. */
export function StoryImage({ uri, style }: { uri: string; style: ViewStyle }) {
  return <RNImage source={{ uri }} style={[style as object, { backgroundColor: '#6E2A35' }]} resizeMode="cover" />;
}

const CATEGORY_ICON: Record<PlaceCategory, 'cloche' | 'wine' | 'coffee'> = {
  restaurant: 'cloche',
  bar: 'wine',
  wine_bar: 'wine',
  speakeasy: 'wine',
  rooftop: 'wine',
  cafe: 'coffee',
  bakery: 'coffee',
};

/**
 * Arte do lugar sem foto: degradê bordô da marca, o "o" mordido saindo pelo canto
 * e o ícone da categoria num anel. É a mesma linguagem da imagem padrão do app.
 *
 * Nunca a foto do Google no lugar dela: um story é uma imagem exportada, e os
 * termos da Places API não permitem reutilizá-la fora do app.
 * Tamanhos proporcionais ao menor lado: serve da tela cheia à miniatura.
 */
export function PlaceArt({
  category,
  width,
  height,
  radius = 0,
  anchorY = 0.5,
  style,
}: {
  category: PlaceCategory;
  width: number;
  height: number;
  radius?: number;
  /** Onde fica o centro do ícone na vertical (0–1). Na tela cheia sobe, para não cair atrás do card. */
  anchorY?: number;
  style?: ViewStyle;
}) {
  const min = Math.min(width, height);
  const max = Math.max(width, height);
  const ring = min * 0.34;
  const mark = max * 0.95;
  return (
    <View style={[{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: C.brand }, style]}>
      <LinearGradient
        colors={['#7A2236', '#5D1223', '#330C17']}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,236,228,0.16)', 'rgba(255,236,228,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.7 }}
        style={StyleSheet.absoluteFill}
      />
      <BiteMark
        size={mark}
        color="rgba(246,239,232,0.10)"
        strokeWidth={10}
        style={{ position: 'absolute', right: -mark * 0.38, bottom: -mark * 0.42 }}
      />
      <View
        style={{
          position: 'absolute',
          left: (width - ring) / 2,
          top: height * anchorY - ring / 2,
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderWidth: Math.max(1, ring * 0.008),
          borderColor: 'rgba(255,255,255,0.22)',
        }}
      >
        <Icon name={CATEGORY_ICON[category] ?? 'cloche'} size={ring * 0.44} color="rgba(246,239,232,0.92)" />
      </View>
    </View>
  );
}

/** Foto, ou a arte do lugar quando não há. Um só lugar para a regra "nunca um bloco vazio". */
export function PlacePhoto({
  uri,
  category,
  width,
  height,
  radius = 0,
  anchorY,
  style,
}: {
  uri?: string | null;
  category: PlaceCategory;
  width: number;
  height: number;
  radius?: number;
  anchorY?: number;
  style?: ViewStyle;
}) {
  if (uri) {
    return <StoryImage uri={uri} style={{ width, height, borderRadius: radius, ...style }} />;
  }
  return <PlaceArt category={category} width={width} height={height} radius={radius} anchorY={anchorY} style={style} />;
}

const s = StyleSheet.create({
  footer: {
    position: 'absolute',
    left: 96,
    right: 96,
    bottom: FOOTER_BOTTOM,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  footerText: { fontFamily: fonts.bodyMedium, fontSize: 34, letterSpacing: 0.34, opacity: 0.82 },
});
