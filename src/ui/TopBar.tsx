import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { RoundButton } from './Buttons';
import { Glass } from './Glass';
import type { IconName } from './icons';
import { styled } from '@/design-system';

/**
 * Topo das telas internas: voltar de vidro à esquerda, título numa pílula de
 * vidro no centro e uma ação opcional à direita.
 */
export function TopBar({
  title,
  subtitle,
  left = 'back',
  onLeft,
  right,
  style,
  overlay,
}: {
  title?: string;
  /** Segunda linha da pílula (ex.: nome do restaurante). */
  subtitle?: string;
  left?: IconName | null;
  onLeft?: () => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Flutua sobre o conteúdo (posição absoluta). */
  overlay?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.bar, { paddingTop: insets.top + 16 }, overlay && styles.overlay, style]}
      pointerEvents="box-none"
    >
      <View style={styles.side}>
        {left ? (
          <RoundButton
            icon={left}
            accessibilityLabel={left === 'close' ? 'Fechar' : 'Voltar'}
            onPress={onLeft ?? (() => router.back())}
          />
        ) : null}
      </View>
      {title ? (
        <Glass variant="light" radius={22} style={[styles.pill, subtitle ? styles.pillTall : null]}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </Glass>
      ) : null}
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = styled(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 10 },
  side: { flex: 1, flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  pill: { flexShrink: 1, maxWidth: 240, height: 44, justifyContent: 'center', paddingHorizontal: 18 },
  pillTall: { height: 48 },
  title: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink, textAlign: 'center' },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, textAlign: 'center' },
}));
