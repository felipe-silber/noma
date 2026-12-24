# 03 · Telas e fluxos

Cada tela tem um PNG em `screens/app/<Nome>.png` (mesmo nome do arquivo no canvas). Textos entre colchetes, como `[Nome do lugar]`, são **dados dinâmicos**. Quadros "Foto" são **imagens reais**. O mapa do design é só um fundo ilustrativo: use um mapa de verdade.

## Navegação principal
- **Tab bar** (vidro): Início → `Home` · Explorar → `Explorar` / `Explorar-Mapa` · Salvos → `Salvos` · Perfil → `Perfil`.
- **Botão "+"** central → `Criar-Menu`: escolher **Avaliar lugar** (`Criar-Buscar-Lugar` → `Criar-Avaliacao`) ou **Criar lista** (`Criar-Lista`).
- Telas internas (detalhes, criar, configurações) **não** mostram a tab bar e têm botão voltar de vidro no topo.

## Por grupo
### Acesso (sem tab bar)
`Acesso-Entrada` (entrar com e-mail, Google ou Apple; link para cadastro) → `Acesso-Login-Email` (e-mail + senha, "esqueci a senha" → `Acesso-Esqueci-Senha`) → `Home`.
Cadastro em 3 passos: `Acesso-Cadastro-1` (e-mail) → `-2` (senha) → `-3` (nome de usuário) → `Acesso-Pronto` (conta criada; vai para Home ou Busca).

### Home
Seções: destaques da semana, recomendados, atividade de amigos, listas em alta. Barra de busca no topo (toca → `Busca`), sino → `Notificacoes`. **Sem** lista de categorias abaixo da busca.

### Explorar
- `Explorar` (visão lista): recomendações de listas, usuários e categorias no estilo iFood.
- `Explorar-Mapa` (visão mapa): pins de lugares, busca no topo e **toggle** lista/mapa ao lado da busca, botão de filtros.
- `Explorar-Filtros` (sheet sobre o mapa). **Apenas** estes filtros:
  1. Só onde amigos foram (switch)
  2. Aberto agora (switch)
  3. Preço por pessoa: slider duplo R$ 0–250+ com histograma
  4. Nota mínima: Qualquer, ★3,5+, ★4,0+, ★4,5+
  5. Categorias (multisseleção, 12 opções): Bares, Japonês, Pizza, Cafés, Brunch, Hambúrguer, Italiana, Contemporânea, Doces, Vinhos, Árabe, Vegetariano
  Botão **Limpar** e CTA **"Ver N lugares"** (N = contagem real do filtro).
- `Busca` (resultados: lugares, listas, pessoas).

### Estabelecimento
`Estabelecimento`: foto de capa (com badge "Aberto até [hora]" e contador de fotos), nome, cozinha · bairro · preço por pessoa, **nota no noma** com estrelas, "amigos que já foram", **apenas os botões Rota e Ligar**, card "O que a comunidade diz" (barras de Comida, Serviço, Ambiente), **Avaliações** (2 trechos + "Ver todas" → `Estabelecimento-Avaliacoes`), fotos da comunidade, informações (mapa, endereço, horários, Instagram). Barra fixa de vidro embaixo: **Avaliar este lugar** (→ `Criar-Avaliacao`) e coração. O botão salvar do topo abre `Salvar-Lista` (sheet).

### Avaliação
`Avaliacao-Detalhe`: usuário e foto, data, **nota geral**, notas de **Comida / Serviço / Ambiente** (estrelas), texto, **preço médio por pessoa**, botão **Ver no TikTok**, "Foi com" (usuários marcados), salvar e compartilhar (→ `Compartilhar-Avaliacao`).
`Criar-Avaliacao`: lugar (→ `Criar-Buscar-Lugar`), nota geral e notas secundárias **por estrelas**, data, "com quem eu fui" (→ `Criar-Marcar-Amigos`), link do TikTok, fotos, texto. **Não existe rascunho.**

### Listas
`Lista-Detalhe`: capa, título, autor, lugares (numerados se **ranqueada**), salvar, compartilhar (→ `Compartilhar-Lista`).
`Criar-Lista`: nome, descrição, capa (automática ou escolhida), **ranqueada ou não** (segmented control), adicionar lugares (→ `Lista-Adicionar-Lugar`).

### Salvos
`Salvos` com duas abas: **Lugares salvos** e **Listas salvas**. Vazio → `Vazio-Salvos`.

### Perfil
`Perfil`: foto, nome, @usuário, **nº de avaliações e nº de seguidores (NÃO mostrar "seguindo")**, estatísticas (lugar mais visitado, distribuição de notas, cozinha favorita), conquistas, lugares favoritos, listas, últimas avaliações. Topo: **só uma engrenagem** (→ `Configuracoes`); **sem botão compartilhar**; botão "Editar perfil" (→ `Editar-Perfil`); seguidores → `Seguidores`.
`Perfil-Amigo` (perfil de outra pessoa, com Seguir e "Seguido por"), `Seguidores`, `Configuracoes`, `Editar-Perfil`, `Notificacoes`.

### Estados vazios
`Vazio-Salvos`, `Vazio-Busca`, `Vazio-Notificacoes`, `Vazio-Perfil`, `Vazio-Lista`, `Vazio-Avaliacoes`, `Vazio-Mapa`. Cada um tem título, texto curto e uma ação (ex.: "Explorar lugares", "Avaliar o primeiro lugar").

### Stories do Instagram
Ver `05-stories-instagram.md`.

## Mapa de links entre telas (derivado do protótipo)
A tabela vem dos links do canvas. Ela inclui botões "voltar". Quando houver dúvida, vale o comportamento descrito acima.

| Tela | Tem tab bar | Navega para |
|---|---|---|
| `Acesso-Cadastro-1` | não | `Acesso-Entrada`, `Acesso-Cadastro-2`, `Acesso-Login-Email` |
| `Acesso-Cadastro-2` | não | `Acesso-Cadastro-1`, `Acesso-Cadastro-3` |
| `Acesso-Cadastro-3` | não | `Acesso-Cadastro-2`, `Acesso-Pronto` |
| `Acesso-Entrada` | não | `Home`, `Acesso-Login-Email`, `Acesso-Cadastro-1` |
| `Acesso-Esqueci-Senha` | não | `Acesso-Login-Email` |
| `Acesso-Login-Email` | não | `Acesso-Entrada`, `Acesso-Esqueci-Senha`, `Home`, `Acesso-Cadastro-1` |
| `Acesso-Pronto` | não | `Home`, `Busca` |
| `Avaliacao-Detalhe` | não | `Estabelecimento`, `Salvar-Lista`, `Compartilhar-Avaliacao`, `Perfil-Amigo` |
| `Busca` | sim | `Estabelecimento`, `Lista-Detalhe`, `Perfil-Amigo` |
| `Compartilhar-Avaliacao` | não | `Avaliacao-Detalhe` |
| `Compartilhar-Lista` | não | `Lista-Detalhe` |
| `Configuracoes` | não | `Perfil`, `Editar-Perfil`, `Acesso-Entrada` |
| `Criar-Avaliacao` | não | `Home`, `Criar-Buscar-Lugar`, `Criar-Marcar-Amigos`, `Avaliacao-Detalhe` |
| `Criar-Buscar-Lugar` | não | `Home`, `Criar-Avaliacao` |
| `Criar-Lista` | não | `Home`, `Lista-Adicionar-Lugar`, `Lista-Detalhe` |
| `Criar-Marcar-Amigos` | não | `Criar-Avaliacao` |
| `Criar-Menu` | sim | `Criar-Buscar-Lugar`, `Criar-Lista` |
| `Editar-Perfil` | não | `Perfil` |
| `Estabelecimento-Avaliacoes` | não | `Estabelecimento`, `Avaliacao-Detalhe`, `Criar-Avaliacao` |
| `Estabelecimento` | não | `Explorar`, `Salvar-Lista`, `Estabelecimento-Avaliacoes`, `Criar-Avaliacao` |
| `Explorar-Filtros` | não | `Explorar-Mapa` |
| `Explorar-Mapa` | sim | `Estabelecimento`, `Busca`, `Explorar-Filtros` |
| `Explorar` | sim | `Busca`, `Explorar-Mapa`, `Lista-Detalhe`, `Estabelecimento` |
| `Home` | sim | `Notificacoes`, `Busca`, `Estabelecimento`, `Avaliacao-Detalhe`, `Lista-Detalhe` |
| `Lista-Adicionar-Lugar` | não | `Criar-Lista` |
| `Lista-Detalhe` | não | `Salvos`, `Compartilhar-Lista`, `Estabelecimento` |
| `Notificacoes` | não | `Home`, `Avaliacao-Detalhe`, `Conquistas-Catalogo` |
| `Perfil-Amigo` | sim | `Seguidores`, `Estabelecimento`, `Lista-Detalhe`, `Avaliacao-Detalhe` |
| `Perfil` | sim | `Configuracoes`, `Seguidores`, `Editar-Perfil`, `Estabelecimento`, `Lista-Detalhe`, `Avaliacao-Detalhe` |
| `Salvar-Lista` | não | `Estabelecimento`, `Criar-Lista` |
| `Salvos` | sim | `Busca`, `Explorar-Mapa`, `Estabelecimento`, `Criar-Lista`, `Lista-Detalhe` |
| `Seguidores` | não | `Perfil`, `Busca`, `Perfil-Amigo` |
| `Vazio-Avaliacoes` | não | `Estabelecimento`, `Criar-Avaliacao` |
| `Vazio-Busca` | sim | — |
| `Vazio-Lista` | não | `Salvos`, `Lista-Adicionar-Lugar` |
| `Vazio-Mapa` | sim | `Busca`, `Explorar-Mapa`, `Explorar-Filtros` |
| `Vazio-Notificacoes` | não | `Home`, `Busca` |
| `Vazio-Perfil` | sim | `Configuracoes`, `Criar-Buscar-Lugar`, `Busca` |
| `Vazio-Salvos` | sim | — |

## Pontos a confirmar com o produto (não definidos no design)
- Como a **nota geral** é obtida: média das três notas secundárias ou escolha manual do usuário.
- Regra de "Aberto agora" (fonte do horário de funcionamento).
- Origem dos dados de lugares (API própria, Google Places, etc.).
- O que acontece no login social (Google/Apple) quando a conta não existe.
- Limites de fotos por avaliação e de lugares por lista.
