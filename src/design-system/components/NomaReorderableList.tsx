import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { styled } from '../runtime';

export interface ReorderRenderArgs<T> {
  item: T;
  index: number;
  /** `true` na cópia flutuante que segue o dedo durante o arraste. */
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
   * posicionadas a partir dela: um valor diferente do layout real faz as
   * linhas se sobreporem ou abrirem buraco.
   */
  rowHeight: number;
  renderItem: (args: ReorderRenderArgs<T>) => React.ReactNode;
  onReorder: (next: T[]) => void;
  /**
   * Chamado com `true` assim que o dedo toca uma alça e com `false` quando
   * ele sai. Quem contém a lista DEVE desligar a rolagem com isso
   * (`scrollEnabled={!dragging}`), senão a rolagem disputa o toque.
   */
  onDragStateChange?: (dragging: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

/** Duração do deslize das vizinhas e do encaixe ao soltar. */
const SHIFT_MS = 180;
const SHIFT = { duration: SHIFT_MS, easing: Easing.out(Easing.cubic) };

/**
 * Lista reordenável por arraste, com as vizinhas abrindo espaço ao vivo.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * A VIEW SOB O DEDO NUNCA MUDA DE CAMADA NEM DE PAI DURANTE O TOQUE.
 *
 * Foi a causa real de o arraste falhar em várias versões seguidas (medido
 * no aparelho: o pan ativava e ~40 ms depois chegava `touchesCancel`). A
 * linha ativa ganhava `zIndex` para ficar por cima; no Fabric isso reordena
 * as views nativas (remove e reinsere), e o iOS cancela o toque de uma view
 * que sai da janela. Achatamento de View (`collapsable`) causa o mesmo.
 *
 * Por isso a linha real só fica invisível (opacidade, sem mudar camada) e
 * uma CÓPIA flutuante sem toque, acrescentada por último no contêiner,
 * segue o dedo.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Posições: cada linha é posicionada por `translateY` a partir de `slots`
 * (chave → posição), um valor compartilhado — não por `top` do React. Ao
 * soltar, `slots` recebe a nova ordem na mesma hora em que as linhas já
 * estão lá, e o re-render com os dados reordenados não move nada. Com `top`
 * do React haveria um quadro com a posição velha e outro com a nova.
 *
 * Outras regras, cada uma de uma tentativa que falhou:
 * - Gesto da API v3 (`usePanGesture`); o app usa o gesture handler 3.
 * - Config do gesto memoizada e callbacks no JS lendo refs: um gesto novo a
 *   cada render reconfigura o handler, e um worklet congelaria as refs.
 * - Nada de relações entre gestos com o ScrollView: quem contém a lista
 *   desliga a rolagem no toque (`onDragStateChange`).
 *
 * Não virtualiza, de propósito: uma lista curada tem dezenas de itens.
 */
export function NomaReorderableList<T>({
  data,
  keyExtractor,
  rowHeight,
  renderItem,
  onReorder,
  onDragStateChange,
  style,
}: Props<T>) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const dragY = useSharedValue(0);
  /** Chave da linha arrastada; '' quando nenhuma. */
  const activeKey = useSharedValue('');
  const slots = useSharedValue<Record<string, number>>({});

  // Mantém `slots` igual à ordem dos dados (itens adicionados/removidos).
  useEffect(() => {
    slots.set(Object.fromEntries(data.map((d, i) => [keyExtractor(d), i])));
  }, [data, keyExtractor, slots]);

  // Lidos de dentro do gesto; nunca entram em lista de dependências.
  const order = useRef(data);
  order.current = data;
  const keyRef = useRef(keyExtractor);
  keyRef.current = keyExtractor;
  const reorderRef = useRef(onReorder);
  reorderRef.current = onReorder;
  const dragStateRef = useRef(onDragStateChange);
  dragStateRef.current = onDragStateChange;
  const setDragging = useCallback((d: boolean) => dragStateRef.current?.(d), []);

  const activate = useCallback(
    (index: number) => {
      const item = order.current[index];
      if (item === undefined) return;
      dragY.set(0);
      activeKey.set(keyRef.current(item));
      setActiveIndex(index);
    },
    [dragY, activeKey],
  );

  const drop = useCallback(
    (from: number, to: number) => {
      // A cópia desliza até a vaga; só então a lista muda de ordem.
      dragY.set(withTiming((to - from) * rowHeight, SHIFT));
      setTimeout(() => {
        const next = [...order.current];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        slots.set(Object.fromEntries(next.map((d, i) => [keyRef.current(d), i])));
        activeKey.set('');
        setActiveIndex(null);
        if (from !== to) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          reorderRef.current(next);
        }
      }, SHIFT_MS);
    },
    [dragY, slots, activeKey, rowHeight],
  );

  // A cópia flutuante precisa de um gesto para o `GestureDetector` do
  // `renderItem`; este nunca ativa (e a cópia nem recebe toque).
  const inertGesture = usePanGesture(useMemo(() => ({ enabled: false }), []));

  const floating = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.value }],
  }));

  const activeItem = activeIndex != null ? data[activeIndex] : undefined;

  return (
    <View style={[{ height: data.length * rowHeight }, style]}>
      {data.map((item, index) => {
        const key = keyExtractor(item);
        return (
          <Row
            key={key}
            itemKey={key}
            index={index}
            count={data.length}
            rowHeight={rowHeight}
            slots={slots}
            activeKey={activeKey}
            dragY={dragY}
            onActivate={activate}
            onDrop={drop}
            onTouch={setDragging}
            render={(drag) => renderItem({ item, index, isActive: false, drag })}
          />
        );
      })}
      {activeItem !== undefined && activeIndex != null ? (
        <Animated.View
          key="__floating"
          pointerEvents="none"
          style={[styles.row, styles.floating, { top: activeIndex * rowHeight, height: rowHeight }, floating]}
        >
          {renderItem({ item: activeItem, index: activeIndex, isActive: true, drag: inertGesture })}
        </Animated.View>
      ) : null}
    </View>
  );
}

interface RowProps {
  itemKey: string;
  index: number;
  count: number;
  rowHeight: number;
  slots: SharedValue<Record<string, number>>;
  activeKey: SharedValue<string>;
  dragY: SharedValue<number>;
  onActivate: (i: number) => void;
  onDrop: (from: number, to: number) => void;
  onTouch: (down: boolean) => void;
  render: (drag: PanGesture) => React.ReactNode;
}

function Row({
  itemKey,
  index,
  count,
  rowHeight,
  slots,
  activeKey,
  dragY,
  onActivate,
  onDrop,
  onTouch,
  render,
}: RowProps) {
  // Índice e total mudam a cada reordenação; o gesto lê daqui para
  // continuar sendo o mesmo objeto.
  const live = useRef({ index, count, rowHeight });
  live.current = { index, count, rowHeight };

  const activateRef = useRef(onActivate);
  activateRef.current = onActivate;
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;
  const touchRef = useRef(onTouch);
  touchRef.current = onTouch;

  const config = useMemo(
    () => ({
      runOnJS: true,
      activeOffsetY: [-4, 4] as [number, number],
      onBegin: () => touchRef.current(true),
      onActivate: () => {
        activateRef.current(live.current.index);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      },
      onUpdate: (e: { translationY: number }) => {
        dragY.set(e.translationY);
      },
      onDeactivate: (e: { translationY: number }) => {
        const { index: from, count: total, rowHeight: h } = live.current;
        const to = Math.max(0, Math.min(total - 1, from + Math.round(e.translationY / h)));
        dropRef.current(from, to);
      },
      onFinalize: () => touchRef.current(false),
    }),
    // `dragY` e refs são estáveis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const drag = usePanGesture(config);

  /*
   * Vaga desta linha, calculada na thread de UI a cada quadro do arraste:
   * as linhas entre a origem e o alvo da arrastada andam uma vaga para
   * abrir espaço. A arrastada vai (invisível) para o alvo, sob a cópia.
   */
  const y = useSharedValue(index * rowHeight);
  useAnimatedReaction(
    () => {
      const s = slots.value;
      const mine = s[itemKey] ?? index;
      const a = activeKey.value;
      if (a === '') return mine;
      const from = s[a];
      if (from === undefined) return mine;
      const to = Math.max(0, Math.min(count - 1, from + Math.round(dragY.value / rowHeight)));
      if (a === itemKey) return to;
      if (from < to && mine > from && mine <= to) return mine - 1;
      if (from > to && mine >= to && mine < from) return mine + 1;
      return mine;
    },
    (slot, prev) => {
      if (slot === prev) return;
      const target = slot * rowHeight;
      // Fora de um arraste (primeira vez, item novo/removido, fim do
      // arraste) a linha vai direto; durante, desliza.
      y.value = prev === null || activeKey.value === '' ? target : withTiming(target, SHIFT);
    },
    [itemKey, index, count, rowHeight],
  );

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
    opacity: activeKey.value === itemKey ? 0 : 1,
  }));

  return (
    // `collapsable={false}`: o Fabric não pode achatar esta View e recriá-la
    // no meio do toque — os filhos trocariam de pai e o iOS cancelaria o
    // toque, como acontecia com o `zIndex`.
    <Animated.View collapsable={false} style={[styles.row, { height: rowHeight }, animated]}>
      {render(drag)}
    </Animated.View>
  );
}

const styles = styled(() => ({
  row: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  floating: {
    elevation: 8,
  },
}));
