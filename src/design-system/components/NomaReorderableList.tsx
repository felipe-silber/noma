import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { styled } from '../runtime';

/**
 * Ref de um componente que o arraste precisa bloquear — na prática, o
 * ScrollView que contém a lista.
 *
 * Tem que ser um `ScrollView` do `react-native-gesture-handler`. O do React
 * Native não é registrado, e `blocksExternalGesture` sobre ele vira no-op
 * silencioso: a rolagem segue ganhando a disputa pelo gesto vertical.
 *
 * Tipado largo porque as declarações dos dois pacotes não se encontram,
 * embora em tempo de execução seja o mesmo objeto.
 */
type GestureRef = React.RefObject<unknown>;

export interface ReorderRenderArgs<T> {
  item: T;
  index: number;
  /** `true` enquanto esta linha está sendo arrastada. */
  isActive: boolean;
  /**
   * Prenda este gesto à alça de arraste com um `GestureDetector`. Não o
   * aplique à linha inteira: a linha tem outros toques (abrir, remover) e o
   * arraste os engoliria.
   */
  drag: ReturnType<typeof Gesture.Pan>;
}

interface Props<T> {
  data: readonly T[];
  keyExtractor: (item: T) => string;
  /**
   * Altura de cada linha EM PONTOS, intervalo incluído. As linhas são
   * posicionadas em absoluto a partir dela: um valor diferente do layout
   * real faz as linhas se sobreporem ou abrirem buraco.
   */
  rowHeight: number;
  renderItem: (args: ReorderRenderArgs<T>) => React.ReactNode;
  onReorder: (next: T[]) => void;
  /** Ref do ScrollView que contém a lista. Ver `GestureRef`. */
  scrollRef?: GestureRef;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lista reordenável por arraste.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * O GESTO É CRIADO UMA VEZ E NUNCA RECRIADO.
 *
 * Foi a causa de o arraste não funcionar em duas versões seguidas. O gesto
 * vinha de um `useMemo` que dependia dos callbacks, e quem chama passa
 * `onReorder={(next) => ...}` inline — função nova a cada render. O objeto
 * do gesto era novo a cada render, o `GestureDetector` desmontava e
 * remontava o handler continuamente, e nenhum pan chegava a ativar: a
 * linha não se movia um pixel.
 *
 * Tudo que muda — índice, total, callbacks — é lido de refs de dentro do
 * gesto, que por isso tem lista de dependências vazia.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Não virtualiza, de propósito: uma lista curada tem dezenas de itens, e
 * sem virtualização a altura de cada linha é conhecida, que é o que torna o
 * cálculo da posição alvo simples.
 */
export function NomaReorderableList<T>({
  data,
  keyExtractor,
  rowHeight,
  renderItem,
  onReorder,
  scrollRef,
  style,
}: Props<T>) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Lidos de dentro do gesto; nunca entram em lista de dependências.
  const order = useRef(data);
  order.current = data;
  const reorderRef = useRef(onReorder);
  reorderRef.current = onReorder;

  const commit = useCallback((from: number, to: number) => {
    setActiveIndex(null);
    if (from === to) return;
    const next = [...order.current];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    reorderRef.current(next);
  }, []);

  return (
    <View style={[{ height: data.length * rowHeight }, style]}>
      {data.map((item, index) => (
        <Row
          key={keyExtractor(item)}
          index={index}
          count={data.length}
          rowHeight={rowHeight}
          isActive={activeIndex === index}
          onActivate={setActiveIndex}
          onCommit={commit}
          scrollRef={scrollRef}
          render={(active, drag) => renderItem({ item, index, isActive: active, drag })}
        />
      ))}
    </View>
  );
}

interface RowProps {
  index: number;
  count: number;
  rowHeight: number;
  isActive: boolean;
  onActivate: (i: number) => void;
  onCommit: (from: number, to: number) => void;
  scrollRef?: GestureRef;
  render: (isActive: boolean, drag: ReturnType<typeof Gesture.Pan>) => React.ReactNode;
}

function Row({
  index,
  count,
  rowHeight,
  isActive,
  onActivate,
  onCommit,
  scrollRef,
  render,
}: RowProps) {
  const offset = useSharedValue(0);

  // Índice e total mudam a cada reordenação; o gesto lê daqui para
  // continuar sendo o mesmo objeto.
  const live = useRef({ index, count, rowHeight });
  live.current = { index, count, rowHeight };

  const activateRef = useRef(onActivate);
  activateRef.current = onActivate;
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  const drag = useMemo(() => {
    const pan = Gesture.Pan()
      // Segurar a alça antes de arrastar. Sem isto o arraste concorre com a
      // rolagem logo no primeiro movimento, e a rolagem vence (o
      // `blocksExternalGesture` abaixo não alcança o ScrollView do gesture
      // handler 3): a linha não saía do lugar. Com o toque parado por um
      // instante o arraste ativa primeiro, e a rolagem é cancelada.
      .activateAfterLongPress(LONG_PRESS_MS)
      .onStart(() => {
        runOnJS(startDrag)(activateRef.current, live.current.index);
      })
      .onUpdate((e) => {
        offset.value = e.translationY;
      })
      .onEnd(() => {
        const { index: from, count: total, rowHeight: h } = live.current;
        const moved = Math.round(offset.value / h);
        const to = Math.max(0, Math.min(total - 1, from + moved));
        // Zera antes de commitar: a lista reordenada já coloca a linha na
        // posição certa, e sem isto ela aplicaria o deslocamento duas vezes.
        offset.value = 0;
        runOnJS(commitRef.current)(from, to);
      })
      .onFinalize(() => {
        offset.value = 0;
      });

    return scrollRef
      ? pan.blocksExternalGesture(scrollRef as Parameters<typeof pan.blocksExternalGesture>[0])
      : pan;
    // Dependências vazias de propósito — ver o bloco no topo do arquivo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /*
   * As linhas vizinhas NÃO abrem espaço durante o arraste: só a puxada se
   * move, e a lista se reorganiza ao soltar. A alça e a elevação deixam
   * claro o que está acontecendo.
   */
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.row,
        { top: index * rowHeight, height: rowHeight },
        animated,
        // `zIndex` fora do estilo animado: no Android ele não é animável, e
        // mudá-lo na thread de UI não reordena as camadas.
        isActive ? styles.active : null,
      ]}
    >
      {render(isActive, drag)}
    </Animated.View>
  );
}

/** Fora do worklet: `Haptics` e `setState` não rodam na thread de UI. */
/** Tempo segurando a alça até o arraste começar. */
const LONG_PRESS_MS = 180;

function startDrag(activate: (i: number) => void, index: number) {
  activate(index);
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

const styles = styled(() => ({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  active: {
    zIndex: 20,
    elevation: 8,
  },
}));
