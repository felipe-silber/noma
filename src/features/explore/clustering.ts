import type { Region } from 'react-native-maps';
import type { Place } from '@/types';

/**
 * Agrupamento de pins por zoom.
 *
 * Lógica pura, extraída de `app/(tabs)/explore.tsx` no redesign. Estava no
 * meio das 1.729 linhas da tela, misturada com estado de React e JSX — e era
 * a parte que mais precisava ser lida isoladamente, porque é a única com
 * matemática de verdade.
 */

/** Teto de pins carregados de uma vez — São Paulo tem ~4 mil lugares no OSM. */
export const MAP_PLACE_LIMIT = 500;

/**
 * Abertura do mapa quando já sabemos onde a pessoa está: ~1,5 km de lado, o
 * suficiente para enxergar a quadra e os arredores sem precisar dar zoom.
 */
export const NEARBY_DELTA = 0.014;

/** O enquadramento do mapa, como o `react-native-maps` o define. */
export type MapRegion = Region;

/**
 * Raio (km) que cobre a área visível de um enquadramento, com folga.
 *
 * `latitudeDelta` é a altura visível em graus; um grau de latitude tem ~111
 * km. Metade disso é o raio até a borda, e a diagonal do retângulo pede o
 * fator da raiz de dois para os cantos não ficarem vazios. Os 20% de folga
 * evitam que o pino surja exatamente na borda enquanto a pessoa arrasta.
 */
export function regionRadiusKm(region: { latitudeDelta: number }): number {
  return (region.latitudeDelta / 2) * 111 * Math.SQRT2 * 1.2;
}

/**
 * Acima deste raio, a busca deixa de ser "o que está perto daqui" e passa a
 * ser "os melhores da cidade".
 *
 * Com a cidade inteira na tela, trazer os 500 lugares mais próximos do centro
 * do enquadramento desenha um borrão no meio e nada nas bordas. Sem
 * coordenada, o backend ordena por nota e confiança — o que espalha os pins
 * pelos lugares que valem a pena, que é o que serve a quem está olhando SP
 * de cima.
 */
export const CITYWIDE_RADIUS_KM = 12;

/** Raio (km) dos lugares buscados em volta do usuário ao abrir o mapa. */
export const NEARBY_RADIUS_KM = 8;

/**
 * Quantos pins aparecem de uma vez com o mapa aberto de perto.
 *
 * O mapa não é um índice: com centenas de pins ninguém lê nenhum. Mostramos
 * os mais relevantes da área visível, e a folha de baixo continua listando
 * todos os lugares filtrados.
 */
export const MAX_PINS = 30;

export const SAO_PAULO: Region = {
  latitude: -23.561,
  longitude: -46.658,
  latitudeDelta: 0.09,
  longitudeDelta: 0.09,
};

/*
 * Três níveis, de propósito:
 *  - perto (latitudeDelta <= PIN_DELTA): todos os pins;
 *  - médio: células de bairro;
 *  - longe (latitudeDelta > CITY_DELTA): células de cidade.
 *
 * A grade é fixa dentro de cada nível, então dar zoom sem trocar de nível não
 * reorganiza os círculos. Um lugar isolado também vira círculo — nenhum pin
 * fica solto com o mapa afastado.
 */
const PIN_DELTA = 0.22;
const CITY_DELTA = 0.9;
const NEIGHBORHOOD_CELL = 0.08;
const CITY_CELL = 0.5;

export type MapItem =
  | { type: 'place'; place: Place }
  | {
      type: 'cluster';
      id: string;
      count: number;
      coordinate: { latitude: number; longitude: number };
      /** Zoom aplicado ao tocar no círculo: desce um nível inteiro de uma vez. */
      zoomTo: number;
    };

/**
 * Relevância de um lugar para disputar uma das vagas de pin: quem tem amigo
 * que foi vem primeiro, depois quem é avaliado, depois a nota.
 */
function pinScore(place: Place): number {
  const friends = place.friendsVisitedIds?.length ?? 0;
  return friends * 100 + Math.min(place.reviewCount, 50) * 2 + place.averageOverallRating;
}

/** Os `MAX_PINS` lugares mais relevantes dentro da área visível do mapa. */
export function topPins(list: Place[], region: Region): Place[] {
  const halfLat = region.latitudeDelta / 2;
  const halfLng = region.longitudeDelta / 2;
  const visible = list.filter(
    (p) =>
      Math.abs(p.coordinates.latitude - region.latitude) <= halfLat &&
      Math.abs(p.coordinates.longitude - region.longitude) <= halfLng,
  );
  if (visible.length <= MAX_PINS) return visible;
  return [...visible].sort((a, b) => pinScore(b) - pinScore(a)).slice(0, MAX_PINS);
}

export function clusterPlaces(list: Place[], region: Region): MapItem[] {
  if (region.latitudeDelta <= PIN_DELTA) {
    return topPins(list, region).map((place) => ({ type: 'place', place }));
  }

  const cityLevel = region.latitudeDelta > CITY_DELTA;
  const cell = cityLevel ? CITY_CELL : NEIGHBORHOOD_CELL;
  // Círculo de cidade leva ao nível de bairros; círculo de bairro, direto aos pins.
  const zoomTo = cityLevel ? CITY_DELTA * 0.6 : PIN_DELTA * 0.75;

  const groups = new Map<string, Place[]>();
  for (const p of list) {
    const key = `${cityLevel ? 'c' : 'n'}:${Math.floor(
      p.coordinates.latitude / cell,
    )}:${Math.floor(p.coordinates.longitude / cell)}`;
    const group = groups.get(key);
    if (group) group.push(p);
    else groups.set(key, [p]);
  }

  const result: MapItem[] = [];
  groups.forEach((group, key) => {
    const lat = group.reduce((sum, p) => sum + p.coordinates.latitude, 0) / group.length;
    const lng = group.reduce((sum, p) => sum + p.coordinates.longitude, 0) / group.length;
    result.push({
      type: 'cluster',
      id: key,
      count: group.length,
      coordinate: { latitude: lat, longitude: lng },
      zoomTo,
    });
  });
  return result;
}
