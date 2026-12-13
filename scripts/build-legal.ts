/**
 * Gera as páginas públicas de privacidade e termos a partir de
 * `src/content/legal.ts` — a mesma fonte que o app renderiza.
 *
 *     npm run build:legal
 *
 * As lojas exigem uma URL pública para a política de privacidade, e o app
 * exige a mesma informação dentro dele. Manter dois textos à mão garante que
 * um dia eles divirjam; gerar um do outro garante que não.
 *
 * A saída vai para `public/`, pronta para subir em qualquer hospedagem
 * estática (o domínio é escolha de quem publica).
 */
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import {
  CONTACT_EMAIL,
  LEGAL_UPDATED_AT,
  PRIVACY_POLICY,
  TERMS_OF_USE,
  type LegalSection,
} from '../src/content/legal';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const STYLE = `  :root { color-scheme: light dark; --ink: #1A1A1A; --muted: #5A5A5A; --bg: #FBF9F6; --rule: #E6E1DA; }
  @media (prefers-color-scheme: dark) {
    :root { --ink: #F2EEE9; --muted: #A8A29B; --bg: #141211; --rule: #2E2A27; }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--ink);
    font: 16px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    padding: 48px 20px 96px;
  }
  main { max-width: 42rem; margin: 0 auto; }
  h1 { font-size: 1.9rem; line-height: 1.2; margin: 0 0 .25rem; }
  .updated { color: var(--muted); font-size: .9rem; margin: 0 0 2.5rem; }
  h2 { font-size: 1.1rem; margin: 2.25rem 0 .5rem; }
  p, li { color: var(--muted); margin: 0 0 .75rem; }
  ul { padding-left: 1.1rem; margin: 0 0 .75rem; }
  footer { margin-top: 3.5rem; padding-top: 1.25rem; border-top: 1px solid var(--rule); color: var(--muted); font-size: .85rem; }`;

function render(title: string, sections: LegalSection[]): string {
  const body = sections
    .map((s) => {
      const paras = (s.body ?? []).map((p) => `      <p>${escape(p)}</p>`).join('\n');
      const list = s.bullets?.length
        ? `      <ul>\n${s.bullets.map((b) => `        <li>${escape(b)}</li>`).join('\n')}\n      </ul>`
        : '';
      return `    <section>\n      <h2>${escape(s.heading)}</h2>\n${[paras, list]
        .filter(Boolean)
        .join('\n')}\n    </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>noma — ${escape(title)}</title>
<style>
${STYLE}
</style>
</head>
<body>
  <main>
    <h1>noma — ${escape(title)}</h1>
    <p class="updated">Atualizado em ${escape(LEGAL_UPDATED_AT)}</p>
${body}
    <footer>Gerado de <code>src/content/legal.ts</code> — mesma fonte que o app exibe.</footer>
  </main>
</body>
</html>
`;
}


/**
 * Página inicial pública.
 *
 * Existe porque o console do Google (tela de consentimento OAuth) e a App
 * Store pedem um endereço de "página do app", e apontar para a política de
 * privacidade como se fosse a home não é o que se espera ali. É deliberadamente
 * mínima: diz o que o app é e leva às duas páginas que importam.
 */
function renderHome(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>noma</title>
<meta name="description" content="Descubra e avalie bares e restaurantes de São Paulo.">
<style>
${STYLE}
</style>
</head>
<body>
  <main>
    <h1>noma</h1>
    <p class="updated">Descubra e avalie bares e restaurantes de São Paulo.</p>
    <section>
      <p>A noma reúne o que você e as pessoas que você segue acharam de cada lugar: avaliações, listas e um mapa para decidir onde comer.</p>
    </section>
    <section>
      <h2>Informações</h2>
      <ul>
        <li><a href="privacidade.html">Política de privacidade</a></li>
        <li><a href="termos.html">Termos de uso</a></li>
        <li>Contato: <a href="mailto:${escape(CONTACT_EMAIL)}">${escape(CONTACT_EMAIL)}</a></li>
      </ul>
    </section>
  </main>
</body>
</html>
`;
}

const out = join(process.cwd(), 'public');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'privacidade.html'), render('Política de Privacidade', PRIVACY_POLICY));
writeFileSync(join(out, 'termos.html'), render('Termos de Uso', TERMS_OF_USE));
writeFileSync(join(out, 'index.html'), renderHome());
// eslint-disable-next-line no-console
console.log('Gerado: public/index.html, privacidade.html e termos.html');
