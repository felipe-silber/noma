# noma · app (React Native + Expo)

Rede social para bares e restaurantes. Marca bordô `#5d1223`. Idioma da interface: **português do Brasil**.

## Material de design
Tudo em `design/` (veja `design/README.md`):
- `design/screens/**` PNGs de referência de cada tela (referência visual: **replique o resultado**, não o HTML).
- `design/docs/` design system, componentes, telas e fluxos, fases, stories, conquistas, modelo de dados.
- `design/tokens/theme.ts` cores, fontes, raios, receitas de vidro.
- `design/fonte-canvas/` HTML original do protótipo: só para consultar valores exatos (CSS inline). Não copie para o app.

## Stack e convenções
- Expo (SDK atual) + TypeScript + expo-router. Fontes Fraunces (títulos) e Inter (corpo).
- Estilo: StyleSheet + tokens de `src/theme`. Nada de cores ou tamanhos soltos nos componentes.
- Liquid Glass via componente único `Glass` (nativo no iOS 26+ quando disponível; fallback `expo-blur` + gradiente).
- Dados atrás de `src/services`, com mocks tipados até existir backend.
- Textos entre colchetes nos PNGs (`[Nome do lugar]`) são dados dinâmicos; quadros "Foto" são imagens reais.

## Regras de produto que não podem ser quebradas
- Perfil mostra **nº de avaliações e seguidores**, **nunca "seguindo"**.
- Notas são por **estrelas** (parciais na exibição). **Não há rascunho** de avaliação.
- Estabelecimento tem **somente** os botões Rota e Ligar.
- Filtros do mapa: só amigos, aberto agora, preço (slider duplo), nota mínima, categorias.
- Perfil: topo com **uma engrenagem**, sem botão de compartilhar.
- Home: **sem** lista de categorias abaixo da busca.

## Como trabalhar
1. Siga `design/docs/04-fases-de-implementacao.md`, uma fase por vez.
2. Antes de cada tela, abra o PNG correspondente e o trecho em `03-telas-e-fluxos.md`.
3. Ao terminar, rode o app e compare com o PNG. Liste as diferenças que restarem.
4. Em dúvida de produto, consulte "Pontos a confirmar" no fim de `03-telas-e-fluxos.md` e pergunte.
