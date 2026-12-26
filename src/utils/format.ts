import { CuisineType, PlaceCategory, PriceLevel } from '@/types';

export function formatRating(value: number): string {
  return value.toFixed(1);
}

export function formatPrice(level: PriceLevel): string {
  return '$'.repeat(level);
}

export interface PriceBand {
  id: string;
  label: string;
  /** representative value stored on the review */
  value: number;
  min: number;
  max: number;
}

export const priceBands: PriceBand[] = [
  { id: 'b1', label: 'até R$50', value: 40, min: 0, max: 50 },
  { id: 'b2', label: 'R$50–100', value: 75, min: 50, max: 100 },
  { id: 'b3', label: 'R$100–200', value: 150, min: 100, max: 200 },
  { id: 'b4', label: 'R$200–300', value: 250, min: 200, max: 300 },
  { id: 'b5', label: 'acima de R$300', value: 380, min: 300, max: Infinity },
];

export function bandForValue(value: number): PriceBand {
  return (
    priceBands.find((b) => value >= b.min && value < b.max) ??
    priceBands[priceBands.length - 1]
  );
}

export function formatCurrency(value: number): string {
  return `R$ ${Math.round(value).toLocaleString('pt-BR')}`;
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

const cuisineLabels: Record<CuisineType, string> = {
  italiana: 'Italiana',
  japonesa: 'Japonesa',
  brasileira: 'Brasileira',
  francesa: 'Francesa',
  mexicana: 'Mexicana',
  peruana: 'Peruana',
  mediterranea: 'Mediterrânea',
  contemporanea: 'Contemporânea',
  asiatica: 'Asiática',
  vegetariana: 'Vegetariana',
  cervejaria: 'Cervejaria',
  coqueteis: 'Coquetéis',
  vinhos: 'Vinhos',
};

export function cuisineLabel(c: CuisineType): string {
  return cuisineLabels[c] ?? c;
}

const categoryLabels: Record<PlaceCategory, string> = {
  restaurant: 'Restaurante',
  bar: 'Bar',
  cafe: 'Café',
  bakery: 'Padaria',
  rooftop: 'Rooftop',
  wine_bar: 'Wine bar',
  speakeasy: 'Speakeasy',
};

export function categoryLabel(c: PlaceCategory): string {
  return categoryLabels[c] ?? c;
}

const monthNames = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

/**
 * Lê uma data. "2026-12-22" (só o dia, como a visita é guardada) vira o dia 22
 * no fuso local; `new Date("2026-12-22")` seria meia-noite UTC, ou seja, dia 21
 * às 21h no Brasil.
 */
export function parseDay(iso: string | Date): Date {
  if (typeof iso !== 'string') return iso;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(iso);
}

export function formatDate(iso: string): string {
  const d = parseDay(iso);
  if (isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = monthNames[d.getMonth()];
  const year = d.getFullYear();
  const now = new Date();
  if (year === now.getFullYear()) return `${day} ${month}`;
  return `${day} ${month} ${year}`;
}

const fullMonthNames = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.getDate()} de ${fullMonthNames[d.getMonth()]} de ${d.getFullYear()}`;
}

export function relativeDate(iso: string): string {
  const d = parseDay(iso);
  if (isNaN(d.getTime())) return iso;
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7) return `${days}d`;
  if (days < 30) return `${Math.floor(days / 7)}sem`;
  if (days < 365) return `${Math.floor(days / 30)}m`;
  return `${Math.floor(days / 365)}a`;
}

