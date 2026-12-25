# noma · app (React Native + Expo)

Rede social para bares e restaurantes. Marca bordô `#5d1223`. Idioma da interface: **português do Brasil**.

## Material de design
Tudo em `design/` (veja `design/LEIA-ME.md`):
- `design/screens/app/Nome.png` e `Nome-Dark.png`: referência visual de cada tela (replique o resultado, não o HTML).
- `design/docs/`: roteiro por fases, design system, componentes, telas e fluxos, modo escuro, stories, conquistas, dados.
- `design/tokens/theme.ts`: cores claras e escuras, fontes, raios, receitas de vidro.
- `design/fonte-canvas/`: HTML do protótipo, só para consultar valores exatos (CSS inline). Não copie para o app.

## Stack e convenções
- Expo (SDK atual) + TypeScript + expo-router. Fontes Fraunces (títulos) e Inter (corpo).
- Estilo: StyleSheet + tokens de `src/theme`, sempre via hook `useTheme()` (claro/escuro). Nada de cores soltas nos componentes.
- Liquid Glass via componente único `Glass` (nativo no iOS 26+ quando disponível; fallback `expo-blur` + gradiente).
- Dados atrás de `src/services`, com mocks tipados até existir backend.
- Textos entre colchetes nos PNGs (`[Nome do lugar]`) são dados dinâmicos; quadros "Foto" são imagens reais.

## Regras de produto que não podem ser quebradas
- **Nota = estrela amarela `#F2C94C` + número**, em todo lugar (cards, listas, mapa, stories). O número fica na cor do texto (não bordô). Estrela vazia: `#E6D9D3` (claro) / `#432B30` (escuro).
- Perfil mostra **nº de avaliações e seguidores**, **nunca "seguindo"**.
- **Não há rascunho** de avaliação.
- Estabelecimento tem **somente** os botões Rota e Ligar (abrem apps externos) e o atalho do Instagram, se houver.
- Filtros do mapa: só amigos, aberto agora, preço (slider duplo), nota mínima, categorias.
- Perfil: topo com **uma engrenagem**, sem botão de compartilhar.
- Home: **sem** lista de categorias abaixo da busca e **sem sino de notificações**.
- **Sem notificações** no app (nem tela, nem push, nem preferências).
- **Sem página "Todas as categorias"**.
- **Salvos**: aba *Lugares* é **uma lista única corrida** de todos os lugares salvos (sem filtros, sem agrupar por lista, sem botão de mapa) e aba *Listas*. Salvar um lugar é só marcar/desmarcar o marcador.
- **Configurações**: implemente somente a seção **Aparência** (Claro / Escuro / Automático). Ignore as demais linhas do PNG.

## Como trabalhar
1. Siga `design/docs/00-passo-a-passo.md`, uma fase por vez.
2. Antes de cada tela, abra o PNG (claro e escuro) e o trecho em `03-telas-e-fluxos.md`.
3. Ao terminar a fase, rode o app nos dois temas e compare com os PNGs. Liste as diferenças que restarem.
4. Em dúvida de produto, consulte "Pontos a confirmar" no fim de `03-telas-e-fluxos.md` e pergunte.
