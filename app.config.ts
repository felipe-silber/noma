import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Sobrepõe o `app.json` com o que não pode ser versionado.
 *
 * Só existe por causa da chave do Google Maps no Android. No iOS o app usa o
 * mapa da Apple (`PROVIDER_DEFAULT`), que não precisa de chave; no Android não
 * existe Apple Maps — `PROVIDER_DEFAULT` lá É o Google Maps, e sem chave o
 * mapa renderiza em branco.
 *
 * Antes isso era a string "REPLACE_WITH_ANDROID_GOOGLE_MAPS_API_KEY" dentro do
 * `app.json`: um placeholder que compila, sobe e só falha no aparelho de quem
 * baixou. Agora a ausência é explícita e avisada no build.
 *
 * A chave é restrita por package name + impressão digital SHA-1 no Google
 * Cloud Console, então não é segredo no mesmo sentido de uma senha — mas
 * também não entra no repositório. Em build local vem do `.env`; no EAS, de
 * um secret (`eas secret:create`).
 */
const ANDROID_MAPS_KEY = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

export default ({ config }: ConfigContext): ExpoConfig => {
  if (!ANDROID_MAPS_KEY) {
    /*
     * Aviso, não erro: o build de iOS não precisa da chave, e quebrar o
     * desenvolvimento de quem só mexe no app seria pior que o problema. Mas
     * um build de Android sem isto entrega um mapa em branco, e isso não pode
     * passar em silêncio.
     */
    // eslint-disable-next-line no-console
    console.warn(
      '[noma] GOOGLE_MAPS_ANDROID_API_KEY não definida. ' +
        'O mapa do Android vai aparecer em branco. Defina no .env ou como secret do EAS.',
    );
  }

  return {
    ...config,
    name: config.name ?? 'noma',
    slug: config.slug ?? 'noma',
    android: {
      ...config.android,
      ...(ANDROID_MAPS_KEY
        ? { config: { googleMaps: { apiKey: ANDROID_MAPS_KEY } } }
        : {}),
    },
  };
};
