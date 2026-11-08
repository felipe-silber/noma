import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import {
  layout,
  styled,
} from '@/design-system';

interface Props {
  style?: ViewStyle;
}

export function Divider({ style }: Props) {
  return <View style={[styles.divider, style]} />;
}

const styles = styled((t) => ({
  divider: {
    height: layout.hairline,
    backgroundColor: t.border.subtle || t.border.subtle,
    width: '100%',
  },
}));
