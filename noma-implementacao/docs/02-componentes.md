# 02 · Componentes reutilizáveis

Criar na Fase 1. Todos leem cores de `useTheme()` (claro/escuro) e medidas de `tokens/theme.ts`.

| Componente | Descrição | Onde aparece |
|---|---|---|
| `Glass` | Superfície de vidro com 4 variantes (light, clear, dark, tint) | quase tudo |
| `TabBar` | Barra flutuante de vidro com 4 abas (**Início, Explorar, Salvos, Perfil**) e botão central **"+"** (tint) que abre `Criar-Menu`. Aba ativa com pílula destacada e ícone preenchido | telas principais |
| `RoundButton` | Botão redondo de vidro 44px (voltar, busca, compartilhar, engrenagem, fechar) | topo das telas |
| `PrimaryButton` | Pílula tint, texto creme 15/600, ícone opcional | CTAs |
| `Chip` | Pílula; selecionada = tint; não selecionada = vidro light | filtros, categorias, abas |
| `SegmentedTabs` | Duas ou três abas numa pílula de vidro; ativa em tint | Salvos (Lugares/Listas), Configurações (Aparência) |
| `Switch` | Chave bordô (ligada) / cinza (desligada) | filtros |
| `Stars` | Fileira de 5 estrelas amarelas: exibição parcial e entrada | avaliações |
| `RatingBadge` | `★` amarela + número em `ink`; variante sobre foto (pílula `glass-dark`, número branco) | cards, linhas, mapa, stories |
| `RatingRows` | 3 linhas Comida / Serviço / Ambiente | detalhe da avaliação, story |
| `Avatar` / `AvatarStack` | Foto redonda com fallback de iniciais; pilha com "+N" | "Foi com", amigos que salvaram |
| `PlaceCard` | Foto quadrada, marcador, `RatingBadge` sobre a foto, nome (Inter 600), cozinha · bairro | Home, Explorar, Categoria |
| `PlaceRow` | Linha: foto 84×84 (raio 20), nome, cozinha · bairro, `RatingBadge`, marcador à direita | **Salvos › Lugares**, favoritos |
| `ListCard` | Capa em colagem + título + autor + nº de lugares; selo "Ranqueada" | Home, Explorar, Perfil, Salvos |
| `ReviewCard` | Avatar, nome, data, estrelas, trecho do texto | feeds, estabelecimento, perfil |
| `AchievementCard` | Carta colecionável ilustrada com nível | Perfil, catálogo |
| `Field` | Campo em vidro, label em caixa alta | Acesso, Criar |
| `Sheet` | Bottom sheet de vidro, cantos 30, alça no topo | Filtros, Salvar-Lista, Compartilhar-* |
| `PriceRangeSlider` | Slider de **duas alças** (R$ 0–250+, passo 10) com histograma | Explorar-Filtros |
| `EmptyState` | Ícone/ilustração, título, texto, botão | `Vazio-*` |

`PriceRangeSlider`: não existe slider duplo nativo no RN. Use `react-native-gesture-handler` + `react-native-reanimated` (ou lib de multi-slider). Barras do histograma dentro da faixa em `brand`; fora, `starOff`.
