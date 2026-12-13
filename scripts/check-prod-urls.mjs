/**
 * Confere as URLs de produção antes de gerar um build.
 *
 *     npm run check:prod -- https://SEU-SERVICO.onrender.com/api https://noma-542b4.web.app
 *
 * O primeiro argumento é o que vai em EXPO_PUBLIC_API_URL; o segundo é o
 * endereço das páginas públicas (home, privacidade e termos).
 *
 * Existe porque essas variáveis são EMBUTIDAS no app na hora do build: um
 * endereço errado só aparece depois que o build termina, no aparelho, e
 * consertar custa outro build de meia hora.
 */
const [apiUrl, siteUrl] = process.argv.slice(2).map((u) => u?.replace(/\/+$/, ''));

const results = [];
const ok = (name, detail = '') => results.push({ pass: true, name, detail });
const bad = (name, detail) => results.push({ pass: false, name, detail });

async function get(url, { timeout = 90000 } = {}) {
  const started = Date.now();
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeout) });
  return { res, ms: Date.now() - started };
}

// --- forma da URL da API: erros que só aparecem no aparelho -----------------
if (!apiUrl) {
  bad('URL da API', 'faltou o primeiro argumento (o valor de EXPO_PUBLIC_API_URL)');
} else {
  if (!apiUrl.startsWith('https://')) bad('API usa HTTPS', `"${apiUrl}" — o iOS bloqueia http:// em build de loja`);
  else ok('API usa HTTPS');
  if (/localhost|127\.0\.0\.1|192\.168\./.test(apiUrl)) bad('API não é local', `"${apiUrl}" só existe no seu computador`);
  else ok('API não é local');
  if (!apiUrl.endsWith('/api')) bad('API termina em /api', `"${apiUrl}" — as rotas ficam sob /api; sem isso toda chamada dá 404`);
  else ok('API termina em /api');

  // --- a API de verdade responde ---------------------------------------------
  try {
    const { res, ms } = await get(`${apiUrl}/health`);
    const body = await res.json().catch(() => ({}));
    if (res.status === 200 && body.status === 'ok') ok('Saúde e banco', `${ms} ms`);
    else bad('Saúde e banco', `HTTP ${res.status} ${JSON.stringify(body)}`);
    if (ms > 15000) bad('Tempo de resposta', `${ms} ms — instância dormindo? (plano gratuito do Render)`);
  } catch (e) {
    bad('Saúde e banco', `sem resposta: ${e.message}`);
  }

  try {
    const { res } = await get(`${apiUrl}/categories`);
    res.status === 200 ? ok('Catálogo público') : bad('Catálogo público', `HTTP ${res.status}`);
  } catch (e) {
    bad('Catálogo público', e.message);
  }

  try {
    const { res } = await get(`${apiUrl}/users/me`);
    res.status === 401
      ? ok('Rota protegida recusa sem login')
      : bad('Rota protegida recusa sem login', `esperava 401, veio ${res.status} — a autenticação está aberta?`);
  } catch (e) {
    bad('Rota protegida recusa sem login', e.message);
  }

  try {
    const { res } = await get(`${apiUrl.replace(/\/api$/, '')}/docs`);
    res.status === 404
      ? ok('Swagger fechado em produção')
      : bad('Swagger fechado em produção', `HTTP ${res.status} — a documentação da API está pública`);
  } catch (e) {
    // Sem resposta não prova nada: só conta como fechado quando o servidor
    // respondeu 404.
    bad('Swagger fechado em produção', `sem resposta: ${e.message}`);
  }
}

// --- páginas públicas: o que Google e Apple vão abrir -------------------------
if (!siteUrl) {
  bad('URL do site', 'faltou o segundo argumento (a página inicial pública)');
} else {
  const email = await get(`${siteUrl}/privacidade`).then(
    async ({ res }) => (res.ok ? await res.text() : ''),
    () => '',
  );
  for (const [label, path, must] of [
    ['Home', '', 'noma'],
    ['Política de privacidade', '/privacidade', 'Política de Privacidade'],
    ['Termos de uso', '/termos', 'Termos de Uso'],
  ]) {
    try {
      const { res } = await get(`${siteUrl}${path}`);
      const text = await res.text();
      if (res.status !== 200) bad(label, `HTTP ${res.status}`);
      else if (!text.includes(must)) bad(label, `abre, mas não parece a página certa (faltou "${must}")`);
      else ok(label);
    } catch (e) {
      bad(label, e.message);
    }
  }
  if (email.includes('privacidade@noma.app')) {
    bad('Email de contato', 'a política ainda mostra o email provisório privacidade@noma.app');
  } else if (email) {
    ok('Email de contato', 'não é o provisório');
  }
}

for (const r of results) {
  console.log(`  ${r.pass ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${r.name}${r.detail ? `  \x1b[2m${r.detail}\x1b[0m` : ''}`);
}
const failed = results.filter((r) => !r.pass).length;
console.log(failed ? `\n\x1b[31m${failed} problema(s). Corrija antes de gerar o build.\x1b[0m` : '\n\x1b[32mTudo certo para o build.\x1b[0m');
process.exit(failed ? 1 : 0);
