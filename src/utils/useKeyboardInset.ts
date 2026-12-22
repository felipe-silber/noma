import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Espaço que o teclado ocupa acima da safe area inferior (0 com o teclado
 * fechado). Aplique como `paddingBottom` no container do botão de ação para ele
 * subir junto com o teclado e voltar à posição original quando fecha.
 *
 * No iOS acompanha os eventos "will" (anima junto com o teclado). No Android a
 * janela já é redimensionada pelo sistema (adjustResize), então devolve 0.
 */
export function useKeyboardInset(): number {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillChangeFrame', (e) => {
      setHeight(Math.max(0, Dimensions.get('window').height - e.endCoordinates.screenY));
    });
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // A SafeAreaView já reserva a safe area inferior; só o excedente conta.
  return Math.max(0, height - insets.bottom);
}
