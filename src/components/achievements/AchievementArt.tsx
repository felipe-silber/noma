import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

/**
 * As ilustrações das conquistas.
 *
 * Cada conquista tem uma cena plana sobre uma cor de fundo própria — o mesmo
 * desenho do catálogo de conquistas. Tudo é vetor, num quadro de 345×180
 * (a proporção do topo do card); o tile do perfil recorta o centro.
 *
 * As cores ficam aqui, fora do tema, de propósito: são parte da ilustração e
 * não mudam com o modo escuro, como uma foto não muda.
 */

export const ART_WIDTH = 345;
export const ART_HEIGHT = 180;

const C = {
  cream: '#F6EFE7',
  creamDim: '#E6DACB',
  gold: '#D9A93A',
  red: '#C8493A',
  green: '#93A65C',
  tan: '#C8865A',
  blush: '#E4C9C2',
  pink: '#EBAAA9',
  stem: '#3E4A2A',
};

/** Fundo de cada conquista. */
export const ART_BACKGROUND: Record<string, string> = {
  first_bite: '#5E1224',
  critic: '#7B2138',
  photographer: '#2F4A57',
  pioneer: '#4F5B33',
  streak: '#A9512F',
  explorer: '#4F5B33',
  traveler: '#2F4A57',
  palate: '#3B2A35',
  regular: '#7B2138',
  early_bird: '#A9512F',
  bohemian: '#2A2644',
  boteco: '#5E1224',
  sweet_tooth: '#B8646B',
  gourmet: '#2A2644',
  influencer: '#A9512F',
  full_table: '#4F5B33',
  curator: '#3B2A35',
  veteran: '#5E1224',
};

const FALLBACK_BG = '#5E1224';

/** Estrela de cinco pontas. */
function star(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

/** Tigela vista de lado: meia-lua de baixo, com a comida em cúpula por cima. */
function Bowl({ cx, cy, r, food }: { cx: number; cy: number; r: number; food: string }) {
  return (
    <G>
      <Path
        d={`M${cx - r * 0.72},${cy} A${r * 0.72},${r * 0.42} 0 0 1 ${cx + r * 0.72},${cy} Z`}
        fill={food}
      />
      <Path d={`M${cx - r},${cy} A${r},${r} 0 0 0 ${cx + r},${cy} Z`} fill={C.cream} />
    </G>
  );
}

function Scene({ id, bg }: { id: string; bg: string }) {
  switch (id) {
    case 'first_bite':
      return (
        <G>
          <Circle cx={173} cy={91} r={47} stroke={C.cream} strokeWidth={18} fill="none" />
          <Circle cx={173} cy={91} r={15} fill={C.gold} />
          {/* a mordida */}
          <Circle cx={201} cy={38} r={12} fill={bg} />
          <Circle cx={216} cy={50} r={11} fill={bg} />
        </G>
      );

    case 'critic':
      return (
        <G>
          <G transform="rotate(-8 173 98)">
            <Rect x={125} y={36} width={96} height={124} rx={6} fill={C.cream} />
            {[0, 1, 2, 3, 4].map((i) => (
              <Polygon key={i} points={star(141 + i * 15, 56, 6.5)} fill={C.gold} />
            ))}
            <Rect x={137} y={78} width={66} height={6} rx={3} fill={C.blush} />
            <Rect x={137} y={95} width={70} height={6} rx={3} fill={C.blush} />
            <Rect x={137} y={112} width={58} height={6} rx={3} fill={C.blush} />
            <Rect x={137} y={129} width={40} height={6} rx={3} fill={C.blush} />
          </G>
          {/* lápis */}
          <Line x1={258} y1={66} x2={207} y2={128} stroke={C.gold} strokeWidth={11} strokeLinecap="round" />
        </G>
      );

    case 'photographer':
      return (
        <G>
          <Rect x={146} y={49} width={34} height={18} rx={4} fill={C.cream} />
          <Rect x={114} y={61} width={118} height={80} rx={13} fill={C.cream} />
          <Rect x={202} y={71} width={15} height={8} rx={3} fill={C.gold} />
          <Circle cx={172} cy={102} r={28} fill={C.gold} />
          <Circle cx={172} cy={102} r={18} fill={bg} />
          <Circle cx={165} cy={95} r={5} fill={C.cream} />
        </G>
      );

    case 'pioneer':
      return (
        <G>
          <Line x1={173} y1={34} x2={173} y2={122} stroke={C.cream} strokeWidth={7} strokeLinecap="round" />
          <Polygon points="176,34 222,47 176,60" fill={C.gold} />
          <Circle cx={173} cy={122} r={35} stroke={C.cream} strokeWidth={10} fill="none" />
          <Circle cx={173} cy={122} r={11} fill={C.cream} />
        </G>
      );

    case 'streak': {
      const ring = (cx: number, cy: number, key: string) => (
        <G key={key}>
          <Circle cx={cx} cy={cy} r={14} stroke={C.cream} strokeWidth={5} fill="none" />
          <Circle cx={cx} cy={cy} r={5.5} fill={C.cream} />
        </G>
      );
      return (
        <G>
          {[119, 155, 191, 227].map((x) => ring(x, 82, `t${x}`))}
          {[137, 173].map((x) => ring(x, 123, `b${x}`))}
          <Circle
            cx={209}
            cy={123}
            r={14}
            stroke={C.cream}
            strokeOpacity={0.75}
            strokeWidth={2.5}
            strokeDasharray="2 4.5"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      );
    }

    case 'explorer':
      return (
        <G>
          <Polygon points="102,54 147,42 147,146 102,158" fill={C.cream} />
          <Polygon points="147,42 197,54 197,158 147,146" fill={C.creamDim} />
          <Polygon points="197,54 244,42 244,146 197,158" fill={C.cream} />
          <Path
            d="M117,132 C135,122 150,128 162,118 C176,108 186,116 200,100 C210,88 212,80 216,74"
            stroke={C.green}
            strokeWidth={3.5}
            strokeDasharray="7 6"
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={117} cy={132} r={5} fill={bg} />
          <Path
            d="M219,84 C207,70 199,62 199,52 A20,20 0 1 1 239,52 C239,62 231,70 219,84 Z"
            fill={C.gold}
          />
          <Circle cx={219} cy={52} r={7.5} fill={bg} />
        </G>
      );

    case 'traveler':
      return (
        <G>
          <Rect x={151} y={45} width={42} height={30} rx={8} stroke={C.cream} strokeWidth={7} fill="none" />
          <Rect x={120} y={67} width={105} height={76} rx={12} fill={C.cream} />
          <Rect x={144} y={67} width={9} height={76} fill={C.gold} />
          <Rect x={192} y={67} width={9} height={76} fill={C.gold} />
          <Circle cx={172} cy={99} r={9} fill={C.red} />
          <Rect x={161} y={115} width={23} height={10} rx={2} fill={C.green} />
        </G>
      );

    case 'palate':
      return (
        <G>
          <G transform="rotate(-18 191 46)">
            <Ellipse cx={191} cy={46} rx={20} ry={9} fill={C.green} />
            <Line x1={173} y1={46} x2={208} y2={46} stroke={C.stem} strokeOpacity={0.45} strokeWidth={1.5} />
          </G>
          <Bowl cx={115} cy={113} r={27} food={C.gold} />
          <Bowl cx={230} cy={113} r={27} food={C.green} />
          <Bowl cx={173} cy={123} r={28} food={C.red} />
        </G>
      );

    case 'regular': {
      const awningColors = [C.gold, C.cream, C.gold, C.cream, C.gold];
      return (
        <G>
          <Rect x={120} y={66} width={104} height={82} fill={C.cream} />
          <Rect x={132} y={97} width={18} height={18} rx={3} fill={C.creamDim} />
          <Rect x={196} y={97} width={18} height={18} rx={3} fill={C.creamDim} />
          <Rect x={159} y={104} width={28} height={44} rx={3} fill={ART_BACKGROUND.first_bite} />
          {awningColors.map((color, i) => {
            const x = 112 + i * 24;
            return (
              <Path
                key={i}
                d={`M${x},48 H${x + 24} V66 A12,12 0 0 1 ${x},66 Z`}
                fill={color}
              />
            );
          })}
        </G>
      );
    }

    case 'early_bird':
      return (
        <G>
          {[151, 173, 195].map((x) => (
            <Path
              key={x}
              d={`M${x},58 C${x - 8},50 ${x + 8},44 ${x},36 C${x - 8},28 ${x + 6},22 ${x},16`}
              transform="translate(0 14)"
              stroke={C.gold}
              strokeWidth={4.5}
              strokeLinecap="round"
              fill="none"
            />
          ))}
          <Circle cx={230} cy={48} r={13} fill={C.gold} />
          <Circle cx={218} cy={95} r={13} stroke={C.cream} strokeWidth={7} fill="none" />
          <Path d="M130,78 H214 C214,113 197,132 172,132 C147,132 130,113 130,78 Z" fill={C.cream} />
          <Ellipse cx={173} cy={139} rx={58} ry={6.5} fill={C.cream} />
        </G>
      );

    case 'bohemian':
      return (
        <G>
          {/* lua */}
          <Circle cx={113} cy={57} r={18} fill={C.gold} />
          <Circle cx={122} cy={51} r={15} fill={bg} />
          {/* taça */}
          <Polygon points="133,66 213,66 173,114" fill={C.cream} />
          <Line x1={173} y1={112} x2={173} y2={145} stroke={C.cream} strokeWidth={6} />
          <Rect x={152} y={142} width={42} height={7} rx={3.5} fill={C.cream} />
          {/* palito e azeitona */}
          <Line x1={183} y1={88} x2={205} y2={46} stroke={C.gold} strokeWidth={3.5} strokeLinecap="round" />
          <Circle cx={190} cy={74} r={8} fill={C.green} />
        </G>
      );

    case 'boteco':
      return (
        <G>
          {/* alça */}
          <Rect x={168} y={82} width={32} height={46} rx={10} stroke={C.gold} strokeWidth={10} fill="none" />
          {/* caneca */}
          <Rect x={117} y={68} width={60} height={76} rx={7} fill={C.gold} />
          <Rect x={127} y={82} width={6} height={50} rx={3} fill={C.cream} fillOpacity={0.35} />
          {/* espuma */}
          <Rect x={115} y={58} width={64} height={18} rx={9} fill={C.cream} />
          <Circle cx={130} cy={58} r={13} fill={C.cream} />
          <Circle cx={150} cy={52} r={15} fill={C.cream} />
          <Circle cx={168} cy={59} r={12} fill={C.cream} />
          {/* coxinha */}
          <Path
            d="M231,94 C239,106 250,114 250,127 A19,19 0 0 1 212,127 C212,114 223,106 231,94 Z"
            fill={C.tan}
          />
        </G>
      );

    case 'sweet_tooth':
      return (
        <G>
          <Path d="M210,58 C210,46 214,38 224,32" stroke={C.stem} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          <Path d="M118,88 C118,76 126,70 138,70 H208 C220,70 228,76 228,88 Z" fill={C.pink} />
          <Rect x={118} y={86} width={110} height={54} rx={6} fill={C.cream} />
          <Rect x={118} y={104} width={110} height={8} fill={C.pink} />
          <Circle cx={207} cy={66} r={11} fill={C.red} />
        </G>
      );

    case 'gourmet':
      return (
        <G>
          <Polygon points={star(113, 62, 7)} fill={C.gold} />
          <Polygon points={star(233, 54, 10)} fill={C.gold} />
          <Circle cx={173} cy={64} r={8} fill={C.gold} />
          <Path d="M118,124 A55,55 0 0 1 228,124 Z" fill={C.cream} />
          <Rect x={105} y={124} width={136} height={8} rx={4} fill={C.cream} />
        </G>
      );

    case 'influencer':
      return (
        <G>
          <Rect x={109} y={42} width={126} height={83} rx={22} fill={C.cream} />
          <Polygon points="135,118 135,150 164,118" fill={C.cream} />
          <Path
            d="M172,106 C150,92 140,81 140,67 C140,57 148,50 157,50 C164,50 169,54 172,60 C175,54 180,50 187,50 C196,50 204,57 204,67 C204,81 194,92 172,106 Z"
            fill={C.red}
          />
        </G>
      );

    case 'full_table':
      return (
        <G>
          <Rect x={151} y={30} width={44} height={14} rx={7} fill={C.cream} />
          <Rect x={151} y={140} width={44} height={14} rx={7} fill={C.gold} />
          <Rect x={110} y={72} width={14} height={40} rx={7} fill={C.cream} />
          <Rect x={222} y={72} width={14} height={40} rx={7} fill={C.cream} />
          <Circle cx={173} cy={92} r={37} fill={C.cream} />
          <Circle cx={161} cy={80} r={8} fill={C.creamDim} />
          <Circle cx={185} cy={94} r={8} fill={C.creamDim} />
        </G>
      );

    case 'curator':
      return (
        <G>
          <Rect x={118} y={48} width={84} height={102} rx={6} fill={C.creamDim} transform="rotate(-10 160 99)" />
          <Rect x={138} y={37} width={86} height={106} rx={6} fill={C.cream} />
          <Rect x={153} y={62} width={44} height={6} rx={3} fill={C.blush} />
          <Rect x={153} y={82} width={52} height={6} rx={3} fill={C.blush} />
          <Rect x={153} y={102} width={40} height={6} rx={3} fill={C.blush} />
          <Rect x={153} y={122} width={30} height={6} rx={3} fill={C.blush} />
          <Polygon points="198,37 213,37 213,62 205.5,55 198,62" fill={C.gold} />
        </G>
      );

    case 'veteran':
      return (
        <G>
          <Path
            d="M162,33 H182 V60 C182,70 202,74 202,90 V146 Q202,152 196,152 H148 Q142,152 142,146 V90 C142,74 162,70 162,60 Z"
            fill={C.cream}
          />
          <Rect x={162} y={25} width={20} height={9} rx={2} fill={C.red} />
          <Rect x={142} y={96} width={60} height={34} rx={3} fill={C.gold} />
          <Rect x={157} y={106} width={30} height={4} rx={2} fill={ART_BACKGROUND.veteran} />
          <Rect x={163} y={116} width={18} height={4} rx={2} fill={ART_BACKGROUND.veteran} />
        </G>
      );

    default:
      return (
        <G>
          <Circle cx={173} cy={90} r={40} stroke={C.cream} strokeWidth={10} fill="none" />
          <Polygon points={star(173, 90, 18)} fill={C.gold} />
        </G>
      );
  }
}

interface Props {
  /** O `id` da conquista. */
  id: string;
  /** Recorte da cena: `wide` é o topo do card; `square` é o tile do perfil. */
  variant?: 'wide' | 'square';
  style?: StyleProp<ViewStyle>;
}

export function AchievementArt({ id, variant = 'wide', style }: Props) {
  const bg = ART_BACKGROUND[id] ?? FALLBACK_BG;
  // No quadrado, um recorte de 180×180 em volta do desenho, que sempre mora
  // no meio do quadro.
  const viewBox = variant === 'square' ? '82 0 180 180' : `0 0 ${ART_WIDTH} ${ART_HEIGHT}`;

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      style={[{ backgroundColor: bg }, style]}
    >
      <Rect x={0} y={0} width={ART_WIDTH} height={ART_HEIGHT} fill={bg} />
      <Scene id={id} bg={bg} />
    </Svg>
  );
}
