import React from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { CornerMark, RoundButton } from '@/ui';
import { useKeyboardInset } from '@/utils/useKeyboardInset';
import { styled } from '@/design-system';

/**
 * Moldura das telas de Acesso em fundo creme: "o" mordido claro no canto,
 * voltar de vidro, barra de passos opcional, título Fraunces 32 e o rodapé
 * com o CTA, que sobe junto com o teclado.
 */
export function AuthScaffold({
  step,
  title,
  subtitle,
  onBack,
  children,
  footer,
}: {
  /** Passo do cadastro (1–3); mostra a barra e o "PASSO N DE 3". */
  step?: 1 | 2 | 3;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children?: React.ReactNode;
  footer: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const kb = useKeyboardInset();
  return (
    <View style={styles.screen}>
      <CornerMark size={420} right={-170} top={-150} color={colors.haloMark} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={Keyboard.dismiss} accessible={false} style={styles.flex1}>
          <View style={styles.top}>
            <RoundButton icon="back" accessibilityLabel="Voltar" onPress={onBack ?? (() => router.back())} />
            {step ? (
              <View style={styles.progress} accessibilityLabel={`Passo ${step} de 3`}>
                {[1, 2, 3].map((i) => (
                  <View key={i} style={[styles.bar, i <= step && styles.barOn]} />
                ))}
              </View>
            ) : null}
          </View>
          <View style={styles.head}>
            {step ? <Text style={styles.step}>Passo {step} de 3</Text> : null}
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          <View style={styles.body}>{children}</View>
        </Pressable>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 + kb }]}>{footer}</View>
    </View>
  );
}

/** "Já tem conta? Entrar" e similares. */
export function AuthSwitch({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <Text style={styles.switch}>
      {text}{' '}
      <Text style={styles.switchLink} onPress={onPress} accessibilityRole="link">
        {action}
      </Text>
    </Text>
  );
}

/** "Ao continuar, você concorda com os Termos de uso e a Política de privacidade." */
export function LegalNote({
  prefix = 'Ao continuar, você concorda com os',
  onBrand,
}: {
  prefix?: string;
  onBrand?: boolean;
}) {
  const link = [styles.legalLink, onBrand && { color: colors.onBrand }];
  return (
    <Text style={[styles.legal, onBrand && { color: colors.onBrandFaint }]}>
      {prefix}{' '}
      <Text style={link} onPress={() => router.push('/terms')} accessibilityRole="link">
        Termos de uso
      </Text>{' '}
      e a{' '}
      <Text style={link} onPress={() => router.push('/privacy')} accessibilityRole="link">
        Política de privacidade
      </Text>
      .
    </Text>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream, overflow: 'hidden' },
  flex1: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.lineSoft },
  barOn: { backgroundColor: colors.fill },
  head: { marginTop: 32, gap: 10 },
  step: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    letterSpacing: 1.04,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
  title: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 35, letterSpacing: -0.32, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkBody },
  body: { marginTop: 28, gap: 16 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 16 },
  switch: { textAlign: 'center', fontFamily: fonts.body, fontSize: 15, color: colors.inkBody },
  switchLink: { fontFamily: fonts.bodySemi, color: colors.brand, textDecorationLine: 'underline' },
  legal: { textAlign: 'center', fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  legalLink: { color: colors.brand, textDecorationLine: 'underline' },
}));
