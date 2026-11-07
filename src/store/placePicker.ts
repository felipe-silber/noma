import { useEffect, useState } from 'react';

/**
 * Ponte entre a tela de criar lista e a tela de busca de lugares.
 *
 * O expo-router não passa callbacks entre rotas, então a tela de busca empurra
 * os ids escolhidos aqui e a tela de criação os consome quando volta ao foco.
 */
let pending: string[] = [];
const listeners = new Set<(ids: string[]) => void>();

/** Chamado pela tela de busca a cada lugar escolhido. */
export function pushPickedPlace(placeId: string): void {
  if (pending.includes(placeId)) return;
  pending = [...pending, placeId];
  listeners.forEach((listener) => listener(pending));
}

export function clearPickedPlaces(): void {
  pending = [];
  listeners.forEach((listener) => listener(pending));
}

/** Ids escolhidos na tela de busca desde a última limpeza. */
export function usePickedPlaces(): string[] {
  const [value, setValue] = useState<string[]>(pending);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
