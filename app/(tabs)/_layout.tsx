import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { TabBar, type IconName, type TabItem } from '@/ui';
import { consumeWelcomePending } from '@/store/welcome';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Início', icon: 'home' },
  explore: { label: 'Explorar', icon: 'compass' },
  saved: { label: 'Salvos', icon: 'bookmark' },
  profile: { label: 'Perfil', icon: 'user' },
};

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function NomaTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const items: TabItem[] = state.routes
    .filter((r) => r.name in TABS)
    .map((route) => {
      const focused = state.routes[state.index]?.key === route.key;
      return {
        key: route.key,
        label: TABS[route.name].label,
        icon: TABS[route.name].icon,
        focused,
        onPress: () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        },
      };
    });

  return <TabBar items={items} onCreate={() => router.push('/create')} />;
}

/**
 * As abas. A barra flutua sobre o conteúdo; cada tela reserva o rodapé com
 * `tabBarClearance(insets.bottom)` no `contentContainerStyle`.
 */
export default function TabsLayout() {
  // Recém-cadastrado: abre o Acesso-Pronto por cima das abas.
  useEffect(() => {
    const username = consumeWelcomePending();
    if (username) router.push({ pathname: '/welcome', params: { username } });
  }, []);

  return (
    <Tabs
      tabBar={(props) => <NomaTabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarStyle: { position: 'absolute' } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
