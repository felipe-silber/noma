import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { colors, fonts } from '@/theme';
import { styled } from '@/design-system';

function initials(name?: string | null): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Foto redonda com fallback de iniciais. */
export function Avatar({
  uri,
  name,
  size = 40,
  ring,
  style,
}: {
  uri?: string | null;
  name?: string | null;
  size?: number;
  /** Anel branco (sobreposição no AvatarStack, foto do perfil). */
  ring?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        ring ? { borderWidth: ring, borderColor: colors.cream } : null,
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={name ?? undefined}
    >
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.max(10, size * 0.36) }]}>{initials(name)}</Text>
      )}
    </View>
  );
}

/** Avatares sobrepostos com "+N". */
export function AvatarStack({
  people,
  size = 28,
  max = 3,
  total,
  style,
}: {
  people: { id: string; avatarUrl?: string | null; name?: string | null }[];
  size?: number;
  max?: number;
  /** Total real (para o "+N"); padrão = people.length. */
  total?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const shown = people.slice(0, max);
  const extra = (total ?? people.length) - shown.length;
  return (
    <View style={[styles.stack, style]}>
      {shown.map((p, i) => (
        <Avatar
          key={p.id}
          uri={p.avatarUrl}
          name={p.name}
          size={size}
          ring={2}
          style={{ marginLeft: i === 0 ? 0 : -size * 0.3, zIndex: max - i }}
        />
      ))}
      {extra > 0 ? (
        <View
          style={[
            styles.base,
            styles.more,
            { width: size, height: size, borderRadius: size / 2, marginLeft: -size * 0.3 },
          ]}
        >
          <Text style={[styles.moreText, { fontSize: Math.max(10, size * 0.36) }]}>+{extra}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = styled(() => ({
  base: {
    backgroundColor: colors.lineSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: { fontFamily: fonts.bodySemi, color: colors.inkMuted },
  stack: { flexDirection: 'row', alignItems: 'center' },
  more: { borderWidth: 2, borderColor: colors.cream, backgroundColor: colors.sand },
  moreText: { fontFamily: fonts.bodySemi, color: colors.brand },
}));
