import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  NomaIconButton,
  layout,
  spacing,
  styled,
  typography,
} from '@/design-system';
import { ArrowLeftIcon } from './icons/Icons';

interface Props {
  title?: string;
  showBack?: boolean;
  right?: React.ReactNode;
  transparent?: boolean;
  /**
   * Mantém a etiqueta curta e centralizada do desenho antigo.
   *
   * Só para a tela em que o título compete com um conteúdo que já é a
   * manchete — uma foto grande, um formulário com cabeçalho próprio. Em tela
   * de conteúdo, o título grande é o certo.
   */
  compact?: boolean;
}

/**
 * Cabeçalho das telas internas.
 *
 * Alinhado ao desenho das telas principais: título grande à esquerda, em
 * `typography.h3` e na cor do texto primário, com o botão de voltar como
 * `NomaIconButton`.
 *
 * Antes era uma etiqueta de 15px centralizada em bordô. Funcionava como
 * orientação, mas deixava cada tela interna parecendo uma caixa de diálogo:
 * o olho não encontrava onde a tela começa. O título grande à esquerda segue
 * a leitura natural e dá à tela a mesma hierarquia que a Home e o Explorar.
 *
 * Não trata safe area de propósito: todas as telas que usam este cabeçalho já
 * estão dentro de um `SafeAreaView`, e somar o inset aqui dobraria o respiro
 * do topo.
 */
export function ScreenHeader({ title, showBack, right, transparent, compact }: Props) {
  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
        !transparent && styles.bordered,
      ]}
    >
      {showBack && (
        <NomaIconButton
          icon={(c, s) => <ArrowLeftIcon size={s} color={c} />}
          onPress={() => router.back()}
          accessibilityLabel="Voltar"
        />
      )}

      {!!title && (
        <Text
          style={[styles.title, compact && styles.titleCompact]}
          numberOfLines={1}
          accessibilityRole="header"
        >
          {title}
        </Text>
      )}

      {/* Cresce com o conteúdo e nunca encolhe, para rótulos de ação como
          "Publicar" / "Salvar" ficarem sempre numa linha só. */}
      {!!right && <View style={styles.right}>{right}</View>}
    </View>
  );
}

const styles = styled((t) => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  containerCompact: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  bordered: {
    borderBottomWidth: layout.hairline,
    borderBottomColor: t.border.subtle,
  },
  title: {
    ...typography.h3,
    color: t.text.primary,
    flex: 1,
    minWidth: 0,
  },
  titleCompact: {
    ...typography.bodyLg,
    color: t.accent.ink,
    textAlign: 'center',
  },
  right: {
    flexShrink: 0,
    alignItems: 'flex-end',
  },
}));
