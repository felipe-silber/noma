# 05 · Compartilhar nos Stories do Instagram

Telas: `Compartilhar-Avaliacao`, `Compartilhar-Lista` (sheets 390×844) e **cinco** layouts de story em `screens/stories/` (1080×1920).

## Fluxo
1. Na `Avaliacao-Detalhe` ou `Lista-Detalhe`, o usuário toca em **compartilhar**.
2. Abre a sheet com **prévias dos estilos** (radio). Avaliação: *com foto*, *em destaque (texto)* ou *mínimo*. Lista: *ranking* ou *capa*. Lugar: *minimalista*.
3. **Abrir nos Stories do Instagram** gera a imagem do estilo escolhido e abre o editor de Stories com ela.
4. Atalhos: **Copiar link**, **Salvar imagem**, **Mensagem**, **Mais** (share sheet do sistema).

## Os layouts (1080×1920)
| Arquivo | Conteúdo |
|---|---|
| `Story-Avaliacao-Foto` | foto do prato em tela cheia + card de vidro: nome do lugar, **nota grande com estrela amarela**, estrelas, trecho do texto, Comida/Serviço/Ambiente |
| `Story-Avaliacao-Texto` | fundo creme, citação grande em Fraunces, estrelas amarelas, card de vidro com o lugar |
| `Story-Avaliacao-Minimo` | fundo liso, nota grande com estrela e nome do lugar |
| `Story-Lista-Ranking` | fundo bordô, título, autor, top 5 numerado em card de vidro (foto, nome, cozinha · bairro, nota com estrela) |
| `Story-Lugar-Minimalista` | só o lugar: foto, nome, nota com estrela |

Os stories são **sempre no visual claro/bordô de marca**, independente do tema do app.

**Zonas seguras:** deixe livres ~250 px no topo (nome do perfil do Instagram) e ~250 px embaixo (campo de resposta). A marca **noma** fica no rodapé, com espaço acima para a figurinha de link.

## Implementação (Expo)
- Renderize cada layout como componente RN de 1080×1920 **fora da tela** e capture com `react-native-view-shot` (PNG), ou gere no servidor.
- Abrir o Instagram com a imagem: `react-native-share` (`Share.Social.INSTAGRAM_STORIES`, com `backgroundImage` ou `stickerImage`). Pode exigir `LSApplicationQueriesSchemes` (iOS), `queries` (Android) e Facebook App ID. **Confirme na documentação atual do Instagram e da lib.**
- A figurinha de link costuma ser adicionada pelo usuário no Instagram; por isso o design deixa espaço e inclui o selo "Lista no noma" / "Avaliação no noma".
- O blur dos cards deve aparecer no PNG capturado offscreen. Se não aparecer, simule o vidro com gradiente translúcido.
