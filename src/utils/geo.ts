import { Coordinates } from '@/types';

const EARTH_RADIUS_KM = 6371;

const toRad = (degrees: number) => (degrees * Math.PI) / 180;

/** Distância em km entre duas coordenadas (fórmula de Haversine). */
export function haversineKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);

  const a =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}
