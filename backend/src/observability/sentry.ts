import * as Sentry from '@sentry/nestjs';

/**
 * Relatório de erro do backend.
 *
 * Precisa ser inicializado ANTES de qualquer import do Nest para a
 * instrumentação automática enganchar — por isso mora em arquivo próprio e é
 * a primeira importação de `main.ts`, e não uma chamada dentro de
 * `bootstrap()`.
 *
 * Sem `SENTRY_DSN` não faz nada. Isso é deliberado: desenvolvimento não
 * precisa mandar exceção para lugar nenhum, e um projeto recém-clonado tem
 * que subir sem configuração extra.
 */
export function initSentry(): boolean {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return false;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    /*
     * Amostragem de performance desligada por padrão. Para o tráfego que este
     * backend tem, rastrear 100% das transações é gastar cota do Sentry com
     * um dado que ninguém vai olhar. Erro é o que importa agora.
     */
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
    /*
     * Nada de dado pessoal nos relatórios: corpo de requisição e cabeçalho
     * carregam o token do Firebase e o texto que a pessoa escreveu, e um
     * relatório de erro não pode virar um vazamento.
     *
     * Na versão 11 do SDK esse já é o padrão — não há `sendDefaultPii` para
     * declarar. Se um dia alguém ligar, que seja com esta nota em mente.
     */
  });
  return true;
}
