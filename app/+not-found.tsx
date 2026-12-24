/**
 * Rede de segurança: qualquer rota que não existe volta para onde a pessoa deveria estar.
 *
 * O Expo Router mostra a tela padrão "Unmatched Route" quando o endereço atual
 * não casa com nenhuma rota. No logout isso acontece por um instante (ou para
 * sempre, conforme o tempo): quando a sessão acaba, o `Stack.Protected` tira do
 * ar as telas autenticadas, mas o estado de navegação ainda aponta para
 * `/settings`. O redirecionamento do `RootNavigator` depende de um `setTimeout`
 * e pode chegar cedo demais.
 *
 * Esta tela só é montada DEPOIS que a navegação já se ajustou, então o
 * `Redirect` aqui não tem corrida com o guard. Serve também para um link
 * antigo ou digitado errado: sem sessão vai para o login; com sessão, para o início.
 */
import React from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '@/store/AppContext';
import { theme } from '@/design-system';

export default function NotFound() {
  const { isAuthenticated, hydrated } = useApp();
  // Enquanto a sessão não foi restaurada, não decide: evita mandar quem está
  // logado para o login por um instante.
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: theme.bg.canvas }} />;
  return <Redirect href={isAuthenticated ? '/(tabs)' : '/sign-in'} />;
}
