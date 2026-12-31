# DESIGN.md: Emília Decorações (Studio 3D)

## Surface & Mode
- **Mode:** Operate (aplicativo de decoração 3D para uso diário por pessoa não técnica).
- **Design Read:** Reading this as: 3D interior decoration studio web app for everyday non-technical users, in a Light Editorial Architectural Studio style, dial ENERGY 1 / RHYTHM 2 / MOTION 1.
- **Identity:** Estúdio claro de arquitetura e decoração residencial. O modelo 3D ocupa o centro absoluto sobre um fundo diurno quente de papel de planta (`#ECE7DF`); a interface se comporta como uma prancheta editorial silenciosa, com contraste nítido e um único acento terracota.

## Color System
Máximo de 2 neutros principais + 1 acento intencional + semântica destrutiva (sem roxo, sem neon, sem gradientes decorativos).

| Token | Hex | Uso | Contraste verificado |
|---|---|---|---|
| `--bg-canvas-day` | `#ECE7DF` | Fundo 3D no modo Dia Claro | Fundo neutro quente |
| `--bg-canvas-warm` | `#E5DCCB` | Fundo 3D no modo Tarde Quente | Fundo neutro âmbar |
| `--bg-canvas-cozy` | `#1B2230` | Fundo 3D no modo Noite LED | Contraste noturno |
| `--surface-paper` | `#FAF8F4` | Header, sidebar, cards modais e drawer IA (sólidos) | Base clara |
| `--surface-stone` | `#F1EDE5` | Cartões do catálogo, inputs, chips inativos, controles | Base secundária |
| `--ink-primary` | `#1C1917` | Títulos, nomes de itens, textos principais | 16.49:1 em `#FAF8F4`, 14.98:1 em `#F1EDE5` |
| `--ink-muted` | `#57534E` | Medidas, descrições, dicas, rótulos secundários | 7.19:1 em `#FAF8F4`, 6.53:1 em `#F1EDE5` |
| `--border-hairline` | `#DDD6CA` | Divisórias internas e bordas estruturais | Sutil |
| `--border-control` | `#7A736A` | Bordas de botões, inputs e controles interativos | ≥ 3.0:1 não-texto (verificado) |
| `--accent` | `#A94E2B` | Ação primária, aba ativa, seleção e anel de foco | 5.51:1 com `#FFFFFF` |
| `--accent-hover` | `#8F3F20` | Hover da ação primária | 7.24:1 com `#FFFFFF` |
| `--accent-ink` | `#9A4221` | Texto de acento sobre papel claro | 6.24:1 em `#FAF8F4` |
| `--accent-tint` | `#F6EBE5` | Fundo de estado ativo / badge `IA / Custom` | 6.18:1 com `#8F3F20` |
| `--danger-ink` | `#B91C1C` | Ações destrutivas (`Excluir`, `Restaurar original`) | 5.91:1 em `#FEF2F2` |
| `--danger-tint` | `#FEF2F2` | Fundo suave para estado destrutivo | Semântico |

## Typography
- **Display / Editorial (uso restrito):** `Newsreader`, Georgia, serif apenas no nome da marca (`Emília Decorações`) e nos títulos de modais/drawer (`Pré-visualização 3D`, `Arquiteta IA`, `Configurações da IA`).
- **UI & Dados:** `Plus Jakarta Sans`, system-ui, sans-serif em todos os controles, abas, cards, botões e formulários. Motivo: excelente legibilidade em tamanhos compactos de ferramenta e contraste caloroso com a serifa editorial.
- **Números:** `font-variant-numeric: tabular-nums` em medidas (`cm`, `m`), ângulos (`°`), escalas (`%`) e contagens.
- **Escala fixa em `rem`** (sem uppercase espaçado artificial e sem `clamp()` em controles).

## Elevation, Glass Cap & Radius
- **Radius:** `12px` painéis e modais, `8px` cards e inputs, `6px` botões e filtros, `999px` exclusivamente nos swatches circulares de cor.
- **Glassmorphism (R-10 dose cap):** no máximo 2 elementos flutuantes translúcidos sobre o 3D (`#inspector` e barra superior de `#fp-hud`, usando `rgba(250, 248, 244, 0.92)` e `backdrop-filter: blur(10px)`). Sidebar, header, cards, modais e drawer da Arquiteta IA são superfícies sólidas `#FAF8F4`.
- **Sombras:** apenas sombra suave de elevação com offset vertical (`0 8px 24px rgba(28, 25, 23, 0.09)`) nos painéis flutuando sobre o canvas. Zero glow colorido, zero pontos pulsantes infinitos.

## Accessibility & States
- **Foco visível (R-32):** `:focus-visible { outline: 2px solid #A94E2B; outline-offset: 2px; }` em todos os controles.
- **Teclado:** `Escape` fecha `preview-modal`, `ai-settings-modal`, `ai-drawer` e desseleciona o `inspector`.
- **Mobile (R-03):** zero overflow horizontal em `390px` e `320px`; alvos de toque ≥ `44×44 px` abaixo de `768px`.
- **Estados completos (R-27):** estado vazio do Inventário com botão `Limpar filtros`, estado vazio da aba `Na Cena`, shimmer quente de carregamento para miniaturas lazy, caixa de erro com botão `Recarregar cena`, e feedback textual claro para erros de rede/CORS/429/chave na Arquiteta IA.
- **Copy (R-02):** português natural sem travessões (`—`) e sem jargões técnicos desnecessários.

## Decision Log (R-31)
- **Por que claro e editorial?** Ferramenta de decoração residencial usada no dia a dia por pessoa não técnica pede atmosfera de revista/estúdio de arquitetura à luz do dia, sem estética escura de jogo.
- **Por que terracota `#A94E2B`?** Ecoa materiais quentes da casa (cerâmica, madeira, linho), foge do azul/roxo genérico e atinge 5.51:1 com texto branco.
- **Por que sólido na barra lateral e no chat?** Garante contraste real AA sobre qualquer ângulo da cena 3D e respeita o limite de translucidez (R-10).
- **Por que `Newsreader` + `Plus Jakarta Sans`?** Marca e cabeçalhos ganham caráter editorial enquanto rótulos, medidas e botões mantêm clareza instantânea.
