import React from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { StarIcon, UsersIcon } from '@/components/icons/Icons';
import { styled, theme } from '../runtime';
import { radius, spacing } from '../tokens/layout';
import { fontScaleCap, tabularNums, typography } from '../tokens/typography';

/**
 * De quem é a nota. Não é um detalhe de estilo — é o significado do número.
 *
 * - `individual`: a nota que UMA pessoa deu, num post. Nunca é média.
 * - `community`: a média geral do lugar. Só aparece em descoberta e detalhe.
 * - `friends`:   o resumo de quem você segue.
 */
export type RatingKind = 'individual' | 'community' | 'friends';

export type RatingBadgeSize = 'sm' | 'md' | 'lg';

interface Props {
  kind: RatingKind;
  value: number;
  /** Quantas avaliações compõem a média. Ignorado em `individual`. */
  count?: number;
  size?: RatingBadgeSize;
  /** Desenha sobre fotografia: inverte para texto claro sobre véu escuro. */
  onPhoto?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZES: Record<RatingBadgeSize, { icon: number; gap: number; padV: number; padH: number }> = {
  sm: { icon: 12, gap: 3, padV: 2, padH: 6 },
  md: { icon: 14, gap: 4, padV: 4, padH: 8 },
  lg: { icon: 17, gap: 5, padV: 6, padH: 10 },
};

/**
 * Badge de nota — §7 `NomaRatingBadge`.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * Este componente existe para impedir UM erro específico.
 *
 * O §8 é inequívoco: "a nota individual é do autor do post, e NÃO a média do
 * restaurante. A média geral só aparece em contextos de descoberta ou
 * detalhe, rotulada de forma inequívoca." E o §14 fecha: "indicadores
 * sociais e médias não confundidos em nenhuma tela."
 *
 * O jeito de garantir isso não é lembrar em cada tela — é não existir uma
 * forma de desenhar uma nota sem declarar de quem ela é. Por isso `kind` é
 * obrigatório e não tem padrão.
 *
 * As três variantes diferem em ÍCONE, RÓTULO e FORMA, não só em cor — o §11
 * proíbe depender de cor para diferenciar amigos de comunidade:
 *
 *   individual  ★ 4,8              estrela cheia, sem contagem
 *   community   ★ 4,6 (128)        estrela + volume entre parênteses
 *   friends     ◉ 4,9 · 3 amigos   ícone de pessoas + a palavra "amigos"
 * ──────────────────────────────────────────────────────────────────────────
 */
export function NomaRatingBadge({ kind, value, count, size = 'md', onPhoto, style }: Props) {
  const t = theme;
  const s = SIZES[size];

  const textStyle =
    size === 'lg' ? typography.bodyLg : size === 'md' ? typography.bodyMedium : typography.caption;

  const fg = onPhoto ? t.text.onAccent : t.text.primary;
  const metaFg = onPhoto ? 'rgba(255,255,255,0.78)' : t.text.secondary;
  const iconColor = kind === 'friends' ? (onPhoto ? t.text.onAccent : t.accent.ink) : t.rating.fill;

  // Nota em PT-BR usa vírgula decimal (§10).
  const formatted = value.toFixed(1).replace('.', ',');

  const label =
    kind === 'individual'
      ? `Nota ${formatted}`
      : kind === 'community'
        ? `Nota média da comunidade ${formatted}${count ? `, ${count} avaliações` : ''}`
        : `Nota dos amigos ${formatted}${count ? `, ${count} ${count === 1 ? 'amigo' : 'amigos'}` : ''}`;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[
        styles.row,
        { gap: s.gap },
        onPhoto && {
          paddingVertical: s.padV,
          paddingHorizontal: s.padH,
          borderRadius: radius.xs,
          backgroundColor: 'rgba(20,13,15,0.55)',
        },
        kind === 'friends' && !onPhoto && styles.friendsBox,
        style,
      ]}
    >
      {kind === 'friends' ? (
        <UsersIcon size={s.icon} color={iconColor} />
      ) : (
        <StarIcon size={s.icon} color={iconColor} />
      )}

      <Text
        style={[textStyle, tabularNums, { color: fg }]}
        maxFontSizeMultiplier={fontScaleCap.chrome}
      >
        {formatted}
      </Text>

      {/* A contagem é o que separa uma média de uma nota individual à
          primeira vista. Em `individual` ela nunca aparece. */}
      {kind === 'community' && count !== undefined && (
        <Text
          style={[typography.caption, tabularNums, { color: metaFg }]}
          maxFontSizeMultiplier={fontScaleCap.chrome}
        >
          ({count})
        </Text>
      )}

      {kind === 'friends' && count !== undefined && (
        <Text
          style={[typography.caption, { color: metaFg }]}
          maxFontSizeMultiplier={fontScaleCap.chrome}
        >
          · {count} {count === 1 ? 'amigo' : 'amigos'}
        </Text>
      )}
    </View>
  );
}

const styles = styled((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // A nota dos amigos ganha um fundo próprio: é a forma, além do ícone e da
  // palavra, que a separa da média da comunidade num relance.
  friendsBox: {
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.xs,
    backgroundColor: t.accent.subtle,
  },
}));
