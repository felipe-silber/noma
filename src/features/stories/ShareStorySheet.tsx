/**
 * Sheet "Compartilhar avaliação" / "Compartilhar lista" (canvas: Compartilhar-Avaliacao
 * e Compartilhar-Lista).
 *
 *  - avaliação: até 4 visuais (Com foto, Mínimo, Em destaque, Só o lugar);
 *  - lista: até 2 visuais (Ranking, Capa);
 *  - quais aparecem é definido por `ENABLED_STORY_LAYOUTS` (constants.ts). Padrão:
 *    Mínimo, Só o lugar e Ranking. Com UMA só opção o seletor some e fica o botão
 *    do Instagram;
 *  - as duas sheets têm só "Copiar link" e "Salvar imagem".
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as RNImage, Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { appLink, captureStory, copyText, openInstagramStories, saveToPhotos } from '@/features/share/storyShare';
import { useToast } from '@/store/ToastContext';
import { colors, fonts } from '@/theme';
import { Glass, Icon, Label, PrimaryButton, RoundButton, Sheet, type IconName } from '@/ui';
import { ENABLED_STORY_LAYOUTS, STORY_H, STORY_W, type StoryLayoutKey } from './constants';
import { StoryPreview } from './StoryCanvas';
import type { StoryList, StoryReview } from './types';
import { ListCapa } from './templates/ListCapa';
import { ListRanking } from './templates/ListRanking';
import { ReviewDestaque } from './templates/ReviewDestaque';
import { ReviewLugar } from './templates/ReviewLugar';
import { ReviewMinimo } from './templates/ReviewMinimo';
import { ReviewPhoto } from './templates/ReviewPhoto';
import { styled } from '@/design-system';

const REVIEW_OPTIONS: { key: StoryLayoutKey; label: string }[] = [
  { key: 'review-photo', label: 'Com foto' },
  { key: 'review-minimo', label: 'Mínimo' },
  { key: 'review-destaque', label: 'Em destaque' },
  { key: 'review-lugar', label: 'Só o lugar' },
];
const LIST_OPTIONS: { key: StoryLayoutKey; label: string }[] = [
  { key: 'list-ranking', label: 'Ranking' },
  { key: 'list-capa', label: 'Capa' },
];

export function ShareStorySheet({
  visible,
  onClose,
  data,
  path,
  fileName,
}: {
  visible: boolean;
  onClose: () => void;
  data: StoryReview | StoryList;
  /** Caminho do conteúdo no app, para o link ("/review/abc"). */
  path: string;
  fileName: string;
}) {
  const toast = useToast();
  const isReview = data.kind === 'review';
  const options = useMemo(() => {
    const all = isReview ? REVIEW_OPTIONS : LIST_OPTIONS;
    // respeita a ordem de ENABLED_STORY_LAYOUTS
    return ENABLED_STORY_LAYOUTS.map((k) => all.find((o) => o.key === k)).filter(
      (o): o is { key: StoryLayoutKey; label: string } => !!o,
    );
  }, [isReview]);
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const stageRef = useRef<ViewInstance>(null);
  const link = appLink(path);
  const layout = options[Math.min(sel, options.length - 1)]?.key;

  // Tamanho das miniaturas por quantidade de opções (valores do canvas):
  // 4 → 0.066 (gap 4) · 3 → 0.092 (gap 10) · 2 → 0.1528 (gap 18) · 1 → sem seletor.
  const previewScale = options.length >= 4 ? 0.066 : options.length === 3 ? 0.092 : 0.1528;
  const previewGap = options.length >= 4 ? 4 : options.length === 3 ? 10 : 18;

  const render = (key: StoryLayoutKey) => {
    switch (key) {
      case 'review-photo':
        return <ReviewPhoto d={data as StoryReview} />;
      case 'review-minimo':
        return <ReviewMinimo d={data as StoryReview} />;
      case 'review-destaque':
        return <ReviewDestaque d={data as StoryReview} />;
      case 'review-lugar':
        return <ReviewLugar d={data as StoryReview} />;
      case 'list-ranking':
        return <ListRanking d={data as StoryList} />;
      default:
        return <ListCapa d={data as StoryList} />;
    }
  };

  const images = useMemo(
    () =>
      data.kind === 'review'
        ? [data.photoUri, data.placePhotoUri, data.author.avatarUri]
        : [data.coverUri, ...data.places.map((p) => p.photoUri)],
    [data],
  );

  // As fotos entram no cache já ao abrir a sheet; uma imagem remota que ainda não
  // chegou sai em branco no PNG.
  useEffect(() => {
    if (!visible) return;
    images.filter((u): u is string => !!u).forEach((u) => RNImage.prefetch(u).catch(() => false));
  }, [visible, images]);

  const withPng = async (fn: (uri: string) => Promise<unknown>) => {
    if (busy || !layout) return;
    setBusy(true);
    try {
      const urls = images.filter((u): u is string => !!u);
      if (urls.length > 0) {
        await Promise.all(urls.map((u) => RNImage.prefetch(u).catch(() => false)));
        await new Promise((resolve) => setTimeout(resolve, 150)); // deixa o palco pintar
      }
      const uri = await captureStory(stageRef, `${fileName}-${layout}.png`);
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
        withPng(async (uri) => {
          const ok = await saveToPhotos(uri);
          if (ok) toast.showSuccess('Imagem salva');
          else toast.showError('Permita o acesso às fotos para salvar.');
        }),
    },
  ];

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel={isReview ? 'Compartilhar avaliação' : 'Compartilhar lista'}
      header={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            {isReview ? 'Compartilhar avaliação' : 'Compartilhar lista'}
          </Text>
          <RoundButton icon="close" accessibilityLabel="Fechar" onPress={onClose} />
        </View>
      }
    >
      {options.length > 1 ? (
        <>
          <Label style={styles.label}>Escolha o visual do story</Label>
          <View style={[styles.previews, { gap: previewGap }]} accessibilityRole="radiogroup">
            {options.map((o, i) => {
              const on = i === sel;
              return (
                <Pressable
                  key={o.key}
                  onPress={() => setSel(i)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={o.label}
                  style={styles.preview}
                >
                  <View style={[styles.frame, on && styles.frameOn]}>
                    <StoryPreview scale={previewScale}>{render(o.key)}</StoryPreview>
                  </View>
                  <Text style={[styles.optLabel, !on && styles.optLabelOff, options.length > 3 && { fontSize: 12 }]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      <View style={styles.cta}>
        <PrimaryButton
          label="Abrir nos Stories do Instagram"
          icon="instagram"
          height={56}
          loading={busy}
          onPress={() => withPng((uri) => openInstagramStories(uri, link))}
        />
      </View>

      <View style={styles.actions}>
        {actions.map((a) => (
          <Pressable key={a.label} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={a.label} style={styles.action}>
            {({ pressed }) => (
              <>
                <Glass variant="light" radius={28} style={[styles.actionCircle, pressed && styles.pressed]}>
                  <Icon name={a.icon} size={22} color={colors.brand} />
                </Glass>
                <Text style={styles.actionLabel}>{a.label}</Text>
              </>
            )}
          </Pressable>
        ))}
      </View>

      {/* Palco fora da tela, em tamanho real, com o visual escolhido: é ele que o view-shot fotografa.
          Fora da tela (e não `opacity: 0`/`display: none`), senão a captura sai vazia. */}
      <View style={styles.stage} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={stageRef} collapsable={false} style={{ width: STORY_W, height: STORY_H }}>
          {layout ? render(layout) : null}
        </View>
      </View>
    </Sheet>
  );
}

const styles = styled(() => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  title: { flex: 1, fontFamily: fonts.heading, fontSize: 24, color: colors.ink },
  label: { paddingHorizontal: 20, marginTop: 14 },
  previews: { flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 16, marginTop: 14 },
  preview: { alignItems: 'center', gap: 8 },
  frame: { padding: 2, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(93,18,35,0.12)' },
  frameOn: { padding: 0, borderWidth: 3, borderColor: colors.brand },
  optLabel: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.brand },
  optLabelOff: { color: colors.inkMuted },
  cta: { paddingHorizontal: 20, marginTop: 18 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 12, marginTop: 18, marginBottom: 8 },
  action: { alignItems: 'center', gap: 8, width: 96 },
  actionCircle: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.ink, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  stage: { position: 'absolute', left: -STORY_W * 4, top: 0 },
}));
