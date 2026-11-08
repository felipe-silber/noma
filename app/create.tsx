import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRightIcon, EditIcon, ListIcon } from '@/components/icons/Icons';
import {
  PressableScale,
  layout,
  radius,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';

interface Option {
  key: string;
  title: string;
  description: string;
  icon: (color: string, size: number) => React.ReactNode;
  href: Parameters<typeof router.push>[0];
}

const OPTIONS: Option[] = [
  {
    key: 'review',
    title: 'Avaliar um lugar',
    description: 'Conte como foi a sua visita',
    icon: (c, s) => <EditIcon size={s} color={c} />,
    href: { pathname: '/review/search', params: { mode: 'review' } },
  },
  {
    key: 'list',
    title: 'Criar uma lista',
    description: 'Reúna lugares em uma coleção sua',
    icon: (c, s) => <ListIcon size={s} color={c} />,
    href: '/list/new',
  },
];

/**
 * As duas ações do botão "+".
 *
 * Eram dois cards fotográficos com imagens de banco do Unsplash sob um banho
 * bordô. Destoavam por duas razões: o §10 pede fotografia do lugar real e
 * desaconselha stock sem relação ("evitar stock sem relação com o lugar real
 * na produção"), e nenhuma das duas ações TEM um lugar — avaliar e criar
 * lista são verbos, não lugares. A foto decorava sem informar.
 *
 * Agora são duas linhas tipográficas, com o ícone da ação. Mais perto do
 * resto do app, e sem prometer uma imagem que não existe.
 */
export default function CreateModal() {
  const insets = useSafeAreaInsets();
  const t = theme;

  const go = (href: Option['href']) => {
    router.back();
    // A folha precisa terminar de sair antes do push, senão a tela nova
    // entra por baixo dela.
    setTimeout(() => router.push(href), 180);
  };

  return (
    <Pressable style={styles.backdrop} onPress={() => router.back()} accessibilityLabel="Fechar">
      <Pressable
        style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}
        onPress={(e) => e.stopPropagation()}
      >
        <View style={styles.handle} />

        <Text style={styles.title}>O que você quer criar?</Text>

        <View style={styles.options}>
          {OPTIONS.map((option) => (
            <PressableScale
              key={option.key}
              onPress={() => go(option.href)}
              accessibilityRole="button"
              accessibilityLabel={`${option.title}. ${option.description}`}
              style={styles.option}
            >
              <View style={styles.iconRing}>{option.icon(t.accent.ink, 22)}</View>

              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{option.title}</Text>
                <Text style={styles.optionDesc} numberOfLines={2}>
                  {option.description}
                </Text>
              </View>

              <ChevronRightIcon size={18} color={t.text.muted} />
            </PressableScale>
          ))}
        </View>
      </Pressable>
    </Pressable>
  );
}

const styles = styled((t) => ({
  backdrop: {
    flex: 1,
    backgroundColor: t.overlay.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: t.bg.canvas,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: t.border.strong,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
  },
  options: {
    gap: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: t.bg.surface,
    borderWidth: 1,
    borderColor: t.border.subtle,
  },
  iconRing: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.accent.subtle,
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  optionTitle: {
    ...typography.cardTitle,
    color: t.text.primary,
  },
  optionDesc: {
    ...typography.caption,
    color: t.text.secondary,
  },
}));
