import React from 'react';
import { Tabs, router } from 'expo-router';
import {
  BookmarkIcon,
  CompassIcon,
  HomeIcon,
  UserIcon,
} from '@/components/icons/Icons';
import { NomaNavBar, type NavDestination } from '@/design-system';

const ICONS: Record<string, (color: string, size: number, focused: boolean) => React.ReactNode> = {
  // O estado ativo preenche o ícone além de mudar a cor — o §6 reserva o
  // preenchimento ao ativo "quando melhora a leitura", e o §11 não aceita
  // estado comunicado só por cor.
  index: (color, size) => <HomeIcon size={size} color={color} />,
  explore: (color, size) => <CompassIcon size={size} color={color} />,
  saved: (color, size, focused) => (
    <BookmarkIcon size={size} color={color} fill={focused ? color : undefined} />
  ),
  profile: (color, size) => <UserIcon size={size} color={color} />,
};

const LABELS: Record<string, string> = {
  index: 'Início',
  explore: 'Explorar',
  saved: 'Salvos',
  profile: 'Perfil',
};

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const destinations: NavDestination[] = state.routes
    .filter((r) => r.name in ICONS)
    .map((route) => {
      const index = state.routes.findIndex((r) => r.key === route.key);
      const focused = state.index === index;
      return {
        key: route.key,
        label: LABELS[route.name],
        icon: (color, size, isFocused) => ICONS[route.name](color, size, isFocused),
        focused,
        onPress: () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        },
      };
    });

  return <NomaNavBar destinations={destinations} onCreatePress={() => router.push('/create')} />;
}

/**
 * As abas.
 *
 * A barra flutua sobre o conteúdo em vez de ocupar espaço abaixo dele, então
 * cada tela reserva o rodapé por conta própria (`layout.navBarHeight` + safe
 * area no `contentContainerStyle`). `tabBarStyle: { position: 'absolute' }`
 * é o que impede o navegador de descontar a altura do layout.
 */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { position: 'absolute' },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
