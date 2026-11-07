import React from 'react';
import { ActivityIndicator, StyleProp, View, ViewStyle } from 'react-native';
import { themed, colors } from '@/theme';

interface Props {
  style?: StyleProp<ViewStyle>;
}

/**
 * Loader único da tela: ocupa a área de conteúdo e centraliza um indicador
 * bordô. Enquanto a primeira carga não termina, a tela mostra só isto — nada de
 * dados provisórios, estados vazios piscando ou um loader por seção.
 */
export function ScreenLoader({ style }: Props) {
  return (
    <View style={[styles.wrap, style]} accessibilityRole="progressbar" accessibilityLabel="Carregando">
      <ActivityIndicator size="large" color={colors.bordeaux ?? colors.accent} />
    </View>
  );
}

const styles = themed((colors) => ({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
}));
