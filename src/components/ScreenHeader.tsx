import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme';
import { Glass } from '@/ui/Glass';
import { RoundButton } from '@/ui/Buttons';
import { styled } from '@/design-system';

interface Props {
  title?: string;
  showBack?: boolean;
  right?: React.ReactNode;
  /** Mantidos por compatibilidade; o topo novo não tem borda. */
  transparent?: boolean;
  compact?: boolean;
}

/**
 * Topo das telas internas no visual do handoff: voltar de vidro, título numa
 * pílula de vidro centralizada e ação opcional à direita. Usado dentro de
 * uma `SafeAreaView` (sem padding de safe area próprio).
 */
export function ScreenHeader({ title, showBack, right }: Props) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        {showBack ? <RoundButton icon="back" accessibilityLabel="Voltar" onPress={() => router.back()} /> : null}
      </View>
      {title ? (
        <Glass variant="light" radius={22} style={styles.pill}>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
        </Glass>
      ) : null}
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = styled(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  side: { flex: 1, flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  pill: { flexShrink: 1, maxWidth: 240, height: 44, justifyContent: 'center', paddingHorizontal: 18 },
  title: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink, textAlign: 'center' },
}));
