# 01 · Design system do noma

Fonte visual: `screens/app/*.png`. Valores exatos: `tokens/theme.ts` e `fonte-canvas/*.dc.html` (CSS inline).

## Marca
- Nome: **noma** (minúsculo). Wordmark em linha única (monoline) com uma **mordida no "o"** (conceito J). Ícone do app: wordmark bordô `#5d1223` sobre branco. Arquivos em `screens/marca/` (Icone-App, Conceito-J).
- Rede social para bares e restaurantes. Tom: caloroso, gastronômico, limpo e minimalista.

## Cores
| Token | Hex | Uso |
|---|---|---|
| brand | `#5d1223` | cor primária, botões, estrelas, destaques |
| brandLight | `#7a2236` | topo do degradê do botão primário |
| brandDark | `#3e0b17` | pressed/hover |
| ink | `#2a0a12` | texto principal |
| inkSoft | `#4a2a30` | texto em tabs inativas |
| inkMuted | `#7a5a60` | labels, texto secundário |
| inkFaint | `#8a6a70` | texto de apoio (contraste mínimo) |
| cream | `#FBF8F5` | fundo das telas |
| sand | `#F7F0EA` | superfícies suaves |
| line | `#E9CFCB` | bordas, divisores |
| starOff | `#E6D9D3` | estrela vazia |
| mustard / gold / bronze | `#E3A33B` / `#D9A93A` / `#C98552` | conquistas, destaques |

## Tipografia
- **Fraunces** (serifada) para títulos, nome de lugar, números de nota e citações. Pesos 500 e 600; itálico 500 para citações.
- **Inter** para todo o resto. Pesos 400, 500, 600.
- Escala usada: 10–11 (legendas/badges), 12 (labels em caixa alta com letter-spacing 0,08em), 14 (corpo), 15 (corpo grande/botões), 20–22 (títulos de seção/tela). Números de nota grandes: Fraunces 40–48.
- Expo: `@expo-google-fonts/fraunces` e `@expo-google-fonts/inter` com `useFonts` + `expo-splash-screen`.

## Espaçamento e raios
- Margem lateral da tela: **20**. Gap padrão entre itens: **12**. Padding de card: 14–16.
- Raios: chips e botões **pílula (99)**; cards **20**; cards grandes **28**; sheets **30**; campos **16**; thumbs **12**.

## Liquid Glass (receitas)
O noma usa vidro em: **tab bar, botões redondos do topo (voltar, salvar, compartilhar, engrenagem), cards sobre foto, sheets e campos**. Há 4 variações (ver `tokens/theme.ts → glass`):
1. **light** – branco translúcido (86%→54%), blur 26, borda branca, sombra suave. Tab bar, botões sobre fundo claro, sheets.
2. **clear** – quase transparente (30%→8%→16%) com borda branca 48%. Sobre fotos e fundos bordô.
3. **dark** – bordô escuro translúcido (58%→36%), borda branca 24%. Badges e legendas sobre foto (garante contraste).
4. **tint** – degradê sólido bordô `#7a2236 → #5d1223` com brilho interno no topo. Botão primário e botão "+" central.

Todas levam um brilho radial no canto superior esquerdo (highlight) e uma borda interna superior branca.

**Implementação sugerida no Expo**
- iOS 26+: preferir o vidro nativo (`expo-glass-effect`, `GlassView`; checar `isLiquidGlassAvailable()`). Verifique a doc do seu SDK.
- Fallback (iOS antigo e Android): `expo-blur` (`BlurView`) + `expo-linear-gradient` + `View` com borda de 1px e sombra. Criar um componente único `<Glass variant="light|clear|dark|tint">` que escolhe a implementação.
- Em Android o blur é caro: use poucas superfícies de vidro por tela e aumente a opacidade do gradiente como compensação.

## Ícones
Traço de 1,9–2,2, `round` nas pontas, 24×24. Conjunto usado: back, close, search, bookmark, plus, check, gear, pin, phone, heart, bell, chevron, edit, list, users, camera, mail, lock, share. Os paths SVG estão em `fonte-canvas/` (procure `<path d=` dentro das telas). Use `react-native-svg`.

## Estrelas (nota)
Estrela de 5 pontas arredondada (path `M12 2.8l2.75 5.6 6.15.9-4.45 4.35 1.05 6.1L12 16.85 6.5 19.75l1.05-6.1L3.1 9.3l6.15-.9z`, viewBox 24). Cor cheia `#5d1223`, vazia `#E6D9D3`. **Preenchimento parcial**: nota 4,5 = 4 estrelas e meia; 4,2 = quatro e 20% da quinta. Em Criar avaliação as estrelas são **entrada** (toque); nas demais telas, só exibição.
