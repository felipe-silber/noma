/** Cores do handoff (`noma-handoff/tokens/theme.ts`). Arquivo sem dependências
 *  de React Native para os scripts de verificação poderem importá-lo. */
const lightColors = {
  brand: '#5d1223',
  brandLight: '#7a2236',
  brandDark: '#3e0b17',
  ink: '#2a0a12',
  inkSoft: '#4a2a30',
  inkMuted: '#7a5a60',
  inkFaint: '#8a6a70',
  /** Texto corrido de apoio (subtítulos de Acesso, estados vazios). */
  inkBody: '#5a3a40',
  /** Ícone e rótulo das abas inativas. */
  inkTab: '#6a4a50',
  cream: '#FBF8F5',
  white: '#FFFFFF',
  /** Cards e superfícies sólidas sobre o fundo (branco no claro, vinho-escuro no escuro). */
  surface: '#FFFFFF',
  /** Preenchimento bordô: botão, chip selecionado, pino. O texto em cima é `onBrand`/branco. */
  fill: '#5d1223',
  /** Texto e ícone sobre `fill` (igual nos dois temas). */
  onFill: '#FBF8F5',
  black: '#000000',
  sand: '#F7F0EA',
  line: '#E9CFCB',
  lineSoft: '#EADBD3',
  /** Divisor entre linhas de lista (feed, avaliações). */
  divider: '#EFE6E1',
  /** Estrela de nota cheia: igual nos dois temas. */
  star: '#F2C94C',
  starOff: '#E6D9D3',
  mustard: '#E3A33B',
  gold: '#D9A93A',
  bronze: '#C98552',
  silver: '#A9B1B9',
  platinum: '#9FC7C9',
  tomato: '#C2452D',
  olive: '#8BA05A',
  /** Ponto verde do badge "Aberto até". */
  openDot: '#8FD19E',
  /** Fundo suave bordô: pílula "Excelente", ícone de cozinha favorita. */
  brandTint: '#F4E4E6',
  /** Fundo dos quadros de foto enquanto a imagem carrega. */
  photo: '#E8D8D0',
  photoAlt: '#E1CFC6',
  /** Halo atrás da ilustração de estado vazio; marca decorativa em fundo claro. */
  halo: '#F2E4DE',
  haloMark: '#F1E3DD',
  /** Fundo da capa bordô (perfil, acesso) e seus anéis decorativos. */
  brandDeep: '#5a1222',
  brandRing: '#7d2438',
  /** Texto e borda sobre foto / bordô. */
  onPhoto: '#FFFFFF',
  onPhotoMuted: 'rgba(255,255,255,0.88)',
  onPhotoFaint: 'rgba(255,255,255,0.72)',
  scrim: 'rgba(42,10,18,0.42)',
  /** Bordas internas brancas do vidro. */
  glassEdge: 'rgba(255,255,255,0.75)',
  /** Borda tracejada do "Marcar amigos". */
  dashed: '#C9AFA8',
  /** Barra fora da faixa no histograma de preço / estrela vazia. */
  histOff: '#E6D9D3',
  /** Switch desligado. */
  switchOff: '#E9E1DD',
  /** Confirmação ("Disponível", requisito de senha atendido). */
  success: '#2E7D4F',
  /** Texto sobre o bordô do Acesso. */
  onBrandMuted: '#E9CFCB',
  onBrandFaint: '#D9B3B8',
  onBrand: '#F7F0EA',
  google: '#1f1f1f',
  /** Fundo translúcido de chip/campo sobre o fundo da tela. */
  sheetFrom: 'rgba(255,255,255,0.97)',
  sheetTo: 'rgba(251,248,245,0.95)',
  sheetEdge: 'rgba(255,255,255,0.96)',
  glassFill: 'rgba(255,255,255,0.75)',
  glassFillStrong: 'rgba(255,255,255,0.80)',
  glassFillEdge: 'rgba(255,255,255,0.95)',
  /** Card branco translúcido dentro de sheet/vidro. */
  cardGlass: 'rgba(255,255,255,0.8)',
  /** Fundo bordô bem leve dos quadrados de ícone. */
  brandWash: 'rgba(93,18,35,0.08)',
  /** Estrela vazia sobre foto/bordô. */
  starOffOnPhoto: 'rgba(255,255,255,0.35)',
  /** Variação de posição no ranking (▲ subiu / ▼ caiu). */
  rankUp: '#3E7D4F',
  rankDown: '#B0402F',
  /** Painel do pódio do ranking. */
  podium: ['rgba(93,18,35,0.09)', 'rgba(93,18,35,0.02)'] as [string, string],
  /** Divisor vertical do card "Já foram / Salvaram". */
  splitLine: 'rgba(93,18,35,0.10)',
  /** Trilho das barras (comunidade, progresso). */
  track: 'rgba(93,18,35,0.10)',
  /** Fundo translúcido do "Marcar amigos". */
  ghost: 'rgba(255,255,255,0.4)',
};

export type Colors = {
  [K in keyof typeof lightColors]: (typeof lightColors)[K] extends string ? string : (typeof lightColors)[K];
};
export type ColorScheme = 'light' | 'dark';

/**
 * Paleta escura (`noma-implementacao/docs/04-modo-escuro.md`). Só o que muda
 * com o tema aparece aqui; o resto (conquistas, branco sobre foto, bordô da
 * capa do Acesso, mostarda, tomate…) herda da clara.
 */
const darkColors: Colors = {
  ...lightColors,
  brand: '#E9A3B1',
  brandLight: '#8A2A41',
  brandDark: '#6A1A2E',
  fill: '#8A2A41',
  ink: '#F7ECE8',
  inkSoft: '#B79AA0',
  inkMuted: '#B79AA0',
  inkFaint: '#8a6a70',
  inkBody: '#C9AEB3',
  inkTab: '#B79AA0',
  cream: '#16080C',
  surface: '#231117',
  sand: '#1D0D12',
  line: 'rgba(247,236,232,0.10)',
  lineSoft: 'rgba(247,236,232,0.06)',
  divider: 'rgba(247,236,232,0.06)',
  starOff: '#432B30',
  photo: '#442A2F',
  photoAlt: '#3A2328',
  halo: '#2A1419',
  haloMark: '#2A1419',
  brandTint: 'rgba(233,163,177,0.14)',
  brandWash: 'rgba(233,163,177,0.12)',
  scrim: 'rgba(0,0,0,0.6)',
  glassEdge: 'rgba(255,255,255,0.14)',
  dashed: '#5A4046',
  histOff: '#432B30',
  switchOff: '#4A3338',
  success: '#6FCF97',
  rankUp: '#6FCF97',
  rankDown: '#F28B7A',
  podium: ['rgba(233,163,177,0.12)', 'rgba(233,163,177,0.03)'],
  splitLine: 'rgba(247,236,232,0.10)',
  track: 'rgba(233,163,177,0.18)',
  cardGlass: 'rgba(62,30,38,0.38)',
  sheetFrom: 'rgba(40,20,27,0.90)',
  sheetTo: 'rgba(30,14,20,0.88)',
  sheetEdge: 'rgba(255,255,255,0.14)',
  glassFill: 'rgba(255,255,255,0.07)',
  glassFillStrong: 'rgba(255,255,255,0.08)',
  glassFillEdge: 'rgba(255,255,255,0.14)',
  ghost: 'rgba(255,255,255,0.05)',
};

export const palettes: Record<ColorScheme, Colors> = { light: lightColors, dark: darkColors };

let activeScheme: ColorScheme = 'light';

export function setActiveColorScheme(scheme: ColorScheme): void {
  activeScheme = scheme;
}

export function getActiveColorScheme(): ColorScheme {
  return activeScheme;
}

/**
 * Cores do esquema ativo, lidas no momento do acesso. Dentro de `styled()` ou
 * de um render, refletem o tema corrente (a árvore é remontada na troca).
 * Em constantes de módulo ficariam congeladas no tema do import — evite.
 */
export const colors: Colors = new Proxy({} as Colors, {
  get: (_t, prop: string) => (palettes[activeScheme] as unknown as Record<string, unknown>)[prop],
  ownKeys: () => Reflect.ownKeys(lightColors),
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
});
