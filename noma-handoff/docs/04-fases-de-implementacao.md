# 04 · Fases de implementação (prompts prontos)

Peça **uma fase por vez** ao Claude Code. Ao fim de cada fase, rode o app, compare com os PNGs e só então avance. Todos os prompts assumem que o `CLAUDE.md` e a pasta `design/` já estão no projeto.

## Fase 0 · Base do projeto
> Leia `CLAUDE.md` e `design/docs/01-design-system.md`. Configure no Expo: expo-router, fontes (Fraunces e Inter via @expo-google-fonts), `expo-blur`, `expo-linear-gradient`, `react-native-svg`, gesture-handler e reanimated. Copie `design/tokens/theme.ts` para `src/theme/`. Crie a estrutura de pastas e a navegação vazia (grupos `(auth)` e `(tabs)`).

## Fase 1 · Componentes base
> Leia `design/docs/02-componentes.md` e implemente `Glass`, `TabBar`, `RoundButton`, `PrimaryButton`, `Chip`, `Switch`, `Stars` (exibição parcial e entrada), `Field`, `Sheet`, `Avatar` e `EmptyState`. Crie uma tela de playground que mostre todos, e compare com `design/screens/app/`.

## Fase 2 · Acesso
> Implemente as 7 telas `Acesso-*` (PNGs em `design/screens/app/`). Fluxo de login com e-mail e cadastro em 3 passos, com validação. Use um serviço de auth abstrato (`src/services/auth.ts`) com mock; pergunte qual backend usar antes de integrar.

## Fase 3 · Telas de leitura
> Implemente `Home`, `Explorar`, `Busca`, `Estabelecimento`, `Estabelecimento-Avaliacoes`, `Avaliacao-Detalhe`, `Lista-Detalhe`, `Perfil`, `Perfil-Amigo`, `Seguidores`, `Notificacoes`, `Salvos`. Use dados mock tipados (`design/docs/07-modelo-de-dados.md`) atrás de uma camada `src/services`. Inclua os estados vazios `Vazio-*` correspondentes.

## Fase 4 · Mapa e filtros
> Implemente `Explorar-Mapa` com um mapa real (react-native-maps ou Mapbox; pergunte qual), pins, toggle lista/mapa e a sheet `Explorar-Filtros` com os 5 filtros descritos em `03-telas-e-fluxos.md`, incluindo o `PriceRangeSlider` de duas alças com histograma.

## Fase 5 · Criar
> Implemente `Criar-Menu`, `Criar-Buscar-Lugar`, `Criar-Avaliacao` (estrelas de entrada, fotos via expo-image-picker, link TikTok, marcar amigos), `Criar-Lista` (ranqueada ou não), `Lista-Adicionar-Lugar` e `Salvar-Lista`.

## Fase 6 · Perfil, configurações e conquistas
> Implemente `Configuracoes`, `Editar-Perfil` e a seção de conquistas do perfil com o catálogo de `design/docs/06-conquistas.md` (cartas ilustradas com SVG e níveis).

## Fase 7 · Stories do Instagram
> Leia `design/docs/05-stories-instagram.md`. Implemente `Compartilhar-Avaliacao`, `Compartilhar-Lista` e os 4 layouts de story (1080×1920) capturados com react-native-view-shot, e o envio para o Instagram com react-native-share. Confirme na doc atual da lib o que é aceito.

## Fase 8 · Acabamento
> Revise o vidro em iOS e Android, acessibilidade (labels, contraste, tamanho mínimo de toque 44), animações de transição, ícone do app e splash (`design/screens/marca/Icone-App.png`), e as imagens da loja (`design/screens/appstore/`).
