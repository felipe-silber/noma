# 05 · Compartilhar nos Stories do Instagram

Telas: `Compartilhar-Avaliacao`, `Compartilhar-Lista` (sheets 390×844) e quatro layouts de story em `screens/stories/` (1080×1920).

## Fluxo
1. Na `Avaliacao-Detalhe` ou `Lista-Detalhe`, o usuário toca em **compartilhar**.
2. Abre a sheet com **prévias dos estilos** (radio). Avaliação: *com foto* ou *em destaque*. Lista: *ranking* ou *capa*.
3. **Abrir nos Stories do Instagram** gera a imagem do estilo escolhido e abre o editor de Stories do Instagram já com ela.
4. Atalhos: **Copiar link**, **Salvar imagem**, **Mensagem**, **Mais** (share sheet do sistema).

## Os 4 layouts (1080×1920)
| Arquivo | Conteúdo |
|---|---|
| `Story-Avaliacao-Foto` | foto do prato em tela cheia + card de vidro: nome do lugar, nota grande (ex.: 4,5), estrelas, trecho do texto, Comida/Serviço/Ambiente |
| `Story-Avaliacao-Texto` | fundo creme, citação grande em Fraunces, estrelas, card de vidro com o lugar |
| `Story-Lista-Ranking` | fundo bordô, título da lista, autor, top 5 numerado em card de vidro (foto, nome, cozinha · bairro, nota) |
| `Story-Lista-Capa` | colagem de fotos, título, descrição, nomes dos lugares |

**Zonas seguras:** deixe livres ~250px no topo (nome do perfil do Instagram) e ~250px embaixo (campo de resposta). A marca **noma** fica no rodapé, com um espaço acima para a figurinha de link.

## Implementação (Expo)
- Renderizar cada layout como um componente React Native de 1080×1920 **fora da tela** e capturar com `react-native-view-shot` (PNG). Ou gerar no servidor.
- Abrir o Instagram com a imagem: `react-native-share` (`Share.Social.INSTAGRAM_STORIES`, com `backgroundImage` ou `stickerImage`). Pode exigir `LSApplicationQueriesSchemes` (iOS), `queries` (Android) e um Facebook App ID. **Confirme na documentação atual do Instagram e da lib** o que é aceito.
- **Limitação:** a figurinha de link costuma ser adicionada pelo próprio usuário dentro do Instagram. Por isso o design deixa espaço livre e inclui o selo "Lista no noma" / "Avaliação no noma".
- O vidro dos cards no story deve ser **renderizado como imagem** (blur sobre a foto de fundo); como a captura é offscreen, verifique se o blur aparece no PNG. Se não aparecer, simule o vidro com gradiente translúcido.
