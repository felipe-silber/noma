import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { themed, colors, layout, spacing, typography } from '@/theme';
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
          backgroundColor: transparent ? 'transparent' : colors['surface-container'] || colors.background,
          borderBottomColor: transparent ? 'transparent' : colors['divider-silk'] || colors.divider,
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
            <ArrowLeftIcon size={20} color={colors['charcoal-ink'] ?? colors.textPrimary} />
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

const styles = themed((colors) => ({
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
    ...typography['body-lg'],
    fontSize: 15,
    lineHeight: 20,
    color: colors.primary ?? colors.bordeaux,
    textAlign: 'center',
  },
}));
