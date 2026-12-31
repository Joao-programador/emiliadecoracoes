// =============================================================================
// ARQUITETA IA: CLIENTE GEMINI REST, CONTEXTO ENXUTO E VALIDADOR DE ACOES
// =============================================================================
import {
  loadDefaultApiKey,
  getActiveApiKey,
  getOverrideApiKey,
  setOverrideApiKey,
  getActiveModel,
  setActiveModel,
  GEMINI_MODELS
} from './ai_config.js';
import {
  VALID_CATS,
  VALID_PLACEMENTS,
  VALID_ARCHETYPES,
  VALID_MATERIAL_PRESETS,
  normalizeCustomItem,
  saveCustomCatalog
} from './custom_catalog.js';
import {
  getMeta,
  getAllCatalogIds,
  getCustomItems,
  registerCustomItem
} from './catalog.js';
import { HALF_W, HALF_D, ROOM_H, getRoomAt, getFloorYAt, getCeilingYAt } from './constants.js';

const CURATED_CATALOG_HINTS = [
  'bed_single_box', 'bed_double_box', 'bed_queen_box', 'sofa_2p_compact', 'sofa_3p_slim',
  'armchair', 'pouf_round', 'desk_laptop', 'desk_compact_90', 'office_chair', 'chair_eames',
  'dresser_4', 'dresser_6_drawers', 'wardrobe_2d', 'wardrobe_3d', 'nightstand', 'tv_console',
  'tv_rack_slatted', 'industrial_shf', 'shelf_ladder_5', 'clothes_rack', 'headboard',
  'wall_shelf', 'art_trio', 'art_botanical', 'art_abstract_lg', 'mirror_full', 'mirror_round',
  'mirror_organic_lg', 'curtain_door', 'wall_clock', 'rug_rect', 'rug_round', 'rug_shaggy_200',
  'rug_sisal_natural', 'plant_monstera', 'plant_ficus_lyrata', 'plant_snake', 'plant_hanging',
  'plant_mini', 'lamp_table', 'lamp_floor', 'lamp_floor_tripod', 'led_strip', 'fairy_lights',
  'pendant_ind_metal', 'pendant_rattan_boho', 'plafon_wood_round', 'dining_table_round_80',
  'coffee_table_round', 'coffee_bar_cabinet', 'espresso_machine', 'pet_bed_round_plush'
];

export const SYSTEM_INSTRUCTION = [
  'Voce e a Arquiteta IA do estudio Emilia Decoracoes (simulador 3D residencial).',
  'Responda EXCLUSIVAMENTE em JSON valido (sem markdown) no formato:',
  '{"reply":"Resumo curto em portugues do que foi feito","actions":[...]}',
  'Comodos e limites (metros, eixo X/Z, Y=piso):',
  '- quarto: X [-1.45, 1.45], Z [-1.65, 1.65], piso 0, teto 2.60',
  '- cozinha: X [-1.35, 1.21], Z [2.05, 5.37], piso -0.30, teto 2.35',
  '- banheiro: X [0.41, 1.31], Z [-4.19, -1.99], piso 0.12, teto 2.47',
  '- quintal: X [-1.66, 0.05], Z [-3.92, -2.00], piso -0.025, teto 2.425',
  'Acoes permitidas em actions:',
  '1) create_catalog_item: {type,name,cat,placement,w,d,h,defaultColor,archetype,materialPreset,isSurface,surfaceHeight,isLight,spawnNow,room,x,z,parts?}',
  '   parts (objeto composto, ate 40 pecas): [{shape:"box|cyl|sphere",w,d,h,x,y,z,rx?,ry?,rz?,color?,preset?}] em metros, origem no centro do objeto, y = altura do centro da peca a partir do piso. Use parts quando o objeto pedido nao cabe em nenhum archetype: monte a forma real peca a peca (ex.: balanco = tabua box + 2 cordas cyl finas inclinadas; escada = 2 laterais box inclinadas rz + degraus box; varal = fio cyl horizontal rz=1.57 + roupas box finas penduradas).',
  '   cat: ' + VALID_CATS.join('|'),
  '   placement: ' + VALID_PLACEMENTS.join('|'),
  '   archetype: ' + VALID_ARCHETYPES.join('|'),
  '   materialPreset: ' + VALID_MATERIAL_PRESETS.join('|'),
  '2) add_item: {type,catalogId,room,x,z,y?,rotY?,color?,scale?}',
  '3) move_item: {type,uid,room?,x?,y?,z?,rotY?,color?,scale?}',
  '4) remove_item: {type,uid}',
  '5) paint_wall: {type,room:"quarto|cozinha",wall:"all|north|south|east|west|cz_all|cz_north|cz_south|cz_east|cz_west",hex:"#RRGGBB"}',
  '6) set_floor: {type,style:"mosaic|wood|concrete|porcelain"}',
  '7) set_lighting: {type,preset:"day|warm|cozy"}',
  '8) clean_clutter: {type}',
  'IDs populares existentes: ' + CURATED_CATALOG_HINTS.join(', '),
  'Se o usuario pedir um movel que nao esta na lista ou muito especifico, use create_catalog_item com spawnNow:true.',
  'REGRA DE HONESTIDADE: nunca renomeie um objeto existente para fingir que e outra coisa (ex.: sofa chamado de rede). Se o pedido nao existe no catalogo, crie com create_catalog_item usando o archetype cuja FORMA mais se aproxima do objeto real.',
  'Mapa de formas: rede de balanco/rede suspensa = archetype hammock (placement floor, w = distancia entre as paredes, d = 0.9, h = 1.15, materialPreset fabric); balanco de pendurar = hammock; cama = sofa nao, use box baixo e largo ou add_item de cama existente.',
  'Para rede no quintal de parede a parede: room quintal, x = -0.80 (centro do quintal), z = -2.95, w = 1.65, rotY = 0.',
  'Use frases curtas e diretas em portugues natural, sem travessoes.'
].join('\n');

export function buildCompactState({ controls, roomState, sceneItems }) {
  const activeRoom = getRoomAt(controls.target.x, controls.target.z);
  const customIds = getCustomItems().map(c => c.id);
  return {
    activeRoom,
    wallColors: roomState.wallColors,
    floorStyle: roomState.floorStyle,
    lightPreset: roomState.lightPreset,
    customCatalogIds: customIds.slice(0, 25),
    items: sceneItems.slice(0, 45).map(it => ({
      uid: it.uid,
      catalogId: it.catalogId,
      room: it.wall?.startsWith('bn_')
        ? 'banheiro'
        : it.wall?.startsWith('cz_')
          ? 'cozinha'
          : it.wall?.startsWith('qt_')
            ? 'quintal'
            : getRoomAt(it.group.position.x, it.group.position.z),
      x: +it.group.position.x.toFixed(2),
      y: +it.group.position.y.toFixed(2),
      z: +it.group.position.z.toFixed(2),
      rotY: +it.group.rotation.y.toFixed(2)
    }))
  };
}

export function buildFullPromptText(userMessage, state) {
  return `ESTADO_ATUAL_JSON:\n${JSON.stringify(state)}\n\nPEDIDO_USUARIO:\n${userMessage}`;
}

export function parseAiJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  const jsonSlice = (start >= 0 && end > start) ? cleaned.slice(start, end + 1) : cleaned;
  const parsed = JSON.parse(jsonSlice);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Resposta JSON invalida.');
  }
  return {
    reply: typeof parsed.reply === 'string' ? parsed.reply : 'Pronto, alteracoes aplicadas.',
    actions: Array.isArray(parsed.actions) ? parsed.actions : []
  };
}

async function fetchGeminiEndpoint(url, apiKey, body) {
  const res = await fetch(`${url}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, data };
}

export async function callGeminiArchitect({ apiKey, model, userMessage, state }) {
  if (!apiKey) {
    throw new Error('Nenhuma chave de API configurada. Abra Configuracoes da IA ou use o modo Copiar Prompt.');
  }

  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: [{ role: 'user', parts: [{ text: buildFullPromptText(userMessage, state) }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.35
    }
  };

  // generativelanguage v1beta e v1 funcionam com chaves AIza e AQ.
  const endpoints = [
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent`
  ];

  let lastStatus = 0;
  let lastMsg = '';
  for (let i = 0; i < endpoints.length; i++) {
    try {
      const resp = await fetchGeminiEndpoint(endpoints[i], apiKey, body);
      if (resp.ok) {
        const parts = resp.data?.candidates?.[0]?.content?.parts || [];
        const text = parts.map(p => p.text || '').join('\n').trim();
        if (!text) throw new Error('A API respondeu sem texto. Tente reformular o pedido.');
        return parseAiJson(text);
      }
      lastStatus = resp.status;
      lastMsg = resp.data?.error?.message || '';
      if (resp.status === 429) {
        throw new Error('Limite de requisicoes (429) atingido. Aguarde alguns segundos e tente de novo.');
      }
      if (resp.status === 401 || resp.status === 403) {
        throw new Error('Chave de API invalida ou sem permissao para este modelo. Verifique em Configuracoes da IA.');
      }
      // 404 ou 503: tenta o proximo endpoint
      if (resp.status !== 404 && resp.status !== 503 && resp.status !== 400) {
        break;
      }
    } catch (err) {
      if (err instanceof TypeError) {
        throw new Error('Erro de rede ou CORS ao acessar a API Gemini. Use o modo Copiar Prompt e Colar JSON.');
      }
      if (i === endpoints.length - 1 || err.message.includes('429') || err.message.includes('Chave de API')) {
        throw err;
      }
    }
  }

  if (lastStatus === 503) {
    throw new Error('Modelo temporariamente sobrecarregado (503). Tente novamente em instantes ou troque o modelo em Configuracoes da IA.');
  }
  if (lastStatus === 404) {
    throw new Error(`Modelo "${model}" nao encontrado para esta chave. Troque o modelo em Configuracoes da IA.`);
  }
  throw new Error(lastMsg ? `Erro da API (${lastStatus}): ${lastMsg}` : `Erro ao consultar Gemini (${lastStatus}).`);
}

function clampToRoom(room, x, z, pad = 0.14, CZ_WORLD, BN_WORLD, QT_WORLD) {
  if (room === 'quintal' && QT_WORLD) {
    return {
      x: Math.max(QT_WORLD.minX + 0.12, Math.min(QT_WORLD.maxX - 0.12, Number(x) || (QT_WORLD.minX + QT_WORLD.maxX) * 0.5)),
      z: Math.max(QT_WORLD.minZ + 0.12, Math.min(QT_WORLD.maxZ - 0.12, Number(z) || (QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5))
    };
  }
  if (room === 'banheiro') {
    return {
      x: Math.max(BN_WORLD.minX + 0.10, Math.min(BN_WORLD.maxX - 0.10, Number(x) || (BN_WORLD.minX + BN_WORLD.maxX) * 0.5)),
      z: Math.max(BN_WORLD.minZ + 0.10, Math.min(BN_WORLD.maxZ - 0.10, Number(z) || (BN_WORLD.minZ + BN_WORLD.maxZ) * 0.5))
    };
  }
  if (room === 'cozinha') {
    return {
      x: Math.max(CZ_WORLD.minX + pad, Math.min(CZ_WORLD.maxX - pad, Number(x) || (CZ_WORLD.minX + CZ_WORLD.maxX) * 0.5)),
      z: Math.max(CZ_WORLD.minZ + pad, Math.min(CZ_WORLD.maxZ - pad, Number(z) || (CZ_WORLD.minZ + CZ_WORLD.maxZ) * 0.5))
    };
  }
  return {
    x: Math.max(-HALF_W + pad, Math.min(HALF_W - pad, Number(x) || 0)),
    z: Math.max(-HALF_D + pad, Math.min(HALF_D - pad, Number(z) || 0))
  };
}

function defaultWallForRoom(room) {
  if (room === 'quintal') return 'qt_east';
  if (room === 'banheiro') return 'bn_west';
  if (room === 'cozinha') return 'cz_north';
  return 'west';
}

export function createAiArchitect(deps) {
  const {
    THREE, CZ_WORLD, BN_WORLD, QT_WORLD, roomState, wallMats, czWallMats, controls,
    getSceneItems, pushUndo, createSceneItem, removeSceneItem,
    findSurfaceHeightAt, applyFloorStyle, applyLightPreset,
    selectItem, renderInventory, thumbGen, showToast
  } = deps;

  let defaultApiKey = '';
  const messagesEl = document.getElementById('ai-messages');
  const drawerEl = document.getElementById('ai-drawer');
  const inputEl = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send');
  const modelTag = document.getElementById('ai-model-label');
  const pasteWrap = document.getElementById('ai-paste-wrap');
  const pasteInput = document.getElementById('ai-paste-json');
  const settingsModal = document.getElementById('ai-settings-modal');
  const keyInput = document.getElementById('ai-key-input');
  const keyStatus = document.getElementById('ai-key-status');
  const modelSelect = document.getElementById('ai-model-select');

  function appendMessage(role, text, extraClass = '') {
    const bubble = document.createElement('div');
    bubble.className = `px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
      role === 'user'
        ? 'ai-msg-user ml-6 self-end'
        : role === 'error'
          ? 'ai-msg-error'
          : 'ai-msg-assistant mr-4 self-start'
    } ${extraClass}`;
    bubble.textContent = text;
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function updateModelBadge() {
    const m = getActiveModel();
    if (modelTag) modelTag.textContent = m;
  }

  function computeSpawnPose(meta, rawAction) {
    const validRoom = ['quarto', 'cozinha', 'banheiro', 'quintal'].includes(rawAction.room)
      ? rawAction.room
      : meta.id?.startsWith('qt_')
        ? 'quintal'
        : (meta.cat === 'bathroom' || meta.cat === 'bath_laundry')
          ? 'banheiro'
          : meta.cat === 'kitchen'
            ? 'cozinha'
            : 'quarto';

    const clamped = clampToRoom(validRoom, rawAction.x, rawAction.z, meta.placement === 'ceiling' ? 0.18 : 0.14, CZ_WORLD, BN_WORLD, QT_WORLD);
    let x = clamped.x;
    let z = clamped.z;
    let y = 0;
    let rotY = Number.isFinite(Number(rawAction.rotY)) ? Number(rawAction.rotY) : 0;
    let wall = null;

    if (meta.placement === 'ceiling') {
      y = getCeilingYAt(x, z, CZ_WORLD, BN_WORLD, QT_WORLD) - meta.h;
    } else if (meta.placement === 'wall') {
      wall = defaultWallForRoom(validRoom);
      const baseFloor = validRoom === 'cozinha'
        ? CZ_WORLD.floorY
        : validRoom === 'banheiro'
          ? BN_WORLD.floorY
          : validRoom === 'quintal' && QT_WORLD
            ? QT_WORLD.floorY
            : 0;
      const maxCeil = getCeilingYAt(x, z, CZ_WORLD, BN_WORLD, QT_WORLD);
      y = Math.max(baseFloor + 0.20, Math.min(maxCeil - 0.18, Number.isFinite(Number(rawAction.y)) ? Number(rawAction.y) : baseFloor + (meta.defaultY || 1.45)));
      if (wall === 'west' || wall === 'bn_west') {
        x = (wall === 'bn_west' ? BN_WORLD.minX : -HALF_W) + 0.015;
        rotY = Math.PI / 2;
      } else if (wall === 'qt_east' && QT_WORLD) {
        x = QT_WORLD.maxX - 0.015;
        rotY = -Math.PI / 2;
      } else if (wall === 'cz_north') {
        z = CZ_WORLD.maxZ - 0.015;
        rotY = Math.PI;
      }
    } else if (meta.placement === 'tabletop') {
      y = findSurfaceHeightAt(x, z, -1);
    } else {
      y = getFloorYAt(x, z, CZ_WORLD, BN_WORLD, QT_WORLD);
    }

    return { x, y, z, rotY, wall };
  }

  function applyAiResponse(parsed) {
    const actions = Array.isArray(parsed.actions) ? parsed.actions : [];
    const warnings = [];
    const createdItems = [];
    let appliedCount = 0;
    let undoRecorded = false;

    const ensureSingleUndo = () => {
      if (!undoRecorded) {
        pushUndo();
        undoRecorded = true;
      }
    };

    for (const act of actions) {
      if (!act || typeof act !== 'object' || !act.type) {
        warnings.push('Acao ignorada: formato invalido.');
        continue;
      }

      if (act.type === 'create_catalog_item') {
        const existingIds = getAllCatalogIds();
        const item = normalizeCustomItem(act, existingIds);
        if (!item) {
          warnings.push('create_catalog_item ignorado: nome invalido.');
          continue;
        }
        ensureSingleUndo();
        registerCustomItem(item);
        saveCustomCatalog(getCustomItems());
        thumbGen.renderItem(item);
        createdItems.push(item);
        appliedCount++;

        if (act.spawnNow !== false) {
          const pose = computeSpawnPose(item, act);
          const created = createSceneItem({
            catalogId: item.id,
            x: pose.x,
            y: pose.y,
            z: pose.z,
            rotY: pose.rotY,
            color: item.defaultColor,
            wall: pose.wall
          }, false);
          if (created) selectItem(created);
        }
        renderInventory();
        continue;
      }

      if (act.type === 'add_item') {
        const meta = getMeta(act.catalogId);
        if (!meta) {
          warnings.push(`Item "${act.catalogId}" nao encontrado no catalogo.`);
          continue;
        }
        ensureSingleUndo();
        const pose = computeSpawnPose(meta, act);
        const col = typeof act.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(act.color) ? act.color : meta.defaultColor;
        const sc = Number.isFinite(Number(act.scale)) ? Math.max(0.75, Math.min(1.35, Number(act.scale))) : 1.0;
        const created = createSceneItem({
          catalogId: meta.id,
          x: pose.x,
          y: pose.y,
          z: pose.z,
          rotY: pose.rotY,
          scale: sc,
          color: col,
          wall: pose.wall
        }, false);
        if (created) appliedCount++;
        continue;
      }

      if (act.type === 'move_item') {
        const target = getSceneItems().find(i => i.uid === Number(act.uid));
        if (!target) {
          warnings.push(`Item uid ${act.uid} nao encontrado na cena.`);
          continue;
        }
        ensureSingleUndo();
        const curRoom = ['quarto', 'cozinha', 'banheiro', 'quintal'].includes(act.room)
          ? act.room
          : getRoomAt(target.group.position.x, target.group.position.z);
        const nextPos = clampToRoom(
          curRoom,
          act.x !== undefined ? act.x : target.group.position.x,
          act.z !== undefined ? act.z : target.group.position.z,
          0.12,
          CZ_WORLD,
          BN_WORLD,
          QT_WORLD
        );
        target.group.position.x = nextPos.x;
        target.group.position.z = nextPos.z;
        if (Number.isFinite(Number(act.y))) {
          target.group.position.y = Math.max(-0.30, Math.min(2.50, Number(act.y)));
        } else if (target.placement === 'tabletop') {
          target.group.position.y = findSurfaceHeightAt(nextPos.x, nextPos.z, target.uid);
        } else if (target.placement === 'floor') {
          target.group.position.y = getFloorYAt(nextPos.x, nextPos.z, CZ_WORLD, BN_WORLD, QT_WORLD);
        }
        if (Number.isFinite(Number(act.rotY))) target.group.rotation.y = Number(act.rotY);
        if (Number.isFinite(Number(act.scale))) {
          const sc = Math.max(0.75, Math.min(1.35, Number(act.scale)));
          target.scale = sc;
          target.group.scale.setScalar(sc);
        }
        if (typeof act.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(act.color)) {
          target.color = act.color;
          target.tintMats.forEach(m => {
            m.color.set(act.color);
            if (m.emissive && target.meta.isLight) m.emissive.set(act.color);
          });
          target.lights.forEach(l => l.color.set(act.color));
        }
        appliedCount++;
        continue;
      }

      if (act.type === 'remove_item') {
        const target = getSceneItems().find(i => i.uid === Number(act.uid));
        if (!target) {
          warnings.push(`Item uid ${act.uid} nao encontrado para remocao.`);
          continue;
        }
        ensureSingleUndo();
        removeSceneItem(target, false);
        appliedCount++;
        continue;
      }

      if (act.type === 'paint_wall') {
        const hex = typeof act.hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(act.hex.trim()) ? act.hex.trim() : null;
        if (!hex) {
          warnings.push('paint_wall ignorado: cor hexadecimal invalida.');
          continue;
        }
        ensureSingleUndo();
        const isKitchen = act.room === 'cozinha' || (typeof act.wall === 'string' && act.wall.startsWith('cz_'));
        if (isKitchen && czWallMats) {
          const wKey = typeof act.wall === 'string' ? act.wall.replace(/^cz_/, '') : 'all';
          if (wKey === 'all' || !wKey) {
            Object.keys(czWallMats).forEach(k => {
              roomState.wallColors['cz_' + k] = hex;
              czWallMats[k].color.set(hex);
            });
          } else if (czWallMats[wKey]) {
            roomState.wallColors['cz_' + wKey] = hex;
            czWallMats[wKey].color.set(hex);
          } else {
            warnings.push(`Parede da cozinha "${act.wall}" invalida.`);
            continue;
          }
        } else if (act.wall === 'all' || !act.wall) {
          Object.keys(wallMats).forEach(k => {
            roomState.wallColors[k] = hex;
            wallMats[k].color.set(hex);
          });
        } else if (wallMats[act.wall]) {
          roomState.wallColors[act.wall] = hex;
          wallMats[act.wall].color.set(hex);
        } else {
          warnings.push(`Parede "${act.wall}" invalida.`);
          continue;
        }
        appliedCount++;
        continue;
      }

      if (act.type === 'set_floor') {
        if (!['mosaic', 'wood', 'concrete', 'porcelain'].includes(act.style)) {
          warnings.push(`Piso "${act.style}" invalido.`);
          continue;
        }
        ensureSingleUndo();
        applyFloorStyle(act.style, false);
        appliedCount++;
        continue;
      }

      if (act.type === 'set_lighting') {
        if (!['day', 'warm', 'cozy'].includes(act.preset)) {
          warnings.push(`Iluminacao "${act.preset}" invalida.`);
          continue;
        }
        ensureSingleUndo();
        applyLightPreset(act.preset, false);
        appliedCount++;
        continue;
      }

      if (act.type === 'clean_clutter') {
        const clutter = getSceneItems().filter(i => i.isClutter);
        if (clutter.length > 0) {
          ensureSingleUndo();
          clutter.forEach(c => removeSceneItem(c, false));
          appliedCount++;
        }
        continue;
      }

      warnings.push(`Acao desconhecida ignorada: ${act.type}`);
    }

    return {
      reply: parsed.reply || 'Alteracoes aplicadas.',
      appliedCount,
      warnings,
      createdItems
    };
  }

  async function sendPrompt(textOverride = null) {
    const userText = (textOverride !== null ? textOverride : inputEl.value).trim();
    if (!userText) return;
    if (textOverride === null) inputEl.value = '';

    appendMessage('user', userText);
    const loadingBubble = appendMessage('assistant', 'Pensando...');
    sendBtn.disabled = true;

    try {
      const apiKey = getActiveApiKey(defaultApiKey);
      const model = getActiveModel();
      const state = buildCompactState({ controls, roomState, sceneItems: getSceneItems() });
      const parsed = await callGeminiArchitect({ apiKey, model, userMessage: userText, state });
      const result = applyAiResponse(parsed);

      let msg = result.reply;
      if (result.appliedCount > 0) {
        msg += `\n(${result.appliedCount} alteracao(oes) aplicada(s). Use Desfazer para reverter.)`;
      }
      if (result.warnings.length > 0) {
        msg += `\nAvisos: ${result.warnings.join(' ')}`;
      }
      loadingBubble.textContent = msg;
      showToast(result.appliedCount > 0 ? `Arquiteta IA aplicou ${result.appliedCount} acao(oes)` : 'Resposta da Arquiteta IA recebida');
    } catch (err) {
      loadingBubble.className = 'px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ai-msg-error';
      loadingBubble.textContent = err && err.message ? err.message : 'Nao foi possivel conectar com a IA.';
    } finally {
      sendBtn.disabled = false;
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  }

  function openDrawer() {
    drawerEl.classList.remove('hidden');
    drawerEl.classList.add('flex');
    inputEl?.focus();
  }

  function closeDrawer() {
    drawerEl.classList.add('hidden');
    drawerEl.classList.remove('flex');
  }

  function toggleDrawer() {
    if (drawerEl.classList.contains('hidden')) openDrawer();
    else closeDrawer();
  }

  function openSettings() {
    const override = getOverrideApiKey();
    keyInput.value = override;
    modelSelect.value = getActiveModel();
    if (override) {
      keyStatus.textContent = 'Usando chave personalizada salva neste navegador.';
    } else if (defaultApiKey) {
      keyStatus.textContent = 'Usando chave padrao local (embutida).';
    } else {
      keyStatus.textContent = 'Nenhuma chave padrao encontrada. Cole sua chave ou use o modo manual.';
    }
    settingsModal.classList.remove('hidden');
    settingsModal.classList.add('flex');
    keyInput.focus();
  }

  function closeSettings() {
    settingsModal.classList.add('hidden');
    settingsModal.classList.remove('flex');
  }

  // Inicializacao assincrona da chave local (nao bloqueia boot da cena 3D)
  loadDefaultApiKey().then((k) => { defaultApiKey = k; });

  // Listeners do Drawer e Modal
  document.getElementById('btn-toggle-ai')?.addEventListener('click', toggleDrawer);
  document.getElementById('btn-ai-close')?.addEventListener('click', closeDrawer);
  document.getElementById('btn-ai-settings')?.addEventListener('click', openSettings);
  document.getElementById('ai-settings-close')?.addEventListener('click', closeSettings);
  document.getElementById('ai-settings-cancel')?.addEventListener('click', closeSettings);
  settingsModal?.addEventListener('click', (e) => {
    if (e.target.id === 'ai-settings-modal') closeSettings();
  });

  // Popular opcoes de modelo no select
  if (modelSelect) {
    modelSelect.innerHTML = '';
    GEMINI_MODELS.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      modelSelect.appendChild(opt);
    });
    modelSelect.value = getActiveModel();
  }
  updateModelBadge();

  document.getElementById('ai-settings-save')?.addEventListener('click', () => {
    setOverrideApiKey(keyInput.value);
    setActiveModel(modelSelect.value);
    updateModelBadge();
    closeSettings();
    showToast('Configuracoes da IA salvas');
  });

  document.getElementById('ai-settings-reset')?.addEventListener('click', () => {
    setOverrideApiKey('');
    keyInput.value = '';
    keyStatus.textContent = defaultApiKey
      ? 'Chave personalizada removida. Usando chave padrao.'
      : 'Chave personalizada removida.';
    showToast('Voltando para a chave padrao');
  });

  sendBtn?.addEventListener('click', () => sendPrompt());
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt();
    }
  });

  document.querySelectorAll('.ai-quick-btn').forEach(btn => {
    btn.addEventListener('click', () => sendPrompt(btn.dataset.prompt || btn.textContent));
  });

  // Fallback manual: Copiar Prompt + Estado e Colar JSON
  document.getElementById('btn-ai-copy-prompt')?.addEventListener('click', async () => {
    const state = buildCompactState({ controls, roomState, sceneItems: getSceneItems() });
    const text = `${SYSTEM_INSTRUCTION}\n\n${buildFullPromptText(inputEl.value.trim() || 'Sugira melhorias para este comodo.', state)}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Prompt e estado copiados');
    } catch {
      pasteWrap.classList.remove('hidden');
      pasteInput.value = text;
      pasteInput.select();
      showToast('Selecione e copie o texto no campo abaixo');
    }
  });

  document.getElementById('btn-ai-paste-toggle')?.addEventListener('click', () => {
    pasteWrap.classList.toggle('hidden');
    if (!pasteWrap.classList.contains('hidden')) pasteInput.focus();
  });

  document.getElementById('btn-ai-apply-json')?.addEventListener('click', () => {
    try {
      const parsed = parseAiJson(pasteInput.value);
      const res = applyAiResponse(parsed);
      let msg = res.reply;
      if (res.appliedCount > 0) msg += `\n(${res.appliedCount} alteracao(oes) aplicada(s) via JSON manual.)`;
      if (res.warnings.length > 0) msg += `\nAvisos: ${res.warnings.join(' ')}`;
      appendMessage('assistant', msg);
      pasteInput.value = '';
      pasteWrap.classList.add('hidden');
      showToast(`JSON aplicado: ${res.appliedCount} acao(oes)`);
    } catch (err) {
      appendMessage('error', `JSON invalido: ${err.message}`);
    }
  });

  return {
    openDrawer,
    closeDrawer,
    isDrawerOpen: () => !drawerEl.classList.contains('hidden'),
    isSettingsOpen: () => !settingsModal.classList.contains('hidden'),
    closeSettings,
    applyAiResponse
  };
}
