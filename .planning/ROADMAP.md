# Roadmap — Emília Decorações (Studio 3D)

## Invariantes Travadas
- Preservar `simulador_3d_da_casa_quarto_cozinha_banheiro.html` e `gemini-code-1798673732089.js` intactos.
- Dimensões travadas: Quarto (`3,10×3,50×2,60 m`), Cozinha (`2,85×3,60×2,65 m`, `-0,30 m`), Banheiro (`1,08×2,38×2,35 m`, `+0,12 m`).
- `KITCHEN_ANCHOR`, `BATH_ANCHOR`, 51 itens base do `CATALOG`, 9 `ORIGINAL_META`, `STORAGE_KEY = 'minha_casa_3d_criativo_v5'` e `fpMode` (1,60 m) 100% preservados.
- Assets 100% procedurais (`CanvasTexture`, `RoomEnvironment`, `RoundedBoxGeometry` de `three@0.164.1/addons/`).
- Stack sem Node.js: ES Modules locais + Python `http.server`.

## Fases
- [x] **Fase 1:** Modularização ES Modules (`index.html`, `css/studio.css`, `js/*`) + correção dos 5 bugs reais (parallax dinâmico `floorPlane`, `duplicateSelected()` por cômodo, `userData.tintable` seletivo em `cz_*`/`bn_*`, boot instantâneo + thumbnails lazy via `IntersectionObserver` máx. 2/frame sem `PointLight`, `disposeObject3D` + cache `plaidTex` + undo nos sliders + gizmo paralelo à parede).
- [x] **Fase 2:** Upgrade Visual PBR (`RoomEnvironment` + `PMREMGenerator`, `bumpMap`/`roughnessMap` nos pisos/reboco/PVC calibrados por `refs/`, repeat alinhado na cozinha, presets móveis madeira/tecido/tapete/metal compatíveis com `tintMats`, `RoundedBoxGeometry`, frustum direcional cobrindo os 3 cômodos e sombras de contato).
- [x] **Fase 3:** Merge de `EXTRA_CATALOG` (334 itens → 385 + 9 originais), 5 novas categorias (`storage`, `appliances`, `tech`, `bath_laundry`, `extras`), suporte completo a `ceiling` ("Teto"), 14 fábricas paramétricas + `MODEL_RECIPES[id]` em paralelo.
- [x] **Fase 4:** Direção de arte Clara e Editorial (`DESIGN.md`), limpeza `/impeccable` + `/antislop` + `/design-taste-frontend`, auditoria de contraste WCAG, teclado/foco, reflow mobile, cabeçalho em linha única (`1440×900`), click-through completo e Delivery Gate PASS/FAIL.
- [x] **Fase 5:** `Arquiteta IA` via Gemini REST (`gemini-helium` padrão + override e seletor de modelo em `localStorage`), chave local gitignored (`js/ai_config.local.js`), `create_catalog_item` persistente (`minha_casa_3d_custom_catalog_v1`) com badge `IA / Custom`, Export/Import JSON, fallback Copiar/Colar JSON e `pushUndo()` único por mensagem.
- [x] **Fase 6:** Integração do módulo adicional (`js/quintal.js` com 8 itens `qt_*`, janela alinhada sem Z-fighting, cutaway, luzes, `fpMode`/minimapa e Arquiteta IA) + sincronização na nuvem via GitHub API (`js/github_sync.js` + `state/studio_state.json`) e publicação via GitHub Pages.
- [x] **Fase 7:** Modo 1ª pessoa interativo (selecionar/arrastar/carregar com `G` e catálogo em FP), UI enxuta com 4 abas e cabeçalho de 4 botões, pia do banheiro com fundo sólido, quintal sem teto (céu aberto), 50 novos modelos 3D (18 plantas botânicas realistas + 32 prateleiras empilháveis multi-andar e decorações), otimização pesada de GPU/FPS (`Modo Leve`, remoção de `MeshPhysicalMaterial`/`transmission`, sombras sob demanda), correção de Z-fighting no degrau do banheiro e filtros do catálogo em Select + Combobox customizados com busca interna.
