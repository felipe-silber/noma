# noma · atualização: Rankings e "amigos que salvaram"

Este pacote contém **apenas** o que mudou depois do pacote `noma-handoff`. Nada do resto do app deve ser alterado.

## O que mudou
| # | Mudança | Telas |
|---|---|---|
| 1 | **Seção "Rankings"** na Home (por último, depois de "Listas em alta") | `Home` |
| 2 | **Página de Ranking** (nova) | `Ranking` (estados: Lugares, Listas, Pessoas + amigos) |
| 3 | **Card "Já foram / Salvaram"** no estabelecimento, no lugar da linha "amigos já foram" | `Estabelecimento` |

Imagens: `screens/` (`Home.png`, `Ranking.png`, `Ranking-Listas.png`, `Ranking-Pessoas-Amigos.png`, `Estabelecimento.png`). HTML original, só para consulta de valores: `fonte-canvas/`.

## Regra de escopo (importante)
- **Não** altere tokens, componentes existentes, tab bar nem outras telas. Reutilize `Glass`, `Chip`, `Avatar`, `Stars` e `theme.ts` como já estão.
- Só podem ser **criados**: a rota/tela de Ranking, 2 componentes novos (abaixo) e os serviços de dados do ranking.
- Só podem ser **editados**: a tela `Home` (adicionar uma seção no fim da rolagem) e a tela `Estabelecimento` (trocar um bloco).
- Se algo parecer exigir mudar um componente existente, pare e pergunte.

## 1 · Home: seção "Rankings" (última da rolagem)
Posição: depois de "Listas em alta". Estrutura, de cima para baixo:
1. Cabeçalho: título **Rankings** (Fraunces 22/600) e link **Ver tudo ›** → rota `ranking`.
2. Linha de chips rolável (mesmo `Chip` dos filtros): **Mais visitados** (padrão), **Mais bem avaliados**, **Mais salvos**, **Em alta**. Selecionado = estilo tint.
3. Card `Glass variant="light"` (raio 24, `overflow: hidden`) com **5 linhas** separadas por divisor `#EFE6E1`. Cada linha, 11–14 de padding:
   - círculo 28px com a posição (Fraunces 15/600). **1º ouro `#D9A93A`, 2º prata `#A9B1B9`, 3º bronze `#C98552`** com número branco; 4º e 5º fundo `rgba(93,18,35,0.08)` e número bordô.
   - foto quadrada 48px, raio 14;
   - nome (15/600) e `[Cozinha] · [Bairro]` (12, `inkMuted`);
   - à direita, valor (Fraunces 16/600, bordô) e unidade (11, `inkMuted`).
   Toque na linha → `Estabelecimento` daquele lugar.
4. Botão **Ver ranking completo ›** (tint, altura 52, pílula) → rota `ranking`.

Os chips só trocam a **métrica** do card (estado local da Home; o padrão é "Mais visitados"). Valor exibido por métrica: visitas, nota (`★ 4,9`), salvos ou variação (`+128%`, unidade "na semana").

## 2 · Tela nova: Ranking (`app/ranking.tsx`)
Tela empurrada (sem tab bar), topo no padrão das telas internas: botão voltar de vidro + pílula de vidro com o título "Ranking".

Estado: `tipo` (Lugares | Listas | Pessoas), `metrica`, `periodo` (Semana | Mês | Ano | Sempre) e `soAmigos` (boolean).

De cima para baixo:
1. **Legenda** (label caixa alta): `Geral · esta semana` ou `Entre amigos · este ano`, e **título** em Fraunces 32/600 com o nome da métrica (ex.: "Mais visitados").
2. **Segmented de tipo** em `Glass light` (altura 48, pílula); item ativo em tint. Trocar o tipo reinicia a métrica para a primeira.
3. **"Ordenar por"**: chips roláveis, conforme o tipo:
   - Lugares: Mais visitados, Mais bem avaliados, Mais salvos, Em alta
   - Listas: Mais salvas, Em alta, Mais lugares
   - Pessoas: Mais avaliações, Mais seguidores, Mais conquistas
4. **Período**: segmented em `Glass light` (altura 40) com Semana, Mês, Ano, Sempre.
5. **"Só entre meus amigos"**: linha de vidro (altura 52) com ícone `users`, título, subtítulo "Ranking de quem você segue" e `Switch`.
6. **Pódio** (painel de raio 28 com degradê `rgba(93,18,35,0.09)` → `0.02`): 2º à esquerda, **1º no centro maior** (112px, anel dourado de 3px e coroa), 3º à direita (86px). Medalha numerada (28px) sobreposta à base da foto; abaixo, nome (13/600, até 2 linhas) e valor (Fraunces). Em **Pessoas** as fotos são circulares; em Lugares e Listas, quadradas arredondadas.
7. **Lista do 4º ao 10º**: posição (Fraunces 20/600, bordô) com **variação** logo abaixo (`▲ 2` verde `#3E7D4F`, `▼ 1` vermelho `#B0402F`, `—` cinza, `novo` bordô), foto 52px, nome e subtítulo, valor à direita com a unidade.
   - Lugares: `[Cozinha] · [Bairro]` · toque → `Estabelecimento`
   - Listas: `por @[usuario] · [n] lugares` · toque → `Lista-Detalhe`
   - Pessoas: `@[usuario] · [n] avaliações` · toque → `Perfil-Amigo`

### Componentes novos (sugestão)
- `RankRow` (linha de ranking, usada na Home e na lista) e `RankPodium`.
- Não há `Segmented` nos componentes atuais. Se precisar, crie `Segmented` **dentro da pasta do ranking**, sem mexer em `Chip`.

### Dados (`src/services/ranking.ts`)
```ts
type RankTipo = 'lugares' | 'listas' | 'pessoas';
type RankPeriodo = 'semana' | 'mes' | 'ano' | 'sempre';
type RankItem = { id: string; posicao: number; nome: string; subtitulo: string; fotoUrl?: string;
                  valor: number | string; unidade: string; variacao: number | 'novo' | null };
getRanking(params: { tipo: RankTipo; metrica: string; periodo: RankPeriodo; soAmigos: boolean; limite: number }): Promise<RankItem[]>
```
A Home chama com `limite: 5` e `periodo: 'semana'`; a tela de ranking usa `limite: 10`. Use mock até existir backend.
**Definições de métrica (a confirmar com o produto):** "visitas" = avaliações ou check-ins? "Em alta" = crescimento percentual contra o período anterior (variação mostrada no design). "Só amigos" restringe o universo às pessoas que o usuário segue.

## 3 · Estabelecimento: card "Já foram / Salvaram"
Substitui **apenas** o bloco que mostrava as 3 fotinhas à direita da nota e a linha "[Amigo 1] e mais 2 amigos já foram". A nota (número grande + estrelas) permanece como está, sozinha na linha.

Logo abaixo da nota, antes dos botões Rota/Ligar, um card `Glass light` (raio 24, padding 16/18) com **duas colunas** separadas por uma linha vertical de 1px (`rgba(93,18,35,0.10)`):
- Coluna 1, **Já foram**: ícone `check` + label caixa alta 11/600; número grande (Fraunces 30/600, bordô) + "amigos"; pilha de 3 avatares (28px, borda branca de 2px, sobreposição de −9); texto "**[Amigo 1]** e mais N".
- Coluna 2, **Salvaram**: igual, com ícone `bookmark`, número de amigos que salvaram o lugar e "**[Amigo 2]** e mais N".
Cada coluna é tocável (futuro: lista de quem foi/salvou). Se a contagem for 0, mostre "0 amigos" sem pilha e sem o texto "e mais".

Dados: acrescente ao modelo do lugar `amigosQueForam: { total: number; amostra: User[] }` e `amigosQueSalvaram: { total: number; amostra: User[] }` (amostra com até 3 usuários). "Salvaram" = amigos que têm o lugar em **Salvos** (lugares salvos), não os que o incluíram em listas.

## Prompt pronto para o Claude Code
> Leia `design/update-ranking/IMPLEMENTACAO.md` e as imagens em `design/update-ranking/screens/`. Implemente somente: (1) a seção "Rankings" no fim da `Home`, (2) a nova tela `ranking` e (3) o card "Já foram / Salvaram" no `Estabelecimento`. Não altere tokens, componentes existentes nem outras telas; crie apenas o que o documento lista. Use dados mock em `src/services/ranking.ts` e estenda o mock do lugar com `amigosQueForam` e `amigosQueSalvaram`. Ao terminar, rode o app, compare com os PNGs e liste as diferenças.

## Checklist de aceite
- [ ] Rankings é a **última** seção da Home e os 4 chips trocam o valor das linhas.
- [ ] "Ver tudo" e "Ver ranking completo" abrem a tela Ranking; voltar retorna à Home.
- [ ] Tipo, métrica, período e "Só entre meus amigos" atualizam título, legenda, pódio e lista.
- [ ] Em Pessoas as fotos são redondas.
- [ ] Estabelecimento mostra Já foram e Salvaram; nada mais mudou na tela.
- [ ] Nenhum arquivo fora do escopo foi modificado (`git diff --stat`).
