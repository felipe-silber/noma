import React, { useCallback, useRef, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

/**
 * Ref de um componente que o arraste precisa bloquear — na prática, o
 * ScrollView que contém a lista.
 *
 * Tipado largo de propósito: o `blocksExternalGesture` do gesture-handler
 * declara `RefObject<ComponentType>`, e o ref de um `ScrollView` do RN 0.88
 * é `RefObject<ScrollViewInstance | null>`. Em tempo de execução é o mesmo
 * objeto e funciona; só as declarações não se encontram.
 */
type GestureRef = React.RefObject<unknown>;
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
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
  drag: ReturnType<typeof Gesture.Pan>;
}

interface Props<T> {
  data: readonly T[];
  keyExtractor: (item: T) => string;
  /** Altura fixa de cada linha. É o que permite calcular a posição alvo. */
  rowHeight: number;
  renderItem: (args: ReorderRenderArgs<T>) => React.ReactNode;
  onReorder: (next: T[]) => void;
  /**
   * Ref do ScrollView que contém a lista. OBRIGATÓRIO quando há um.
   *
   * Sem ele o arraste simplesmente não acontece: a rolagem e o arraste são
   * os dois gestos verticais, o ScrollView é o gesto de fora e ganha a
   * disputa sempre. `blocksExternalGesture` inverte essa prioridade depois
   * que o toque longo ativa o arraste.
   */
  scrollRef?: GestureRef;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lista reordenável por arraste.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * POR QUE NÃO `react-native-draggable-flatlist`.
 *
 * A biblioteca estava instalada e foi usada por um commit. Ela é da era da
 * arquitetura antiga do React Native, e o Expo 58 liga a New Architecture
 * por padrão: a lista não monta: nem as linhas, nem o cabeçalho, nem o
 * rodapé. A tela de criar lista ficou mostrando só a barra de publicar.
 *
 * Isto aqui não virtualiza, de propósito. Uma lista curada tem dezenas de
 * itens, não milhares, e sem virtualização a altura de cada linha é
 * conhecida — que é exatamente o que torna o cálculo do arraste simples e
 * previsível.
 * ──────────────────────────────────────────────────────────────────────────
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

  // A ordem mais recente, legível de dentro do gesto sem recriá-lo.
  const order = useRef(data);
  order.current = data;

  const commit = useCallback(
    (from: number, to: number) => {
      setActiveIndex(null);
      if (from === to) return;
      const next = [...order.current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      onReorder(next);
    },
    [onReorder],
  );

  return (
    <View style={[{ height: data.length * rowHeight }, style]}>
      {data.map((item, index) => (
        <Row
          key={keyExtractor(item)}
          index={index}
          count={data.length}
          rowHeight={rowHeight}
          activeIndex={activeIndex}
          onActivate={setActiveIndex}
          onCommit={commit}
          scrollRef={scrollRef}
          render={(isActive, drag) => renderItem({ item, index, isActive, drag })}
        />
      ))}
    </View>
  );
}

interface RowProps {
  index: number;
  count: number;
  rowHeight: number;
  activeIndex: number | null;
  onActivate: (i: number | null) => void;
  onCommit: (from: number, to: number) => void;
  scrollRef?: GestureRef;
  render: (isActive: boolean, drag: ReturnType<typeof Gesture.Pan>) => React.ReactNode;
}

function Row({
  index,
  count,
  rowHeight,
  activeIndex,
  onActivate,
  onCommit,
  scrollRef,
  render,
}: RowProps) {
  const isActive = activeIndex === index;

  /** Deslocamento do dedo, só na linha arrastada. */
  const offset = useSharedValue(0);

  const drag = React.useMemo(() => {
    const pan = Gesture.Pan()
        /*
         * Sem `activateAfterLongPress`.
         *
         * O gesto vive numa ALÇA dedicada, não na linha inteira — ali não há
         * nada com que competir, e exigir um toque sustentado só adicionava
         * uma forma de o arraste não começar. É também o comportamento das
         * alças de reordenar do iOS: pegou, moveu.
         */
        .onStart(() => {
          runOnJS(onActivate)(index);
          runOnJS(tapFeedback)();
        })
        .onUpdate((e) => {
          offset.value = e.translationY;
        })
        .onEnd(() => {
          const moved = Math.round(offset.value / rowHeight);
          const to = Math.max(0, Math.min(count - 1, index + moved));
          // Volta ao trilho antes de commitar: a lista reordenada já põe a
          // linha na posição certa, e sem zerar aqui ela saltaria.
          offset.value = 0;
          runOnJS(onCommit)(index, to);
        })
        .onFinalize(() => {
          offset.value = 0;
        });

    // Prioridade sobre a rolagem. Sem isto o ScrollView engole o arraste.
    return scrollRef
      ? pan.blocksExternalGesture(
          scrollRef as Parameters<typeof pan.blocksExternalGesture>[0],
        )
      : pan;
  }, [index, count, rowHeight, offset, onActivate, onCommit, scrollRef]);

  /*
   * As linhas vizinhas NÃO abrem espaço durante o arraste — só a linha
   * puxada se move, e a lista se reorganiza ao soltar. É menos elaborado
   * que o "abrir espaço" do iOS, e é o que dá para fazer sem medir cada
   * linha em tempo real. A alça e a elevação deixam claro o que está
   * acontecendo.
   */
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: isActive ? offset.value : 0 }],
    zIndex: isActive ? 20 : 1,
    elevation: isActive ? 8 : 0,
  }));

  return (
    <Animated.View
      style={[
        styles.row,
        { top: index * rowHeight, height: rowHeight },
        animated,
      ]}
    >
      {render(isActive, drag)}
    </Animated.View>
  );
}

/** Fora do worklet: `Haptics` não roda na thread de UI. */
function tapFeedback() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

const styles = styled(() => ({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
}));
