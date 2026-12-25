import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setActiveScheme, type ColorScheme } from '@/design-system';

/** Preferência de aparência (`docs/04-modo-escuro.md`): `light | dark | system`. */
export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'noma.theme';

interface ThemeState {
  /** Esquema efetivo (já resolvido quando o modo é `system`). */
  scheme: ColorScheme;
  /** Escolha do usuário. Padrão: `system`. */
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** `false` até a preferência salva ser lida — segure a splash para não piscar. */
  hydrated: boolean;
}

const ThemeContext = createContext<ThemeState | null>(null);

function isMode(v: unknown): v is ThemeMode {
  return v === 'light' || v === 'dark' || v === 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);
  const system = useColorScheme();

  const scheme: ColorScheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;

  // O esquema ativo precisa estar certo ANTES de qualquer filho renderizar:
  // os estilos do `styled()` são construídos na primeira leitura.
  setActiveScheme(scheme);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (mounted && isMode(stored)) {
          setModeState(stored);
          Appearance.setColorScheme(stored === 'system' ? 'unspecified' : stored);
        }
      })
      .catch(() => {})
      .finally(() => mounted && setHydrated(true));
    return () => {
      mounted = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    // Alinha teclado, alertas e vidro nativo ao tema escolhido.
    Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo<ThemeState>(
    () => ({ scheme, mode, setMode, hydrated }),
    [scheme, mode, setMode, hydrated],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
