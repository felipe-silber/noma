import type { Place } from '@prisma/client';

/**
 * Onde — e sob que condições — uma foto do Google pode aparecer no app.
 *
 * Este módulo existe para que a regra de conformidade seja um lugar só, e não
 * uma lembrança espalhada por serviços. Os Termos Específicos da Plataforma
 * Google Maps (§3 e §14) permitem guardar exatamente dois tipos de dado da
 * Places API:
 *
 *   §3  Google ID Caching — `place_id`, indefinidamente.
 *   §14.3 Caching — latitude e longitude, por até 30 dias corridos.
 *
 * O recurso da foto ("places/XXX/photos/YYY"), a URI de mídia e os bytes da
 * imagem NÃO estão nessa lista. Então nada disso é gravado: a foto é resolvida
 * no momento da requisição e vive só no cache em memória do provider.
 *
 * §14.2 ("No use with a non-Google map") acrescenta uma restrição de tela, não
 * de armazenamento: conteúdo do Places não pode ser exibido junto de um mapa
 * que não seja do Google. O app usa Apple Maps no iOS (`PROVIDER_DEFAULT`),
 * então a foto do Google só pode aparecer em tela sem mapa — na prática, só na
 * página do lugar, e por isso o mini-mapa saiu de lá.
 */

/**
 * Distritos oficiais (GeoSampa) das subprefeituras de Pinheiros, Lapa e
 * Butantã — a Zona Oeste de São Paulo.
 *
 * O recorte é de produto, não de conformidade: a foto do Google é cobrada por
 * exibição e para sempre, então ela cobre a região onde o catálogo é mais
 * denso e o lançamento acontece. Fora daqui o app desenha a marca d'água da
 * noma, que custa zero e é o estado normal, não um erro.
 *
 * Grafia idêntica à da coluna `Place.district` — Title Case, com acento.
 */
export const GOOGLE_PHOTO_DISTRICTS: readonly string[] = [
  // Pinheiros
  'Pinheiros',
  'Alto de Pinheiros',
  'Itaim Bibi',
  'Jardim Paulista',
  // Lapa
  'Lapa',
  'Barra Funda',
  'Perdizes',
  'Vila Leopoldina',
  'Jaguara',
  'Jaguaré',
  // Butantã
  'Butantã',
  'Morumbi',
  'Rio Pequeno',
  'Vila Sônia',
  'Raposo Tavares',
];

const ALLOWED = new Set(GOOGLE_PHOTO_DISTRICTS);

/**
 * Este lugar pode receber HORÁRIO do Google agora?
 *
 * Mesma região e mesmo vínculo da foto, mas a pergunta de "já tem?" é outra:
 * foto própria vem de `coverImageType`, horário vem da coluna `hours` — que
 * é preenchida pelo import do OpenStreetMap e, essa sim, pode ser guardada
 * (ODbL permite; os termos do Google não).
 *
 * Quando o lugar já tem horário do OSM, não perguntamos ao Google. Sai mais
 * barato e é um dado que não vence a cada visualização.
 *
 * **Esta função decide dinheiro.** Cada `true` aqui é uma chamada de $20 por
 * 1.000 ao SKU Enterprise, cobrada de novo a cada janela de cache — não uma
 * vez por lugar. Ver `GooglePlaceLiveService`.
 */
export function allowsGoogleHours(
  place: Pick<Place, 'district' | 'googlePlaceId' | 'hours'>,
): boolean {
  if (place.hours && place.hours.trim() !== '') return false;
  if (!place.googlePlaceId) return false;
  if (!place.district) return false;
  return ALLOWED.has(place.district);
}

/**
 * Este lugar pode receber uma foto do Google agora?
 *
 * A ordem das perguntas é a ordem do custo: a mais barata primeiro. Só sobra
 * chamada paga para lugar que está na região, tem vínculo com o Google e ainda
 * não tem foto nossa — porque foto da noma é patrimônio e sempre ganha.
 */
export function allowsGooglePhoto(
  place: Pick<Place, 'district' | 'googlePlaceId' | 'coverImageType'>,
): boolean {
  if (place.coverImageType !== 'fallback') return false;
  if (!place.googlePlaceId) return false;
  if (googlePhotoRegion() === 'all') return true;
  if (!place.district) return false;
  return ALLOWED.has(place.district);
}

/**
 * Onde a foto do Google vale: a cidade toda ou só a Zona Oeste.
 *
 * `all` é o padrão do MVP: poucas pessoas testando, e a ideia é ver o app
 * inteiro com foto. Quando o uso crescer e a conta pesar, volte a restringir
 * com `GOOGLE_PHOTO_REGION=zona-oeste` — sem mudar código. O teto diário de
 * chamadas pagas (`GOOGLE_PLACES_DAILY_BUDGET`) protege nos dois casos.
 *
 * Lido a cada chamada, não na carga do módulo, para a troca da variável no
 * painel do host valer no próximo reinício sem pegadinha de ordem de import.
 *
 * Isto só muda CUSTO. A regra do §14.2 — nada do Google ao lado do mapa da
 * Apple — não depende desta variável: ela está no app, em
 * `GooglePhotoPolicy`, e no verificador.
 */
export function googlePhotoRegion(): 'all' | 'zona-oeste' {
  return process.env.GOOGLE_PHOTO_REGION === 'zona-oeste' ? 'zona-oeste' : 'all';
}
