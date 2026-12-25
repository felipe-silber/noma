# 03 · Telas e fluxos (57 telas)

Cada tela existe em `screens/app/Nome.png` (claro) e `Nome-Dark.png` (escuro). Nomes de rota sugeridos no `expo-router`: use o nome do arquivo em minúsculas com hífen (ex.: `estabelecimento`, `criar-avaliacao`).

## Estrutura de navegação
- **Grupo `(auth)`**: telas `Acesso-*`, sem barra de abas.
- **Grupo `(tabs)`**: 4 abas — **Início** (`Home`), **Explorar**, **Salvos**, **Perfil** — e o botão central **"+"** que abre `Criar-Menu` (modal).
- Telas internas (Estabelecimento, Avaliação, Lista, Criar-*, Configurações…) são empilhadas sobre as abas, com botão voltar de vidro no topo.
- Sheets (`Explorar-Filtros`, `Salvar-Lista`, `Compartilhar-*`, `Criar-Marcar-Amigos`) são modais de baixo para cima.
- Esquema "Barra de abas" na tabela = a tela mostra a tab bar.

## Regras que valem para várias telas
- **Nota**: estrela amarela + número (ver `01-design-system.md`).
- **Salvar um lugar** = tocar no marcador (liga/desliga). O lugar aparece em `Salvos › Lugares`. **Não pergunta em qual lista.** Colocar o lugar numa lista minha é outra ação: `Salvar-Lista`.
- **Salvos**:
  - Cabeçalho "Salvos" + botão de busca (→ `Busca`).
  - Abas `Lugares · N` e `Listas · N`.
  - **Lugares**: lista única corrida, vertical, com todos os lugares salvos, do mais recente ao mais antigo. Cada linha: foto 84×84, nome, cozinha · bairro, nota, marcador preenchido (toque remove). Sem chips de filtro, sem agrupamento e sem botão de mapa.
  - **Listas**: "Suas listas" (carrossel com "Nova lista" → `Criar-Lista`, "Ver todas" → `Minhas-Listas`) e "Listas que você salvou".
- **Sem notificações**: nenhuma tela, ícone ou ajuste. A Home não tem sino.
- **Termos de uso / Política de privacidade**: aparecem só como texto no cadastro/entrada, sem página.
- **Rota / Ligar / Instagram** (Estabelecimento): abrem apps externos (`Linking`).
- **"Ver tudo"**: todos têm destino (ver tabela).

## Mapa de telas e navegação
A coluna "Navega para" lista os destinos de toque (exclui a barra de abas e botões "voltar" óbvios, exceto quando a tela não tem barra de abas).

### Acesso

| Tela | O que é | Navega para |
|---|---|---|
| `Acesso-Cadastro-1` | Passo 1/3: nome, @usuário. | `Acesso-Entrada`, `Acesso-Login-Email`, `Acesso-Cadastro-2` |
| `Acesso-Cadastro-2` | Passo 2/3: e-mail e senha. | `Acesso-Cadastro-1`, `Acesso-Cadastro-3` |
| `Acesso-Cadastro-3` | Passo 3/3: cidade e cozinhas favoritas; aceite de termos (texto). | `Acesso-Pronto`, `Acesso-Cadastro-2` |
| `Acesso-Entrada` | Boas-vindas: Entrar com Apple/Google, e-mail, criar conta. Termos/Política só como texto. | `Home`, `Acesso-Login-Email` |
| `Acesso-Esqueci-Senha` | Pede o e-mail e confirma o envio do link. | `Acesso-Login-Email` |
| `Acesso-Login-Email` | Login por e-mail e senha; link "Esqueci a senha". | `Acesso-Entrada`, `Acesso-Esqueci-Senha`, `Home` |
| `Acesso-Pronto` | Conta criada; CTA para a Home ou para buscar lugares. | `Home`, `Busca` |

### Início e descoberta

| Tela | O que é | Navega para |
|---|---|---|
| `Atividade-Amigos` | Feed: avaliou, salvou, marcou você. Barra de abas. | `Avaliacao-Detalhe`, `Estabelecimento`, `Lista-Detalhe` |
| `Busca` | Busca por lugares, listas e pessoas, com sugestões recentes. Barra de abas. | `Estabelecimento`, `Lista-Detalhe`, `Perfil-Amigo` |
| `Categoria-Resultado` | Lugares de uma categoria, lista e mapa. Voltar → Explorar. Barra de abas. | `Explorar-Mapa`, `Estabelecimento` |
| `Destaques-Semana` | Destaques da semana (mais avaliado, novidade, em alta). Barra de abas. | `Estabelecimento` |
| `Explorar-Filtros` | Sheet: só amigos, aberto agora, preço (slider duplo), nota mínima, categorias. | `Explorar-Mapa` |
| `Explorar-Mapa` | Mapa com pins (estrela + nota), card do lugar selecionado, botão de filtros. Barra de abas. | `Estabelecimento`, `Busca`, `Explorar-Filtros` |
| `Explorar` | Categorias (chips → Categoria-Resultado), Listas para você, Pessoas para seguir, Em alta perto de você. Sem "Todas as categorias". Barra de abas. | `Busca`, `Explorar-Mapa`, `Categoria-Resultado`, `Listas-Descobrir`, `Lista-Detalhe`, `Pessoas-Sugeridas`, `Perfil-Amigo`, `Estabelecimento` |
| `Home` | Busca, Destaques da semana, Recomendados, Atividade dos amigos, Listas em alta, Rankings. Cada "Ver tudo" tem destino. Sem sino. Barra de abas. | `Busca`, `Destaques-Semana`, `Estabelecimento`, `Recomendados`, `Atividade-Amigos`, `Avaliacao-Detalhe`, `Listas-Descobrir`, `Lista-Detalhe`, `Ranking` |
| `Listas-Descobrir` | Listas em alta, com filtro por tipo. Barra de abas. | `Lista-Detalhe` |
| `Pessoas-Sugeridas` | Lista de pessoas para seguir (botão Seguir alterna). Barra de abas. | `Perfil-Amigo` |
| `Ranking` | Ranking de lugares, pessoas e listas. | `Home` |
| `Recomendados` | Recomendações por paladar, perto de você, amigos adoraram. Barra de abas. | `Estabelecimento` |
| `Vazio-Busca` | Sem resultados; oferece "Sugerir um lugar". Barra de abas. | `Sugerir-Lugar` |
| `Vazio-Mapa` | Nenhum lugar com os filtros atuais. Barra de abas. | `Busca`, `Explorar-Mapa`, `Explorar-Filtros` |

### Lugar, avaliação e lista

| Tela | O que é | Navega para |
|---|---|---|
| `Avaliacao-Detalhe` | Avaliação completa: autor, nota, notas detalhadas, foto, texto, compartilhar, salvar em lista. | `Estabelecimento`, `Salvar-Lista`, `Compartilhar-Avaliacao`, `Perfil-Amigo` |
| `Estabelecimento-Amigos` | Amigos que já foram e que salvaram (abas). Barra de abas. | `Avaliacao-Detalhe`, `Perfil-Amigo`, `Estabelecimento` |
| `Estabelecimento-Avaliacoes` | Todas as avaliações do lugar. | `Estabelecimento`, `Avaliacao-Detalhe`, `Criar-Avaliacao` |
| `Estabelecimento` | Foto, nota, quem já foi / quem salvou (→ Estabelecimento-Amigos), Rota, Ligar, Instagram, notas por Comida/Serviço/Ambiente, avaliações, fotos, informações, mapa, "Avaliar este lugar". | `Explorar`, `Salvar-Lista`, `Estabelecimento-Amigos`, `Estabelecimento-Avaliacoes`, `Criar-Avaliacao` |
| `Lista-Detalhe` | Lista (ranqueada ou não) com lugares e notas; seguir/salvar lista; mapa; compartilhar. | `Salvos`, `Compartilhar-Lista`, `Estabelecimento`, `Salvar-Lista`, `Explorar-Mapa` |
| `Minhas-Listas` | Todas as minhas listas e as que salvei. Barra de abas. | `Criar-Lista`, `Lista-Detalhe` |
| `Salvar-Lista` | Sheet para colocar um lugar em uma das minhas listas. | `Estabelecimento`, `Criar-Lista` |
| `Salvos` | Abas **Lugares** (lista única corrida de todos os lugares salvos, sem filtros nem mapa) e **Listas** (suas listas e listas salvas). Barra de abas. | `Busca`, `Estabelecimento`, `Minhas-Listas`, `Criar-Lista`, `Lista-Detalhe` |
| `Vazio-Avaliacoes` | Lugar sem avaliações; convite para ser o primeiro. | `Estabelecimento`, `Criar-Avaliacao` |
| `Vazio-Lista` | Lista sem lugares. | `Salvos`, `Lista-Adicionar-Lugar` |
| `Vazio-Salvos` | Nada salvo ainda. Barra de abas. | — |

### Criar

| Tela | O que é | Navega para |
|---|---|---|
| `Criar-Avaliacao` | Nota geral (estrelas de entrada), notas detalhadas, data, valor por pessoa, com quem foi, fotos, texto (1000), TikTok. Sem rascunho. | `Home`, `Criar-Buscar-Lugar`, `Criar-Marcar-Amigos`, `Avaliacao-Detalhe` |
| `Criar-Buscar-Lugar` | Busca do lugar a avaliar; "Não encontrou?" → Sugerir-Lugar. | `Home`, `Criar-Avaliacao`, `Sugerir-Lugar` |
| `Criar-Lista` | Título, descrição, ranqueada ou não, lugares. | `Home`, `Lista-Adicionar-Lugar`, `Lista-Detalhe` |
| `Criar-Marcar-Amigos` | Sheet/tela para marcar amigos na avaliação. | `Criar-Avaliacao` |
| `Criar-Menu` | Menu do "+": Avaliar um lugar / Criar uma lista. Barra de abas. | `Criar-Buscar-Lugar`, `Criar-Lista` |
| `Lista-Adicionar-Lugar` | Buscar e adicionar lugares à lista. | `Criar-Lista` |
| `Sugerir-Lugar-Enviado` | Confirmação do envio. | `Busca`, `Criar-Buscar-Lugar` |
| `Sugerir-Lugar` | Formulário para sugerir um lugar novo. | `Criar-Buscar-Lugar`, `Sugerir-Lugar-Enviado` |

### Perfil e pessoas

| Tela | O que é | Navega para |
|---|---|---|
| `Editar-Perfil` | Foto, nome, @usuário, bio, cidade, cozinhas favoritas. | `Perfil` |
| `Favoritos-Adicionar` | Buscar e adicionar favorito. | `Favoritos-Gerenciar` |
| `Favoritos-Gerenciar` | Reordenar e remover lugares favoritos (até 4). | `Favoritos-Adicionar`, `Perfil` |
| `Favoritos-Vazio` | Sem favoritos. | `Favoritos-Adicionar`, `Explorar`, `Perfil` |
| `Minhas-Avaliacoes` | Minhas avaliações com filtro e ordenação. Barra de abas. | `Avaliacao-Detalhe` |
| `Perfil-Amigo-Avaliacoes` | Avaliações da pessoa. Barra de abas. | `Avaliacao-Detalhe`, `Perfil-Amigo` |
| `Perfil-Amigo-Favoritos` | Favoritos da pessoa. Barra de abas. | `Estabelecimento`, `Perfil-Amigo` |
| `Perfil-Amigo-Listas` | Listas da pessoa. Barra de abas. | `Lista-Detalhe`, `Perfil-Amigo` |
| `Perfil-Amigo` | Perfil de outra pessoa: Seguir, "Seguido por", favoritos, listas, avaliações. Barra de abas. | `Seguidores`, `Estabelecimento`, `Conquistas-Catalogo`, `Perfil-Amigo-Favoritos`, `Perfil-Amigo-Listas`, `Lista-Detalhe`, `Perfil-Amigo-Avaliacoes`, `Avaliacao-Detalhe` |
| `Perfil` | Avaliações e seguidores (nunca "seguindo"), estatísticas, conquistas, favoritos, listas, últimas avaliações. Engrenagem no topo. Barra de abas. | `Configuracoes`, `Seguidores`, `Editar-Perfil`, `Estabelecimento`, `Conquistas-Catalogo`, `Favoritos-Gerenciar`, `Minhas-Listas`, `Lista-Detalhe`, `Minhas-Avaliacoes`, `Avaliacao-Detalhe` |
| `Seguidores` | Lista de seguidores. | `Perfil`, `Busca`, `Perfil-Amigo` |
| `Vazio-Perfil-Sem-Listas` | Perfil com avaliações mas sem listas. Barra de abas. | `Configuracoes`, `Seguidores`, `Editar-Perfil`, `Estabelecimento`, `Conquistas-Catalogo`, `Favoritos-Adicionar`, `Criar-Lista`, `Minhas-Avaliacoes`, `Avaliacao-Detalhe` |
| `Vazio-Perfil` | Perfil sem avaliações. Barra de abas. | `Configuracoes`, `Criar-Buscar-Lugar`, `Busca` |

### Compartilhar e configurações

| Tela | O que é | Navega para |
|---|---|---|
| `Compartilhar-Avaliacao` | Sheet: estilo do story (foto ou texto), Instagram Stories, copiar link, salvar imagem. | `Avaliacao-Detalhe` |
| `Compartilhar-Lista` | Sheet: estilo (ranking ou capa), Instagram Stories, copiar link. | `Lista-Detalhe` |
| `Configuracoes` | **Somente seção Aparência** (Claro/Escuro/Automático). Ver `04-modo-escuro.md`. | `Perfil`, `Editar-Perfil`, `Acesso-Entrada` |

## Pontos a confirmar com o produto (não definidos no design)
- Como a **nota geral** é obtida: média das três notas ou escolha do usuário.
- Fonte do horário de funcionamento ("Aberto agora").
- Origem dos dados de lugares (API própria, Google Places, etc.).
- Login social (Apple/Google) quando a conta não existe.
- Limites de fotos por avaliação e de lugares por lista.
- Termos e Política: URL externa a abrir quando existirem.
