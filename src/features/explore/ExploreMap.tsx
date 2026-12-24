import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, {
  Marker,
  PROVIDER_DEFAULT,
  type MapMarker,
  type MapPressEvent,
  type MarkerPressEvent,
  type MarkerSelectEvent,
  type Region,
} from 'react-native-maps';
import { NomaMapCluster, NomaMapPin } from '@/design-system';
import { useTheme } from '@/store/ThemeContext';
import type { Place } from '@/types';
import { runtimeUser } from '@/data/runtime';
import { NEARBY_DELTA, SAO_PAULO, clusterPlaces, type MapItem } from './clustering';

/** Quanto tempo um toque no pino ainda "protege" a seleção do evento do mapa. */
const MARKER_PRESS_WINDOW_MS = 1500;
/** Dois eventos do mesmo pino dentro deste prazo são o mesmo toque. */
const DUPLICATE_PRESS_MS = 800;

export interface ExploreMapHandle {
  /** Desliza até o ponto preservando o zoom atual. */
  panTo: (c: { latitude: number; longitude: number }) => void;
  /** Vai até o ponto e troca o zoom. */
  focus: (c: { latitude: number; longitude: number }, delta?: number) => void;
}

interface Props {
  places: Place[];
  /**
   * Chamado quando o enquadramento se assentou num lugar novo.
   *
   * Só dispara no mesmo represamento que decide reagrupar os pins — não a
   * cada quadro do arrasto. Quem recebe usa para buscar os lugares da área
   * visível; sem isso, o mapa só tem os pins de onde a pessoa estava quando
   * abriu a tela, e arrastar para longe mostra um mapa vazio.
   */
  onRegionSettled?: (region: Region) => void;
  selectedId: string | null;
  initialCenter: { latitude: number; longitude: number } | null;
  showUser: boolean;
  onSelect: (place: Place) => void;
  onPressEmpty: () => void;
}

/**
 * O mapa e seus pins.
 *
 * Mantém o enquadramento em dois lugares de propósito:
 *
 * - `liveRegion` (ref) é o enquadramento real, atualizado a cada quadro;
 * - `region` (estado) é represado, e só muda quando o movimento foi grande o
 *   bastante para valer reagrupar os pins.
 *
 * Sem essa separação, arrastar o mapa reagrupava 500 lugares a cada quadro.
 * Com ela, o `panTo` precisa ler `liveRegion` e não `region` — era daí que
 * vinha o mapa "encolhendo" a cada toque num pin.
 */
export const ExploreMap = forwardRef<ExploreMapHandle, Props>(function ExploreMap(
  { places, selectedId, initialCenter, showUser, onSelect, onPressEmpty, onRegionSettled },
  ref,
) {
  const { scheme } = useTheme();
  const mapRef = useRef<MapView>(null);
  const liveRegion = useRef<Region>(SAO_PAULO);
  const [region, setRegion] = useState<Region>(SAO_PAULO);

  // Um toque no pin também chega ao `onPress` do mapa (no iOS o reconhecedor de
  // toque do mapa dispara mesmo quando o toque é num marcador). Registra o
  // instante para o handler do mapa ignorar esse evento e não limpar a
  // seleção que o usuário acabou de fazer.
  //
  // A janela é de 1,5 s, e não de 300 ms, porque o evento do mapa é processado
  // DEPOIS que o React termina de renderizar a seleção (o card, os 30 pins).
  // Em aparelho lento ou build de desenvolvimento essa renderização passa de
  // 300 ms, o evento do mapa chegava "tarde", limpava a seleção e o toque no
  // pino parecia não fazer nada.
  const lastMarkerPress = useRef(0);

  /*
   * Janela de redesenho dos marcadores.
   *
   * O `react-native-maps` guarda um snapshot da view de cada marcador e só o
   * atualiza enquanto `tracksViewChanges` está ligado. Com ele sempre
   * ligado, 30 marcadores re-renderizam a cada quadro e o mapa engasga; com
   * ele sempre desligado, o pino tocado nunca muda de aparência — que era o
   * sintoma de "cliquei no pino e ele não expandiu".
   *
   * A saída é ligar por um instante a cada troca de seleção: tempo de
   * desenhar os dois pinos que mudaram (o que saiu e o que entrou) e voltar
   * a congelar.
   */
  const [tracking, setTracking] = useState(false);
  useEffect(() => {
    setTracking(true);
    const timer = setTimeout(() => setTracking(false), 350);
    return () => clearTimeout(timer);
  }, [selectedId]);

  const focus = useCallback(
    (coordinate: { latitude: number; longitude: number }, delta = 0.02) => {
      const next = { ...coordinate, latitudeDelta: delta, longitudeDelta: delta };
      liveRegion.current = next;
      mapRef.current?.animateToRegion(next, 450);
    },
    [],
  );

  const panTo = useCallback((coordinate: { latitude: number; longitude: number }) => {
    const { latitudeDelta, longitudeDelta } = liveRegion.current;
    mapRef.current?.animateToRegion({ ...coordinate, latitudeDelta, longitudeDelta }, 320);
  }, []);

  useImperativeHandle(ref, () => ({ panTo, focus }), [panTo, focus]);

  /*
   * O mesmo represamento serve a dois propósitos: reagrupar os pins e avisar
   * quem está acima para buscar os lugares da nova área. Um só porque o
   * critério é o mesmo — "o movimento foi grande o bastante para importar".
   */
  const settled = useRef<Region | null>(null);
  useEffect(() => {
    if (settled.current === region) return;
    settled.current = region;
    onRegionSettled?.(region);
  }, [region, onRegionSettled]);

  const onRegionChangeComplete = useCallback((next: Region) => {
    liveRegion.current = next;
    setRegion((prev) => {
      const zoomChanged =
        Math.abs(next.latitudeDelta - prev.latitudeDelta) / prev.latitudeDelta > 0.3;
      const moved =
        Math.abs(next.latitude - prev.latitude) > prev.latitudeDelta * 0.35 ||
        Math.abs(next.longitude - prev.longitude) > prev.longitudeDelta * 0.35;
      return zoomChanged || moved ? next : prev;
    });
  }, []);

  const items = React.useMemo<MapItem[]>(() => {
    const base = clusterPlaces(places, region);
    if (!selectedId) return base;

    // O lugar escolhido na folha de baixo pode não estar entre os mais
    // relevantes da área — mas, tendo sido escolhido, precisa ter pin.
    if (base.some((i) => i.type === 'place' && i.place.id === selectedId)) return base;
    const place = places.find((p) => p.id === selectedId);
    return place ? [...base, { type: 'place', place }] : base;
  }, [places, region, selectedId]);

  /*
   * Como o toque num pino chega até aqui.
   *
   * No iOS, tocar num marcador com view própria faz o MapKit SELECIONAR o
   * marcador, e o react-native-maps transforma isso em `onSelect` (no Marker)
   * e `onMarkerSelect` (no MapView), com a ação "marker-select". O `onPress`
   * depende de um reconhecedor de toque separado que, com marcador
   * personalizado na arquitetura nova, não dispara — e era só ele que
   * ouvíamos: o pino recebia o toque e nada acontecia, sem erro.
   *
   * Ouvimos os quatro (select e press, no marcador e no mapa); todos fazem a
   * mesma coisa e selecionar o mesmo lugar duas vezes é inofensivo.
   *
   * Depois de tratar, desmarcamos o marcador no MapKit. Senão ele fica
   * "selecionado" lá dentro, e um segundo toque no mesmo pino (depois de fechar
   * o card) não gera evento nenhum. A aparência de selecionado vem do React
   * (`selectedId`), não do MapKit, então desmarcar lá não muda nada na tela.
   */
  const markerRefs = useRef(new Map<string, MapMarker>());
  const itemsById = React.useMemo(() => {
    const byId = new Map<string, MapItem>();
    for (const item of items) byId.set(item.type === 'cluster' ? `c:${item.id}` : item.place.id, item);
    return byId;
  }, [items]);

  // Um só toque chega por até quatro caminhos (ver acima). O mesmo pino dentro
  // desta janela é o mesmo toque: sem isto, onde `onSelect` navega (o mapa da
  // lista abre a página do lugar), um toque empilhava a página 3 ou 4 vezes e
  // era preciso voltar o mesmo tanto.
  const lastHandled = useRef({ key: '', at: 0 });

  const pressItem = useCallback(
    (item: MapItem | undefined) => {
      if (!item) return;
      lastMarkerPress.current = Date.now();
      const key = item.type === 'cluster' ? `c:${item.id}` : item.place.id;
      if (lastHandled.current.key === key && Date.now() - lastHandled.current.at < DUPLICATE_PRESS_MS) return;
      lastHandled.current = { key, at: Date.now() };
      if (item.type === 'cluster') focus(item.coordinate, item.zoomTo);
      else onSelect(item.place);
      requestAnimationFrame(() => markerRefs.current.get(key)?.hideCallout());
    },
    [focus, onSelect],
  );

  const markerRef = useCallback(
    (key: string) => (marker: MapMarker | null) => {
      if (marker) markerRefs.current.set(key, marker);
      else markerRefs.current.delete(key);
    },
    [],
  );

  return (
    <MapView
      ref={mapRef}
      provider={PROVIDER_DEFAULT}
      // O mapa acompanha o tema do app, não o do aparelho: com o app claro num
      // celular em modo escuro, o Apple Maps ficaria escuro sozinho.
      userInterfaceStyle={scheme}
      style={StyleSheet.absoluteFill}
      initialRegion={
        initialCenter
          ? { ...initialCenter, latitudeDelta: NEARBY_DELTA, longitudeDelta: NEARBY_DELTA }
          : SAO_PAULO
      }
      onRegionChangeComplete={onRegionChangeComplete}
      onMarkerSelect={(e: MarkerSelectEvent) => {
        pressItem(itemsById.get(e.nativeEvent.id));
      }}
      onMarkerPress={(e: MarkerPressEvent) => {
        pressItem(itemsById.get(e.nativeEvent.id));
      }}
      onPress={(e: MapPressEvent) => {
        // O evento do mapa às vezes já diz que o toque foi num marcador.
        // O tipo diz só "press", mas o nativo também manda as ações de marcador.
        const action = e.nativeEvent.action as string | undefined;
        if (action === 'marker-press' || action === 'marker-select') return;
        if (Date.now() - lastMarkerPress.current < MARKER_PRESS_WINDOW_MS) {
          // Consumido: o próximo toque em área vazia volta a limpar a seleção.
          lastMarkerPress.current = 0;
          return;
        }
        onPressEmpty();
      }}
      showsUserLocation={showUser}
      showsMyLocationButton={false}
      showsPointsOfInterests={false}
    >
      {items.map((item) => {
        if (item.type === 'cluster') {
          return (
            <Marker
              key={`c-${item.id}-${item.count}`}
              ref={markerRef(`c:${item.id}`)}
              identifier={`c:${item.id}`}
              coordinate={item.coordinate}
              onPress={() => pressItem(item)}
              onSelect={() => pressItem(item)}
              tracksViewChanges={false}
            >
              <NomaMapCluster count={item.count} />
            </Marker>
          );
        }

        const p = item.place;
        const selected = selectedId === p.id;
        return (
          <Marker
            key={p.id}
            ref={markerRef(p.id)}
            identifier={p.id}
            coordinate={p.coordinates}
            onSelect={() => {
              pressItem(item);
            }}
            onPress={() => {
              pressItem(item);
            }}
            tracksViewChanges={tracking}
            // O selecionado por cima: as caixas dos marcadores se tocam.
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={selected ? 10 : 1}
          >
            <NomaMapPin
              category={p.category}
              selected={selected}
              rating={p.averageOverallRating || p.rating}
              friend={p.friendsVisitedIds?.length ? runtimeUser(p.friendsVisitedIds[0])?.name : null}
            />
          </Marker>
        );
      })}
    </MapView>
  );
});
