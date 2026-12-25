/** Acesso-Pronto: conta criada. Começar → Home; Encontrar amigos → Busca (pessoas). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/store/AppContext';
import { colors, fonts } from '@/theme';
import { BiteMark, PrimaryButton, SecondaryButton } from '@/ui';
import { styled } from '@/design-system';

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useApp();
  const params = useLocalSearchParams<{ username?: string }>();
  const handle = params.username || user?.username || '';

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.center}>
        <BiteMark size={120} color={colors.brand} strokeWidth={22} />
        <View style={styles.copy}>
          <Text style={styles.title} accessibilityRole="header">
            Bem-vindo ao noma,{'\n'}@{handle}
          </Text>
          <Text style={styles.text}>
            Sua primeira mordida está esperando. Avalie um lugar e ganhe a conquista Primeira mordida.
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <PrimaryButton label="Começar" fontSize={16} onPress={() => router.replace('/(tabs)')} />
        <SecondaryButton
          label="Encontrar amigos"
          height={52}
          onPress={() => {
            router.replace('/(tabs)');
            router.push({ pathname: '/search', params: { tab: 'people' } });
          }}
          tone="brand"
        />
      </View>
    </View>
  );
}

const styles = styled(() => ({
  screen: { flex: 1, backgroundColor: colors.cream, paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  copy: { gap: 10, alignItems: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 37, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.inkBody, textAlign: 'center' },
  actions: { gap: 12 },
}));
