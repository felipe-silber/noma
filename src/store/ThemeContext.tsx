import React, { createContext, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setActiveScheme, type ColorScheme } from '@/design-system';

/** Chave da antiga preferência de tema — limpa uma vez, já que não há mais escolha. */
const LEGACY_STORAGE_KEY = 'noma:color-scheme';

interface ThemeState {
  /** Sempre `light`: o design do noma só define o tema claro. */
  scheme: ColorScheme;
  hydrated: boolean;
}

const VALUE: ThemeState = { scheme: 'light', hydrated: true };

const ThemeContext = createContext<ThemeState>(VALUE);

setActiveScheme('light');

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {});
  }, []);
  return <ThemeContext.Provider value={VALUE}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}
