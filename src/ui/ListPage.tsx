/**
 * Casca das telas "Ver tudo": TopBar em vidro, sobrelinha, título serifado,
 * subtítulo e chips de filtro opcionais, com o conteúdo logo abaixo.
 */
import React from 'react';
import { ScrollView, Text, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenLoader } from '@/components/ScreenLoader';
import { colors, fonts } from '@/theme';
import { styled } from '@/design-system';
import { Chip, Label } from './Controls';
import { TopBar } from './TopBar';

export function ListPage({
  barTitle,
  overline,
  title,
  subtitle,
  chips,
  chip,
  onChip,
  loading,
  refreshControl,
  children,
}: {
  barTitle: string;
  overline: string;
  title: string;
  subtitle?: string;
  chips?: string[];
  chip?: number;
  onChip?: (i: number) => void;
  loading?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  children?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <TopBar overlay title={barTitle} />
      {loading ? (
        <ScreenLoader />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: insets.bottom + 110, gap: 16 }}
        >
          <View style={styles.head}>
            <Label>{overline}</Label>
            <Text style={styles.h1} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
          </View>
          {chips ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {chips.map((c, i) => (
                <Chip key={c} label={c} height={38} selected={i === chip} onPress={() => onChip?.(i)} />
              ))}
            </ScrollView>
          ) : null}
          {children}
        </ScrollView>
      )}
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream },
  head: { paddingHorizontal: 20, gap: 6 },
  h1: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  chips: { paddingHorizontal: 20, gap: 12 },
}));
