/**
 * Devolve a chave privada da conta de serviço em PEM, venha ela colada como
 * vier — ou `null` com o motivo, sem nunca expor o conteúdo.
 *
 * Existe porque cada painel de hospedagem trata texto de um jeito, e a chave
 * do JSON do Firebase chega de formas diferentes conforme quem cola:
 *
 *  - com `\n` literais (como no `.env`);
 *  - com quebras de linha de verdade (colada de um editor);
 *  - com as aspas do JSON em volta — o erro mais comum, e o que derrubava o
 *    servidor no Render com um "DECODER routines::unsupported" que não dizia
 *    nada sobre a causa;
 *  - com as barras dobradas (`\\n`), quando passou por mais de um escape;
 *  - inteira em base64, que é a forma mais à prova de painel;
 *  - com texto em volta: a linha `"private_key": "..."` ou o JSON inteiro.
 */
export function normalizePrivateKey(
  raw: string | undefined,
): { key: string } | { error: string } {
  if (!raw || !raw.trim()) return { error: 'FIREBASE_PRIVATE_KEY está vazia' };

  let value = raw.trim();

  // Aspas do JSON em volta, uma ou mais camadas.
  while (
    value.length > 1 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }

  // Base64: sem o cabeçalho PEM e só com caracteres de base64.
  if (!value.includes('BEGIN') && /^[A-Za-z0-9+/=\s]+$/.test(value)) {
    value = Buffer.from(value.replace(/\s/g, ''), 'base64').toString('utf8').trim();
  }

  value = value
    .replace(/\\\\n/g, '\n') // barras dobradas
    .replace(/\\n/g, '\n') // \n literal
    .replace(/\r\n/g, '\n');

  /*
   * Fica só com o bloco PEM, esteja ele onde estiver. Cobre quem colou a
   * linha inteira (`"private_key": "..."`) ou até o JSON todo da conta de
   * serviço: o que sobra em volta da chave é descartado.
   */
  const block = value.match(/-----BEGIN PRIVATE KEY-----[\s\S]*?-----END PRIVATE KEY-----/);
  if (block) value = block[0];

  if (!value.includes('-----BEGIN PRIVATE KEY-----')) {
    return {
      error:
        'FIREBASE_PRIVATE_KEY não começa com "-----BEGIN PRIVATE KEY-----". ' +
        'Cole o valor do campo private_key do JSON da conta de serviço (o texto entre as aspas).',
    };
  }
  if (!value.includes('-----END PRIVATE KEY-----')) {
    return {
      error:
        'FIREBASE_PRIVATE_KEY está cortada: falta "-----END PRIVATE KEY-----". ' +
        'Copie o valor inteiro do campo private_key.',
    };
  }

  return { key: value.endsWith('\n') ? value : `${value}\n` };
}
