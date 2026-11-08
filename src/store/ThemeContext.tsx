import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setActiveScheme, type ColorScheme } from '@/design-system';

const STORAGE_KEY = 'noma:color-scheme';

/**
 * A preferência que a pessoa escolheu — não o tema que está na tela.
 *
 * O §11 pede "opção explícita Sistema / Claro / Escuro". `system` é o padrão
 * porque é o que respeita a escolha que a pessoa já fez no aparelho.
 */
export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeState {
  /** O tema efetivamente ativo. É `light` ou `dark`, nunca `system`. */
  scheme: ColorScheme;
  /** A preferência escolhida, que é o que a tela de ajustes marca. */
  preference: ThemePreference;
  hydrated: boolean;
  setPreference: (p: ThemePreference) => void;
  /** Alterna claro/escuro direto, ignorando `system`. Usado pelo catálogo. */
  toggleScheme: () => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

function systemScheme(): ColorScheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

function resolve(preference: ThemePreference): ColorScheme {
  return preference === 'system' ? systemScheme() : preference;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [scheme, setSchemeState] = useState<ColorScheme>(() => systemScheme());
  const [hydrated, setHydrated] = useState(false);

  // A paleta ativa é estado de módulo, fora do React: tem que ser escrita
  // antes de qualquer `styled()` ser lido, não num efeito depois do render.
  const apply = useCallback((next: ColorScheme) => {
    setActiveScheme(next);
    setSchemeState(next);
  }, []);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!mounted) return;
        const pref: ThemePreference =
          stored === 'dark' || stored === 'light' || stored === 'system' ? stored : 'system';
        setPreferenceState(pref);
        apply(resolve(pref));
      })
      .finally(() => mounted && setHydrated(true));
    return () => {
      mounted = false;
    };
  }, [apply]);

  // Com a preferência em `system`, o app acompanha o aparelho enquanto está
  // aberto — alguém que liga o modo escuro na Central de Controle vê o app
  // mudar junto, sem precisar reabrir.
  useEffect(() => {
    if (preference !== 'system') return;
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      apply(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, [preference, apply]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      apply(resolve(next));
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    },
    [apply],
  );

  const value = useMemo<ThemeState>(
    () => ({
      scheme,
      preference,
      hydrated,
      setPreference,
      toggleScheme: () => setPreference(scheme === 'dark' ? 'light' : 'dark'),
    }),
    [scheme, preference, hydrated, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
