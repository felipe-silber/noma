/**
 * Parses the free-form `place.hours` string (e.g. "Ter–Sáb · 19h–23h" or
 * "Todos os dias · 18h–00h") into a weekly schedule plus an open/closed status
 * for the current moment. Falls back gracefully when the format is unexpected.
 */

const DAY_ABBR: Record<string, number> = {
  Dom: 0,
  Seg: 1,
  Ter: 2,
  Qua: 3,
  Qui: 4,
  Sex: 5,
  Sáb: 6,
};

const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Monday-first display order. */
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export interface DaySchedule {
  index: number;
  name: string;
  timeLabel: string;
  isOpen: boolean;
}

export interface HoursInfo {
  /** true when the string was parsed into a real schedule */
  ok: boolean;
  isOpenNow: boolean;
  todayName: string;
  todayLabel: string;
  week: DaySchedule[];
  raw: string;
}

/** "19h" → 1140, "12h30" → 750, "00h" → 0. */
function parseTime(t: string): number {
  const m = t.match(/(\d{1,2})h(\d{2})?/);
  if (!m) return 0;
  return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
}

export function getHoursInfo(raw: string, now = new Date()): HoursInfo {
  const fallback: HoursInfo = {
    ok: false,
    isOpenNow: false,
    todayName: '',
    todayLabel: raw,
    week: [],
    raw,
  };

  const parts = raw.split('·').map((s) => s.trim());
  if (parts.length < 2) return fallback;
  const [daysPart, timePart] = parts;

  const openDays = new Set<number>();
  if (/todos os dias/i.test(daysPart)) {
    for (let i = 0; i < 7; i++) openDays.add(i);
  } else {
    const [a, b] = daysPart.split(/[–-]/).map((s) => s.trim());
    const start = DAY_ABBR[a];
    const end = DAY_ABBR[b];
    if (start === undefined || end === undefined) return fallback;
    let i = start;
    for (let guard = 0; guard < 7; guard++) {
      openDays.add(i);
      if (i === end) break;
      i = (i + 1) % 7;
    }
  }

  const [openStr, closeStr] = timePart.split(/[–-]/).map((s) => s.trim());
  const open = parseTime(openStr);
  const close = parseTime(closeStr);
  const crosses = close <= open; // overnight or closes exactly at midnight

  const today = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  let isOpenNow = false;
  if (openDays.has(today)) {
    isOpenNow = crosses ? mins >= open : mins >= open && mins < close;
  }
  if (!isOpenNow && crosses && close > 0) {
    const yesterday = (today + 6) % 7;
    if (openDays.has(yesterday)) isOpenNow = mins < close;
  }

  const week: DaySchedule[] = DISPLAY_ORDER.map((idx) => ({
    index: idx,
    name: DAY_NAMES[idx],
    timeLabel: openDays.has(idx) ? timePart : 'Fechado',
    isOpen: openDays.has(idx),
  }));

  return {
    ok: true,
    isOpenNow,
    todayName: DAY_NAMES[today],
    todayLabel: openDays.has(today) ? timePart : 'Fechado',
    week,
    raw,
  };
}
