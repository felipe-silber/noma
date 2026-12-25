import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { usePanGesture, type NativeGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { styled } from '../runtime';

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
  drag: PanGesture;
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
  /**
   * Gesto nativo do ScrollView (do `react-native-gesture-handler`) que contém
   * a lista — obtenha com `onGestureUpdate_CAN_CAUSE_INFINITE_RERENDER`
   * passando um `setState`. O arraste o bloqueia: sem isso a rolagem rouba o
   * toque assim que o dedo se move, e a linha volta para o lugar.
   */
  scrollGesture?: NativeGesture | null;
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
  scrollGesture,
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
          scrollGesture={scrollGesture}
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
  scrollGesture?: NativeGesture | null;
  render: (isActive: boolean, drag: PanGesture) => React.ReactNode;
}

function Row({
  index,
  count,
  rowHeight,
  isActive,
  onActivate,
  onCommit,
  scrollGesture,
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

  /*
   * API v3 do gesture handler (`usePanGesture`), não a legada `Gesture.Pan()`.
   * O app usa o gesture handler 3, cujo `ScrollView` é v3: a relação de
   * bloqueio da API legada (`blocksExternalGesture(ref)`) não chega nele, a
   * rolagem ativava por cima do arraste e o cancelava — a linha dava um
   * tranco e voltava para o lugar.
   *
   * Callbacks no JS (`runOnJS`): leem refs que mudam a cada render, e um
   * worklet as congelaria na primeira cópia (índice velho após reordenar).
   * Para dezenas de linhas o custo é irrelevante.
   *
   * Config memoizada: um objeto novo reconfiguraria o handler nativo a cada
   * render — inclusive no render que marca a linha como ativa.
   */
  const config = useMemo(
    () => ({
      runOnJS: true,
      // Segurar a alça antes de arrastar; um movimento antes disso falha o
      // arraste e libera a rolagem.
      activateAfterLongPress: LONG_PRESS_MS,
      block: scrollGesture ?? undefined,
      onActivate: () => startDrag(activateRef.current, live.current.index),
      onUpdate: (e: { translationY: number }) => {
        offset.value = e.translationY;
      },
      onDeactivate: (e: { translationY: number }) => {
        const { index: from, count: total, rowHeight: h } = live.current;
        const to = Math.max(0, Math.min(total - 1, from + Math.round(e.translationY / h)));
        // Zera antes de commitar: a lista reordenada já põe a linha no lugar
        // certo, e sem isto o deslocamento seria aplicado duas vezes.
        offset.value = 0;
        commitRef.current(from, to);
      },
      onFinalize: () => {
        offset.value = 0;
      },
    }),
    [scrollGesture, offset],
  );
  const drag = usePanGesture(config);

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
