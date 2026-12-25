# 01 · Design system do noma

Fonte visual: `screens/app/*.png`. Valores exatos: `tokens/theme.ts` e `fonte-canvas/*.dc.html` (CSS inline).

## Marca
- Nome: **noma** (minúsculo). Wordmark em linha única com uma **mordida no "o"** (conceito J). Ícone do app: wordmark bordô sobre branco (`screens/marca/Icone-App.png`).
- Tom: caloroso, gastronômico, limpo e minimalista.

## Cores
Cada token existe em duas paletas (`colors.light` e `colors.dark`). Componentes **nunca** usam hex direto: leem de `useTheme().colors`.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `bg` | `#FBF8F5` | `#16080C` | fundo das telas |
| `surface` | `#FFFFFF` | `#231117` | superfícies sólidas |
| `ink` | `#2a0a12` | `#F7ECE8` | texto principal e **número da nota** |
| `inkSoft` | `#4a2a30` | `#B79AA0` | abas inativas |
| `inkMuted` | `#7a5a60` | `#B79AA0` | labels e texto secundário |
| `brand` | `#5d1223` | `#E9A3B1` | ações, links, ícones de destaque (no escuro vira rosado para ter contraste) |
| `tintFrom` / `tintTo` | `#7a2236` / `#5d1223` | `#8A2A41` / `#6A1A2E` | degradê do botão primário e do "+" |
| `placeholder` | `#E8D8D0` | `#442A2F` | quadros "Foto" |
| `line` | `#E9CFCB` | `rgba(247,236,232,0.10)` | divisores |
| `star` | `#F2C94C` | `#F2C94C` | **estrela de nota (igual nos dois temas)** |
| `starOff` | `#E6D9D3` | `#432B30` | estrela vazia |

Cores fixas (não mudam com o tema): conquistas `bronze #C98552`, `silver #A9B1B9`, `gold #D9A93A`, `platinum #9FC7C9`; `mustard #E3A33B`; `tomato #C2452D`; `olive #8BA05A`.

## Tipografia
- **Fraunces** (serifada) para títulos, nome de lugar, números grandes e citações. Pesos 500/600, itálico 500 para citações.
- **Inter** para todo o resto. Pesos 400, 500, 600.
- Escala: 10–11 (legendas), 12 (labels em caixa alta, letter-spacing 0,08em), 13–14 (corpo), 15 (corpo grande/botões), 19–22 (títulos de seção), 34 (título de aba), 40–48 (nota grande).
- Expo: `@expo-google-fonts/fraunces` e `@expo-google-fonts/inter` com `useFonts` + `expo-splash-screen`.

## Espaçamento e raios
Margem lateral **20**; gap padrão **12**; padding de card 14–16. Raios: chips e botões **99**; cards **20–22**; cards grandes **28**; sheets **30**; campos **16**; thumbs **12–20**.

## Liquid Glass (receitas)
Usado em: tab bar, botões redondos do topo, cards sobre foto, sheets e campos. Quatro variantes em `tokens/theme.ts → glass`:
1. **light** – claro: branco translúcido (86%→54%), blur 26, borda branca. Escuro: bordô-escuro translúcido (`rgba(62,30,38,.80)→rgba(38,18,24,.64)`), borda branca 14%.
2. **clear** – quase transparente, para fotos e fundos bordô (igual nos dois temas).
3. **dark** – bordô escuro translúcido (58%→36%), borda branca 24%. Badges e legendas **sobre foto** (garante contraste; igual nos dois temas).
4. **tint** – degradê sólido do `brand` com brilho interno no topo. Botão primário e "+" central.

Todas levam brilho radial no canto superior esquerdo e borda interna superior clara.

**Implementação no Expo**
- iOS 26+: vidro nativo (`expo-glass-effect`, `GlassView`; checar `isLiquidGlassAvailable()`; confirme na doc do seu SDK).
- Fallback: `expo-blur` (`BlurView`) + `expo-linear-gradient` + borda de 1px + sombra. Um único `<Glass variant>` escolhe a implementação.
- Android: blur é caro; use poucas superfícies por tela e aumente a opacidade do gradiente.

## Ícones
Traço 1,9–2,2, pontas `round`, grade 24×24, via `react-native-svg`. Usados: voltar, fechar, busca, marcador (bookmark), mais, check, engrenagem, pin, telefone, coração, chevron, editar, lista, pessoas, câmera, e-mail, cadeado, compartilhar. Os paths estão em `fonte-canvas/` (procure `<path d=`). **Não há ícone de sino.**

## Estrela e nota (regra única)
- Path (viewBox 24): `M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.1L12 16.85 6.5 19.75l1.05-6.1L3.1 9.3l6.15-.9z`.
- **Cheia `#F2C94C`** nos dois temas. **Vazia** `starOff` do tema.
- **Nota numérica** (cards, linhas, mapa, stories): `★ 4,8` = estrela amarela (≈0,8× o tamanho do número) + número em `ink`. Nunca número bordô sem estrela, nunca estrela branca.
- **Fileira de 5 estrelas** (avaliações): amarelas, com preenchimento parcial (4,5 = quatro e meia; 4,2 = quatro e 20% da quinta).
- Em `Criar-Avaliacao` as estrelas são **entrada** (toque); nas demais telas, só exibição.
- Sobre foto, a nota fica numa pílula `glass-dark` com a estrela amarela e o número branco.
