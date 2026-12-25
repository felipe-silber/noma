# 06 · Conquistas (18)

Estilo escolhido: **D · cartas colecionáveis** (ilustração em SVG sobre cor própria, título e descrição). Imagens: `screens/app/Conquistas-Catalogo.png` (catálogo completo, claro e escuro) e `screens/conquistas/Conquistas-D.png` / `-E.png` (como aparecem no perfil).
Níveis: **Bronze `#C98552`, Prata `#A9B1B9`, Ouro `#D9A93A`, Platina `#9FC7C9`**. A coluna de níveis mostra a meta de cada nível. "Nível único" = conquista sem níveis.

| Categoria | Conquista | Chave | Cor | Como ganha | Níveis (Bronze/Prata/Ouro/Platina) |
|---|---|---|---|---|---|
| Avaliar | Primeira mordida | `mordida` | `#5d1223` | Publicou a primeira avaliação no noma. O começo de tudo. | nível único |
| Avaliar | Crítico | `critico` | `#7A2236` | Avaliações publicadas. Cada lugar ganha a sua opinião. | [5,25,50,100] |
| Avaliar | Fotógrafo | `fotografo` | `#2F4A57` | Fotos publicadas nas avaliações. Quem vê, já sente o sabor. | [10,50,150,400] |
| Avaliar | Pioneiro | `pioneiro` | `#4F5B32` | Foi a primeira pessoa a avaliar um lugar no noma. | [1,5,15,30] |
| Avaliar | Constância | `constancia` | `#A9502F` | Semanas seguidas com pelo menos uma avaliação. | [4,12,26,52] |
| Explorar | Explorador | `explorador` | `#4F5B32` | Lugares diferentes visitados e avaliados. | [10,30,75,150] |
| Explorar | Viajante | `viajante` | `#2F4A57` | Cidades diferentes com pelo menos uma avaliação. | [2,5,10,20] |
| Explorar | Paladar | `paladar` | `#3A2A3A` | Tipos de cozinha diferentes avaliados. | [3,8,15,25] |
| Explorar | Freguês | `fregues` | `#7A2236` | Visitas ao mesmo lugar. A casa já sabe o seu pedido. | [3,5,10,20] |
| Ocasiões | Madrugador | `madrugador` | `#A9502F` | Avaliações de cafés, padarias e brunches. | [3,10,25,50] |
| Ocasiões | Boêmio | `boemio` | `#2A2540` | Noites em bares e coquetelarias. | [5,20,50,100] |
| Ocasiões | Boteco raiz | `boteco` | `#5d1223` | Botecos avaliados: chope gelado e petisco no balcão. | [3,10,25,50] |
| Ocasiões | Formiguinha | `formiguinha` | `#B5646B` | Sobremesas e docerias avaliadas. | [3,10,25,50] |
| Ocasiões | Gourmet | `gourmet` | `#2A2540` | Restaurantes de alta gastronomia e menus-degustação. | [1,5,10,25] |
| Social | Influente | `influente` | `#A9502F` | Curtidas recebidas nas suas avaliações. | [25,100,500,2000] |
| Social | Mesa cheia | `mesa` | `#4F5B32` | Visitas com amigos marcados na avaliação. | [3,10,25,60] |
| Social | Curador | `curador` | `#3A2A3A` | Listas públicas criadas para outras pessoas seguirem. | [1,3,10,25] |
| Tempo | Veterano | `veterano` | `#5d1223` | Anos de noma. Como um bom vinho, melhora com o tempo. | [1,2,3,5] |

As ilustrações são SVG (viewBox 160×120) desenhados dentro do canvas. Para extrair, abra `fonte-canvas/Conquistas-Catalogo.dc.html` e copie os `<svg>` de cada carta. Cada carta tem fundo na cor da coluna "Cor".
Conquistas com marca de progresso mostram uma barra até a próxima meta. Estado bloqueado/não conquistado: **a definir** (não está no design).
