import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts } from '@/theme';
import { Avatar, Icon, RichLine, Stars } from '@/ui';

/**
 * Uma linha da página "Atividade dos amigos" (canvas: Atividade-Amigos).
 *
 *   avaliou      avatar 44 · "[Amigo] avaliou [Lugar]" · tempo · estrelas + nota · trecho em itálico · foto 64
 *   salvou       avatar · "[Amigo] salvou [Lugar]" · tempo · "Cozinha · Bairro" · foto 64
 *   marcou você  avatar · "[Amigo] marcou você em [Lugar]" · tempo · pílula "Marcou você" · foto 64
 *   criou lista  avatar · "[Amigo] criou a lista [Título]" · tempo · "n lugares · ranqueada" · ícone de lista
 *
 * Cada variante é só uma combinação das props opcionais.
 */
export function FriendActivityRow({
  avatarUri,
  avatarName,
  parts,
  time,
  rating,
  excerpt,
  meta,
  tag,
  thumb,
  listIcon,
  onPress,
  onAvatarPress,
  last,
}: {
  avatarUri?: string | null;
  avatarName?: string;
  parts: [string, boolean][];
  time: string;
  /** Avaliação: estrelas + nota, e o trecho abaixo. */
  rating?: number;
  excerpt?: string;
  meta?: string;
  /** Pílula bordô ("Marcou você"). */
  tag?: string;
  thumb?: React.ReactNode;
  /** Troca a foto por um quadrado bordô com o ícone de lista. */
  listIcon?: 'listRanked' | 'list';
  onPress: () => void;
  onAvatarPress?: () => void;
  last?: boolean;
}) {
  const isReview = rating != null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.divider, isReview && styles.top, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Pressable onPress={onAvatarPress} disabled={!onAvatarPress} hitSlop={4}>
        <Avatar uri={avatarUri} name={avatarName} size={44} />
      </Pressable>

      <View style={[styles.body, { gap: isReview ? 8 : tag ? 4 : 2 }]}>
        <View style={styles.head}>
          <RichLine parts={parts} numberOfLines={3} />
          <Text style={styles.time}>{time}</Text>
        </View>
        {isReview ? (
          <>
            <View style={styles.stars}>
              <Stars value={rating} size={14} gap={2} color={colors.brand} off="#E6D9D3" />
              <Text style={styles.score}>{rating.toFixed(1).replace('.', ',')}</Text>
            </View>
            {excerpt ? (
              <Text style={styles.excerpt} numberOfLines={2}>
                “{excerpt}”
              </Text>
            ) : null}
          </>
        ) : null}
        {meta ? <Text style={styles.time}>{meta}</Text> : null}
        {tag ? (
          <LinearGradient colors={['#7a2236', '#5d1223']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.tag}>
            <Text style={styles.tagText}>{tag}</Text>
          </LinearGradient>
        ) : null}
      </View>

      {listIcon ? (
        <LinearGradient colors={['#7a2236', '#5d1223']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.thumb}>
          <Icon name={listIcon} size={26} color="#F0D9D3" strokeWidth={1.8} />
        </LinearGradient>
      ) : thumb ? (
        <View style={styles.thumb}>{thumb}</View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 16, alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  divider: { borderBottomWidth: 1, borderBottomColor: '#EFE6E1' },
  body: { flex: 1, minWidth: 0 },
  head: { gap: 2 },
  time: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  score: { fontFamily: fonts.heading, fontSize: 16, color: colors.brand },
  excerpt: { fontFamily: fonts.headingItalic, fontSize: 14, lineHeight: 20, color: colors.ink },
  tag: { alignSelf: 'flex-start', height: 22, paddingHorizontal: 10, borderRadius: 11, justifyContent: 'center', overflow: 'hidden' },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 11, color: colors.cream },
  thumb: { width: 64, height: 64, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8D8D0' },
});
