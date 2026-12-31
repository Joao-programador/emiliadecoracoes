/**
 * Procedural 3D builders and declarative recipes for furniture & kitchen cabinetry.
 * Covers Catalog Sections A (30), B (24), C (30), and D (26) = 110 items.
 *
 * Coordinate contract:
 * - floor / tabletop: bottom at y = 0, top at y = h, centered in X/Z inside [-w/2..w/2], [-d/2..d/2].
 * - wall: back flush at z = 0, extends toward +Z (0..d), centered vertically around y = 0 (-h/2..h/2).
 */

function rbox(ctx, w, h, d, r, seg, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  const safeR = Math.max(0.002, Math.min(r, w * 0.45, h * 0.45, d * 0.45));
  ctx.addRoundedBox(w, h, d, safeR, seg, x, y, z, mat, rx, ry, rz);
}

function addRod(ctx, x1, y1, z1, x2, y2, z2, rTop, rBot, mat, seg = 8) {
  const { THREE, group } = ctx;
  const a = new THREE.Vector3(x1, y1, z1);
  const b = new THREE.Vector3(x2, y2, z2);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return null;
  const geom = new THREE.CylinderGeometry(rTop, rBot, len, seg);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addTube(ctx, pts, radius, tubSeg, radSeg, mat, closed = false) {
  const { THREE, group } = ctx;
  const vecs = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs, closed);
  const geom = new THREE.TubeGeometry(curve, tubSeg, radius, radSeg, closed);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addMesh(ctx, geom, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new ctx.THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  ctx.group.add(mesh);
  return mesh;
}

function woodPrimary(ctx) {
  return ctx.mkPbr('wood', ctx.colorHex, { tint: true });
}

function fabricPrimary(ctx) {
  return ctx.mkPbr('fabric', ctx.colorHex, { tint: true });
}

function metalPrimary(ctx) {
  return ctx.mkPbr('metal', ctx.colorHex, { tint: true });
}

function addCaster(ctx, x, z, radius = 0.022) {
  const dark = ctx.mats.darkMetal;
  const metal = ctx.mats.chromeMat;
  ctx.addCyl(radius, radius, 0.018, 10, x, radius, z, dark, 0, 0, Math.PI / 2);
  ctx.addBox(0.014, radius * 1.1, 0.018, x, radius * 1.45, z, metal);
}

function addSplayedWoodLegs(ctx, xSpan, zSpan, legH, rTop, rBot, mat, splay = 0.03) {
  const hx = xSpan / 2;
  const hz = zSpan / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addRod(ctx, sx * hx, legH, sz * hz, sx * (hx + splay), 0, sz * (hz + splay), rTop, rBot, mat, 10);
    }
  }
}

function addHairpinLeg(ctx, x, z, legH, dirX, dirZ, mat) {
  const r = 0.006;
  const bx = x + dirX * 0.03;
  const bz = z + dirZ * 0.03;
  addRod(ctx, x - dirZ * 0.024, legH, z + dirX * 0.024, bx, 0.006, bz, r, r, mat, 8);
  addRod(ctx, x + dirZ * 0.024, legH, z - dirX * 0.024, bx, 0.006, bz, r, r, mat, 8);
  ctx.addSphere(r * 1.4, 8, bx, 0.008, bz, mat);
}

function addCaneMat(ctx) {
  return ctx.mkPbr('rug', '#d1b07b', { roughness: 0.88, metalness: 0.0 });
}

function addMirrorMat(ctx) {
  return ctx.mkMat('#dde7ef', 0.06, 0.96, false);
}

function addDarkGlassMat(ctx) {
  return new ctx.THREE.MeshPhysicalMaterial({
    color: 0x26313d,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.56,
    transmission: 0.25,
  });
}

function addFrostMat(ctx) {
  return new ctx.THREE.MeshPhysicalMaterial({
    color: 0xeef2f6,
    roughness: 0.35,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });
}

function addBooksRow(ctx, xStart, xEnd, yBase, zCenter, maxH, depth, seed = 1) {
  const palette = ['#8f3e3b', '#3d5a73', '#4e7a5b', '#c8a97e', '#d6cfc2', '#64748b', '#b56e4b', '#524b6b'];
  let x = xStart;
  let i = seed;
  while (x < xEnd - 0.022) {
    const bw = 0.018 + ((i * 17) % 10) * 0.002;
    if (x + bw > xEnd) break;
    const bh = maxH * (0.68 + ((i * 31) % 10) * 0.032);
    const bd = depth * (0.82 + ((i * 13) % 5) * 0.04);
    const col = palette[i % palette.length];
    const lean = i % 9 === 0 ? 0.08 : 0;
    const mat = ctx.mkMat(col, 0.78, 0.02, false);
    rbox(ctx, bw, bh, bd, 0.003, 1, x + bw / 2, yBase + bh / 2, zCenter, mat, 0, 0, lean);
    x += bw + 0.004;
    i++;
  }
}

function addMiniPlant(ctx, x, yBase, z, scale = 1) {
  const potMat = ctx.mkMat('#e6dfd4', 0.7, 0.02, false);
  const soilMat = ctx.mkMat('#4a392c', 0.95, 0, false);
  const leaf = ctx.mats.leafMat1;
  ctx.addCyl(0.036 * scale, 0.028 * scale, 0.068 * scale, 12, x, yBase + 0.034 * scale, z, potMat);
  ctx.addCyl(0.032 * scale, 0.032 * scale, 0.01 * scale, 10, x, yBase + 0.064 * scale, z, soilMat);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.addSphere(0.022 * scale, 8, x + Math.cos(a) * 0.022 * scale, yBase + 0.095 * scale, z + Math.sin(a) * 0.022 * scale, leaf, 1.35, 0.55, 0.75);
  }
  ctx.addSphere(0.02 * scale, 8, x, yBase + 0.115 * scale, z, ctx.mats.leafMat2, 1, 1.15, 1);
}

function addSlatsZ(ctx, count, x0, x1, yCenter, zCenter, slatW, slatH, slatD, mat) {
  const step = count > 1 ? (x1 - x0) / (count - 1) : 0;
  for (let i = 0; i < count; i++) {
    const x = count > 1 ? x0 + i * step : (x0 + x1) / 2;
    ctx.addBox(slatW, slatH, slatD, x, yCenter, zCenter, mat);
  }
}

function addHangingGarment(ctx, x, yTop, z, width, len, mat) {
  // Wire hanger + shoulder bar + soft shirt body
  addRod(ctx, x, yTop, z, x, yTop - 0.04, z, 0.003, 0.003, ctx.mats.chromeMat, 6);
  addRod(ctx, x, yTop - 0.04, z - 0.055, x, yTop - 0.04, z + 0.055, 0.004, 0.004, ctx.mats.warmWood, 6);
  rbox(ctx, width, len, 0.34, 0.014, 2, x, yTop - 0.05 - len / 2, z, mat);
}

// ===========================================================================
// 1. buildBed
// ===========================================================================
function buildBed(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'box_single';
  const mainFabric = fabricPrimary(ctx);
  const sheetMat = ctx.mkPbr('fabric', '#f6f3ee', { roughness: 0.9, metalness: 0 });
  const pillowMat = ctx.mkPbr('fabric', '#fbf9f5', { roughness: 0.88, metalness: 0 });
  const throwMat = ctx.mkPbr('fabric', variant === 'box_queen' ? '#9aa8a0' : variant === 'box_double' ? '#c9b39a' : '#8b9c8e', { roughness: 0.92, metalness: 0 });
  const woodMat = mats.warmWood;
  const darkFoot = mats.darkMetal;

  const addPillow = (pw, ph, pd, x, y, z, mat, tilt = 0.14) => {
    rbox(ctx, pw, ph, pd, ph * 0.42, 3, x, y, z, mat, tilt, 0, 0);
  };

  if (variant === 'platform_jp') {
    const bodyWood = woodPrimary(ctx);
    const deckH = h * 0.38;
    const baseRecessH = h * 0.16;
    ctx.addBox(w * 0.82, baseRecessH, d * 0.82, 0, baseRecessH / 2, 0, ctx.mkMat('#6b4f35', 0.8, 0.02, false));
    rbox(ctx, w, deckH - baseRecessH * 0.45, d, 0.018, 2, 0, baseRecessH + (deckH - baseRecessH * 0.45) / 2, 0, bodyWood);
    const mW = w * 0.84;
    const mD = d * 0.88;
    const mH = h - deckH;
    const mTop = h;
    rbox(ctx, mW, mH, mD, 0.036, 3, 0, deckH + mH / 2, -0.02, sheetMat);
    // Low headboard timber lip
    rbox(ctx, w * 0.96, h * 0.24, 0.045, 0.01, 2, 0, deckH + h * 0.1, -d / 2 + 0.03, bodyWood);
    // Folded blanket near foot
    rbox(ctx, mW * 1.01, mH * 0.28, mD * 0.42, 0.028, 3, 0, mTop - mH * 0.12, mD * 0.26, throwMat);
    // 2 pillows
    for (const sx of [-1, 1]) {
      addPillow(mW * 0.4, 0.09, 0.34, sx * mW * 0.24, mTop + 0.018, -mD * 0.31, pillowMat, 0.08);
    }
    return;
  }

  if (variant === 'bunk') {
    const bodyWood = woodPrimary(ctx);
    const post = 0.055;
    const hx = w / 2 - post / 2;
    const hz = d / 2 - post / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        rbox(ctx, post, h, post, 0.008, 2, sx * hx, h / 2, sz * hz, bodyWood);
      }
    }
    const levels = [0.28, h * 0.62];
    const mH = 0.16;
    levels.forEach((ly, idx) => {
      // Side rails
      for (const sx of [-1, 1]) {
        ctx.addBox(0.035, 0.09, d - post, sx * hx, ly, 0, bodyWood);
      }
      // End rails
      for (const sz of [-1, 1]) {
        ctx.addBox(w - post, 0.09, 0.035, 0, ly, sz * hz, bodyWood);
      }
      // Slats
      for (let i = 0; i < 8; i++) {
        const z = -d / 2 + 0.16 + i * ((d - 0.32) / 7);
        ctx.addBox(w - post * 1.6, 0.018, 0.065, 0, ly - 0.02, z, woodMat);
      }
      // Mattress
      rbox(ctx, w - post * 1.8, mH, d - post * 1.8, 0.032, 3, 0, ly + mH / 2 + 0.005, 0, sheetMat);
      // Blanket
      rbox(ctx, w - post * 1.6, 0.045, d * 0.56, 0.018, 2, 0, ly + mH + 0.004, d * 0.15, idx === 0 ? throwMat : mkMat('#8096a7', 0.9, 0, false));
      // Pillow
      addPillow(w * 0.58, 0.095, 0.32, 0, ly + mH + 0.045, -d * 0.31, pillowMat, 0.1);
    });
    // Upper safety guard rails (left, right front/back gaps for ladder)
    const upperY = levels[1];
    ctx.addBox(0.028, 0.045, d - post, -hx, upperY + 0.28, 0, bodyWood);
    ctx.addBox(0.028, 0.045, d - post, -hx, upperY + 0.42, 0, bodyWood);
    ctx.addBox(0.028, 0.045, d * 0.68, hx, upperY + 0.28, -d * 0.12, bodyWood);
    ctx.addBox(0.028, 0.045, d * 0.68, hx, upperY + 0.42, -d * 0.12, bodyWood);
    for (const sz of [-1, 1]) {
      ctx.addBox(w - post, 0.045, 0.028, 0, upperY + 0.28, sz * hz, bodyWood);
      ctx.addBox(w - post, 0.045, 0.028, 0, upperY + 0.42, sz * hz, bodyWood);
    }
    // Side ladder at +X, near +Z end
    const lx = w / 2 - 0.008;
    const lTop = upperY + 0.38;
    const lz1 = d * 0.24;
    const lz2 = d * 0.44;
    ctx.addBox(0.03, lTop - 0.04, 0.04, lx, (lTop - 0.04) / 2 + 0.02, lz1, bodyWood);
    ctx.addBox(0.03, lTop - 0.04, 0.04, lx, (lTop - 0.04) / 2 + 0.02, lz2, bodyWood);
    for (let r = 0; r < 5; r++) {
      const ry = 0.22 + r * 0.25;
      ctx.addBox(0.026, 0.024, lz2 - lz1, lx, ry, (lz1 + lz2) / 2, woodMat);
    }
    return;
  }

  if (variant === 'trundle') {
    const frameMat = woodPrimary(ctx);
    const legH = 0.03;
    const frameD = d;
    // Lower trundle drawer slightly pulled forward in -X or flush side facade
    const trundleH = 0.21;
    rbox(ctx, w - 0.06, trundleH, frameD - 0.14, 0.012, 2, 0.02, legH + trundleH / 2, 0, frameMat);
    // 2 pulls on trundle front (+X side)
    for (const sz of [-0.3, 0.3]) {
      rbox(ctx, 0.018, 0.026, 0.12, 0.006, 1, w / 2 - 0.005, legH + trundleH * 0.56, sz * d, darkFoot);
    }
    // Trundle mattress tucked slightly peeking
    rbox(ctx, w - 0.12, 0.09, frameD - 0.2, 0.022, 2, 0, legH + trundleH + 0.015, 0, sheetMat);
    // Main frame posts
    const post = 0.045;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const ph = sx === -1 ? h : h * 0.84;
        rbox(ctx, post, ph, post, 0.008, 2, sx * (w / 2 - post / 2), ph / 2, sz * (d / 2 - post / 2), frameMat);
      }
    }
    // Slatted backrest along -X side
    const backX = -w / 2 + post / 2;
    ctx.addBox(0.028, 0.045, d - post, backX, h - 0.035, 0, frameMat);
    ctx.addBox(0.028, 0.04, d - post, backX, 0.34, 0, frameMat);
    const numSlats = 11;
    for (let i = 0; i < numSlats; i++) {
      const sz = -d / 2 + 0.12 + i * ((d - 0.24) / (numSlats - 1));
      ctx.addBox(0.022, h - 0.39, 0.045, backX, 0.36 + (h - 0.39) / 2, sz, frameMat);
    }
    // End slatted panels
    for (const sz of [-1, 1]) {
      const pz = sz * (d / 2 - post / 2);
      ctx.addBox(w - post, 0.042, 0.028, 0, h * 0.82, pz, frameMat);
      ctx.addBox(w - post, 0.04, 0.028, 0, 0.34, pz, frameMat);
      for (let i = 0; i < 5; i++) {
        const sx = -w / 2 + 0.12 + i * ((w - 0.24) / 4);
        ctx.addBox(0.04, h * 0.46, 0.022, sx, 0.36 + h * 0.23, pz, frameMat);
      }
    }
    // Main mattress
    rbox(ctx, w - 0.08, 0.18, d - 0.09, 0.035, 3, 0.01, 0.42, 0, sheetMat);
    // Decorative pillows along back
    const backCols = ['#8aa693', '#d9a491', '#b6c2c9'];
    for (let i = 0; i < 3; i++) {
      const pz = (i - 1) * 0.42;
      rbox(ctx, 0.12, 0.22, 0.36, 0.04, 3, -w / 2 + 0.14, 0.6, pz, mkMat(backCols[i], 0.9, 0, false), 0, 0, -0.22);
    }
    return;
  }

  // Standard box beds: box_single, box_double, box_queen
  const footH = 0.09;
  const boxH = variant === 'box_queen' ? 0.25 : 0.24;
  const mattH = h - footH - boxH;
  const mattTop = h;

  // Feet (4 single, 6 double/queen)
  const fx = w / 2 - 0.1;
  const fz = d / 2 - 0.12;
  const zRows = variant === 'box_single' ? [-fz, fz] : [-fz, 0, fz];
  for (const sx of [-1, 1]) {
    for (const sz of zRows) {
      ctx.addCyl(0.026, 0.02, footH, 10, sx * fx, footH / 2, sz, darkFoot);
    }
  }

  // Box base (split for double / queen)
  if (variant === 'box_double' || variant === 'box_queen') {
    const halfW = (w - 0.016) / 2;
    rbox(ctx, halfW, boxH, d - 0.02, 0.018, 2, -halfW / 2 - 0.006, footH + boxH / 2, 0, mainFabric);
    rbox(ctx, halfW, boxH, d - 0.02, 0.018, 2, halfW / 2 + 0.006, footH + boxH / 2, 0, mainFabric);
  } else {
    rbox(ctx, w, boxH, d, 0.02, 2, 0, footH + boxH / 2, 0, mainFabric);
  }

  // Mattress
  rbox(ctx, w - 0.01, mattH, d - 0.01, 0.042, 3, 0, footH + boxH + mattH / 2, 0, sheetMat);

  if (variant === 'box_queen') {
    // Pillow-top crown
    rbox(ctx, w - 0.03, 0.052, d - 0.03, 0.022, 3, 0, mattTop - 0.02, 0, pillowMat);
    // Foot runner / peseira
    rbox(ctx, w + 0.01, 0.036, d * 0.24, 0.016, 2, 0, mattTop + 0.006, d * 0.34, throwMat);
    // Side drape folds of runner
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.028, mattH * 0.9, d * 0.23, 0.012, 2, sx * (w / 2 + 0.002), footH + boxH + mattH * 0.52, d * 0.34, throwMat);
    }
    // 4 layered pillows
    for (const sx of [-1, 1]) {
      addPillow(w * 0.36, 0.1, 0.36, sx * w * 0.23, mattTop + 0.02, -d * 0.35, pillowMat, 0.24);
      addPillow(w * 0.32, 0.09, 0.3, sx * w * 0.23, mattTop + 0.045, -d * 0.24, throwMat, 0.18);
    }
  } else if (variant === 'box_double') {
    // Folded duvet / edredom covering front 68%
    rbox(ctx, w + 0.012, 0.046, d * 0.66, 0.02, 3, 0, mattTop + 0.005, d * 0.17, throwMat);
    // Folded top cuff
    rbox(ctx, w + 0.016, 0.055, 0.16, 0.022, 3, 0, mattTop + 0.018, -d * 0.1, sheetMat);
    // 2 pillows
    for (const sx of [-1, 1]) {
      addPillow(w * 0.4, 0.095, 0.34, sx * w * 0.24, mattTop + 0.025, -d * 0.33, pillowMat, 0.12);
    }
  } else {
    // Single bed: 1 pillow + diagonal/folded throw blanket
    addPillow(w * 0.72, 0.095, 0.35, 0, mattTop + 0.022, -d * 0.33, pillowMat, 0.12);
    rbox(ctx, w + 0.012, 0.032, d * 0.3, 0.014, 2, 0, mattTop + 0.005, d * 0.29, throwMat);
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.024, mattH * 0.85, d * 0.29, 0.01, 2, sx * (w / 2 + 0.002), footH + boxH + mattH * 0.54, d * 0.29, throwMat);
    }
  }
}

// ===========================================================================
// 2. buildSofa
// ===========================================================================
function buildSofa(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'sofa_2p';
  const mainMat = fabricPrimary(ctx);
  const woodMat = mats.warmWood;
  const darkMetal = mats.darkMetal;
  const goldMat = mats.goldMat;
  const accentMat1 = ctx.mkPbr('fabric', '#e7dfd2', { roughness: 0.9, metalness: 0 });
  const accentMat2 = ctx.mkPbr('fabric', '#c88c6c', { roughness: 0.9, metalness: 0 });

  if (variant === 'bench_wood') {
    const legW = 0.04;
    const topThick = 0.055;
    const legH = h - topThick;
    const uX = w / 2 - 0.14;
    for (const sx of [-1, 1]) {
      const lx = sx * uX;
      ctx.addBox(legW, legW * 0.85, d - 0.04, lx, legW * 0.425, 0, darkMetal);
      ctx.addBox(legW, legW * 0.85, d - 0.04, lx, legH - legW * 0.425, 0, darkMetal);
      for (const sz of [-1, 1]) {
        ctx.addBox(legW, legH, legW * 0.85, lx, legH / 2, sz * (d / 2 - 0.04), darkMetal);
      }
    }
    // Thick wood plank top with natural bevel
    rbox(ctx, w, topThick, d, 0.012, 2, 0, h - topThick / 2, 0, woodPrimary(ctx));
    return;
  }

  if (variant === 'corner_bench') {
    // L-shaped booth bench along -Z back wall and -X side wall
    const seatH = 0.46;
    const benchD = 0.48;
    const baseMat = woodPrimary(ctx);
    const plushMat = fabricPrimary(ctx);
    // Long back section (-Z)
    ctx.addBox(w, seatH - 0.08, benchD, 0, (seatH - 0.08) / 2, -d / 2 + benchD / 2, mkMat('#ded8ce', 0.72, 0.02, false));
    // Side return (-X)
    const sideLen = d - benchD;
    ctx.addBox(benchD, seatH - 0.08, sideLen, -w / 2 + benchD / 2, (seatH - 0.08) / 2, -d / 2 + benchD + sideLen / 2, mkMat('#ded8ce', 0.72, 0.02, false));
    // Upholstered seat pads
    rbox(ctx, w - 0.02, 0.09, benchD - 0.02, 0.025, 3, 0, seatH - 0.035, -d / 2 + benchD / 2, plushMat);
    rbox(ctx, benchD - 0.02, 0.09, sideLen - 0.02, 0.025, 3, -w / 2 + benchD / 2, seatH - 0.035, -d / 2 + benchD + sideLen / 2, plushMat);
    // Tufted back cushions
    const backH = h - seatH;
    rbox(ctx, w - 0.02, backH, 0.12, 0.03, 3, 0, seatH + backH / 2, -d / 2 + 0.06, plushMat);
    rbox(ctx, 0.12, backH, d - 0.12, 0.03, 3, -w / 2 + 0.06, seatH + backH / 2, 0.04, plushMat);
    // Button tuft dots along backrest
    const btnMat = mkMat('#5a6e60', 0.85, 0.05, false);
    for (let i = 0; i < 5; i++) {
      const bx = -w * 0.36 + i * (w * 0.18);
      ctx.addSphere(0.011, 8, bx, seatH + backH * 0.56, -d / 2 + 0.118, btnMat);
    }
    for (let i = 0; i < 3; i++) {
      const bz = -d * 0.12 + i * (d * 0.24);
      ctx.addSphere(0.011, 8, -w / 2 + 0.118, seatH + backH * 0.56, bz, btnMat);
    }
    // Kickplate trim
    ctx.addBox(w * 0.98, 0.04, benchD * 0.92, 0, 0.02, -d / 2 + benchD / 2, baseMat);
    return;
  }

  if (variant === 'beanbag') {
    const seg = 24;
    // Soft pear / teardrop body via LatheGeometry
    const pts = [
      new ctx.THREE.Vector2(0.0, 0.0),
      new ctx.THREE.Vector2(w * 0.41, 0.0),
      new ctx.THREE.Vector2(w * 0.48, h * 0.16),
      new ctx.THREE.Vector2(w * 0.45, h * 0.38),
      new ctx.THREE.Vector2(w * 0.34, h * 0.62),
      new ctx.THREE.Vector2(w * 0.22, h * 0.83),
      new ctx.THREE.Vector2(w * 0.09, h * 0.95),
      new ctx.THREE.Vector2(0.0, h * 0.98),
    ];
    const geom = new ctx.THREE.LatheGeometry(pts, seg);
    geom.scale(1, 1, d / w);
    addMesh(ctx, geom, mainMat, 0, 0, 0.02, -0.09, 0, 0);
    // Seam ribs
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a) * w * 0.34;
      const sz = Math.sin(a) * d * 0.34;
      addTube(ctx, [
        [sx * 0.12, h * 0.94, sz * 0.12],
        [sx * 0.72, h * 0.64, sz * 0.72],
        [sx * 1.18, h * 0.3, sz * 1.18],
        [sx * 0.98, 0.03, sz * 0.98],
      ], 0.008, 12, 6, mkMat('#3f4c5c', 0.95, 0, false));
    }
    // Top carry handle loop
    ctx.addTorus(0.035, 0.009, 8, 14, 0, h * 0.96, -0.03, mainMat, 0, 0, 0, Math.PI);
    return;
  }

  if (variant === 'pouf_square') {
    const lidH = h * 0.24;
    const bodyH = h - lidH;
    rbox(ctx, w * 0.96, bodyH, d * 0.96, 0.028, 3, 0, bodyH / 2 + 0.01, 0, mainMat);
    // Overhanging cushioned lid
    rbox(ctx, w, lidH, d, 0.042, 3, 0, bodyH + lidH / 2, 0, mainMat);
    // Dividing stitch groove
    ctx.addBox(w * 0.97, 0.009, d * 0.97, 0, bodyH + 0.006, 0, mkMat('#5a6b5f', 0.95, 0, false));
    // 4 tiny corner glides
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.018, 0.016, 0.016, 8, sx * (w / 2 - 0.05), 0.008, sz * (d / 2 - 0.05), darkMetal);
      }
    }
    return;
  }

  if (variant === 'pouf_knit') {
    const r = Math.min(w, d) / 2;
    ctx.addCyl(r * 0.92, r * 0.88, h * 0.92, 24, 0, h * 0.46, 0, mainMat);
    // Knit braid rings around body
    const rings = 5;
    for (let i = 0; i < rings; i++) {
      const t = (i + 0.5) / rings;
      const y = h * 0.08 + t * (h * 0.8);
      const bulge = Math.sin(t * Math.PI) * 0.03 + 0.91;
      ctx.addTorus(r * bulge, 0.026, 8, 28, 0, y, 0, mainMat, Math.PI / 2, 0, 0);
    }
    // Rounded crown cap
    ctx.addSphere(r * 0.88, 18, 0, h * 0.82, 0, mainMat, 1, 0.24, 1);
    return;
  }

  if (variant === 'cushion_boho') {
    rbox(ctx, w * 0.96, h * 0.88, d * 0.96, h * 0.42, 4, 0, h * 0.44, 0, mainMat);
    // Tufted center button dimple
    ctx.addCyl(0.028, 0.028, 0.02, 12, 0, h * 0.86, 0, accentMat1);
    // 4 corner tassels
    const tasselMat = mkMat('#efe7db', 0.95, 0, false);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = sx * (w * 0.46);
        const tz = sz * (d * 0.46);
        ctx.addSphere(0.022, 8, tx, h * 0.36, tz, tasselMat);
        ctx.addCyl(0.012, 0.028, 0.055, 8, tx + sx * 0.02, 0.028, tz + sz * 0.02, tasselMat);
      }
    }
    return;
  }

  if (variant === 'recamier') {
    const legH = h * 0.58;
    const seatH = h - legH;
    // Slim metal legs & horizontal stretcher
    const lx = w / 2 - 0.12;
    const lz = d / 2 - 0.08;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.012, 0.009, legH, 10, sx * lx, legH / 2, sz * lz, goldMat);
      }
      ctx.addBox(0.016, 0.016, d - 0.16, sx * lx, legH * 0.36, 0, goldMat);
    }
    ctx.addBox(w - 0.24, 0.016, 0.016, 0, legH * 0.36, 0, goldMat);
    // Upholstered frame + plush button-tufted velvet cushion
    rbox(ctx, w, seatH * 0.4, d, 0.016, 2, 0, legH + seatH * 0.2, 0, mainMat);
    rbox(ctx, w - 0.01, seatH * 0.65, d - 0.01, 0.045, 3, 0, legH + seatH * 0.68, 0, mainMat);
    for (let i = -1; i <= 1; i++) {
      ctx.addSphere(0.01, 8, i * w * 0.24, h - 0.008, 0, mkMat('#8a6878', 0.85, 0.05, false));
    }
    return;
  }

  if (variant === 'bench_storage') {
    const footH = 0.06;
    const lidH = 0.1;
    const boxH = h - footH - lidH;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.025, 0.02, footH, 10, sx * (w / 2 - 0.09), footH / 2, sz * (d / 2 - 0.08), darkMetal);
      }
    }
    rbox(ctx, w * 0.97, boxH, d * 0.96, 0.02, 2, 0, footH + boxH / 2, 0, mainMat);
    // Dividing welt trim
    ctx.addBox(w * 0.985, 0.012, d * 0.98, 0, footH + boxH, 0, woodMat);
    // Padded hinged top
    rbox(ctx, w, lidH, d, 0.036, 3, 0, footH + boxH + lidH / 2, 0, mainMat);
    return;
  }

  if (variant === 'futon') {
    // Low folding wooden deck
    const deckH = 0.09;
    ctx.addBox(w, deckH, d, 0, deckH / 2, 0, woodMat);
    for (let i = 0; i < 6; i++) {
      const z = -d / 2 + 0.08 + i * ((d - 0.16) / 5);
      ctx.addBox(w * 0.96, 0.018, 0.06, 0, deckH + 0.008, z, mkMat('#a8845d', 0.72, 0.02, false));
    }
    // Folded ribbed mattress seat + tilted back
    rbox(ctx, w * 0.96, 0.14, d * 0.72, 0.048, 3, 0, deckH + 0.08, d * 0.12, mainMat);
    rbox(ctx, w * 0.96, h * 0.62, 0.16, 0.048, 3, 0, deckH + h * 0.34, -d * 0.32, mainMat, -0.34, 0, 0);
    // Rib tufts
    for (const sx of [-0.3, 0, 0.3]) {
      ctx.addSphere(0.012, 8, sx * w, deckH + 0.148, d * 0.14, accentMat1);
      ctx.addSphere(0.012, 8, sx * w, deckH + h * 0.35, -d * 0.25, accentMat1);
    }
    // 2 pillows
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.32, 0.28, 0.1, 0.04, 3, sx * (w * 0.32), deckH + 0.26, -d * 0.16, accentMat1, -0.25, sx * -0.24, 0);
    }
    return;
  }

  if (variant === 'chaise') {
    const side = recipe.side || -1; // -1 left (-X), +1 right (+X)
    const legH = 0.1;
    const baseH = 0.16;
    const seatCushH = 0.16;
    const seatTop = legH + baseH + seatCushH;
    const mainD = Math.min(0.84, d * 0.62);
    const mainZ = -d / 2 + mainD / 2;
    const chaiseW = w * 0.38;
    const armW = 0.14;
    const backD = 0.18;

    // Main 2-seater body base
    rbox(ctx, w, baseH, mainD, 0.018, 2, 0, legH + baseH / 2, mainZ, mainMat);
    // Chaise extension base
    const chaiseX = side * (w / 2 - chaiseW / 2);
    const extD = d - mainD;
    rbox(ctx, chaiseW, baseH, extD + 0.04, 0.018, 2, chaiseX, legH + baseH / 2, mainZ + mainD / 2 + extD / 2 - 0.02, mainMat);
    // Low feet
    const feet = [
      [-w / 2 + 0.09, -d / 2 + 0.09],
      [w / 2 - 0.09, -d / 2 + 0.09],
      [-side * (w / 2 - 0.09), mainZ + mainD / 2 - 0.09],
      [side * (w / 2 - 0.09), d / 2 - 0.09],
      [chaiseX - side * (chaiseW / 2 - 0.09), d / 2 - 0.09],
    ];
    for (const [fx, fz] of feet) {
      ctx.addCyl(0.024, 0.018, legH, 8, fx, legH / 2, fz, woodMat);
    }
    // Backrest & arms
    rbox(ctx, w, h - legH - 0.08, backD, 0.032, 3, 0, legH + (h - legH - 0.08) / 2, -d / 2 + backD / 2, mainMat);
    for (const sx of [-1, 1]) {
      rbox(ctx, armW, seatTop - legH + 0.16, mainD - 0.02, 0.028, 3, sx * (w / 2 - armW / 2), legH + (seatTop - legH + 0.16) / 2, mainZ, mainMat);
    }
    // Seat cushions: 2 regular + 1 chaise
    const innerW = w - armW * 2;
    const regW = innerW - (chaiseW - armW);
    const regX = -side * (chaiseW - armW) / 2;
    const cw = regW / 2 - 0.015;
    rbox(ctx, cw, seatCushH, mainD - backD - 0.02, 0.034, 3, regX - cw / 2 - 0.008, legH + baseH + seatCushH / 2, mainZ + backD / 2, mainMat);
    rbox(ctx, cw, seatCushH, mainD - backD - 0.02, 0.034, 3, regX + cw / 2 + 0.008, legH + baseH + seatCushH / 2, mainZ + backD / 2, mainMat);
    // Chaise cushion
    const chCushW = chaiseW - armW - 0.02;
    rbox(ctx, chCushW, seatCushH, d - backD - 0.02, 0.036, 3, side * (w / 2 - armW - chCushW / 2), legH + baseH + seatCushH / 2, backD / 2, mainMat);
    // 3 back cushions
    for (let i = 0; i < 3; i++) {
      const bx = -innerW / 2 + (innerW / 3) * (i + 0.5);
      rbox(ctx, innerW / 3 - 0.02, h - seatTop - 0.02, 0.16, 0.042, 3, bx, seatTop + (h - seatTop) * 0.48, -d / 2 + backD + 0.07, mainMat, -0.14, 0, 0);
    }
    // Throw pillows
    rbox(ctx, 0.34, 0.32, 0.1, 0.04, 3, -side * (w / 2 - armW - 0.14), seatTop + 0.14, -d / 2 + backD + 0.16, accentMat2, -0.18, side * 0.38, 0);
    rbox(ctx, 0.34, 0.32, 0.1, 0.04, 3, side * (w / 2 - armW - 0.14), seatTop + 0.14, -d / 2 + backD + 0.16, accentMat1, -0.18, -side * 0.38, 0);
    return;
  }

  // Standard sofas: sofa_2p, retract, sofa_3p, sofa_bed
  const isRetract = variant === 'retract';
  const is3p = variant === 'sofa_3p';
  const isBed = variant === 'sofa_bed';
  const legH = isRetract ? 0.06 : isBed ? 0.16 : 0.14;
  const baseH = isRetract ? 0.19 : 0.14;
  const armW = isRetract ? 0.18 : is3p ? 0.11 : isBed ? 0.04 : 0.13;
  const seatCushH = isRetract ? 0.19 : 0.14;
  const seatTop = legH + baseH + seatCushH;
  const backD = isRetract ? 0.24 : 0.16;

  // Tapered legs
  addSplayedWoodLegs(ctx, w - 0.18, d - 0.18, legH, 0.026, 0.016, woodMat, 0.025);

  // Base deck
  rbox(ctx, w - 0.02, baseH, d - 0.02, 0.018, 2, 0, legH + baseH / 2, 0, mainMat);

  // Arms (none on armless futon-style sofa_bed)
  if (!isBed) {
    const armH = isRetract ? seatTop - legH + 0.18 : seatTop - legH + 0.16;
    for (const sx of [-1, 1]) {
      rbox(ctx, armW, armH, d - 0.02, 0.028, 3, sx * (w / 2 - armW / 2), legH + armH / 2, 0, mainMat);
    }
  }

  // Structural back panel
  rbox(ctx, w - 0.02, h - legH - 0.06, backD, 0.032, 3, 0, legH + (h - legH - 0.06) / 2, -d / 2 + backD / 2, mainMat);

  const innerW = w - (isBed ? 0.02 : armW * 2);
  const seatD = d - backD - 0.01;
  const seatZ = backD / 2;

  if (is3p) {
    const cw = innerW / 3 - 0.012;
    for (let i = -1; i <= 1; i++) {
      rbox(ctx, cw, seatCushH, seatD, 0.034, 3, i * (innerW / 3), legH + baseH + seatCushH / 2, seatZ, mainMat);
    }
    // Single continuous backrest cushion
    rbox(ctx, innerW, h - seatTop - 0.02, 0.16, 0.044, 3, 0, seatTop + (h - seatTop) * 0.48, -d / 2 + backD + 0.06, mainMat, -0.14, 0, 0);
    // 2 accent pillows
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.34, 0.32, 0.1, 0.038, 3, sx * (innerW / 2 - 0.18), seatTop + 0.15, -d / 2 + backD + 0.15, sx < 0 ? accentMat1 : accentMat2, -0.2, sx * -0.35, 0);
    }
  } else if (isBed) {
    // Tufted bench seat + backrest with seam channels
    rbox(ctx, innerW, seatCushH, seatD, 0.036, 3, 0, legH + baseH + seatCushH / 2, seatZ, mainMat);
    rbox(ctx, innerW, h - seatTop + 0.04, 0.16, 0.04, 3, 0, seatTop + (h - seatTop) * 0.44, -d / 2 + backD + 0.05, mainMat, -0.16, 0, 0);
    const btnMat = mkMat('#4a667a', 0.85, 0, false);
    for (let i = -1; i <= 1; i++) {
      ctx.addSphere(0.011, 8, i * 0.34, legH + baseH + seatCushH + 0.004, seatZ, btnMat);
      ctx.addSphere(0.011, 8, i * 0.34, seatTop + (h - seatTop) * 0.46, -d / 2 + backD + 0.13, btnMat);
    }
    // 2 bolster pillows
    for (const sx of [-1, 1]) {
      ctx.addCyl(0.085, 0.085, d * 0.56, 16, sx * (w / 2 - 0.11), seatTop + 0.085, 0.04, accentMat1, Math.PI / 2, 0, 0);
    }
  } else {
    // 2-seater (compact or retract)
    const cw = innerW / 2 - 0.012;
    const extZ = isRetract ? 0.06 : 0;
    for (const sx of [-1, 1]) {
      rbox(ctx, cw, seatCushH, seatD + extZ, 0.038, 3, sx * (innerW / 4), legH + baseH + seatCushH / 2, seatZ + extZ / 2, mainMat);
      rbox(ctx, cw, h - seatTop - 0.01, isRetract ? 0.22 : 0.16, 0.048, 3, sx * (innerW / 4), seatTop + (h - seatTop) * 0.48, -d / 2 + backD + (isRetract ? 0.08 : 0.05), mainMat, isRetract ? -0.22 : -0.15, 0, 0);
    }
    if (!isRetract) {
      for (const sx of [-1, 1]) {
        rbox(ctx, 0.32, 0.3, 0.095, 0.038, 3, sx * (innerW / 2 - 0.16), seatTop + 0.14, -d / 2 + backD + 0.14, sx < 0 ? accentMat1 : accentMat2, -0.18, sx * -0.35, 0);
      }
    }
  }
}

// ===========================================================================
// 3. buildChairOrStool
// ===========================================================================
function buildChairOrStool(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'eames';
  const woodMat = mats.warmWood;
  const darkMetal = mats.darkMetal;
  const chromeMat = mats.chromeMat;
  const goldMat = mats.goldMat;
  const caneMat = addCaneMat(ctx);

  const addStarCasterBase = (radius, stemH, mat) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const ex = Math.cos(a) * radius;
      const ez = Math.sin(a) * radius;
      addRod(ctx, 0, 0.085, 0, ex, 0.055, ez, 0.018, 0.014, mat, 8);
      addCaster(ctx, ex, ez, 0.024);
    }
    ctx.addCyl(0.024, 0.028, stemH, 14, 0, 0.075 + stemH / 2, 0, chromeMat);
  };

  if (variant === 'stool_wood') {
    const r = Math.min(w, d) / 2;
    const seatThick = 0.055;
    ctx.addCyl(r, r * 0.96, seatThick, 24, 0, h - seatThick / 2, 0, woodPrimary(ctx));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      addRod(
        ctx,
        Math.cos(a) * r * 0.56,
        h - seatThick,
        Math.sin(a) * r * 0.56,
        Math.cos(a) * r * 0.9,
        0,
        Math.sin(a) * r * 0.9,
        0.024,
        0.018,
        woodPrimary(ctx),
        10
      );
    }
    return;
  }

  if (variant === 'stool_boucle') {
    const r = Math.min(w, d) / 2;
    const cushH = 0.14;
    const legH = h - cushH;
    const ringMat = goldMat;
    // Lower and upper rings + 4 slender vertical struts
    ctx.addTorus(r * 0.82, 0.009, 8, 24, 0, 0.012, 0, ringMat, Math.PI / 2, 0, 0);
    ctx.addTorus(r * 0.86, 0.009, 8, 24, 0, legH, 0, ringMat, Math.PI / 2, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addRod(ctx, Math.cos(a) * r * 0.86, legH, Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.82, 0.012, Math.sin(a) * r * 0.82, 0.009, 0.009, ringMat, 8);
    }
    ctx.addCyl(r, r * 0.96, cushH, 24, 0, legH + cushH / 2, 0, fabricPrimary(ctx));
    ctx.addSphere(r * 0.95, 18, 0, legH + cushH * 0.82, 0, fabricPrimary(ctx), 1, 0.18, 1);
    return;
  }

  if (variant === 'barstool_wood') {
    const r = Math.min(w, d) / 2;
    const seatThick = 0.04;
    const legH = h - seatThick;
    const seatMat = woodPrimary(ctx);
    ctx.addCyl(r, r * 0.98, seatThick, 24, 0, h - seatThick / 2, 0, seatMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addRod(
        ctx,
        Math.cos(a) * r * 0.62,
        legH,
        Math.sin(a) * r * 0.62,
        Math.cos(a) * r * 0.94,
        0,
        Math.sin(a) * r * 0.94,
        0.018,
        0.014,
        seatMat,
        10
      );
    }
    ctx.addTorus(r * 0.78, 0.01, 8, 24, 0, legH * 0.34, 0, darkMetal, Math.PI / 2, 0, 0);
    return;
  }

  if (variant === 'barstool_ind') {
    const seatH = 0.66;
    const seatThick = 0.036;
    const frameMat = metalPrimary(ctx);
    // 4 tapered dark steel legs
    addSplayedWoodLegs(ctx, w * 0.78, d * 0.74, seatH - seatThick, 0.014, 0.012, frameMat, 0.045);
    // Footrest bars
    const ry = 0.24;
    const rx = w * 0.41;
    const rz = d * 0.39;
    ctx.addBox(rx * 2, 0.018, 0.018, 0, ry, rz, frameMat);
    ctx.addBox(rx * 2, 0.018, 0.018, 0, ry, -rz, frameMat);
    ctx.addBox(0.018, 0.018, rz * 2, -rx, ry, 0, frameMat);
    ctx.addBox(0.018, 0.018, rz * 2, rx, ry, 0, frameMat);
    // Wood seat
    rbox(ctx, w * 0.88, seatThick, d * 0.82, 0.012, 2, 0, seatH - seatThick / 2, 0.01, woodMat);
    // Curved low slatted backrest
    for (const sx of [-1, 1]) {
      addRod(ctx, sx * w * 0.32, seatH, -d * 0.32, sx * w * 0.34, h - 0.04, -d * 0.42, 0.012, 0.012, frameMat, 8);
    }
    rbox(ctx, w * 0.84, 0.09, 0.026, 0.01, 2, 0, h - 0.055, -d * 0.42, woodMat, -0.16, 0, 0);
    return;
  }

  if (variant === 'eames') {
    const seatH = 0.44;
    const shellMat = ctx.mkMat(ctx.colorHex, 0.34, 0.06, true);
    addSplayedWoodLegs(ctx, w * 0.72, d * 0.64, seatH - 0.02, 0.018, 0.012, woodMat, 0.05);
    // Black Eiffel cross struts
    const yHi = seatH - 0.06;
    const yLo = seatH * 0.45;
    const hx = w * 0.36;
    const hz = d * 0.32;
    addRod(ctx, -hx, yLo, -hz, hx, yHi, hz, 0.004, 0.004, darkMetal, 6);
    addRod(ctx, hx, yLo, -hz, -hx, yHi, hz, 0.004, 0.004, darkMetal, 6);
    addRod(ctx, -hx, yLo, hz, hx, yHi, -hz, 0.004, 0.004, darkMetal, 6);
    addRod(ctx, hx, yLo, hz, -hx, yHi, -hz, 0.004, 0.004, darkMetal, 6);
    addRod(ctx, -hx, yLo, -hz, hx, yLo, -hz, 0.004, 0.004, darkMetal, 6);
    addRod(ctx, -hx, yLo, hz, hx, yLo, hz, 0.004, 0.004, darkMetal, 6);
    // Molded shell seat + curved back
    rbox(ctx, w * 0.94, 0.045, d * 0.8, 0.022, 3, 0, seatH, 0.03, shellMat);
    rbox(ctx, w * 0.88, h - seatH, 0.042, 0.022, 3, 0, seatH + (h - seatH) / 2, -d * 0.33, shellMat, -0.18, 0, 0);
    return;
  }

  if (variant === 'butterfly') {
    const leather = ctx.mkPbr('fabric', ctx.colorHex, { roughness: 0.42, metalness: 0.05, tint: true });
    // Tubular X-crossed frame
    const hx = w * 0.42;
    const hz = d * 0.42;
    addTube(ctx, [
      [-hx, 0.015, hz],
      [-hx * 0.85, h * 0.92, -hz * 0.82],
      [0, h * 0.25, -hz * 0.6],
      [hx * 0.85, h * 0.92, -hz * 0.82],
      [hx, 0.015, hz],
    ], 0.011, 24, 8, darkMetal);
    addTube(ctx, [
      [-hx, 0.015, -hz],
      [-hx * 0.72, h * 0.46, hz * 0.72],
      [0, h * 0.16, hz * 0.65],
      [hx * 0.72, h * 0.46, hz * 0.72],
      [hx, 0.015, -hz],
    ], 0.011, 24, 8, darkMetal);
    // Sling cover
    const geo = new ctx.THREE.PlaneGeometry(w * 0.88, h * 0.84, 8, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const sag = -0.12 * (1 - Math.abs(px) / (w * 0.48)) - 0.14 * (1 - Math.abs(py) / (h * 0.44));
      pos.setZ(i, sag);
    }
    geo.computeVertexNormals();
    leather.side = ctx.THREE.DoubleSide;
    addMesh(ctx, geo, leather, 0, h * 0.56, 0.02, -0.78, 0, 0);
    return;
  }

  if (variant === 'papasan') {
    const r = Math.min(w, d) / 2;
    const baseR = r * 0.52;
    // Rattan base basket cone + hoop rings
    ctx.addTorus(baseR, 0.016, 8, 24, 0, 0.016, 0, caneMat, Math.PI / 2, 0, 0);
    ctx.addTorus(baseR * 0.88, 0.016, 8, 24, 0, 0.28, 0, caneMat, Math.PI / 2, 0, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      addRod(ctx, Math.cos(a) * baseR, 0.016, Math.sin(a) * baseR, Math.cos(a) * baseR * 0.88, 0.28, Math.sin(a) * baseR * 0.88, 0.01, 0.01, caneMat, 6);
    }
    // Tilted woven bowl frame
    const bowlCenterY = h * 0.54;
    ctx.addTorus(r * 0.94, 0.02, 10, 28, 0, bowlCenterY, 0.02, caneMat, 0.92, 0, 0);
    ctx.addTorus(r * 0.58, 0.015, 8, 24, 0, bowlCenterY - 0.14, -0.06, caneMat, 0.92, 0, 0);
    // Deep round tufted cushion
    const cushMat = fabricPrimary(ctx);
    ctx.addSphere(r * 0.92, 22, 0, bowlCenterY - 0.01, 0.03, cushMat, 1, 0.34, 1);
    // Rotate visual dimple buttons across cushion front
    const btnMat = mkMat('#bfb5a4', 0.9, 0, false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.addSphere(0.014, 8, Math.cos(a) * r * 0.36, bowlCenterY + Math.sin(a) * r * 0.2, 0.09, btnMat);
    }
    return;
  }

  if (variant === 'rib_lounge') {
    const shellWood = woodPrimary(ctx);
    const cushMat = ctx.mkPbr('fabric', '#2e2b29', { roughness: 0.55, metalness: 0.05 });
    const chairZ = -d * 0.17;
    // Swivel metal 4-star base
    ctx.addCyl(0.028, 0.032, 0.28, 12, 0, 0.14, chairZ, chromeMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addRod(ctx, 0, 0.05, chairZ, Math.cos(a) * 0.3, 0.02, chairZ + Math.sin(a) * 0.3, 0.014, 0.012, darkMetal, 8);
    }
    // Curved slatted wood rib shell (10 curved slats)
    const ribs = 10;
    for (let i = 0; i < ribs; i++) {
      const rx = -w * 0.38 + (i / (ribs - 1)) * w * 0.76;
      addTube(ctx, [
        [rx, 0.34, chairZ + 0.26],
        [rx, 0.29, chairZ + 0.04],
        [rx, 0.36, chairZ - 0.15],
        [rx, h - 0.04, chairZ - 0.3],
      ], 0.016, 14, 6, shellWood);
    }
    // Seat & back cushions
    rbox(ctx, w * 0.84, 0.095, 0.44, 0.038, 3, 0, 0.36, chairZ + 0.06, cushMat, -0.1, 0, 0);
    rbox(ctx, w * 0.82, 0.46, 0.095, 0.038, 3, 0, 0.62, chairZ - 0.18, cushMat, -0.34, 0, 0);
    // Matching ottoman puff in front (+Z)
    const ottZ = d * 0.32;
    ctx.addCyl(0.022, 0.026, 0.24, 10, 0, 0.12, ottZ, chromeMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addRod(ctx, 0, 0.04, ottZ, Math.cos(a) * 0.22, 0.018, ottZ + Math.sin(a) * 0.22, 0.012, 0.01, darkMetal, 8);
    }
    rbox(ctx, w * 0.76, 0.035, 0.38, 0.01, 2, 0, 0.25, ottZ, shellWood);
    rbox(ctx, w * 0.74, 0.09, 0.36, 0.036, 3, 0, 0.32, ottZ, cushMat, 0.06, 0, 0);
    return;
  }

  if (variant === 'gamer') {
    const seatH = 0.48;
    const bodyMat = ctx.mkPbr('fabric', ctx.colorHex, { roughness: 0.55, metalness: 0.05, tint: true });
    const accent = mkMat('#ef4444', 0.5, 0.1, false);
    addStarCasterBase(0.32, seatH - 0.12, darkMetal);
    // Winged racing seat + side bolsters
    rbox(ctx, w * 0.78, 0.09, d * 0.74, 0.03, 3, 0, seatH, 0.03, bodyMat);
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.08, 0.12, d * 0.68, 0.026, 2, sx * (w * 0.36), seatH + 0.03, 0.03, accent, 0, 0, sx * -0.2);
      // T-armrests
      ctx.addBox(0.036, 0.21, 0.04, sx * (w * 0.42), seatH + 0.1, 0.02, darkMetal);
      rbox(ctx, 0.085, 0.028, 0.24, 0.01, 2, sx * (w * 0.42), seatH + 0.22, 0.04, darkMetal);
    }
    // High backrest + racing wings
    const backH = h - seatH;
    rbox(ctx, w * 0.68, backH, 0.095, 0.032, 3, 0, seatH + backH / 2, -d * 0.28, bodyMat, -0.1, 0, 0);
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.09, backH * 0.78, 0.1, 0.026, 2, sx * (w * 0.32), seatH + backH * 0.42, -d * 0.22, accent, -0.1, sx * 0.28, 0);
    }
    // Lumbar & neck pillows
    rbox(ctx, w * 0.44, 0.13, 0.075, 0.032, 3, 0, seatH + 0.16, -d * 0.2, accent, -0.1, 0, 0);
    rbox(ctx, w * 0.36, 0.11, 0.07, 0.03, 3, 0, h - 0.13, -d * 0.26, accent, -0.12, 0, 0);
    return;
  }

  if (variant === 'ergo_mesh') {
    const seatH = 0.46;
    const meshMat = ctx.mkPbr('fabric', ctx.colorHex, { roughness: 0.85, metalness: 0.08, tint: true });
    addStarCasterBase(0.3, seatH - 0.1, chromeMat);
    // Padded seat
    rbox(ctx, w * 0.8, 0.075, d * 0.78, 0.028, 3, 0, seatH, 0.03, meshMat);
    // Armrests
    for (const sx of [-1, 1]) {
      ctx.addBox(0.03, 0.19, 0.036, sx * (w * 0.42), seatH + 0.09, 0.01, darkMetal);
      rbox(ctx, 0.07, 0.024, 0.22, 0.008, 2, sx * (w * 0.42), seatH + 0.195, 0.03, darkMetal);
    }
    // Backrest frame + taut mesh panel
    const spineY = seatH + 0.25;
    addRod(ctx, 0, seatH - 0.04, -0.1, 0, spineY, -d * 0.32, 0.02, 0.02, darkMetal, 8);
    rbox(ctx, w * 0.74, 0.5, 0.036, 0.016, 2, 0, seatH + 0.31, -d * 0.3, darkMetal, -0.08, 0, 0);
    rbox(ctx, w * 0.66, 0.44, 0.018, 0.008, 2, 0, seatH + 0.31, -d * 0.285, meshMat, -0.08, 0, 0);
    // Lumbar bar
    rbox(ctx, w * 0.56, 0.08, 0.032, 0.014, 2, 0, seatH + 0.19, -d * 0.275, darkMetal, -0.08, 0, 0);
    // Headrest
    ctx.addBox(0.028, 0.11, 0.022, 0, h - 0.16, -d * 0.33, darkMetal);
    rbox(ctx, w * 0.46, 0.13, 0.046, 0.022, 3, 0, h - 0.07, -d * 0.31, meshMat, 0.12, 0, 0);
    return;
  }

  if (variant === 'folding_wood') {
    const bodyWood = woodPrimary(ctx);
    const seatH = 0.43;
    // X-frame legs on both sides
    for (const sx of [-1, 1]) {
      const lx = sx * (w / 2 - 0.02);
      addRod(ctx, lx, h - 0.02, -d * 0.44, lx, 0, d * 0.4, 0.014, 0.014, bodyWood, 8);
      addRod(ctx, lx, seatH, d * 0.42, lx, 0, -d * 0.36, 0.014, 0.014, bodyWood, 8);
    }
    // Slatted seat
    for (let i = 0; i < 4; i++) {
      const z = -d * 0.18 + i * (d * 0.14);
      ctx.addBox(w - 0.04, 0.02, 0.045, 0, seatH, z, bodyWood);
    }
    // 2 backrest slats
    ctx.addBox(w - 0.02, 0.085, 0.02, 0, h - 0.06, -d * 0.42, bodyWood, -0.18, 0, 0);
    ctx.addBox(w - 0.02, 0.065, 0.02, 0, h - 0.18, -d * 0.39, bodyWood, -0.18, 0, 0);
    return;
  }

  if (variant === 'rattan_accent') {
    const frameWood = woodPrimary(ctx);
    const cushMat = ctx.mkPbr('fabric', '#ebe5db', { roughness: 0.9, metalness: 0 });
    const seatH = 0.4;
    // Frame legs & curved armrests
    for (const sx of [-1, 1]) {
      const lx = sx * (w / 2 - 0.035);
      addRod(ctx, lx, seatH + 0.18, d * 0.36, lx, 0, d * 0.4, 0.02, 0.016, frameWood, 10);
      addRod(ctx, lx, h - 0.06, -d * 0.38, lx, 0, -d * 0.44, 0.02, 0.016, frameWood, 10);
      // Curved wood arm
      addTube(ctx, [
        [lx, seatH + 0.18, d * 0.36],
        [lx, seatH + 0.21, 0],
        [lx, seatH + 0.19, -d * 0.36],
      ], 0.02, 12, 8, frameWood);
    }
    // Seat frame + cushion
    rbox(ctx, w - 0.06, 0.05, d * 0.78, 0.012, 2, 0, seatH - 0.05, 0.01, frameWood);
    rbox(ctx, w - 0.1, 0.11, d * 0.74, 0.038, 3, 0, seatH + 0.03, 0.02, cushMat);
    // Cane backrest framed in wood
    rbox(ctx, w - 0.08, h - seatH - 0.06, 0.04, 0.02, 2, 0, seatH + (h - seatH) * 0.52, -d * 0.36, frameWood, -0.18, 0, 0);
    rbox(ctx, w - 0.16, h - seatH - 0.16, 0.022, 0.01, 2, 0, seatH + (h - seatH) * 0.52, -d * 0.348, caneMat, -0.18, 0, 0);
    return;
  }

  if (variant === 'dining_cane') {
    const frameWood = woodPrimary(ctx);
    const seatH = 0.45;
    addSplayedWoodLegs(ctx, w * 0.76, d * 0.72, seatH - 0.02, 0.018, 0.013, frameWood, 0.03);
    ctx.addCyl(w * 0.44, w * 0.44, 0.036, 22, 0, seatH, 0.02, frameWood);
    ctx.addCyl(w * 0.39, w * 0.39, 0.012, 20, 0, seatH + 0.018, 0.02, caneMat);
    // Bentwood uprights + oval cane backrest
    for (const sx of [-1, 1]) {
      addRod(ctx, sx * w * 0.32, seatH, -d * 0.3, sx * w * 0.34, h - 0.16, -d * 0.38, 0.016, 0.016, frameWood, 8);
    }
    ctx.addTorus(w * 0.32, 0.019, 10, 26, 0, h - 0.18, -d * 0.39, frameWood, -0.12, 0, 0);
    ctx.addCyl(w * 0.3, w * 0.3, 0.012, 22, 0, h - 0.18, -d * 0.39, caneMat, Math.PI / 2 - 0.12, 0, 0);
    return;
  }

  if (variant === 'dining_upholst') {
    const seatH = 0.46;
    const velvet = fabricPrimary(ctx);
    addSplayedWoodLegs(ctx, w * 0.74, d * 0.7, seatH - 0.03, 0.015, 0.01, darkMetal, 0.04);
    // Plush ribbed shell
    rbox(ctx, w * 0.92, 0.08, d * 0.84, 0.034, 3, 0, seatH, 0.02, velvet);
    // Curved channel-tufted backrest segments
    const segs = 5;
    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1) - 0.5;
      const angle = t * 0.9;
      const bx = Math.sin(angle) * w * 0.42;
      const bz = -d * 0.36 + (1 - Math.cos(angle)) * 0.24;
      rbox(ctx, w * 0.2, h - seatH, 0.072, 0.034, 3, bx, seatH + (h - seatH) / 2, bz, velvet, -0.12, -angle, 0);
    }
    return;
  }

  if (variant === 'hammock_stand') {
    const baseR = Math.min(w, d) * 0.45;
    const metal = darkMetal;
    const cushMat = fabricPrimary(ctx);
    // Heavy circular base ring
    ctx.addTorus(baseR, 0.022, 10, 32, 0, 0.022, 0, metal, Math.PI / 2, 0, 0);
    ctx.addBox(baseR * 1.9, 0.026, 0.04, 0, 0.022, -baseR * 0.1, metal);
    // Curved C-arc stand tube
    addTube(ctx, [
      [0, 0.03, -baseR * 0.72],
      [0, h * 0.32, -baseR * 1.05],
      [0, h * 0.74, -baseR * 0.9],
      [0, h * 0.96, -baseR * 0.26],
      [0, h - 0.02, 0.04],
    ], 0.024, 24, 10, metal);
    // Suspension chain
    addRod(ctx, 0, h - 0.02, 0.04, 0, h * 0.74, 0.04, 0.008, 0.008, chromeMat, 6);
    // Woven egg-basket pod
    const podY = h * 0.47;
    const podW = w * 0.4;
    const podH = h * 0.3;
    ctx.addTorus(podW * 0.9, 0.022, 10, 28, 0, podY, 0.08, caneMat, 0.18, 0, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      addTube(ctx, [
        [Math.cos(a) * podW * 0.88, podY + Math.sin(a) * podH * 0.9, 0.08],
        [Math.cos(a) * podW * 0.55, podY + Math.sin(a) * podH * 0.55, -0.18],
        [0, podY - 0.02, -0.34],
      ], 0.011, 10, 6, caneMat);
    }
    // Plush egg-pod bottom & back cushion
    ctx.addSphere(podW * 0.78, 16, 0, podY - podH * 0.52, -0.02, cushMat, 1, 0.45, 0.95);
    ctx.addSphere(podW * 0.68, 16, 0, podY + 0.02, -0.14, cushMat, 0.95, 1.05, 0.45);
    return;
  }
}

// ===========================================================================
// 4. buildTable
// ===========================================================================
function buildTable(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'desk_compact';
  const woodMat = mats.warmWood;
  const darkMetal = mats.darkMetal;
  const chromeMat = mats.chromeMat;
  const glassMat = mats.glassMat;
  const goldMat = mats.goldMat;

  if (variant === 'desk_wall_fold' || variant === 'dining_wall_drop') {
    // Wall placement: back flush at z = 0, extends 0..d, vertical span -h/2..h/2
    const topThick = 0.03;
    const topMat = woodPrimary(ctx);
    ctx.addBox(w, 0.04, 0.022, 0, h / 2 - 0.02, 0.011, darkMetal);
    rbox(ctx, w, topThick, d - 0.015, 0.008, 2, 0, h / 2 - topThick / 2, d / 2 + 0.005, topMat);
    // 2 articulated triangular wall brackets underneath
    for (const sx of [-1, 1]) {
      const bx = sx * (w * 0.36);
      ctx.addBox(0.024, h - topThick, 0.02, bx, -topThick / 2, 0.012, darkMetal);
      addRod(ctx, bx, -h / 2 + 0.014, 0.02, bx, h / 2 - topThick, d * 0.72, 0.009, 0.009, darkMetal, 8);
      ctx.addBox(0.022, 0.02, d * 0.72, bx, h / 2 - topThick - 0.01, d * 0.36, darkMetal);
    }
    return;
  }

  if (variant === 'tray_bed') {
    const topThick = 0.022;
    const topMat = woodPrimary(ctx);
    // Folding metal U-legs
    for (const sx of [-1, 1]) {
      const lx = sx * (w * 0.44);
      addRod(ctx, lx, h - topThick, -d * 0.34, lx + sx * 0.02, 0.008, -d * 0.38, 0.007, 0.007, darkMetal, 8);
      addRod(ctx, lx, h - topThick, d * 0.34, lx + sx * 0.02, 0.008, d * 0.38, 0.007, 0.007, darkMetal, 8);
      addRod(ctx, lx + sx * 0.02, 0.008, -d * 0.38, lx + sx * 0.02, 0.008, d * 0.38, 0.007, 0.007, darkMetal, 8);
    }
    rbox(ctx, w, topThick, d, 0.01, 2, 0, h - topThick / 2, 0, topMat);
    // Tablet groove slot near back
    ctx.addBox(w * 0.56, 0.008, 0.016, -w * 0.1, h - 0.002, -d * 0.34, mkMat('#5a432d', 0.9, 0, false));
    // Cup recess ring
    ctx.addTorus(0.036, 0.004, 6, 18, w * 0.32, h + 0.001, -d * 0.22, mkMat('#8a6b48', 0.85, 0, false), Math.PI / 2, 0, 0);
    return;
  }

  if (variant === 'divider_screen') {
    const panelMat = woodPrimary(ctx);
    const cane = addCaneMat(ctx);
    const pw = w / 2.8;
    const angles = [0.34, -0.34, 0.34];
    const xs = [-pw * 0.91, 0, pw * 0.91];
    xs.forEach((px, idx) => {
      const ang = angles[idx];
      const pz = idx === 1 ? -0.04 : 0.04;
      const g = new ctx.THREE.Group();
      g.position.set(px, 0, pz);
      g.rotation.y = ang;
      // Frame stiles & rails
      for (const sx of [-1, 1]) {
        const s = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(0.032, h, 0.028), panelMat);
        s.position.set(sx * (pw / 2 - 0.016), h / 2, 0);
        s.castShadow = s.receiveShadow = true;
        g.add(s);
      }
      for (const ry of [0.04, h * 0.34, h - 0.02]) {
        const r = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(pw, 0.038, 0.028), panelMat);
        r.position.set(0, ry, 0);
        r.castShadow = r.receiveShadow = true;
        g.add(r);
      }
      // Cane lower inset
      const lower = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(pw - 0.06, h * 0.28, 0.012), cane);
      lower.position.set(0, h * 0.19, 0);
      g.add(lower);
      // Vertical slats upper section
      const slatCount = 6;
      for (let i = 0; i < slatCount; i++) {
        const sx = -pw / 2 + 0.06 + i * ((pw - 0.12) / (slatCount - 1));
        const slat = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(0.024, h * 0.62, 0.016), panelMat);
        slat.position.set(sx, h * 0.66, 0);
        slat.castShadow = slat.receiveShadow = true;
        g.add(slat);
      }
      ctx.group.add(g);
    });
    return;
  }

  if (variant === 'ladder_blanket') {
    const railMat = woodPrimary(ctx);
    const tilt = -0.14;
    const railH = h / Math.cos(tilt);
    for (const sx of [-1, 1]) {
      ctx.addCyl(0.018, 0.018, railH, 10, sx * (w / 2 - 0.02), h / 2, 0, railMat, tilt, 0, 0);
    }
    const rungs = 5;
    for (let i = 0; i < rungs; i++) {
      const y = 0.28 + i * ((h - 0.42) / (rungs - 1));
      const z = (y - h / 2) * Math.tan(tilt);
      ctx.addCyl(0.013, 0.013, w - 0.03, 10, 0, y, z, railMat, 0, 0, Math.PI / 2);
    }
    // Draped folded blanket over rung 3
    const by = 0.28 + 2 * ((h - 0.42) / (rungs - 1));
    const bz = (by - h / 2) * Math.tan(tilt);
    const blanket = ctx.mkPbr('fabric', '#e8dfd2', { roughness: 0.94, metalness: 0 });
    rbox(ctx, w * 0.68, 0.04, 0.07, 0.018, 2, 0, by + 0.01, bz, blanket);
    rbox(ctx, w * 0.66, 0.36, 0.028, 0.012, 2, 0, by - 0.16, bz + 0.03, blanket);
    rbox(ctx, w * 0.64, 0.32, 0.026, 0.012, 2, 0, by - 0.15, bz - 0.03, blanket);
    return;
  }

  if (variant === 'desk_compact' || variant === 'vanity_scandi') {
    const bodyMat = woodPrimary(ctx);
    const isVanity = variant === 'vanity_scandi';
    const surfaceY = isVanity ? 0.75 : h;
    const drawerBoxH = 0.11;
    const topThick = 0.026;
    const legH = surfaceY - drawerBoxH - topThick;
    addSplayedWoodLegs(ctx, w - 0.12, d - 0.1, legH, 0.022, 0.014, woodMat, 0.03);
    rbox(ctx, w - 0.02, drawerBoxH, d - 0.02, 0.012, 2, 0, legH + drawerBoxH / 2, 0, bodyMat);
    const dw = (w - 0.05) / 2;
    for (const sx of [-1, 1]) {
      rbox(ctx, dw, drawerBoxH - 0.02, 0.016, 0.006, 2, sx * (dw / 2 + 0.006), legH + drawerBoxH / 2, d / 2 - 0.008, bodyMat);
      ctx.addCyl(0.012, 0.012, 0.02, 10, sx * (dw / 2 + 0.006), legH + drawerBoxH / 2, d / 2 + 0.008, goldMat, Math.PI / 2, 0, 0);
    }
    rbox(ctx, w, topThick, d, 0.012, 2, 0, surfaceY - topThick / 2, 0, bodyMat);
    if (isVanity) {
      // Oval mirror resting on top back
      const mH = h - surfaceY;
      const mY = surfaceY + mH * 0.5;
      const mZ = -d * 0.24;
      ctx.addCyl(0.14, 0.15, 0.018, 16, 0, surfaceY + 0.009, mZ, woodMat);
      ctx.addBox(0.024, mH * 0.55, 0.024, -0.14, surfaceY + mH * 0.28, mZ, woodMat);
      ctx.addBox(0.024, mH * 0.55, 0.024, 0.14, surfaceY + mH * 0.28, mZ, woodMat);
      const ovalFrame = new ctx.THREE.TorusGeometry(0.19, 0.016, 10, 28);
      ovalFrame.scale(0.84, 1.24, 1);
      addMesh(ctx, ovalFrame, woodMat, 0, mY + 0.02, mZ, -0.06, 0, 0);
      const ovalGlass = new ctx.THREE.CylinderGeometry(0.185, 0.185, 0.012, 26);
      ovalGlass.scale(0.82, 1, 1.22);
      addMesh(ctx, ovalGlass, addMirrorMat(ctx), 0, mY + 0.02, mZ, Math.PI / 2 - 0.06, 0, 0);
    }
    return;
  }

  if (variant === 'desk_l') {
    const topThick = 0.032;
    const legH = h - topThick;
    const mainD = 0.52;
    const mainZ = -d / 2 + mainD / 2;
    const sideW = 0.48;
    const sideX = w / 2 - sideW / 2;
    const topMat = woodPrimary(ctx);
    // Main + return L-tops
    rbox(ctx, w, topThick, mainD, 0.01, 2, 0, h - topThick / 2, mainZ, topMat);
    rbox(ctx, sideW, topThick, d - mainD + 0.04, 0.01, 2, sideX, h - topThick / 2, mainZ + mainD / 2 + (d - mainD) / 2 - 0.02, topMat);
    // Black metal frame legs
    const posts = [
      [-w / 2 + 0.04, -d / 2 + 0.04],
      [-w / 2 + 0.04, mainZ + mainD / 2 - 0.04],
      [w / 2 - 0.04, -d / 2 + 0.04],
      [w / 2 - 0.04, d / 2 - 0.04],
      [sideX - sideW / 2 + 0.04, d / 2 - 0.04],
    ];
    for (const [px, pz] of posts) {
      ctx.addBox(0.034, legH, 0.034, px, legH / 2, pz, darkMetal);
    }
    ctx.addBox(w - 0.08, 0.03, 0.03, 0, legH - 0.018, -d / 2 + 0.04, darkMetal);
    // Lower CPU shelf under left leg
    ctx.addBox(0.24, 0.02, mainD - 0.1, -w / 2 + 0.16, 0.12, mainZ, topMat);
    ctx.addBox(0.024, 0.12, 0.024, -w / 2 + 0.27, 0.06, mainZ + mainD / 2 - 0.06, darkMetal);
    return;
  }

  if (variant === 'desk_standing') {
    const topThick = 0.03;
    const legH = h - topThick;
    const topMat = woodPrimary(ctx);
    rbox(ctx, w, topThick, d, 0.016, 2, 0, h - topThick / 2, 0, topMat);
    // Motorized T-columns
    for (const sx of [-1, 1]) {
      const lx = sx * (w * 0.36);
      rbox(ctx, 0.065, 0.032, d * 0.86, 0.008, 2, lx, 0.016, 0, darkMetal);
      ctx.addBox(0.056, legH * 0.55, 0.075, lx, legH * 0.28, 0, darkMetal);
      ctx.addBox(0.046, legH * 0.48, 0.062, lx, legH * 0.74, 0, chromeMat);
    }
    ctx.addBox(w * 0.74, 0.038, 0.05, 0, h - topThick - 0.024, 0, darkMetal);
    // Digital edge control pad on front right
    rbox(ctx, 0.11, 0.026, 0.05, 0.005, 1, w * 0.34, h - topThick - 0.014, d / 2 - 0.02, darkMetal);
    ctx.addBox(0.04, 0.01, 0.004, w * 0.34, h - topThick - 0.014, d / 2 + 0.006, mkMat('#38bdf8', 0.2, 0.1, false));
    return;
  }

  if (variant === 'desk_gamer') {
    const topThick = 0.034;
    const topMat = ctx.mkMat(ctx.colorHex, 0.42, 0.22, true);
    const ledMat = new ctx.THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.2, roughness: 0.2 });
    // Carbon top + side RGB LED strips
    rbox(ctx, w, topThick, d, 0.012, 2, 0, h - topThick / 2, 0, topMat);
    for (const sx of [-1, 1]) {
      ctx.addBox(0.012, 0.016, d * 0.88, sx * (w / 2 + 0.003), h - topThick / 2, 0, ledMat);
      // Z-shaped legs
      const lx = sx * (w * 0.42);
      rbox(ctx, 0.05, 0.03, d * 0.82, 0.008, 2, lx, 0.015, 0, darkMetal);
      addRod(ctx, lx, 0.03, -d * 0.32, lx, h - topThick, d * 0.24, 0.022, 0.022, darkMetal, 6);
      ctx.addBox(0.048, 0.034, d * 0.72, lx, h - topThick - 0.02, 0, darkMetal);
    }
    ctx.addBox(w * 0.84, 0.036, 0.04, 0, h - topThick - 0.03, -d * 0.12, darkMetal);
    // Cup holder (+X) & headset hook (-X)
    ctx.addTorus(0.042, 0.008, 8, 16, w / 2 + 0.03, h - topThick, d * 0.26, darkMetal, Math.PI / 2, 0, 0);
    ctx.addBox(0.06, 0.012, 0.022, -w / 2 - 0.025, h - topThick - 0.01, d * 0.22, darkMetal);
    ctx.addBox(0.012, 0.04, 0.022, -w / 2 - 0.05, h - topThick - 0.03, d * 0.22, darkMetal);
    if (!ctx.forPreview) {
      ctx.addPointLight(0x06b6d4, 0.35, 1.8, 2, 0, h - 0.06, 0);
    }
    return;
  }

  if (variant === 'desk_trestle_glass') {
    const topThick = 0.016;
    const legH = h - topThick;
    const tMat = woodPrimary(ctx);
    for (const sx of [-1, 1]) {
      const tx = sx * (w * 0.36);
      addRod(ctx, tx, legH, 0, tx, 0, -d * 0.38, 0.02, 0.02, tMat, 8);
      addRod(ctx, tx, legH, 0, tx, 0, d * 0.38, 0.02, 0.02, tMat, 8);
      addRod(ctx, tx, legH, -d * 0.34, tx, legH, d * 0.34, 0.02, 0.02, tMat, 8);
      addRod(ctx, tx, legH * 0.35, -d * 0.25, tx, legH * 0.35, d * 0.25, 0.016, 0.016, tMat, 8);
    }
    rbox(ctx, w, topThick, d, 0.006, 2, 0, h - topThick / 2, 0, glassMat);
    return;
  }

  if (variant === 'vanity_hollywood') {
    const surfaceY = 0.76;
    const drawerH = 0.14;
    const legH = surfaceY - drawerH - 0.026;
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.45, 0.05, true);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(0.04, legH, 0.04, sx * (w / 2 - 0.05), legH / 2, sz * (d / 2 - 0.05), bodyMat);
      }
    }
    rbox(ctx, w - 0.02, drawerH, d - 0.02, 0.01, 2, 0, legH + drawerH / 2, 0, bodyMat);
    // 3 drawer fronts
    const dw = (w - 0.06) / 3;
    for (let i = -1; i <= 1; i++) {
      rbox(ctx, dw, drawerH - 0.02, 0.014, 0.005, 1, i * (dw + 0.012), legH + drawerH / 2, d / 2 - 0.006, bodyMat);
      ctx.addSphere(0.012, 8, i * (dw + 0.012), legH + drawerH / 2, d / 2 + 0.01, goldMat);
    }
    rbox(ctx, w, 0.026, d, 0.01, 2, 0, surfaceY - 0.013, 0, bodyMat);
    // Framed mirror + 9 LED bulbs
    const mH = h - surfaceY;
    const mW = w * 0.78;
    const mZ = -d / 2 + 0.05;
    rbox(ctx, mW, mH, 0.036, 0.012, 2, 0, surfaceY + mH / 2, mZ, bodyMat);
    ctx.addBox(mW - 0.14, mH - 0.14, 0.01, 0, surfaceY + mH / 2, mZ + 0.018, addMirrorMat(ctx));
    const bulbMat = new ctx.THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffd28a, emissiveIntensity: 2.0, roughness: 0.15 });
    const bulbs = [
      [-mW / 2 + 0.035, surfaceY + 0.1],
      [-mW / 2 + 0.035, surfaceY + mH * 0.5],
      [-mW / 2 + 0.035, h - 0.08],
      [-mW * 0.18, h - 0.035],
      [0, h - 0.035],
      [mW * 0.18, h - 0.035],
      [mW / 2 - 0.035, h - 0.08],
      [mW / 2 - 0.035, surfaceY + mH * 0.5],
      [mW / 2 - 0.035, surfaceY + 0.1],
    ];
    for (const [bx, by] of bulbs) {
      ctx.addSphere(0.02, 10, bx, by, mZ + 0.026, bulbMat);
    }
    if (!ctx.forPreview) {
      ctx.addPointLight(0xffdca0, 0.45, 2.0, 2, 0, surfaceY + mH * 0.6, mZ + 0.2);
    }
    return;
  }

  if (variant === 'vanity_corner') {
    const surfaceY = 0.76;
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.48, 0.05, true);
    const shape = new ctx.THREE.Shape();
    shape.moveTo(-w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2);
    shape.lineTo(-w / 2, d / 2);
    shape.closePath();
    const topGeo = new ctx.THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
    addMesh(ctx, topGeo, bodyMat, 0, surfaceY, 0, Math.PI / 2, 0, 0);
    // 3 corner legs
    for (const [lx, lz] of [[-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.12, -d / 2 + 0.06], [-w / 2 + 0.06, d / 2 - 0.12]]) {
      ctx.addCyl(0.022, 0.015, surfaceY - 0.02, 10, lx, (surfaceY - 0.02) / 2, lz, bodyMat);
    }
    // Single diagonal drawer
    rbox(ctx, w * 0.48, 0.11, 0.18, 0.01, 2, -0.06, surfaceY - 0.085, -0.06, bodyMat, 0, Math.PI / 4, 0);
    ctx.addSphere(0.012, 8, 0.01, surfaceY - 0.085, 0.01, goldMat);
    // Triptych angled mirror facing +X/+Z diagonal
    const mH = h - surfaceY;
    const mY = surfaceY + mH / 2;
    const grp = new ctx.THREE.Group();
    grp.position.set(-w * 0.16, mY, -d * 0.16);
    grp.rotation.y = Math.PI / 4;
    const makePanel = (pw, px, ang) => {
      const pg = new ctx.THREE.Group();
      pg.position.set(px, 0, 0);
      pg.rotation.y = ang;
      const fr = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(pw, mH * 0.94, 0.024), bodyMat);
      fr.castShadow = fr.receiveShadow = true;
      pg.add(fr);
      const gl = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(pw - 0.04, mH * 0.86, 0.008), addMirrorMat(ctx));
      gl.position.z = 0.012;
      pg.add(gl);
      grp.add(pg);
    };
    makePanel(0.32, 0, 0);
    makePanel(0.18, -0.22, 0.48);
    makePanel(0.18, 0.22, -0.48);
    ctx.group.add(grp);
    return;
  }

  if (variant === 'side_wire') {
    const r = Math.min(w, d) / 2;
    const wireMat = metalPrimary(ctx);
    ctx.addTorus(r * 0.68, 0.008, 8, 24, 0, 0.008, 0, wireMat, Math.PI / 2, 0, 0);
    ctx.addTorus(r * 0.94, 0.008, 8, 24, 0, h - 0.032, 0, wireMat, Math.PI / 2, 0, 0);
    const rods = 14;
    for (let i = 0; i < rods; i++) {
      const a = (i / rods) * Math.PI * 2;
      addRod(ctx, Math.cos(a) * r * 0.68, 0.008, Math.sin(a) * r * 0.68, Math.cos(a) * r * 0.94, h - 0.032, Math.sin(a) * r * 0.94, 0.005, 0.005, wireMat, 6);
    }
    ctx.addCyl(r, r * 0.98, 0.028, 26, 0, h - 0.014, 0, woodMat);
    return;
  }

  if (variant === 'side_c') {
    const topMat = woodPrimary(ctx);
    ctx.addBox(w - 0.02, 0.014, d - 0.02, 0, 0.007, 0, darkMetal);
    ctx.addBox(0.024, h - 0.03, 0.04, -w / 2 + 0.022, h / 2, 0, darkMetal);
    ctx.addBox(0.024, 0.022, d * 0.84, -w / 2 + 0.022, h - 0.036, 0, darkMetal);
    rbox(ctx, w, 0.028, d, 0.01, 2, 0, h - 0.014, 0, topMat);
    return;
  }

  if (variant === 'side_tripod') {
    const r = Math.min(w, d) / 2;
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.48, 0.06, true);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      addRod(ctx, Math.cos(a) * r * 0.42, h - 0.03, Math.sin(a) * r * 0.42, Math.cos(a) * r * 0.86, 0, Math.sin(a) * r * 0.86, 0.018, 0.012, woodMat, 10);
    }
    ctx.addCyl(r * 0.98, r * 0.96, 0.026, 26, 0, h - 0.028, 0, bodyMat);
    ctx.addTorus(r * 0.96, 0.012, 8, 28, 0, h - 0.012, 0, bodyMat, Math.PI / 2, 0, 0);
    return;
  }

  if (variant === 'coffee_round') {
    const r = Math.min(w, d) / 2;
    const topThick = 0.036;
    const topMat = woodPrimary(ctx);
    ctx.addCyl(r, r * 0.97, topThick, 30, 0, h - topThick / 2, 0, topMat);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.addCyl(0.036, 0.032, h - topThick, 14, Math.cos(a) * r * 0.56, (h - topThick) / 2, Math.sin(a) * r * 0.56, topMat);
    }
    return;
  }

  if (variant === 'coffee_duo') {
    const r1 = d * 0.48;
    const r2 = d * 0.36;
    const h1 = h;
    const h2 = h * 0.8;
    const top1Mat = ctx.mkMat(ctx.colorHex, 0.45, 0.05, true);
    // Larger table (-X)
    const x1 = -w * 0.16;
    const z1 = -d * 0.04;
    ctx.addCyl(r1, r1, 0.026, 26, x1, h1 - 0.013, z1, top1Mat);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addRod(ctx, x1 + Math.cos(a) * r1 * 0.68, h1 - 0.026, z1 + Math.sin(a) * r1 * 0.68, x1 + Math.cos(a) * r1 * 0.74, 0, z1 + Math.sin(a) * r1 * 0.74, 0.01, 0.008, darkMetal, 8);
    }
    // Smaller overlapping table (+X)
    const x2 = w * 0.24;
    const z2 = d * 0.1;
    ctx.addCyl(r2, r2, 0.024, 24, x2, h2 - 0.012, z2, woodMat);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      addRod(ctx, x2 + Math.cos(a) * r2 * 0.66, h2 - 0.024, z2 + Math.sin(a) * r2 * 0.66, x2 + Math.cos(a) * r2 * 0.72, 0, z2 + Math.sin(a) * r2 * 0.72, 0.01, 0.008, goldMat, 8);
    }
    return;
  }

  if (variant === 'coffee_glass') {
    const fMat = metalPrimary(ctx);
    const bar = 0.018;
    const hx = w / 2 - bar / 2;
    const hz = d / 2 - bar / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(bar, h, bar, sx * hx, h / 2, sz * hz, fMat);
      }
    }
    for (const ry of [bar / 2, h - bar / 2]) {
      ctx.addBox(w, bar, bar, 0, ry, -hz, fMat);
      ctx.addBox(w, bar, bar, 0, ry, hz, fMat);
      ctx.addBox(bar, bar, d, -hx, ry, 0, fMat);
      ctx.addBox(bar, bar, d, hx, ry, 0, fMat);
    }
    rbox(ctx, w - 0.024, 0.014, d - 0.024, 0.004, 1, 0, h - 0.008, 0, glassMat);
    return;
  }

  if (variant === 'console_hall') {
    const topThick = 0.028;
    const legH = h - topThick;
    const bar = 0.022;
    const hx = w / 2 - bar / 2;
    const hz = d / 2 - bar / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(bar, legH, bar, sx * hx, legH / 2, sz * hz, darkMetal);
      }
      ctx.addBox(bar, bar, d, sx * hx, 0.18, 0, darkMetal);
    }
    ctx.addBox(w, bar, bar, 0, 0.18, -hz, darkMetal);
    ctx.addBox(w, bar, bar, 0, 0.18, hz, darkMetal);
    // Lower slatted shelf
    const slats = 4;
    for (let i = 0; i < slats; i++) {
      const sz = -d / 2 + 0.04 + i * ((d - 0.08) / (slats - 1));
      ctx.addBox(w - 0.04, 0.016, 0.036, 0, 0.196, sz, woodPrimary(ctx));
    }
    rbox(ctx, w, topThick, d, 0.008, 2, 0, h - topThick / 2, 0, woodPrimary(ctx));
    return;
  }

  if (variant === 'utility_cart') {
    const frameMat = ctx.mkMat(ctx.colorHex, 0.4, 0.25, true);
    const casterR = 0.024;
    const baseY = casterR * 2 + 0.02;
    const hx = w / 2 - 0.014;
    const hz = d / 2 - 0.014;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCaster(ctx, sx * (hx - 0.02), sz * (hz - 0.02), casterR);
      }
      // Arched side handle tube
      addTube(ctx, [
        [sx * hx, baseY, -hz + 0.02],
        [sx * hx, h - 0.05, -hz + 0.02],
        [sx * hx, h, -hz * 0.5],
        [sx * hx, h, hz * 0.5],
        [sx * hx, h - 0.05, hz - 0.02],
        [sx * hx, baseY, hz - 0.02],
      ], 0.01, 20, 8, frameMat);
    }
    // 3 rimmed trays
    for (let i = 0; i < 3; i++) {
      const ty = baseY + 0.04 + i * ((h - baseY - 0.22) / 2);
      const trayH = 0.07;
      ctx.addBox(w - 0.03, 0.012, d - 0.02, 0, ty, 0, frameMat);
      for (const sz of [-1, 1]) {
        ctx.addBox(w - 0.03, trayH, 0.012, 0, ty + trayH / 2, sz * (d / 2 - 0.014), frameMat);
      }
      for (const sx of [-1, 1]) {
        ctx.addBox(0.012, trayH, d - 0.02, sx * (w / 2 - 0.02), ty + trayH / 2, 0, frameMat);
      }
    }
    return;
  }

  if (variant === 'dining_round') {
    const r = Math.min(w, d) / 2;
    const topThick = 0.032;
    const topMat = ctx.mkMat(ctx.colorHex, 0.35, 0.08, true);
    // Tulip cone pedestal
    ctx.addCyl(0.055, r * 0.56, 0.06, 26, 0, 0.03, 0, topMat);
    ctx.addCyl(0.06, 0.14, h * 0.55, 22, 0, h * 0.32, 0, topMat);
    ctx.addCyl(0.18, 0.055, h * 0.42, 22, 0, h * 0.78, 0, topMat);
    ctx.addCyl(r, r * 0.96, topThick, 32, 0, h - topThick / 2, 0, topMat);
    return;
  }

  if (variant === 'dining_sq' || variant === 'dining_rect') {
    const topThick = 0.038;
    const legH = h - topThick;
    const topMat = woodPrimary(ctx);
    const legMat = variant === 'dining_rect' ? darkMetal : topMat;
    addSplayedWoodLegs(ctx, w - 0.14, d - 0.14, legH, 0.028, 0.018, legMat, 0.035);
    ctx.addBox(w - 0.16, 0.055, d - 0.16, 0, legH - 0.028, 0, topMat);
    rbox(ctx, w, topThick, d, 0.012, 2, 0, h - topThick / 2, 0, topMat);
    return;
  }

  if (variant === 'dining_bistro') {
    const bMat = woodPrimary(ctx);
    const legH = h - 0.026;
    for (const sx of [-1, 1]) {
      const lx = sx * (w * 0.4);
      addRod(ctx, lx, legH, -d * 0.34, lx, 0, d * 0.36, 0.016, 0.016, bMat, 8);
      addRod(ctx, lx, legH, d * 0.34, lx, 0, -d * 0.36, 0.016, 0.016, bMat, 8);
    }
    ctx.addCyl(0.013, 0.013, w * 0.82, 10, 0, legH * 0.5, 0, bMat, 0, 0, Math.PI / 2);
    // Slatted folding top
    const slats = 7;
    for (let i = 0; i < slats; i++) {
      const z = -d / 2 + 0.04 + i * ((d - 0.08) / (slats - 1));
      rbox(ctx, w, 0.024, 0.068, 0.005, 1, 0, h - 0.012, z, bMat);
    }
    return;
  }
}

// ===========================================================================
// 5. buildCabinet
// ===========================================================================
function buildCabinet(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'dresser_6';
  const woodMat = mats.warmWood;
  const darkMetal = mats.darkMetal;
  const chromeMat = mats.chromeMat;
  const goldMat = mats.goldMat;
  const caneMat = addCaneMat(ctx);
  const stoneMat = ctx.mkMat('#e6e3dd', 0.42, 0.04, false);

  if (variant === 'nightstand_floating') {
    // Wall placement: back flush at z = 0, extends 0..d, vertical -h/2..h/2
    const bodyMat = woodPrimary(ctx);
    const thick = 0.02;
    ctx.addBox(w, h, thick, 0, 0, thick / 2, bodyMat);
    ctx.addBox(w, thick, d, 0, h / 2 - thick / 2, d / 2, bodyMat);
    ctx.addBox(w, thick, d, 0, -h / 2 + thick / 2, d / 2, bodyMat);
    for (const sx of [-1, 1]) {
      ctx.addBox(thick, h, d, sx * (w / 2 - thick / 2), 0, d / 2, bodyMat);
    }
    // Mid divider: upper open cubby, lower drawer
    ctx.addBox(w - thick * 2, thick, d - 0.01, 0, 0.01, d / 2, bodyMat);
    rbox(ctx, w - thick * 2 - 0.006, h / 2 - thick * 1.1, 0.018, 0.005, 1, 0, -h / 4, d - 0.009, bodyMat);
    // Recessed cove pull groove
    ctx.addBox(w * 0.4, 0.012, 0.01, 0, -0.02, d - 0.003, mkMat('#5a422b', 0.9, 0, false));
    return;
  }

  if (variant === 'kitchen_upper_2d' || variant === 'kitchen_upper_glass') {
    // Wall placement: back flush at z = 0, extends 0..d, vertical -h/2..h/2
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.42, variant === 'kitchen_upper_glass' ? 0.35 : 0.06, true);
    ctx.addBox(w, h, d - 0.02, 0, 0, (d - 0.02) / 2, bodyMat);
    if (variant === 'kitchen_upper_glass') {
      const f = 0.036;
      ctx.addBox(w, f, 0.022, 0, h / 2 - f / 2, d - 0.011, bodyMat);
      ctx.addBox(w, f, 0.022, 0, -h / 2 + f / 2, d - 0.011, bodyMat);
      ctx.addBox(f, h, 0.022, -w / 2 + f / 2, 0, d - 0.011, bodyMat);
      ctx.addBox(f, h, 0.022, w / 2 - f / 2, 0, d - 0.011, bodyMat);
      ctx.addBox(w - f * 2, h - f * 2, 0.01, 0, 0, d - 0.014, addDarkGlassMat(ctx));
      ctx.addBox(w - 0.04, 0.016, d - 0.08, 0, 0, d / 2 - 0.02, mkMat('#dcd9d3', 0.65, 0.02, false));
      // Bottom lift bar handle
      ctx.addBox(w * 0.35, 0.012, 0.02, 0, -h / 2 + 0.012, d + 0.008, chromeMat);
    } else {
      const dw = (w - 0.014) / 2;
      for (const sx of [-1, 1]) {
        rbox(ctx, dw, h - 0.014, 0.02, 0.005, 1, sx * (dw / 2 + 0.004), 0, d - 0.01, bodyMat);
        ctx.addBox(0.11, 0.012, 0.022, sx * 0.08, -h / 2 + 0.035, d + 0.009, chromeMat);
      }
    }
    return;
  }

  if (variant === 'nightstand_rustic') {
    const legH = h * 0.32;
    const bodyH = h - legH;
    const bodyMat = woodPrimary(ctx);
    addHairpinLeg(ctx, -w / 2 + 0.05, -d / 2 + 0.05, legH, -1, -1, darkMetal);
    addHairpinLeg(ctx, w / 2 - 0.05, -d / 2 + 0.05, legH, 1, -1, darkMetal);
    addHairpinLeg(ctx, -w / 2 + 0.05, d / 2 - 0.05, legH, -1, 1, darkMetal);
    addHairpinLeg(ctx, w / 2 - 0.05, d / 2 - 0.05, legH, 1, 1, darkMetal);
    // Open cubby + lower drawer carcass
    const thick = 0.024;
    ctx.addBox(w, thick, d, 0, h - thick / 2, 0, bodyMat);
    ctx.addBox(w, thick, d, 0, legH + bodyH * 0.48, 0, bodyMat);
    ctx.addBox(w, bodyH * 0.5, d, 0, legH + bodyH * 0.25, 0, bodyMat);
    for (const sx of [-1, 1]) {
      ctx.addBox(thick, bodyH, d, sx * (w / 2 - thick / 2), legH + bodyH / 2, 0, bodyMat);
    }
    ctx.addBox(w, bodyH, thick, 0, legH + bodyH / 2, -d / 2 + thick / 2, bodyMat);
    rbox(ctx, w - 0.04, bodyH * 0.42, 0.018, 0.006, 1, 0, legH + bodyH * 0.25, d / 2 - 0.004, bodyMat);
    ctx.addBox(0.1, 0.014, 0.02, 0, legH + bodyH * 0.25, d / 2 + 0.012, darkMetal);
    return;
  }

  if (variant === 'nightstand_drum') {
    const r = Math.min(w, d) / 2;
    const bodyMat = woodPrimary(ctx);
    ctx.addCyl(r * 0.94, r * 0.94, h - 0.014, 24, 0, (h - 0.014) / 2, 0, mkMat('#b99f80', 0.85, 0, false));
    // Vertical drum slats around cylinder
    const count = 22;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.addCyl(0.015, 0.015, h - 0.012, 6, Math.cos(a) * r * 0.96, (h - 0.012) / 2, Math.sin(a) * r * 0.96, bodyMat);
    }
    // Smooth recessed top
    ctx.addCyl(r * 0.95, r * 0.95, 0.022, 26, 0, h - 0.011, 0, bodyMat);
    return;
  }

  if (variant === 'chest_vintage') {
    const bodyMat = woodPrimary(ctx);
    const strapMat = mkMat('#3f291c', 0.65, 0.08, false);
    const lidH = h * 0.28;
    const boxH = h - lidH;
    rbox(ctx, w, boxH, d, 0.012, 2, 0, boxH / 2, 0, bodyMat);
    rbox(ctx, w + 0.01, lidH, d + 0.01, 0.028, 3, 0, boxH + lidH / 2, 0, bodyMat);
    // Leather straps & brass clasps
    for (const sx of [-1, 1]) {
      const rx = sx * w * 0.28;
      ctx.addBox(0.036, h + 0.004, d + 0.016, rx, h / 2, 0, strapMat);
      ctx.addBox(0.044, 0.056, 0.016, rx, boxH, d / 2 + 0.012, goldMat);
    }
    // Corner brass plates
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(0.04, 0.04, 0.04, sx * (w / 2 - 0.01), 0.025, sz * (d / 2 - 0.01), goldMat);
      }
    }
    return;
  }

  if (variant === 'hamper_bamboo') {
    const bodyMat = woodPrimary(ctx);
    const slats = 20;
    const coreH = h - 0.04;
    ctx.addBox(w * 0.92, coreH, d * 0.9, 0, coreH / 2, 0, mkMat('#b08f64', 0.85, 0, false));
    for (let i = 0; i < slats; i++) {
      const x = -w / 2 + 0.012 + (i / (slats - 1)) * (w - 0.024);
      ctx.addBox(0.015, coreH, 0.012, x, coreH / 2, d / 2 - 0.006, bodyMat);
      ctx.addBox(0.015, coreH, 0.012, x, coreH / 2, -d / 2 + 0.006, bodyMat);
    }
    // Removable rimmed lid
    rbox(ctx, w, 0.04, d, 0.012, 2, 0, h - 0.02, 0, bodyMat);
    // Side rope handles
    for (const sx of [-1, 1]) {
      ctx.addTorus(0.045, 0.009, 8, 14, sx * (w / 2 + 0.002), h * 0.72, 0, mkMat('#d6c6a8', 0.95, 0, false), 0, Math.PI / 2, 0, Math.PI);
    }
    return;
  }

  if (variant === 'chest_storage') {
    const bodyMat = woodPrimary(ctx);
    const lidH = 0.046;
    const boxH = h - lidH;
    rbox(ctx, w, boxH, d, 0.014, 2, 0, boxH / 2, 0, bodyMat);
    rbox(ctx, w + 0.014, lidH, d + 0.014, 0.012, 2, 0, boxH + lidH / 2, 0, bodyMat);
    // Side recessed grab cutouts
    for (const sx of [-1, 1]) {
      rbox(ctx, 0.012, 0.036, 0.14, 0.012, 1, sx * (w / 2 + 0.001), boxH - 0.075, 0, mkMat('#5a422b', 0.95, 0, false));
    }
    return;
  }

  if (variant === 'stackable_bins') {
    const binMat = ctx.mkMat(ctx.colorHex, 0.56, 0.02, true);
    const lidMat = ctx.mkMat('#d8cfc2', 0.6, 0.02, false);
    const bh = h / 3;
    const rots = [0, 0.06, -0.05];
    for (let i = 0; i < 3; i++) {
      const y = bh * i;
      const g = new ctx.THREE.Group();
      g.position.set(0, y, 0);
      g.rotation.y = rots[i];
      const box = new ctx.THREE.Mesh(new ctx.RoundedBoxGeometry(w - 0.01, bh - 0.022, d - 0.01, 2, 0.012), binMat);
      box.position.y = (bh - 0.022) / 2;
      box.castShadow = box.receiveShadow = true;
      g.add(box);
      const lid = new ctx.THREE.Mesh(new ctx.RoundedBoxGeometry(w + 0.008, 0.026, d + 0.008, 2, 0.008), lidMat);
      lid.position.y = bh - 0.012;
      lid.castShadow = lid.receiveShadow = true;
      g.add(lid);
      const grip = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(0.11, 0.026, 0.012), mkMat('#64605b', 0.85, 0, false));
      grip.position.set(0, bh * 0.62, d / 2 - 0.004);
      g.add(grip);
      ctx.group.add(g);
    }
    return;
  }

  if (variant === 'drawer_cart') {
    const frameMat = ctx.mkMat(ctx.colorHex, 0.42, 0.05, true);
    const frost = addFrostMat(ctx);
    const casterR = 0.02;
    const baseY = casterR * 2 + 0.01;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCaster(ctx, sx * (w / 2 - 0.04), sz * (d / 2 - 0.04), casterR);
        ctx.addBox(0.02, h - baseY, 0.02, sx * (w / 2 - 0.01), baseY + (h - baseY) / 2, sz * (d / 2 - 0.01), frameMat);
      }
    }
    rbox(ctx, w, 0.022, d, 0.006, 1, 0, h - 0.011, 0, frameMat);
    const dh = (h - baseY - 0.036) / 4;
    for (let i = 0; i < 4; i++) {
      const dy = baseY + dh * (i + 0.5);
      rbox(ctx, w - 0.036, dh - 0.016, d - 0.03, 0.008, 2, 0, dy, 0, frost);
      ctx.addBox(0.1, 0.014, 0.016, 0, dy + dh * 0.16, d / 2 - 0.006, frameMat);
    }
    return;
  }

  if (variant === 'wardrobe_3d' || variant === 'wardrobe_4d') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.52, 0.04, true);
    const plinthH = 0.08;
    const bodyH = h - plinthH;
    ctx.addBox(w - 0.03, plinthH, d - 0.04, 0, plinthH / 2, -0.01, mkMat('#9c958b', 0.72, 0.02, false));
    ctx.addBox(w, bodyH, d - 0.022, 0, plinthH + bodyH / 2, -0.011, bodyMat);
    if (variant === 'wardrobe_3d') {
      const doorH = bodyH * 0.76;
      const drawH = bodyH * 0.24;
      const dw = (w - 0.016) / 3;
      for (let i = 0; i < 3; i++) {
        const dx = -w / 2 + 0.004 + dw * (i + 0.5) + i * 0.004;
        rbox(ctx, dw - 0.004, doorH - 0.01, 0.02, 0.005, 1, dx, plinthH + drawH + doorH / 2, d / 2 - 0.01, bodyMat);
        // Long vertical handles
        const hx = dx + (i === 2 ? -dw * 0.34 : dw * 0.34);
        ctx.addBox(0.012, 0.36, 0.024, hx, plinthH + drawH + doorH * 0.42, d / 2 + 0.01, darkMetal);
      }
      // 2 bottom drawers
      const drW = (w - 0.016) / 2;
      for (const sx of [-1, 1]) {
        rbox(ctx, drW - 0.004, drawH - 0.01, 0.02, 0.005, 1, sx * (drW / 2 + 0.002), plinthH + drawH / 2, d / 2 - 0.01, bodyMat);
        ctx.addBox(0.18, 0.012, 0.024, sx * (drW / 2 + 0.002), plinthH + drawH / 2, d / 2 + 0.01, darkMetal);
      }
    } else {
      const dw = (w - 0.02) / 4;
      for (let i = 0; i < 4; i++) {
        const dx = -w / 2 + 0.01 + dw * (i + 0.5);
        rbox(ctx, dw - 0.004, bodyH - 0.012, 0.02, 0.005, 1, dx, plinthH + bodyH / 2, d / 2 - 0.01, bodyMat);
        const hx = dx + (i % 2 === 0 ? dw * 0.36 : -dw * 0.36);
        ctx.addBox(0.018, 0.42, 0.024, hx, plinthH + bodyH * 0.5, d / 2 + 0.01, woodMat);
      }
    }
    return;
  }

  if (variant === 'wardrobe_sliding') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.52, 0.05, true);
    const bodyH = h - 0.06;
    ctx.addBox(w - 0.02, 0.06, d - 0.02, 0, 0.03, 0, bodyMat);
    ctx.addBox(w, bodyH, d - 0.04, 0, 0.06 + bodyH / 2, -0.02, bodyMat);
    // Top & bottom aluminum tracks
    ctx.addBox(w, 0.026, 0.042, 0, h - 0.014, d / 2 - 0.02, chromeMat);
    ctx.addBox(w, 0.026, 0.042, 0, 0.073, d / 2 - 0.02, chromeMat);
    const dw = w / 2 + 0.015;
    // Left matte door (slightly recessed)
    rbox(ctx, dw, bodyH - 0.04, 0.018, 0.005, 1, -w / 4 + 0.005, 0.06 + bodyH / 2, d / 2 - 0.03, bodyMat);
    // Right full-height mirror door (slightly forward)
    rbox(ctx, dw, bodyH - 0.04, 0.02, 0.005, 1, w / 4 - 0.005, 0.06 + bodyH / 2, d / 2 - 0.01, chromeMat);
    ctx.addBox(dw - 0.04, bodyH - 0.08, 0.008, w / 4 - 0.005, 0.06 + bodyH / 2, d / 2 + 0.002, addMirrorMat(ctx));
    return;
  }

  if (variant === 'wardrobe_corner' || variant === 'kitchen_base_corner') {
    const isKitchen = variant === 'kitchen_base_corner';
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.48, 0.04, true);
    const legH = isKitchen ? 0.12 : 0.07;
    const topThick = isKitchen ? 0.036 : 0.0;
    const bodyH = h - legH - topThick;
    // L-shape carcass (pentagon corner cut)
    const cut = isKitchen ? 0.34 : 0.4;
    const shape = new ctx.THREE.Shape();
    shape.moveTo(-w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2 + cut);
    shape.lineTo(-w / 2 + cut, d / 2);
    shape.lineTo(-w / 2, d / 2);
    shape.closePath();
    const bodyGeo = new ctx.THREE.ExtrudeGeometry(shape, { depth: bodyH, bevelEnabled: false });
    addMesh(ctx, bodyGeo, bodyMat, 0, legH + bodyH, 0, Math.PI / 2, 0, 0);
    if (isKitchen) {
      const topGeo = new ctx.THREE.ExtrudeGeometry(shape, { depth: topThick, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 1 });
      addMesh(ctx, topGeo, stoneMat, 0, h, 0, Math.PI / 2, 0, 0);
      for (const [fx, fz] of [[-w / 2 + 0.07, -d / 2 + 0.07], [w / 2 - 0.07, -d / 2 + 0.07], [-w / 2 + 0.07, d / 2 - 0.07], [0.05, 0.05]]) {
        ctx.addCyl(0.024, 0.02, legH, 10, fx, legH / 2, fz, darkMetal);
      }
    } else {
      ctx.addBox(w - 0.08, legH, d * 0.4, 0, legH / 2, -d * 0.25, mkMat('#9c958b', 0.72, 0.02, false));
    }
    // Chamfered diagonal door + handle
    const diagLen = Math.hypot(w - cut, d - cut) * 0.94;
    const midX = cut / 2;
    const midZ = cut / 2;
    rbox(ctx, diagLen, bodyH - 0.02, 0.02, 0.005, 1, midX, legH + bodyH / 2, midZ, bodyMat, 0, Math.PI / 4, 0);
    ctx.addBox(0.014, isKitchen ? 0.18 : 0.34, 0.024, midX + 0.08, legH + bodyH * (isKitchen ? 0.72 : 0.5), midZ + 0.08, chromeMat, 0, Math.PI / 4, 0);
    return;
  }

  if (variant === 'dresser_6' || variant === 'dresser_tall' || variant === 'dresser_3_low' || variant === 'dresser_rattan') {
    const is6 = variant === 'dresser_6';
    const isTall = variant === 'dresser_tall';
    const isLow = variant === 'dresser_3_low';
    const isRattan = variant === 'dresser_rattan';
    const bodyMat = isRattan ? woodPrimary(ctx) : ctx.mkMat(ctx.colorHex, 0.52, 0.04, true);
    const legH = isTall ? 0.07 : 0.16;
    const topThick = is6 ? 0.032 : 0.024;
    const bodyH = h - legH - topThick;
    addSplayedWoodLegs(ctx, w - 0.1, d - 0.08, legH, 0.024, 0.015, isTall ? darkMetal : woodMat, isTall ? 0.01 : 0.028);
    rbox(ctx, w, bodyH, d - 0.02, 0.012, 2, 0, legH + bodyH / 2, -0.01, bodyMat);
    rbox(ctx, w + 0.008, topThick, d + 0.008, 0.01, 2, 0, h - topThick / 2, 0, is6 ? woodMat : bodyMat);

    const cols = is6 ? 2 : 1;
    const rows = is6 ? 3 : isTall ? 5 : isLow ? 3 : 4;
    const cellW = (w - 0.03 - (cols - 1) * 0.012) / cols;
    const cellH = (bodyH - 0.03 - (rows - 1) * 0.012) / rows;
    for (let c = 0; c < cols; c++) {
      const cx = cols === 1 ? 0 : (c === 0 ? -1 : 1) * (cellW / 2 + 0.006);
      for (let r = 0; r < rows; r++) {
        const cy = legH + 0.015 + cellH * (r + 0.5) + r * 0.012;
        rbox(ctx, cellW, cellH, 0.02, isLow ? 0.014 : 0.006, 2, cx, cy, d / 2 - 0.01, bodyMat);
        if (isRattan) {
          ctx.addBox(cellW - 0.06, cellH - 0.05, 0.008, cx, cy, d / 2 - 0.001, caneMat);
          ctx.addSphere(0.014, 10, cx, cy, d / 2 + 0.014, goldMat);
        } else if (isLow) {
          ctx.addBox(0.11, 0.012, 0.014, cx, cy + cellH * 0.25, d / 2 + 0.002, mkMat('#4a5d52', 0.8, 0, false));
        } else {
          ctx.addSphere(0.013, 10, cx, cy, d / 2 + 0.012, isTall ? woodMat : darkMetal);
        }
      }
    }
    return;
  }

  if (variant === 'shoe_tilt') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.48, 0.04, true);
    const plinthH = 0.08;
    const bodyH = h - plinthH;
    ctx.addBox(w - 0.02, plinthH, d - 0.02, 0, plinthH / 2, -0.01, bodyMat);
    ctx.addBox(w, bodyH, d - 0.02, 0, plinthH + bodyH / 2, -0.01, bodyMat);
    const dh = (bodyH - 0.04) / 3;
    for (let i = 0; i < 3; i++) {
      const dy = plinthH + 0.02 + dh * (i + 0.5);
      rbox(ctx, w - 0.02, dh - 0.016, 0.018, 0.005, 1, 0, dy, d / 2 - 0.008, bodyMat);
      ctx.addBox(w * 0.34, 0.014, 0.012, 0, dy + dh * 0.32, d / 2 + 0.002, darkMetal);
    }
    return;
  }

  if (variant === 'tv_rack_slatted') {
    const bodyMat = woodPrimary(ctx);
    const legH = 0.16;
    const topThick = 0.028;
    const bodyH = h - legH - topThick;
    addSplayedWoodLegs(ctx, w - 0.16, d - 0.1, legH, 0.022, 0.014, bodyMat, 0.03);
    rbox(ctx, w, bodyH, d - 0.01, 0.012, 2, 0, legH + bodyH / 2, -0.005, bodyMat);
    rbox(ctx, w + 0.01, topThick, d + 0.01, 0.01, 2, 0, h - topThick / 2, 0, bodyMat);
    // Center open media niche with shelf
    const nicheW = w * 0.32;
    ctx.addBox(nicheW, bodyH - 0.04, 0.03, 0, legH + bodyH / 2, d / 2 - 0.01, mkMat('#3c2d20', 0.9, 0, false));
    ctx.addBox(nicheW - 0.02, 0.018, d - 0.04, 0, legH + bodyH * 0.48, 0, bodyMat);
    // Slatted doors left & right
    for (const sx of [-1, 1]) {
      const xStart = sx * (nicheW / 2 + 0.025);
      const xEnd = sx * (w / 2 - 0.025);
      addSlatsZ(ctx, 9, Math.min(xStart, xEnd), Math.max(xStart, xEnd), legH + bodyH / 2, d / 2 + 0.004, 0.022, bodyH - 0.04, 0.016, bodyMat);
    }
    return;
  }

  if (variant === 'kitchen_island') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.5, 0.04, true);
    const casterR = 0.03;
    const baseY = casterR * 2 + 0.01;
    const topThick = 0.045;
    const bodyH = h - baseY - topThick;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCaster(ctx, sx * (w / 2 - 0.08), sz * (d / 2 - 0.08), casterR);
      }
    }
    ctx.addBox(w - 0.1, bodyH, d - 0.06, 0, baseY + bodyH / 2, 0, bodyMat);
    // Butcher block top
    rbox(ctx, w, topThick, d, 0.012, 2, 0, h - topThick / 2, 0, woodMat);
    // Upper drawer + 2 cabinet doors
    const innerW = w - 0.12;
    rbox(ctx, innerW - 0.02, bodyH * 0.22, 0.018, 0.005, 1, 0, baseY + bodyH * 0.86, d / 2 - 0.026, bodyMat);
    ctx.addBox(0.16, 0.012, 0.022, 0, baseY + bodyH * 0.86, d / 2 - 0.008, chromeMat);
    for (const sx of [-1, 1]) {
      rbox(ctx, innerW / 2 - 0.014, bodyH * 0.68, 0.018, 0.005, 1, sx * (innerW / 4), baseY + bodyH * 0.38, d / 2 - 0.026, bodyMat);
      ctx.addBox(0.012, 0.16, 0.022, sx * 0.05, baseY + bodyH * 0.48, d / 2 - 0.008, chromeMat);
    }
    // Side towel bar
    const tx = -w / 2 + 0.012;
    ctx.addCyl(0.01, 0.01, d * 0.68, 10, tx, h - 0.14, 0, chromeMat, Math.PI / 2, 0, 0);
    for (const sz of [-1, 1]) {
      ctx.addBox(0.045, 0.016, 0.016, tx + 0.022, h - 0.14, sz * d * 0.32, chromeMat);
    }
    return;
  }

  if (variant === 'kitchen_base_2d' || variant === 'kitchen_base_3d') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.46, 0.05, true);
    const legH = 0.12;
    const topThick = 0.036;
    const bodyH = h - legH - topThick;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.024, 0.02, legH, 10, sx * (w / 2 - 0.07), legH / 2, sz * (d / 2 - 0.07), darkMetal);
      }
    }
    ctx.addBox(w, bodyH, d - 0.022, 0, legH + bodyH / 2, -0.011, bodyMat);
    rbox(ctx, w + 0.006, topThick, d + 0.01, 0.006, 1, 0, h - topThick / 2, 0, stoneMat);
    if (variant === 'kitchen_base_2d') {
      const dw = (w - 0.016) / 2;
      for (const sx of [-1, 1]) {
        rbox(ctx, dw, bodyH - 0.016, 0.02, 0.005, 1, sx * (dw / 2 + 0.004), legH + bodyH / 2, d / 2 - 0.01, bodyMat);
        ctx.addBox(0.012, 0.18, 0.024, sx * 0.055, legH + bodyH * 0.68, d / 2 + 0.01, chromeMat);
      }
    } else {
      const dh = (bodyH - 0.024) / 3;
      for (let i = 0; i < 3; i++) {
        const dy = legH + 0.012 + dh * (i + 0.5);
        rbox(ctx, w - 0.016, dh - 0.012, 0.02, 0.005, 1, 0, dy, d / 2 - 0.01, bodyMat);
        ctx.addBox(w * 0.72, 0.014, 0.022, 0, dy + dh * 0.34, d / 2 + 0.01, darkMetal);
      }
    }
    return;
  }

  if (variant === 'kitchen_pantry' || variant === 'kitchen_oven_tower') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.48, 0.04, true);
    const plinthH = 0.09;
    const bodyH = h - plinthH;
    ctx.addBox(w - 0.03, plinthH, d - 0.03, 0, plinthH / 2, -0.015, mkMat('#94908b', 0.7, 0.02, false));
    ctx.addBox(w, bodyH, d - 0.02, 0, plinthH + bodyH / 2, -0.01, bodyMat);
    if (variant === 'kitchen_pantry') {
      // Lower door + central open niche + upper door
      rbox(ctx, w - 0.016, bodyH * 0.4, 0.02, 0.005, 1, 0, plinthH + bodyH * 0.2, d / 2 - 0.01, bodyMat);
      ctx.addBox(0.014, 0.2, 0.024, w * 0.36, plinthH + bodyH * 0.3, d / 2 + 0.01, chromeMat);
      // Recessed central niche
      ctx.addBox(w - 0.05, bodyH * 0.22, 0.03, 0, plinthH + bodyH * 0.52, d / 2 - 0.01, mkMat('#d6d0c6', 0.85, 0, false));
      // Upper door
      rbox(ctx, w - 0.016, bodyH * 0.35, 0.02, 0.005, 1, 0, plinthH + bodyH * 0.82, d / 2 - 0.01, bodyMat);
      ctx.addBox(0.014, 0.2, 0.024, w * 0.36, plinthH + bodyH * 0.72, d / 2 + 0.01, chromeMat);
    } else {
      const darkGlass = addDarkGlassMat(ctx);
      // Lower door
      rbox(ctx, w - 0.016, bodyH * 0.26, 0.02, 0.005, 1, 0, plinthH + bodyH * 0.13, d / 2 - 0.01, bodyMat);
      ctx.addBox(w * 0.4, 0.012, 0.022, 0, plinthH + bodyH * 0.22, d / 2 + 0.01, darkMetal);
      // Built-in oven (middle-low)
      const ovY = plinthH + bodyH * 0.42;
      rbox(ctx, w - 0.04, bodyH * 0.27, 0.03, 0.006, 1, 0, ovY, d / 2 - 0.008, darkMetal);
      ctx.addBox(w - 0.14, bodyH * 0.16, 0.008, 0, ovY - 0.02, d / 2 + 0.008, darkGlass);
      ctx.addBox(w - 0.12, 0.016, 0.028, 0, ovY + bodyH * 0.09, d / 2 + 0.02, chromeMat);
      // Built-in microwave (middle-high)
      const mwY = plinthH + bodyH * 0.67;
      rbox(ctx, w - 0.04, bodyH * 0.19, 0.03, 0.006, 1, 0, mwY, d / 2 - 0.008, darkMetal);
      ctx.addBox(w - 0.19, bodyH * 0.12, 0.008, -0.05, mwY, d / 2 + 0.008, darkGlass);
      ctx.addBox(0.06, bodyH * 0.12, 0.008, w / 2 - 0.09, mwY, d / 2 + 0.008, mkMat('#38bdf8', 0.3, 0.1, false));
      // Upper flip door
      rbox(ctx, w - 0.016, bodyH * 0.2, 0.02, 0.005, 1, 0, plinthH + bodyH * 0.9, d / 2 - 0.01, bodyMat);
      ctx.addBox(w * 0.36, 0.012, 0.022, 0, plinthH + bodyH * 0.83, d / 2 + 0.01, darkMetal);
    }
    return;
  }

  if (variant === 'coffee_bar') {
    const bodyMat = woodPrimary(ctx);
    const legH = 0.2;
    const topThick = 0.032;
    const bodyH = h - legH - topThick;
    // Black metal perimeter legs
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(0.026, legH, 0.026, sx * (w / 2 - 0.022), legH / 2, sz * (d / 2 - 0.022), darkMetal);
      }
      ctx.addBox(0.026, 0.022, d - 0.04, sx * (w / 2 - 0.022), legH * 0.45, 0, darkMetal);
    }
    rbox(ctx, w, bodyH, d - 0.01, 0.01, 2, 0, legH + bodyH / 2, -0.005, bodyMat);
    rbox(ctx, w + 0.01, topThick, d + 0.01, 0.008, 2, 0, h - topThick / 2, 0, bodyMat);
    // Left slatted door
    addSlatsZ(ctx, 8, -w / 2 + 0.028, -0.02, legH + bodyH / 2, d / 2 + 0.004, 0.022, bodyH - 0.04, 0.014, bodyMat);
    // Right open cup niche + 2 mini ceramic mugs
    ctx.addBox(w * 0.42, bodyH - 0.04, 0.02, w * 0.24, legH + bodyH / 2, d / 2 - 0.01, mkMat('#3c2d20', 0.9, 0, false));
    ctx.addBox(w * 0.42, 0.018, d - 0.04, w * 0.24, legH + bodyH * 0.48, 0, bodyMat);
    const mugMat = mkMat('#f4f1ea', 0.35, 0.05, false);
    for (const mx of [w * 0.16, w * 0.31]) {
      ctx.addCyl(0.032, 0.028, 0.072, 12, mx, legH + bodyH * 0.56, 0.04, mugMat);
      ctx.addCyl(0.032, 0.028, 0.072, 12, mx, legH + 0.055, 0.04, mugMat);
    }
    return;
  }
}

// ===========================================================================
// 6. buildOpenRack
// ===========================================================================
function buildOpenRack(ctx, recipe) {
  const { w, d, h, mats, mkMat } = ctx;
  const variant = recipe.variant || 'shelf_cube';
  const woodMat = mats.warmWood;
  const darkMetal = mats.darkMetal;
  const chromeMat = mats.chromeMat;
  const goldMat = mats.goldMat;

  if (variant === 'closet_rack_wall') {
    // Wall placement: back flush at z = 0, extends 0..d, vertical -h/2..h/2
    const frameMat = metalPrimary(ctx);
    rbox(ctx, w, 0.028, d, 0.008, 2, 0, h / 2 - 0.014, d / 2, woodMat);
    for (const sx of [-1, 1]) {
      const bx = sx * (w / 2 - 0.06);
      ctx.addBox(0.022, h - 0.04, 0.022, bx, 0, 0.012, frameMat);
      ctx.addBox(0.022, 0.022, d - 0.03, bx, h / 2 - 0.04, d / 2, frameMat);
      addRod(ctx, bx, -h / 2 + 0.08, 0.02, bx, -h / 2 + 0.08, d * 0.72, 0.01, 0.01, frameMat, 8);
    }
    ctx.addCyl(0.012, 0.012, w - 0.08, 12, 0, -h / 2 + 0.08, d * 0.72, frameMat, 0, 0, Math.PI / 2);
    // Decorative empty wooden hangers spaced along the rod (inside [-h/2..h/2])
    for (const hx of [-w * 0.28, -w * 0.08, w * 0.14]) {
      addRod(ctx, hx, -h / 2 + 0.08, d * 0.72, hx, -h / 2 + 0.03, d * 0.72, 0.003, 0.003, chromeMat, 6);
      addRod(ctx, hx, -h / 2 + 0.03, d * 0.72 - 0.055, hx, -h / 2 + 0.03, d * 0.72 + 0.055, 0.005, 0.005, woodMat, 6);
    }
    return;
  }

  if (variant === 'tv_panel_floating') {
    // Wall placement: back flush at z = 0, extends 0..d, vertical -h/2..h/2
    const slatMat = woodPrimary(ctx);
    const backD = 0.028;
    // Backing board
    ctx.addBox(w, h, backD, 0, 0, backD / 2, mkMat('#26201c', 0.9, 0.02, false));
    // Vertical wood slats
    const count = 26;
    addSlatsZ(ctx, count, -w / 2 + 0.022, w / 2 - 0.022, 0, backD + 0.012, 0.036, h - 0.01, 0.024, slatMat);
    // Floating lower drawer console extending to d
    const shelfH = 0.19;
    const sy = -h / 2 + shelfH / 2 + 0.02;
    rbox(ctx, w, shelfH, d - 0.02, 0.01, 2, 0, sy, d / 2, slatMat);
    const dw = (w - 0.06) / 3;
    for (let i = -1; i <= 1; i++) {
      rbox(ctx, dw, shelfH - 0.03, 0.016, 0.004, 1, i * (dw + 0.015), sy, d - 0.008, mkMat('#f4f2ee', 0.5, 0.04, false));
    }
    return;
  }

  if (variant === 'makeup_org') {
    // Tabletop rotating acrylic makeup organizer
    const acr = addFrostMat(ctx);
    ctx.addCyl(w * 0.48, w * 0.48, 0.016, 24, 0, 0.008, 0, acr);
    ctx.addCyl(w * 0.46, w * 0.46, 0.012, 24, 0, h - 0.036, 0, acr);
    // Cross dividers
    ctx.addBox(w * 0.9, h - 0.04, 0.01, 0, (h - 0.04) / 2 + 0.01, 0, acr);
    ctx.addBox(0.01, h - 0.04, d * 0.9, 0, (h - 0.04) / 2 + 0.01, 0, acr);
    // Mid shelves inside quadrants
    ctx.addBox(w * 0.42, 0.01, d * 0.42, -w * 0.22, h * 0.42, d * 0.22, acr);
    ctx.addBox(w * 0.42, 0.01, d * 0.42, w * 0.22, h * 0.58, -d * 0.22, acr);
    // Top rim & tiny lipstick/bottle props
    ctx.addTorus(w * 0.45, 0.006, 6, 24, 0, h - 0.012, 0, acr, Math.PI / 2, 0, 0);
    const props = [
      [-0.04, 0.04, 0.014, 0.075, '#e11d48'],
      [0.03, 0.05, 0.018, 0.095, '#f5d0c5'],
      [-0.05, -0.04, 0.012, 0.06, '#1e293b'],
      [0.04, -0.04, 0.016, 0.08, '#d4af37'],
    ];
    for (const [px, pz, pr, ph, pcol] of props) {
      ctx.addCyl(pr, pr, ph, 10, px, h - 0.03 + ph / 2, pz, mkMat(pcol, 0.25, 0.2, false));
    }
    return;
  }

  if (variant === 'jewelry_tree') {
    const ceramic = mkMat('#f4f3ef', 0.25, 0.05, false);
    const treeMat = metalPrimary(ctx);
    ctx.addCyl(w * 0.46, w * 0.36, 0.022, 24, 0, 0.011, 0, ceramic);
    ctx.addTorus(w * 0.45, 0.008, 8, 24, 0, 0.02, 0, ceramic, Math.PI / 2, 0, 0);
    // Main trunk + branching twigs
    ctx.addCyl(0.005, 0.008, h * 0.72, 8, 0, h * 0.38, 0, treeMat);
    const branches = [
      [0, h * 0.45, 0, -0.08, h * 0.72, 0.02],
      [0, h * 0.52, 0, 0.085, h * 0.78, -0.01],
      [0, h * 0.64, 0, -0.055, h * 0.92, -0.03],
      [0, h * 0.68, 0, 0.06, h * 0.96, 0.02],
    ];
    for (const [x1, y1, z1, x2, y2, z2] of branches) {
      addRod(ctx, x1, y1, z1, x2, y2, z2, 0.003, 0.005, treeMat, 6);
      ctx.addTorus(0.012, 0.0025, 6, 12, x2 * 0.8, y2 - 0.015, z2 * 0.8, goldMat, 0, 0.4, 0);
    }
    return;
  }

  if (variant === 'closet_open') {
    const bodyMat = woodPrimary(ctx);
    const bar = 0.024;
    const hx = w / 2 - bar / 2;
    const hz = d / 2 - bar / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(bar, h, bar, sx * hx, h / 2, sz * hz, darkMetal);
      }
    }
    // Inner divider column
    ctx.addBox(bar, h, d - 0.02, 0.14, h / 2, 0, darkMetal);
    // Left side: 2 hanging rods + garments
    for (const ry of [h - 0.18, h * 0.48]) {
      ctx.addCyl(0.011, 0.011, w / 2 + 0.12, 10, -w / 4 + 0.06, ry, 0, chromeMat, 0, 0, Math.PI / 2);
    }
    const clothCols = ['#d9cfc1', '#6b8599', '#8aa693', '#a3897a', '#3b4252'];
    for (let i = 0; i < 4; i++) {
      addHangingGarment(ctx, -w / 2 + 0.14 + i * 0.14, h - 0.18, 0, 0.09, 0.56, mkMat(clothCols[i], 0.9, 0, false));
    }
    // Right side: shelves + low 2-drawer bank
    for (const sy of [0.55, 1.0, 1.42, h - 0.04]) {
      ctx.addBox(w / 2 - 0.16, 0.022, d - 0.04, w / 4 + 0.07, sy, 0, bodyMat);
    }
    rbox(ctx, w / 2 - 0.16, 0.46, d - 0.04, 0.01, 2, w / 4 + 0.07, 0.25, 0, bodyMat);
    ctx.addBox(w / 2 - 0.22, 0.012, 0.02, w / 4 + 0.07, 0.36, d / 2 - 0.01, darkMetal);
    ctx.addBox(w / 2 - 0.22, 0.012, 0.02, w / 4 + 0.07, 0.16, d / 2 - 0.01, darkMetal);
    // Folded sweater stack
    rbox(ctx, 0.24, 0.09, 0.26, 0.014, 2, w / 4 + 0.07, 1.06, 0, mkMat('#d6cec2', 0.92, 0, false));
    return;
  }

  if (variant === 'shoe_bench') {
    const frameMat = woodPrimary(ctx);
    const cushMat = ctx.mkPbr('fabric', '#9ca3af', { roughness: 0.9, metalness: 0 });
    const legH = h - 0.06;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(0.032, legH, 0.032, sx * (w / 2 - 0.024), legH / 2, sz * (d / 2 - 0.024), frameMat);
      }
    }
    // 2 slatted shoe tiers
    for (const sy of [0.09, 0.24]) {
      for (let i = 0; i < 3; i++) {
        const z = -d / 2 + 0.07 + i * ((d - 0.14) / 2);
        ctx.addBox(w - 0.04, 0.014, 0.042, 0, sy, z, darkMetal);
      }
    }
    // Mini sneakers on lower tier
    const sneakerCols = ['#f4f4f5', '#334155'];
    for (let i = 0; i < 2; i++) {
      const sx = -w * 0.2 + i * 0.28;
      rbox(ctx, 0.09, 0.07, 0.22, 0.022, 2, sx, 0.13, 0.01, mkMat(sneakerCols[i], 0.72, 0.02, false));
      rbox(ctx, 0.09, 0.07, 0.22, 0.022, 2, sx + 0.11, 0.13, 0.01, mkMat(sneakerCols[i], 0.72, 0.02, false));
    }
    // Top padded cushion
    rbox(ctx, w, 0.065, d, 0.026, 3, 0, h - 0.0325, 0, cushMat);
    return;
  }

  if (variant === 'shoe_tower') {
    const fMat = metalPrimary(ctx);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.01, 0.01, h, 8, sx * (w / 2 - 0.014), h / 2, sz * (d / 2 - 0.014), fMat);
      }
    }
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const ty = 0.06 + i * ((h - 0.1) / (tiers - 1));
      ctx.addBox(w - 0.02, 0.012, d - 0.02, 0, ty, 0, fMat);
      if (i % 2 === 0 && i < tiers - 1) {
        const col = i === 0 ? '#1e293b' : i === 2 ? '#e5dccb' : '#8b5e3c';
        rbox(ctx, 0.085, 0.065, 0.2, 0.02, 2, -0.055, ty + 0.04, 0.01, mkMat(col, 0.7, 0, false));
        rbox(ctx, 0.085, 0.065, 0.2, 0.02, 2, 0.055, ty + 0.04, 0.01, mkMat(col, 0.7, 0, false));
      }
    }
    return;
  }

  if (variant === 'shelf_ladder') {
    const frameMat = woodPrimary(ctx);
    // Leaning A-frame sides
    for (const sx of [-1, 1]) {
      const lx = sx * (w / 2 - 0.016);
      addRod(ctx, lx, 0, -d * 0.45, lx, h, -d * 0.42, 0.016, 0.018, frameMat, 6);
      addRod(ctx, lx, 0, d * 0.45, lx, h, -d * 0.22, 0.016, 0.018, frameMat, 6);
    }
    const levels = 5;
    for (let i = 0; i < levels; i++) {
      const t = i / (levels - 1);
      const y = 0.18 + t * (h - 0.34);
      const sD = d * (0.94 - t * 0.46);
      const sZ = -d * 0.43 + sD / 2;
      rbox(ctx, w - 0.02, 0.022, sD, 0.005, 1, 0, y, sZ, frameMat);
      if (i === 1) addBooksRow(ctx, -w * 0.36, w * 0.2, y + 0.011, sZ, 0.22, sD * 0.72, 3);
      if (i === 2) addMiniPlant(ctx, w * 0.2, y + 0.011, sZ, 1.0);
      if (i === 3) addBooksRow(ctx, -w * 0.3, w * 0.05, y + 0.011, sZ, 0.19, sD * 0.7, 8);
    }
    return;
  }

  if (variant === 'shelf_cube') {
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.5, 0.04, true);
    const cols = recipe.cols || 2;
    const rows = recipe.rows || 4;
    const thick = 0.026;
    // Outer + vertical dividers
    for (let c = 0; c <= cols; c++) {
      const x = -w / 2 + thick / 2 + (c / cols) * (w - thick);
      ctx.addBox(thick, h, d, x, h / 2, 0, bodyMat);
    }
    // Horizontal shelves
    for (let r = 0; r <= rows; r++) {
      const y = thick / 2 + (r / rows) * (h - thick);
      ctx.addBox(w, thick, d, 0, y, 0, bodyMat);
    }
    const cellW = (w - thick * (cols + 1)) / cols;
    const cellH = (h - thick * (rows + 1)) / rows;
    const basketMat = ctx.mkPbr('fabric', '#c8b8a2', { roughness: 0.94, metalness: 0 });
    for (let r = 0; r < rows; r++) {
      const yBase = thick + r * (cellH + thick);
      for (let c = 0; c < cols; c++) {
        const cx = -w / 2 + thick + cellW / 2 + c * (cellW + thick);
        if ((r === 0 && c === 0) || (r === 1 && c === cols - 1)) {
          rbox(ctx, cellW - 0.03, cellH - 0.06, d - 0.04, 0.014, 2, cx, yBase + (cellH - 0.06) / 2, 0, basketMat);
          ctx.addBox(0.08, 0.016, 0.012, cx, yBase + cellH * 0.65, d / 2 - 0.016, darkMetal);
        } else if ((r + c) % 2 === 1) {
          addBooksRow(ctx, cx - cellW * 0.4, cx + cellW * 0.35, yBase, 0, cellH * 0.72, d * 0.7, r * 7 + c + 2);
        } else if (r === rows - 1 && c === 0) {
          addMiniPlant(ctx, cx, yBase, 0, 1.05);
        }
      }
    }
    return;
  }

  if (variant === 'bookcase_tall') {
    const bodyMat = woodPrimary(ctx);
    const thick = 0.024;
    ctx.addBox(thick, h, d, -w / 2 + thick / 2, h / 2, 0, bodyMat);
    ctx.addBox(thick, h, d, w / 2 - thick / 2, h / 2, 0, bodyMat);
    ctx.addBox(w, h, 0.014, 0, h / 2, -d / 2 + 0.007, bodyMat);
    ctx.addBox(w, 0.07, d - 0.02, 0, 0.035, -0.01, bodyMat);
    const shelves = 6;
    for (let i = 0; i <= shelves; i++) {
      const sy = 0.08 + i * ((h - 0.095) / shelves);
      ctx.addBox(w - thick * 2, thick, d, 0, sy, 0, bodyMat);
      if (i < shelves && i !== 2) {
        addBooksRow(ctx, -w / 2 + 0.04, w / 2 - 0.06, sy + thick / 2, 0.01, 0.22, d * 0.72, i * 11 + 1);
      } else if (i === 2) {
        addMiniPlant(ctx, 0, sy + thick / 2, 0.02, 1.1);
      }
    }
    return;
  }

  if (variant === 'bookcase_rotating') {
    const r = Math.min(w, d) / 2;
    const bodyMat = ctx.mkMat(ctx.colorHex, 0.5, 0.04, true);
    ctx.addCyl(r * 0.94, r * 0.98, 0.036, 26, 0, 0.018, 0, bodyMat);
    const tiers = 4;
    const tierH = (h - 0.05) / tiers;
    for (let t = 0; t < tiers; t++) {
      const ty = 0.04 + t * tierH;
      // Cross dividers
      ctx.addBox(w * 0.88, tierH - 0.01, 0.018, 0, ty + tierH / 2, 0, bodyMat);
      ctx.addBox(0.018, tierH - 0.01, d * 0.88, 0, ty + tierH / 2, 0, bodyMat);
      // Shelf plate
      ctx.addBox(w * 0.92, 0.018, d * 0.92, 0, ty + tierH, 0, bodyMat);
      // Sample books in quadrants
      addBooksRow(ctx, 0.03, w * 0.34, ty + 0.009, 0.09, tierH * 0.7, 0.14, t * 5 + 1);
      addBooksRow(ctx, -w * 0.34, -0.03, ty + 0.009, -0.09, tierH * 0.7, 0.14, t * 5 + 4);
    }
    return;
  }

  if (variant === 'coat_stand') {
    const fMat = metalPrimary(ctx);
    ctx.addCyl(w * 0.45, w * 0.48, 0.034, 24, 0, 0.017, 0, fMat);
    ctx.addCyl(0.018, 0.024, h - 0.06, 14, 0, (h - 0.06) / 2 + 0.02, 0, fMat);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const yBase = h * (i % 2 === 0 ? 0.82 : 0.66);
      const len = 0.16;
      addRod(ctx, 0, yBase, 0, Math.cos(a) * len, yBase + 0.12, Math.sin(a) * len, 0.008, 0.011, fMat, 8);
      ctx.addSphere(0.014, 8, Math.cos(a) * len, yBase + 0.12, Math.sin(a) * len, woodMat);
    }
    return;
  }

  if (variant === 'valet_stand') {
    const vMat = woodPrimary(ctx);
    rbox(ctx, w * 0.8, 0.03, d * 0.78, 0.01, 2, 0, 0.015, 0, vMat);
    ctx.addBox(0.032, h - 0.12, 0.032, 0, (h - 0.12) / 2 + 0.03, -0.04, vMat);
    // Trouser bar
    ctx.addCyl(0.012, 0.012, w * 0.76, 10, 0, h * 0.66, 0.05, vMat, 0, 0, Math.PI / 2);
    // Small watch tray
    rbox(ctx, 0.18, 0.022, 0.11, 0.008, 2, 0, h * 0.82, -0.01, vMat);
    // Curved shoulder hanger top
    addTube(ctx, [
      [-w * 0.44, h - 0.11, -0.04],
      [-w * 0.22, h - 0.02, -0.04],
      [0, h - 0.01, -0.04],
      [w * 0.22, h - 0.02, -0.04],
      [w * 0.44, h - 0.11, -0.04],
    ], 0.018, 18, 8, vMat);
    return;
  }

  if (variant === 'rack_double') {
    const fMat = metalPrimary(ctx);
    const casterR = 0.022;
    const baseY = casterR * 2 + 0.012;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCaster(ctx, sx * (w / 2 - 0.04), sz * (d / 2 - 0.04), casterR);
      }
      ctx.addCyl(0.012, 0.012, h - baseY, 10, sx * (w / 2 - 0.024), baseY + (h - baseY) / 2, -d * 0.24, fMat);
      ctx.addCyl(0.012, 0.012, h * 0.82 - baseY, 10, sx * (w / 2 - 0.024), baseY + (h * 0.82 - baseY) / 2, d * 0.24, fMat);
      ctx.addBox(0.02, 0.02, d - 0.04, sx * (w / 2 - 0.024), baseY + 0.01, 0, fMat);
    }
    // 2 top hanging rails
    ctx.addCyl(0.012, 0.012, w - 0.02, 10, 0, h - 0.02, -d * 0.24, fMat, 0, 0, Math.PI / 2);
    ctx.addCyl(0.012, 0.012, w - 0.02, 10, 0, h * 0.82, d * 0.24, fMat, 0, 0, Math.PI / 2);
    // Lower shoe grid bars
    for (let i = 0; i < 4; i++) {
      const z = -d * 0.28 + i * (d * 0.18);
      ctx.addCyl(0.006, 0.006, w - 0.06, 8, 0, baseY + 0.02, z, fMat, 0, 0, Math.PI / 2);
    }
    // Hanging garments
    const cols = ['#e5dccb', '#7c92a4', '#97ab9d'];
    for (let i = 0; i < 3; i++) {
      addHangingGarment(ctx, -w * 0.24 + i * 0.22, h - 0.02, -d * 0.24, 0.075, 0.56, mkMat(cols[i], 0.9, 0, false));
    }
    return;
  }

  if (variant === 'rack_gold') {
    const rMat = goldMat;
    const marble = ctx.mkMat('#f2f0ec', 0.24, 0.05, false);
    rbox(ctx, w - 0.04, 0.032, d * 0.86, 0.008, 2, 0, 0.016, 0, marble);
    // Arch tubular gold frame
    addTube(ctx, [
      [-w / 2 + 0.03, 0.03, 0],
      [-w / 2 + 0.03, h - 0.18, 0],
      [-w / 2 + 0.14, h - 0.02, 0],
      [w / 2 - 0.14, h - 0.02, 0],
      [w / 2 - 0.03, h - 0.18, 0],
      [w / 2 - 0.03, 0.03, 0],
    ], 0.012, 28, 10, rMat);
    // Subtle minimalist hangers + 2 garments
    addHangingGarment(ctx, -0.14, h - 0.02, 0, 0.07, 0.62, mkMat('#e6dfd6', 0.9, 0, false));
    addHangingGarment(ctx, 0.12, h - 0.02, 0, 0.07, 0.54, mkMat('#c4b4a8', 0.9, 0, false));
    return;
  }

  if (variant === 'fruit_rack') {
    const fMat = ctx.mkMat(ctx.colorHex, 0.45, 0.2, true);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.01, 0.01, h - 0.02, 8, sx * (w / 2 - 0.02), (h - 0.02) / 2, sz * (d / 2 - 0.02), fMat);
      }
    }
    rbox(ctx, w, 0.026, d, 0.008, 2, 0, h - 0.013, 0, woodMat);
    const basketYs = [0.16, 0.39, 0.62];
    const fruits = [
      ['#e88b2e', '#d9534f'],
      ['#7bb046', '#e6c229'],
      ['#c85d2d', '#e88b2e'],
    ];
    basketYs.forEach((by, idx) => {
      ctx.addBox(w - 0.04, 0.01, d - 0.04, 0, by, 0, fMat);
      ctx.addBox(w - 0.04, 0.08, 0.008, 0, by + 0.04, d / 2 - 0.02, fMat);
      ctx.addBox(w - 0.04, 0.08, 0.008, 0, by + 0.04, -d / 2 + 0.02, fMat);
      ctx.addBox(0.008, 0.08, d - 0.04, -w / 2 + 0.02, by + 0.04, 0, fMat);
      ctx.addBox(0.008, 0.08, d - 0.04, w / 2 - 0.02, by + 0.04, 0, fMat);
      for (let f = 0; f < 4; f++) {
        const fx = -0.09 + (f % 2) * 0.14 + (idx % 2) * 0.02;
        const fz = -0.06 + Math.floor(f / 2) * 0.12;
        ctx.addSphere(0.036, 10, fx, by + 0.042, fz, mkMat(fruits[idx][f % 2], 0.55, 0.02, false));
      }
    });
    return;
  }

  if (variant === 'bar_cart') {
    const fMat = goldMat;
    const glass = mats.glassMat;
    const casterR = 0.022;
    const baseY = casterR * 2 + 0.02;
    const topTrayY = h - 0.08;
    const botTrayY = baseY + 0.14;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addCaster(ctx, sx * (w * 0.34), sz * (d * 0.34), casterR);
        ctx.addCyl(0.01, 0.01, topTrayY - baseY + 0.06, 8, sx * (w * 0.34), baseY + (topTrayY - baseY + 0.06) / 2, sz * (d * 0.34), fMat);
      }
      // Curved handle bar
      addTube(ctx, [
        [sx * w * 0.34, topTrayY + 0.05, -d * 0.34],
        [sx * w * 0.44, h, 0],
        [sx * w * 0.34, topTrayY + 0.05, d * 0.34],
      ], 0.01, 14, 8, fMat);
    }
    // 2 oval glass trays with gold rail
    const makeOvalTray = (ty) => {
      const geo = new ctx.THREE.CylinderGeometry(d * 0.48, d * 0.48, 0.01, 26);
      geo.scale(w / d, 1, 1);
      addMesh(ctx, geo, glass, 0, ty, 0);
      const ring = new ctx.THREE.TorusGeometry(d * 0.48, 0.009, 8, 28);
      ring.scale(w / d, 1, 1);
      addMesh(ctx, ring, fMat, 0, ty + 0.032, 0, Math.PI / 2, 0, 0);
    };
    makeOvalTray(botTrayY);
    makeOvalTray(topTrayY);
    // 2 wine/spirit bottles + 2 glasses on top tray
    ctx.addCyl(0.012, 0.034, 0.22, 12, -0.14, topTrayY + 0.11, -0.02, mkMat('#264a32', 0.2, 0.1, false));
    ctx.addCyl(0.014, 0.03, 0.18, 12, -0.04, topTrayY + 0.09, 0.04, mkMat('#b56c2c', 0.2, 0.1, false));
    for (const gx of [0.1, 0.18]) {
      ctx.addCyl(0.022, 0.018, 0.075, 10, gx, topTrayY + 0.04, 0.02, glass);
    }
    return;
  }

  if (variant === 'water_jug') {
    const fMat = ctx.mkMat(ctx.colorHex, 0.45, 0.08, true);
    const standH = h * 0.62;
    const jugMat = new ctx.THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      roughness: 0.12,
      metalness: 0.0,
      transparent: true,
      opacity: 0.7,
    });
    // White pedestal stand
    rbox(ctx, w * 0.88, 0.028, d * 0.88, 0.008, 2, 0, 0.014, 0, fMat);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addCyl(0.014, 0.016, standH - 0.04, 8, sx * (w * 0.34), standH / 2, sz * (d * 0.34), fMat);
      }
    }
    rbox(ctx, w, 0.032, d, 0.01, 2, 0, standH - 0.016, 0, fMat);
    // Inverted 20L blue water jug
    const jH = h - standH;
    ctx.addCyl(w * 0.2, w * 0.44, jH * 0.24, 18, 0, standH + jH * 0.12, 0, jugMat);
    ctx.addCyl(w * 0.44, w * 0.44, jH * 0.68, 20, 0, standH + jH * 0.56, 0, jugMat);
    ctx.addTorus(w * 0.43, 0.016, 8, 20, 0, standH + jH * 0.44, 0, jugMat, Math.PI / 2, 0, 0);
    ctx.addCyl(w * 0.42, w * 0.44, jH * 0.1, 20, 0, h - jH * 0.05, 0, jugMat);
    // Front spigot tap
    ctx.addBox(0.022, 0.022, 0.04, 0, standH + 0.04, d / 2 + 0.01, chromeMat);
    return;
  }

  if (variant === 'wine_rack') {
    const rMat = woodPrimary(ctx);
    const bottleMat = mkMat('#1f3b28', 0.22, 0.1, false);
    const foilMat = mkMat('#b91c1c', 0.4, 0.2, false);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        ctx.addBox(0.024, h - 0.02, 0.024, sx * (w / 2 - 0.016), (h - 0.02) / 2, sz * (d / 2 - 0.016), rMat);
      }
    }
    rbox(ctx, w, 0.026, d, 0.008, 2, 0, h - 0.013, 0, rMat);
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const ry = 0.08 + r * 0.16;
      ctx.addBox(w - 0.02, 0.016, d * 0.72, 0, ry, 0, rMat);
      for (let c = -1; c <= 1; c++) {
        const bx = c * (w * 0.28);
        ctx.addCyl(0.033, 0.033, d * 0.68, 12, bx, ry + 0.042, -0.015, bottleMat, Math.PI / 2, 0, 0);
        ctx.addCyl(0.013, 0.028, 0.055, 10, bx, ry + 0.042, d * 0.34, foilMat, Math.PI / 2, 0, 0);
      }
    }
    return;
  }

  if (variant === 'trash_dual') {
    const steel = metalPrimary(ctx);
    const bodyH = h - 0.045;
    rbox(ctx, w, bodyH, d - 0.02, 0.024, 3, 0, bodyH / 2 + 0.01, -0.01, steel);
    // Divider line
    ctx.addBox(0.008, bodyH, 0.01, 0, bodyH / 2 + 0.01, d / 2 - 0.015, darkMetal);
    // 2 separate lids + 2 bottom foot pedals
    const lw = (w - 0.014) / 2;
    for (const sx of [-1, 1]) {
      rbox(ctx, lw, 0.04, d - 0.015, 0.014, 2, sx * (lw / 2 + 0.004), h - 0.02, -0.008, darkMetal);
      rbox(ctx, 0.1, 0.022, 0.05, 0.006, 1, sx * (w * 0.24), 0.02, d / 2 - 0.01, darkMetal);
    }
    return;
  }
}

// ===========================================================================
// EXPORTS
// ===========================================================================
export const FURNITURE_BUILDERS = {
  buildBed,
  buildSofa,
  buildChairOrStool,
  buildTable,
  buildCabinet,
  buildOpenRack,
};

export const RECIPES_FURNITURE = {
  // Section A — Quarto: Camas, Sofás, Poltronas & Assentos (30 items)
  bed_single_box: { builder: 'buildBed', variant: 'box_single' },
  bed_double_box: { builder: 'buildBed', variant: 'box_double' },
  bed_queen_box: { builder: 'buildBed', variant: 'box_queen' },
  bed_platform_jp: { builder: 'buildBed', variant: 'platform_jp' },
  bed_bunk_single: { builder: 'buildBed', variant: 'bunk' },
  bed_trundle_wood: { builder: 'buildBed', variant: 'trundle' },

  sofa_2p_compact: { builder: 'buildSofa', variant: 'sofa_2p' },
  sofa_2p_retract: { builder: 'buildSofa', variant: 'retract' },
  sofa_3p_slim: { builder: 'buildSofa', variant: 'sofa_3p' },
  sofa_bed_2p: { builder: 'buildSofa', variant: 'sofa_bed' },
  sofa_chaise_l: { builder: 'buildSofa', variant: 'chaise', side: -1 },
  sofa_chaise_r: { builder: 'buildSofa', variant: 'chaise', side: 1 },
  futon_floor: { builder: 'buildSofa', variant: 'futon' },
  recamier_velvet: { builder: 'buildSofa', variant: 'recamier' },
  bench_storage_bed: { builder: 'buildSofa', variant: 'bench_storage' },

  chair_eames: { builder: 'buildChairOrStool', variant: 'eames' },
  chair_butterfly: { builder: 'buildChairOrStool', variant: 'butterfly' },
  chair_papasan: { builder: 'buildChairOrStool', variant: 'papasan' },
  chair_rib_lounge: { builder: 'buildChairOrStool', variant: 'rib_lounge' },
  chair_gamer: { builder: 'buildChairOrStool', variant: 'gamer' },
  chair_ergo_mesh: { builder: 'buildChairOrStool', variant: 'ergo_mesh' },
  chair_folding_wood: { builder: 'buildChairOrStool', variant: 'folding_wood' },
  chair_rattan_accent: { builder: 'buildChairOrStool', variant: 'rattan_accent' },
  stool_low_wood: { builder: 'buildChairOrStool', variant: 'stool_wood' },
  stool_boucle_vanity: { builder: 'buildChairOrStool', variant: 'stool_boucle' },

  beanbag_pear: { builder: 'buildSofa', variant: 'beanbag' },
  pouf_chest_square: { builder: 'buildSofa', variant: 'pouf_square' },
  pouf_knit_round: { builder: 'buildSofa', variant: 'pouf_knit' },
  cushion_floor_boho: { builder: 'buildSofa', variant: 'cushion_boho' },
  hammock_stand: { builder: 'buildChairOrStool', variant: 'hammock_stand' },

  // Section B — Quarto: Mesas, Escrivaninhas, Penteadeiras & Apoios (24 items)
  desk_compact_90: { builder: 'buildTable', variant: 'desk_compact' },
  desk_l_shape: { builder: 'buildTable', variant: 'desk_l' },
  desk_standing: { builder: 'buildTable', variant: 'desk_standing' },
  desk_gamer_led: { builder: 'buildTable', variant: 'desk_gamer' },
  desk_trestle_glass: { builder: 'buildTable', variant: 'desk_trestle_glass' },
  desk_wall_fold: { builder: 'buildTable', variant: 'desk_wall_fold' },
  vanity_hollywood: { builder: 'buildTable', variant: 'vanity_hollywood' },
  vanity_scandi_2d: { builder: 'buildTable', variant: 'vanity_scandi' },
  vanity_corner: { builder: 'buildTable', variant: 'vanity_corner' },
  side_table_wire: { builder: 'buildTable', variant: 'side_wire' },
  side_table_c_bed: { builder: 'buildTable', variant: 'side_c' },
  side_table_tripod: { builder: 'buildTable', variant: 'side_tripod' },
  coffee_table_round: { builder: 'buildTable', variant: 'coffee_round' },
  coffee_table_duo: { builder: 'buildTable', variant: 'coffee_duo' },
  coffee_table_glass: { builder: 'buildTable', variant: 'coffee_glass' },
  console_hall_slim: { builder: 'buildTable', variant: 'console_hall' },
  utility_cart_3t: { builder: 'buildTable', variant: 'utility_cart' },
  nightstand_floating: { builder: 'buildCabinet', variant: 'nightstand_floating' },
  nightstand_rustic: { builder: 'buildCabinet', variant: 'nightstand_rustic' },
  nightstand_drum: { builder: 'buildCabinet', variant: 'nightstand_drum' },
  tray_bed_laptop: { builder: 'buildTable', variant: 'tray_bed' },
  chest_side_vintage: { builder: 'buildCabinet', variant: 'chest_vintage' },
  divider_screen_3p: { builder: 'buildTable', variant: 'divider_screen' },
  ladder_towel_blanket: { builder: 'buildTable', variant: 'ladder_blanket' },

  // Section C — Guarda-Roupas, Cômodas, Estantes & Organização (30 items)
  wardrobe_3d: { builder: 'buildCabinet', variant: 'wardrobe_3d' },
  wardrobe_4d: { builder: 'buildCabinet', variant: 'wardrobe_4d' },
  wardrobe_sliding_mirror: { builder: 'buildCabinet', variant: 'wardrobe_sliding' },
  wardrobe_open_mod: { builder: 'buildOpenRack', variant: 'closet_open' },
  wardrobe_corner_l: { builder: 'buildCabinet', variant: 'wardrobe_corner' },
  closet_rack_wall: { builder: 'buildOpenRack', variant: 'closet_rack_wall' },
  dresser_6_drawers: { builder: 'buildCabinet', variant: 'dresser_6' },
  dresser_tall_slim: { builder: 'buildCabinet', variant: 'dresser_tall' },
  dresser_3_low: { builder: 'buildCabinet', variant: 'dresser_3_low' },
  dresser_rattan_4: { builder: 'buildCabinet', variant: 'dresser_rattan' },
  shoe_cabinet_tilt: { builder: 'buildCabinet', variant: 'shoe_tilt' },
  shoe_bench_entry: { builder: 'buildOpenRack', variant: 'shoe_bench' },
  shoe_tower_spin: { builder: 'buildOpenRack', variant: 'shoe_tower' },
  shelf_ladder_5: { builder: 'buildOpenRack', variant: 'shelf_ladder' },
  shelf_cube_2x4: { builder: 'buildOpenRack', variant: 'shelf_cube', cols: 2, rows: 4 },
  shelf_cube_3x3: { builder: 'buildOpenRack', variant: 'shelf_cube', cols: 3, rows: 3 },
  shelf_book_tall_slim: { builder: 'buildOpenRack', variant: 'bookcase_tall' },
  bookcase_rotating: { builder: 'buildOpenRack', variant: 'bookcase_rotating' },
  tv_rack_slatted: { builder: 'buildCabinet', variant: 'tv_rack_slatted' },
  tv_panel_floating: { builder: 'buildOpenRack', variant: 'tv_panel_floating' },
  coat_stand_tree: { builder: 'buildOpenRack', variant: 'coat_stand' },
  valet_stand: { builder: 'buildOpenRack', variant: 'valet_stand' },
  clothes_rack_double: { builder: 'buildOpenRack', variant: 'rack_double' },
  clothes_rack_gold: { builder: 'buildOpenRack', variant: 'rack_gold' },
  hamper_bamboo_lid: { builder: 'buildCabinet', variant: 'hamper_bamboo' },
  chest_storage_lg: { builder: 'buildCabinet', variant: 'chest_storage' },
  stackable_bins_3: { builder: 'buildCabinet', variant: 'stackable_bins' },
  drawer_cart_plastic: { builder: 'buildCabinet', variant: 'drawer_cart' },
  makeup_org_spin: { builder: 'buildOpenRack', variant: 'makeup_org' },
  jewelry_tree_tray: { builder: 'buildOpenRack', variant: 'jewelry_tree' },

  // Section D — Cozinha: Mobiliário, Jantar & Apoio (26 items)
  dining_table_round_80: { builder: 'buildTable', variant: 'dining_round' },
  dining_table_sq_75: { builder: 'buildTable', variant: 'dining_sq' },
  dining_table_rect_120: { builder: 'buildTable', variant: 'dining_rect' },
  dining_table_bistro_fold: { builder: 'buildTable', variant: 'dining_bistro' },
  dining_table_wall_drop: { builder: 'buildTable', variant: 'dining_wall_drop' },
  dining_corner_bench: { builder: 'buildSofa', variant: 'corner_bench' },
  kitchen_island_cart: { builder: 'buildCabinet', variant: 'kitchen_island' },
  kitchen_base_2d: { builder: 'buildCabinet', variant: 'kitchen_base_2d' },
  kitchen_base_3drawer: { builder: 'buildCabinet', variant: 'kitchen_base_3d' },
  kitchen_base_corner: { builder: 'buildCabinet', variant: 'kitchen_base_corner' },
  kitchen_upper_2d: { builder: 'buildCabinet', variant: 'kitchen_upper_2d' },
  kitchen_upper_glass: { builder: 'buildCabinet', variant: 'kitchen_upper_glass' },
  kitchen_pantry_tall: { builder: 'buildCabinet', variant: 'kitchen_pantry' },
  kitchen_oven_tower: { builder: 'buildCabinet', variant: 'kitchen_oven_tower' },
  fruit_rack_3tier: { builder: 'buildOpenRack', variant: 'fruit_rack' },
  bar_cart_gold: { builder: 'buildOpenRack', variant: 'bar_cart' },
  coffee_bar_cabinet: { builder: 'buildCabinet', variant: 'coffee_bar' },
  dining_chair_eames: { builder: 'buildChairOrStool', variant: 'eames' },
  dining_chair_cane: { builder: 'buildChairOrStool', variant: 'dining_cane' },
  dining_chair_upholst: { builder: 'buildChairOrStool', variant: 'dining_upholst' },
  barstool_wood_high: { builder: 'buildChairOrStool', variant: 'barstool_wood' },
  barstool_ind_back: { builder: 'buildChairOrStool', variant: 'barstool_ind' },
  dining_bench_wood: { builder: 'buildSofa', variant: 'bench_wood' },
  water_jug_stand: { builder: 'buildOpenRack', variant: 'water_jug' },
  wine_rack_12: { builder: 'buildOpenRack', variant: 'wine_rack' },
  trash_can_dual_inox: { builder: 'buildOpenRack', variant: 'trash_dual' },
};
