import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { styled, theme } from '../runtime';
import { layout, radius, spacing } from '../tokens/layout';
import { fontScaleCap, typography } from '../tokens/typography';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

export interface NavDestination {
  key: string;
  label: string;
  icon: (color: string, size: number, focused: boolean) => React.ReactNode;
  focused: boolean;
  onPress: () => void;
}

interface Props {
  /** Os quatro destinos. O `+` central é desenhado pelo componente. */
  destinations: readonly NavDestination[];
  onCreatePress: () => void;
  createLabel?: string;
}

/**
 * Barra de navegação — §7 `NomaNavBar`.
 *
 * Cinco destinos com o `+` no meio, "glass sutil" (§7). A barra anterior era
 * opaca com um fio no topo: um bloco sólido fechando a tela. Em vidro, o
 * conteúdo passa por baixo e a tela continua — que é a leitura certa, já que
 * a lista não acaba ali, só está coberta.
 *
 * A barra flutua destacada das bordas em vez de colar nelas (Apple Maps): é
 * o que a faz ler como controle sobre o conteúdo, e não como moldura da
 * janela.
 */
export function NomaNavBar({ destinations, onCreatePress, createLabel = 'Criar' }: Props) {
  const t = theme;
  const insets = useSafeAreaInsets();

  const left = destinations.slice(0, 2);
  const right = destinations.slice(2);

  const renderTab = (d: NavDestination) => {
    const color = d.focused ? t.accent.ink : t.text.muted;
    return (
      <Pressable
        key={d.key}
        onPress={d.onPress}
        accessibilityRole="tab"
        accessibilityLabel={d.label}
        accessibilityState={{ selected: d.focused }}
        style={styles.tab}
      >
        {d.icon(color, 23, d.focused)}
        <Text
          style={[styles.label, { color }, d.focused && styles.labelActive]}
          numberOfLines={1}
          maxFontSizeMultiplier={fontScaleCap.chrome}
        >
          {d.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
      pointerEvents="box-none"
    >
      <GlassSurface radius={radius.xl} contentStyle={styles.bar}>
        {left.map(renderTab)}

        <View style={styles.fabSlot}>
          <PressableScale
            onPress={onCreatePress}
            haptic="medium"
            accessibilityRole="button"
            accessibilityLabel={createLabel}
            style={styles.fab}
          >
            {/* Um `+` desenhado com duas barras, e não um ícone: nesta escala
                o traço do Lucide fica fino demais contra o bordô. */}
            <View style={styles.plusH} />
            <View style={styles.plusV} />
          </PressableScale>
        </View>

        {right.map(renderTab)}
      </GlassSurface>
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: 0,
    paddingTop: spacing.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.navBarHeight,
    paddingHorizontal: spacing.xs,
    ...t.elevation.floating,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: layout.minTouchTarget,
  },
  label: {
    ...typography.tab,
  },
  labelActive: {
    fontFamily: 'Inter-SemiBold',
  },
  fabSlot: {
    width: layout.navFabSize + spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: layout.navFabSize,
    height: layout.navFabSize,
    borderRadius: radius.pill,
    backgroundColor: t.accent.fill,
    alignItems: 'center',
    justifyContent: 'center',
    ...t.elevation.floating,
  },
  plusH: {
    position: 'absolute',
    width: 20,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: t.text.onAccent,
  },
  plusV: {
    position: 'absolute',
    width: 2.5,
    height: 20,
    borderRadius: 2,
    backgroundColor: t.text.onAccent,
  },
}));
