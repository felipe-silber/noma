# 04 · Modo escuro (única parte de Configurações)

Todas as telas do app têm versão escura: `screens/app/Nome-Dark.png`. A Configurações **só implementa a seção Aparência**.

## Comportamento
- Seletor segmentado com três opções: **Claro**, **Escuro**, **Automático** (padrão). Texto de apoio: "Automático segue o tema do seu celular."
- A troca é **imediata** em todo o app, sem reiniciar.
- A escolha é salva no aparelho (`expo-secure-store` ou AsyncStorage, chave `noma.theme` com `light | dark | system`).
- "Automático" acompanha o sistema com `useColorScheme()` e reage quando o usuário muda o tema do celular.
- Acesso: engrenagem do `Perfil` → `Configuracoes`. No PNG de `Configuracoes` há outras linhas (conta, privacidade, notificações, ajuda etc.): **ignore**; implemente somente Aparência.

## Implementação
1. `src/theme/theme.ts`: `lightColors`, `darkColors` e `glass` por tema (ver `tokens/theme.ts`).
2. `src/theme/ThemeProvider.tsx`:
```tsx
type Mode = 'light' | 'dark' | 'system';
// estado: mode (persistido) + esquema do sistema (useColorScheme)
// scheme = mode === 'system' ? (system ?? 'light') : mode
// expõe: { scheme, mode, setMode, colors, glass }
```
3. `useTheme()` em todo componente. Nada de `#hex` fora de `theme.ts`.
4. `StatusBar` `style` conforme o esquema; `app.json` com `"userInterfaceStyle": "automatic"`.
5. Imagens e ilustrações (conquistas, stories) usam as cores fixas; só o fundo e o texto mudam.
6. Estrela de nota continua `#F2C94C` nos dois temas.
7. Evitar piscar branco na abertura: leia a preferência salva antes de esconder a splash.

## O que muda no escuro
| Elemento | Claro | Escuro |
|---|---|---|
| Fundo | `#FBF8F5` | `#16080C` |
| Texto | `#2a0a12` | `#F7ECE8` |
| Texto secundário | `#7a5a60` | `#B79AA0` |
| Links/ícones de destaque | `#5d1223` | `#E9A3B1` |
| Quadros de foto | `#E8D8D0` | `#442A2F` |
| Vidro `light` | branco translúcido | bordô-escuro translúcido, borda branca 14% |
| Botão primário (tint) | `#7a2236→#5d1223` | `#8A2A41→#6A1A2E` |

## Teste
Abra cada tela nos dois temas e compare com `Nome.png` e `Nome-Dark.png`. Verifique contraste do texto secundário e dos chips selecionados.
