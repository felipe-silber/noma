import React, { useCallback, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

/** Proporção de story (9:16). O card é montado nessa escala e exportado em 3x. */
export const STORY_WIDTH = 360;
export const STORY_HEIGHT = 640;
const EXPORT_SCALE = 3;

/**
 * Captura o card de story e entrega a imagem para o Instagram.
 *
 * O card é montado fora da tela (veja `StoryStage`), virado em PNG 1080x1920 e
 * passado para a folha de compartilhamento do sistema — que no iOS e no Android
 * lista "Stories" do Instagram como destino. Publicar direto no story sem passar
 * por essa folha exige escrever nos itens de pasteboard próprios do Instagram,
 * o que precisa de módulo nativo e não existe no Expo gerenciado.
 */
export function useStoryShare() {
  const ref = useRef<ViewInstance>(null);
  const [sharing, setSharing] = useState(false);

  const share = useCallback(async (fileName: string) => {
    if (sharing) return;
    setSharing(true);
    try {
      const uri = await captureRef(ref, {
        format: 'png',
        quality: 1,
        width: STORY_WIDTH * EXPORT_SCALE,
        height: STORY_HEIGHT * EXPORT_SCALE,
        fileName,
      });
      if (!(await Sharing.isAvailableAsync())) return;
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Compartilhar no story',
        ...(Platform.OS === 'ios' ? { UTI: 'public.png' } : null),
      });
    } finally {
      setSharing(false);
    }
  }, [sharing]);

  return { ref, share, sharing };
}

interface Props {
  innerRef: React.RefObject<ViewInstance | null>;
  children: React.ReactNode;
}

/**
 * Monta o card fora da área visível. Ele precisa estar realmente no layout
 * (e não apenas com `opacity: 0`) para o view-shot ter o que capturar.
 */
export function StoryStage({ innerRef, children }: Props) {
  return (
    <View style={styles.stage} pointerEvents="none" accessibilityElementsHidden>
      <View ref={innerRef} collapsable={false} style={styles.canvas}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fora da viewport, mas com opacidade 1: o view-shot precisa do node desenhado
  // normalmente para ter o que capturar.
  stage: {
    position: 'absolute',
    left: -STORY_WIDTH * 3,
    top: 0,
  },
  canvas: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
    overflow: 'hidden',
  },
});
