import { StyleSheet } from 'react-native';
import { getActivePalette, Palette } from './colors';

/**
 * The object shape `StyleSheet.create` accepts.
 *
 * Derived from the function itself rather than spelled out, because React
 * Native 0.88 removed the public `StyleSheet.NamedStyles` and its internal
 * replacement is not exported under a stable name.
 */
type NamedStyles = Parameters<typeof StyleSheet.create>[0];

/**
 * Theme-aware replacement for module-level `StyleSheet.create`.
 *
 * Returns a Proxy whose property access lazily builds (and caches per palette)
 * the stylesheet for the *currently active* palette. Because the whole tree is
 * remounted on theme change (see ThemeProvider), components re-read the proxy
 * and receive styles for the new theme.
 *
 * The generic mirrors `StyleSheet.create` so style-literal types (e.g.
 * `fontWeight: '400'`) keep narrowing correctly at call sites.
 */
export function themed<T extends NamedStyles>(factory: (c: Palette) => T): T {
  const cache = new Map<Palette, T>();

  const build = (): T => {
    const palette = getActivePalette();
    const cached = cache.get(palette);
    if (cached) return cached;
    // `create` is an identity function, but its return type widens to
    // `Readonly<T>`; call sites expect the mutable-looking `T` as before.
    const sheet = StyleSheet.create(factory(palette)) as T;
    cache.set(palette, sheet);
    return sheet;
  };

  return new Proxy({} as T, {
    get: (_t, prop: string) => (build() as Record<string, unknown>)[prop],
  });
}
