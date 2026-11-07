import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { themed, colors, layout } from '@/theme';

interface Props {
  style?: ViewStyle;
}

export function Divider({ style }: Props) {
  return <View style={[styles.divider, style]} />;
}

const styles = themed((colors) => ({
  divider: {
    height: layout.hairline,
    backgroundColor: colors['divider-silk'] || colors.divider,
    width: '100%',
  },
}));
