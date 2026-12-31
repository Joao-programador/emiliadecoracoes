# DESIGN.md — App de Design de Interiores

> Documento de direção visual. Objetivo: um app que pareça projetado por um estúdio de arquitetura, não gerado por template. A interface é a primeira amostra do gosto que o produto promete entregar.

---

## 1. Conceito central

**Modernismo quente brasileiro.**

A referência-mãe é a arquitetura moderna brasileira — Niemeyer, Lina Bo Bardi, Burle Marx, Sergio Rodrigues — traduzida para interface: estrutura clara e racional, mas com madeira, pedra, planta, luz e curva. Nada de minimalismo frio escandinavo genérico nem de bege de Pinterest.

Frase-guia: **"a casa como material, não como cenário"**.

Três palavras que toda tela deve transmitir: **habitável, tátil, autoral**.

---

## 2. Referências (e o que roubar de cada uma)

### Arquitetura e interiores

| Referência | O que aproveitar na UI |
| --- | --- |
| **Modernismo brasileiro** (Niemeyer, Lina Bo Bardi, Burle Marx) | Curvas generosas convivendo com grade rigorosa; verde como cor estrutural, não enfeite; concreto aparente = neutros quentes com textura |
| **Sergio Rodrigues / mobiliário brasileiro** | Madeira média (freijó, cumaru) como cor de destaque; formas orgânicas nos cards e botões |
| **Japandi** (japonês + escandinavo) | Respiro, móveis baixos, paleta neutra quente, marcenaria limpa sem puxador — traduzir em espaçamento generoso e poucos elementos por tela |
| **Wabi-sabi** | Imperfeição controlada: bordas não perfeitamente simétricas, texturas de papel/cerâmica, nada de brilho plástico |
| **Bauhaus** | Grade, hierarquia tipográfica forte, cor primária usada com intenção — a espinha dorsal racional do layout |
| **Le Corbusier — Polychromie Architecturale** | Sistema de cores pensado para arquitetura: cores que combinam entre si por construção. Modelo mental para os tokens |
| **Art Déco revisitado** | Latão, geometria, arcos — usar com parcimônia em detalhes premium (selos, divisórias, ícones) |
| **Biofilia** | Planta e luz natural como elemento estrutural das fotos e ilustrações, não como clipart |
| **Memphis (anos 80)** | Só como tempero: um acento gráfico inesperado por tela, nunca a base |

### Produtos digitais (para estudar, não copiar)

- **Houzz / Pinterest** — descoberta visual por imagem grande; o que evitar: feed infinito sem hierarquia.
- **IKEA Place / Planner 5D / Homestyler** — visualização de ambiente; o que evitar: UI de ferramenta CAD fria.
- **Revistas digitais de arquitetura (ArchDaily, Dezeen, Casa Vogue)** — fotografia editorial em tela cheia, tipografia grande, muito branco quente. É o tom mais próximo do desejado.

### Tendências 2026 que sustentam a direção

- Minimalismo quente / soft minimalism substituindo o cinza clínico.
- Cores terrosas profundas: terracota, ocre queimado, marrom chocolate, ferrugem, rosé empoeirado.
- Materiais naturais autênticos: madeira maciça, pedra bruta (travertino, quartzito), linho, cerâmica artesanal, latão envelhecido.
- Verde natural: sálvia, eucalipto, oliva, musgo.
- Neutros aconchegantes: areia, off-white quente, cogumelo, linho cru.

---

## 3. Paleta de cores

Regra de proporção: **60% rosa pastel e neutros rosados / 30% madeira, sálvia e vinho empoeirado / 10% acento rosa profundo ou latão**.
Tema claro como padrão. Nunca branco puro (#FFFFFF) nem preto puro (#000000) como superfície/texto principal.
O rosa é **pastel empoeirado** (blush, argila rosada, rosé), nunca rosa chiclete nem rosa bebê saturado — é o rosa de parede de cal, cerâmica e linho tingido, que conversa com madeira e verde sem infantilizar o app.

### Direção recomendada — "Rosé Pastel" (padrão, a pedido do João em 30/12/2026)

```css
:root {
  /* Superfícies — blush, pétala, papel rosado */
  --bg:            #FAF0EE; /* rosa pastel claríssimo, fundo principal */
  --surface:       #FFF9F7; /* cartão sobre o fundo */
  --surface-muted: #F6E3DE; /* áreas secundárias, trilhos */
  --surface-deep:  #EFD2CB; /* divisórias fortes, estados pressionados */

  /* Texto — vinho-marrom, nunca preto puro */
  --text:          #3A2426; /* títulos e corpo */
  --text-muted:    #85666A; /* metadados, legendas */
  --text-faint:    #B79CA0; /* placeholders, desativado */

  /* Rosa — a assinatura do app */
  --primary:       #D98E9E; /* rosa pastel: seleções, ícones ativos, destaques */
  --primary-deep:  #B85C73; /* rosa profundo: CTA principal, pressed */
  --primary-soft:  #F9E1E5; /* fundo de selos e chips selecionados */
  --rose-dust:     #E8B4B8; /* rosé empoeirado: apoio, gráficos, arcos */

  /* Contraponto — sálvia e madeira seguram o rosa no adulto */
  --sage:          #8FA382; /* verde-sálvia: sucesso, categorias, planta */
  --sage-soft:     #E4EBDD;
  --wood:          #B07D54; /* madeira clara: ícones, detalhes quentes */
  --wood-deep:     #8A5A38;
  --wood-soft:     #F3E4D3;

  /* Acento raro — latão envelhecido, detalhe premium */
  --brass:         #B08D4A;

  /* Bordas — rosadas, nunca cinza frio */
  --border:        #EFD9D4;
  --border-strong: #DDB8B2;

  /* Estados */
  --success:       #5F7F5C;
  --warning:       #C98A2D;
  --error:         #B3402E;
  --info:          #7A8CA3; /* azul-acinzentado discreto */
}
```

Como usar sem enjoar:

- **Fundo e cartões** vivem no pastel claríssimo (`--bg`, `--surface`): a tela inteira respira rosa sem gritar.
- **CTA e elemento ativo** usam `--primary-deep` (#B85C73), o rosa com corpo — pastel puro em botão some e reprova em contraste.
- **Sálvia e madeira** entram em ícones, categorias e fotos para equilibrar: rosa + verde-folha + madeira é a combinação de interiores que funciona há um século.
- **Texto** em vinho-marrom (#3A2426) mantém leitura e sofisticação; rosa em texto só em título grande ou rótulo.
- Contraste: `--text` sobre `--bg` ≈ 12:1; branco quente sobre `--primary-deep` ≈ 4,6:1 (AA para botão); `--primary` pastel é cor de superfície/destaque, não de texto pequeno.

### Direções alternativas (para testar)

**A. Japandi Claro** — mais silencioso, premium minimalista
`bg #F5F0E8 · surface #FCF9F3 · text #33302B · primary #6B7A5E (musgo) · wood #C4A484 (carvalho claro) · accent #B56545 (argila) · border #E6DCCB`

**B. Déco Noturno** — escuro sofisticado, para modo noturno ou seção premium
`bg #1C1A17 · surface #26221D · text #EDE4D3 · primary #C9A45C (latão) · accent #8C4A32 (ferrugem) · sage #7D8C74 · border #3A342B`

**C. Galeria Contemporânea** — branco de museu com um acento forte, editorial
`bg #FAF8F4 · surface #FFFFFF · text #1E1C19 · primary #232323 · accent #D94F2B (vermelho-telha) · wood #B98A5E · border #E8E2D8`

**D. Casa Brasileira** — a direção terrosa original, sem rosa dominante
`bg #F7F1E8 · surface #FFFBF4 · text #2B211A · primary #3E5C48 (verde-folha) · wood #A9713F (freijó) · accent #C05B2E (terracota) · border #E2D4C2`

Recomendação atual: nascer com **Rosé Pastel** no claro. Para modo escuro futuro, derivar do Déco Noturno trocando o latão dominante por rosa profundo sobre fundo vinho-marrom — mesma família, sem virar outro app.

---

## 4. Tipografia

Duas famílias no máximo. A serifada carrega a alma editorial; a sem serifa carrega a função.

- **Display / títulos:** serifada contemporânea com caráter — *Fraunces* (variável, tem eixo de "maciez" perfeito para o tema), *Libre Caslon* ou *Playfair Display* (mais clássica). Fraunces é a primeira escolha: parece madeira e pedra, não banco.
- **Texto / UI:** sem serifa humanista — *Inter*, *Public Sans* ou *Archivo*. Inter pela legibilidade em tamanhos pequenos.
- **Números** (medidas, orçamentos, m²): tabular sempre (`font-variant-numeric: tabular-nums`). Medida desalinhada em app de interiores é pecado mortal.

Escala (mobile-first, razão \~1.25):

```
Display  40/44  Fraunces 560
H1       32/36  Fraunces 560
H2       24/30  Fraunces 540
H3       19/25  Inter 650
Body     16/25  Inter 400
Small    14/20  Inter 400
Caption  12/16  Inter 550, tracking +0.04em, caixa alta só em rótulos
```

Títulos com `text-wrap: balance`; corpo com largura máxima de \~65 caracteres.

---

## 5. Forma, espaço e textura

- **Grade de 8px** (4px para microajustes). Margem lateral mobile: 20px. Respiro é material de projeto: na dúvida, mais espaço, não mais elemento.
- **Raios de borda:** cards 20px, botões 999px (pílula) ou 14px, imagens 16px, selos 999px. Curva generosa = Niemeyer; canto vivo só em divisórias e tabelas de medida.
- **Arco como assinatura:** usar o arco (topo arredondado, base reta — `border-radius: 999px 999px 16px 16px`) em imagens de destaque, avatares de ambiente e tela de boas-vindas. É o gesto visual que separa o app de qualquer concorrente.
- **Sombras:** quentes e difusas, nunca cinza-azuladas. Ex.: `0 12px 32px rgba(84, 58, 32, 0.14)`. Elevação por tom de superfície antes de sombra.
- **Textura:** grão sutil de papel/reboco sobre o fundo (ruído a 2–3% de opacidade) e, em áreas de destaque, textura de linho ou travertino em baixa opacidade. Sem textura, o bege vira "template bege".
- **Bordas:** 1px na cor `--border`; nunca borda cinza fria.

---

## 6. Fotografia e imagem

A foto é o produto. Regras:

- Luz natural, hora dourada ou janela lateral; nada de flash de imobiliária.
- Ambientes vividos: planta, livro, tecido amassado de leve. Casa de revista sem gente parece showroom.
- Pessoas de costas ou de perfil, em escala com o ambiente (referência de proporção), sem pose de banco de imagem.
- Tratamento: quente, pretos levemente levantados, saturação contida. Um preset único para todas as fotos do app.
- Proporções: 4:5 para cards de ambiente, 16:10 para capas, 1:1 para materiais/amostras.
- Amostras de material (madeira, pedra, tecido) sempre em foto macro com textura visível — é o "catálogo de amostras" do arquiteto.

---

## 7. Componentes

- **Botão primário:** pílula rosa profundo (`--primary-deep`), texto branco quente, altura 52px mobile. Um por tela.
- **Botão secundário:** pílula vazada com borda `--border-strong`, texto `--text`, fundo transparente.
- **Card de ambiente:** foto 4:5 em arco ou raio 20, título em Fraunces sobre a foto com véu quente (gradiente marrom, não preto), metadados em caption caixa alta.
- **Card de material:** amostra quadrada com textura, nome + origem ("Freijó maciço", "Travertino nacional"), selo de preço/m² em tabular.
- **Chips de estilo:** pílulas `--surface-muted`; selecionado vira `--primary-soft` com texto `--primary-deep` e borda `--primary`. Categorias podem ter cor própria dessaturada (sala = rosé, quarto = sálvia, cozinha = ocre, banho = azul-acinzentado) — cor como sistema, não arco-íris.
- **Navegação inferior:** fundo `--surface` com grão, ícone ativo em `--primary-deep` com ponto rosa pastel; no máximo 5 itens.
- **Inputs:** fundo `--surface`, borda `--border`, foco com anel `--wood` a 2px. Rótulo acima, nunca só placeholder.
- **Estados vazios:** ilustração de planta baixa ou arco vazio + frase humana ("Nenhum ambiente ainda. Comece pela sala?"), nunca robôzinho genérico.

---

## 8. Movimento

- Transições de 200–320ms, easing suave de saída (`cubic-bezier(0.22, 1, 0.36, 1)`), como porta bem regulada: nada quica.
- Entrada de cards: subir 8px + fade, escalonado por 40ms.
- Troca de ambiente/material: crossfade da foto mantendo o enquadramento — a sensação é de luz mudando no cômodo.
- Respeitar `prefers-reduced-motion` sempre.

---

## 9. Voz e microcopy

Tom de arquiteto bom de conversa: preciso nas medidas, caloroso no resto. Português brasileiro direto, sem jargão de startup.

- "Sua sala tem 18 m². Dá pra ousar no sofá." > "Otimize seu espaço com soluções inteligentes."
- Verbos concretos: montar, testar, trocar, guardar. Evitar: desbloquear, potencializar, jornada, experiência imersiva.

---

## 10. Anti-padrões (o que faz parecer IA/template)

- Gradiente roxo-azul, glassmorphism genérico, emoji como ícone.
- Bege sem textura e sem contraste — o "sad beige" de feed.
- Cinza frio (#F5F5F7 estilo Apple) como fundo: mata o calor do tema.
- Três cards idênticos com ícone + título + textinho em toda tela.
- Serifada só no logo e Inter em tudo o resto — a Fraunces precisa aparecer nos títulos de verdade.
- Foto de ambiente perfeito demais, sem vida, com luz de render 3D.
- Cor de acento em tudo: o rosa profundo é tempero; se tudo grita, nada grita.

---

## 11. Checklist de decisão (para fechar a identidade)

1. Direção: Rosé Pastel (escolhida em 30/12/2026) — intensidade do rosa está certa ou quer mais/menos pastel?
2. Modo escuro Déco Noturno entra já na v1 ou depois?
3. O arco vira assinatura oficial (ícone do app inclusive)?
4. Fotografia própria/curada ou banco com preset quente?
5. Categorias com cor própria dessaturada: sim ou paleta única?

---

*Fontes de tendência consultadas em 30/12/2026: levantamentos de interiores 2026 (minimalismo quente, terrosos profundos, materiais naturais, japandi, biofilia) e referências de UI 2026 (paleta "warm minimalism", tokens semânticos, regra 60-30-10).*

---

## 12. Aplicação ao app real — Emilia Decorações (visto em vídeo em 30/12/2026)

O app é um **editor 3D de ambientes** (quarto, cozinha e banheiro) em tela cheia: catálogo à esquerda (443 itens, filtros Chão/Parede/Prateleira-Mesa, busca, cards com medida e "+ Colocar"), abas Catálogo / Ambiente / Na Cena / Opções, seletor de cômodo no topo (Casa Toda, Quarto, Cozinha, Banheiro, Quintal, Planta), ações Andar (1,60 m) / Arquiteta IA / Desfazer / Salvar, e cena 3D isométrica ocupando o resto da tela. A UI atual já é quente (bege + terracota); a migração para Rosé Pastel é troca de tokens, não redesenho.

### Mapa token → elemento

| Elemento | Hoje (aprox.) | Rosé Pastel |
| --- | --- | --- |
| Fundo da cena 3D | bege `#F3EDE2` | `--bg` `#FAF0EE` — blush claríssimo; a casa branca ganha contraste sem endurecer |
| Painel esquerdo / cards | branco quente | `--surface` `#FFF9F7`, borda `--border`, raio 16–20 |
| Aba ativa (Catálogo) | terracota | `--primary-deep` `#B85C73` no texto e sublinhado |
| Chip de cômodo ativo (Quarto) | contorno terracota | fundo `--primary-soft`, borda `--primary`, texto `--primary-deep` |
| Botão Andar (1,60 m) | terracota sólido | `--primary-deep` sólido, texto `#FFF9F7` — continua sendo o CTA da tela |
| Botões Arquiteta IA / Desfazer / Salvar | vazados bege | vazados `--border-strong`, texto `--text`; hover `--surface-muted` |
| "+ Colocar" nos cards | terracota | `--primary-deep`, peso 650 |
| Selo de tipo (Chão/Mesa/Parede) | bege | `--surface-muted` com texto `--text-muted`; Mesa pode usar `--sage-soft` |
| Busca e inputs | branco/borda bege | `--surface`, foco com anel `--primary` |
| Dica inferior ("Clique em um móvel…") | pílula branca | `--surface` com sombra quente, texto `--text-muted` |
| Título "Emília Decorações" | serifada escura | Fraunces em `--text`, subtítulo em `--text-muted` |

### Cena 3D (não pintar a casa de rosa por acidente)

- **Paredes e piso da cena** continuam neutros (branco quente, mosaico original): o rosa mora na interface e nos objetos que a usuária escolhe (já há cama rosa e fone rosa na parede — a paleta conversa com a cena real).
- **Seleção de móvel** na cena: contorno/realce em `--primary` com halo suave, em vez de azul de editor CAD.
- **Grade de 10 cm**: linhas em rosé bem claro (`#EFD2CB` a 40%), some no fundo sem brigar com o piso.
- **Iluminação da cena** (Dia Claro / Tarde Quente / Noite LED): manter; no modo Tarde Quente, o fundo blush reforça a luz dourada.
- **Miniaturas do catálogo**: fundo `--surface-muted` rosado atrás do móvel, para o catálogo inteiro parecer uma prateleira da mesma loja.

### Prioridade de implementação

1. Trocar os tokens globais (fundo, painel, acento) — 80% do efeito com 20% do esforço.
2. Chips de cômodo e aba ativa no rosa.
3. Realce de seleção na cena 3D.
4. Miniaturas do catálogo com fundo rosado.
5. Fraunces no título e nos nomes de ambiente, se ainda não estiver.

### Logo personalizada (conceitos gerados em 30/12/2026)

Arquivo: `logo-conceitos.webp` (folha com 3 opções na paleta Rosé Pastel).

1. **Arco + poltrona + planta** — usa o arco-assinatura do app; "Emília" em serifada grande, "DECORAÇÕES" espaçado. Recomendada como logo principal: funciona no topo do painel, em tela de abertura e em material impresso.
2. **"E" de prateleiras** — as três prateleiras de madeira formam o E de Emília, com vaso e planta no topo, dentro de círculo rosa pastel. Recomendada como ícone do app/favicon, simplificando (só o E + vaso, sem texto) para ler bem em tamanho pequeno.
3. **Planta baixa em coração** — a casa vista de cima dentro de um coração. Conceito afetivo e inteligente, mas detalhe demais para logo: em tamanho pequeno vira ruído. Guardar como ilustração de tela vazia/boas-vindas, não como marca.

Regras: logo sempre em `--primary-deep` + `--text` sobre fundo claro rosado, ou versão clara sobre `--primary-deep`; nunca sobre foto sem véu; área de respiro mínima = altura da letra "E"; não esticar, não trocar a serifada, não adicionar sombra.

## Atualização 30/12/2026 — logo e aba Opções

- Logo final escolhida: conceito 1 (arco + poltrona + planta), grafia **Emilia Decorações** (sem acento no i). Arquivos: `logo-emilia-decoracoes.svg` (vetor, fundo transparente) e `logo-emilia-decoracoes.webp`.
- Aba **Opções** (vista na última versão): toggles de Grade de 10 cm, Paredes automáticas, Porta de alumínio; Desempenho 3D (Modo Leve); Nuvem e Backup (Sincronizar com GitHub, Exportar/Importar JSON); Restaurar ambiente. Mapeamento Rosé Pastel: toggles ligados em `--primary-soft` com texto `--primary-deep`; CTA Sincronizar em `--primary-deep`; Restaurar em fundo rosé claro com texto de perigo vinho; demais botões em `--surface` com borda `--border`.
- Trocar o título da interface de "Emília" para "Emilia" para bater com a logo.
- Filtros do Catálogo viraram dropdowns (Encaixe: Todos 443 / Chão 212 / Parede 95 / Prateleira-Mesa 127 / Teto 9; e Categoria). Mapeamento: campo em `--surface` com borda `--border`, item selecionado em `--primary-soft` com check `--primary-deep`, contadores em pílula `--surface-muted` com texto `--text-muted`.