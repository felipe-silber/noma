import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { NomaEmptyState } from '@/design-system';

interface Props {
  /** Elemento de ícone já montado — a forma antiga de passar ícone. */
  icon?: React.ReactNode;
  title: string;
  text?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

/**
 * Estado vazio das telas internas.
 *
 * É um adaptador sobre `NomaEmptyState` (§7), não um segundo desenho. Existia
 * como componente próprio desde antes do design system, e as onze telas que o
 * usam passam o ícone já montado (`<UserIcon …/>`) em vez da função
 * `(cor, tamanho) => nó` que o componente novo pede.
 *
 * Trocar as onze chamadas de uma vez seria mexer em onze arquivos para não
 * mudar nada visível. Em vez disso, a ponte mora aqui: as telas continuam
 * chamando do jeito que chamavam e passam a desenhar o estado vazio do
 * design system — com a tipografia, o respiro e o botão certos.
 */
export function EmptyState({
  icon,
  title,
  text,
  actionLabel,
  onActionPress,
  style,
  compact,
}: Props) {
  return (
    <NomaEmptyState
      // O ícone antigo já vem com cor e tamanho fixos: honramos o que foi
      // passado em vez de tentar recolorir um elemento já construído.
      icon={icon ? () => icon : undefined}
      title={title}
      text={text}
      actionLabel={actionLabel}
      onAction={onActionPress}
      compact={compact}
      style={style}
    />
  );
}
