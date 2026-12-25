import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors, fonts } from '@/theme';
import { BiteMark } from './Brand';
import { PrimaryButton, SecondaryButton } from './Buttons';
import { Glass } from './Glass';
import { Icon, type IconName } from './icons';
import { styled } from '@/design-system';

/** O "o" mordido grande com um selo de vidro e o ícone do contexto. */
export function EmptyIllustration({ icon, size = 190 }: { icon: IconName; size?: number }) {
  const s = size / 190;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.halo} stopOpacity={1} />
            <Stop offset="0.68" stopColor={colors.halo} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#halo)" />
      </Svg>
      <BiteMark size={150 * s} color={colors.brand} strokeWidth={10} />
      <Glass
        variant="light"
        radius={35 * s}
        style={{
          position: 'absolute',
          right: 10 * s,
          bottom: 16 * s,
          width: 70 * s,
          height: 70 * s,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={30 * s} color={colors.brand} />
      </Glass>
    </View>
  );
}

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
  /** Segunda ação (botão branco). Sem `action`, ela vira a única. */
  secondary?: { label: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

/** Estado vazio: ilustração, título Fraunces 26, texto curto e ação. */
export function EmptyState({ icon, title, text, action, secondary, style, compact }: EmptyStateProps) {
  return (
    <View style={[styles.wrap, style]}>
      <EmptyIllustration icon={icon} size={compact ? 150 : 190} />
      <View style={styles.copy}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {text ? <Text style={styles.text}>{text}</Text> : null}
      </View>
      {action || secondary ? (
        <View style={styles.actions}>
          {action ? <PrimaryButton label={action.label} onPress={action.onPress} compact height={52} /> : null}
          {secondary ? (
            <SecondaryButton label={secondary.label} onPress={secondary.onPress} compact tone="brand" height={action ? 50 : 52} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = styled(() => ({
  wrap: { alignItems: 'center', gap: 18, paddingHorizontal: 24 },
  copy: { alignItems: 'center', gap: 8, maxWidth: 300 },
  title: { fontFamily: fonts.heading, fontSize: 26, lineHeight: 30, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkBody, textAlign: 'center' },
  actions: { alignItems: 'center', gap: 10 },
}));
