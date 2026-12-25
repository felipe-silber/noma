import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { Glass, Icon, type IconName } from '@/ui';
import { HEART_ON_PLACE_PAGE } from '../types';
import { styled } from '@/design-system';

type Step = { icon: IconName; title: string; body: string };

/**
 * Os três passos do canvas. O 1º depende da decisão sobre o coração na página do
 * lugar (`HEART_ON_PLACE_PAGE`): desligado, ele fala do perfil em vez do coração.
 */
const STEPS: Step[] = [
  HEART_ON_PLACE_PAGE
    ? { icon: 'heart', title: 'Pelo lugar', body: 'Abra qualquer estabelecimento e toque no coração ao lado de "Avaliar este lugar".' }
    : { icon: 'user', title: 'Pelo perfil', body: 'Na seção Lugares favoritos do seu perfil, toque em Editar ou em Adicionar favorito.' },
  { icon: 'search', title: 'Por aqui', body: 'Toque em Adicionar favorito e escolha entre seus salvos, visitados ou use a busca.' },
  { icon: 'list', title: 'Organize', body: 'Use as setas para mudar a ordem. O 1º ganha destaque no perfil.' },
];

/** Card "Como adicionar" no fim da tela Gerenciar favoritos. */
export function HowToAdd() {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Como adicionar</Text>
      <Glass variant="light" radius={24} style={styles.card}>
        {STEPS.map((step, i) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.icon}>
              <Icon name={step.icon} size={18} color={colors.brand} strokeWidth={2} />
            </View>
            <View style={styles.stepText}>
              <Text style={styles.stepTitle}>
                {i + 1}. {step.title}
              </Text>
              <Text style={styles.stepBody}>{step.body}</Text>
            </View>
          </View>
        ))}
      </Glass>
    </View>
  );
}

const styles = styled(() => ({
  wrap: { gap: 14, marginTop: 6 },
  title: { fontFamily: fonts.heading, fontSize: 20, color: colors.ink },
  card: { padding: 18, gap: 16 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  icon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.brandWash, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, gap: 2 },
  stepTitle: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  stepBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
}));
