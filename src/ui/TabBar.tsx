import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, fonts, tabBar } from '@/theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './icons';

/** Distância da barra até a borda inferior (24 no iPhone com home indicator). */
export function tabBarBottom(insetBottom: number): number {
  return insetBottom > 0 ? Math.max(insetBottom - 10, 14) : 14;
}

/** Quanto o conteúdo rolável precisa reservar embaixo para não ficar sob a barra. */
export function tabBarClearance(insetBottom: number): number {
  return tabBarBottom(insetBottom) + tabBar.height + 24;
}

export interface TabItem {
  key: string;
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
}

/**
 * Barra flutuante de vidro-light: Início, Explorar, [+], Salvos, Perfil.
 * Aba ativa em bordô com fundo suave; "+" central em tint abre o Criar-Menu.
 */
export function TabBar({
  items,
  onCreate,
  fabIcon = 'plus',
  fade = true,
}: {
  items: TabItem[];
  onCreate: () => void;
  /** "×" no Criar-Menu aberto. */
  fabIcon?: IconName;
  fade?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const left = items.slice(0, 2);
  const right = items.slice(2);

  const renderItem = (it: TabItem) => {
    const color = it.focused ? colors.brand : colors.inkTab;
    return (
      <Pressable
        key={it.key}
        onPress={() => {
          if (!it.focused) Haptics.selectionAsync().catch(() => {});
          it.onPress();
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: it.focused }}
        accessibilityLabel={it.label}
        style={styles.item}
      >
        {it.focused ? (
          <View style={styles.activeBg}>
            <LinearGradient
              colors={['rgba(93,18,35,0.12)', 'rgba(93,18,35,0.06)']}
              style={[StyleSheet.absoluteFill, styles.activeRadius]}
            />
          </View>
        ) : null}
        <Icon
          name={it.icon}
          size={22}
          color={color}
          strokeWidth={1.9}
          fill={it.focused ? 'rgba(93,18,35,0.16)' : 'none'}
        />
        <Text
          style={[styles.label, { color, fontFamily: it.focused ? fonts.bodySemi : fonts.bodyMedium }]}
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
        >
          {it.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View pointerEvents="box-none" style={styles.root}>
      {/* Esmaecimento do conteúdo por trás da barra. */}
      {fade ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(251,248,245,0)', 'rgba(251,248,245,0.72)']}
          style={[styles.fade, { height: 120 + insets.bottom }]}
        />
      ) : null}
      <Glass
        variant="frost"
        radius={99}
        style={[styles.bar, { bottom: tabBarBottom(insets.bottom) }]}
        accessibilityRole="tablist"
      >
        {left.map(renderItem)}
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            onCreate();
          }}
          accessibilityRole="button"
          accessibilityLabel={fabIcon === 'plus' ? 'Criar' : 'Fechar'}
          style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.94 : 1 }] })}
        >
          <Glass variant="tint" radius={tabBar.fab / 2} style={styles.fab}>
            <Icon name={fabIcon} size={fabIcon === 'plus' ? 24 : 22} color={colors.cream} strokeWidth={fabIcon === 'plus' ? 2.2 : 2.4} />
          </Glass>
        </Pressable>
        {right.map(renderItem)}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: tabBar.height,
    padding: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3 },
  activeBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(93,18,35,0.07)',
    borderTopColor: 'rgba(255,255,255,0.95)',
    overflow: 'hidden',
  },
  activeRadius: { borderRadius: 28 },
  label: { fontSize: 11 },
  fab: { width: tabBar.fab, height: tabBar.fab, marginHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
});
