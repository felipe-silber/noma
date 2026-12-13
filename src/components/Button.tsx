import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { NomaButton } from '@/design-system';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Botão das telas internas.
 *
 * Adaptador sobre `NomaButton` (§7). A única diferença de contrato é o nome
 * de uma variante: aqui `ghost`, lá `tertiary` — o mesmo botão sem
 * preenchimento. O resto das propriedades casa uma a uma.
 *
 * Com isto as telas que ainda importam `@/components/Button` passam a ter a
 * altura de 50pt do §5 e o rótulo em Inter 600, em vez dos 44pt e do CAIXA
 * ALTA do desenho antigo — sem precisar tocar em cada chamada.
 */
export function Button({ variant = 'primary', ...rest }: Props) {
  return <NomaButton variant={variant === 'ghost' ? 'tertiary' : variant} {...rest} />;
}
