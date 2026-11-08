import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { styled, theme, typography } from '@/design-system';
import { AchievementCategory } from '@/types';
import { Tier, TIER_COLORS, TIER_LABEL, tierTextColor } from '@/data/achievementTiers';
import {
  CalendarIcon,
  CompassIcon,
  ForkKnifeIcon,
  GlassIcon,
  StarIcon,
} from './icons/Icons';

const CATEGORY_ICON: Record<AchievementCategory, React.ComponentType<{ size?: number; color?: string }>> = {
  exploration: CompassIcon,
  reviews: StarIcon,
  cuisine: ForkKnifeIcon,
  bars: GlassIcon,
  consistency: CalendarIcon,
};

interface Props {
  category: AchievementCategory;
  /** `null` enquanto o primeiro nível não foi alcançado — medalha apagada. */
  tier: Tier | null;
  size?: number;
  /** Mostra o nome do nível abaixo da medalha. */
  showLabel?: boolean;
}

/**
 * A medalha de uma trilha.
 *
 * O nível é a cor: o mesmo ícone de categoria atravessa bronze → diamante e o
 * metal ao redor é o que muda, então dá para ler o avanço de relance numa
 * grade inteira. Sem nível ainda, a medalha fica cinza e translúcida — ela
 * existe, mas apagada, que é o convite a conquistá-la.
 */
export function AchievementMedal({ category, tier, size = 56, showLabel }: Props) {
  const Icon = CATEGORY_ICON[category] ?? CompassIcon;
  const palette = tier ? TIER_COLORS[tier] : null;
  const ring = Math.round(size * 0.1);

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={
          palette
            ? [palette.light, palette.dark]
            : [theme.bg.surfaceAlt, theme.bg.canvas]
        }
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={[styles.medal, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <View
          style={[
            styles.inner,
            {
              width: size - ring * 2,
              height: size - ring * 2,
              borderRadius: (size - ring * 2) / 2,
              backgroundColor: palette ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.45)',
            },
          ]}
        >
          <Icon
            size={Math.round(size * 0.4)}
            color={palette ? palette.ink : theme.text.muted}
          />
        </View>
      </LinearGradient>

      {showLabel && (
        // O rótulo fica FORA da medalha, sobre a superfície do card — então
        // precisa da cor resolvida pelo tema. Dentro da medalha o `ink`
        // continua certo: lá o fundo é sempre o gradiente da própria medalha.
        <Text
          style={[
            styles.label,
            { color: tier ? tierTextColor(tier, theme.scheme) : theme.text.muted },
          ]}
          numberOfLines={1}
        >
          {tier ? TIER_LABEL[tier] : 'Bloqueada'}
        </Text>
      )}
    </View>
  );
}

const styles = styled(() => ({
  wrap: {
    alignItems: 'center',
    gap: 5,
  },
  medal: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.micro,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontSize: 9,
  },
}));
