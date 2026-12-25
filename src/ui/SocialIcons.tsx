/**
 * Logos do Instagram e do TikTok para o perfil.
 *
 * Desenhados aqui (SVG, viewBox 24) e não no conjunto de ícones do app: aquele
 * é de traço fino, e logo de marca precisa ser reconhecível de relance. Uma só
 * cor, que o perfil escolhe (bordô, como o resto da interface).
 */
import React from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';
import { styled } from '@/design-system';

export function InstagramLogo({ size = 22, color = colors.brand }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="3" y="3" width="18" height="18" rx="5.2" />
      <Circle cx="12" cy="12" r="4.1" />
      <Circle cx="17.3" cy="6.7" r="1.15" fill={color} stroke="none" />
    </Svg>
  );
}

/** A nota musical do TikTok, preenchida. */
export function TikTokLogo({ size = 22, color = colors.brand }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </Svg>
  );
}

/** Aceita "@usuario", "usuario" ou um link colado inteiro; devolve só o usuário. */
export function cleanHandle(value?: string | null): string | null {
  const h = (value ?? '')
    .trim()
    .replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(h) ? h : null;
}

/**
 * Os dois ícones do perfil. Só aparece o que a pessoa preencheu; sem nenhum,
 * não desenha nada (nem o espaço).
 */
export function SocialLinks({ instagram, tiktok }: { instagram?: string | null; tiktok?: string | null }) {
  const ig = cleanHandle(instagram);
  const tt = cleanHandle(tiktok);
  if (!ig && !tt) return null;
  return (
    <View style={styles.row}>
      {ig ? (
        <Pressable
          onPress={() => Linking.openURL(`https://instagram.com/${ig}`).catch(() => undefined)}
          accessibilityRole="link"
          accessibilityLabel={`Instagram de @${ig}`}
          hitSlop={8}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        >
          <InstagramLogo />
        </Pressable>
      ) : null}
      {tt ? (
        <Pressable
          onPress={() => Linking.openURL(`https://www.tiktok.com/@${tt}`).catch(() => undefined)}
          accessibilityRole="link"
          accessibilityLabel={`TikTok de @${tt}`}
          hitSlop={8}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        >
          <TikTokLogo />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = styled(() => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 4 },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandTint,
  },
  pressed: { opacity: 0.7 },
}));
