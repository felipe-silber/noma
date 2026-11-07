import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { themed, colors, spacing, typography } from '@/theme';
import { placeAmenities, resolveAmenities } from '@/data/amenities';
import { Place } from '@/types';
import { EmptyState } from './EmptyState';
import { ChevronRightIcon } from './icons/Icons';

/** Quantos cards ficam visíveis antes do "Ver mais". */
const PREVIEW = 4;

interface Props {
  place: Pick<Place, 'id' | 'amenities'>;
}

/**
 * Comodidades do lugar em duas colunas de cards quadrados. Acima de `PREVIEW`
 * itens a lista começa recolhida, com o botão de "Ver mais / Ver menos".
 */
export function AmenityGrid({ place }: Props) {
  const [expanded, setExpanded] = useState(false);
  const all = resolveAmenities(placeAmenities(place));

  if (all.length === 0) {
    return (
      <EmptyState
        compact
        title="Sem informações extras"
        text="Quem avaliar este lugar pode contar o que tem por lá."
      />
    );
  }

  const collapsible = all.length > PREVIEW;
  const visible = collapsible && !expanded ? all.slice(0, PREVIEW) : all;

  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        {visible.map(({ id, label, icon: Icon }) => (
          <View key={id} style={styles.card}>
            {/* O bloco interno é quem centraliza: ocupa o card todo e alinha
                ícone e texto nos dois eixos. */}
            <View style={styles.content}>
              <View style={styles.iconWrap}>
                <Icon size={24} color={colors.bordeaux ?? colors.accent} />
              </View>
              <Text style={styles.label} numberOfLines={2}>{label}</Text>
            </View>
          </View>
        ))}
      </View>

      {collapsible && (
        <Pressable
          onPress={() => setExpanded((v) => !v)}
          style={({ pressed }) => [styles.toggle, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={styles.toggleText}>
            {expanded ? 'Ver menos' : `Ver mais (${all.length - PREVIEW})`}
          </Text>
          <View style={expanded ? styles.caretUp : styles.caretDown}>
            <ChevronRightIcon size={15} color={colors.bordeaux ?? colors.accent} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = themed((colors) => ({
  wrapper: {
    // Sem gap: o botão "Ver mais" encosta na grade (ele traz o próprio
    // respiro mínimo no paddingTop).
    gap: 0,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  card: {
    // Duas colunas fixas — sem flexGrow, senão um card sozinho na última
    // linha esticaria para a largura toda e o aspectRatio o deixaria enorme.
    width: '48.5%',
    aspectRatio: 1,
    padding: spacing.md,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors['divider-silk'] ?? colors.border,
    backgroundColor: colors.surface,
  },
  content: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bordeauxSoft ?? colors.accentSoft,
  },
  label: {
    ...typography['body-md'],
    color: colors['charcoal-ink'] ?? colors.textPrimary,
    textAlign: 'center',
  },
  toggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    paddingBottom: 0,
    paddingHorizontal: spacing.lg,
  },
  toggleText: {
    ...typography['body-md'],
    fontWeight: '400',
    color: colors.bordeaux ?? colors.accent,
  },
  caretDown: {
    transform: [{ rotate: '90deg' }],
  },
  caretUp: {
    transform: [{ rotate: '-90deg' }],
  },
}));
