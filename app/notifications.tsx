/**
 * Notificações. O backend de notificações ainda não existe (decisão de
 * produto: fica para depois), então a tela mostra o estado vazio do design
 * (Vazio-Notificacoes) com o atalho para encontrar amigos.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme';
import { EmptyState, TopBar } from '@/ui';

export default function NotificationsScreen() {
  return (
    <View style={styles.screen}>
      <TopBar title="Notificações" />
      <View style={styles.center}>
        <EmptyState
          icon="bell"
          title="Tudo em dia"
          text="Quando alguém seguir você, marcar você numa avaliação ou curtir o que você escreveu, aparece aqui."
          secondary={{
            label: 'Encontrar amigos',
            onPress: () => router.push({ pathname: '/search', params: { tab: 'people' } }),
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', paddingBottom: 80 },
});
