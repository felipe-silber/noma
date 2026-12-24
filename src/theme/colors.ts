/** Cores do handoff (`noma-handoff/tokens/theme.ts`). Arquivo sem dependências
 *  de React Native para os scripts de verificação poderem importá-lo. */
export const colors = {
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
  black: '#000000',
  sand: '#F7F0EA',
  line: '#E9CFCB',
  lineSoft: '#EADBD3',
  /** Divisor entre linhas de lista (feed, avaliações). */
  divider: '#EFE6E1',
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
  podium: ['rgba(93,18,35,0.09)', 'rgba(93,18,35,0.02)'] as readonly [string, string],
  /** Divisor vertical do card "Já foram / Salvaram". */
  splitLine: 'rgba(93,18,35,0.10)',
  /** Trilho das barras (comunidade, progresso). */
  track: 'rgba(93,18,35,0.10)',
  /** Fundo translúcido do "Marcar amigos". */
  ghost: 'rgba(255,255,255,0.4)',
} as const;
