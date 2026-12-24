# 02 · Componentes reutilizáveis

Criar primeiro (Fase 1). Todos recebem tokens de `tokens/theme.ts`.

| Componente | Descrição | Onde aparece |
|---|---|---|
| `Glass` | Superfície de vidro com 4 variantes (light, clear, dark, tint) | em quase tudo |
| `TabBar` | Barra flutuante de vidro-light com 4 abas (**Início, Explorar, Salvos, Perfil**) e botão central **"+"** em tint que abre `Criar-Menu`. Aba ativa em bordô | Home, Explorar, Salvos, Perfil, Busca, Perfil-Amigo |
| `RoundButton` | Botão redondo de vidro 44px (voltar, salvar, compartilhar, engrenagem, fechar). Pode agrupar 2 ícones numa pílula | topo de todas as telas internas |
| `PrimaryButton` | Pílula bordô (tint), texto creme 15/600, ícone opcional | CTAs |
| `Chip` | Pílula; selecionada = tint com texto creme; não selecionada = branco com borda | filtros, categorias, abas |
| `Switch` | Chave bordô (ligada) / cinza (desligada) | filtros, configurações |
| `Stars` | Exibição (parcial) e entrada de nota | avaliações |
| `RatingRows` | 3 linhas Comida / Serviço / Ambiente com estrelas e valor | detalhe da avaliação, story |
| `Avatar` | Foto redonda, com fallback de iniciais; `AvatarStack` com "+N" | "Foi com", seguidores |
| `PlaceCard` | Foto, nome (Fraunces), cozinha · bairro, nota | Home, Explorar, Salvos |
| `ListCard` | Capa em colagem de fotos + título + autor + nº de lugares | Home, Explorar, Perfil, Salvos |
| `ReviewCard` | Avatar, nome, data, estrelas, trecho do texto | feeds, estabelecimento, perfil |
| `AchievementCard` | Carta colecionável ilustrada com nível | Perfil, catálogo (ver `06-conquistas.md`) |
| `Field` | Campo de texto em vidro, label em caixa alta | Acesso, Criar |
| `Sheet` | Bottom sheet de vidro, cantos 30, alça no topo | Filtros, Salvar-Lista, Compartilhar-* |
| `PriceRangeSlider` | Slider de **duas alças** (R$ 0–250+, passo 10) com histograma acima | Explorar-Filtros |
| `EmptyState` | Ilustração/ícone, título, texto, botão | `Vazio-*` |

Observação sobre `PriceRangeSlider`: não existe slider duplo nativo no RN. Implemente com `react-native-gesture-handler` + `react-native-reanimated` (ou uma lib de multi-slider). As barras do histograma dentro da faixa ficam bordô; fora, bege `#E6D9D3`.
