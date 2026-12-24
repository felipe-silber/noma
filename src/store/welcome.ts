/**
 * Sinal de "acabou de criar a conta" para abrir o Acesso-Pronto.
 *
 * O cadastro troca o guard de autenticação e a pilha de Acesso some antes de
 * dar tempo de navegar dali. O cadastro marca o @ aqui; as abas, ao montar,
 * consomem o sinal e abrem `/welcome`.
 */
let pending: string | null = null;

export function markWelcomePending(username: string | null): void {
  pending = username;
}

export function consumeWelcomePending(): string | null {
  const u = pending;
  pending = null;
  return u;
}
