/** Formatação pt-BR usada pela UI do handoff. */
import { parseDay } from '@/utils/format';

/** 4.5 → "4,5"; sempre uma casa. */
export function formatScore(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '–';
  return v.toFixed(1).replace('.', ',');
}

/** 1234 → "1.234"; 12500 → "12,5 mil". */
export function formatCount(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(1).replace('.', ',').replace(',0', '')} mil`;
  return n.toLocaleString('pt-BR');
}

export function plural(n: number, one: string, many: string): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

/** "há 2 h", "há 3 d", "ontem"… a partir de uma data ISO. */
export function timeAgo(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const d = typeof iso === 'string' ? parseDay(iso) : iso;
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'agora';
  const m = s / 60;
  if (m < 60) return `há ${Math.floor(m)} min`;
  const h = m / 60;
  if (h < 24) return `há ${Math.floor(h)} h`;
  const days = h / 24;
  if (days < 2) return 'ontem';
  if (days < 7) return `há ${Math.floor(days)} d`;
  if (days < 30) return `há ${Math.floor(days / 7)} sem`;
  return formatDate(d);
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "12 de mar. de 2026" curto: "12 mar 2026". Omite o ano corrente. */
export function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
}

/** 4500 (centavos) não; valor inteiro em reais → "R$ 45". */
export function formatMoney(v: number | null | undefined): string {
  if (v == null || v <= 0) return '';
  return `R$ ${Math.round(v)}`;
}

/** "Boa noite" etc. pelo horário local. */
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}
