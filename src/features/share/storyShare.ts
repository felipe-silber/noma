/**
 * Ações de compartilhamento dos stories (`docs/05-stories-instagram.md`).
 *
 * Os módulos nativos (`react-native-share`, `expo-media-library`,
 * `expo-clipboard`) são carregados só se existirem no binário: um dev build
 * antigo continua abrindo o app e cai na folha de compartilhamento do sistema.
 *
 * Instagram Stories direto exige um Facebook App ID
 * (`EXPO_PUBLIC_FACEBOOK_APP_ID`). Sem ele, "Abrir nos Stories" usa a folha
 * do sistema, que lista "Stories" do Instagram como destino.
 */
import type { RefObject } from 'react';
import { Linking, Platform, TurboModuleRegistry, type ViewInstance } from 'react-native';
import * as Linking2 from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { requireOptionalNativeModule } from 'expo';
import { STORY_H, STORY_W } from '@/features/stories/constants';

const FACEBOOK_APP_ID = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? '';

type RNShareModule = typeof import('react-native-share').default;

function rnShare(): RNShareModule | null {
  try {
    if (!TurboModuleRegistry.get('RNShare')) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('react-native-share') as typeof import('react-native-share')).default;
  } catch {
    return null;
  }
}

export async function captureStory(ref: RefObject<ViewInstance | null>, fileName: string): Promise<string> {
  return captureRef(ref, {
    format: 'png',
    quality: 1,
    // O quadro já é 1080×1920: o PNG sai exatamente com esse tamanho.
    width: STORY_W,
    height: STORY_H,
    fileName,
  });
}

async function systemShare(uri: string) {
  if (!(await Sharing.isAvailableAsync())) return;
  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: 'Compartilhar',
    ...(Platform.OS === 'ios' ? { UTI: 'public.png' } : null),
  });
}

/** Abre o editor de Stories do Instagram com a imagem como fundo. */
export async function openInstagramStories(uri: string, link?: string): Promise<void> {
  const Share = rnShare();
  if (Share && FACEBOOK_APP_ID) {
    try {
      await Share.shareSingle({
        social: Share.Social.INSTAGRAM_STORIES as never,
        appId: FACEBOOK_APP_ID,
        backgroundImage: uri,
        attributionURL: link,
      });
      return;
    } catch {
      // Instagram não instalado ou recusou: cai na folha do sistema.
    }
  }
  await systemShare(uri);
}

/** Salva o PNG na galeria. Devolve `false` se não deu (sem permissão/módulo). */
export async function saveToPhotos(uri: string): Promise<boolean> {
  if (!requireOptionalNativeModule('ExpoMediaLibrary')) {
    await systemShare(uri);
    return true;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const MediaLibrary = require('expo-media-library') as typeof import('expo-media-library');
  const perm = await MediaLibrary.requestPermissionsAsync(true);
  if (!perm.granted) return false;
  await MediaLibrary.saveToLibraryAsync(uri);
  return true;
}

/** Copia o texto para a área de transferência. */
export async function copyText(text: string): Promise<boolean> {
  if (!requireOptionalNativeModule('ExpoClipboard')) return false;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Clipboard = require('expo-clipboard') as typeof import('expo-clipboard');
  await Clipboard.setStringAsync(text);
  return true;
}

/** Abre o app de mensagens com o texto. */
export function sendMessage(text: string) {
  const sep = Platform.OS === 'ios' ? '&' : '?';
  Linking.openURL(`sms:${sep}body=${encodeURIComponent(text)}`).catch(() => undefined);
}

export { systemShare };

/** Link do conteúdo dentro do app (`noma://review/…`). */
export function appLink(path: string): string {
  return Linking2.createURL(path);
}
