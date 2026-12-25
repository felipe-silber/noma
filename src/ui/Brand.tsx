/**
 * Marca do noma: wordmark monoline com a mordida no "o" (conceito J) e o
 * símbolo do "o" mordido usado como padrão decorativo e nas ilustrações de
 * estado vazio. Geometria copiada do protótipo.
 */
import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Mask, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';
import { styled } from '@/design-system';

export function Wordmark({ width = 86, color = colors.brand }: { width?: number; color?: string }) {
  const id = `bite-${useId().replace(/:/g, '')}`;
  const height = (width * 126) / 582;
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 30 582 126"
      fill="none"
      stroke={color}
      strokeWidth={22}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityLabel="noma"
    >
      <Defs>
        <Mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="200">
          <Rect width="600" height="200" fill="#fff" />
          <Circle cx="248" cy="74" r="17" fill="#000" />
          <Circle cx="233.5" cy="52.5" r="17" fill="#000" />
          <Circle cx="211" cy="39" r="17" fill="#000" />
        </Mask>
      </Defs>
      <Path d="M20 51V140M20 91A40 40 0 0 1 100 91V140" />
      <Circle cx="192.5" cy="95.5" r="44.5" mask={`url(#${id})`} />
      <Circle cx="192.5" cy="95.5" r="15" fill={color} stroke="none" />
      <Path d="M285 51V140M285 86A35 35 0 0 1 355 86V140M355 86A35 35 0 0 1 425 86V140" />
      <Circle cx="517.5" cy="95.5" r="44.5" />
      <Path d="M562 51V140" />
    </Svg>
  );
}

/** O "o" mordido. `strokeWidth` no espaço de 120. */
export function BiteMark({
  size,
  color,
  strokeWidth = 16,
  style,
}: {
  size: number;
  color: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `mark-${useId().replace(/:/g, '')}`;
  return (
    <View pointerEvents="none" style={style}>
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none" stroke={color} strokeWidth={strokeWidth}>
        <Defs>
          <Mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
            <Rect width="120" height="120" fill="#fff" />
            <Circle cx="107" cy="43" r="13" fill="#000" />
            <Circle cx="95.5" cy="24.5" r="13" fill="#000" />
            <Circle cx="77" cy="13" r="13" fill="#000" />
          </Mask>
        </Defs>
        <Circle cx="60" cy="60" r={strokeWidth >= 16 ? 40 : 42} mask={`url(#${id})`} strokeLinecap="round" />
        <Circle cx="60" cy="60" r="14" fill={color} stroke="none" />
      </Svg>
    </View>
  );
}

/**
 * Padrão decorativo do canto superior direito (Acesso, Perfil): o "o" mordido
 * grande, parcialmente fora da tela.
 */
export function CornerMark({
  size,
  right,
  top,
  color,
}: {
  size: number;
  right: number;
  top: number;
  color: string;
}) {
  return <BiteMark size={size} color={color} style={[styles.abs, { right, top }]} />;
}

const styles = styled(() => ({
  abs: { position: 'absolute' },
}));
