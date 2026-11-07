import { Platform, TextStyle } from 'react-native';

const serif = Platform.select({
  ios: 'Fraunces',
  android: 'Fraunces',
  default: 'Fraunces',
});

const sans = Platform.select({
  ios: 'Inter',
  android: 'Inter',
  default: 'Inter',
});

const mono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'Menlo',
});

const baseTypography = {
  'display-hero': {
    fontFamily: serif,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.02,
    fontWeight: '400',
  } as TextStyle,
  'headline-lg': {
    fontFamily: serif,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.01,
    fontWeight: '400',
  } as TextStyle,
  'headline-lg-mobile': {
    fontFamily: serif,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '400',
  } as TextStyle,
  'headline-md': {
    fontFamily: serif,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '400',
  } as TextStyle,
  'body-lg': {
    fontFamily: sans,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  } as TextStyle,
  'body-md': {
    fontFamily: sans,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  } as TextStyle,
  'label-caps': {
    fontFamily: sans,
    fontSize: 10,
    fontWeight: '400',
    lineHeight: 12,
    letterSpacing: 0.12,
    textTransform: 'uppercase',
  } as TextStyle,
  'meta-data': {
    fontFamily: sans,
    fontSize: 11,
    fontWeight: '400',
    lineHeight: 15,
  } as TextStyle,
  'meta-caps': {
    fontFamily: sans,
    fontSize: 9,
    fontWeight: '400',
    lineHeight: 12,
    letterSpacing: 0.08,
    textTransform: 'uppercase',
  } as TextStyle,
  rating: {
    fontFamily: mono,
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0,
  } as TextStyle,
};

export const typography: typeof baseTypography & Record<string, TextStyle> = {
  ...baseTypography,
  display: baseTypography['display-hero'],
  h1: baseTypography['headline-lg'],
  h2: baseTypography['headline-md'],
  h3: baseTypography['headline-md'],
  body: baseTypography['body-lg'],
  bodySmall: baseTypography['body-md'],
  caption: baseTypography['meta-data'],
  overline: baseTypography['label-caps'],
  small: baseTypography['meta-data'],
  subtitle: baseTypography['body-md'],
  button: baseTypography['body-md'],
  title: baseTypography['headline-md'],
};

export type TypographyVariant = keyof typeof baseTypography;
