/**
 * Contrato dos tokens semânticos — Design System v1, §4.1.
 *
 * Os nomes aqui são contratos estáveis (§13): componentes dependem deles, e
 * renomear um token é uma mudança que atravessa o app. Trocar o *valor* de um
 * token é barato; trocar o nome não é.
 *
 * Este é o único ponto de alternância entre claro e escuro. Um componente que
 * precisa saber qual tema está ativo para escolher uma cor é um componente com
 * um token faltando.
 */
export interface Theme {
  /** `'light' | 'dark'` — só para decisões que não são de cor (tint do blur,
   *  barra de status, keyboardAppearance). Nunca para escolher uma cor. */
  scheme: 'light' | 'dark';

  bg: {
    /** Fundo da tela. */
    canvas: string;
    /** Cards, linhas de lista, folhas de conteúdo. */
    surface: string;
    /** Superfície secundária: campos, chips inativos, trilhos. */
    surfaceAlt: string;
  };

  text: {
    primary: string;
    secondary: string;
    muted: string;
    /** Sobre `accent.primary` e sobre fotografia. */
    onAccent: string;
  };

  /**
   * Bordô, nos dois papéis que ele cumpre.
   *
   * O §4.1 traz um `accent.primary` só, mas o acento é usado de duas formas
   * incompatíveis: como *preenchimento* (fundo de botão, com texto branco em
   * cima) e como *tinta* (link, rótulo de aba ativa, régua de seção — acento
   * desenhado sobre o canvas). No claro o mesmo bordô serve aos dois. No
   * escuro não existe tom que sirva: o que dá contraste para o branco em cima
   * é escuro demais para ser lido sobre a tinta, e vice-versa.
   *
   * Separar os dois é o que faz o tema escuro passar em AA sem perder o
   * bordô. Usar `fill` como cor de texto é o erro que esta divisão existe
   * para impedir.
   */
  accent: {
    /** Fundo de CTA, chip selecionado, pino de mapa. `text.onAccent` em cima. */
    fill: string;
    /** Acento como texto ou ícone sobre canvas/surface: link, aba ativa. */
    ink: string;
    /** Ênfase mais densa: fundo de marca, estado pressionado de `fill`. */
    strong: string;
    /** Fundo de destaque suave: badge, chip discreto. `ink` em cima. */
    subtle: string;
    /** Realce sobre `fill` — o contador dentro de um chip selecionado. */
    onFillSubtle: string;
  };

  border: {
    subtle: string;
    /** Borda de contorno visível — foco, campo em erro, divisor forte. */
    strong: string;
  };

  icon: {
    primary: string;
  };

  overlay: {
    /** Véu sobre a tela quando há folha ou diálogo em cima. */
    scrim: string;
    /** Gradiente no rodapé de foto, do transparente ao opaco (§10).
     *  Três paradas: o meio evita a banda dura que duas produzem. */
    photoGradient: readonly [string, string, string];
  };

  /**
   * Texto e peças desenhados SOBRE fotografia.
   *
   * Existe porque sobre foto nada do resto do tema serve: `text.secondary` é
   * um cinza que some na imagem, e `bg.surface` é creme opaco. Sem estes
   * tokens cada card inventa o seu branco — foi o que aconteceu, e havia três
   * opacidades diferentes para "branco de apoio sobre foto".
   *
   * Os valores assumem que há véu por baixo (`PhotoScrim`). Texto sobre foto
   * crua não passa em contraste por mais branco que seja.
   */
  onPhoto: {
    /** Título e dados principais. Branco cheio. */
    text: string;
    /** Categoria, local, contagem — apoio sem virar segundo nível ilegível. */
    textMuted: string;
    /** Fundo de cartucho sobre foto: badge de nota, grupo de amigos. */
    veil: string;
    /** Fundo do visor em tela cheia. Quase opaco: a foto é o conteúdo. */
    viewer: string;
    /**
     * Cor do escurecimento uniforme da foto (`PhotoScrim dim`). Tinta da
     * marca e não preto puro: preto sobre foto quente acinzenta a imagem.
     */
    dimBase: string;
  };

  /**
   * Vidro. A regra do redesign é que o chrome flutue sobre o conteúdo, e é
   * aqui que ela se materializa — uma receita só, consumida por `GlassSurface`.
   */
  glass: {
    /** Camada de cor sobre o blur. O blur sozinho fica cinza e sujo. */
    base: string;
    /** Borda especular de 1px — o que dá a leitura de "placa de vidro". */
    border: string;
    /** `intensity` e `tint` do BlurView do expo-blur. */
    intensity: number;
    tint: 'light' | 'dark';
  };

  status: {
    success: string;
    warning: string;
    error: string;
    info: string;
  };

  /** Avaliação. `fill` é a estrela cheia; `track`, a vazia. */
  rating: {
    fill: string;
    track: string;
  };
}
