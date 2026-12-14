/**
 * Verifica as invariantes de conformidade com os Termos Específicos da
 * Plataforma Google Maps.
 *
 *     node scripts/check-google-compliance.mjs
 *
 * São sete regras, e nenhuma delas é óbvia ao ler um diff:
 *
 *  1. §3 / §14.3 — nada da Places API é gravado além de `place_id`. O esquema
 *     não pode ter valor de enum nem coluna para guardar foto, e o serviço
 *     que resolve foto e horário ao vivo não pode ter acesso ao banco.
 *  2. §14.2 — conteúdo da Places API não pode ser exibido junto de mapa que
 *     não seja do Google. Nenhum arquivo pode usar `react-native-maps` e
 *     `googlePhoto`/`googleHours` ao mesmo tempo.
 *  3. Atribuição — foto e horário do Google exibem o crédito onde aparecem.
 *  4. Custo — a field mask de foto fica em `id,photos`, que é o SKU gratuito.
 *     Um campo a mais transforma chamada grátis em chamada cobrada.
 *  5. Custo — a máscara de horário fica nos três campos que a tela usa. Ela
 *     é Enterprise, $20/1.000, a chamada mais cara do app.
 *  6. O módulo do mapa nunca resolve conteúdo do Google.
 *  7. Tela com mapa desliga a foto que os cards pedem sozinhos.
 *
 * As três primeiras são conformidade; as duas últimas são dinheiro. Todas são
 * do tipo que volta em silêncio num refactor, e por isso são verificadas por
 * máquina.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = process.cwd();
const failures = [];
const fail = (rule, msg) => failures.push(`[${rule}] ${msg}`);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (['node_modules', '.git', '.expo', 'dist', '.cache', 'assets'].includes(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|prisma)$/.test(full)) out.push(full);
  }
  return out;
}

const files = walk(ROOT);
const read = (f) => readFileSync(f, 'utf8');

// ── 1. Nada de foto do Google gravada ──────────────────────────────────────
const schemaPath = files.find((f) => f.endsWith('schema.prisma'));
if (!schemaPath) fail('1-storage', 'schema.prisma não encontrado');
else {
  const schema = read(schemaPath);
  // Procura o valor de enum, não a palavra: a string aparece em comentários
  // que explicam justamente por que ela não existe mais.
  for (const block of ['PlaceImageSource', 'CoverImageType']) {
    const m = schema.match(new RegExp(`enum ${block} \\{([^}]*)\\}`));
    if (!m) { fail('1-storage', `enum ${block} não encontrado`); continue; }
    const values = m[1].split('\n').map((l) => l.replace(/\/\/.*/, '').trim()).filter(Boolean);
    if (values.includes('google_places')) {
      fail('1-storage', `enum ${block} ainda aceita google_places — foto do Google poderia ser gravada`);
    }
  }
  for (const col of ['googlePhotoResource', 'imageUrlExpiresAt']) {
    if (new RegExp(`^\\s*${col}\\s`, 'm').test(schema)) {
      fail('1-storage', `coluna ${col} existe no esquema — é lugar para guardar foto do Google`);
    }
  }
}

/*
 * O serviço que resolve foto e horário ao vivo não pode ter como gravar.
 *
 * É a trava mais forte que existe aqui: um comentário pedindo "não persista"
 * depende de alguém ler; a ausência de `prisma` no construtor torna a
 * persistência impossível de escrever sem que a revisão perceba.
 */
const liveService = files.find((f) => f.endsWith('google-live.service.ts'));
if (!liveService) {
  fail('1-storage', 'google-live.service.ts não encontrado');
} else {
  const src = read(liveService);
  if (/PrismaService|prisma\./.test(src)) {
    fail(
      '1-storage',
      'google-live.service.ts tem acesso ao Prisma — foto e horário do Google não podem ser gravados',
    );
  }
}

// Nenhum código grava horário do Google numa coluna.
for (const f of files) {
  if (f.endsWith('.prisma') || f.includes('scripts/check-')) continue;
  const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  // `hours:` recebendo algo que veio do Google, em qualquer forma.
  if (/hours:\s*(live\.hours|googleHours|google\.hours|.*regularOpeningHours)/.test(code)) {
    fail('1-storage', `${relative(ROOT, f)} grava horário do Google em \`hours\``);
  }
}

// Nenhum código grava URI de foto do Google.
for (const f of files) {
  if (f.endsWith('.prisma') || f.includes('scripts/check-')) continue;
  const src = read(f);
  if (/googlePhotoResource/.test(src)) {
    fail('1-storage', `${relative(ROOT, f)} referencia googlePhotoResource`);
  }
  // `attachGoogleCover` era o método que persistia a capa do Google.
  if (/attachGoogleCover/.test(src)) {
    fail('1-storage', `${relative(ROOT, f)} chama attachGoogleCover (persistia foto do Google)`);
  }
}

// ── 2. §14.2: foto do Google nunca na mesma tela que mapa não-Google ───────

/*
 * Quem desenha mapa, direta OU indiretamente.
 *
 * A primeira versão desta regra só olhava `import ... from 'react-native-maps'`
 * — e por isso não via o Explorar, que importa `ExploreMap`. A tela com o
 * mapa da Apple passaria batida justamente no arquivo onde o risco é maior.
 *
 * Dois níveis bastam para a estrutura do app (tela → componente de mapa);
 * não é fecho transitivo completo, e isso está declarado aqui para quem
 * precisar estendê-lo um dia.
 */
const mapModules = new Set(
  files.filter((f) => /from 'react-native-maps'/.test(read(f))),
);
for (const f of files) {
  if (f.endsWith('.prisma')) continue;
  const src = read(f);
  for (const m of mapModules) {
    const base = m.replace(/\.(tsx?|jsx?)$/, '').split('/').pop();
    if (base && new RegExp(`from '[^']*/${base}'`).test(src)) {
      mapModules.add(f);
      break;
    }
  }
}

for (const f of files) {
  if (f.endsWith('.prisma') || f.includes('scripts/check-')) continue;
  const src = read(f);
  const hasMap = mapModules.has(f);
  // `googlePhoto` usado como dado (prop, campo), não citado em comentário.
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  const usesPhoto = /googlePhoto[?.\]]|googlePhoto=\{|googlePhoto:/.test(code);
  // Horário do Google é conteúdo da Places API como a foto: mesma restrição.
  const usesHours = /googleHours[?.\]]|googleHours=\{|googleHours:/.test(code);
  if (hasMap && (usesPhoto || usesHours)) {
    fail(
      '2-no-google-map',
      `${relative(ROOT, f)} desenha mapa não-Google E usa conteúdo do Google na mesma tela (§14.2)`,
    );
  }
}

// ── 3. Atribuição exibida onde a foto aparece ─────────────────────────────

/*
 * Comentários fora antes de procurar o crédito.
 *
 * A primeira versão desta regra não pegou o crédito removido: os dois
 * arquivos explicam §14.2 em prosa, e "Google Maps" aparecia no comentário.
 * Uma regra que casa com a própria documentação sobre ela mesma não verifica
 * nada — foi o estado quebrado que mostrou isso.
 */
const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // `[^:]` porque `https://` também tem duas barras, e comer a URL do
    // Google Maps fazia a própria regra que procura por ela falhar.
    .replace(/(^|[^:])\/\/.*/g, '$1');

const hero = files.find((f) => f.endsWith('NomaVenueHero.tsx'));
if (!hero) fail('3-attribution', 'NomaVenueHero.tsx não encontrado');
else {
  const src = stripComments(read(hero));
  if (/googlePhoto/.test(src)) {
    if (!/attributionText/.test(src)) {
      fail('3-attribution', 'NomaVenueHero exibe foto do Google sem creditar o autor');
    }
    // "o logo do Google Maps sempre que possível; onde o espaço é limitado, o
    // texto Google Maps". Creditar só "Google" não cumpre.
    if (!/Google Maps/.test(src)) {
      fail('3-attribution', 'NomaVenueHero não atribui ao "Google Maps" (texto exigido pelas políticas)');
    }
    // "end-users must always have access to view the individual source photo
    // on Google Maps" — a URL por place_id satisfaz isso sem custo.
    if (!/maps\/place\/\?q=place_id:/.test(src)) {
      fail('3-attribution', 'NomaVenueHero não dá acesso à foto original no Google Maps');
    }
  }
}

// Onde o horário do Google aparece, o crédito aparece junto.
const about = files.find((f) => f.endsWith('PlaceAbout.tsx'));
if (!about) {
  fail('3-attribution', 'PlaceAbout.tsx não encontrado');
} else {
  const src = stripComments(read(about));
  if (/source === 'google'/.test(src) && !/Google Maps/.test(src)) {
    fail('3-attribution', 'PlaceAbout exibe horário do Google sem atribuir ao "Google Maps"');
  }
}

// A foto do Google em card mostra o crédito e não vai para o disco.
const restaurantImage = files.find((f) => f.endsWith('components/RestaurantImage.tsx'));
if (restaurantImage) {
  const code = stripComments(read(restaurantImage));
  const googleBranch = code.slice(code.indexOf('if (fromGoogle)'), code.indexOf('if (fromGoogle)') + 1500);
  if (!code.includes('if (fromGoogle)')) {
    fail('3-attribution', 'RestaurantImage não trata foto do Google à parte (fromGoogle)');
  } else {
    // O texto visível (`>Google Maps<`), não o rótulo de acessibilidade, que
    // também cita "Google Maps" e fazia a regra passar sem crédito na tela.
    if (!/>\s*Google Maps\s*</.test(googleBranch)) {
      fail('3-attribution', 'RestaurantImage mostra foto do Google sem o crédito "Google Maps"');
    }
    if (!/cachePolicy="memory"/.test(googleBranch)) {
      fail('1-storage', 'RestaurantImage grava foto do Google em disco (cachePolicy diferente de "memory")');
    }
  }
}

// ── 4. Field mask da foto no SKU gratuito ─────────────────────────────────
const provider = files.find((f) => f.endsWith('google-places.provider.ts'));
if (!provider) fail('4-cost', 'google-places.provider.ts não encontrado');
else {
  const m = read(provider).match(/const PHOTO_REFS_FIELDS = '([^']*)'/);
  if (!m) fail('4-cost', 'PHOTO_REFS_FIELDS não encontrada');
  else {
    const fields = m[1].split(',').map((s) => s.trim()).sort();
    const allowed = ['attributions', 'id', 'name', 'photos'];
    const extra = fields.filter((f) => !allowed.includes(f));
    if (extra.length) {
      fail(
        '4-cost',
        `PHOTO_REFS_FIELDS tem ${extra.join(', ')} — fora do SKU "IDs Only"; a chamada passa a ser cobrada`,
      );
    }
  }
}

// ── 5. A máscara com horário não ganha campos por descuido ───────────────
if (provider) {
  const m = read(provider).match(/const PHOTO_AND_HOURS_FIELDS = '([^']*)'/);
  if (!m) {
    fail('5-cost', 'PHOTO_AND_HOURS_FIELDS não encontrada');
  } else {
    const fields = m[1].split(',').map((s) => s.trim()).sort();
    const allowed = ['id', 'photos', 'regularOpeningHours'];
    const extra = fields.filter((f) => !allowed.includes(f));
    if (extra.length) {
      fail(
        '5-cost',
        `PHOTO_AND_HOURS_FIELDS ganhou ${extra.join(', ')} — todo campo aqui é exibido ou é desperdício na chamada mais cara do app`,
      );
    }
  }
}

// ── 6. O módulo do mapa nunca resolve conteúdo do Google ─────────────────
/*
 * A separação que protege o Explorar é de rota: `GET /places` pode pedir foto
 * do Google, o módulo do mapa não. Se um dia o mapa passar a resolver foto,
 * o app exibiria conteúdo da Places API ao lado do mapa da Apple sem que
 * nenhuma tela mudasse — o tipo de regressão que nenhum diff denuncia.
 */
for (const f of files) {
  if (!/\/(map|places\/map)\//.test(f)) continue;
  const code = stripComments(read(f));
  if (/googlePhoto|googleHours|resolveCardPhotos|withPhotos/.test(code)) {
    fail(
      '6-map-route',
      `${relative(ROOT, f)} é do módulo do mapa e resolve conteúdo do Google (§14.2)`,
    );
  }
}

// `nearby` alimenta tela com mapa e não pode pedir foto.
const placesClient = files.find((f) => f.endsWith('services/placesService.ts'));
if (placesClient) {
  const code = stripComments(read(placesClient));
  const m = code.match(/nearby\([^)]*\)/s);
  if (m && /PlaceListQuery/.test(m[0])) {
    fail('6-map-route', 'placesService.nearby aceita PlaceListQuery — poderia pedir foto do Google');
  }
}

// ── 7. Tela com mapa desliga a foto do Google pedida pelos cards ─────────
/*
 * Os cards pedem foto do Google sozinhos (PlaceImage → useGooglePhoto), em
 * qualquer tela. Isso é o que faz as fotos aparecerem no app todo — e é o
 * que, sem esta regra, as colocaria ao lado do mapa da Apple sem que nenhum
 * arquivo do Explorar mencionasse "googlePhoto". A trava é o
 * `<GooglePhotoPolicy allowed={false}>` em volta da parte com mapa.
 */
for (const f of mapModules) {
  if (!relative(ROOT, f).startsWith('app/')) continue;
  const code = stripComments(read(f));
  if (!/<GooglePhotoPolicy\s+allowed=\{false\}/.test(code)) {
    fail(
      '7-map-screen-policy',
      `${relative(ROOT, f)} desenha mapa e não desliga a foto do Google dos cards (<GooglePhotoPolicy allowed={false}>)`,
    );
  }
}

// ── Resultado ─────────────────────────────────────────────────────────────
if (failures.length) {
  console.error('\x1b[31m\x1b[1mConformidade com o Google violada:\x1b[0m');
  for (const f of failures) console.error('  \x1b[31m✗\x1b[0m ' + f);
  process.exit(1);
}
console.log('\x1b[32mConformidade com os Termos do Google Maps: 7 invariantes verificadas.\x1b[0m');
