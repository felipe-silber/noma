import { Place } from '@/types';
import { apiClient } from '../client';

export interface MapQuery {
  latitude?: number;
  longitude?: number;
  /** Raio em km a partir da coordenada (padrão 10 no backend). */
  radius?: number;
  category?: string;
  friendsVisited?: boolean;
  /** Máximo de lugares devolvidos (padrão 300, teto 1000). */
  limit?: number;
}

export const mapService = {
  /**
   * Lugares para o mapa e para a busca do Explorar.
   *
   * Ao contrário de `/places`, não é paginado: devolve todos os lugares da
   * região de uma vez, já no formato completo de `Place`.
   */
  places(query: MapQuery = {}): Promise<Place[]> {
    return apiClient.get('/map/places', query as Record<string, string | number | boolean>);
  },
};
