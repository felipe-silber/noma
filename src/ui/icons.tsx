/**
 * Ícones do noma — paths copiados do protótipo (`fonte-canvas/*.dc.html`).
 *
 * Traço 1,9–2,2, pontas e junções arredondadas, viewBox 24. Cada ícone é uma
 * lista de formas; `Icon` desenha com a cor/traço pedidos. Para preencher
 * (aba ativa, coração marcado), passe `fill`.
 */
import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

type Shape =
  | { p: string; fill?: boolean }
  | { c: [number, number, number]; fill?: boolean }
  | { e: [number, number, number, number] }
  | { r: [number, number, number, number, number] };

const ICONS = {
  back: [{ p: 'M15 5l-7 7 7 7' }],
  chevronRight: [{ p: 'M9 5l7 7-7 7' }],
  chevronDown: [{ p: 'M6 9l6 6 6-6' }],
  chevronUp: [{ p: 'M6 15l6-6 6 6' }],
  minus: [{ p: 'M5 12h14' }],
  close: [{ p: 'M6 6l12 12M18 6L6 18' }],
  search: [{ c: [11, 11, 7] }, { p: 'M20 20l-3.5-3.5' }],
  bookmark: [{ p: 'M6 3h12v18l-6-4-6 4z' }],
  plus: [{ p: 'M12 5v14M5 12h14' }],
  check: [{ p: 'M5 12.5l4.5 4.5L19 7.5' }],
  gear: [
    { c: [12, 12, 3] },
    {
      p: 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    },
  ],
  pin: [{ p: 'M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z' }, { c: [12, 9, 2.5] }],
  phone: [
    {
      p: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    },
  ],
  heart: [{ p: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z' }],
  bell: [{ p: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4' }],
  edit: [{ p: 'M4 20h4L19 9l-4-4L4 16z' }, { p: 'M13.5 6.5l4 4' }],
  listRanked: [{ p: 'M10 6h10M10 12h10M10 18h10M4 5v3M3.5 13.5h2l-2 2.5h2M3.5 18h2' }],
  list: [
    { p: 'M8 6h12M8 12h12M8 18h12' },
    { c: [4, 6, 1] },
    { c: [4, 12, 1] },
    { c: [4, 18, 1] },
  ],
  users: [
    { c: [9, 8, 3.5] },
    { p: 'M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .6 3.5 2.3 3.5 5.2' },
  ],
  friends: [
    { c: [9, 8, 3.5] },
    { c: [16.5, 9.5, 2.5] },
    { p: 'M3 19c0-3 3-5 6-5s6 2 6 5M15 14.5c3 0 6 1.5 6 4.5' },
  ],
  camera: [{ p: 'M4 8h3l2-3h6l2 3h3v11H4z' }, { c: [12, 13, 3.5] }],
  mail: [{ r: [3, 5, 18, 14, 3] }, { p: 'M4 7l8 6 8-6' }],
  lock: [{ r: [4.5, 10.5, 15, 10, 2.5] }, { p: 'M8 10.5V7.5a4 4 0 0 1 8 0v3' }],
  share: [{ p: 'M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6' }],
  home: [{ p: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z' }],
  compass: [{ c: [12, 12, 8.5] }, { p: 'M15.5 8.5l-2 5-5 2 2-5z' }],
  user: [{ c: [12, 8, 4] }, { p: 'M4 21c0-4 4-6 8-6s8 2 8 6' }],
  map: [{ p: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14' }],
  dots: [
    { c: [5, 12, 1.8], fill: true },
    { c: [12, 12, 1.8], fill: true },
    { c: [19, 12, 1.8], fill: true },
  ],
  more: [
    { c: [6, 12, 1.3], fill: true },
    { c: [12, 12, 1.3], fill: true },
    { c: [18, 12, 1.3], fill: true },
  ],
  grip: [
    { c: [9, 6, 1.6], fill: true },
    { c: [15, 6, 1.6], fill: true },
    { c: [9, 12, 1.6], fill: true },
    { c: [15, 12, 1.6], fill: true },
    { c: [9, 18, 1.6], fill: true },
    { c: [15, 18, 1.6], fill: true },
  ],
  link: [
    {
      p: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    },
  ],
  play: [{ p: 'M8 5.5v13l11-6.5z', fill: true }],
  wine: [{ p: 'M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0zM12 12.5V20M8.5 20.5h7' }],
  cocktail: [{ p: 'M5 5h14l-7 8zM12 13v6M8.5 19.5h7' }],
  download: [{ p: 'M12 4v11M7 10l5 5 5-5M5 20h14' }],
  message: [{ p: 'M4 5h16v11H9l-5 4z' }],
  clock: [{ c: [12, 12, 8.5] }, { p: 'M12 7.5V12l3 2' }],
  eye: [{ p: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' }, { c: [12, 12, 3] }],
  eyeOff: [
    { p: 'M2 12s3.5-7 10-7c2 0 3.7.6 5.1 1.5M22 12s-3.5 7-10 7c-2 0-3.7-.6-5.1-1.5' },
    { p: 'M4 4l16 16' },
  ],
  sliders: [
    { p: 'M4 7h10M18 7h2M4 17h2M10 17h10' },
    { c: [16, 7, 2] },
    { c: [8, 17, 2] },
  ],
  locate: [{ p: 'M21 3L3 10.5l7.5 3 3 7.5z' }],
  instagram: [{ r: [3.5, 3.5, 17, 17, 5] }, { c: [12, 12, 4] }, { c: [17, 7, 1], fill: true }],
  calendar: [{ r: [3.5, 5, 17, 15.5, 3] }, { p: 'M3.5 10h17M8 3v4M16 3v4' }],
  sparkle: [
    {
      p: 'M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
    },
  ],
  grid: [
    { r: [4, 4, 7, 7, 2] },
    { r: [13, 4, 7, 7, 2] },
    { r: [4, 13, 7, 7, 2] },
    { r: [13, 13, 7, 7, 2] },
  ],
  trash: [{ p: 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5' }],
  logout: [{ p: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10' }],
  shield: [{ p: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z' }],
  doc: [{ p: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' }],
  help: [{ c: [12, 12, 8.5] }, { p: 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 16.5v.5' }],
  flag: [{ p: 'M5 21V4M5 4h11l-2 4 2 4H5' }],
  block: [{ c: [12, 12, 8.5] }, { p: 'M6 6l12 12' }],
  globe: [{ c: [12, 12, 8.5] }, { p: 'M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z' }],
  trophy: [{ p: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4' }],
  image: [{ r: [3.5, 4.5, 17, 15, 3] }, { c: [9, 10, 1.8] }, { p: 'M20.5 16l-5-5-9 9' }],
  star: [{ p: 'M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.4 6.9 19.1l1-5.6-4.1-4 5.7-.8z' }],
  chart: [{ p: 'M5 20V11M12 20V5M19 20v-6' }],
  // Categorias (Explorar)
  sushi: [{ e: [12, 13, 8, 4.5] }, { p: 'M5 11c2-4 12-4 14 0M9 10.5c1 1.5 5 1.5 6 0' }],
  pizza: [
    { p: 'M4 6c5-3 11-3 16 0L12 21z' },
    { c: [10, 10, 1.2] },
    { c: [14, 12, 1.2] },
    { c: [12, 15.5, 1] },
  ],
  coffee: [{ p: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3' }],
  egg: [
    {
      p: 'M12 4c5 0 8 3 7.5 7-.4 3 1.5 5-1 7.5-2.5 2.2-5 .5-7 1-3 .6-6.5-1.4-6.5-5 0-2-2-3.5-.5-6C6 5.5 8.5 4 12 4z',
    },
    { c: [12.5, 11.5, 3] },
  ],
  burger: [{ p: 'M4 11a8 6 0 0 1 16 0zM3.5 14h17M4 17h16a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3z' }],
  cloche: [{ p: 'M4 13h16v6H4zM4 16h16M5 13c0-3 3-5 7-5s7 2 7 5M12 8V5' }, { c: [12, 4, 1.2] }],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  /** Preenchimento das formas com traço (aba ativa, coração marcado). */
  fill?: string;
}

export function Icon({ name, size = 20, color = colors.ink, strokeWidth = 2, fill = 'none' }: IconProps) {
  const shapes: Shape[] = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {shapes.map((s, i) => {
        const solid = 'fill' in s && s.fill;
        const common = solid
          ? { fill: color, stroke: 'none' }
          : {
              fill,
              stroke: color,
              strokeWidth,
              strokeLinecap: 'round' as const,
              strokeLinejoin: 'round' as const,
            };
        if ('p' in s) return <Path key={i} d={s.p} {...common} />;
        if ('c' in s) return <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} {...common} />;
        if ('e' in s) return <Ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...common} />;
        return <Rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} {...common} />;
      })}
    </Svg>
  );
}
