/**
 * Lê o horário no formato que `prisma/import-osm.ts` grava em `Place.hours`.
 *
 * O importador converte o `opening_hours` do OpenStreetMap para algo como:
 *
 *     "Seg-Dom 18:00-23:30"
 *     "09:00-02:00"
 *     "Seg-Sex 07:00-23:00, Sáb 08:00-24:00, Dom 12:00-23:00"
 *     "Qua-Sáb 11:30-01:00; Dom 11:30-20:00"
 *
 * Existe porque o parser antigo (`utils/hours.ts`) só lia o formato do seed
 * — "Ter–Sáb · 19h–23h", com ponto do meio e `h` no lugar dos dois-pontos.
 * Resultado: os 140 lugares com horário importado do OSM devolviam
 * `ok: false` e o app nunca mostrava "Aberto agora" para nenhum lugar real.
 * O recurso existia na tela e estava morto no dado.
 *
 * Isso também tem efeito direto na conta do Google: quando este parser lê o
 * horário do OSM, o backend não precisa perguntar ao Google — e cada pergunta
 * dessas custa $20 por 1.000 visualizações.
 */

const DAY_ABBR: Record<string, number> = {
  dom: 0,
  seg: 1,
  ter: 2,
  qua: 3,
  qui: 4,
  sex: 5,
  sab: 6,
};

const DAY_NAMES = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

/** Segunda primeiro, como as telas exibem. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Sem acento e em minúsculas: "Sáb" e "sab" têm de casar igual. */
function normalizeDay(token: string): number | undefined {
  const key = token
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .slice(0, 3);
  return DAY_ABBR[key];
}

/** "18:30" → 1110. Devolve `null` quando não é hora. */
function toMinutes(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  // O OSM usa 24:00 para "até a meia-noite"; 1440 preserva a ordem.
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

interface Range {
  open: number;
  close: number;
  label: string;
}

/** Os dias que um prefixo cobre. "Seg-Qua" → [1,2,3]; "Sáb" → [6]. */
function daysFromPrefix(prefix: string): number[] {
  const clean = prefix.trim();
  if (!clean) return [0, 1, 2, 3, 4, 5, 6];

  const days = new Set<number>();
  for (const chunk of clean.split(/[,\s]+/).filter(Boolean)) {
    const [a, b] = chunk.split(/[–-]/);
    const start = normalizeDay(a ?? '');
    if (start === undefined) return [];
    if (b === undefined) {
      days.add(start);
      continue;
    }
    const end = normalizeDay(b);
    if (end === undefined) return [];
    let i = start;
    for (let guard = 0; guard < 7; guard++) {
      days.add(i);
      if (i === end) break;
      i = (i + 1) % 7;
    }
  }
  return [...days];
}

export interface OsmHours {
  isOpenNow: boolean;
  todayLabel: string;
  week: { name: string; label: string }[];
}

export function parseOsmHours(raw: string, now = new Date()): OsmHours | null {
  if (!raw || !raw.trim()) return null;

  /** Um dia → as faixas em que ele abre. */
  const byDay = new Map<number, Range[]>();

  for (const segment of raw.split(/[;,]/)) {
    const text = segment.trim();
    if (!text) continue;

    // A faixa de horas é sempre o fim do segmento; o que vem antes são dias.
    const m = text.match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})\s*$/);
    if (!m) continue;

    const open = toMinutes(m[1]);
    const close = toMinutes(m[2]);
    if (open === null || close === null) continue;

    const range: Range = { open, close, label: `${m[1]} – ${m[2]}` };
    for (const day of daysFromPrefix(text.slice(0, m.index))) {
      const list = byDay.get(day);
      if (list) list.push(range);
      else byDay.set(day, [range]);
    }
  }

  if (byDay.size === 0) return null;

  const today = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();

  const isOpenIn = (ranges: Range[] | undefined, at: number, fromYesterday = false) => {
    if (!ranges) return false;
    return ranges.some(({ open, close }) => {
      const crosses = close <= open;
      if (fromYesterday) return crosses && at < close;
      return crosses ? at >= open : at >= open && at < close;
    });
  };

  const isOpenNow =
    isOpenIn(byDay.get(today), minutes) ||
    // Atravessou a meia-noite: quem abriu ontem às 19h e fecha às 2h ainda
    // está aberto à 1h de hoje.
    isOpenIn(byDay.get((today + 6) % 7), minutes, true);

  const labelFor = (day: number) => {
    const ranges = byDay.get(day);
    if (!ranges?.length) return 'Fechado';
    return ranges.map((r) => r.label).join(', ');
  };

  return {
    isOpenNow,
    todayLabel: labelFor(today),
    week: DISPLAY_ORDER.map((day) => ({ name: DAY_NAMES[day], label: labelFor(day) })),
  };
}
