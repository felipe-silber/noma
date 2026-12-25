# 00 · Passo a passo de implementação

Peça **uma fase por vez** ao Claude Code. Ao fim de cada fase: rode o app (iOS e Android), nos temas claro e escuro, compare com os PNGs de `design/screens/app/` e só então avance. Todos os prompts assumem que `CLAUDE.md` e `design/` já estão no projeto.

Ordem pensada para que cada fase deixe o app **navegável**: primeiro a base e o tema, depois o fluxo de entrada, depois o núcleo (Home, Explorar, Estabelecimento, Salvos), e só então criação, perfil e extras.

---

## Fase 0 · Base do projeto e tema
**Objetivo:** projeto Expo rodando com fontes, tema claro/escuro e navegação vazia.

Passos:
1. `npx create-expo-app noma --template` (TypeScript) e instale: `expo-router expo-blur expo-linear-gradient expo-font expo-splash-screen react-native-svg react-native-gesture-handler react-native-reanimated @expo-google-fonts/fraunces @expo-google-fonts/inter expo-image expo-image-picker expo-secure-store`.
2. Copie `design/tokens/theme.ts` para `src/theme/theme.ts`.
3. Crie `src/theme/ThemeProvider.tsx` e `useTheme()` (ver `04-modo-escuro.md`).
4. Estrutura: `app/(auth)/`, `app/(tabs)/`, `app/_layout.tsx`, `src/components`, `src/services`, `src/theme`, `src/mocks`.
5. Carregue as fontes em `_layout.tsx` com `useFonts` e mantenha a splash até terminar.

> **Prompt:** Leia `CLAUDE.md`, `design/docs/01-design-system.md` e `design/docs/04-modo-escuro.md`. Execute a Fase 0 de `design/docs/00-passo-a-passo.md`.

**Pronto quando:** o app abre, mostra fundo creme (ou escuro, conforme o sistema), texto em Fraunces e Inter, e as pastas de rota existem.

## Fase 1 · Componentes base
**Objetivo:** biblioteca de componentes que todas as telas usam.

Implemente (ver `02-componentes.md`): `Glass`, `TabBar`, `RoundButton`, `PrimaryButton`, `Chip`, `Switch`, `Stars` + `RatingBadge` (estrela amarela + número), `Field`, `Sheet`, `Avatar`/`AvatarStack`, `EmptyState`, `PlaceCard`, `PlaceRow`, `ListCard`, `ReviewCard`. Crie `app/playground.tsx` mostrando todos, em claro e escuro.

> **Prompt:** Leia `design/docs/02-componentes.md`. Implemente os componentes da Fase 1 com `useTheme()`, uma tela de playground, e compare com `design/screens/app/`.

**Pronto quando:** o playground bate com os PNGs nos dois temas; `RatingBadge` usa estrela `#F2C94C` e número na cor do texto.

## Fase 2 · Acesso (7 telas)
Telas: `Acesso-Entrada`, `Acesso-Login-Email`, `Acesso-Esqueci-Senha`, `Acesso-Cadastro-1/2/3`, `Acesso-Pronto`.
- Login por e-mail, "Continuar com Apple/Google" (botões prontos; integração depois), cadastro em 3 passos com validação.
- `Termos de uso` e `Política de privacidade` aparecem só como texto no cadastro/entrada: **não há páginas**. Deixe o texto sem link por enquanto (ou abra uma URL externa quando existir).
- Serviço abstrato `src/services/auth.ts` com mock. Pergunte qual backend usar antes de integrar.

> **Prompt:** Implemente as 7 telas `Acesso-*` (PNGs em `design/screens/app/`), fluxo conforme `03-telas-e-fluxos.md`. Use `src/services/auth.ts` com mock.

**Pronto quando:** dá para entrar, criar conta fictícia e chegar na Home; logado, o app abre direto nas abas.

## Fase 3 · Núcleo de leitura
Telas: `Home`, `Busca`, `Estabelecimento`, `Estabelecimento-Avaliacoes`, `Estabelecimento-Amigos`, `Avaliacao-Detalhe`, `Lista-Detalhe`, `Salvos`, `Vazio-Salvos`, `Vazio-Busca`, `Vazio-Lista`, `Vazio-Avaliacoes`.
- `Salvos` segue a regra do `CLAUDE.md`: aba **Lugares** com lista única corrida (ordenada do salvo mais recente), aba **Listas** com "Suas listas" e "Listas que você salvou". Marcador da linha remove o lugar.
- `Estabelecimento`: Rota e Ligar abrem Maps/telefone (`Linking`); botão Instagram abre o app/URL. Abas/links "Já foram" e "Salvaram" levam a `Estabelecimento-Amigos`.
- Home: sem sino, sem categorias.

> **Prompt:** Implemente as telas da Fase 3 com dados mock tipados (`design/docs/07-modelo-de-dados.md`) atrás de `src/services`. Inclua os estados vazios correspondentes.

**Pronto quando:** Home → Estabelecimento → Avaliação → voltar funciona; salvar/remover um lugar atualiza `Salvos` na hora.

## Fase 4 · Explorar, mapa e filtros
Telas: `Explorar`, `Explorar-Mapa`, `Explorar-Filtros`, `Vazio-Mapa`, `Categoria-Resultado`, `Pessoas-Sugeridas`, `Listas-Descobrir`.
- Mapa real (`react-native-maps` ou Mapbox; pergunte qual): pins com estrela amarela + nota, pin selecionado maior, toggle lista/mapa.
- Sheet de filtros com os 5 filtros e `PriceRangeSlider` de duas alças com histograma.
- Chips de categoria do Explorar → `Categoria-Resultado`. **Não crie "Todas as categorias".**

> **Prompt:** Implemente as telas da Fase 4. Pergunte qual lib de mapa usar. O slider de preço usa gesture-handler + reanimated.

**Pronto quando:** aplicar filtros muda o número em "Ver N lugares" e o resultado do mapa; chip de categoria abre o resultado filtrado.

## Fase 5 · Criar
Telas: `Criar-Menu`, `Criar-Buscar-Lugar`, `Sugerir-Lugar`, `Sugerir-Lugar-Enviado`, `Criar-Avaliacao`, `Criar-Marcar-Amigos`, `Criar-Lista`, `Lista-Adicionar-Lugar`, `Salvar-Lista`.
- `Criar-Avaliacao`: estrelas de **entrada** (amarelas), notas Comida/Serviço/Ambiente, fotos (`expo-image-picker`), link TikTok, marcar amigos. **Sem rascunho.**
- `Salvar-Lista` é a sheet aberta a partir do Estabelecimento/Avaliação para colocar o lugar numa das **minhas listas** (separada do "salvar" simples da aba Salvos).
- `Sugerir-Lugar`: formulário para lugar que não existe na busca.

> **Prompt:** Implemente as telas da Fase 5 e os fluxos Criar-Menu → Buscar lugar → Avaliar e Criar-Menu → Criar lista.

**Pronto quando:** dá para publicar uma avaliação e uma lista mock e vê-las em `Avaliacao-Detalhe` e `Lista-Detalhe`.

## Fase 6 · Perfil e pessoas
Telas: `Perfil`, `Vazio-Perfil`, `Vazio-Perfil-Sem-Listas`, `Editar-Perfil`, `Seguidores`, `Perfil-Amigo`, `Perfil-Amigo-Favoritos`, `Perfil-Amigo-Listas`, `Perfil-Amigo-Avaliacoes`, `Minhas-Avaliacoes`, `Minhas-Listas`, `Favoritos-Gerenciar`, `Favoritos-Adicionar`, `Favoritos-Vazio`, `Conquistas-Catalogo`.
- Perfil: nº de avaliações e seguidores (nunca "seguindo"); uma engrenagem no topo (→ Configurações, ver Fase 8).
- Conquistas: ver `06-conquistas.md`.

> **Prompt:** Implemente as telas da Fase 6. As ilustrações das conquistas são SVG: extraia de `fonte-canvas/Conquistas-Catalogo.dc.html`.

**Pronto quando:** seguir/deixar de seguir alterna o botão e a contagem; favoritos podem ser adicionados, reordenados e removidos.

## Fase 7 · Descoberta e atividade
Telas: `Destaques-Semana`, `Recomendados`, `Atividade-Amigos`, `Ranking`, `Listas-Descobrir` (se ainda não feita).
- Todos os "Ver tudo" da Home levam a uma destas telas (mapa em `03-telas-e-fluxos.md`).

> **Prompt:** Implemente as telas da Fase 7 e ligue todos os "Ver tudo"/"Ver todas" da Home e do Explorar.

**Pronto quando:** nenhum botão "Ver tudo" fica sem destino.

## Fase 8 · Configurações (somente Aparência)
Tela: `Configuracoes`. Implemente **apenas** a seção **Aparência** com seletor segmentado **Claro / Escuro / Automático** e o texto de apoio. Persistir a escolha com `expo-secure-store` (ou AsyncStorage) e aplicar em todo o app na hora. As linhas de conta, privacidade, notificações, ajuda, termos, política e excluir conta **não** entram.
- O acesso é pela engrenagem do Perfil. A tela mantém botão voltar e título.
- Detalhes completos em `04-modo-escuro.md`.

> **Prompt:** Leia `design/docs/04-modo-escuro.md` e implemente a Fase 8: tela Configurações só com Aparência, persistência e troca instantânea de tema.

**Pronto quando:** trocar para Escuro muda todas as telas sem reiniciar; "Automático" acompanha o sistema; a escolha sobrevive a fechar o app.

## Fase 9 · Stories do Instagram
Telas: `Compartilhar-Avaliacao`, `Compartilhar-Lista` e 5 layouts de story. Ver `05-stories-instagram.md`.

> **Prompt:** Leia `design/docs/05-stories-instagram.md` e implemente a Fase 9 com `react-native-view-shot` e `react-native-share`. Confirme na documentação atual o que o Instagram aceita.

**Pronto quando:** compartilhar uma avaliação e uma lista abre o editor de Stories com a imagem certa.

## Fase 10 · Acabamento
Revisar vidro em iOS e Android, acessibilidade (labels, contraste, toque mínimo 44), transições, ícone e splash (`screens/marca/Icone-App.png`), estados de carregamento/erro e telas vazias. Rodar uma passada comparando **todas** as telas nos dois temas.

> **Prompt:** Faça a revisão da Fase 10: percorra cada tela do app, compare com os PNGs (claro e escuro) e liste as diferenças.
