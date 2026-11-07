import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { Coordinates } from '@/types';
import { haversineKm } from '@/utils/geo';

/**
 * Última posição conhecida do usuário, compartilhada por todo o app.
 *
 * Mantida num módulo (e não em context) para que componentes de lista possam
 * calcular a distância sem prop drilling. Enquanto não houver permissão ou
 * posição, o valor é `null` e as telas simplesmente não mostram distância —
 * melhor do que exibir um número inventado.
 */
let current: Coordinates | null = null;
const listeners = new Set<(value: Coordinates | null) => void>();
let requested = false;

function setLocation(value: Coordinates | null): void {
  current = value;
  listeners.forEach((listener) => listener(value));
}

export function getUserLocation(): Coordinates | null {
  return current;
}

/** Pede permissão (uma vez por sessão) e guarda a posição. */
export async function requestUserLocation(): Promise<Coordinates | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;

    const last = await Location.getLastKnownPositionAsync();
    if (last) {
      setLocation({ latitude: last.coords.latitude, longitude: last.coords.longitude });
    }

    const fresh = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const coords = { latitude: fresh.coords.latitude, longitude: fresh.coords.longitude };
    setLocation(coords);
    return coords;
  } catch {
    return current;
  }
}

/**
 * Posição do usuário. O primeiro componente que montar dispara o pedido de
 * permissão; os demais só acompanham o valor.
 */
export function useUserLocation(): Coordinates | null {
  const [value, setValue] = useState<Coordinates | null>(current);

  useEffect(() => {
    listeners.add(setValue);
    if (!requested) {
      requested = true;
      void requestUserLocation();
    }
    return () => {
      listeners.delete(setValue);
    };
  }, []);

  return value;
}

/**
 * Distância até um lugar, em km — `null` quando ainda não há posição.
 * Use com `formatDistance` para exibir.
 */
export function useDistanceKm(target?: Coordinates | null): number | null {
  const location = useUserLocation();
  if (!location || !target) return null;
  return haversineKm(location, target);
}
