import React from 'react';
import { router } from 'expo-router';
import { TabBar, type IconName } from '@/ui';

type TabKey = 'index' | 'explore' | 'saved' | 'profile';

const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'index', label: 'Início', icon: 'home' },
  { key: 'explore', label: 'Explorar', icon: 'compass' },
  { key: 'saved', label: 'Salvos', icon: 'bookmark' },
  { key: 'profile', label: 'Perfil', icon: 'user' },
];

const PATHS: Record<TabKey, '/(tabs)' | '/(tabs)/explore' | '/(tabs)/saved' | '/(tabs)/profile'> = {
  index: '/(tabs)',
  explore: '/(tabs)/explore',
  saved: '/(tabs)/saved',
  profile: '/(tabs)/profile',
};

/**
 * A mesma tab bar, para telas empilhadas que o design mostra com a barra
 * (Busca, Perfil-Amigo). Tocar numa aba volta para as abas nela.
 */
export function StaticTabBar({ active }: { active: TabKey }) {
  return (
    <TabBar
      onCreate={() => router.push('/create')}
      items={TABS.map((t) => ({
        ...t,
        focused: t.key === active,
        onPress: () => {
          router.dismissTo(PATHS[t.key]);
        },
      }))}
    />
  );
}
