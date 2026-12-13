import * as Sentry from '@sentry/react-native';

/**
 * Relatório de erro do app.
 *
 * Com 2 usuários, ninguém vai abrir um chamado para contar que a tela caiu —
 * simplesmente param de usar. Isto é o que transforma "o app travou" em uma
 * pilha de chamadas com arquivo e linha.
 *
 * Sem `EXPO_PUBLIC_SENTRY_DSN` não faz nada, e isso é deliberado: ninguém
 * precisa configurar nada para rodar o projeto.
 */
export function initSentry(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : 'production',
    /*
     * Rastreamento de performance desligado. O que precisamos saber agora é o
     * que quebra, não quanto tempo cada tela leva — e cada transação enviada
     * consome cota que vai fazer falta quando houver usuário de verdade.
     */
    tracesSampleRate: 0,
    /*
     * Nada de dado pessoal: o app tem email, localização e o texto das
     * avaliações. Nada disso ajuda a consertar um crash.
     */
    sendDefaultPii: false,
    /*
     * Em desenvolvimento o erro já aparece na tela vermelha do Metro;
     * mandá-lo também para o Sentry só suja o painel.
     */
    enabled: !__DEV__,
  });
}
