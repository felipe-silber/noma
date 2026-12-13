import type { Place } from '@/types';
import { getHoursInfo } from './hours';
import { parseOsmHours } from './osmHours';

/**
 * O horário de um lugar, venha ele de onde vier.
 *
 * Existem duas fontes e elas têm regras diferentes:
 *
 *  - **OpenStreetMap** (`place.hours`): texto livre, importado e guardado no
 *    banco. A licença ODbL permite guardar, então ele não custa nada e não
 *    vence.
 *  - **Google** (`place.googleHours`): estruturado, resolvido ao vivo a cada
 *    abertura da página, nunca gravado. Custa $20 por 1.000 visualizações e
 *    exige crédito visível.
 *
 * Esta função dá às telas uma forma só, para nenhuma delas precisar saber de
 * onde veio — mas devolve `source`, porque o crédito depende disso.
 *
 * O Google ganha quando os dois existem: ele traz `openNow` já calculado no
 * fuso do estabelecimento, enquanto o nosso lado teria de interpretar texto.
 * Na prática isso quase não acontece: o portão do backend só pede horário ao
 * Google quando `place.hours` está vazio.
 */

export interface PlaceHours {
  /** De onde o dado veio — decide o crédito exibido. */
  source: 'google' | 'osm';
  /** `null` quando a fonte não permite concluir (texto que não deu para ler). */
  isOpenNow: boolean | null;
  /** O horário de hoje, já sem o nome do dia. */
  todayLabel: string;
  /** A semana inteira, começando na segunda. */
  week: { name: string; label: string }[];
}

/** Segunda = 0 na lista do Google; `getDay()` tem domingo = 0. */
function googleWeekdayIndex(date: Date): number {
  const js = date.getDay();
  return js === 0 ? 6 : js - 1;
}

/**
 * "segunda-feira: 12:00 – 00:30" → { name: 'Segunda-feira', label: '12:00 – 00:30' }
 *
 * O Google entrega a linha inteira em pt-BR. Separar é só para a tela poder
 * alinhar o dia à esquerda e o horário à direita, como as outras linhas da
 * aba "Sobre" — não para reinterpretar o conteúdo.
 */
function splitDescription(line: string): { name: string; label: string } {
  const at = line.indexOf(': ');
  if (at < 0) return { name: line, label: '' };
  const name = line.slice(0, at);
  return {
    name: name.charAt(0).toUpperCase() + name.slice(1),
    label: line.slice(at + 2),
  };
}

export function resolvePlaceHours(
  place: Pick<Place, 'hours' | 'googleHours'>,
  now = new Date(),
): PlaceHours | null {
  const google = place.googleHours;
  if (google?.weekdayDescriptions?.length) {
    const week = google.weekdayDescriptions.map(splitDescription);
    const today = week[googleWeekdayIndex(now)];
    return {
      source: 'google',
      // `openNow` pode faltar num lugar sem horário definido; `null` faz a
      // tela omitir o selo em vez de afirmar "fechado" sem saber.
      isOpenNow: google.openNow ?? null,
      todayLabel: today?.label ?? '',
      week,
    };
  }

  if (!place.hours) return null;

  /*
   * Duas tentativas, porque existem dois formatos no banco.
   *
   * O do importador do OSM ("Seg-Dom 18:00-23:30") vem primeiro: é o que os
   * lugares reais têm. O do seed ("Ter–Sáb · 19h–23h") fica como segunda
   * tentativa — some quando o seed sair.
   */
  const osm = parseOsmHours(place.hours, now);
  if (osm) {
    return {
      source: 'osm',
      isOpenNow: osm.isOpenNow,
      todayLabel: osm.todayLabel,
      week: osm.week,
    };
  }

  const parsed = getHoursInfo(place.hours, now);
  if (!parsed.ok) return null;

  return {
    source: 'osm',
    isOpenNow: parsed.isOpenNow,
    todayLabel: parsed.todayLabel,
    week: parsed.week.map((d) => ({ name: d.name, label: d.timeLabel })),
  };
}
