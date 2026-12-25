import React from 'react';
import { Alert, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useToast } from '@/store/ToastContext';
import { colors } from '@/theme';
import { Icon } from '@/ui';
import type { Place } from '@/types';
import { useFavorites } from '../favoritesStore';
import { FAVORITES_MAX } from '../types';

/**
 * Botão de coração da barra fixa do Estabelecimento (círculo 52, ao lado de "Avaliar este lugar").
 * Alterna o favorito; com a lista cheia avisa e leva a "Gerenciar favoritos".
 *
 * DESLIGADO por decisão de produto (ver `HEART_ON_PLACE_PAGE` em `../types`): nada o monta hoje.
 */
export function HeartButton({ place }: { place: Place }) {
  const f = useFavorites();
  const toast = useToast();
  const on = f.isFavorite(place.id);

  const press = async () => {
    Haptics.selectionAsync().catch(() => undefined);
    try {
      if (on) return await f.remove(place.id);
      if (f.isFull) {
        return Alert.alert('Limite de favoritos', `Você já tem ${FAVORITES_MAX} favoritos. Remova um para adicionar outro.`, [
          { text: 'Agora não', style: 'cancel' },
          { text: 'Gerenciar', onPress: () => router.push('/favorites' as Href) },
        ]);
      }
      await f.add([place]);
    } catch {
      toast.showError('Não foi possível atualizar os favoritos.');
    }
  };

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={on ? 'Remover dos favoritos' : 'Favoritar'}
      accessibilityState={{ selected: on }}
      style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="heart" size={24} color={colors.brand} fill={on ? colors.brand : 'none'} />
    </Pressable>
  );
}
