import React, { useEffect, useState } from 'react';
import '@/buffer-polyfill';
import { initSentry } from '@/observability/sentry';
import * as Font from 'expo-font';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiStatusBanner } from '@/components/ApiStatusBanner';
import { AppProvider, useApp } from '@/store/AppContext';
import { ThemeProvider, useTheme } from '@/store/ThemeContext';
import { ToastProvider } from '@/store/ToastContext';
import {
  theme,
  typography,
} from '@/design-system';

// Antes de qualquer render: um crash durante o carregamento de fontes ou da
// sessão é exatamente o tipo que ninguém reporta, e é o que mais afasta.
initSentry();

// Segura o splash nativo (fundo primary + logo) até o app estar pronto. Sem
// isso ele some assim que o JS carrega, e aparecem telas em branco enquanto
// fontes, tema e sessão terminam de carregar.
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Se algo travar no carregamento, o splash não pode ficar na tela para sempre. */
const SPLASH_MAX_MS = 8000;

function RootNavigator() {
  const { isAuthenticated, hydrated } = useApp();

  /*
   * Ao deslogar, sair da rota protegida.
   *
   * Quem desloga está em /settings. Quando `isAuthenticated` vira false o
   * `Stack.Protected` tira essa tela do ar, mas o estado de navegação
   * continua apontando para ela — e o app cai na tela "Unmatched Route" do
   * Expo Router em vez de voltar ao login.
   *
   * O efeito roda depois que o guard já virou, então `/sign-in` existe no
   * momento do replace. `replace` e não `push`: a pilha autenticada acabou
   * de deixar de existir, e não há para onde voltar.
   */
  useEffect(() => {
    if (!hydrated || isAuthenticated) return;
    /*
     * Adiado de propósito. Quando o guard vira, o navegador raiz enfileira a
     * própria ação ROUTE_NAMES_CHANGED, endereçada à chave do estado atual.
     * Um `replace` síncrono aqui recria o estado antes dela ser processada, e
     * a ação chega a uma chave que não existe mais: "The action
     * ROUTE_NAMES_CHANGED ... was not handled by any navigator". Esperar um
     * tick deixa o navegador se ajustar primeiro (ele já cai no (auth)); o
     * replace só garante que a URL aponte para o login.
     */
    const t = setTimeout(() => router.replace('/sign-in'), 0);
    return () => clearTimeout(t);
  }, [hydrated, isAuthenticated]);

  // Restaurar a sessão é a última etapa do carregamento: agora sim sai o splash.
  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  // Aguarda a restauração da sessão para não piscar a tela de login.
  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: theme.bg.canvas }} />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        /*
         * `slide_from_right` com duração própria era uma animação de JS
         * aproximando a nativa. `default` usa a transição do sistema — no
         * iOS isso traz junto o gesto de voltar arrastando da borda e a
         * curva que o usuário já conhece de todo outro app; no Android, a
         * transição do Material.
         */
        animation: 'default',
        gestureEnabled: true,
        contentStyle: { backgroundColor: theme.bg.canvas },
      }}
    >
      <Stack.Protected guard={!isAuthenticated}>
        {/* Entrar e sair da sessão é uma troca de contexto, não um passo
            para o lado — fade, e sem gesto de voltar para a sessão morta. */}
        <Stack.Screen
          name="(auth)"
          options={{ animation: 'fade', gestureEnabled: false }}
        />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="search" options={{ animation: 'fade' }} />
        <Stack.Screen name="followers" />
        <Stack.Screen name="friends-activity" />
        <Stack.Screen name="recommended" />
        <Stack.Screen name="highlights" />
        <Stack.Screen name="lists-discover" />
        <Stack.Screen name="people" />
        <Stack.Screen name="my-lists" />
        <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
        {/* Telas de conteúdo: transição padrão da plataforma. */}
        <Stack.Screen name="place/[id]" />
        <Stack.Screen name="place/[id]/reviews" />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="review/[id]" />
        <Stack.Screen name="review/search" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen
          name="review/new"
          // Tela cheia, não folha: a capa do lugar vai até o topo e o × e a
          // pílula ficam logo abaixo da barra de status, como no design.
          options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
        />
        <Stack.Screen
          name="create"
          options={{ presentation: 'transparentModal', animation: 'fade' }}
        />
        <Stack.Screen name="list/new" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="collection/[id]" />
        <Stack.Screen name="category/[id]" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="ranking" />
        <Stack.Screen name="location-search" />
        <Stack.Screen name="filter-options" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="favorites/index" />
        <Stack.Screen name="favorites/add" />
        <Stack.Screen
          name="report-place"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="achievements" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="delete-account" />
        <Stack.Screen name="blocked-users" />
        <Stack.Screen name="admin/place-reports" />
        <Stack.Screen name="admin/content-reports" />
        <Stack.Screen
          name="report"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack.Protected>

      {/* Privacidade e termos ficam FORA do guard de autenticação: as lojas
          exigem que sejam alcançáveis, e quem está na tela de cadastro
          precisa poder ler antes de criar a conta. */}
      <Stack.Screen name="privacy" />
      <Stack.Screen name="terms" />

      {/* Catálogo de componentes (§14). Fora do guard de autenticação porque
          é ferramenta de desenvolvimento, não tela do produto — abra por
          deep link: noma:///_design */}
      <Stack.Screen name="_design" options={{ animation: 'slide_from_bottom' }} />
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
    return <View style={{ flex: 1, backgroundColor: theme.bg.canvas }} />;
  }
  return (
    <View key={scheme} style={{ flex: 1, backgroundColor: theme.bg.canvas }}>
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
        // As chaves aqui são os nomes de família que `design-system/tokens/
        // typography.ts` referencia. Mudar uma chave sem mudar o token quebra
        // o peso no Android em silêncio — lá o peso vem do nome do arquivo,
        // não de `fontWeight`.
        await Font.loadAsync({
          Fraunces: require('../assets/fonts/Fraunces-Regular.ttf'),
          'Fraunces-SemiBold': require('../assets/fonts/Fraunces-SemiBold.ttf'),
          'Fraunces-Medium': require('../assets/fonts/Fraunces-Medium.ttf'),
          'Fraunces-MediumItalic': require('../assets/fonts/Fraunces-MediumItalic.ttf'),
          'Fraunces-Bold': require('../assets/fonts/Fraunces-Bold.ttf'),
          Inter: require('../assets/fonts/Inter-Regular.ttf'),
          'Inter-Medium': require('../assets/fonts/Inter-Medium.ttf'),
          'Inter-SemiBold': require('../assets/fonts/Inter-SemiBold.ttf'),
          'Inter-Bold': require('../assets/fonts/Inter-Bold.ttf'),
        });
      } catch (e) {
        // Sem as fontes o app ainda abre, mas toda a hierarquia tipográfica
        // do §3 cai na fonte do sistema — vale gritar, não sussurrar.
        // eslint-disable-next-line no-console
        console.error(
          '[noma] Fontes não carregaram de /assets/fonts. A tipografia do ' +
            'design system não vai renderizar corretamente.',
          e,
        );
      } finally {
        if (mounted) setFontsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!fontsLoaded) {
    return <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg.canvas }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.bg.canvas }}>
      <SafeAreaProvider>
        {/* Os bottom sheets modais (filtros, seletores) são montados num
            portal deste provider, por isso ele precisa ficar acima de tudo
            que possa apresentar um. */}
        <BottomSheetModalProvider>
          <ThemeProvider>
            {/* Toast por fora do AppProvider para o próprio store poder avisar
                o usuário (favorito salvo, review publicada, erro de rede...). */}
            <ToastProvider>
              <AppProvider>
                <ThemedShell />
              </AppProvider>
            </ToastProvider>
          </ThemeProvider>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
