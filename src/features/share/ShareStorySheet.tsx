/**
 * Sheet de compartilhamento (Compartilhar-Avaliacao / Compartilhar-Lista):
 * prévias dos estilos de story, "Abrir nos Stories do Instagram" e os atalhos
 * Copiar link, Salvar imagem, Mensagem e Mais.
 */
import React, { useRef, useState } from 'react';
import { Image as RNImage, Pressable, StyleSheet, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { Glass, Icon, Label, PrimaryButton, RoundButton, Sheet, type IconName } from '@/ui';
import { STORY_H, STORY_W } from './stories';
import {
  appLink,
  captureStory,
  copyText,
  openInstagramStories,
  saveToPhotos,
  sendMessage,
  systemShare,
} from './storyShare';

export interface StoryOption {
  key: string;
  label: string;
  render: () => React.ReactElement;
  /** Fotos remotas que o estilo desenha: são carregadas antes da captura. */
  images?: (string | null | undefined)[];
}

export function ShareStorySheet({
  visible,
  onClose,
  title,
  options,
  path,
  fileName,
  message,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: [StoryOption, StoryOption];
  /** Caminho do conteúdo no app, para o link ("/review/abc"). */
  path: string;
  fileName: string;
  /** Texto que acompanha o link em Mensagem. */
  message: string;
}) {
  const { width } = useWindowDimensions();
  const toast = useToast();
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const stageRef = useRef<ViewInstance>(null);

  const pw = Math.floor((width - 16 - 40 - 14) / 2);
  const ph = Math.round((pw * STORY_H) / STORY_W);
  const scale = pw / STORY_W;
  const link = appLink(path);

  const withImage = async (fn: (uri: string) => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      // Uma imagem remota que ainda não chegou sai em branco no PNG: garante o
      // carregamento e dá um instante para o palco pintar antes de capturar.
      const urls = (options[selected].images ?? []).filter((u): u is string => !!u);
      if (urls.length > 0) {
        await Promise.all(urls.map((u) => RNImage.prefetch(u).catch(() => false)));
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
      const uri = await captureStory(stageRef, `${fileName}-${options[selected].key}.png`);
      await fn(uri);
    } catch {
      toast.showError('Não foi possível gerar a imagem.');
    } finally {
      setBusy(false);
    }
  };

  const actions: { icon: IconName; label: string; onPress: () => void }[] = [
    {
      icon: 'link',
      label: 'Copiar link',
      onPress: async () => {
        const ok = await copyText(link);
        if (ok) toast.showSuccess('Link copiado');
        else toast.showError('Não foi possível copiar.');
      },
    },
    {
      icon: 'download',
      label: 'Salvar imagem',
      onPress: () =>
        withImage(async (uri) => {
          const ok = await saveToPhotos(uri);
          if (ok) toast.showSuccess('Imagem salva');
          else toast.showError('Permita o acesso às fotos para salvar.');
        }),
    },
    { icon: 'message', label: 'Mensagem', onPress: () => sendMessage(`${message}\n${link}`) },
    { icon: 'more', label: 'Mais', onPress: () => withImage(systemShare) },
  ];

  return (
    <Sheet visible={visible} onClose={onClose} accessibilityLabel={title}
      header={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <RoundButton icon="close" accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >
      <Label style={styles.label}>Escolha o visual do story</Label>

      <View style={styles.previews} accessibilityRole="radiogroup">
        {options.map((o, i) => {
          const on = i === selected;
          return (
            <Pressable
              key={o.key}
              onPress={() => setSelected(i)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.label}
              style={styles.preview}
            >
              <View style={[styles.frame, on && styles.frameOn, { width: pw + 8, height: ph + 8 }]}>
                <View style={[styles.mini, { width: pw, height: ph }]}>
                  <View
                    style={{
                      position: 'absolute',
                      width: STORY_W,
                      height: STORY_H,
                      left: (pw - STORY_W) / 2,
                      top: (ph - STORY_H) / 2,
                      transform: [{ scale }],
                    }}
                    pointerEvents="none"
                  >
                    {o.render()}
                  </View>
                </View>
              </View>
              <Text style={[styles.optLabel, !on && styles.optLabelOff]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.cta}>
        <PrimaryButton
          label="Abrir nos Stories do Instagram"
          icon="instagram"
          height={56}
          loading={busy}
          onPress={() => withImage((uri) => openInstagramStories(uri, link))}
        />
      </View>

      <View style={styles.actions}>
        {actions.map((a) => (
          <Pressable key={a.label} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={a.label} style={styles.action}>
            {({ pressed }) => (
              <>
                <Glass variant="light" radius={28} style={[styles.actionCircle, pressed && styles.pressed]}>
                  <Icon name={a.icon} size={20} color={colors.brand} />
                </Glass>
                <Text style={styles.actionLabel}>{a.label}</Text>
              </>
            )}
          </Pressable>
        ))}
      </View>

      {/* Palco offscreen do estilo escolhido, em tamanho real, para a captura. */}
      <View style={styles.stage} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={stageRef} collapsable={false} style={{ width: STORY_W, height: STORY_H }}>
          {options[selected].render()}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  title: { flex: 1, fontFamily: fonts.heading, fontSize: 24, color: colors.ink },
  label: { paddingHorizontal: 20, marginTop: 14 },
  previews: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, marginTop: 14 },
  preview: { alignItems: 'center', gap: 10 },
  frame: { borderRadius: 26, padding: 2, borderWidth: 2, borderColor: 'transparent' },
  frameOn: { borderColor: colors.brand },
  mini: { borderRadius: 22, overflow: 'hidden', backgroundColor: colors.sand },
  optLabel: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  optLabelOff: { color: colors.inkMuted },
  cta: { paddingHorizontal: 20, marginTop: 18 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 12, marginTop: 18, marginBottom: 8 },
  action: { alignItems: 'center', gap: 8, width: 84 },
  actionCircle: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  stage: { position: 'absolute', left: -STORY_W * 4, top: 0 },
});
