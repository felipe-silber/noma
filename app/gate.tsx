/**
 * Porta de entrada. A abertura do app (`noma:///`) cai aqui via
 * `+native-intent` e segue para onde a pessoa deveria estar.
 *
 * Fica fora do `Stack.Protected` de propósito: "/" aponta para as abas, que
 * não existem no mapa de rotas enquanto não há sessão, e o Expo Router mostra
 * "Unmatched Route". Esta rota existe nos dois estados.
 */
import React from 'react';
import { Redirect } from 'expo-router';
import { useApp } from '@/store/AppContext';

export default function Gate() {
  const { isAuthenticated } = useApp();
  return <Redirect href={isAuthenticated ? '/(tabs)' : '/sign-in'} />;
}
