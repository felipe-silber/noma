# Noma — Design System v1.0

**Status:** especificação inicial para validação e implementação. **Plataforma-alvo:** iOS/Android via React Native + Expo. **Idiomas:** PT-BR; textos preparados para internacionalização. **Temas:** Light e Dark, com paridade funcional.

## 1. Princípios de produto e linguagem visual

- **Social primeiro:** as recomendações e avaliações dos amigos têm distinção visual clara em relação às notas gerais da comunidade.
- **Fotografia protagoniza:** os estabelecimentos e categorias usam fotos reais como referência, com tratamento para leitura do texto sobre imagem.
- **Elegância sem excesso:** pouco ornamento, hierarquia tipográfica forte, densidade controlada e poucas cores de destaque.
- **Mapa imersivo:** visualização mapa/lista consistente, seleção de pin abre card ancorado no rodapé, filtros em bottom sheet.
- **Acessibilidade e consistência:** contraste, áreas de toque, estados e feedback não dependem exclusivamente da cor.

## 2. Marca

- **Nome editorial:** `noma`, em caixa baixa, com personalidade serifada.
- **Cor de assinatura:** bordô `#5D1223`.
- **Conceito do símbolo:** prato circular com garfo e faca; versão apenas do símbolo para app icon, splash e microassinatura.
- **Variantes:** bordô sobre creme; branco sobre bordô; branco sobre fundo escuro; monocromática em 1 cor.
- **Proteção:** área livre mínima correspondente à altura aproximada do “o” em torno da marca. Não esticar, inclinar, contornar ou aplicar sombras pesadas.
- **Observação:** a arte da prancha é uma referência conceitual; a marca vetorial definitiva e suas proporções devem ser finalizadas antes da exportação.

## 3. Tipografia

**Famílias propostas:** Fraunces para títulos editoriais, logo e nomes de restaurantes; Inter para UI, leitura longa, botões e dados. Distribuir apenas por licenças oficiais; não incorporar arquivos de fonte nesta entrega.

| Token | Família | Peso | Tamanho / altura de linha | Uso |
| --- | --- | --- | --- | --- |
| `display` | Fraunces | 600 | 36/42 | Cabeçalhos promocionais |
| `h1` | Fraunces | 600 | 30/36 | Título de tela principal |
| `h2` | Fraunces | 600 | 24/30 | Seção principal, detalhe |
| `h3` | Fraunces | 600 | 20/26 | Título de seção |
| `cardTitle` | Fraunces | 600 | 18/24 | Restaurante, lista |
| `bodyLg` | Inter | 400 | 16/24 | Descrição principal |
| `body` | Inter | 400 | 14/21 | Listas, cards, informação |
| `bodyMedium` | Inter | 600 | 14/21 | Ênfase na UI |
| `caption` | Inter | 400 | 12/17 | Metadados, tempo, distância |
| `micro` | Inter | 500 | 11/15 | Contadores, labels compactos |
| `button` | Inter | 600 | 15/20 | CTA primário |
| `tab` | Inter | 500 | 12/16 | Navegação inferior |

- Escalar fontes com preferências de acessibilidade; jamais truncar dados importantes sem alternativa de expansão.
- Evitar Fraunces em controles de alta densidade e números tabulares. Notas e distâncias devem usar algarismos tabulares quando suportados.
- Textos sobre fotografia exigem gradiente inferior e contraste efetivo de pelo menos 4,5:1 para corpo de texto.

## 4. Primitivos de cor

| Nome | HEX | Uso sugerido |
| --- | --- | --- |
| `wine.900` | `#390B17` | Fundo de marca muito escuro |
| `wine.800` | `#5D1223` | Marca principal, CTA, seleção |
| `wine.700` | `#7B1830` | Ênfase alternativa |
| `wine.600` | `#95243F` | Interação no escuro |
| `wine.100` | `#F4DCE2` | Acento sutil em claro |
| `cream.50` | `#FFFDFC` | Superfície mais clara |
| `cream.100` | `#FBF5F1` | Fundo claro |
| `cream.200` | `#F2E8E2` | Superfície clara secundária |
| `ink.950` | `#140D0F` | Fundo escuro |
| `ink.900` | `#1D1316` | Superfície escura |
| `ink.800` | `#2B2024` | Superfície elevada escura |
| `neutral.600` | `#70666A` | Texto secundário claro |
| `neutral.400` | `#B4A7AB` | Texto secundário escuro |
| `white` | `#FFFFFF` | Texto sobre imagem |
| `success` | `#247A54` | Confirmação |
| `warning` | `#B37421` | Atenção |
| `error` | `#C43F4C` | Erro |
| `info` | `#3367A8` | Informação |

### 4.1 Tokens semânticos

| Token | Light | Dark |
| --- | --- | --- |
| `bg.canvas` | `#FBF5F1` | `#140D0F` |
| `bg.surface` | `#FFFDFC` | `#1D1316` |
| `bg.surfaceAlt` | `#F2E8E2` | `#2B2024` |
| `text.primary` | `#24171B` | `#FFF8F5` |
| `text.secondary` | `#70666A` | `#C5B9BD` |
| `text.muted` | `#817479` | `#AA9BA0` |
| `text.onAccent` | `#FFFFFF` | `#FFFFFF` |
| `accent.primary` | `#5D1223` | `#A93956` |
| `accent.strong` | `#5D1223` | `#7B1830` |
| `accent.subtle` | `#F4DCE2` | `#45232C` |
| `border.subtle` | `#E8DBD7` | `#3A2B30` |
| `icon.primary` | `#5D1223` | `#F0B2C0` |
| `overlay.scrim` | `#140D0F99` | `#00000099` |
| `glass.base` | `#FFFDFCDE` | `#302328D9` |

**Regra de contraste:** validar pares reais de texto e fundo em WCAG 2.2 AA, e elevar a cor de texto/acento quando necessário. Não assumir que todos os pares da tabela serão aprovados automaticamente.

## 5. Layout e métricas

- Unidade-base: 4 dp/pt. Tokens de espaço: `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Margem horizontal da tela: 20 pt; cards densos: 12–16 pt internos; distância entre blocos: 16–24 pt.
- Raio: `xs=8`, `sm=12`, `md=16`, `lg=20`, `xl=24`, `sheet=28`, `pill=999` pt.
- Botão normal: 48–52 pt de altura. Área de toque mínima 44×44 pt em iOS; visar 48×48 dp em Android.
- Barra inferior flutuante: 68–76 pt de conteúdo, respeitando safe areas; botão `+` circular de 52–56 pt.
- Cards de categoria em duas colunas, aspecto aproximado 1,2:1 e altura adaptável; títulos no rodapé sobre gradiente.
- Cards de resultados de lista: imagem quadrada de 112–128 pt, dados à direita, bookmark acessível.
- Cards do feed: imagem horizontal e comentário até 2 linhas; presença ou ausência de comentário não cria espaços vazios.
- Usar medidas responsivas e escalonamento tipográfico, nunca dimensionamento rígido baseado apenas no iPhone de referência.

## 6. Ícones

**Biblioteca sugerida:** Lucide, em estilo outline, stroke visual ~1,75–2 pt; tamanhos `16, 20, 24, 28` pt. O uso de ícones preenchidos fica reservado ao estado ativo quando melhora a leitura.

| Intenção | Ícone sugerido |
| --- | --- |
| Início | `house` |
| Explorar/buscar | `search` |
| Adicionar | `plus` |
| Salvos | `bookmark` |
| Perfil | `user-round` |
| Lista | `list` |
| Mapa | `map` |
| Localização | `map-pin` |
| Filtros | `sliders-horizontal` |
| Amigos | `users-round` |
| Avaliar | `star`, `pencil` |
| Curtir | `heart` |
| Compartilhar | `share` |
| Voltar | `arrow-left` |
| Fechar | `x` |
| Mais opções | `ellipsis` |
| Rotas | `navigation` |
| Horário | `clock` |
| Preço | `wallet` |
| Restaurantes | `utensils` |
| Bares | `martini` |
| Cafés | `coffee` |

- Nunca usar emojis como substitutos permanentes de ícones. As categorias fotográficas exibem apenas foto e título, sem ícone nem contador.
- Estados selecionados: bordô + preenchimento/indicador de seleção; não depender apenas de cor.

## 7. Componentes — catálogo mínimo

| Componente | Variantes e estados | Regras |
| --- | --- | --- |
| `NomaButton` | primary, secondary, tertiary, destructive; default, pressed, disabled, loading | CTA único dominante por área; altura 48–52 |
| `NomaIconButton` | filled, glass, quiet; active/inactive | Back, filtro, salvar, compartilhar; alvo >=44 |
| `NomaSearchBar` | idle, focused, typing, results, empty | Apenas lupa; **sem microfone** |
| `NomaSegmentedControl` | lista/mapa, tabs de ranking; selected/unselected | **Mesmo toggle Lista/Mapa em todas as telas** |
| `NomaFilterChip` | default, selected, disabled | Bordô selecionado; rótulos curtos |
| `NomaBottomSheet` | collapsed, medium, expanded | Filtros abrem ancorados no rodapé em ~55–60%; expandem até ~90%; CTA fixo |
| `NomaCategoryCard` | default, pressed | Apenas foto + título; sem seção “Mais categorias” |
| `NomaVenueListCard` | default, saved, loading | Foto, nome, bairro, distância, nota geral e amigos avaliaram |
| `NomaMapPin` | default, selected, clustered | Pino selecionado cresce, recebe halo e abre sheet |
| `NomaSelectedVenueSheet` | idle, selected | Card no rodapé, foto, nome, categoria, bairro, distância e **somente “Ver detalhes”** |
| `NomaRatingBadge` | individual, community, friends-summary | Nota individual apenas em post; média comunitária separada em descoberta |
| `NomaFriendActivityCard` | review, list | Avatar, ação, nota individual, comentário até 2 linhas, foto, curtir, salvar; **sem comentários** |
| `NomaHighlightCard` | carousel, full-list | Fotografia + título, categoria, amigos que avaliaram |
| `NomaTrendingListCard` | default, saved | Foto, título, criador, lugares, salvos |
| `NomaRankingRow` | position 1–3, 4+ | Amigos/comunidade; ordenar visitas pelo número de usuários distintos |
| `NomaVenueHero` | light/dark | Foto, título, categoria, local, nota geral, avatar de amigos |
| `NomaTabs` | Sobre, Avaliações, Fotos | Indicador bordô; estado ativo claro |
| `NomaNavBar` | 5 destinos | Início, Explorar, +, Salvos, Perfil; glass sutil |
| `NomaToast` | success, error, info | Feedback curto, sem cobrir CTA |
| `NomaSkeleton` | card, photo, text, row | Mesmo layout do conteúdo final |
| `NomaEmptyState` | no results, no friends, no saved | Texto direto + ação clara |
| `NomaDialog` | confirm, destructive | Usar com parcimônia; preferir bottom sheet para escolhas extensas |

## 8. Estados e regras de interação

- Para botões, inputs, chips, cards, abas e ícones: especificar `default`, `pressed`, `focused`, `disabled`, `loading`, `error` quando aplicável.
- Interações: resposta visual imediata, haptic leve para seleção de pin e alternância, feedback de salvar/curtir, animações discretas 150–250 ms (respeitar Reduce Motion).
- Busca: ao tocar, mostrar teclado e resultados; preservar categoria ativa e filtros; estado sem resultados com opção de limpar filtros.
- Mapa: pin selecionado tem halo e elevação visual; card fixo sobre a borda inferior, respeitando safe area. Alternar para Lista preserva seleção e filtros quando possível.
- Filtros: medium sheet em aproximadamente 55–60% da altura útil, parte inferior alinhada à borda inferior da tela e botão Aplicar fixo; nunca modal central.
- Rating: a nota individual é do autor do post, e **não** a média do restaurante. A média geral só aparece em contextos de descoberta ou detalhe, rotulada de forma inequívoca.
- Feed social: filtros `Tudo`, `Avaliações`, `Listas`; **não incluir Visitas** como filtro nem affordance de comentários.
- Stories no estilo Instagram: **não implementar na Home**. Exportação de cards para stories externos pode existir como ação separada.
- Lista/mapa: mesmo segmented control, proporção, radii e ícones em Explorar e Resultados por categoria.

## 9. Regras por fluxo

### Home
1. Destaques da semana; 2. Atividade dos amigos compacta; 3. Próximos a você; 4. Lugares mais visitados; 5. Listas em alta. Sem stories.

### Explorar
- Entrada padrão em mapa/lista, busca superior sem microfone, filtros flutuantes, categorias fotográficas.
- Categoria selecionada -> resultados filtrados. Ex.: Japoneses: foto, nome, bairro, distância, nota da comunidade, quantos amigos avaliaram, bookmark.
- Pin selecionado -> bottom card minimalista com foto, nome, categoria/bairro, distância, botão “Ver detalhes”. Sem Ligar, Rotas ou Compartilhar nesse cartão.
- Filtros abrem bottom sheet de 55–60%; podem incluir categoria, culinária, preço, distância, nota e “avaliado por amigos”.

### Restaurante
- Hero fotográfico; título, bairro/distância, nota da comunidade e amigos avaliaram; CTA Avaliar e Salvar; tabs Sobre/Avaliações/Fotos; avaliações dos amigos acima dos dados operacionais; endereço, horário, faixa de preço e rotas.

### Atividade dos amigos
- Feed compacto com fotos, nome/avatar, nota do amigo, texto em até 2 linhas, curtidas e salvar; sem comentários; sem filtro Visitas.

### Rankings e listas
- Lugares mais visitados: dois modos Amigos/Comunidade, ambos ordenados por visitantes distintos, não por nota; mostrar notas como metadado opcional na comunidade.
- Listas em alta: `Em alta`, `Mais salvas`, `Recentes`; título, imagem, autor, número de locais, popularidade e botão salvar.

## 10. Padrões de fotografia e conteúdo

- Fotografias editorial-gastronômicas: cores reais, luz acolhedora, pratos e ambientes reconhecíveis; evitar stock sem relação com o lugar real na produção.
- Em cards sobre foto, aplicar gradiente de sombra **localizado no rodapé**, sem deixar toda a imagem excessivamente escura.
- Hierarquia: nome > contexto (categoria/bairro) > distância > engajamento social > informações secundárias.
- Placeholder em caso de foto indisponível: visual tipográfico neutro com nome e categoria; na experiência de produção, priorizar aquisição de foto autorizada do estabelecimento.
- Estados numéricos: `4,8` em PT-BR; distância `1,2 km` ou `850 m`; preços `R$ 80–120` com origem e atualização contextualizadas.
- Dados e estabelecimentos nas maquetes são ilustrativos; não tomar como informação real.

## 11. Acessibilidade e internacionalização

- Alvos interativos mínimos, leitura dinâmica, VoiceOver/TalkBack, labels para botões sem texto, foco visível e navegação coerente.
- Aumentos de texto não podem bloquear CTA ou ocultar o conteúdo; sheets devem rolar corretamente com teclado aberto.
- Não usar apenas cor para diferenciação de amigos versus comunidade: combinar ícone e texto.
- Contraste normal de texto alvo >= 4,5:1 e UI gráficos/ícones relevantes >= 3:1; validar sobre fotos no render real.
- Respeitar Reduce Motion e preferências de tema do sistema, com opção explícita `Sistema / Claro / Escuro`.

## 12. Motion e elevação

| Token | Valor inicial | Uso |
| --- | --- | --- |
| `motion.fast` | 150 ms | press/selection |
| `motion.normal` | 220 ms | chips, tabs, cards |
| `motion.sheet` | 300 ms | bottom sheet |
| `motion.spring` | spring discreta | pino selecionado, toggle |
| `shadow.card.light` | y=4 blur=16 opacity=.08 | card claro |
| `shadow.card.dark` | y=4 blur=18 opacity=.20 | card escuro, apenas onde necessário |
| `shadow.floating` | y=8 blur=24 opacity=.16 | navbar e bottom sheet |

As sombras são orientativas: ajustar ao mecanismo de sombras suportado por cada plataforma; superfícies escuras se distinguem também por borda e diferença de luminosidade.

## 13. Kit de implementação — convenções

```text
src/design-system/
  tokens/colors.ts
  tokens/typography.ts
  tokens/spacing.ts
  tokens/radii.ts
  tokens/motion.ts
  themes/light.ts
  themes/dark.ts
  components/Button/
  components/SearchBar/
  components/SegmentedControl/
  components/FilterChip/
  components/BottomSheet/
  components/CategoryCard/
  components/VenueCard/
  components/FriendActivityCard/
  components/RatingBadge/
  components/BottomNav/
  components/EmptyState/
  components/Skeleton/
```

Nomes de tokens são contratos estáveis; não inserir cores HEX diretamente em componentes. Manter `semantic colors` como único ponto de alternância Light/Dark. Exportar arte final em SVG e PNG por densidade, sem conter arquivos de fontes neste material.

## 14. Checklist de aprovação

- [ ] Logo vetorial final e app icon aprovados.
- [ ] Contraste de cada par de tokens validado nos dispositivos reais.
- [ ] Fraunces/Inter e licença/verificação de importação em Expo.
- [ ] Estados default/pressed/disabled/loading definidos no Storybook/catálogo de componentes.
- [ ] Responsividade em iPhone menor, iPhone grande e Android.
- [ ] Bottom sheets respeitando safe area, teclado e rolagem.
- [ ] Sem stories na Home; sem microfone na busca; sem comentários no feed.
- [ ] Toggle Lista/Mapa padronizado.
- [ ] Indicadores sociais e médias não confundidos em nenhuma tela.
- [ ] Verificação de acessibilidade e implementação visual comparada com as telas aprovadas.
