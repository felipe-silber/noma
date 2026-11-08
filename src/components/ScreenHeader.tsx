import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  layout,
  spacing,
  styled,
  theme,
  typography,
} from '@/design-system';
import { ArrowLeftIcon } from './icons/Icons';

interface Props {
  title?: string;
  showBack?: boolean;
  right?: React.ReactNode;
  transparent?: boolean;
}

/**
 * Cabeçalho padrão das telas internas.
 *
 * Título curto e centralizado, colado no topo: é uma etiqueta de orientação,
 * não a manchete da tela. O conteúdo é que deve puxar o olho, então a barra
 * ocupa o mínimo de altura possível.
 */
export function ScreenHeader({ title, showBack, right, transparent }: Props) {
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: transparent ? 'transparent' : theme.bg.canvas || theme.bg.canvas,
          borderBottomColor: transparent ? 'transparent' : theme.border.subtle || theme.border.subtle,
        },
      ]}
    >
      <View style={styles.side}>
        {showBack && (
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <ArrowLeftIcon size={20} color={theme.text.primary} />
          </Pressable>
        )}
      </View>
      {!!title && (
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
      )}
      <View style={styles.rightSide}>{right}</View>
    </View>
  );
}

const styles = styled((t) => ({
  // Barra baixa e colada no topo.
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: layout.screenPaddingH,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: layout.hairline,
  },
  side: {
    width: 40,
    alignItems: 'flex-start',
  },
  // O slot da direita cresce com o conteúdo e nunca encolhe, para rótulos de
  // ação como "Publicar" / "Salvar" ficarem sempre numa linha só.
  rightSide: {
    minWidth: 40,
    flexShrink: 0,
    alignItems: 'flex-end',
    paddingLeft: spacing.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  // Etiqueta curta, centralizada, em bordô.
  title: {
    flex: 1,
    ...typography.bodyLg,
    fontSize: 15,
    lineHeight: 20,
    color: t.accent.ink,
    textAlign: 'center',
  },
}));
