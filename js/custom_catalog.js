// =============================================================================
// CATALOGO DINAMICO PERSISTENTE (ITENS CRIADOS PELA IA / CUSTOM)
// =============================================================================
import { CUSTOM_CATALOG_STORAGE } from './ai_config.js';

export const VALID_CATS = [
  'furniture', 'storage', 'kitchen', 'appliances', 'bathroom',
  'bath_laundry', 'wall', 'decor', 'lighting', 'tech', 'extras'
];
export const VALID_PLACEMENTS = ['floor', 'wall', 'tabletop', 'ceiling'];
export const VALID_ARCHETYPES = ['box', 'table', 'cabinet', 'shelf', 'chair', 'sofa', 'lamp', 'plant', 'rug', 'hammock'];
export const VALID_MATERIAL_PRESETS = ['mdf_fosco', 'wood', 'fabric', 'metal', 'glass', 'rug', 'ceramic'];

function clamp(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function toSlug(text) {
  const base = String(text || 'item')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return base || 'item';
}

function isValidHex(hex) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

// Peças compostas: a IA monta objetos novos com primitivas simples.
// Tudo é limitado aqui pra peça maluca não virar monstro nem travar o app.
export function normalizeParts(rawParts) {
  if (!Array.isArray(rawParts)) return undefined;
  const parts = [];
  for (const p of rawParts.slice(0, 40)) {
    if (!p || typeof p !== 'object') continue;
    const shape = ['box', 'cyl', 'sphere'].includes(p.shape) ? p.shape : 'box';
    const num = (v, min, max, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
    };
    parts.push({
      shape,
      w: round2(num(p.w, 0.01, 3.0, 0.2)),
      d: round2(num(p.d, 0.01, 3.0, 0.2)),
      h: round2(num(p.h, 0.01, 3.0, 0.2)),
      x: round2(num(p.x, -2.0, 2.0, 0)),
      y: round2(num(p.y, -0.5, 3.0, 0.1)),
      z: round2(num(p.z, -2.0, 2.0, 0)),
      rx: round2(num(p.rx, -Math.PI, Math.PI, 0)),
      ry: round2(num(p.ry, -Math.PI, Math.PI, 0)),
      rz: round2(num(p.rz, -Math.PI, Math.PI, 0)),
      color: isValidHex(p.color) ? p.color.trim().toLowerCase() : undefined,
      preset: VALID_MATERIAL_PRESETS.includes(p.preset) ? p.preset : undefined
    });
  }
  return parts.length ? parts : undefined;
}

export function normalizeCustomItem(raw, existingIds = new Set()) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 60);
  if (!name) return null;

  const rawId = typeof raw.id === 'string' && raw.id.startsWith('custom_')
    ? 'custom_' + toSlug(raw.id.slice(7))
    : 'custom_' + toSlug(name);

  let id = rawId;
  let counter = 2;
  while (existingIds.has(id)) {
    id = `${rawId}_${counter++}`;
  }

  const cat = VALID_CATS.includes(raw.cat) ? raw.cat : 'furniture';
  const placement = VALID_PLACEMENTS.includes(raw.placement) ? raw.placement : 'floor';
  const archetype = VALID_ARCHETYPES.includes(raw.archetype) ? raw.archetype : 'box';
  const materialPreset = VALID_MATERIAL_PRESETS.includes(raw.materialPreset) ? raw.materialPreset : 'mdf_fosco';

  const w = round2(clamp(raw.w, 0.05, 2.50, 0.60));
  const d = round2(clamp(raw.d, 0.05, 2.50, 0.45));
  const h = round2(clamp(raw.h, 0.05, 2.50, placement === 'rug' ? 0.03 : 0.75));
  const dims = (placement === 'floor' && archetype === 'rug')
    ? `${Math.round(w * 100)}×${Math.round(d * 100)} cm`
    : `${Math.round(w * 100)}×${Math.round(d * 100)} cm`;

  const defaultColor = isValidHex(raw.defaultColor) ? raw.defaultColor.trim().toLowerCase() : '#d6cab8';
  const isLight = Boolean(raw.isLight || archetype === 'lamp');
  const isSurface = Boolean(raw.isSurface);
  const surfaceHeight = isSurface
    ? round2(clamp(raw.surfaceHeight, -h, h, placement === 'wall' ? 0 : h))
    : undefined;

  let defaultY;
  if (placement === 'wall') {
    defaultY = round2(clamp(raw.defaultY, 0.25, 2.40, 1.45));
  } else if (placement === 'ceiling') {
    defaultY = round2(clamp(raw.defaultY, 1.20, 2.60, 2.45));
  }

  const item = {
    id,
    name,
    cat,
    placement,
    w,
    d,
    h,
    dims,
    defaultColor,
    archetype,
    materialPreset,
    isLight,
    isSurface,
    isCustom: true
  };
  const parts = normalizeParts(raw.parts);
  if (parts) item.parts = parts;
  if (surfaceHeight !== undefined) item.surfaceHeight = surfaceHeight;
  if (defaultY !== undefined) item.defaultY = defaultY;
  return item;
}

export function loadCustomCatalog() {
  try {
    const raw = localStorage.getItem(CUSTOM_CATALOG_STORAGE);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const valid = [];
    for (const entry of arr) {
      const norm = normalizeCustomItem({ ...entry, id: entry?.id }, seen);
      if (norm) {
        seen.add(norm.id);
        valid.push(norm);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveCustomCatalog(items) {
  try {
    const clean = (items || []).filter(i => i && i.isCustom && i.id.startsWith('custom_'));
    localStorage.setItem(CUSTOM_CATALOG_STORAGE, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function exportCustomCatalogJson(items) {
  const clean = (items || []).filter(i => i && i.isCustom);
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'emilia_catalogo_custom.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedCustomCatalog(jsonText, existingIds = new Set()) {
  const parsed = JSON.parse(jsonText);
  const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : null);
  if (!arr) throw new Error('JSON precisa ser uma lista de itens.');
  const seen = new Set(existingIds);
  const added = [];
  for (const entry of arr) {
    const norm = normalizeCustomItem(entry, seen);
    if (norm) {
      seen.add(norm.id);
      added.push(norm);
    }
  }
  return added;
}

// --- Construtor procedural PBR para os 9 arquétipos customizados ---
export function buildCustomArchetypeModel(ctx, meta) {
  const { w, d, h, colorHex, placement, mkMat, mkPbr, addRoundedBox, addBox, addCyl, addSphere, addPointLight, mats, tintMats } = ctx;
  const preset = meta.materialPreset || 'mdf_fosco';
  const isWall = placement === 'wall';
  const isCeiling = placement === 'ceiling';

  const makePrimaryMat = () => {
    if (preset === 'wood') return mkPbr('wood', colorHex, { tint: true, roughness: 0.72, metalness: 0.04 });
    if (preset === 'fabric') return mkPbr('fabric', colorHex, { tint: true });
    if (preset === 'rug') return mkPbr('rug', colorHex, { tint: true });
    if (preset === 'metal') return mkPbr('metal', colorHex, { tint: true, roughness: 0.34, metalness: 0.78 });
    if (preset === 'glass') return mkMat(colorHex, 0.12, 0.15, true);
    if (preset === 'ceramic') return mkMat(colorHex, 0.28, 0.06, true);
    return mkMat(colorHex, 0.62, 0.03, true); // mdf_fosco
  };

  const bodyMat = makePrimaryMat();
  if (preset === 'glass') {
    bodyMat.transparent = true;
    bodyMat.opacity = 0.58;
  }
  const darkMetal = mats.darkMetal;
  const warmWood = mats.warmWood;
  const whiteMat = mats.whiteMat;
  const arch = meta.archetype || 'box';

  const zCenter = isWall ? d * 0.5 : 0;
  const yBase = isWall ? -h * 0.5 : 0;
  const yCenter = isWall ? 0 : h * 0.5;

  if (Array.isArray(meta.parts) && meta.parts.length) {
    for (const p of meta.parts) {
      const mat = p.preset === 'wood' ? mkPbr('wood', p.color || colorHex, { tint: !p.color })
        : p.preset === 'fabric' ? mkPbr('fabric', p.color || colorHex, { tint: !p.color })
        : p.preset === 'metal' ? mkPbr('metal', p.color || colorHex, { tint: !p.color, roughness: 0.34, metalness: 0.78 })
        : p.preset === 'glass' ? mkMat(p.color || colorHex, 0.12, 0.15, !p.color)
        : mkMat(p.color || colorHex, 0.62, 0.03, !p.color);
      if (p.shape === 'cyl') {
        addCyl(p.w / 2, p.w / 2, p.h, 14, p.x, p.y, p.z, mat, p.rx, p.ry, p.rz);
      } else if (p.shape === 'sphere') {
        addSphere(p.w / 2, 14, p.x, p.y, p.z, mat, 1, Math.max(0.2, p.h / Math.max(0.01, p.w)), Math.max(0.2, p.d / Math.max(0.01, p.w)));
      } else {
        addRoundedBox(p.w, p.h, p.d, Math.min(0.015, p.w * 0.2, p.h * 0.2, p.d * 0.2), 2, p.x, p.y, p.z, mat, p.rx, p.ry, p.rz);
      }
    }
    return;
  }

  switch (arch) {
    case 'rug': {
      const rh = Math.max(0.012, Math.min(0.035, h));
      addRoundedBox(w, rh, d, Math.min(0.012, rh * 0.4), 2, 0, yBase + rh * 0.5, zCenter, mkPbr('rug', colorHex, { tint: true }));
      break;
    }

    case 'table': {
      const topH = Math.min(0.045, Math.max(0.025, h * 0.08));
      addRoundedBox(w, topH, d, 0.012, 2, 0, yBase + h - topH * 0.5, zCenter, bodyMat);
      if (isWall) {
        addBox(0.03, Math.min(0.16, h * 0.7), d * 0.75, -w * 0.36, yBase + h * 0.42, d * 0.38, darkMetal);
        addBox(0.03, Math.min(0.16, h * 0.7), d * 0.75,  w * 0.36, yBase + h * 0.42, d * 0.38, darkMetal);
      } else {
        const legH = Math.max(0.05, h - topH);
        const lx = Math.max(0.04, w * 0.5 - 0.05);
        const lz = Math.max(0.04, d * 0.5 - 0.05);
        [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
          addCyl(0.022, 0.016, legH, 12, px, legH * 0.5, pz, preset === 'metal' ? bodyMat : darkMetal);
        });
      }
      break;
    }

    case 'cabinet': {
      const legH = isWall ? 0 : Math.min(0.12, h * 0.14);
      const bodyH = h - legH;
      const bodyY = yBase + legH + bodyH * 0.5;
      const frontZ = isWall ? d : d * 0.5;

      // Caso penteadeira/balcão com espelho se muito alto e superfície baixa
      if (meta.isSurface && meta.surfaceHeight && meta.surfaceHeight < h * 0.72 && !isWall) {
        const deskY = meta.surfaceHeight;
        const apronH = Math.min(0.16, deskY * 0.25);
        addRoundedBox(w, apronH, d, 0.012, 2, 0, deskY - apronH * 0.5, 0, bodyMat);
        const legH2 = Math.max(0.04, deskY - apronH);
        const lx = Math.max(0.04, w * 0.5 - 0.04);
        const lz = Math.max(0.04, d * 0.5 - 0.04);
        [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
          addCyl(0.02, 0.015, legH2, 10, px, legH2 * 0.5, pz, warmWood);
        });
        // Portas/gavetas frontais
        addRoundedBox(w * 0.44, apronH * 0.65, 0.018, 0.005, 2, -w * 0.23, deskY - apronH * 0.5, d * 0.5 + 0.005, whiteMat);
        addRoundedBox(w * 0.44, apronH * 0.65, 0.018, 0.005, 2,  w * 0.23, deskY - apronH * 0.5, d * 0.5 + 0.005, whiteMat);
        // Espelho superior
        const mH = Math.max(0.22, h - deskY - 0.04);
        const mW = Math.min(w * 0.78, 0.64);
        addRoundedBox(mW, mH, 0.032, 0.014, 2, 0, deskY + mH * 0.5 + 0.02, -d * 0.5 + 0.04, bodyMat);
        const mirrorMat = mkMat('#dbe4ec', 0.06, 0.92);
        addBox(mW - 0.06, mH - 0.06, 0.01, 0, deskY + mH * 0.5 + 0.02, -d * 0.5 + 0.06, mirrorMat);
      } else {
        addRoundedBox(w, bodyH, d - 0.02, 0.014, 2, 0, bodyY, isWall ? (d - 0.02) * 0.5 : -0.01, bodyMat);
        const doors = w > 0.75 ? 2 : 1;
        if (doors === 2) {
          addRoundedBox(w * 0.46, bodyH - 0.06, 0.02, 0.006, 2, -w * 0.24, bodyY, frontZ - 0.008, bodyMat);
          addRoundedBox(w * 0.46, bodyH - 0.06, 0.02, 0.006, 2,  w * 0.24, bodyY, frontZ - 0.008, bodyMat);
          addBox(0.018, Math.min(0.22, bodyH * 0.35), 0.022, -0.04, bodyY, frontZ + 0.012, darkMetal);
          addBox(0.018, Math.min(0.22, bodyH * 0.35), 0.022,  0.04, bodyY, frontZ + 0.012, darkMetal);
        } else {
          addRoundedBox(w - 0.05, bodyH - 0.06, 0.02, 0.006, 2, 0, bodyY, frontZ - 0.008, bodyMat);
          addBox(Math.min(0.16, w * 0.35), 0.018, 0.022, 0, bodyY + bodyH * 0.1, frontZ + 0.012, darkMetal);
        }
        if (legH > 0.01) {
          const lx = Math.max(0.04, w * 0.5 - 0.05);
          const lz = Math.max(0.04, d * 0.5 - 0.05);
          [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
            addCyl(0.022, 0.016, legH, 10, px, legH * 0.5, pz, warmWood);
          });
        }
      }
      break;
    }

    case 'shelf': {
      const levels = Math.max(2, Math.min(5, Math.round(h / 0.34) + 1));
      const postW = 0.026;
      const lx = Math.max(0.03, w * 0.5 - postW * 0.6);
      const lz = Math.max(0.03, d * 0.5 - postW * 0.6);
      if (isWall) {
        addBox(postW, h, d * 0.85, -lx, 0, d * 0.425, darkMetal);
        addBox(postW, h, d * 0.85,  lx, 0, d * 0.425, darkMetal);
      } else {
        [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
          addBox(postW, h, postW, px, h * 0.5, pz, darkMetal);
        });
      }
      for (let i = 0; i < levels; i++) {
        const y = levels === 1 ? yCenter : yBase + 0.04 + (i / (levels - 1)) * (h - 0.06);
        addRoundedBox(w, 0.026, d, 0.006, 2, 0, y, zCenter, bodyMat);
      }
      break;
    }

    case 'chair': {
      const seatH = Math.min(h * 0.52, 0.48);
      const seatT = 0.065;
      addRoundedBox(w * 0.92, seatT, d * 0.90, 0.02, 3, 0, seatH, 0, bodyMat);
      const lx = Math.max(0.04, w * 0.40);
      const lz = Math.max(0.04, d * 0.38);
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
        addCyl(0.022, 0.015, seatH - seatT * 0.4, 10, px, (seatH - seatT * 0.4) * 0.5, pz, warmWood);
      });
      const backH = Math.max(0.20, h - seatH);
      addRoundedBox(w * 0.90, backH, 0.065, 0.02, 3, 0, seatH + backH * 0.5, -d * 0.40, bodyMat, -0.08, 0, 0);
      break;
    }

    case 'sofa': {
      const seatH = Math.min(0.42, h * 0.52);
      const legH = 0.12;
      const baseH = seatH - legH;
      const armW = Math.min(0.14, w * 0.10);
      const sofaFab = mkPbr('fabric', colorHex, { tint: true });
      addRoundedBox(w, baseH, d * 0.94, 0.025, 3, 0, legH + baseH * 0.5, 0, sofaFab);
      addRoundedBox(w - armW * 1.4, Math.max(0.24, h - seatH), d * 0.24, 0.03, 3, 0, seatH + (h - seatH) * 0.46, -d * 0.35, sofaFab, -0.08, 0, 0);
      addRoundedBox(armW, Math.max(0.18, h * 0.40), d * 0.90, 0.025, 3, -w * 0.5 + armW * 0.5, seatH + h * 0.10, 0, sofaFab);
      addRoundedBox(armW, Math.max(0.18, h * 0.40), d * 0.90, 0.025, 3,  w * 0.5 - armW * 0.5, seatH + h * 0.10, 0, sofaFab);
      const lx = w * 0.42, lz = d * 0.38;
      [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach(([px, pz]) => {
        addCyl(0.024, 0.016, legH, 10, px, legH * 0.5, pz, warmWood);
      });
      break;
    }

    case 'lamp': {
      const shadeMat = mkMat(colorHex, 0.38, 0.02, true);
      shadeMat.emissive.set(colorHex);
      shadeMat.emissiveIntensity = 1.25;
      shadeMat.userData.tintable = true;
      tintMats.push(shadeMat);

      if (isCeiling) {
        addCyl(0.06, 0.055, 0.025, 16, 0, h - 0.012, 0, darkMetal);
        const cordH = Math.max(0.10, h - 0.22);
        addCyl(0.006, 0.006, cordH, 8, 0, h - 0.025 - cordH * 0.5, 0, darkMetal);
        const shadeR = Math.min(w, d) * 0.46;
        addCyl(shadeR * 0.42, shadeR, Math.min(0.22, h * 0.45), 24, 0, 0.11, 0, shadeMat);
        addPointLight(colorHex, 1.8, 5.2, 1.6, 0, 0.06, 0);
      } else if (isWall) {
        addRoundedBox(w * 0.55, h * 0.45, 0.03, 0.008, 2, 0, 0, 0.015, darkMetal);
        addSphere(Math.min(w, d, h) * 0.42, 18, 0, 0.02, d * 0.55, shadeMat);
        addPointLight(colorHex, 1.4, 3.8, 1.8, 0, 0.02, d * 0.9);
      } else {
        const baseR = Math.min(w, d) * 0.36;
        addCyl(baseR * 0.9, baseR, 0.03, 20, 0, 0.015, 0, darkMetal);
        const shadeH = Math.min(0.26, h * 0.38);
        const stemH = Math.max(0.08, h - shadeH * 0.8 - 0.03);
        addCyl(0.014, 0.016, stemH, 12, 0, 0.03 + stemH * 0.5, 0, darkMetal);
        addCyl(Math.min(w, d) * 0.30, Math.min(w, d) * 0.46, shadeH, 24, 0, h - shadeH * 0.5, 0, shadeMat);
        addPointLight(colorHex, 1.5, 4.0, 1.7, 0, h - shadeH * 0.6, 0);
      }
      break;
    }

    case 'plant': {
      const potR = Math.min(w, d) * 0.34;
      const potH = Math.min(h * 0.42, 0.36);
      addCyl(potR, potR * 0.80, potH, 18, 0, yBase + potH * 0.5, zCenter, bodyMat);
      addCyl(potR * 0.92, potR * 0.92, 0.02, 16, 0, yBase + potH - 0.005, zCenter, mkMat('#3b281c', 0.95));
      const leafCount = 9;
      for (let i = 0; i < leafCount; i++) {
        const ang = (i / leafCount) * Math.PI * 2;
        const rOff = potR * (0.45 + (i % 3) * 0.25);
        const ly = yBase + potH + (h - potH) * (0.35 + (i % 3) * 0.22);
        const lSize = Math.min(w, d) * 0.24;
        addSphere(lSize, 10, Math.cos(ang) * rOff, ly, zCenter + Math.sin(ang) * rOff, i % 2 === 0 ? mats.leafMat1 : mats.leafMat2, 1.15, 0.55, 1.15);
      }
      break;
    }

    case 'hammock': {
      // Rede de balanço suspensa: tecido curvado (barriga no meio) + cordas
      // convergindo pras pontas, que ficam na altura de amarrar na parede.
      const fab = mkPbr('fabric', colorHex, { tint: true });
      fab.side = 2; // DoubleSide: tecido visto dos dois lados
      const topY = h;              // altura das pontas (amarração)
      const bellyY = h * 0.42;     // fundo da barriga
      const halfW = w * 0.5;
      const fabricHalf = halfW * 0.72;
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const x0 = -fabricHalf + t0 * fabricHalf * 2;
        const x1 = -fabricHalf + t1 * fabricHalf * 2;
        const y0 = bellyY + (topY - bellyY) * Math.pow(Math.abs(x0) / fabricHalf, 2.2);
        const y1 = bellyY + (topY - bellyY) * Math.pow(Math.abs(x1) / fabricHalf, 2.2);
        const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.01;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        // largura do tecido também fecha nas pontas (rede gathered)
        const widthHere = d * (0.35 + 0.65 * Math.cos((Math.abs((x0 + x1) / 2) / fabricHalf) * Math.PI * 0.5));
        addBox(segLen, 0.018, widthHere, (x0 + x1) / 2, (y0 + y1) / 2, 0, fab, 0, 0, ang);
      }
      // cordas das pontas do tecido até os pontos de amarração
      [-1, 1].forEach(side => {
        const anchorX = side * halfW;
        const fabricX = side * fabricHalf;
        const fabricY = topY;
        for (let i = -2; i <= 2; i++) {
          const z0 = i * d * 0.09;
          const len = Math.hypot(anchorX - fabricX, z0);
          const rope = addCyl(0.006, 0.006, len, 6, (anchorX + fabricX) / 2, fabricY, z0 / 2, warmWood);
          if (rope) {
            rope.rotation.z = Math.PI / 2;
            rope.rotation.y = Math.atan2(z0, anchorX - fabricX) * side;
          }
        }
        addSphere(0.022, 10, anchorX, topY, 0, darkMetal);
      });
      break;
    }

    default: {
      // 'box' generico com RoundedBoxGeometry + detalhe sutil
      addRoundedBox(w, h, d, Math.min(0.02, w * 0.1, h * 0.1, d * 0.1), 2, 0, yCenter, zCenter, bodyMat);
      break;
    }
  }
}
