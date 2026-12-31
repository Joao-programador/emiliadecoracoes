// =============================================================================
// builders_appliances_bath.js
// Procedural 3D builders & declarative MODEL_RECIPES for Sections:
//   E. Cozinha — Utensílios, Louças & Despensa (24 items)
//   F. Eletrodomésticos & Climatização (36 items)
//   L. Banheiro & Lavanderia (18 items)
//   M. Pets, Fitness & Extras (18 items)
// Total: 96 items
// =============================================================================

let _discoTexCache = null;
let _discoBumpCache = null;
let _clockDisplayCache = null;

function getDiscoTextures(THREE) {
  if (_discoTexCache && _discoBumpCache) {
    return { map: _discoTexCache, bumpMap: _discoBumpCache };
  }
  if (typeof document === 'undefined') {
    return { map: null, bumpMap: null };
  }

  const size = 256;
  const cols = 32;
  const rows = 16;
  const cw = size / cols;
  const ch = size / rows;

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bg = bc.getContext('2d');

  g.fillStyle = '#334155';
  g.fillRect(0, 0, size, size);
  bg.fillStyle = '#202020';
  bg.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const seed = Math.sin(r * 19.7 + k * 7.3) * 0.5 + 0.5;
      const checker = (r + k) % 2 === 0;
      const base = checker ? 218 : 172;
      const v = Math.min(255, Math.max(125, Math.round(base + (seed - 0.5) * 44)));
      const blue = Math.min(255, v + (checker ? 8 : 14));
      g.fillStyle = `rgb(${v},${v + 2 > 255 ? 255 : v + 2},${blue})`;
      g.fillRect(k * cw + 0.9, r * ch + 0.9, cw - 1.8, ch - 1.8);

      const bv = Math.round(215 + (seed - 0.5) * 35);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(k * cw + 1, r * ch + 1, cw - 2, ch - 2);
    }
  }

  _discoTexCache = new THREE.CanvasTexture(c);
  _discoTexCache.wrapS = THREE.RepeatWrapping;
  _discoTexCache.wrapT = THREE.RepeatWrapping;
  _discoTexCache.colorSpace = THREE.SRGBColorSpace;

  _discoBumpCache = new THREE.CanvasTexture(bc);
  _discoBumpCache.wrapS = THREE.RepeatWrapping;
  _discoBumpCache.wrapT = THREE.RepeatWrapping;

  return { map: _discoTexCache, bumpMap: _discoBumpCache };
}

function getLedDisplayTexture(THREE, text = '23°', color = '#bae6fd') {
  if (typeof document === 'undefined') return null;
  const key = `${text}|${color}`;
  if (!_clockDisplayCache) _clockDisplayCache = new Map();
  if (_clockDisplayCache.has(key)) return _clockDisplayCache.get(key);

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 128, 48);
  g.fillStyle = color;
  g.font = 'bold 28px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 25);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _clockDisplayCache.set(key, tex);
  return tex;
}

function addMesh(ctx, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new ctx.THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  ctx.group.add(m);
  return m;
}

function addTube(ctx, pts, radius, tubSeg, radSeg, mat, x = 0, y = 0, z = 0) {
  const vectors = pts.map((p) => new ctx.THREE.Vector3(p[0], p[1], p[2]));
  const curve = new ctx.THREE.CatmullRomCurve3(vectors);
  const geo = new ctx.THREE.TubeGeometry(curve, tubSeg, radius, radSeg, false);
  return addMesh(ctx, geo, mat, x, y, z);
}

function makeMatStd(ctx, color, opts = {}) {
  return new ctx.THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.5,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? ctx.THREE.FrontSide,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.004,
  });
}

function addFeet4(ctx, w, d, fh, r, mat, insetX = 0.05, insetZ = 0.05) {
  const sx = Math.max(0.02, w / 2 - insetX);
  const sz = Math.max(0.02, d / 2 - insetZ);
  for (const x of [-sx, sx]) {
    for (const z of [-sz, sz]) {
      ctx.addCyl(r, r * 0.88, fh, 10, x, fh / 2, z, mat);
    }
  }
}

function addWheel(ctx, r, width, x, y, z, tireMat, hubMat) {
  ctx.addCyl(r, r, width, 16, x, y, z, tireMat, 0, 0, Math.PI / 2);
  ctx.addCyl(r * 0.52, r * 0.52, width + 0.003, 12, x, y, z, hubMat, 0, 0, Math.PI / 2);
}

function addBottle(ctx, r, bodyH, neckH, x, y, z, bodyMat, capMat) {
  ctx.addCyl(r, r, bodyH, 12, x, y + bodyH / 2, z, bodyMat);
  ctx.addCyl(r * 0.42, r * 0.92, neckH * 0.55, 12, x, y + bodyH + neckH * 0.275, z, bodyMat);
  ctx.addCyl(r * 0.42, r * 0.42, neckH * 0.45, 10, x, y + bodyH + neckH * 0.775, z, capMat);
}

function addMug(ctx, r, h, x, y, z, bodyMat, handleMat, rx = 0, ry = 0, rz = 0) {
  const g = new ctx.THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  const cup = new ctx.THREE.Mesh(new ctx.THREE.CylinderGeometry(r, r * 0.92, h, 14), bodyMat);
  cup.position.y = h / 2;
  cup.castShadow = true;
  cup.receiveShadow = true;
  g.add(cup);
  const inner = new ctx.THREE.Mesh(
    new ctx.THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.004, 12),
    makeMatStd(ctx, 0x3b2a20, { roughness: 0.35 })
  );
  inner.position.y = h - 0.005;
  g.add(inner);
  const hdl = new ctx.THREE.Mesh(
    new ctx.THREE.TorusGeometry(h * 0.3, Math.max(0.004, r * 0.14), 8, 14, Math.PI),
    handleMat || bodyMat
  );
  hdl.position.set(r * 0.95, h * 0.5, 0);
  hdl.rotation.z = -Math.PI / 2;
  hdl.castShadow = true;
  g.add(hdl);
  ctx.group.add(g);
  return g;
}

function addKnife(ctx, x, yTop, z, bladeLen, bladeW, handleMat, bladeMat, vertical = true) {
  const handleH = bladeLen * 0.62;
  if (vertical) {
    ctx.addRoundedBox(bladeW * 0.78, handleH, 0.012, 0.004, 2, x, yTop - handleH / 2, z, handleMat);
    ctx.addBox(bladeW * 0.92, 0.006, 0.014, x, yTop - handleH, z, bladeMat);
    ctx.addBox(bladeW, bladeLen, 0.003, x, yTop - handleH - bladeLen / 2, z - 0.002, bladeMat);
    // tapered tip
    ctx.addBox(bladeW * 0.55, bladeLen * 0.25, 0.003, x + bladeW * 0.12, yTop - handleH - bladeLen, z - 0.002, bladeMat, 0, 0, 0.28);
  }
}

function addWireBasket(ctx, rBot, rTop, bh, yBase, x, z, mat, spokes = 12, rings = 3) {
  ctx.addTorus(rBot, 0.003, 6, 20, x, yBase + 0.003, z, mat, Math.PI / 2);
  for (let i = 1; i <= rings; i++) {
    const t = i / rings;
    const rr = rBot + (rTop - rBot) * t;
    ctx.addTorus(rr, i === rings ? 0.0045 : 0.0026, 6, 22, x, yBase + bh * t, z, mat, Math.PI / 2);
  }
  const dy = bh;
  const dr = rTop - rBot;
  const len = Math.sqrt(dy * dy + dr * dr);
  const tilt = Math.atan2(dr, dy);
  for (let s = 0; s < spokes; s++) {
    const a = (s / spokes) * Math.PI * 2;
    const rm = (rBot + rTop) * 0.5;
    const px = x + Math.cos(a) * rm;
    const pz = z + Math.sin(a) * rm;
    const rod = new ctx.THREE.Mesh(new ctx.THREE.CylinderGeometry(0.0022, 0.0022, len, 6), mat);
    rod.position.set(px, yBase + bh / 2, pz);
    rod.rotation.order = 'YXZ';
    rod.rotation.y = -a;
    rod.rotation.z = -tilt;
    rod.castShadow = true;
    ctx.group.add(rod);
  }
}

// =============================================================================
// 1. KITCHEN PROPS & TABLEWARE (Section E — 24 items)
// =============================================================================
function buildKitchenProp(ctx, recipe) {
  const { w, d, h, mats, THREE, mkMat, addBox, addRoundedBox, addCyl, addSphere, addTorus } = ctx;
  const { mainMat, warmWood, whiteMat, chromeMat, darkMetal, glassMat } = mats;
  const v = recipe.variant;

  const bambooMat = mkMat('#c8a97e', 0.62, 0.02, false);
  const glassClear = makeMatStd(ctx, 0xe8f3fa, { roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.36 });
  const mirrorDark = makeMatStd(ctx, 0x1e293b, { roughness: 0.08, metalness: 0.85 });

  switch (v) {
    case 'spice_rack_spin': {
      const r = Math.min(w, d) * 0.48;
      addCyl(r, r * 1.03, 0.018, 22, 0, 0.009, 0, mainMat);
      addCyl(0.014, 0.016, h - 0.04, 14, 0, h * 0.5, 0, chromeMat);
      addCyl(0.022, 0.022, 0.016, 14, 0, h - 0.012, 0, mainMat);
      addCyl(r * 0.9, r * 0.9, 0.012, 20, 0, h * 0.49, 0, mainMat);
      const spices = [0xb91c1c, 0xeab308, 0x3f6212, 0x27272a, 0xf8fafc, 0x7c2d12, 0xd6c7b2, 0xca8a04];
      const capCols = [0xc2410c, 0xa16207, 0x4d7c0f, 0x334155, 0xcbd5e1, 0x9a3412, 0xa8a29e, 0x854d0e];
      for (let tier = 0; tier < 2; tier++) {
        const yB = tier === 0 ? 0.018 : h * 0.496;
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + tier * (Math.PI / 4);
          const jx = Math.cos(ang) * (r * 0.58);
          const jz = Math.sin(ang) * (r * 0.58);
          const idx = tier * 4 + i;
          addCyl(0.022, 0.022, 0.072, 12, jx, yB + 0.036, jz, glassClear);
          addCyl(0.018, 0.018, 0.048, 10, jx, yB + 0.026, jz, makeMatStd(ctx, spices[idx], { roughness: 0.85 }));
          addCyl(0.023, 0.023, 0.016, 12, jx, yB + 0.08, jz, makeMatStd(ctx, capCols[idx], { roughness: 0.45 }));
        }
      }
      break;
    }

    case 'knife_magnet_bar': {
      // Wall item: back at z=0, centered vertically around y=0
      const barH = 0.046;
      const barY = h / 2 - barH / 2;
      addRoundedBox(w, barH, Math.min(d, 0.026), 0.005, 2, 0, barY, 0.013, mainMat);
      addBox(w * 0.96, 0.007, 0.004, 0, barY + 0.01, 0.026, chromeMat);
      addBox(w * 0.96, 0.007, 0.004, 0, barY - 0.01, 0.026, chromeMat);
      const specs = [
        { x: -w * 0.36, bl: 0.165, bw: 0.036 },
        { x: -w * 0.18, bl: 0.15, bw: 0.038 },
        { x: 0, bl: 0.175, bw: 0.024 },
        { x: w * 0.18, bl: 0.125, bw: 0.024 },
        { x: w * 0.36, bl: 0.095, bw: 0.018 },
      ];
      for (const s of specs) {
        addKnife(ctx, s.x, barY + 0.042, 0.03, s.bl, s.bw, darkMetal, chromeMat, true);
      }
      break;
    }

    case 'paper_towel_holder': {
      const r = Math.min(w, d) * 0.48;
      addCyl(r, r * 1.03, 0.02, 20, 0, 0.01, 0, mainMat);
      addCyl(0.01, 0.01, h - 0.02, 12, 0, h / 2, 0, mainMat);
      addSphere(0.016, 12, 0, h - 0.016, 0, mainMat);
      const rollH = h * 0.72;
      const rollR = r * 0.88;
      addCyl(rollR, rollR, rollH, 22, 0, 0.022 + rollH / 2, 0, makeMatStd(ctx, 0xf8fafc, { roughness: 0.9 }));
      addCyl(0.024, 0.024, rollH + 0.003, 14, 0, 0.022 + rollH / 2, 0, makeMatStd(ctx, 0xb8a38d, { roughness: 0.85 }));
      // Slight loose flap
      addBox(0.004, rollH, 0.032, rollR * 0.98, 0.022 + rollH / 2, 0.022, makeMatStd(ctx, 0xffffff, { roughness: 0.92 }), 0, 0.16, 0);
      break;
    }

    case 'mug_tree_wood': {
      const r = Math.min(w, d) * 0.46;
      addCyl(r, r * 1.04, 0.022, 20, 0, 0.011, 0, mainMat);
      addCyl(0.013, 0.015, h - 0.03, 14, 0, h / 2, 0, mainMat);
      addSphere(0.017, 12, 0, h - 0.017, 0, mainMat);
      const pegData = [
        { y: 0.11, a: 0.2, mug: 0xf4f1ea },
        { y: 0.15, a: 2.3, mug: 0x8aa693 },
        { y: 0.19, a: 4.4, mug: 0xc87d55 },
        { y: 0.23, a: 1.1, mug: 0x6b8ea6 },
        { y: 0.27, a: 3.3, mug: null },
        { y: 0.295, a: 5.4, mug: null },
      ];
      for (const p of pegData) {
        const len = 0.068;
        const px = Math.cos(p.a) * (len * 0.42);
        const pz = Math.sin(p.a) * (len * 0.42);
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, len, 8), mainMat);
        peg.position.set(px, p.y + 0.018, pz);
        peg.rotation.order = 'YXZ';
        peg.rotation.y = -p.a;
        peg.rotation.z = -1.05;
        peg.castShadow = true;
        ctx.group.add(peg);
        if (p.mug) {
          const mx = Math.cos(p.a) * 0.056;
          const mz = Math.sin(p.a) * 0.056;
          addMug(ctx, 0.029, 0.066, mx, p.y - 0.04, mz, makeMatStd(ctx, p.mug, { roughness: 0.35 }), makeMatStd(ctx, p.mug, { roughness: 0.35 }), 0, -p.a + Math.PI, 0.25);
        }
      }
      break;
    }

    case 'cutting_board_set': {
      const boardH = Math.min(h * 0.52, 0.024);
      const bodyW = w * 0.78;
      addRoundedBox(bodyW, boardH, d, 0.006, 2, -w * 0.1, boardH / 2, 0, mainMat);
      // Handle extension with groove hole
      addRoundedBox(w * 0.26, boardH, d * 0.3, 0.006, 2, w * 0.37, boardH / 2, 0, mainMat);
      addCyl(0.012, 0.012, boardH + 0.002, 12, w * 0.43, boardH / 2, 0, makeMatStd(ctx, 0x3b2a1c, { roughness: 0.9 }));
      // Knife lying diagonally on board
      const kg = new THREE.Group();
      kg.position.set(-w * 0.08, boardH + 0.008, 0.01);
      kg.rotation.y = -0.35;
      const kh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.022), darkMetal);
      kh.position.x = 0.075;
      kh.castShadow = true;
      kg.add(kh);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.003, 0.036), chromeMat);
      kb.position.set(-0.06, -0.003, -0.003);
      kb.castShadow = true;
      kg.add(kb);
      ctx.group.add(kg);
      break;
    }

    case 'hermetic_jars_trio': {
      const specs = [
        { x: -w * 0.33, r: 0.044, jh: h * 0.94, fill: 0x3b2314, frac: 0.65 },
        { x: 0, r: 0.044, jh: h * 0.76, fill: 0xf1ece2, frac: 0.72 },
        { x: w * 0.33, r: 0.044, jh: h * 0.62, fill: 0xe6d5b2, frac: 0.58 },
      ];
      for (const s of specs) {
        const lidH = 0.022;
        const bodyH = s.jh - lidH;
        addCyl(s.r, s.r, bodyH, 18, s.x, bodyH / 2, 0, glassClear);
        addCyl(s.r * 0.9, s.r * 0.9, bodyH * s.frac, 16, s.x, (bodyH * s.frac) / 2 + 0.004, 0, makeMatStd(ctx, s.fill, { roughness: 0.88 }));
        addTorus(s.r * 0.98, 0.003, 6, 18, s.x, bodyH - 0.004, 0, whiteMat, Math.PI / 2);
        addCyl(s.r * 1.02, s.r * 1.02, lidH, 18, s.x, bodyH + lidH / 2, 0, mainMat);
      }
      break;
    }

    case 'fruit_bowl_wire': {
      const rTop = Math.min(w, d) * 0.49;
      addWireBasket(ctx, rTop * 0.48, rTop, h * 0.85, 0, 0, 0, mainMat, 14, 3);
      // Fruit cluster inside
      const fruits = [
        { p: [-0.04, 0.048, -0.02], r: 0.036, c: 0xdc2626 }, // apple
        { p: [0.042, 0.046, 0.025], r: 0.038, c: 0xf97316 }, // orange
        { p: [-0.015, 0.052, 0.048], r: 0.032, c: 0x65a30d }, // lime
        { p: [0.032, 0.05, -0.045], r: 0.034, c: 0xf59e0b }, // tangerine
        { p: [0.0, 0.088, 0.005], r: 0.033, c: 0xb91c1c }, // top apple
      ];
      for (const f of fruits) {
        addSphere(f.r, 12, f.p[0], f.p[1], f.p[2], makeMatStd(ctx, f.c, { roughness: 0.45 }));
      }
      // Banana arc
      addTube(ctx, [[-0.08, 0.08, -0.03], [-0.02, 0.115, -0.05], [0.06, 0.105, -0.03]], 0.014, 12, 8, makeMatStd(ctx, 0xfacc15, { roughness: 0.55 }));
      break;
    }

    case 'thermos_coffee_set': {
      const tx = -w * 0.18;
      const tr = 0.056;
      const th = h * 0.88;
      addCyl(tr * 0.92, tr * 1.05, th * 0.72, 20, tx, th * 0.36, 0, mainMat);
      addCyl(tr * 0.72, tr * 0.92, th * 0.22, 20, tx, th * 0.83, 0, mainMat);
      addCyl(tr * 0.74, tr * 0.74, th * 0.09, 18, tx, th * 0.985, 0, darkMetal);
      // Wood handle
      addTube(ctx, [[tx - tr * 0.8, th * 0.78, 0], [tx - tr * 1.5, th * 0.65, 0], [tx - tr * 1.45, th * 0.3, 0], [tx - tr * 0.95, th * 0.2, 0]], 0.0085, 12, 8, warmWood);
      // Spout
      addBox(0.032, 0.02, 0.018, tx + tr * 0.78, th * 0.85, 0, mainMat, 0, 0, 0.35);
      // Two cups & saucers
      for (const [cx, cz] of [[w * 0.24, -0.042], [w * 0.26, 0.046]]) {
        addCyl(0.046, 0.034, 0.008, 16, cx, 0.004, cz, whiteMat);
        addMug(ctx, 0.026, 0.052, cx, 0.008, cz, whiteMat, whiteMat, 0, 0.4, 0);
      }
      break;
    }

    case 'clay_water_filter': {
      const r = Math.min(w, d) * 0.46;
      const clayMat = mkMat(ctx.colorHex, 0.82, 0.02, true);
      // Base foot ring
      addCyl(r * 0.76, r * 0.82, 0.024, 22, 0, 0.012, 0, clayMat);
      // Lower chamber
      const lowerPts = [
        new THREE.Vector2(0, 0.024),
        new THREE.Vector2(r * 0.84, 0.024),
        new THREE.Vector2(r, 0.1),
        new THREE.Vector2(r * 0.98, 0.2),
        new THREE.Vector2(r * 0.92, 0.23),
      ];
      addMesh(ctx, new THREE.LatheGeometry(lowerPts, 24), clayMat);
      // Upper chamber
      const upperPts = [
        new THREE.Vector2(r * 0.94, 0.228),
        new THREE.Vector2(r * 1.0, 0.24),
        new THREE.Vector2(r * 0.96, 0.36),
        new THREE.Vector2(r * 0.92, 0.385),
        new THREE.Vector2(r * 1.03, 0.39),
      ];
      addMesh(ctx, new THREE.LatheGeometry(upperPts, 24), clayMat);
      // Stepped lid + knob
      addCyl(r * 0.95, r * 1.03, 0.022, 22, 0, 0.4, 0, clayMat);
      addSphere(0.018, 12, 0, h - 0.018, 0, clayMat);
      // Front tap spigot
      addCyl(0.01, 0.01, 0.036, 10, 0, 0.09, r + 0.012, darkMetal, Math.PI / 2);
      addCyl(0.006, 0.005, 0.022, 8, 0, 0.08, r + 0.028, darkMetal);
      addBox(0.022, 0.005, 0.014, 0, 0.104, r + 0.024, darkMetal);
      break;
    }

    case 'dish_towel_hook': {
      // Wall item: back at z=0
      const hookY = h * 0.42;
      addCyl(0.02, 0.022, 0.01, 14, 0, hookY, 0.005, chromeMat, Math.PI / 2);
      addCyl(0.006, 0.006, 0.036, 10, 0, hookY, 0.022, chromeMat, Math.PI / 2);
      addSphere(0.009, 10, 0, hookY, 0.04, chromeMat);
      // Draped pleated cloth hanging down
      const towelH = h * 0.84;
      const topY = hookY - 0.01;
      for (let i = 0; i < 4; i++) {
        const fx = -0.055 + i * 0.036;
        const fz = 0.026 + (i % 2 === 0 ? 0.008 : 0.0);
        const fw = 0.042;
        const fLen = towelH - Math.abs(i - 1.5) * 0.014;
        addRoundedBox(fw, fLen, 0.014, 0.006, 2, fx, topY - fLen / 2, fz, mainMat, 0.04, (i - 1.5) * 0.08, 0);
      }
      // Accent woven stripe band near bottom
      addBox(w * 0.62, 0.026, 0.022, 0, -h * 0.31, 0.032, makeMatStd(ctx, 0x64748b, { roughness: 0.9 }));
      break;
    }

    case 'dish_rack_wall': {
      // Wall item: back at z=0
      const halfW = w / 2;
      // Side wire uprights
      for (const sx of [-halfW + 0.012, halfW - 0.012]) {
        addCyl(0.005, 0.005, h * 0.94, 8, sx, 0, 0.012, mainMat);
        addCyl(0.005, 0.005, h * 0.94, 8, sx, 0, d - 0.012, mainMat);
        for (const ty of [-h * 0.42, 0.06]) {
          addCyl(0.005, 0.005, d - 0.024, 8, sx, ty, d / 2, mainMat, Math.PI / 2);
        }
      }
      // Bottom drip tray
      addRoundedBox(w * 0.94, 0.012, d * 0.92, 0.004, 2, 0, -h * 0.46, d * 0.5, chromeMat);
      // Horizontal front/back bars for both tiers
      for (const ty of [-h * 0.38, 0.08]) {
        addBox(w * 0.96, 0.008, 0.008, 0, ty, 0.014, mainMat);
        addBox(w * 0.96, 0.008, 0.008, 0, ty, d - 0.014, mainMat);
        addBox(w * 0.96, 0.008, 0.008, 0, ty + 0.055, d - 0.014, mainMat);
      }
      // Upper plates upright
      for (let i = 0; i < 6; i++) {
        const px = -halfW + 0.09 + i * 0.066;
        addCyl(0.095, 0.095, 0.01, 18, px, 0.16, d * 0.52, whiteMat, 0, 0, Math.PI / 2);
      }
      // Lower bowls
      for (const bx of [-0.14, 0.02]) {
        addCyl(0.062, 0.042, 0.058, 16, bx, -h * 0.33, d * 0.5, whiteMat);
      }
      // Side hanging utensil cup
      addRoundedBox(0.085, 0.11, 0.075, 0.01, 2, halfW - 0.065, -h * 0.25, d * 0.6, mainMat);
      for (let u = 0; u < 3; u++) {
        addCyl(0.004, 0.004, 0.12, 6, halfW - 0.08 + u * 0.016, -h * 0.14, d * 0.6, chromeMat, 0.1, 0, (u - 1) * 0.14);
      }
      break;
    }

    case 'utensil_crock_ceramic': {
      const r = Math.min(w, d) * 0.46;
      const ch = h * 0.58;
      addCyl(r * 0.96, r * 0.9, ch, 20, 0, ch / 2, 0, mainMat);
      addTorus(r * 0.95, 0.007, 8, 22, 0, ch - 0.004, 0, mainMat, Math.PI / 2);
      addCyl(r * 0.84, r * 0.84, 0.008, 16, 0, ch - 0.015, 0, makeMatStd(ctx, 0x334155, { roughness: 0.9 }));
      // Wooden spoon
      addCyl(0.005, 0.004, h * 0.82, 8, -0.02, h * 0.52, -0.01, warmWood, 0.12, 0, 0.18);
      addSphere(0.018, 10, -0.04, h * 0.91, -0.026, warmWood, 1, 1.35, 0.35);
      // Slotted spatula
      addCyl(0.005, 0.004, h * 0.78, 8, 0.022, h * 0.48, 0.012, darkMetal, -0.1, 0, -0.18);
      addRoundedBox(0.036, 0.056, 0.005, 0.002, 1, 0.042, h * 0.86, 0.024, darkMetal, -0.1, 0.25, -0.18);
      // Wire whisk
      addCyl(0.007, 0.006, h * 0.5, 8, 0.0, h * 0.44, -0.02, chromeMat, -0.2, 0, 0.04);
      addTorus(0.018, 0.002, 6, 14, -0.002, h * 0.74, -0.042, chromeMat, -0.2, 0, 0);
      addTorus(0.018, 0.002, 6, 14, -0.002, h * 0.74, -0.042, chromeMat, -0.2, Math.PI / 2, 0);
      break;
    }

    case 'soap_sponge_caddy': {
      addRoundedBox(w, 0.018, d, 0.006, 2, 0, 0.009, 0, mainMat);
      // Soap pump bottle
      const bx = -w * 0.22;
      addRoundedBox(0.068, h * 0.62, 0.068, 0.014, 2, bx, 0.018 + h * 0.31, 0, mainMat);
      addCyl(0.014, 0.016, 0.024, 12, bx, 0.018 + h * 0.62 + 0.012, 0, chromeMat);
      addCyl(0.006, 0.006, 0.03, 10, bx, 0.018 + h * 0.62 + 0.036, 0, chromeMat);
      addRoundedBox(0.042, 0.01, 0.014, 0.004, 1, bx + 0.016, 0.018 + h * 0.62 + 0.052, 0, chromeMat);
      // Two-tone yellow/green sponge leaning
      addBox(0.068, 0.028, 0.044, w * 0.22, 0.036, 0, makeMatStd(ctx, 0xfacc15, { roughness: 0.92 }), 0, 0.12, -0.25);
      addBox(0.068, 0.009, 0.044, w * 0.225, 0.054, 0, makeMatStd(ctx, 0x15803d, { roughness: 0.95 }), 0, 0.12, -0.25);
      break;
    }

    case 'gooseneck_kettle': {
      const r = Math.min(w, d) * 0.42;
      const bodyPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(r, 0),
        new THREE.Vector2(r * 0.98, h * 0.32),
        new THREE.Vector2(r * 0.72, h * 0.78),
        new THREE.Vector2(r * 0.68, h * 0.84),
      ];
      addMesh(ctx, new THREE.LatheGeometry(bodyPts, 24), mainMat);
      addCyl(r * 0.7, r * 0.7, 0.012, 20, 0, h * 0.86, 0, mainMat);
      addSphere(0.015, 12, 0, h - 0.012, 0, warmWood);
      // Gooseneck S-curve spout
      addTube(
        ctx,
        [[r * 0.82, h * 0.16, 0], [r * 1.38, h * 0.28, 0], [r * 1.48, h * 0.62, 0], [r * 1.72, h * 0.82, 0], [r * 1.9, h * 0.86, 0]],
        0.0065,
        18,
        10,
        mainMat
      );
      // Wooden ergonomic handle
      addTube(
        ctx,
        [[-r * 0.76, h * 0.72, 0], [-r * 1.45, h * 0.66, 0], [-r * 1.5, h * 0.26, 0], [-r * 0.9, h * 0.22, 0]],
        0.009,
        14,
        8,
        warmWood
      );
      break;
    }

    case 'pressure_cooker_inox': {
      const r = Math.min(w, d) * 0.44;
      const bodyH = h * 0.64;
      addCyl(r, r * 0.94, bodyH, 24, -0.02, bodyH / 2, 0, mainMat);
      addCyl(r * 1.03, r * 1.02, 0.018, 24, -0.02, bodyH + 0.008, 0, mainMat);
      // Crossbar lock bridge
      addBox(r * 1.7, 0.012, 0.026, -0.02, bodyH + 0.024, 0, mainMat);
      // Regulator valve pin
      addCyl(0.012, 0.014, 0.032, 12, -0.02, bodyH + 0.046, 0, darkMetal);
      addCyl(0.006, 0.006, 0.014, 8, -0.02 + 0.038, bodyH + 0.024, 0, makeMatStd(ctx, 0xef4444, { roughness: 0.4 }));
      // Long black bakelite handle + short ear handle
      addRoundedBox(0.11, 0.022, 0.03, 0.006, 2, r + 0.025, bodyH * 0.85, 0, darkMetal, 0, 0, 0.06);
      addRoundedBox(0.036, 0.018, 0.056, 0.005, 2, -r - 0.032, bodyH * 0.78, 0, darkMetal);
      break;
    }

    case 'pot_set_stacked': {
      const specs = [
        { r: Math.min(w, d) * 0.46, ph: h * 0.36, y: 0 },
        { r: Math.min(w, d) * 0.37, ph: h * 0.31, y: h * 0.36 },
        { r: Math.min(w, d) * 0.28, ph: h * 0.26, y: h * 0.67 },
      ];
      for (const s of specs) {
        addCyl(s.r, s.r * 0.96, s.ph, 22, 0, s.y + s.ph / 2, 0, mainMat);
        // Glass lid rim
        addCyl(s.r * 1.01, s.r * 1.01, 0.01, 22, 0, s.y + s.ph + 0.002, 0, glassClear);
        addTorus(s.r, 0.004, 6, 22, 0, s.y + s.ph + 0.002, 0, chromeMat, Math.PI / 2);
        // Ear handles
        for (const sx of [-1, 1]) {
          addTorus(0.018, 0.004, 6, 10, sx * (s.r + 0.012), s.y + s.ph * 0.75, 0, darkMetal, Math.PI / 2, 0, sx * 0.2, Math.PI);
        }
      }
      addSphere(0.014, 10, 0, h - 0.012, 0, darkMetal);
      break;
    }

    case 'pitcher_glass_set': {
      const px = -w * 0.16;
      const pr = 0.056;
      const ph = h * 0.92;
      addCyl(pr * 0.85, pr, ph, 20, px, ph / 2, 0, glassClear);
      addCyl(pr * 0.88, pr * 0.94, ph * 0.62, 18, px, ph * 0.32, 0, makeMatStd(ctx, 0xfef08a, { transparent: true, opacity: 0.45, roughness: 0.12 }));
      addCyl(pr * 0.88, pr * 0.88, 0.018, 18, px, ph + 0.006, 0, bambooMat);
      addTube(ctx, [[px - pr * 0.82, ph * 0.82, 0], [px - pr * 1.45, ph * 0.72, 0], [px - pr * 1.4, ph * 0.28, 0], [px - pr * 0.95, ph * 0.22, 0]], 0.0065, 12, 8, glassClear);
      // Two low glasses
      for (const [gx, gz] of [[w * 0.24, -0.036], [w * 0.28, 0.04]]) {
        addCyl(0.034, 0.028, 0.088, 16, gx, 0.044, gz, glassClear);
        addCyl(0.028, 0.025, 0.048, 14, gx, 0.028, gz, makeMatStd(ctx, 0xfef08a, { transparent: true, opacity: 0.45, roughness: 0.12 }));
      }
      break;
    }

    case 'baking_dish_ceramic': {
      const bw = w * 0.82;
      addRoundedBox(bw, h, d, 0.018, 3, 0, h / 2, 0, mainMat);
      // Recessed dark glaze interior
      addRoundedBox(bw * 0.88, h * 0.35, d * 0.84, 0.01, 2, 0, h * 0.86, 0, makeMatStd(ctx, 0xfaf7f2, { roughness: 0.25 }));
      // Loop handles on sides
      for (const sx of [-1, 1]) {
        addRoundedBox(0.03, h * 0.24, d * 0.42, 0.006, 2, sx * (bw / 2 + 0.012), h * 0.78, 0, mainMat);
      }
      break;
    }

    case 'coffee_tray_wood': {
      const baseH = 0.016;
      addRoundedBox(w, baseH, d, 0.008, 2, 0, baseH / 2, 0, mainMat);
      // Raised rim walls
      for (const sz of [-d / 2 + 0.007, d / 2 - 0.007]) {
        addBox(w, 0.028, 0.014, 0, baseH + 0.012, sz, mainMat);
      }
      for (const sx of [-w / 2 + 0.007, w / 2 - 0.007]) {
        addBox(0.014, 0.034, d, sx, baseH + 0.015, 0, mainMat);
      }
      // Little pot/bule
      addCyl(0.042, 0.052, 0.102, 16, -w * 0.22, baseH + 0.051, -0.02, whiteMat);
      addSphere(0.012, 10, -w * 0.22, baseH + 0.11, -0.02, warmWood);
      addTube(ctx, [[-w * 0.22 - 0.04, baseH + 0.08, -0.02], [-w * 0.22 - 0.072, baseH + 0.06, -0.02], [-w * 0.22 - 0.045, baseH + 0.03, -0.02]], 0.005, 8, 6, whiteMat);
      // Sugar jar
      addCyl(0.036, 0.034, 0.064, 14, w * 0.04, baseH + 0.032, 0.03, makeMatStd(ctx, 0x8aa693, { roughness: 0.35 }));
      addCyl(0.038, 0.038, 0.012, 14, w * 0.04, baseH + 0.068, 0.03, warmWood);
      // Mug
      addMug(ctx, 0.032, 0.072, w * 0.26, baseH, -0.01, whiteMat, whiteMat, 0, 0.5, 0);
      break;
    }

    case 'microwave_wall_shelf': {
      // Wall item: back at z=0, centered around y=0
      const shelfY = -h * 0.1;
      addRoundedBox(w, 0.022, d, 0.004, 2, 0, shelfY, d / 2, mainMat);
      // Side L-brackets + diagonal braces
      for (const sx of [-w * 0.43, w * 0.43]) {
        addBox(0.018, h * 0.65, 0.018, sx, shelfY + h * 0.22, 0.01, mainMat);
        addBox(0.018, 0.018, d * 0.85, sx, shelfY - 0.018, d * 0.44, mainMat);
        addBox(0.014, 0.24, 0.014, sx, shelfY + 0.07, d * 0.28, mainMat, -0.78, 0, 0);
        // Side guard rail
        addBox(0.01, 0.012, d * 0.9, sx, shelfY + 0.034, d * 0.5, chromeMat);
      }
      // Under-shelf rail + 3 S-hooks
      const railY = shelfY - 0.072;
      addCyl(0.006, 0.006, w * 0.84, 10, 0, railY, 0.09, chromeMat, 0, 0, Math.PI / 2);
      for (const hx of [-w * 0.26, 0, w * 0.26]) {
        addCyl(0.003, 0.003, 0.06, 6, hx, railY + 0.03, 0.09, chromeMat);
        addTorus(0.012, 0.003, 6, 10, hx, railY - 0.015, 0.09, chromeMat, 0, Math.PI / 2, 0, Math.PI * 1.4);
      }
      break;
    }

    case 'egg_basket_wire': {
      const r = Math.min(w, d) * 0.46;
      addWireBasket(ctx, r * 0.72, r, h * 0.56, 0, 0, 0, mainMat, 12, 2);
      // Arch handle over basket
      addTorus(r * 0.94, 0.0035, 6, 20, 0, h * 0.56, 0, mainMat, 0, 0, 0, Math.PI);
      const eggs = [
        { p: [-0.03, 0.032, -0.025], c: 0xf8f5ef, rx: 0.3, rz: 0.2 },
        { p: [0.032, 0.032, -0.022], c: 0xc89b72, rx: -0.25, rz: 0.15 },
        { p: [-0.028, 0.032, 0.032], c: 0xd4a982, rx: 0.2, rz: -0.3 },
        { p: [0.034, 0.032, 0.032], c: 0xf5f0e6, rx: -0.3, rz: -0.2 },
        { p: [0.0, 0.054, 0.004], c: 0xbf8f65, rx: 1.1, rz: 0.35 },
        { p: [0.0, 0.03, -0.05], c: 0xfbf9f5, rx: 0.5, rz: 0.1 },
      ];
      for (const e of eggs) {
        const eg = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), makeMatStd(ctx, e.c, { roughness: 0.72 }));
        eg.scale.set(0.86, 1.16, 0.86);
        eg.position.set(e.p[0], e.p[1], e.p[2]);
        eg.rotation.set(e.rx, 0, e.rz);
        eg.castShadow = true;
        ctx.group.add(eg);
      }
      break;
    }

    case 'french_press': {
      const r = Math.min(w, d) * 0.42;
      const bodyH = h * 0.74;
      addCyl(r, r, bodyH, 20, 0, bodyH / 2 + 0.01, 0, glassClear);
      addCyl(r * 0.9, r * 0.9, bodyH * 0.56, 16, 0, bodyH * 0.3, 0, makeMatStd(ctx, 0x2b1b12, { roughness: 0.28 }));
      // Stainless steel cage straps
      addCyl(r * 1.06, r * 1.08, 0.016, 20, 0, 0.008, 0, chromeMat);
      addTorus(r * 1.04, 0.004, 6, 22, 0, bodyH * 0.32, 0, chromeMat, Math.PI / 2);
      addTorus(r * 1.04, 0.004, 6, 22, 0, bodyH * 0.86, 0, chromeMat, Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        addBox(0.008, bodyH * 0.9, 0.004, Math.cos(a) * (r * 1.05), bodyH * 0.46, Math.sin(a) * (r * 1.05), chromeMat, 0, -a + Math.PI / 2, 0);
      }
      // Lid + plunger rod + knob
      addCyl(r * 1.08, r * 1.08, 0.016, 20, 0, bodyH + 0.016, 0, chromeMat);
      addCyl(0.005, 0.005, h * 0.16, 8, 0, bodyH + 0.04, 0, chromeMat);
      addCyl(0.016, 0.012, 0.016, 12, 0, h - 0.008, 0, darkMetal);
      // Side handle
      addTube(ctx, [[-r * 1.02, bodyH * 0.84, 0], [-r * 1.48, bodyH * 0.72, 0], [-r * 1.44, bodyH * 0.25, 0], [-r * 1.02, bodyH * 0.2, 0]], 0.007, 12, 8, mainMat);
      break;
    }

    case 'oil_vinegar_set': {
      addRoundedBox(w, 0.016, d, 0.006, 2, 0, 0.008, 0, bambooMat);
      addCyl(0.006, 0.006, h * 0.76, 8, 0, h * 0.39, 0, chromeMat);
      addTorus(0.018, 0.004, 6, 14, 0, h * 0.78, 0, chromeMat, 0, Math.PI / 2, 0, Math.PI);
      const oliveMat = makeMatStd(ctx, 0x3f6212, { roughness: 0.12, transparent: true, opacity: 0.76 });
      const vinegarMat = makeMatStd(ctx, 0x92400e, { roughness: 0.12, transparent: true, opacity: 0.76 });
      for (const [bx, m] of [[-w * 0.26, oliveMat], [w * 0.26, vinegarMat]]) {
        addBottle(ctx, 0.029, h * 0.56, h * 0.26, bx, 0.016, 0, m, chromeMat);
        // Spout tip
        addCyl(0.003, 0.005, 0.032, 8, bx + 0.004, h * 0.94, 0, chromeMat, 0, 0, -0.35);
      }
      break;
    }

    case 'mini_sink_trash': {
      const r = Math.min(w, d) * 0.45;
      const bodyH = h * 0.78;
      addCyl(r, r * 0.88, bodyH, 22, 0, bodyH / 2, 0, mainMat);
      addTorus(r * 1.02, 0.006, 8, 22, 0, bodyH, 0, chromeMat, Math.PI / 2);
      // Swing dome lid slightly tilted
      addCyl(r * 0.92, r * 0.96, 0.028, 20, 0, bodyH + 0.014, 0, chromeMat, 0.16, 0, 0);
      addSphere(r * 0.86, 16, 0, bodyH + 0.012, 0, mainMat, 1, 0.28, 1);
      // Wire bail handle arched over side
      addTorus(r * 1.04, 0.0035, 6, 20, 0, bodyH * 0.75, 0, chromeMat, 0.7, 0, 0, Math.PI);
      break;
    }

    default:
      addRoundedBox(w, h, d, 0.01, 2, 0, h / 2, 0, mainMat);
  }
}

// =============================================================================
// 2. APPLIANCES & CLIMATE (Section F — 36 items)
// =============================================================================
function buildAppliance(ctx, recipe) {
  const { w, d, h, mats, THREE, mkMat, addBox, addRoundedBox, addCyl, addSphere, addTorus } = ctx;
  const { mainMat, whiteMat, chromeMat, darkMetal, glassMat } = mats;
  const v = recipe.variant;

  const mirrorDark = makeMatStd(ctx, 0x111827, { roughness: 0.06, metalness: 0.86 });
  const burnerBlack = makeMatStd(ctx, 0x18181b, { roughness: 0.42, metalness: 0.4 });
  const glassClear = makeMatStd(ctx, 0xe8f3fa, { roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.34 });
  const blueWater = makeMatStd(ctx, 0x38bdf8, { roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.48 });

  const buildStove = (burners, isBlackGlass = false) => {
    const legH = 0.06;
    const bodyH = h - legH - 0.04;
    addFeet4(ctx, w, d, legH, 0.022, darkMetal, 0.05, 0.05);
    addRoundedBox(w, bodyH, d * 0.96, 0.012, 2, 0, legH + bodyH / 2, 0, mainMat);
    // Cooktop deck
    const topY = legH + bodyH;
    addRoundedBox(w * 0.99, 0.022, d * 0.96, 0.006, 2, 0, topY + 0.01, 0, isBlackGlass ? mirrorDark : burnerBlack);
    // Control panel sloped front strip + knobs
    const knobCount = burners === 5 ? 6 : 5;
    addBox(w * 0.97, 0.068, 0.026, 0, topY - 0.036, d * 0.49, isBlackGlass ? mirrorDark : mainMat, -0.35, 0, 0);
    for (let i = 0; i < knobCount; i++) {
      const kx = -w * 0.38 + (i / (knobCount - 1)) * (w * 0.76);
      addCyl(0.015, 0.016, 0.022, 12, kx, topY - 0.036, d * 0.515, isBlackGlass ? chromeMat : darkMetal, Math.PI / 2 - 0.35);
    }
    // Oven door + recessed glass window + handle
    const doorH = bodyH * 0.72;
    const doorY = legH + doorH / 2 + 0.03;
    addRoundedBox(w * 0.94, doorH, 0.024, 0.008, 2, 0, doorY, d * 0.485, isBlackGlass ? mirrorDark : mainMat);
    addRoundedBox(w * 0.74, doorH * 0.62, 0.012, 0.01, 2, 0, doorY - 0.02, d * 0.498, mirrorDark);
    // Chrome handle bar
    addCyl(0.01, 0.01, w * 0.76, 12, 0, doorY + doorH * 0.36, d * 0.53, chromeMat, 0, 0, Math.PI / 2);
    for (const sx of [-w * 0.32, w * 0.32]) {
      addCyl(0.009, 0.009, 0.04, 8, sx, doorY + doorH * 0.36, d * 0.505, chromeMat, Math.PI / 2);
    }
    // Burners + cast iron grates
    const pos = burners === 5
      ? [
          [-w * 0.3, -d * 0.22, 0.046],
          [w * 0.3, -d * 0.22, 0.046],
          [-w * 0.3, d * 0.16, 0.04],
          [w * 0.3, d * 0.16, 0.04],
          [0, -0.02, 0.062], // triple crown center
        ]
      : [
          [-w * 0.24, -d * 0.2, 0.044],
          [w * 0.24, -d * 0.2, 0.044],
          [-w * 0.24, d * 0.16, 0.04],
          [w * 0.24, d * 0.16, 0.04],
        ];
    for (const [bx, bz, br] of pos) {
      addCyl(br, br * 1.05, 0.012, 18, bx, topY + 0.024, bz, chromeMat);
      addCyl(br * 0.78, br * 0.78, 0.015, 16, bx, topY + 0.027, bz, burnerBlack);
      addTorus(br * 1.28, 0.005, 6, 16, bx, topY + 0.036, bz, burnerBlack, Math.PI / 2);
      addBox(br * 2.8, 0.008, 0.008, bx, topY + 0.036, bz, burnerBlack);
      addBox(0.008, 0.008, br * 2.8, bx, topY + 0.036, bz, burnerBlack);
    }
    // Rear glass lid (open at slight angle for classic 4-burner stoves)
    if (!isBlackGlass) {
      const lidH = d * 0.78;
      addRoundedBox(w * 0.96, lidH, 0.01, 0.004, 1, 0, topY + lidH * 0.45, -d * 0.45, makeMatStd(ctx, 0x94a3b8, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35 }), -0.14, 0, 0);
      addBox(w * 0.96, 0.016, 0.014, 0, topY + 0.028, -d * 0.44, darkMetal);
    }
  };

  switch (v) {
    case 'stove_4b_inox':
    case 'stove_4b_white':
      buildStove(4, false);
      break;
    case 'stove_5b_black':
      buildStove(5, true);
      break;

    case 'cooktop_ind_4b':
    case 'cooktop_ind_2b': {
      const two = v === 'cooktop_ind_2b';
      addRoundedBox(w, h * 0.7, d, 0.008, 2, 0, h * 0.35, 0, mirrorDark);
      addBox(w * 0.98, 0.008, d * 0.96, 0, h * 0.76, 0, makeMatStd(ctx, 0x0b0f19, { roughness: 0.08, metalness: 0.3 }));
      const zones = two
        ? [[0, -d * 0.2, 0.085], [0, d * 0.14, 0.07]]
        : [[-w * 0.24, -d * 0.19, 0.088], [w * 0.24, -d * 0.19, 0.076], [-w * 0.24, d * 0.13, 0.072], [w * 0.24, d * 0.13, 0.088]];
      const ringMat = makeMatStd(ctx, 0x94a3b8, { roughness: 0.4, metalness: 0.2 });
      for (const [zx, zz, zr] of zones) {
        addTorus(zr, 0.0022, 6, 26, zx, h * 0.84, zz, ringMat, Math.PI / 2);
        addTorus(zr * 0.56, 0.0018, 6, 20, zx, h * 0.84, zz, ringMat, Math.PI / 2);
      }
      // Touch control strip
      addBox(two ? w * 0.56 : w * 0.34, 0.003, 0.036, 0, h * 0.85, d * 0.36, makeMatStd(ctx, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.65, roughness: 0.2 }));
      break;
    }

    case 'fridge_retro_1d':
    case 'minifridge_retro': {
      const mini = v === 'minifridge_retro';
      const footH = mini ? 0.08 : 0.09;
      const bodyH = h - footH;
      addFeet4(ctx, w, d, footH, 0.024, chromeMat, 0.07, 0.07);
      // Generously rounded retro shell + bowed door
      addRoundedBox(w, bodyH, d * 0.9, mini ? 0.055 : 0.075, 4, 0, footH + bodyH / 2, -d * 0.03, mainMat);
      addRoundedBox(w * 0.98, bodyH * 0.96, d * 0.12, mini ? 0.045 : 0.06, 4, 0, footH + bodyH / 2, d * 0.43, mainMat);
      // Vintage horizontal/vertical chrome handle
      const hy = mini ? footH + bodyH * 0.72 : footH + bodyH * 0.62;
      addCyl(0.011, 0.011, mini ? w * 0.36 : bodyH * 0.24, 12, mini ? -w * 0.2 : -w * 0.36, hy, d * 0.525, chromeMat, 0, 0, mini ? Math.PI / 2 : 0);
      addCyl(0.009, 0.009, 0.038, 8, mini ? -w * 0.32 : -w * 0.36, hy + (mini ? 0 : bodyH * 0.09), d * 0.495, chromeMat, Math.PI / 2);
      addCyl(0.009, 0.009, 0.038, 8, mini ? -w * 0.08 : -w * 0.36, hy - (mini ? 0 : bodyH * 0.09), d * 0.495, chromeMat, Math.PI / 2);
      // Chrome retro logo emblem
      addRoundedBox(w * 0.24, 0.022, 0.01, 0.005, 1, 0, footH + bodyH * 0.84, d * 0.495, chromeMat);
      break;
    }

    case 'fridge_inverse_inox': {
      const footH = 0.03;
      const bodyH = h - footH;
      addFeet4(ctx, w, d, footH, 0.026, darkMetal, 0.06, 0.06);
      addRoundedBox(w, bodyH, d * 0.88, 0.015, 2, 0, footH + bodyH / 2, -d * 0.04, mainMat);
      const freezH = bodyH * 0.35;
      const topH = bodyH - freezH - 0.016;
      // Lower freezer drawer door
      addRoundedBox(w * 0.99, freezH, 0.045, 0.01, 2, 0, footH + freezH / 2, d * 0.43, mainMat);
      // Upper fridge door
      addRoundedBox(w * 0.99, topH, 0.045, 0.01, 2, 0, footH + freezH + 0.016 + topH / 2, d * 0.43, mainMat);
      // Dark seam gap & recessed handles
      addBox(w * 0.97, 0.014, 0.05, 0, footH + freezH + 0.008, d * 0.425, darkMetal);
      addBox(0.018, 0.42, 0.02, -w * 0.39, footH + freezH + 0.3, d * 0.46, chromeMat);
      addBox(w * 0.45, 0.018, 0.02, 0, footH + freezH - 0.03, d * 0.46, chromeMat);
      // Digital LED temp display
      const dTex = getLedDisplayTexture(THREE, '04°', '#38bdf8');
      addBox(0.11, 0.16, 0.008, 0, footH + freezH + topH * 0.56, d * 0.456, new THREE.MeshStandardMaterial({ color: dTex ? 0xffffff : 0x0f172a, roughness: 0.2, map: dTex || null, emissive: 0xffffff, emissiveMap: dTex || null, emissiveIntensity: 0.75 }));
      break;
    }

    case 'fridge_side_compact': {
      const footH = 0.03;
      const bodyH = h - footH;
      addFeet4(ctx, w, d, footH, 0.026, darkMetal, 0.06, 0.06);
      addRoundedBox(w, bodyH, d * 0.86, 0.014, 2, 0, footH + bodyH / 2, -d * 0.04, mainMat);
      const freezH = bodyH * 0.33;
      const topH = bodyH - freezH - 0.016;
      const doorW = w * 0.485;
      // Lower freezer drawer
      addRoundedBox(w * 0.99, freezH, 0.045, 0.01, 2, 0, footH + freezH / 2, d * 0.425, mainMat);
      addCyl(0.011, 0.011, w * 0.68, 10, 0, footH + freezH - 0.045, d * 0.47, chromeMat, 0, 0, Math.PI / 2);
      // Upper French doors
      for (const sx of [-1, 1]) {
        const dx = sx * (doorW / 2 + 0.006);
        addRoundedBox(doorW, topH, 0.045, 0.01, 2, dx, footH + freezH + 0.016 + topH / 2, d * 0.425, mainMat);
        addCyl(0.011, 0.011, topH * 0.5, 10, sx * 0.045, footH + freezH + 0.016 + topH * 0.42, d * 0.47, chromeMat);
      }
      // Ice/water dispenser recess on left door
      const dispX = -doorW / 2 - 0.006;
      const dispY = footH + freezH + 0.016 + topH * 0.46;
      addRoundedBox(0.18, 0.28, 0.018, 0.01, 2, dispX, dispY, d * 0.448, darkMetal);
      addBox(0.14, 0.01, 0.04, dispX, dispY - 0.125, d * 0.458, chromeMat);
      addBox(0.05, 0.09, 0.01, dispX, dispY - 0.02, d * 0.456, chromeMat);
      break;
    }

    case 'freezer_chest_sm': {
      addFeet4(ctx, w, d, 0.035, 0.024, darkMetal, 0.05, 0.05);
      const bodyH = h - 0.095;
      addRoundedBox(w, bodyH, d, 0.018, 2, 0, 0.035 + bodyH / 2, 0, mainMat);
      // Upper hinged lid
      addRoundedBox(w * 1.01, 0.06, d * 1.01, 0.014, 2, 0, h - 0.03, 0, mainMat);
      // Recessed front handle
      addRoundedBox(w * 0.28, 0.032, 0.026, 0.006, 2, 0, h - 0.028, d * 0.51, darkMetal);
      // Side vent louver grille
      for (let i = 0; i < 4; i++) {
        addBox(0.01, 0.01, d * 0.36, w * 0.502, 0.14 + i * 0.028, d * 0.15, darkMetal);
      }
      // Small thermostat control & green LED
      addRoundedBox(0.11, 0.048, 0.012, 0.006, 2, w * 0.3, 0.12, d * 0.502, whiteMat);
      addCyl(0.012, 0.012, 0.012, 10, w * 0.28, 0.12, d * 0.51, darkMetal, Math.PI / 2);
      addSphere(0.006, 8, w * 0.33, 0.12, d * 0.51, makeMatStd(ctx, 0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.9 }));
      break;
    }

    case 'microwave_white':
    case 'microwave_inox_mirror': {
      const mirror = v === 'microwave_inox_mirror';
      const footH = 0.016;
      const bh = h - footH;
      addFeet4(ctx, w, d, footH, 0.014, darkMetal, 0.04, 0.04);
      addRoundedBox(w, bh, d, 0.014, 2, 0, footH + bh / 2, 0, mainMat);
      // Left door
      const doorW = w * 0.72;
      const doorX = -w * 0.125;
      addRoundedBox(doorW, bh * 0.88, 0.02, 0.008, 2, doorX, footH + bh / 2, d / 2 + 0.006, mirror ? mirrorDark : mainMat);
      addRoundedBox(doorW * 0.78, bh * 0.62, 0.008, 0.008, 2, doorX, footH + bh / 2, d / 2 + 0.015, mirrorDark);
      // Door handle
      addCyl(0.008, 0.008, bh * 0.68, 10, doorX + doorW * 0.42, footH + bh / 2, d / 2 + 0.036, mirror ? chromeMat : darkMetal);
      // Right control panel + LED
      const px = w * 0.36;
      addRoundedBox(w * 0.2, bh * 0.86, 0.012, 0.004, 1, px, footH + bh / 2, d / 2 + 0.008, darkMetal);
      const tex = getLedDisplayTexture(THREE, '12:30', mirror ? '#38bdf8' : '#4ade80');
      addBox(w * 0.15, 0.032, 0.006, px, footH + bh * 0.72, d / 2 + 0.015, new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : 0x0b1220, roughness: 0.2, map: tex || null, emissive: 0xffffff, emissiveMap: tex || null, emissiveIntensity: 0.8 }));
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          addBox(0.016, 0.012, 0.006, px - 0.022 + c * 0.022, footH + bh * 0.48 - r * 0.022, d / 2 + 0.015, whiteMat);
        }
      }
      addRoundedBox(w * 0.14, 0.028, 0.012, 0.004, 1, px, footH + bh * 0.18, d / 2 + 0.016, chromeMat);
      break;
    }

    case 'oven_electric_bench': {
      const footH = 0.02;
      const bh = h - footH;
      addFeet4(ctx, w, d, footH, 0.014, chromeMat, 0.04, 0.04);
      addRoundedBox(w, bh, d, 0.014, 2, 0, footH + bh / 2, 0, mainMat);
      // Oven door
      const dw = w * 0.74;
      addRoundedBox(dw, bh * 0.86, 0.02, 0.008, 2, -w * 0.1, footH + bh / 2, d / 2 + 0.006, darkMetal);
      addRoundedBox(dw * 0.84, bh * 0.64, 0.01, 0.008, 2, -w * 0.1, footH + bh * 0.46, d / 2 + 0.015, mirrorDark);
      // Subtle glowing orange heating element inside
      addBox(dw * 0.65, 0.008, 0.004, -w * 0.1, footH + bh * 0.66, d / 2 + 0.011, makeMatStd(ctx, 0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.75 }));
      // Chrome bar handle
      addCyl(0.008, 0.008, dw * 0.78, 10, -w * 0.1, footH + bh * 0.8, d / 2 + 0.036, chromeMat, 0, 0, Math.PI / 2);
      // Right vertical dial column
      const rx = w * 0.37;
      for (let i = 0; i < 3; i++) {
        addCyl(0.018, 0.02, 0.022, 14, rx, footH + bh * (0.72 - i * 0.24), d / 2 + 0.014, chromeMat, Math.PI / 2);
      }
      break;
    }

    case 'blender_classic': {
      const r = Math.min(w, d) * 0.46;
      const baseH = h * 0.36;
      addCyl(r * 0.76, r * 0.96, baseH, 22, 0, baseH / 2, 0, mainMat);
      addCyl(0.018, 0.02, 0.018, 14, 0, baseH * 0.45, r * 0.86, chromeMat, Math.PI / 2);
      // Jar tapering outward
      const jarH = h * 0.54;
      addCyl(r * 0.82, r * 0.62, jarH, 18, 0, baseH + jarH / 2, 0, glassClear);
      // Internal metal blade hub
      addCyl(0.024, 0.032, 0.022, 10, 0, baseH + 0.018, 0, chromeMat);
      // Black handle
      addTube(ctx, [[r * 0.72, baseH + jarH * 0.84, 0], [r * 1.18, baseH + jarH * 0.74, 0], [r * 1.1, baseH + jarH * 0.22, 0], [r * 0.65, baseH + jarH * 0.16, 0]], 0.0085, 12, 8, darkMetal);
      // Lid + filler cap
      addCyl(r * 0.86, r * 0.84, 0.026, 20, 0, baseH + jarH + 0.013, 0, darkMetal);
      addCyl(0.022, 0.024, 0.02, 12, 0, h - 0.01, 0, glassClear);
      break;
    }

    case 'stand_mixer': {
      // Oval plinth base
      addRoundedBox(w, 0.034, d, 0.016, 3, 0, 0.017, 0, mainMat);
      // Rear curved upright column
      addRoundedBox(w * 0.58, h * 0.7, d * 0.34, 0.03, 3, 0, 0.034 + h * 0.35, -d * 0.32, mainMat);
      // Rounded tilting motor head
      addRoundedBox(w * 0.62, h * 0.32, d * 0.9, 0.04, 3, 0, h - h * 0.16, -d * 0.02, mainMat);
      // Speed lever chrome knob
      addCyl(0.012, 0.012, 0.024, 10, w * 0.34, h * 0.78, -d * 0.14, chromeMat, 0, 0, Math.PI / 2);
      // Front hub attachment cap
      addCyl(0.026, 0.026, 0.016, 14, 0, h * 0.82, d * 0.44, chromeMat, Math.PI / 2);
      // Stainless flared bowl via LatheGeometry
      const br = w * 0.48;
      const bowlPts = [
        new THREE.Vector2(0, 0.034),
        new THREE.Vector2(br * 0.62, 0.034),
        new THREE.Vector2(br * 0.88, 0.1),
        new THREE.Vector2(br * 0.96, 0.19),
        new THREE.Vector2(br * 1.04, 0.2),
      ];
      addMesh(ctx, new THREE.LatheGeometry(bowlPts, 24), chromeMat, 0, 0, d * 0.12);
      // Whisk beater
      addCyl(0.008, 0.008, 0.08, 8, 0, h * 0.6, d * 0.12, chromeMat);
      addTorus(0.028, 0.003, 6, 14, 0, h * 0.48, d * 0.12, chromeMat);
      addTorus(0.028, 0.003, 6, 14, 0, h * 0.48, d * 0.12, chromeMat, 0, Math.PI / 2, 0);
      break;
    }

    case 'espresso_machine': {
      // Main boxy stainless body + top cup warmer rail
      addRoundedBox(w, h * 0.9, d * 0.72, 0.014, 2, 0, h * 0.45, -d * 0.12, mainMat);
      addTorus(w * 0.42, 0.004, 6, 16, 0, h * 0.93, -d * 0.12, chromeMat, Math.PI / 2);
      // Lower extended drip tray + slotted grate
      addRoundedBox(w * 0.98, 0.044, d * 0.34, 0.008, 2, 0, 0.022, d * 0.32, mainMat);
      addBox(w * 0.92, 0.006, d * 0.3, 0, 0.046, d * 0.32, chromeMat);
      // Upper brew overhang + analog gauge
      addRoundedBox(w * 0.96, h * 0.34, d * 0.34, 0.012, 2, 0, h * 0.74, d * 0.3, mainMat);
      addCyl(0.028, 0.028, 0.012, 16, 0, h * 0.74, d * 0.475, whiteMat, Math.PI / 2);
      addTorus(0.029, 0.003, 6, 16, 0, h * 0.74, d * 0.48, chromeMat);
      // Toggle buttons
      for (const sx of [-0.068, 0.068]) {
        addCyl(0.009, 0.009, 0.016, 10, sx, h * 0.74, d * 0.48, darkMetal, Math.PI / 2);
      }
      // Brew group head + angled portafilter handle
      addCyl(0.036, 0.034, 0.038, 16, 0, h * 0.56, d * 0.28, chromeMat);
      addCyl(0.01, 0.012, 0.12, 10, 0.025, h * 0.53, d * 0.44, darkMetal, Math.PI / 2 + 0.12, 0, -0.35);
      // Steam wand on right side
      addTube(ctx, [[w * 0.38, h * 0.58, d * 0.26], [w * 0.42, h * 0.44, d * 0.3], [w * 0.44, h * 0.24, d * 0.34]], 0.0045, 10, 8, chromeMat);
      // Tiny white espresso cup on drip tray
      addMug(ctx, 0.026, 0.052, 0, 0.048, d * 0.3, whiteMat, whiteMat);
      break;
    }

    case 'moka_pot_cup': {
      const mx = -w * 0.2;
      const mr = 0.046;
      // Iconic octagonal aluminum Moka pot
      addCyl(mr * 0.78, mr, h * 0.38, 8, mx, h * 0.19, 0, mainMat);
      addCyl(mr * 0.62, mr * 0.72, h * 0.1, 8, mx, h * 0.42, 0, chromeMat);
      addCyl(mr * 0.94, mr * 0.64, h * 0.36, 8, mx, h * 0.64, 0, mainMat);
      addCyl(0.012, mr * 0.92, h * 0.12, 8, mx, h * 0.88, 0, mainMat);
      addSphere(0.012, 10, mx, h - 0.012, 0, darkMetal);
      // Angled black handle
      addTube(ctx, [[mx - mr * 0.76, h * 0.78, 0], [mx - mr * 1.45, h * 0.72, 0], [mx - mr * 1.38, h * 0.44, 0], [mx - mr * 0.82, h * 0.42, 0]], 0.007, 10, 8, darkMetal);
      // Espresso cup + saucer beside it
      addCyl(0.044, 0.032, 0.008, 16, w * 0.26, 0.004, 0, whiteMat);
      addMug(ctx, 0.025, 0.05, w * 0.26, 0.008, 0, whiteMat, whiteMat);
      break;
    }

    case 'capsule_coffee_mach': {
      // Narrow curved rear water tank + body
      addCyl(w * 0.46, w * 0.48, h * 0.78, 18, 0, h * 0.39, -d * 0.32, glassClear);
      addRoundedBox(w * 0.94, h * 0.96, d * 0.56, 0.025, 3, 0, h * 0.48, -d * 0.02, mainMat);
      // Front overhanging brew head + chrome lever
      addRoundedBox(w * 0.84, h * 0.3, d * 0.42, 0.02, 3, 0, h * 0.78, d * 0.24, mainMat);
      addRoundedBox(w * 0.36, 0.016, 0.08, 0.005, 2, 0, h * 0.96, d * 0.14, chromeMat, 0.2, 0, 0);
      addCyl(0.012, 0.012, 0.03, 10, 0, h * 0.61, d * 0.38, chromeMat);
      // Drip tray base + ceramic mug
      addRoundedBox(w * 0.9, 0.032, d * 0.36, 0.01, 2, 0, 0.016, d * 0.32, darkMetal);
      addMug(ctx, 0.03, 0.072, 0, 0.032, d * 0.32, whiteMat, whiteMat);
      break;
    }

    case 'electric_kettle_inox': {
      const r = Math.min(w, d) * 0.46;
      addCyl(r, r * 1.04, 0.022, 22, 0, 0.011, 0, darkMetal);
      addCyl(r * 0.78, r * 0.96, h - 0.048, 22, 0, 0.022 + (h - 0.048) / 2, 0, mainMat);
      // Water gauge window
      addBox(0.02, h * 0.5, 0.008, 0, h * 0.44, r * 0.89, glassClear);
      // Lid + spout
      addCyl(r * 0.76, r * 0.8, 0.02, 20, 0, h - 0.018, 0, darkMetal);
      addBox(0.036, 0.032, 0.026, r * 0.78, h * 0.82, 0, mainMat, 0, 0, 0.45);
      // Ergonomic black handle
      addTube(ctx, [[-r * 0.72, h * 0.86, 0], [-r * 1.38, h * 0.8, 0], [-r * 1.38, h * 0.24, 0], [-r * 0.88, h * 0.2, 0]], 0.01, 12, 8, darkMetal);
      break;
    }

    case 'toaster_retro': {
      addRoundedBox(w, 0.018, d, 0.008, 2, 0, 0.009, 0, chromeMat);
      addRoundedBox(w * 0.98, h - 0.018, d * 0.96, 0.042, 4, 0, 0.018 + (h - 0.018) / 2, 0, mainMat);
      // Chrome rim around top slots
      for (const sz of [-d * 0.19, d * 0.19]) {
        addRoundedBox(w * 0.66, 0.01, 0.03, 0.004, 1, 0, h - 0.002, sz, darkMetal);
      }
      // Side chrome lever
      addRoundedBox(0.026, 0.014, 0.038, 0.005, 1, w * 0.51, h * 0.64, 0, chromeMat);
      addBox(0.008, h * 0.44, 0.012, w * 0.49, h * 0.48, 0, darkMetal);
      // Front dial & button
      addCyl(0.018, 0.02, 0.016, 14, -w * 0.26, h * 0.28, d * 0.48, chromeMat, Math.PI / 2);
      addCyl(0.011, 0.011, 0.014, 12, -w * 0.12, h * 0.28, d * 0.48, chromeMat, Math.PI / 2);
      break;
    }

    case 'sandwich_grill': {
      addRoundedBox(w, h * 0.42, d * 0.88, 0.012, 2, 0, h * 0.21, -d * 0.04, darkMetal);
      addRoundedBox(w * 0.98, h * 0.42, d * 0.86, 0.014, 2, 0, h * 0.68, -d * 0.04, mainMat, 0.03, 0, 0);
      addBox(w * 0.88, h * 0.09, d * 0.78, 0, h * 0.45, -d * 0.04, chromeMat);
      // Front stay-cool handle
      addCyl(0.01, 0.01, w * 0.62, 10, 0, h * 0.56, d * 0.46, darkMetal, 0, 0, Math.PI / 2);
      for (const sx of [-w * 0.26, w * 0.26]) {
        addBox(0.014, 0.022, 0.042, sx, h * 0.56, d * 0.41, darkMetal);
      }
      // Power LEDs
      addSphere(0.005, 8, -0.025, h * 0.9, d * 0.14, makeMatStd(ctx, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.85 }));
      addSphere(0.005, 8, 0.025, h * 0.9, d * 0.14, makeMatStd(ctx, 0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.85 }));
      break;
    }

    case 'food_processor': {
      const r = Math.min(w, d) * 0.46;
      const baseH = h * 0.36;
      addRoundedBox(w * 0.92, baseH, d * 0.92, 0.028, 3, 0, baseH / 2, 0, mainMat);
      addBox(w * 0.44, 0.022, 0.016, 0, baseH * 0.38, d * 0.46, chromeMat);
      // Clear bowl
      const bowlH = h * 0.42;
      addCyl(r * 0.88, r * 0.84, bowlH, 20, 0, baseH + bowlH / 2, 0, glassClear);
      addCyl(0.012, 0.014, bowlH * 0.85, 10, 0, baseH + bowlH * 0.45, 0, chromeMat);
      // Side handle
      addTube(ctx, [[r * 0.88, baseH + bowlH * 0.8, 0], [r * 1.18, baseH + bowlH * 0.72, 0], [r * 1.15, baseH + bowlH * 0.25, 0], [r * 0.84, baseH + bowlH * 0.2, 0]], 0.008, 10, 8, darkMetal);
      // Lid + feed chute + pusher
      addCyl(r * 0.9, r * 0.9, 0.018, 20, 0, baseH + bowlH + 0.009, 0, glassClear);
      addCyl(0.032, 0.032, h * 0.2, 14, -0.02, baseH + bowlH + h * 0.1, 0, glassClear);
      addCyl(0.03, 0.03, 0.022, 14, -0.02, h - 0.011, 0, darkMetal);
      break;
    }

    case 'water_dispenser_desk': {
      const boxH = h * 0.56;
      addRoundedBox(w, boxH, d, 0.016, 2, 0, boxH / 2, 0, mainMat);
      // Recessed dispense niche + drip tray
      addRoundedBox(w * 0.68, boxH * 0.36, 0.04, 0.008, 2, 0, boxH * 0.42, d * 0.46, darkMetal);
      addBox(w * 0.66, 0.016, 0.052, 0, boxH * 0.23, d * 0.47, chromeMat);
      // Blue (cold) & red (hot) spigots
      addBox(0.024, 0.038, 0.026, -0.048, boxH * 0.54, d * 0.48, makeMatStd(ctx, 0x3b82f6, { roughness: 0.35 }));
      addBox(0.024, 0.038, 0.026, 0.048, boxH * 0.54, d * 0.48, makeMatStd(ctx, 0xef4444, { roughness: 0.35 }));
      // Neck collar + inverted ribbed blue mini jug
      addCyl(w * 0.2, w * 0.24, 0.036, 16, 0, boxH + 0.018, 0, whiteMat);
      const jugR = w * 0.38;
      const jugH = h - boxH - 0.04;
      addCyl(jugR, jugR, jugH * 0.8, 20, 0, boxH + 0.04 + jugH * 0.4, 0, blueWater);
      addTorus(jugR * 1.01, 0.006, 6, 20, 0, boxH + 0.04 + jugH * 0.3, 0, blueWater, Math.PI / 2);
      addTorus(jugR * 1.01, 0.006, 6, 20, 0, boxH + 0.04 + jugH * 0.55, 0, blueWater, Math.PI / 2);
      addCyl(jugR * 0.92, jugR, jugH * 0.16, 20, 0, h - jugH * 0.08, 0, blueWater);
      break;
    }

    case 'water_purifier_wall': {
      // Wall item: back at z=0, centered around y=0
      addRoundedBox(w, h, d * 0.72, 0.02, 3, 0, 0, d * 0.36, mainMat);
      // Front dispenser recess
      addRoundedBox(w * 0.78, h * 0.42, 0.06, 0.01, 2, 0, -h * 0.14, d * 0.7, darkMetal);
      // Curved chrome spout
      addTube(ctx, [[0, h * 0.04, d * 0.62], [0, h * 0.02, d * 0.88], [0, -h * 0.06, d * 0.92]], 0.009, 10, 8, chromeMat);
      // Drip tray ledge
      addRoundedBox(w * 0.82, 0.024, d * 0.34, 0.008, 2, 0, -h * 0.38, d * 0.82, chromeMat);
      // Chilled water button + blue LED
      addCyl(0.018, 0.018, 0.012, 14, 0, h * 0.24, d * 0.72, makeMatStd(ctx, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.45 }), Math.PI / 2);
      break;
    }

    case 'range_hood_wall': {
      // Wall item: back at z=0, centered around y=0
      const baseH = 0.062;
      const baseY = -h / 2 + baseH / 2;
      // Wide lower hood canopy
      addRoundedBox(w, baseH, d, 0.006, 2, 0, baseY, d / 2, mainMat);
      // Slightly sloped upper pyramid skirt
      addBox(w * 0.98, 0.048, d * 0.72, 0, baseY + 0.052, d * 0.38, mainMat, 0.18, 0, 0);
      // Chimney duct up against wall
      addBox(w * 0.38, h - baseH - 0.02, d * 0.46, 0, 0.04, d * 0.23, mainMat);
      // Grease mesh filters underneath
      for (const sx of [-w * 0.24, w * 0.24]) {
        addBox(w * 0.4, 0.008, d * 0.68, sx, baseY - baseH / 2 - 0.002, d * 0.44, darkMetal);
      }
      // Front push buttons + under LED strip
      for (let i = 0; i < 4; i++) {
        addBox(0.018, 0.014, 0.012, w * 0.18 + i * 0.028, baseY, d + 0.004, darkMetal);
      }
      addBox(w * 0.56, 0.006, 0.022, 0, baseY - baseH / 2 - 0.003, d * 0.86, makeMatStd(ctx, 0xfff4d6, { emissive: 0xfff4d6, emissiveIntensity: 0.7 }));
      break;
    }

    case 'washer_front_11kg': {
      addFeet4(ctx, w, d, 0.02, 0.024, darkMetal, 0.06, 0.06);
      const bh = h - 0.02;
      addRoundedBox(w, bh, d * 0.94, 0.018, 2, 0, 0.02 + bh / 2, -d * 0.01, mainMat);
      // Large circular porthole door
      const pr = Math.min(w, bh) * 0.32;
      const py = 0.02 + bh * 0.42;
      addCyl(pr, pr, 0.046, 28, 0, py, d * 0.47, darkMetal, Math.PI / 2);
      addTorus(pr * 0.96, 0.016, 10, 28, 0, py, d * 0.49, chromeMat);
      addCyl(pr * 0.78, pr * 0.74, 0.032, 24, 0, py, d * 0.48, mirrorDark, Math.PI / 2);
      // Top control fascia: detergent drawer + dial + LED panel
      const panelY = 0.02 + bh * 0.88;
      addBox(w * 0.98, 0.004, 0.01, 0, panelY - 0.06, d * 0.47, darkMetal);
      addRoundedBox(w * 0.28, 0.072, 0.014, 0.005, 2, -w * 0.32, panelY, d * 0.475, mainMat);
      addBox(w * 0.2, 0.014, 0.008, -w * 0.32, panelY + 0.024, d * 0.482, chromeMat);
      addCyl(0.032, 0.035, 0.026, 18, 0, panelY, d * 0.48, chromeMat, Math.PI / 2);
      const tex = getLedDisplayTexture(THREE, '45m', '#38bdf8');
      addRoundedBox(w * 0.28, 0.072, 0.012, 0.005, 1, w * 0.29, panelY, d * 0.475, new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : 0x0f172a, roughness: 0.2, map: tex || null, emissive: 0xffffff, emissiveMap: tex || null, emissiveIntensity: 0.75 }));
      break;
    }

    case 'washer_top_12kg': {
      addFeet4(ctx, w, d, 0.025, 0.024, darkMetal, 0.06, 0.06);
      const boxH = h * 0.82;
      addRoundedBox(w, boxH, d * 0.96, 0.02, 2, 0, 0.025 + boxH / 2, 0, mainMat);
      // Dark translucent acrylic hinged top lid
      addRoundedBox(w * 0.86, 0.018, d * 0.68, 0.01, 2, 0, 0.025 + boxH + 0.006, d * 0.08, makeMatStd(ctx, 0x334155, { roughness: 0.14, transparent: true, opacity: 0.62 }));
      // Sloped rear console panel
      addRoundedBox(w * 0.96, h * 0.16, d * 0.24, 0.014, 2, 0, h - h * 0.08, -d * 0.36, mainMat, 0.28, 0, 0);
      addCyl(0.026, 0.028, 0.02, 16, 0, h - h * 0.08, -d * 0.24, chromeMat, Math.PI / 2 + 0.28);
      for (const bx of [-w * 0.28, w * 0.28]) {
        addBox(0.08, 0.022, 0.01, bx, h - h * 0.08, -d * 0.24, darkMetal, 0.28, 0, 0);
      }
      break;
    }

    case 'dryer_wall_compact': {
      // Wall item: back at z=0, centered around y=0
      addRoundedBox(w, h, d * 0.94, 0.022, 2, 0, 0, d * 0.47, mainMat);
      const pr = Math.min(w, h) * 0.32;
      addTorus(pr, 0.015, 10, 26, 0, -h * 0.04, d * 0.94, darkMetal);
      addCyl(pr * 0.86, pr * 0.82, 0.024, 22, 0, -h * 0.04, d * 0.935, mirrorDark, Math.PI / 2);
      // Lower control strip
      addBox(w * 0.86, 0.05, 0.014, 0, -h * 0.41, d * 0.945, darkMetal);
      addCyl(0.018, 0.018, 0.018, 14, w * 0.24, -h * 0.41, d * 0.955, chromeMat, Math.PI / 2);
      // Rear filter vent flange
      addCyl(0.06, 0.06, 0.02, 16, 0, h * 0.24, 0.01, darkMetal, Math.PI / 2);
      break;
    }

    case 'washer_tub_compact': {
      addFeet4(ctx, w, d, 0.04, 0.026, darkMetal, 0.07, 0.07);
      const bh = h - 0.04;
      addRoundedBox(w, bh, d, 0.06, 4, 0, 0.04 + bh / 2, 0, mainMat);
      // Molded top rim + flat lid with grip
      addRoundedBox(w * 0.98, 0.04, d * 0.98, 0.04, 3, 0, h - 0.02, 0, mainMat);
      addRoundedBox(w * 0.72, 0.016, d * 0.68, 0.025, 2, 0, h + 0.002, 0.03, makeMatStd(ctx, 0xcbd5e1, { roughness: 0.35 }));
      // Timer rotary dial at front top edge
      addCyl(0.022, 0.024, 0.02, 14, w * 0.28, h - 0.01, d * 0.4, darkMetal);
      // Drain hose clipped on side
      addTube(ctx, [[w * 0.49, 0.14, 0], [w * 0.54, 0.35, -0.04], [w * 0.52, 0.68, -0.08]], 0.012, 10, 8, makeMatStd(ctx, 0x94a3b8, { roughness: 0.7 }));
      break;
    }

    case 'robot_vacuum_dock': {
      // Back charging dock
      const dockH = h;
      const dockZ = -d * 0.36;
      addRoundedBox(w * 0.46, dockH, 0.09, 0.012, 2, 0, dockH / 2, dockZ, darkMetal);
      addRoundedBox(w * 0.52, 0.018, 0.18, 0.006, 2, 0, 0.009, dockZ + 0.05, darkMetal);
      addBox(w * 0.34, 0.024, 0.006, 0, dockH * 0.76, dockZ + 0.046, makeMatStd(ctx, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.55 }));
      // Circular robot puck docked in front
      const r = w * 0.46;
      const rz = d * 0.06;
      const puckH = h * 0.58;
      addCyl(r, r, puckH, 26, 0, puckH / 2 + 0.01, rz, mainMat);
      addTorus(r * 0.99, 0.005, 6, 26, 0, puckH * 0.45 + 0.01, rz, chromeMat, Math.PI / 2);
      // Raised LiDAR turret dome on top
      addCyl(0.042, 0.044, 0.032, 18, 0, puckH + 0.026, rz - 0.02, darkMetal);
      addSphere(0.008, 8, 0, puckH + 0.015, rz + 0.08, makeMatStd(ctx, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.8 }));
      break;
    }

    case 'stick_vacuum_stand': {
      // Floor stand base
      addRoundedBox(w, 0.024, d, 0.012, 2, 0, 0.012, 0, darkMetal);
      // Motorized floor nozzle head
      addRoundedBox(w * 0.88, 0.056, 0.16, 0.012, 2, 0, 0.052, 0.02, darkMetal);
      addWheel(ctx, 0.024, 0.018, -w * 0.42, 0.028, 0.01, darkMetal, chromeMat);
      addWheel(ctx, 0.024, 0.018, w * 0.42, 0.028, 0.01, darkMetal, chromeMat);
      // Long thin aluminum wand angled slightly back
      const wandLen = h * 0.7;
      addCyl(0.014, 0.014, wandLen, 12, 0, 0.06 + wandLen / 2, -0.02, mainMat, -0.08, 0, 0);
      // Handheld cyclone motor body + clear dustbin
      const topY = h * 0.82;
      addRoundedBox(0.095, 0.22, 0.11, 0.025, 3, 0, topY, -0.04, darkMetal, -0.08, 0, 0);
      addCyl(0.046, 0.046, 0.14, 16, 0, topY - 0.02, 0.02, glassClear, Math.PI / 2 - 0.08);
      addCyl(0.024, 0.024, 0.12, 12, 0, topY - 0.02, 0.02, makeMatStd(ctx, 0xef4444, { roughness: 0.4 }), Math.PI / 2 - 0.08);
      // Ergonomic grip handle & battery pack
      addBox(0.036, 0.14, 0.042, 0, topY + 0.04, -0.09, mainMat, 0.25, 0, 0);
      addRoundedBox(0.068, 0.052, 0.095, 0.01, 2, 0, topY - 0.06, -0.085, darkMetal);
      break;
    }

    case 'fan_pedestal': {
      const r = Math.min(w, d) * 0.46;
      addCyl(r * 0.94, r, 0.042, 24, 0, 0.021, 0, mainMat);
      addCyl(0.02, 0.026, h * 0.46, 12, 0, h * 0.25, 0, mainMat);
      addCyl(0.028, 0.028, 0.04, 12, 0, h * 0.48, 0, chromeMat);
      addCyl(0.013, 0.016, h * 0.34, 12, 0, h * 0.65, 0, chromeMat);
      // Motor capsule
      const headY = h - r * 0.95;
      addCyl(0.052, 0.052, 0.15, 16, 0, headY, -0.06, mainMat, Math.PI / 2);
      // Radial safety wire cage
      const cageR = r * 0.94;
      addTorus(cageR, 0.006, 8, 28, 0, headY, 0.04, chromeMat);
      addTorus(cageR * 0.62, 0.0035, 6, 22, 0, headY, 0.075, chromeMat);
      addTorus(cageR * 0.32, 0.003, 6, 18, 0, headY, 0.085, chromeMat);
      addCyl(0.036, 0.036, 0.016, 14, 0, headY, 0.085, mainMat, Math.PI / 2);
      // 5 angled curved fan blades
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(cageR * 0.68, cageR * 0.24, 0.006), makeMatStd(ctx, 0x334155, { roughness: 0.45 }));
        blade.position.set(Math.cos(a) * cageR * 0.42, headY + Math.sin(a) * cageR * 0.42, 0.04);
        blade.rotation.set(0.32, 0, a);
        blade.castShadow = true;
        ctx.group.add(blade);
      }
      break;
    }

    case 'fan_desk_retro': {
      const r = w * 0.44;
      addCyl(r * 0.56, r * 0.64, 0.038, 20, 0, 0.019, 0, mainMat);
      addCyl(0.016, 0.022, 0.08, 12, 0, 0.06, -0.02, chromeMat, 0.2);
      const headY = h - r - 0.01;
      addCyl(0.046, 0.044, 0.11, 16, 0, headY, -0.04, mainMat, Math.PI / 2);
      // Chrome circular cage
      addTorus(r, 0.0055, 8, 28, 0, headY, 0.02, chromeMat);
      addTorus(r * 0.6, 0.003, 6, 22, 0, headY, 0.055, chromeMat);
      addCyl(0.028, 0.028, 0.014, 14, 0, headY, 0.06, chromeMat, Math.PI / 2);
      // 4 curved blades
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.72, r * 0.28, 0.005), chromeMat);
        b.position.set(Math.cos(a) * r * 0.4, headY + Math.sin(a) * r * 0.4, 0.02);
        b.rotation.set(0.38, 0, a);
        ctx.group.add(b);
      }
      // Retro base buttons
      for (const bx of [-0.022, 0, 0.022]) {
        addBox(0.012, 0.01, 0.014, bx, 0.04, r * 0.48, darkMetal);
      }
      break;
    }

    case 'ac_split_wall': {
      // Wall item: back at z=0, centered around y=0
      addRoundedBox(w, h, d, 0.032, 4, 0, 0, d / 2, mainMat);
      // Thin accent trim line across front
      addBox(w * 0.96, 0.008, 0.006, 0, h * 0.04, d + 0.002, chromeMat);
      // Recessed bottom air outlet slot & louver vane
      addBox(w * 0.88, 0.046, 0.03, 0, -h * 0.34, d * 0.88, darkMetal);
      addBox(w * 0.86, 0.008, 0.038, 0, -h * 0.38, d * 0.94, mainMat, 0.45, 0, 0);
      // Digital LED temp readout on right face
      const dTex = getLedDisplayTexture(THREE, '23°', '#bae6fd');
      addBox(0.088, 0.036, 0.004, w * 0.3, h * 0.14, d + 0.002, new THREE.MeshStandardMaterial({ color: dTex ? 0xffffff : 0x0f172a, roughness: 0.2, map: dTex || null, emissive: 0xffffff, emissiveMap: dTex || null, emissiveIntensity: 0.85 }));
      break;
    }

    case 'ac_portable_floor': {
      const wheelH = 0.04;
      addFeet4(ctx, w, d, wheelH, 0.018, darkMetal, 0.05, 0.05);
      const bh = h - wheelH;
      addRoundedBox(w, bh, d, 0.028, 3, 0, wheelH + bh / 2, 0, mainMat);
      // Front upper vent louver box
      addRoundedBox(w * 0.72, bh * 0.24, 0.02, 0.008, 2, 0, wheelH + bh * 0.78, d * 0.49, darkMetal);
      for (let i = 0; i < 4; i++) {
        addBox(w * 0.66, 0.008, 0.028, 0, wheelH + bh * (0.71 + i * 0.048), d * 0.5, mainMat, 0.25, 0, 0);
      }
      // Top control panel
      addRoundedBox(w * 0.66, 0.008, d * 0.28, 0.004, 1, 0, h + 0.001, d * 0.2, darkMetal);
      // Rear exhaust hose collar
      addCyl(0.06, 0.06, 0.04, 16, 0, wheelH + bh * 0.3, -d * 0.51, darkMetal, Math.PI / 2);
      break;
    }

    case 'dehumidifier_compact': {
      addFeet4(ctx, w, d, 0.016, 0.014, darkMetal, 0.04, 0.04);
      const bh = h - 0.016;
      addRoundedBox(w, bh, d, 0.026, 3, 0, 0.016 + bh / 2, 0, mainMat);
      // Upper slotted exhaust grille
      addRoundedBox(w * 0.78, 0.014, d * 0.38, 0.006, 1, 0, h - 0.002, -d * 0.16, darkMetal);
      // Lower translucent blue water tank window
      addRoundedBox(w * 0.84, bh * 0.4, 0.018, 0.01, 2, 0, 0.016 + bh * 0.22, d * 0.48, blueWater);
      // Top status LED bar
      addBox(w * 0.28, 0.006, 0.014, 0, h + 0.002, d * 0.26, makeMatStd(ctx, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.75 }));
      break;
    }

    default:
      addRoundedBox(w, h, d, 0.016, 2, 0, h / 2, 0, mainMat);
  }
}

// =============================================================================
// 3. BATH, LAUNDRY, PETS, FITNESS & EXTRAS (Sections L & M — 36 items)
// =============================================================================
function buildMisc(ctx, recipe) {
  const { w, d, h, mats, THREE, mkMat, addBox, addRoundedBox, addCyl, addSphere, addTorus, textures, addPointLight } = ctx;
  const { mainMat, fabricMat, rugMat, warmWood, whiteMat, chromeMat, darkMetal } = mats;
  const v = recipe.variant;

  const glassClear = makeMatStd(ctx, 0xe8f3fa, { roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.36 });
  const mirrorSurf = makeMatStd(ctx, 0xe2e8f0, { roughness: 0.04, metalness: 0.96 });
  const sisalMat = mkMat('#c8a97e', 0.92, 0.02, false);
  const waterMat = makeMatStd(ctx, 0x38bdf8, { roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.56 });

  switch (v) {
    // -------------------------------------------------------------------------
    // SECTION L: BANHEIRO & LAVANDERIA (18 items)
    // -------------------------------------------------------------------------
    case 'drying_rack_floor': {
      const centerW = w * 0.54;
      const deckY = h * 0.84;
      // X-frame tubular folding legs
      for (const sz of [-d * 0.44, d * 0.44]) {
        const legLen = Math.sqrt(centerW * centerW * 0.5 + deckY * deckY);
        const ang = Math.atan2(centerW * 0.36, deckY);
        addCyl(0.009, 0.009, legLen, 10, 0, deckY / 2, sz, mainMat, 0, 0, ang);
        addCyl(0.009, 0.009, legLen, 10, 0, deckY / 2, sz, mainMat, 0, 0, -ang);
        // Dark plastic foot caps
        addCyl(0.014, 0.014, 0.024, 10, -centerW * 0.36, 0.012, sz, darkMetal);
        addCyl(0.014, 0.014, 0.024, 10, centerW * 0.36, 0.012, sz, darkMetal);
        // Central horizontal side rail
        addCyl(0.009, 0.009, centerW, 10, 0, deckY, sz, mainMat, 0, 0, Math.PI / 2);
        // Upturned folding wings
        for (const sx of [-1, 1]) {
          addCyl(0.008, 0.008, w * 0.24, 10, sx * (centerW / 2 + w * 0.11), deckY + 0.04, sz, mainMat, 0, 0, Math.PI / 2 + sx * 0.32);
        }
      }
      // Drying rods across center
      for (let i = 0; i < 6; i++) {
        const rx = -centerW * 0.42 + (i / 5) * (centerW * 0.84);
        addCyl(0.004, 0.004, d * 0.88, 8, rx, deckY, 0, chromeMat, Math.PI / 2);
      }
      // Drying rods on both wings
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const rx = sx * (centerW / 2 + 0.07 + i * 0.1);
          const ry = deckY + 0.02 + i * 0.032;
          addCyl(0.004, 0.004, d * 0.88, 8, rx, ry, 0, chromeMat, Math.PI / 2);
        }
      }
      // Draped white towel detail
      addRoundedBox(0.016, 0.36, d * 0.62, 0.006, 2, -0.06, deckY - 0.16, 0, makeMatStd(ctx, 0xf8fafc, { roughness: 0.9 }));
      break;
    }

    case 'drying_rack_wall': {
      // Wall item: back at z=0, centered around y=0
      for (const sx of [-w * 0.46, w * 0.46]) {
        addBox(0.024, h * 0.92, 0.02, sx, 0, 0.01, mainMat);
        // Accordion scissor pantograph arms extending to +Z
        for (let s = 0; s < 3; s++) {
          const zMid = 0.05 + s * 0.09;
          addBox(0.008, h * 0.72, 0.014, sx, 0, zMid, mainMat, 0.68, 0, 0);
          addBox(0.008, h * 0.72, 0.014, sx, 0, zMid, mainMat, -0.68, 0, 0);
        }
      }
      // 5 extended drying rods
      for (let i = 0; i < 5; i++) {
        const rz = 0.06 + (i / 4) * (d - 0.08);
        addCyl(0.006, 0.006, w * 0.92, 10, 0, (i % 2 === 0 ? 0.036 : -0.036), rz, chromeMat, 0, 0, Math.PI / 2);
      }
      break;
    }

    case 'ironing_board_fold': {
      const topY = h - 0.03;
      // Tapered padded board top (ExtrudeGeometry)
      const shape = new THREE.Shape();
      const hw = w * 0.5;
      const hd = d * 0.5;
      shape.moveTo(-hw * 0.85, -hd);
      shape.lineTo(hw * 0.52, -hd);
      shape.quadraticCurveTo(hw * 0.98, 0, hw * 0.52, hd);
      shape.lineTo(-hw * 0.85, hd);
      shape.quadraticCurveTo(-hw * 0.9, 0, -hw * 0.85, -hd);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
      geo.rotateX(Math.PI / 2);
      addMesh(ctx, geo, fabricMat, 0, topY + 0.022, 0);
      // X-frame folding tubular legs
      const legLen = Math.sqrt(0.32 * 0.32 + topY * topY);
      const ang = Math.atan2(0.3, topY);
      addCyl(0.011, 0.011, legLen, 10, -0.02, topY / 2, 0, darkMetal, 0, 0, ang);
      addCyl(0.011, 0.011, legLen, 10, -0.02, topY / 2, 0, darkMetal, 0, 0, -ang);
      // Floor cross stabilizer bars
      addCyl(0.011, 0.011, d * 0.9, 10, -0.32, 0.012, 0, darkMetal, Math.PI / 2);
      addCyl(0.011, 0.011, d * 0.9, 10, 0.28, 0.012, 0, darkMetal, Math.PI / 2);
      // Wire iron rest tray at wide end
      addRoundedBox(0.16, 0.014, d * 0.8, 0.004, 1, -hw + 0.02, topY + 0.016, 0, chromeMat);
      break;
    }

    case 'steam_iron_desk': {
      // Pointed triangular soleplate
      const sp = new THREE.Shape();
      sp.moveTo(-w * 0.45, -d * 0.46);
      sp.lineTo(w * 0.06, -d * 0.46);
      sp.quadraticCurveTo(w * 0.5, 0, w * 0.06, d * 0.46);
      sp.lineTo(-w * 0.45, d * 0.46);
      sp.closePath();
      const sGeo = new THREE.ExtrudeGeometry(sp, { depth: 0.012, bevelEnabled: false });
      sGeo.rotateX(Math.PI / 2);
      addMesh(ctx, sGeo, chromeMat, 0, 0.012, 0);
      // Translucent water reservoir belly + colored shell
      addRoundedBox(w * 0.72, h * 0.34, d * 0.76, 0.018, 2, -w * 0.06, 0.036, 0, makeMatStd(ctx, 0x38bdf8, { transparent: true, opacity: 0.65, roughness: 0.15 }));
      addRoundedBox(w * 0.64, h * 0.28, d * 0.64, 0.022, 2, -w * 0.1, 0.072, 0, mainMat, 0, 0, -0.2);
      // Top arched loop handle
      addTube(ctx, [[-w * 0.38, 0.055, 0], [-w * 0.28, h - 0.015, 0], [w * 0.08, h - 0.025, 0], [w * 0.32, 0.025, 0]], 0.012, 16, 10, mainMat);
      // Dial
      addCyl(0.018, 0.018, 0.01, 12, -0.02, 0.068, 0, whiteMat);
      break;
    }

    case 'mop_bucket_spin': {
      // Oblong bucket body
      addRoundedBox(w * 0.92, h * 0.24, d * 0.9, 0.04, 3, 0, h * 0.12, 0, mainMat);
      // Upper rim & recessed water
      addBox(w * 0.42, 0.006, d * 0.74, -w * 0.2, h * 0.22, 0, waterMat);
      // Stainless steel spin wringer basket
      addCyl(d * 0.34, d * 0.28, h * 0.14, 18, w * 0.24, h * 0.2, 0, chromeMat);
      // Long angled mop pole & fluffy microfiber head
      addCyl(0.011, 0.011, h * 0.88, 10, w * 0.16, h * 0.56, 0, chromeMat, 0, 0, 0.14);
      addCyl(0.014, 0.014, 0.14, 10, w * 0.09, h - 0.05, 0, mainMat, 0, 0, 0.14);
      // Mop head resting in wringer
      addCyl(0.078, 0.062, 0.05, 16, w * 0.22, h * 0.21, 0, makeMatStd(ctx, 0xf8fafc, { roughness: 0.95 }));
      break;
    }

    case 'broom_holder_wall': {
      // Wall item: back at z=0, centered around y=0
      const railY = h * 0.34;
      addRoundedBox(w, 0.062, 0.032, 0.008, 2, 0, railY, 0.016, mainMat);
      // 3 clamp sockets
      for (const sx of [-w * 0.32, 0, w * 0.32]) {
        addCyl(0.016, 0.016, 0.042, 12, sx, railY, 0.042, darkMetal, Math.PI / 2);
      }
      // Left: Broom
      addCyl(0.009, 0.009, h * 0.88, 10, -w * 0.32, railY - h * 0.34, 0.042, warmWood);
      addRoundedBox(0.16, 0.032, 0.036, 0.008, 2, -w * 0.32, -h * 0.36, 0.042, mainMat);
      addBox(0.18, 0.11, 0.032, -w * 0.32, -h * 0.43, 0.042, makeMatStd(ctx, 0xd9c2a3, { roughness: 0.95 }));
      // Center: Squeegee (rodo)
      addCyl(0.009, 0.009, h * 0.82, 10, 0, railY - h * 0.32, 0.042, chromeMat);
      addBox(0.24, 0.022, 0.024, 0, -h * 0.38, 0.042, darkMetal);
      // Right: Hanging dustpan
      addCyl(0.008, 0.008, 0.24, 8, w * 0.32, railY - 0.16, 0.042, darkMetal);
      addRoundedBox(0.16, 0.15, 0.036, 0.008, 2, w * 0.32, railY - 0.34, 0.042, makeMatStd(ctx, 0x94a3b8, { roughness: 0.6 }));
      break;
    }

    case 'cleaning_caddy_floor': {
      addRoundedBox(w, h * 0.56, d, 0.022, 3, 0, h * 0.28, 0, mainMat);
      // Center divider + high handle arch
      addBox(0.014, h * 0.48, d * 0.9, 0, h * 0.32, 0, mainMat);
      addTorus(w * 0.36, 0.011, 8, 20, 0, h * 0.58, 0, mainMat, 0, 0, 0, Math.PI);
      // Colorful cleaning bottles inside
      addBottle(ctx, 0.038, h * 0.52, h * 0.22, -w * 0.26, 0.03, -0.02, makeMatStd(ctx, 0x38bdf8, { roughness: 0.35 }), whiteMat);
      addBottle(ctx, 0.034, h * 0.44, h * 0.2, w * 0.24, 0.03, 0.02, makeMatStd(ctx, 0xf59e0b, { roughness: 0.35 }), darkMetal);
      addBottle(ctx, 0.032, h * 0.48, h * 0.18, -w * 0.16, 0.03, 0.05, whiteMat, makeMatStd(ctx, 0x22c55e, { roughness: 0.35 }));
      // Yellow sponge tucked in corner
      addBox(0.08, 0.04, 0.05, w * 0.22, h * 0.54, -0.05, makeMatStd(ctx, 0xfacc15, { roughness: 0.92 }));
      break;
    }

    case 'laundry_sorter_dual': {
      // Folding X-frame bamboo/metal legs
      for (const sz of [-d * 0.44, d * 0.44]) {
        const len = Math.sqrt(w * w * 0.65 + h * h);
        const ang = Math.atan2(w * 0.38, h);
        addCyl(0.011, 0.011, len, 10, 0, h / 2, sz, warmWood, 0, 0, ang);
        addCyl(0.011, 0.011, len, 10, 0, h / 2, sz, warmWood, 0, 0, -ang);
      }
      // Top side bars
      for (const sx of [-w * 0.45, w * 0.45]) {
        addCyl(0.011, 0.011, d * 0.9, 10, sx, h - 0.02, 0, warmWood, Math.PI / 2);
      }
      // Center divider rod
      addCyl(0.009, 0.009, d * 0.9, 10, 0, h - 0.02, 0, warmWood, Math.PI / 2);
      // 2 suspended fabric bags (light linen & darker slate)
      addRoundedBox(w * 0.42, h * 0.72, d * 0.8, 0.025, 3, -w * 0.225, h * 0.56, 0, fabricMat);
      addRoundedBox(w * 0.42, h * 0.72, d * 0.8, 0.025, 3, w * 0.225, h * 0.56, 0, makeMatStd(ctx, 0x475569, { roughness: 0.9 }));
      break;
    }

    case 'over_washer_shelf': {
      // Open tubular frame leaving bottom clear (~0.92m) for washer
      const pR = 0.012;
      for (const sx of [-w * 0.47, w * 0.47]) {
        for (const sz of [-d * 0.45, d * 0.45]) {
          addCyl(pR, pR, h, 10, sx, h / 2, sz, mainMat);
        }
      }
      // Rear X-brace
      addCyl(0.005, 0.005, 0.92, 8, 0, h * 0.55, -d * 0.45, chromeMat, 0, 0, 0.75);
      addCyl(0.005, 0.005, 0.92, 8, 0, h * 0.55, -d * 0.45, chromeMat, 0, 0, -0.75);
      // 3 upper shelves above washer zone
      for (const sy of [0.96, 1.28, 1.59]) {
        addRoundedBox(w * 0.96, 0.022, d * 0.94, 0.005, 2, 0, sy, 0, mainMat);
      }
      // Styling props: folded towels + detergent bottle
      addRoundedBox(0.22, 0.06, 0.18, 0.018, 2, -0.14, 1.005, 0, makeMatStd(ctx, 0xe2e8f0, { roughness: 0.92 }));
      addRoundedBox(0.2, 0.055, 0.17, 0.018, 2, -0.14, 1.06, 0, makeMatStd(ctx, 0x8aa693, { roughness: 0.92 }));
      addBottle(ctx, 0.044, 0.16, 0.06, 0.16, 0.97, 0, makeMatStd(ctx, 0x38bdf8, { roughness: 0.35 }), whiteMat);
      break;
    }

    case 'bath_mat_plush': {
      const tex = textures && textures.texBathmatPlaid ? textures.texBathmatPlaid : null;
      const mat = tex
        ? makeMatStd(ctx, ctx.colorHex, { map: tex, roughness: 0.95, metalness: 0.01 })
        : rugMat;
      if (tex && ctx.tintMats) ctx.tintMats.push(mat);
      addRoundedBox(w, h, d, h * 0.45, 3, 0, h / 2, 0, mat);
      break;
    }

    case 'spa_stool_wood': {
      const topY = h - 0.024;
      // Slatted teak top (5 planks)
      const slatCount = 5;
      const slatD = (d * 0.88) / slatCount;
      for (let i = 0; i < slatCount; i++) {
        const sz = -d * 0.44 + slatD * (i + 0.5);
        addRoundedBox(w, 0.024, slatD * 0.84, 0.004, 1, 0, topY + 0.012, sz, mainMat);
      }
      // Splayed side leg frames + lower shelf slats
      for (const sx of [-w * 0.38, w * 0.38]) {
        addBox(0.026, h, 0.036, sx, h / 2, -d * 0.34, mainMat, 0.08, 0, 0);
        addBox(0.026, h, 0.036, sx, h / 2, d * 0.34, mainMat, -0.08, 0, 0);
        addBox(0.022, 0.026, d * 0.72, sx, 0.14, 0, mainMat);
      }
      for (let i = 0; i < 3; i++) {
        addBox(w * 0.78, 0.016, 0.056, 0, 0.155, -0.07 + i * 0.07, mainMat);
      }
      break;
    }

    case 'toilet_compact': {
      // Rear cistern tank
      const tankZ = -d * 0.34;
      const tankH = h * 0.48;
      addRoundedBox(w * 0.94, tankH, d * 0.3, 0.028, 3, 0, 0.38 + tankH / 2, tankZ, mainMat);
      addRoundedBox(w * 0.98, 0.036, d * 0.34, 0.014, 2, 0, h - 0.018, tankZ, mainMat);
      // Chrome dual-flush top button
      addCyl(0.022, 0.022, 0.008, 16, 0, h + 0.002, tankZ, chromeMat);
      // Pedestal foot base
      addCyl(w * 0.34, w * 0.38, 0.28, 22, 0, 0.14, 0.02, mainMat, 0, 0, 0);
      addRoundedBox(w * 0.72, 0.14, d * 0.78, 0.05, 3, 0, 0.34, 0.06, mainMat);
      // Sculpted oval seat & closed lid
      const seatGeo = new THREE.CylinderGeometry(w * 0.46, w * 0.42, 0.04, 24);
      seatGeo.scale(1, 1, 1.18);
      addMesh(ctx, seatGeo, mainMat, 0, 0.425, 0.08);
      const lidGeo = new THREE.CylinderGeometry(w * 0.45, w * 0.45, 0.024, 24);
      lidGeo.scale(1, 1, 1.18);
      addMesh(ctx, lidGeo, whiteMat, 0, 0.45, 0.09);
      break;
    }

    case 'bath_vanity_compact': {
      const footH = 0.08;
      const cabH = h * 0.62;
      addFeet4(ctx, w, d, footH, 0.018, chromeMat, 0.05, 0.05);
      addRoundedBox(w, cabH, d * 0.92, 0.01, 2, 0, footH + cabH / 2, -0.01, mainMat);
      // 2 cabinet doors + bar pulls
      for (const sx of [-1, 1]) {
        addRoundedBox(w * 0.47, cabH * 0.9, 0.018, 0.005, 1, sx * (w * 0.24), footH + cabH / 2, d * 0.46, mainMat);
        addCyl(0.006, 0.006, 0.12, 8, sx * 0.045, footH + cabH * 0.68, d * 0.48, chromeMat);
      }
      // White countertop slab
      const topY = footH + cabH;
      addRoundedBox(w * 1.03, 0.036, d * 1.02, 0.008, 2, 0, topY + 0.018, 0, whiteMat);
      // Vessel sink basin
      const basinGeo = new THREE.CylinderGeometry(w * 0.34, w * 0.28, 0.095, 22);
      basinGeo.scale(1, 1, 0.78);
      addMesh(ctx, basinGeo, whiteMat, 0, topY + 0.082, 0.03);
      const drainGeo = new THREE.CylinderGeometry(w * 0.29, w * 0.25, 0.008, 20);
      drainGeo.scale(1, 1, 0.78);
      addMesh(ctx, drainGeo, makeMatStd(ctx, 0x94a3b8, { roughness: 0.25 }), 0, topY + 0.128, 0.03);
      // High-arc gooseneck chrome faucet
      const fz = -d * 0.32;
      addCyl(0.016, 0.02, 0.04, 12, 0, topY + 0.056, fz, chromeMat);
      addTube(ctx, [[0, topY + 0.07, fz], [0, h - 0.01, fz], [0, h - 0.005, fz + 0.09], [0, topY + 0.16, fz + 0.13]], 0.009, 14, 10, chromeMat);
      break;
    }

    case 'shower_caddy_corner': {
      // Wall item: back at z=0, centered around y=0
      for (const ty of [-h * 0.38, h * 0.1]) {
        const s = new THREE.Shape();
        s.moveTo(-w * 0.48, 0);
        s.lineTo(w * 0.48, 0);
        s.quadraticCurveTo(0, d * 1.15, -w * 0.48, 0);
        const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
        geo.rotateX(Math.PI / 2);
        addMesh(ctx, geo, mainMat, 0, ty + 0.012, 0.01);
        // Guard rail front arc
        addTorus(w * 0.48, 0.004, 6, 18, 0, ty + 0.048, 0.02, mainMat, Math.PI / 2, 0, 0, Math.PI);
        // Corner upright rod
        addCyl(0.005, 0.005, h * 0.65, 8, -w * 0.44, 0, 0.012, mainMat);
        addCyl(0.005, 0.005, h * 0.65, 8, w * 0.44, 0, 0.012, mainMat);
      }
      // Shampoo pump bottles
      addBottle(ctx, 0.024, 0.12, 0.04, -0.05, -h * 0.36, 0.08, whiteMat, darkMetal);
      addBottle(ctx, 0.022, 0.11, 0.036, 0.045, -h * 0.36, 0.075, makeMatStd(ctx, 0x8aa693, { roughness: 0.4 }), whiteMat);
      addBottle(ctx, 0.022, 0.11, 0.035, 0, h * 0.11, 0.075, makeMatStd(ctx, 0xd97706, { roughness: 0.4 }), darkMetal);
      break;
    }

    case 'towel_ring_rack': {
      // Wall item: back at z=0, centered around y=0
      const barY = h * 0.42;
      for (const sx of [-w * 0.46, w * 0.46]) {
        addCyl(0.024, 0.026, 0.012, 14, sx, barY, 0.006, chromeMat, Math.PI / 2);
        addCyl(0.008, 0.008, 0.064, 10, sx, barY, 0.038, chromeMat, Math.PI / 2);
      }
      addCyl(0.009, 0.009, w * 0.96, 12, 0, barY, 0.068, chromeMat, 0, 0, Math.PI / 2);
      // Draped folded plush towel
      addRoundedBox(w * 0.64, h * 0.82, 0.038, 0.016, 3, 0, barY - h * 0.38, 0.068, mainMat);
      addBox(w * 0.64, 0.028, 0.042, 0, -h * 0.28, 0.068, makeMatStd(ctx, 0x94a3b8, { roughness: 0.95 }));
      break;
    }

    case 'trash_pedal_bamboo': {
      const r = Math.min(w, d) * 0.45;
      const bodyH = h - 0.024;
      addCyl(r, r * 0.96, bodyH, 24, 0, bodyH / 2, 0, mainMat);
      addCyl(r * 1.02, r * 1.02, 0.024, 24, 0, h - 0.012, 0, warmWood);
      // Protruding chrome foot pedal
      addRoundedBox(0.056, 0.014, 0.046, 0.005, 1, 0, 0.014, r + 0.012, chromeMat);
      // Rear hinge clip
      addBox(0.042, 0.036, 0.018, 0, h - 0.03, -r, chromeMat);
      break;
    }

    case 'hairdryer_wall_mount': {
      // Wall item: back at z=0, centered around y=0
      addCyl(0.032, 0.034, 0.012, 16, 0, 0.02, 0.006, chromeMat, Math.PI / 2);
      addCyl(0.006, 0.006, 0.05, 8, 0, 0.02, 0.03, chromeMat, Math.PI / 2);
      // Holding loop ring
      addTorus(0.046, 0.006, 8, 22, 0, 0.02, 0.088, chromeMat, Math.PI / 2);
      // Hairdryer barrel + nozzle + angled grip handle
      addCyl(0.034, 0.042, 0.16, 18, 0, 0.06, 0.088, mainMat, 0, 0, 0.15);
      addCyl(0.038, 0.036, 0.03, 16, -0.012, 0.14, 0.088, darkMetal, 0, 0, 0.15);
      addCyl(0.018, 0.016, 0.14, 12, 0.055, -0.035, 0.088, mainMat, 0, 0, -0.5);
      break;
    }

    case 'scale_digital_floor': {
      addFeet4(ctx, w, d, 0.008, 0.014, chromeMat, 0.04, 0.04);
      addRoundedBox(w, h - 0.008, d, 0.01, 2, 0, 0.008 + (h - 0.008) / 2, 0, mainMat);
      const tex = getLedDisplayTexture(THREE, '62.4', '#ffffff');
      addBox(w * 0.28, 0.003, 0.038, 0, h + 0.001, -d * 0.28, new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : 0x0f172a, roughness: 0.2, map: tex || null, emissive: 0xffffff, emissiveMap: tex || null, emissiveIntensity: 0.85 }));
      break;
    }

    // -------------------------------------------------------------------------
    // SECTION M: PETS, FITNESS & EXTRAS (18 items)
    // -------------------------------------------------------------------------
    case 'pet_bed_round_plush': {
      const r = Math.min(w, d) * 0.4;
      const t = h * 0.48;
      // Plump doughnut bolster ring flattened slightly
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 32), fabricMat);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1, 1, 0.88);
      ring.position.y = t * 0.9;
      ring.castShadow = true;
      ring.receiveShadow = true;
      ctx.group.add(ring);
      // Soft sunken inner cushion
      addCyl(r * 0.82, r * 0.86, h * 0.42, 24, 0, h * 0.21, 0, makeMatStd(ctx, 0xf3eee6, { roughness: 0.96 }));
      break;
    }

    case 'pet_bed_sofa': {
      // Base mattress
      addRoundedBox(w, h * 0.44, d, 0.038, 3, 0, h * 0.22, 0, fabricMat);
      // Left/right/back bolsters
      addRoundedBox(0.095, h, d, 0.04, 3, -w / 2 + 0.048, h / 2, 0, fabricMat);
      addRoundedBox(0.095, h, d, 0.04, 3, w / 2 - 0.048, h / 2, 0, fabricMat);
      addRoundedBox(w, h, 0.1, 0.04, 3, 0, h / 2, -d / 2 + 0.05, fabricMat);
      // Cozy light inner blanket pad
      addRoundedBox(w * 0.72, h * 0.12, d * 0.74, 0.02, 2, 0, h * 0.48, 0.03, makeMatStd(ctx, 0xf1ece2, { roughness: 0.96 }));
      break;
    }

    case 'pet_feeder_elevated': {
      // Wooden bench legs + top slab
      for (const sx of [-w * 0.46, w * 0.46]) {
        addRoundedBox(0.024, h * 0.86, d, 0.006, 2, sx, h * 0.43, 0, mainMat);
      }
      addRoundedBox(w, 0.026, d, 0.008, 2, 0, h - 0.032, 0, mainMat);
      // Two embedded stainless steel bowls
      for (const [bx, isWater] of [[-w * 0.24, true], [w * 0.24, false]]) {
        addCyl(0.078, 0.068, 0.055, 20, bx, h - 0.028, 0, chromeMat);
        addCyl(0.068, 0.066, 0.008, 18, bx, h - 0.012, 0, isWater ? waterMat : makeMatStd(ctx, 0x6d4c33, { roughness: 0.92 }));
      }
      break;
    }

    case 'pet_fountain': {
      addRoundedBox(w, h * 0.76, d, 0.028, 3, 0, h * 0.38, 0, mainMat);
      addRoundedBox(w * 0.92, 0.018, d * 0.92, 0.022, 2, 0, h * 0.78, 0, chromeMat);
      // Curved chrome faucet + blue water stream arc
      addTube(ctx, [[0, h * 0.78, -0.04], [0, h - 0.01, -0.02], [0, h - 0.006, 0.03]], 0.007, 10, 8, chromeMat);
      addTube(ctx, [[0, h - 0.01, 0.03], [0, h * 0.85, 0.045], [0, h * 0.79, 0.048]], 0.0045, 8, 6, waterMat);
      break;
    }

    case 'cat_tree_2tier': {
      // Plush square base
      addRoundedBox(w, 0.04, d, 0.014, 2, 0, 0.02, 0, mainMat);
      // Enclosed cat condo cubby with arched entry hole
      const cubW = w * 0.56;
      const cubH = 0.28;
      const cubX = -w * 0.14;
      addRoundedBox(cubW, cubH, d * 0.72, 0.016, 2, cubX, 0.04 + cubH / 2, -0.02, mainMat);
      addCyl(0.072, 0.072, 0.02, 18, cubX, 0.18, d * 0.34, makeMatStd(ctx, 0x1f2937, { roughness: 0.95 }), Math.PI / 2);
      // Two sisal-wrapped scratching posts
      addCyl(0.036, 0.036, 0.42, 16, w * 0.3, 0.25, 0, sisalMat);
      addCyl(0.036, 0.036, 0.56, 16, cubX, 0.6, -0.04, sisalMat);
      // Mid landing platform + dangling pom-pom toy
      addRoundedBox(w * 0.62, 0.03, d * 0.62, 0.012, 2, w * 0.16, 0.47, 0, mainMat);
      addCyl(0.002, 0.002, 0.12, 6, w * 0.36, 0.4, 0.1, sisalMat);
      addSphere(0.024, 10, w * 0.36, 0.34, 0.1, makeMatStd(ctx, 0xc4969a, { roughness: 0.9 }));
      // Top plush crow's nest bed
      addCyl(w * 0.34, w * 0.34, 0.034, 22, cubX, 0.89, -0.04, mainMat);
      addTorus(w * 0.31, 0.042, 10, 24, cubX, 0.94, -0.04, mainMat, Math.PI / 2);
      break;
    }

    case 'cat_litter_box_closed': {
      addRoundedBox(w, h * 0.36, d, 0.03, 3, 0, h * 0.18, 0, mainMat);
      addTorus(Math.min(w, d) * 0.48, 0.008, 6, 20, 0, h * 0.36, 0, darkMetal, Math.PI / 2);
      addRoundedBox(w * 0.98, h * 0.62, d * 0.98, 0.075, 4, 0, h * 0.66, 0, mainMat);
      // Front arched flap door
      addRoundedBox(w * 0.54, h * 0.48, 0.02, 0.05, 3, 0, h * 0.36, d * 0.485, makeMatStd(ctx, 0x334155, { transparent: true, opacity: 0.72, roughness: 0.15 }));
      // Top carry handle
      addRoundedBox(0.12, 0.02, 0.032, 0.008, 2, 0, h - 0.01, -0.02, darkMetal);
      break;
    }

    case 'dumbbells_rack_sm': {
      // 2 pairs of hexagonal rubber dumbbells parallel along Z
      const dbs = [
        { x: -w * 0.26, r: 0.056, len: d * 0.86 },
        { x: w * 0.24, r: 0.046, len: d * 0.74 },
      ];
      for (const db of dbs) {
        const y = db.r * 0.87;
        addCyl(0.013, 0.013, db.len, 12, db.x, y, 0, chromeMat, Math.PI / 2);
        addCyl(db.r, db.r, 0.052, 6, db.x, y, -db.len / 2 + 0.026, mainMat, Math.PI / 2);
        addCyl(db.r, db.r, 0.052, 6, db.x, y, db.len / 2 - 0.026, mainMat, Math.PI / 2);
      }
      break;
    }

    case 'kettlebell_single': {
      const r = Math.min(w, d) * 0.45;
      addSphere(r, 20, 0, r * 0.88, 0, mainMat, 1, 0.92, 1);
      // Flat bottom base
      addCyl(r * 0.65, r * 0.65, 0.018, 16, 0, 0.009, 0, mainMat);
      // Thick torus top handle
      addTorus(r * 0.66, 0.017, 10, 22, 0, h - r * 0.72, 0, mainMat, 0, 0, 0, Math.PI * 1.15);
      // Small front weight badge
      addCyl(0.022, 0.022, 0.006, 12, 0, r * 0.92, r * 0.96, chromeMat, Math.PI / 2);
      break;
    }

    case 'yoga_mat_rolled': {
      const r = Math.min(w, d) * 0.46;
      addCyl(r, r, h, 24, 0, h / 2, 0, mainMat);
      // Spiral end-cap concentric rings on top
      for (const rr of [r * 0.25, r * 0.5, r * 0.75]) {
        addTorus(rr, 0.0025, 6, 20, 0, h + 0.001, 0, darkMetal, Math.PI / 2);
      }
      // Black carry strap around middle
      addCyl(r * 1.03, r * 1.03, 0.024, 24, 0, h * 0.42, 0, darkMetal);
      addCyl(r * 1.03, r * 1.03, 0.024, 24, 0, h * 0.66, 0, darkMetal);
      break;
    }

    case 'yoga_mat_flat': {
      addRoundedBox(w, h, d, h * 0.45, 2, 0, h / 2, 0, mainMat);
      break;
    }

    case 'ab_wheel_bench_fold': {
      // Modular aerobic step platform
      addRoundedBox(w * 0.96, h * 0.36, d, 0.014, 2, 0, h - h * 0.18, 0, mainMat);
      // Textured grip strips on top
      for (let i = -2; i <= 2; i++) {
        addBox(w * 0.7, 0.004, 0.024, 0, h + 0.001, i * 0.044, darkMetal);
      }
      // 2 snap-on grey riser feet blocks
      for (const sx of [-w * 0.39, w * 0.39]) {
        addRoundedBox(w * 0.18, h * 0.66, d * 0.96, 0.012, 2, sx, h * 0.33, 0, makeMatStd(ctx, 0x94a3b8, { roughness: 0.5 }));
      }
      break;
    }

    case 'mirror_led_standing': {
      const mH = h - 0.04;
      const mg = new THREE.Group();
      mg.position.set(0, h / 2, 0.04);
      mg.rotation.x = -0.11;
      // Outer slim frame + reflective mirror sheet
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w, mH, 0.026), darkMetal);
      frame.castShadow = true;
      mg.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, mH * 0.96, 0.006), mirrorSurf);
      glass.position.z = 0.014;
      mg.add(glass);
      // Perimeter warm LED glowing strip
      const ledMat = makeMatStd(ctx, 0xfff4d6, { emissive: 0xffd599, emissiveIntensity: 1.15, roughness: 0.2 });
      for (const [lw, lh, lx, ly] of [
        [w * 0.9, 0.014, 0, mH * 0.45],
        [w * 0.9, 0.014, 0, -mH * 0.45],
        [0.014, mH * 0.9, -w * 0.45, 0],
        [0.014, mH * 0.9, w * 0.45, 0],
      ]) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.008), ledMat);
        s.position.set(lx, ly, 0.016);
        mg.add(s);
      }
      ctx.group.add(mg);
      // Rear hinged A-frame support leg
      addBox(w * 0.72, h * 0.58, 0.02, 0, h * 0.28, -0.12, darkMetal, 0.26, 0, 0);
      addPointLight(0xffe4b5, 0.45, 2.2, 2, 0, h * 0.55, 0.28);
      break;
    }

    case 'escooter_folded': {
      const wr = 0.095;
      // Front & rear rubber tires
      addWheel(ctx, wr, 0.044, 0, wr, d * 0.4, darkMetal, chromeMat);
      addWheel(ctx, wr, 0.044, 0, wr, -d * 0.4, darkMetal, chromeMat);
      // Slim deck + grip strip
      addRoundedBox(w * 0.78, 0.036, d * 0.7, 0.012, 2, 0, wr + 0.01, 0, mainMat);
      addBox(w * 0.62, 0.004, d * 0.6, 0, wr + 0.03, 0, makeMatStd(ctx, 0x0f172a, { roughness: 0.95 }));
      // Rear brake LED dot
      addSphere(0.01, 8, 0, wr + 0.03, -d * 0.48, makeMatStd(ctx, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.9 }));
      // Folded stem tube parallel above deck + handlebars
      addCyl(0.018, 0.018, d * 0.86, 12, 0, wr + 0.14, -0.02, mainMat, Math.PI / 2 - 0.18);
      addCyl(0.013, 0.013, w * 0.98, 10, 0, wr + 0.22, -d * 0.36, darkMetal, 0, 0, Math.PI / 2);
      break;
    }

    case 'suitcase_upright_m': {
      const wheelH = 0.06;
      const bodyH = h * 0.74;
      // 4 dual spinner wheels
      for (const sx of [-w * 0.36, w * 0.36]) {
        for (const sz of [-d * 0.34, d * 0.34]) {
          addWheel(ctx, 0.026, 0.02, sx, 0.026, sz, darkMetal, chromeMat);
        }
      }
      // Polycarbonate rounded hardshell
      addRoundedBox(w, bodyH, d, 0.032, 3, 0, wheelH + bodyH / 2, 0, mainMat);
      // Ribbed horizontal grooves across shell
      for (let i = 0; i < 4; i++) {
        addBox(w * 0.92, 0.01, d + 0.008, 0, wheelH + 0.1 + i * 0.1, 0, mainMat);
      }
      // Center zipper seam band
      addBox(w + 0.004, bodyH * 0.96, 0.014, 0, wheelH + bodyH / 2, 0, darkMetal);
      // Side & top grab handles
      addRoundedBox(0.018, 0.12, 0.04, 0.006, 1, w / 2 + 0.008, wheelH + bodyH * 0.52, 0, darkMetal);
      addRoundedBox(0.12, 0.018, 0.04, 0.006, 1, 0, wheelH + bodyH + 0.009, 0, darkMetal);
      // Telescopic twin-rod handle + grip
      for (const sx of [-0.065, 0.065]) {
        addCyl(0.008, 0.008, h - (wheelH + bodyH), 8, sx, (h + wheelH + bodyH) / 2, -d * 0.2, chromeMat);
      }
      addRoundedBox(0.16, 0.022, 0.026, 0.008, 2, 0, h - 0.011, -d * 0.2, darkMetal);
      break;
    }

    case 'backpack_standing': {
      addRoundedBox(w, h * 0.94, d * 0.88, 0.062, 4, 0, h * 0.47, -d * 0.04, fabricMat);
      // Zippered front pouch pocket
      addRoundedBox(w * 0.8, h * 0.44, d * 0.26, 0.036, 3, 0, h * 0.28, d * 0.36, fabricMat);
      addBox(w * 0.68, 0.008, 0.012, 0, h * 0.46, d * 0.47, darkMetal);
      // Top carry loop
      addTorus(0.034, 0.007, 6, 14, 0, h - 0.03, -0.02, darkMetal, 0, 0, 0, Math.PI);
      // Back shoulder straps
      for (const sx of [-w * 0.26, w * 0.26]) {
        addBox(0.044, h * 0.68, 0.018, sx, h * 0.46, -d * 0.45, darkMetal, -0.08, 0, 0);
      }
      break;
    }

    case 'ukulele_stand': {
      // Mini A-frame folding stand
      for (const sx of [-0.06, 0.06]) {
        addBox(0.01, 0.22, 0.014, sx, 0.11, -0.02, darkMetal, -0.25, 0, 0);
        addBox(0.01, 0.012, 0.12, sx, 0.04, 0.01, darkMetal);
      }
      // Figure-8 ukulele body (two overlapping flattened cylinders)
      const ug = new THREE.Group();
      ug.position.set(0, 0.05, 0.01);
      ug.rotation.x = -0.14;
      const bodyGeo1 = new THREE.CylinderGeometry(0.086, 0.086, 0.055, 22);
      bodyGeo1.rotateX(Math.PI / 2);
      const b1 = new THREE.Mesh(bodyGeo1, mainMat);
      b1.position.y = 0.086;
      b1.castShadow = true;
      ug.add(b1);
      const bodyGeo2 = new THREE.CylinderGeometry(0.064, 0.064, 0.055, 20);
      bodyGeo2.rotateX(Math.PI / 2);
      const b2 = new THREE.Mesh(bodyGeo2, mainMat);
      b2.position.y = 0.19;
      b2.castShadow = true;
      ug.add(b2);
      // Soundhole & rosette + bridge
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 16), darkMetal);
      sh.rotation.x = Math.PI / 2;
      sh.position.set(0, 0.16, 0.028);
      ug.add(sh);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.012, 0.008), darkMetal);
      br.position.set(0, 0.08, 0.029);
      ug.add(br);
      // Neck + fretboard + headstock + 4 tuners
      const nk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.016), darkMetal);
      nk.position.set(0, 0.34, 0.018);
      nk.castShadow = true;
      ug.add(nk);
      const hs = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.072, 0.014), mainMat);
      hs.position.set(0, 0.48, 0.016);
      ug.add(hs);
      for (const [tx, ty] of [[-0.03, 0.468], [-0.03, 0.495], [0.03, 0.468], [0.03, 0.495]]) {
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 8), chromeMat);
        peg.rotation.z = Math.PI / 2;
        peg.position.set(tx, ty, 0.016);
        ug.add(peg);
      }
      ctx.group.add(ug);
      break;
    }

    case 'disco_ball_ceiling': {
      // Ceiling contract: cord from y=h down to mirrored sphere near bottom (y ~ 0.11)
      const r = Math.min(w, d) * 0.5;
      const sphereY = Math.min(0.11, r);
      // Ceiling canopy
      addCyl(0.038, 0.042, 0.018, 16, 0, h - 0.009, 0, chromeMat);
      // Hanging cord down to ball collar
      const cordTop = h - 0.018;
      const cordBot = sphereY + r;
      const cordLen = Math.max(0.02, cordTop - cordBot);
      addCyl(0.003, 0.003, cordLen, 8, 0, cordBot + cordLen / 2, 0, chromeMat);
      addCyl(0.014, 0.016, 0.014, 12, 0, cordBot + 0.004, 0, chromeMat);
      // Mirrored disco sphere with checkered CanvasTexture & metalness: 1.0, roughness: 0.06
      const { map, bumpMap } = getDiscoTextures(THREE);
      const discoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 1.0,
        roughness: 0.06,
        map: map || null,
        bumpMap: bumpMap || null,
        bumpScale: 0.008,
      });
      addSphere(r, 28, 0, sphereY, 0, discoMat);
      break;
    }

    case 'humidifier_diffuser': {
      const r = Math.min(w, d) * 0.45;
      // Warm wooden ring base
      addCyl(r * 0.96, r, 0.032, 24, 0, 0.016, 0, warmWood);
      // Glowing warm amber LED waist ring
      addCyl(r * 0.94, r * 0.95, 0.012, 24, 0, 0.038, 0, makeMatStd(ctx, 0xffd280, { emissive: 0xffb347, emissiveIntensity: 1.2, roughness: 0.25 }));
      // Smooth ceramic teardrop dome body
      const pts = [
        new THREE.Vector2(r * 0.94, 0.044),
        new THREE.Vector2(r * 0.98, 0.078),
        new THREE.Vector2(r * 0.78, 0.13),
        new THREE.Vector2(r * 0.34, h - 0.022),
        new THREE.Vector2(r * 0.24, h),
        new THREE.Vector2(r * 0.16, h),
      ];
      addMesh(ctx, new THREE.LatheGeometry(pts, 26), mainMat);
      addPointLight(0xffcb80, 0.32, 1.4, 2, 0, 0.08, 0);
      break;
    }

    default:
      addRoundedBox(w, h, d, 0.016, 2, 0, h / 2, 0, mainMat);
  }
}

// =============================================================================
// EXPORTS
// =============================================================================
export const APPLIANCES_BATH_BUILDERS = {
  buildAppliance,
  buildKitchenProp,
  buildMisc,
};

export const RECIPES_APPLIANCES_BATH = {
  // Section E — Cozinha: Utensílios, Louças & Despensa (24)
  spice_rack_spin: { builder: 'buildKitchenProp', variant: 'spice_rack_spin' },
  knife_magnet_bar: { builder: 'buildKitchenProp', variant: 'knife_magnet_bar' },
  paper_towel_holder: { builder: 'buildKitchenProp', variant: 'paper_towel_holder' },
  mug_tree_wood: { builder: 'buildKitchenProp', variant: 'mug_tree_wood' },
  cutting_board_set: { builder: 'buildKitchenProp', variant: 'cutting_board_set' },
  hermetic_jars_trio: { builder: 'buildKitchenProp', variant: 'hermetic_jars_trio' },
  fruit_bowl_wire: { builder: 'buildKitchenProp', variant: 'fruit_bowl_wire' },
  thermos_coffee_set: { builder: 'buildKitchenProp', variant: 'thermos_coffee_set' },
  clay_water_filter: { builder: 'buildKitchenProp', variant: 'clay_water_filter' },
  dish_towel_hook: { builder: 'buildKitchenProp', variant: 'dish_towel_hook' },
  dish_rack_wall: { builder: 'buildKitchenProp', variant: 'dish_rack_wall' },
  utensil_crock_ceramic: { builder: 'buildKitchenProp', variant: 'utensil_crock_ceramic' },
  soap_sponge_caddy: { builder: 'buildKitchenProp', variant: 'soap_sponge_caddy' },
  gooseneck_kettle: { builder: 'buildKitchenProp', variant: 'gooseneck_kettle' },
  pressure_cooker_inox: { builder: 'buildKitchenProp', variant: 'pressure_cooker_inox' },
  pot_set_stacked: { builder: 'buildKitchenProp', variant: 'pot_set_stacked' },
  pitcher_glass_set: { builder: 'buildKitchenProp', variant: 'pitcher_glass_set' },
  baking_dish_ceramic: { builder: 'buildKitchenProp', variant: 'baking_dish_ceramic' },
  coffee_tray_wood: { builder: 'buildKitchenProp', variant: 'coffee_tray_wood' },
  microwave_wall_shelf: { builder: 'buildKitchenProp', variant: 'microwave_wall_shelf' },
  egg_basket_wire: { builder: 'buildKitchenProp', variant: 'egg_basket_wire' },
  french_press: { builder: 'buildKitchenProp', variant: 'french_press' },
  oil_vinegar_set: { builder: 'buildKitchenProp', variant: 'oil_vinegar_set' },
  mini_sink_trash: { builder: 'buildKitchenProp', variant: 'mini_sink_trash' },

  // Section F — Eletrodomésticos & Climatização (36)
  stove_4b_inox: { builder: 'buildAppliance', variant: 'stove_4b_inox' },
  stove_4b_white: { builder: 'buildAppliance', variant: 'stove_4b_white' },
  stove_5b_black: { builder: 'buildAppliance', variant: 'stove_5b_black' },
  cooktop_ind_4b: { builder: 'buildAppliance', variant: 'cooktop_ind_4b' },
  cooktop_ind_2b: { builder: 'buildAppliance', variant: 'cooktop_ind_2b' },
  fridge_retro_1d: { builder: 'buildAppliance', variant: 'fridge_retro_1d' },
  fridge_inverse_inox: { builder: 'buildAppliance', variant: 'fridge_inverse_inox' },
  fridge_side_compact: { builder: 'buildAppliance', variant: 'fridge_side_compact' },
  minifridge_retro: { builder: 'buildAppliance', variant: 'minifridge_retro' },
  freezer_chest_sm: { builder: 'buildAppliance', variant: 'freezer_chest_sm' },
  microwave_white: { builder: 'buildAppliance', variant: 'microwave_white' },
  microwave_inox_mirror: { builder: 'buildAppliance', variant: 'microwave_inox_mirror' },
  oven_electric_bench: { builder: 'buildAppliance', variant: 'oven_electric_bench' },
  blender_classic: { builder: 'buildAppliance', variant: 'blender_classic' },
  stand_mixer: { builder: 'buildAppliance', variant: 'stand_mixer' },
  espresso_machine: { builder: 'buildAppliance', variant: 'espresso_machine' },
  moka_pot_cup: { builder: 'buildAppliance', variant: 'moka_pot_cup' },
  capsule_coffee_mach: { builder: 'buildAppliance', variant: 'capsule_coffee_mach' },
  electric_kettle_inox: { builder: 'buildAppliance', variant: 'electric_kettle_inox' },
  toaster_retro: { builder: 'buildAppliance', variant: 'toaster_retro' },
  sandwich_grill: { builder: 'buildAppliance', variant: 'sandwich_grill' },
  food_processor: { builder: 'buildAppliance', variant: 'food_processor' },
  water_dispenser_desk: { builder: 'buildAppliance', variant: 'water_dispenser_desk' },
  water_purifier_wall: { builder: 'buildAppliance', variant: 'water_purifier_wall' },
  range_hood_wall: { builder: 'buildAppliance', variant: 'range_hood_wall' },
  washer_front_11kg: { builder: 'buildAppliance', variant: 'washer_front_11kg' },
  washer_top_12kg: { builder: 'buildAppliance', variant: 'washer_top_12kg' },
  dryer_wall_compact: { builder: 'buildAppliance', variant: 'dryer_wall_compact' },
  washer_tub_compact: { builder: 'buildAppliance', variant: 'washer_tub_compact' },
  robot_vacuum_dock: { builder: 'buildAppliance', variant: 'robot_vacuum_dock' },
  stick_vacuum_stand: { builder: 'buildAppliance', variant: 'stick_vacuum_stand' },
  fan_pedestal: { builder: 'buildAppliance', variant: 'fan_pedestal' },
  fan_desk_retro: { builder: 'buildAppliance', variant: 'fan_desk_retro' },
  ac_split_wall: { builder: 'buildAppliance', variant: 'ac_split_wall' },
  ac_portable_floor: { builder: 'buildAppliance', variant: 'ac_portable_floor' },
  dehumidifier_compact: { builder: 'buildAppliance', variant: 'dehumidifier_compact' },

  // Section L — Banheiro & Lavanderia (18)
  drying_rack_floor: { builder: 'buildMisc', variant: 'drying_rack_floor' },
  drying_rack_wall: { builder: 'buildMisc', variant: 'drying_rack_wall' },
  ironing_board_fold: { builder: 'buildMisc', variant: 'ironing_board_fold' },
  steam_iron_desk: { builder: 'buildMisc', variant: 'steam_iron_desk' },
  mop_bucket_spin: { builder: 'buildMisc', variant: 'mop_bucket_spin' },
  broom_holder_wall: { builder: 'buildMisc', variant: 'broom_holder_wall' },
  cleaning_caddy_floor: { builder: 'buildMisc', variant: 'cleaning_caddy_floor' },
  laundry_sorter_dual: { builder: 'buildMisc', variant: 'laundry_sorter_dual' },
  over_washer_shelf: { builder: 'buildMisc', variant: 'over_washer_shelf' },
  bath_mat_plush: { builder: 'buildMisc', variant: 'bath_mat_plush' },
  spa_stool_wood: { builder: 'buildMisc', variant: 'spa_stool_wood' },
  toilet_compact: { builder: 'buildMisc', variant: 'toilet_compact' },
  bath_vanity_compact: { builder: 'buildMisc', variant: 'bath_vanity_compact' },
  shower_caddy_corner: { builder: 'buildMisc', variant: 'shower_caddy_corner' },
  towel_ring_rack: { builder: 'buildMisc', variant: 'towel_ring_rack' },
  trash_pedal_bamboo: { builder: 'buildMisc', variant: 'trash_pedal_bamboo' },
  hairdryer_wall_mount: { builder: 'buildMisc', variant: 'hairdryer_wall_mount' },
  scale_digital_floor: { builder: 'buildMisc', variant: 'scale_digital_floor' },

  // Section M — Pets, Fitness & Extras (18)
  pet_bed_round_plush: { builder: 'buildMisc', variant: 'pet_bed_round_plush' },
  pet_bed_sofa: { builder: 'buildMisc', variant: 'pet_bed_sofa' },
  pet_feeder_elevated: { builder: 'buildMisc', variant: 'pet_feeder_elevated' },
  pet_fountain: { builder: 'buildMisc', variant: 'pet_fountain' },
  cat_tree_2tier: { builder: 'buildMisc', variant: 'cat_tree_2tier' },
  cat_litter_box_closed: { builder: 'buildMisc', variant: 'cat_litter_box_closed' },
  dumbbells_rack_sm: { builder: 'buildMisc', variant: 'dumbbells_rack_sm' },
  kettlebell_single: { builder: 'buildMisc', variant: 'kettlebell_single' },
  yoga_mat_rolled: { builder: 'buildMisc', variant: 'yoga_mat_rolled' },
  yoga_mat_flat: { builder: 'buildMisc', variant: 'yoga_mat_flat' },
  ab_wheel_bench_fold: { builder: 'buildMisc', variant: 'ab_wheel_bench_fold' },
  mirror_led_standing: { builder: 'buildMisc', variant: 'mirror_led_standing' },
  escooter_folded: { builder: 'buildMisc', variant: 'escooter_folded' },
  suitcase_upright_m: { builder: 'buildMisc', variant: 'suitcase_upright_m' },
  backpack_standing: { builder: 'buildMisc', variant: 'backpack_standing' },
  ukulele_stand: { builder: 'buildMisc', variant: 'ukulele_stand' },
  disco_ball_ceiling: { builder: 'buildMisc', variant: 'disco_ball_ceiling' },
  humidifier_diffuser: { builder: 'buildMisc', variant: 'humidifier_diffuser' },
};
