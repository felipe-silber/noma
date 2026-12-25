import { StyleSheet } from 'react-native';
import { fonts } from '@/theme';
import { C } from '../constants';

/** Estilos de texto dos stories sobre foto (nome, meta e citação), compartilhados pelos templates. */
export const t = StyleSheet.create({
  name: { fontFamily: fonts.heading, color: C.white, letterSpacing: -0.8 },
  meta: { fontFamily: fonts.body, fontSize: 30, color: 'rgba(255,255,255,0.82)' },
  quote: { fontFamily: fonts.headingItalic, fontSize: 44, lineHeight: 58, color: C.white },
});
