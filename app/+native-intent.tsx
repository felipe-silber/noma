/**
 * Reescreve a URL de abertura do app. Abrir o app pelo ícone chega como a raiz
 * (`noma:///`); em vez de resolver direto para as abas, passa pela porta de
 * entrada, que sabe se há sessão.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const rest = path.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[?#]/)[0];
  const isRoot = rest === '' || rest === '/' || /^\/*$/.test(rest);
  return isRoot ? '/gate' : path;
}
