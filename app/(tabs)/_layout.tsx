import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { themed, colors, layout, typography } from '@/theme';
import {
  BookmarkIcon,
  CompassIcon,
  HomeIcon,
  PlusIcon,
  UserIcon,
} from '@/components/icons/Icons';

const ICONS: Record<string, (color: string) => React.ReactNode> = {
  index: (color) => <HomeIcon size={23} color={color} />,
  explore: (color) => <CompassIcon size={23} color={color} />,
  saved: (color) => <BookmarkIcon size={23} color={color} />,
  profile: (color) => <UserIcon size={23} color={color} />,
};

const LABELS: Record<string, string> = {
  index: 'Início',
  explore: 'Explorar',
  saved: 'Salvos',
  profile: 'Perfil',
};

/**
 * Props React Navigation passes to a custom `tabBar`, derived from `Tabs` so it
 * tracks the installed version. SDK 58 replaced the old `navigation` prop with
 * `emitter` + `navigateToTab`.
 */
type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function CustomTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const routes = state.routes.filter((r) => r.name in ICONS);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const renderTab = (route: (typeof routes)[number]) => {
    const index = state.routes.findIndex((r) => r.key === route.key);
    const focused = state.index === index;
    const color = focused ? colors.textPrimary : colors.textTertiary;
    return (
      <Pressable
        key={route.key}
        style={styles.tab}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }}
      >
        {ICONS[route.name](color)}
        <Text style={[styles.label, { color }]}>{LABELS[route.name]}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom || 10 }]}>
      {left.map(renderTab)}
      <View style={styles.tab}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/create');
          }}
          style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}
        >
          <PlusIcon size={26} color={colors.textInverse} />
        </Pressable>
      </View>
      {right.map(renderTab)}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = themed((colors) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderTopColor: colors.divider,
    borderTopWidth: layout.hairline,
    paddingTop: 10,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
  },
  label: {
    ...typography.caption,
    fontSize: 10,
    letterSpacing: 0.4,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: -18,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accentDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
}));
