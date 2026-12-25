# noma · pacote de implementação (React Native + Expo)

Rede social para bares e restaurantes. Cor primária bordô `#5d1223`. Interface em português do Brasil.

## Como usar
1. Copie esta pasta para o seu projeto Expo com o nome `design/`.
2. Copie `CLAUDE.md` (que está dentro desta pasta) para a **raiz** do projeto.
3. Abra o Claude Code na raiz e peça: *"Leia CLAUDE.md e docs/00-passo-a-passo.md e execute a Fase 0."*
4. Avance **uma fase por vez** (`docs/00-passo-a-passo.md`). Ao fim de cada uma, rode o app e compare com os PNGs.

## O que há aqui
| Pasta/arquivo | Conteúdo |
|---|---|
| `CLAUDE.md` | instruções permanentes e regras de produto |
| `docs/00-passo-a-passo.md` | **o roteiro**: 10 fases com prompts prontos e critérios de pronto |
| `docs/01-design-system.md` | cores (claro e escuro), tipografia, vidro, estrela de nota, ícones |
| `docs/02-componentes.md` | componentes reutilizáveis |
| `docs/03-telas-e-fluxos.md` | as 57 telas, o que cada uma faz e para onde navega |
| `docs/04-modo-escuro.md` | como implementar o tema claro/escuro (única parte de Configurações) |
| `docs/05-stories-instagram.md` | compartilhar nos Stories |
| `docs/06-conquistas.md` | catálogo das 18 conquistas |
| `docs/07-modelo-de-dados.md` | tipos TypeScript sugeridos e serviços |
| `tokens/theme.ts` | tokens prontos (claro + escuro) |
| `screens/app/` | PNG de cada tela: `Nome.png` (claro) e `Nome-Dark.png` (escuro) |
| `screens/stories/` | 5 layouts de story (1080×1920) |
| `screens/marca`, `screens/conquistas` | logo/ícone e catálogo de conquistas |
| `fonte-canvas/` | HTML original do protótipo, só para consultar valores exatos |

## Fora do escopo deste pacote (de propósito)
- **Notificações**: não existe sino, tela, push nem preferências de notificação.
- **Configurações**: só a seção **Aparência** (modo escuro). Conta, privacidade, bloqueados, ajuda, termos, política e excluir conta **não** fazem parte desta entrega.
- **Página "Todas as categorias"**: não será feita. Os chips de categoria do Explorar levam direto a `Categoria-Resultado`.

As imagens vêm do protótipo. Textos entre colchetes (`[Nome do lugar]`) são dados dinâmicos; quadros "Foto" são imagens reais.
