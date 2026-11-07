import React, { useEffect, useState } from 'react';
import '@/buffer-polyfill';
import * as Font from 'expo-font';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiStatusBanner } from '@/components/ApiStatusBanner';
import { AppProvider, useApp } from '@/store/AppContext';
import { ThemeProvider, useTheme } from '@/store/ThemeContext';
import { ToastProvider } from '@/store/ToastContext';
import { colors } from '@/theme';

// Segura o splash nativo (fundo primary + logo) até o app estar pronto. Sem
// isso ele some assim que o JS carrega, e aparecem telas em branco enquanto
// fontes, tema e sessão terminam de carregar.
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Se algo travar no carregamento, o splash não pode ficar na tela para sempre. */
const SPLASH_MAX_MS = 8000;

function RootNavigator() {
  const { isAuthenticated, hydrated } = useApp();

  // Restaurar a sessão é a última etapa do carregamento: agora sim sai o splash.
  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  // Aguarda a restauração da sessão para não piscar a tela de login.
  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // Transição curta: 220 ms é rápido o bastante para não parecer espera
        // e longo o bastante para o olho acompanhar de onde a tela veio.
        animation: 'slide_from_right',
        animationDuration: 220,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="place/[id]" />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="review/[id]" />
        <Stack.Screen name="review/search" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen
          name="review/new"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="create"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
        <Stack.Screen name="list/new" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="collection/[id]" />
        <Stack.Screen name="category/[id]" />
        <Stack.Screen name="stats" />
        <Stack.Screen name="ranking" />
        <Stack.Screen name="location-search" />
        <Stack.Screen name="filter-options" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="favorites" />
        <Stack.Screen
          name="report-place"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="achievements" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="edit-profile" />
      </Stack.Protected>
    </Stack>
  );
}

/**
 * Remounts the navigator on theme change (key={scheme}) so every module-level
 * `themed()` stylesheet rebuilds for the new palette. Sits *below* AppProvider
 * so auth/session state survives a theme switch.
 */
function ThemedShell() {
  const { scheme, hydrated } = useTheme();
  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }
  return (
    <View key={scheme} style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <RootNavigator />
      {/* Aviso fixo quando a API não responde — vale para todas as telas. */}
      <ApiStatusBanner />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), SPLASH_MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Font.loadAsync({
          // Expects font files at /assets/fonts/*.ttf — if missing, we continue.
          Fraunces: require('../assets/fonts/Fraunces-Regular.ttf'),
          'Fraunces-Bold': require('../assets/fonts/Fraunces-Bold.ttf'),
          Inter: require('../assets/fonts/Inter-Regular.ttf'),
          'Inter-Bold': require('../assets/fonts/Inter-Bold.ttf'),
        });
      } catch (e) {
        // If files are absent, fall back to platform fonts defined in typography.
        // This avoids blocking the app while still attempting to load custom fonts.
        // eslint-disable-next-line no-console
        console.warn('Font files not found in /assets/fonts — using system fonts');
      } finally {
        if (mounted) setFontsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!fontsLoaded) {
    return <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <ThemeProvider>
          {/* Toast por fora do AppProvider para o próprio store poder avisar
              o usuário (favorito salvo, review publicada, erro de rede...). */}
          <ToastProvider>
            <AppProvider>
              <ThemedShell />
            </AppProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
