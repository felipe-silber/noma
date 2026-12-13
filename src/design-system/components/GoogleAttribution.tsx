import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { styled } from '../runtime';
import { spacing } from '../tokens/layout';
import { typography } from '../tokens/typography';

/**
 * Crédito ao Google Maps — §14.2 e as Políticas da Places API.
 *
 * As políticas exigem que conteúdo da Places API exibido FORA de um mapa do
 * Google traga a atribuição: "o logo do Google Maps sempre que possível; onde
 * o espaço é limitado, o texto **Google Maps** é aceitável".
 *
 * Num card de 112pt não cabe o crédito do autor da foto — e as políticas
 * permitem omiti-lo "quando o espaço é limitado, desde que o usuário possa
 * acessar uma versão maior com a atribuição completa". É o que o toque no
 * card faz: abre a página do lugar, onde o autor está creditado.
 *
 * O que não pode ser omitido é este: a fonte. Por isso a peça existe e por
 * isso ela é discreta mas presente — obrigação, não enfeite.
 *
 * Renderize apenas quando houver conteúdo do Google de fato na tela. Creditar
 * o Google numa lista que só mostra foto própria seria dizer algo falso.
 */
export function GoogleAttribution({
  label = 'Algumas fotos',
  style,
}: {
  /** O que veio do Google nesta tela. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.wrap, style]} accessibilityRole="text">
      <Text style={styles.text}>{label}: Google Maps</Text>
    </View>
  );
}

const styles = styled((t) => ({
  wrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  text: {
    ...typography.micro,
    color: t.text.muted,
  },
}));
