// =============================================================================
// CONSTRUTORES PROCEDURAIS 3D: PRATELEIRAS EMPILHAVEIS (14) + DECORACAO (18)
// =============================================================================

const SHELF_TEX_CACHE = new Map();

function seededRand(seed) {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getShelfTex(THREE, key, w, h, drawFn, isColor = true) {
  if (SHELF_TEX_CACHE.has(key)) return SHELF_TEX_CACHE.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  drawFn(g, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { ...(tex.userData || {}), shared: true };
  SHELF_TEX_CACHE.set(key, tex);
  return tex;
}

function addRodBetween(ctx, pA, pB, radius, mat, seg = 8) {
  const { THREE, group } = ctx;
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 1e-4) return null;
  const geo = new THREE.CylinderGeometry(radius, radius, len, seg);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addBarBetween(ctx, pA, pB, thickX, thickZ, mat) {
  const { THREE, group } = ctx;
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 1e-4) return null;
  const geo = new THREE.BoxGeometry(thickX, len, thickZ);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// Note: addMesh needs THREE from ctx; provide helper bound per call
function mkMesh(ctx, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true) {
  const m = new ctx.THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  ctx.group.add(m);
  return m;
}

function seatGeoOnY(mesh, targetY = 0) {
  mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  if (bb) {
    mesh.position.y += targetY - bb.min.y * mesh.scale.y;
  }
}

function makeTintStd(ctx, opts) {
  const mat = new ctx.THREE.MeshStandardMaterial(opts);
  mat.userData.tintable = true;
  ctx.tintMats.push(mat);
  return mat;
}

// -----------------------------------------------------------------------------
// TEXTURAS PROCEDURAIS DE DECORACAO
// -----------------------------------------------------------------------------
function getClockDialTex(THREE) {
  return getShelfTex(THREE, 'dec_clock_dial', 256, 256, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.fillStyle = '#faf7f0';
    g.beginPath();
    g.arc(cx, cy, cx, 0, Math.PI * 2);
    g.fill();

    // subtle inner ring
    g.strokeStyle = 'rgba(30,41,59,0.14)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, 94, 0, Math.PI * 2);
    g.stroke();

    // 60 minute ticks / 12 hour markers
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const r0 = isHour ? 86 : 99;
      const r1 = 107;
      g.strokeStyle = isHour ? '#27303f' : '#94a3b8';
      g.lineWidth = isHour ? 5 : 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
    }

    // minimalist numerals 12, 3, 6, 9
    g.fillStyle = '#1e293b';
    g.font = '600 28px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('12', cx, cy - 66);
    g.fillText('3', cx + 68, cy + 1);
    g.fillText('6', cx, cy + 68);
    g.fillText('9', cx - 68, cy + 1);
  });
}

function getCandleLabelTex(THREE) {
  return getShelfTex(THREE, 'dec_candle_label', 256, 128, (g, w, h) => {
    g.fillStyle = '#f6f1e7';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9c8f7e';
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#2c2926';
    g.font = '600 24px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ATELIER', w / 2, 46);
    g.fillStyle = '#73685c';
    g.font = '500 13px sans-serif';
    g.fillText('FIG & CEDAR', w / 2, 74);
    g.fillStyle = '#a09383';
    g.font = '400 11px sans-serif';
    g.fillText('SOY WAX 220G', w / 2, 98);
  });
}

function getGlobeTex(THREE) {
  return getShelfTex(THREE, 'dec_globe_minimal', 512, 256, (g, w, h) => {
    // neutral pale ocean so tinting colors the globe harmoniously
    g.fillStyle = '#f0ebe2';
    g.fillRect(0, 0, w, h);

    // latitude / longitude graticule
    g.strokeStyle = 'rgba(70,65,58,0.16)';
    g.lineWidth = 1.4;
    for (let x = 0; x <= w; x += w / 12) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += h / 6) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // stylized minimalist continents
    g.fillStyle = '#c4b69f';
    const blob = (pts) => {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
      g.fill();
    };
    // North America
    blob([[65, 52], [138, 42], [156, 78], [134, 108], [116, 126], [96, 118], [78, 92]]);
    // South America
    blob([[124, 134], [158, 146], [164, 178], [142, 218], [128, 212], [118, 168]]);
    // Europe + Asia
    blob([[240, 56], [288, 44], [362, 46], [428, 62], [442, 92], [392, 122], [344, 126], [308, 108], [274, 102], [238, 86]]);
    // Africa
    blob([[238, 110], [292, 112], [312, 146], [296, 198], [268, 206], [252, 166], [228, 142]]);
    // Australia
    blob([[392, 168], [438, 164], [448, 192], [412, 202], [388, 186]]);
  });
}

// -----------------------------------------------------------------------------
// AUXILIARES DE PRATELEIRAS E LIVROS
// -----------------------------------------------------------------------------
function getShelfMaterial(ctx, style = 'wood') {
  if (style === 'painted') {
    return ctx.mkPbr('wood', ctx.colorHex, { tint: true, roughness: 0.42, metalness: 0.03 });
  }
  return ctx.mkPbr('wood', ctx.colorHex, { tint: true, roughness: 0.68, metalness: 0.04 });
}

function addGoldLBracket(ctx, x, yUnderPlank, d, drop = 0.16) {
  const { mats, addBox, addCyl } = ctx;
  const armLen = Math.min(d - 0.03, 0.21);
  // Wall vertical plate
  addBox(0.022, drop, 0.008, x, yUnderPlank - drop / 2, 0.004, mats.goldMat);
  // Horizontal arm beneath plank
  addBox(0.020, 0.008, armLen, x, yUnderPlank - 0.004, armLen / 2, mats.goldMat);
  // Decorative front tip lip
  addBox(0.022, 0.016, 0.008, x, yUnderPlank - 0.008, armLen, mats.goldMat);
  // Diagonal slim brace
  const pA = new ctx.THREE.Vector3(x, yUnderPlank - drop * 0.78, 0.008);
  const pB = new ctx.THREE.Vector3(x, yUnderPlank - 0.008, armLen * 0.76);
  addBarBetween(ctx, pA, pB, 0.010, 0.008, mats.goldMat);
  // Brass screw heads
  addCyl(0.0042, 0.0042, 0.006, 10, x, yUnderPlank - drop * 0.22, 0.010, mats.goldMat, Math.PI / 2, 0, 0);
  addCyl(0.0042, 0.0042, 0.006, 10, x, yUnderPlank - drop * 0.85, 0.010, mats.goldMat, Math.PI / 2, 0, 0);
}

function addBlackIndustrialBracket(ctx, x, yUnderPlank, d, drop = 0.18) {
  const { THREE, mats, addBox, addCyl } = ctx;
  const armLen = Math.min(d - 0.015, 0.235);
  // Forged flat wall strap
  addBox(0.032, drop, 0.009, x, yUnderPlank - drop / 2, 0.0045, mats.darkMetal);
  // Bottom horizontal bar
  addBox(0.032, 0.009, armLen, x, yUnderPlank - 0.0045, armLen / 2, mats.darkMetal);
  // Forged upturned front lip hugging plank edge
  addBox(0.032, 0.044, 0.008, x, yUnderPlank + 0.013, armLen + 0.003, mats.darkMetal);
  // Diagonal strut
  const pA = new THREE.Vector3(x, yUnderPlank - drop * 0.82, 0.009);
  const pB = new THREE.Vector3(x, yUnderPlank - 0.009, armLen * 0.78);
  addBarBetween(ctx, pA, pB, 0.014, 0.009, mats.darkMetal);
  // Hex rivets
  addCyl(0.0055, 0.0055, 0.008, 6, x, yUnderPlank - drop * 0.28, 0.011, mats.darkMetal, Math.PI / 2, 0, 0);
  addCyl(0.0055, 0.0055, 0.008, 6, x, yUnderPlank - drop * 0.84, 0.011, mats.darkMetal, Math.PI / 2, 0, 0);
}

function addHardcoverBook(ctx, bw, bh, bd, coverMat, pageMat, foilMat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const { THREE, RoundedBoxGeometry, group } = ctx;
  const bGroup = new THREE.Group();
  bGroup.position.set(x, y, z);
  bGroup.rotation.set(rx, ry, rz);

  const boardT = Math.min(0.0045, bh * 0.14);
  const pageH = Math.max(0.006, bh - boardT * 2);

  // Top & bottom cover boards
  const bGeo = new RoundedBoxGeometry(bw, boardT, bd, 2, 0.0012);
  const topBoard = new THREE.Mesh(bGeo, coverMat);
  topBoard.position.y = bh / 2 - boardT / 2;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;
  bGroup.add(topBoard);

  const botBoard = new THREE.Mesh(bGeo, coverMat);
  botBoard.position.y = -bh / 2 + boardT / 2;
  botBoard.castShadow = true;
  botBoard.receiveShadow = true;
  bGroup.add(botBoard);

  // Rounded spine on +Z edge
  const spineGeo = new RoundedBoxGeometry(bw, bh, boardT * 1.45, 2, boardT * 0.65);
  const spine = new THREE.Mesh(spineGeo, coverMat);
  spine.position.set(0, 0, bd / 2 - boardT * 0.45);
  spine.castShadow = true;
  spine.receiveShadow = true;
  bGroup.add(spine);

  // Slightly inset paper page block
  const pGeo = new THREE.BoxGeometry(bw - 0.008, pageH, bd - boardT * 1.8);
  const pages = new THREE.Mesh(pGeo, pageMat);
  pages.position.set(0, 0, -boardT * 0.45);
  pages.castShadow = true;
  pages.receiveShadow = true;
  bGroup.add(pages);

  // Subtle gold foil title stripes on spine
  if (foilMat) {
    const fGeo = new THREE.BoxGeometry(bw * 0.56, Math.max(0.002, bh * 0.12), 0.002);
    const f1 = new THREE.Mesh(fGeo, foilMat);
    f1.position.set(0, 0, bd / 2 + boardT * 0.28);
    bGroup.add(f1);

    const f2 = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.12, bh * 0.48, 0.002), foilMat);
    f2.position.set(-bw * 0.37, 0, bd / 2 + boardT * 0.28);
    bGroup.add(f2);
  }

  group.add(bGroup);
  return bGroup;
}

function addPampasPlume(ctx, basePt, tipOffset, stemMat, plumeMats, scale = 1.0, seed = 1) {
  const { THREE, group } = ctx;
  const r = seededRand(seed);
  const midPt = new THREE.Vector3(
    basePt.x + tipOffset.x * 0.42,
    basePt.y + tipOffset.y * 0.58,
    basePt.z + tipOffset.z * 0.40
  );
  const endPt = new THREE.Vector3(
    basePt.x + tipOffset.x,
    basePt.y + tipOffset.y,
    basePt.z + tipOffset.z
  );
  const curve = new THREE.CatmullRomCurve3([basePt, midPt, endPt]);

  // Slender dried stalk
  const stalkGeo = new THREE.TubeGeometry(curve, 12, 0.0018 * scale, 5, false);
  const stalk = new THREE.Mesh(stalkGeo, stemMat);
  stalk.castShadow = true;
  group.add(stalk);

  // Feathery fanned blades distributed along upper 45% of stalk
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.011 * scale, 0.014 * scale, 0.002 * scale, 0.042 * scale);
  bladeShape.quadraticCurveTo(-0.009 * scale, 0.014 * scale, 0, 0);
  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 5);

  const count = 16;
  for (let i = 0; i < count; i++) {
    const t = 0.52 + (i / (count - 1)) * 0.47;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const taper = Math.sin(((t - 0.48) / 0.54) * Math.PI);
    const bMat = plumeMats[i % plumeMats.length];

    const blade = new THREE.Mesh(bladeGeo, bMat);
    blade.position.copy(p);
    // Align blade along tangent then fan outward around stem axis
    blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    blade.rotateY(i * 2.39996 + (r() - 0.5) * 0.45);
    blade.rotateX(0.32 + (1 - taper) * 0.25 + (r() - 0.5) * 0.16);
    const s = (0.62 + taper * 0.65) * (0.9 + r() * 0.22);
    blade.scale.set(s, s * 1.15, 1);
    blade.castShadow = false;
    blade.receiveShadow = true;
    group.add(blade);
  }
}

// =============================================================================
// 1. PRATELEIRAS DE PAREDE (11)
// =============================================================================

function buildFloatingShelf(ctx, recipe) {
  const { w, d, mats, addBox, addRoundedBox } = ctx;
  const t = recipe.thickness || 0.040;
  const topY = recipe.topY ?? t / 2;
  const centerY = topY - t / 2;
  const plankMat = getShelfMaterial(ctx, recipe.style || 'wood');

  // Main plank flush at z = 0 protruding to +d
  addRoundedBox(w, t, d, 0.0045, 2, 0, centerY, d / 2, plankMat);

  // Subtle concealed rear steel mounting cleat flush at z = 0.004
  addBox(w - 0.08, Math.max(0.014, t * 0.46), 0.008, 0, centerY, 0.004, mats.darkMetal);

  // Subtle chamfer lip detail on extra-wide 120cm plank
  if (recipe.frontReveal) {
    addBox(w - 0.02, 0.003, 0.008, 0, centerY - t * 0.42, d - 0.008, mats.darkMetal);
  }
}

function buildBracketShelf(ctx, recipe) {
  const { w, d, addRoundedBox } = ctx;
  const t = recipe.thickness || 0.032;
  const topY = recipe.topY;
  const centerY = topY - t / 2;
  const bottomY = topY - t;
  const plankMat = getShelfMaterial(ctx, recipe.style || 'wood');

  addRoundedBox(w, t, d, 0.004, 2, 0, centerY, d / 2, plankMat);

  const bx = Math.min(w * 0.34, w / 2 - 0.09);
  if (recipe.bracket === 'gold') {
    addGoldLBracket(ctx, -bx, bottomY, d, recipe.drop || 0.16);
    addGoldLBracket(ctx, bx, bottomY, d, recipe.drop || 0.16);
  } else {
    addBlackIndustrialBracket(ctx, -bx, bottomY, d, recipe.drop || 0.18);
    addBlackIndustrialBracket(ctx, bx, bottomY, d, recipe.drop || 0.18);
  }
}

function buildPictureLedge(ctx, recipe) {
  const { w, d, addRoundedBox, addCyl, mats } = ctx;
  const topY = recipe.topY ?? -0.015;
  const baseT = 0.020;
  const baseCenterY = topY - baseT / 2; // -0.025
  const baseBottomY = topY - baseT;     // -0.035
  const plankMat = getShelfMaterial(ctx, 'painted');

  // Horizontal base deck (top exact at y = -0.015)
  addRoundedBox(w, baseT, d, 0.0025, 2, 0, baseCenterY, d / 2, plankMat);

  // Tall back wall lip (z = 0..0.016, y = -0.035..+0.035 => h = 0.07)
  const backH = 0.070;
  addRoundedBox(w, backH, 0.016, 0.0025, 2, 0, baseBottomY + backH / 2, 0.008, plankMat);

  // Low front retaining lip (z = d-0.016..d, y = -0.035..+0.010 => h = 0.045)
  const frontH = 0.045;
  addRoundedBox(w, frontH, 0.016, 0.0025, 2, 0, baseBottomY + frontH / 2, d - 0.008, plankMat);

  // Subtle recessed brass mounting plugs inside back lip
  for (const sx of [-w * 0.36, w * 0.36]) {
    addCyl(0.0045, 0.0045, 0.004, 10, sx, 0.012, 0.016, mats.goldMat, Math.PI / 2, 0, 0);
  }
}

function buildMultiTierWallShelf(ctx, recipe) {
  const { THREE, w, d, h, mats, addBox, addRoundedBox, addCyl } = ctx;
  const plankMat = getShelfMaterial(ctx, 'wood');
  const tops = recipe.surfaceHeights;
  const t = recipe.thickness || 0.030;
  const halfH = h / 2;
  const frameX = w / 2 - 0.022;
  const barW = 0.018;

  // Planks at exact topY positions
  for (const topY of tops) {
    const centerY = topY - t / 2;
    addRoundedBox(w, t, d, 0.0035, 2, 0, centerY, d / 2, plankMat);
    // Steel side supports hugging plank underside
    for (const sx of [-frameX, frameX]) {
      addBox(barW, 0.014, d - 0.018, sx, topY - t - 0.007, d / 2, mats.darkMetal);
    }
  }

  // Vertical side frame uprights (back flush at z = 0)
  for (const sx of [-frameX, frameX]) {
    // Back upright
    addBox(barW, h, 0.016, sx, 0, 0.008, mats.darkMetal);
    // Front upright
    addBox(barW, h, 0.016, sx, 0, d - 0.012, mats.darkMetal);
    // Top & bottom end caps
    addBox(barW, 0.014, d - 0.004, sx, halfH - 0.007, d / 2 - 0.002, mats.darkMetal);
    addBox(barW, 0.014, d - 0.004, sx, -halfH + 0.007, d / 2 - 0.002, mats.darkMetal);
    // Wall flange rivets near top and bottom
    addCyl(0.005, 0.005, 0.006, 8, sx, halfH - 0.035, 0.018, mats.goldMat, Math.PI / 2, 0, 0);
    addCyl(0.005, 0.005, 0.006, 8, sx, -halfH + 0.035, 0.018, mats.goldMat, Math.PI / 2, 0, 0);
  }

  // Rear diagonal cross-brace on triple / double shelves
  if (tops.length >= 2) {
    const lowY = tops[0] - t;
    const highY = tops[tops.length - 1];
    addBarBetween(ctx, new THREE.Vector3(-frameX, lowY, 0.008), new THREE.Vector3(frameX, highY, 0.008), 0.008, 0.006, mats.darkMetal);
    addBarBetween(ctx, new THREE.Vector3(frameX, lowY, 0.008), new THREE.Vector3(-frameX, highY, 0.008), 0.008, 0.006, mats.darkMetal);
  }
}

function buildCornerLShelf(ctx, recipe) {
  const { THREE, w, d, mats, addBox } = ctx;
  const plankMat = getShelfMaterial(ctx, 'wood');
  const arm = 0.22;
  const t = 0.036;
  const bevel = 0.002; // total = 0.040
  const hw = w / 2;

  // Shape coordinates in (sx, sy); rotated rx = +Math.PI/2 => (sx, -sz, sy)
  // So sy = 0 becomes z = 0 (back wall flush), sy = d becomes z = +d.
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, arm - 0.03);
  shape.quadraticCurveTo(hw, arm, hw - 0.03, arm);
  shape.lineTo(-hw + arm + 0.08, arm);
  shape.quadraticCurveTo(-hw + arm, arm, -hw + arm, arm + 0.08);
  shape.lineTo(-hw + arm, d - 0.03);
  shape.quadraticCurveTo(-hw + arm, d, -hw + arm - 0.03, d);
  shape.lineTo(-hw, d);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: t,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 14
  });
  // Center extrusion in Z around 0 so after +90 deg X rotation Y spans [-0.020, +0.020]
  geo.translate(0, 0, -t / 2);

  mkMesh(ctx, geo, plankMat, 0, 0, bevel, Math.PI / 2, 0, 0);

  // Subtle concealed wall mounting rails under back and left edges
  addBox(w - 0.08, 0.014, 0.008, 0.02, -0.012, 0.004, mats.darkMetal);
  addBox(0.008, 0.014, d - 0.08, -hw + 0.004, -0.012, d / 2 + 0.02, mats.darkMetal);
}

function buildLeatherStrapShelf(ctx, recipe) {
  const { THREE, w, d, mats, addRoundedBox, addCyl } = ctx;
  const topY = recipe.topY ?? -0.14;
  const t = 0.032;
  const centerY = topY - t / 2;   // -0.156
  const bottomY = topY - t;       // -0.172
  const plankMat = getShelfMaterial(ctx, 'wood');
  const leatherMat = ctx.mkMat('#8b5230', 0.78, 0.04, false);

  addRoundedBox(w, t, d, 0.004, 2, 0, centerY, d / 2, plankMat);

  // Two leather suspension loops hugging the plank and rising to brass wall pins
  const pinY = 0.23;
  const loopPts = [
    new THREE.Vector3(0, pinY, 0.010),
    new THREE.Vector3(0, topY + 0.05, 0.014),
    new THREE.Vector3(0, centerY, 0.010),
    new THREE.Vector3(0, bottomY - 0.005, 0.026),
    new THREE.Vector3(0, bottomY - 0.005, d * 0.5),
    new THREE.Vector3(0, bottomY - 0.004, d + 0.004),
    new THREE.Vector3(0, topY + 0.010, d + 0.006),
    new THREE.Vector3(0, topY + 0.095, d * 0.52),
    new THREE.Vector3(0, pinY, 0.016)
  ];
  const strapCurve = new THREE.CatmullRomCurve3(loopPts, false, 'catmullrom', 0.25);
  const strapGeo = new THREE.TubeGeometry(strapCurve, 36, 0.0045, 6, false);

  for (const sx of [-w * 0.34, w * 0.34]) {
    const strap = new THREE.Mesh(strapGeo, leatherMat);
    strap.scale.set(2.8, 1, 1);
    strap.position.x = sx;
    strap.castShadow = true;
    strap.receiveShadow = true;
    ctx.group.add(strap);

    // Brass mounting pin + cap at wall
    addCyl(0.011, 0.011, 0.024, 14, sx, pinY, 0.012, mats.goldMat, Math.PI / 2, 0, 0);
    addCyl(0.014, 0.014, 0.006, 14, sx, pinY, 0.024, mats.goldMat, Math.PI / 2, 0, 0);

    // Small brass rivet clamping front strap near top of wood
    addCyl(0.0045, 0.0045, 0.005, 10, sx, topY + 0.03, d * 0.87, mats.goldMat, 0.4, 0, 0);
  }
}

function buildDoubleNicheShelf(ctx, recipe) {
  const { w, d, mats, addBox, addRoundedBox } = ctx;
  const outerMat = getShelfMaterial(ctx, 'painted');
  const panelT = 0.025;
  // Top plank top exact at +0.17 => centerY = 0.1575, bottom = 0.145
  // Bottom plank top exact at -0.145 => centerY = -0.1575, bottom = -0.170
  const topY = 0.17;
  const botTopY = -0.145;
  const innerH = topY - panelT - botTopY; // 0.290
  const innerCenterY = (botTopY + (topY - panelT)) / 2; // 0.0

  addRoundedBox(w, panelT, d, 0.0028, 2, 0, topY - panelT / 2, d / 2, outerMat);
  addRoundedBox(w, panelT, d, 0.0028, 2, 0, botTopY - panelT / 2, d / 2, outerMat);

  // Left, right, and center vertical dividers
  for (const sx of [-w / 2 + panelT / 2, 0, w / 2 - panelT / 2]) {
    addRoundedBox(panelT, innerH, d, 0.002, 2, sx, innerCenterY, d / 2, outerMat);
  }

  // Warm natural wood recessed back panel flush at z = 0.004
  addBox(w - panelT * 2 + 0.006, innerH + 0.006, 0.008, 0, innerCenterY, 0.004, mats.warmWood);
}

// =============================================================================
// 2. ESTANTES MULTI-ANDARES DE PISO (3)
// =============================================================================

function buildLadderBookcase4(ctx, recipe) {
  const { THREE, w, d, h, mats, addBox, addRoundedBox, addCyl } = ctx;
  const plankMat = getShelfMaterial(ctx, 'wood');
  const tops = recipe.surfaceHeights; // [0.22, 0.62, 1.02, 1.40]
  const t = 0.026;
  const sideX = w / 2 - 0.016;
  const backZ = -d / 2 + 0.018;      // -0.182
  const frontBotZ = d / 2 - 0.014;   // +0.186
  const frontTopZ = -0.032;

  const frontZAt = (y) => frontBotZ + (y / h) * (frontTopZ - frontBotZ);

  // Leaning steel ladder frames on left and right
  for (const sx of [-sideX, sideX]) {
    // Vertical back rail
    addBox(0.020, h, 0.020, sx, h / 2, backZ, mats.darkMetal);
    // Angled front rail
    addBarBetween(
      ctx,
      new THREE.Vector3(sx, 0.008, frontBotZ),
      new THREE.Vector3(sx, h - 0.006, frontTopZ),
      0.020, 0.020, mats.darkMetal
    );
    // Top cap crossbar joining rear and front rails
    addBox(0.020, 0.018, Math.abs(frontTopZ - backZ) + 0.02, sx, h - 0.009, (backZ + frontTopZ) / 2, mats.darkMetal);
    // Rubber floor glides
    addCyl(0.012, 0.013, 0.010, 10, sx, 0.005, backZ, mats.darkMetal);
    addCyl(0.012, 0.013, 0.010, 10, sx, 0.005, frontBotZ, mats.darkMetal);
  }

  // Top rear stabilizer crossbar
  addBox(w - 0.032, 0.018, 0.014, 0, h - 0.04, backZ, mats.darkMetal);

  // Four graduated shelves seated exactly at surfaceHeights
  const plankW = w - 0.052;
  for (const topY of tops) {
    const centerY = topY - t / 2;
    const fz = frontZAt(centerY) - 0.006;
    const bz = backZ + 0.010;
    const sd = Math.max(0.14, fz - bz);
    const cz = (fz + bz) / 2;

    addRoundedBox(plankW, t, sd, 0.003, 2, 0, centerY, cz, plankMat);
    // Low raised rear wood lip behind plank
    addBox(plankW, 0.018, 0.010, 0, topY + 0.009, bz + 0.005, plankMat);

    // Side metal support bars directly beneath each shelf
    for (const sx of [-sideX, sideX]) {
      addBox(0.016, 0.012, sd + 0.012, sx, topY - t - 0.006, cz, mats.darkMetal);
    }
  }
}

function buildOpenBookcase5(ctx, recipe) {
  const { THREE, w, d, h, mats, addBox, addRoundedBox, addCyl } = ctx;
  const plankMat = getShelfMaterial(ctx, 'wood');
  const tops = recipe.surfaceHeights; // [0.16, 0.54, 0.92, 1.30, 1.68]
  const t = 0.030;
  const postS = 0.022;
  const px = w / 2 - postS / 2 - 0.002;
  const pz = d / 2 - postS / 2 - 0.002;

  // Four vertical tubular steel corner posts
  for (const sx of [-px, px]) {
    for (const sz of [-pz, pz]) {
      addBox(postS, h - 0.010, postS, sx, (h - 0.010) / 2 + 0.010, sz, mats.darkMetal);
      // Leveling foot pad resting at y = 0
      addCyl(0.013, 0.014, 0.010, 10, sx, 0.005, sz, mats.darkMetal);
      // Subtle brass top finial cap
      addBox(postS + 0.004, 0.006, postS + 0.004, sx, h + 0.001, sz, mats.goldMat);
    }
  }

  // Five shelves with exact top surfaces
  const plankW = w - postS * 2 + 0.008;
  const plankD = d - 0.012;
  for (const topY of tops) {
    const centerY = topY - t / 2;
    addRoundedBox(plankW, t, plankD, 0.0032, 2, 0, centerY, 0, plankMat);
    // Side horizontal steel bars underneath each plank
    for (const sx of [-px, px]) {
      addBox(0.016, 0.014, d - postS * 1.6, sx, topY - t - 0.007, 0, mats.darkMetal);
    }
  }

  // Rear structural X-bracing bars between tier 1 and tier 4
  const braceZ = -pz;
  const lowY = tops[0];
  const midY = tops[2];
  const highY = tops[3];
  addBarBetween(ctx, new THREE.Vector3(-px, lowY, braceZ), new THREE.Vector3(px, midY, braceZ), 0.008, 0.006, mats.darkMetal);
  addBarBetween(ctx, new THREE.Vector3(px, lowY, braceZ), new THREE.Vector3(-px, midY, braceZ), 0.008, 0.006, mats.darkMetal);
  addBarBetween(ctx, new THREE.Vector3(-px, midY, braceZ), new THREE.Vector3(px, highY, braceZ), 0.008, 0.006, mats.darkMetal);
  addBarBetween(ctx, new THREE.Vector3(px, midY, braceZ), new THREE.Vector3(-px, highY, braceZ), 0.008, 0.006, mats.darkMetal);
}

function buildLowBookcase2(ctx, recipe) {
  const { w, d, mats, addBox, addRoundedBox, addCyl } = ctx;
  const plankMat = getShelfMaterial(ctx, 'painted');
  const botTop = 0.24;
  const botT = 0.030;
  const topTop = 0.74;
  const topT = 0.032;

  // Lower & upper planks exact at surfaceHeights [0.24, 0.74]
  addRoundedBox(w, botT, d, 0.004, 2, 0, botTop - botT / 2, 0, plankMat);
  addRoundedBox(w, topT, d, 0.004, 2, 0, topTop - topT / 2, 0, plankMat);

  // Subtle rear edge lip rising to y = 0.76 while leaving 96% of 0.74 top completely flat
  addBox(w - 0.02, 0.020, 0.012, 0, topTop + 0.010, -d / 2 + 0.006, plankMat);

  // Four slim brushed-brass-tipped oak/painted legs
  const lx = w / 2 - 0.06;
  const lz = d / 2 - 0.045;
  const legH = topTop - topT;
  for (const sx of [-lx, lx]) {
    for (const sz of [-lz, lz]) {
      // Lower brass ferrule foot from y = 0 to 0.05
      addCyl(0.0125, 0.0105, 0.05, 12, sx, 0.025, sz, mats.goldMat);
      // Tapered leg rising to underside of top plank
      addCyl(0.015, 0.0125, legH - 0.05, 12, sx, 0.05 + (legH - 0.05) / 2, sz, mats.darkMetal);
    }
  }

  // Asymmetric sculptural wooden divider between lower and upper tiers
  const divH = (topTop - topT) - botTop;
  addRoundedBox(0.026, divH, d - 0.04, 0.002, 2, -w * 0.14, botTop + divH / 2, 0, plankMat);
  // Subtle companion brass vertical rod opposite side
  addCyl(0.006, 0.006, divH, 10, w * 0.24, botTop + divH / 2, -d * 0.26, mats.goldMat);
}

// =============================================================================
// 3. OBJETOS DECORATIVOS DE PRATELEIRA (18)
// =============================================================================

function buildBookStack(ctx) {
  const { mkMat, mats } = ctx;
  const pageMat = mkMat('#f4efe4', 0.92, 0.0, false);
  const c1 = ctx.mkPbr('fabric', ctx.colorHex, { tint: true, roughness: 0.85, metalness: 0.02 });
  const c2 = mkMat('#7e9384', 0.82, 0.02, false);
  const c3 = mkMat('#b97a5c', 0.82, 0.02, false);

  const h1 = 0.044;
  const h2 = 0.040;
  const h3 = 0.036;
  addHardcoverBook(ctx, 0.235, h1, 0.172, c1, pageMat, mats.goldMat, 0, h1 / 2, 0, 0, -0.05, 0);
  addHardcoverBook(ctx, 0.210, h2, 0.156, c2, pageMat, mats.goldMat, -0.005, h1 + h2 / 2, 0.002, 0, 0.07, 0);
  addHardcoverBook(ctx, 0.184, h3, 0.140, c3, pageMat, mats.goldMat, 0.004, h1 + h2 + h3 / 2, -0.003, 0, -0.04, 0);
}

function buildBooksWithBookend(ctx) {
  const { THREE, mkMat, mats, addRoundedBox, addTorus } = ctx;
  const pageMat = mkMat('#f4efe4', 0.92, 0.0, false);
  const bookendMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.74, metalness: 0.03 });
  const palette = ['#6f8574', '#b87659', '#313c4b', '#d9cbb8', '#5e7386'];
  const specs = [
    { h: 0.218, t: 0.030, d: 0.162 },
    { h: 0.200, t: 0.026, d: 0.150 },
    { h: 0.228, t: 0.034, d: 0.168 },
    { h: 0.190, t: 0.024, d: 0.144 },
    { h: 0.212, t: 0.030, d: 0.158 }
  ];

  // Thin left retainer plate
  addRoundedBox(0.012, 0.12, 0.14, 0.002, 2, -0.124, 0.060, 0, mats.darkMetal);

  let cursorX = -0.114;
  specs.forEach((b, i) => {
    const cx = cursorX + b.t / 2;
    cursorX += b.t + 0.002;
    const cov = mkMat(palette[i], 0.80, 0.02, false);
    // Build standing book: rotate horizontally laid book around Z by 90 deg
    addHardcoverBook(ctx, b.h, b.t, b.d, cov, pageMat, mats.goldMat, cx, b.h / 2, (i % 2 === 0 ? 0.004 : -0.004), 0, 0, Math.PI / 2);
  });

  // Sculptural arched travertine bookend on right side
  const endX = cursorX + 0.038;
  addRoundedBox(0.072, 0.018, 0.115, 0.003, 2, endX, 0.009, 0, bookendMat);
  const arch = addTorus(0.042, 0.016, 12, 24, endX, 0.018, 0, bookendMat, 0, Math.PI / 2, 0, Math.PI);
  // Subtle rounded inner pillar so arch meets base smoothly
  arch.position.set(endX, 0.018, 0);
  const stopBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.105, 0.100), bookendMat);
  stopBar.position.set(cursorX + 0.008, 0.060, 0);
  stopBar.castShadow = true;
  stopBar.receiveShadow = true;
  ctx.group.add(stopBar);
}

function buildDonutVase(ctx) {
  const { THREE, addCyl } = ctx;
  const ceramicMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.78, metalness: 0.02 });
  const darkHoleMat = ctx.mkMat('#221f1c', 0.95, 0.0, false);

  // Subtle flat foot resting at y = 0
  addCyl(0.042, 0.048, 0.014, 24, 0, 0.007, 0, ceramicMat);

  // Sculptural hollow ceramic torus stretched slightly vertically
  const torusGeo = new THREE.TorusGeometry(0.064, 0.0285, 20, 44);
  const ring = mkMesh(ctx, torusGeo, ceramicMat, 0, 0.106, 0, 0, 0, 0);
  ring.scale.set(0.98, 1.12, 0.88);

  // Flared ceramic neck lip at apex (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.013, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.020, 0.018),
    new THREE.Vector2(0.024, 0.028),
    new THREE.Vector2(0.018, 0.028),
    new THREE.Vector2(0.013, 0.010)
  ];
  const neckGeo = new THREE.LatheGeometry(pts, 24);
  mkMesh(ctx, neckGeo, ceramicMat, 0, 0.191, 0);
  addCyl(0.015, 0.015, 0.004, 18, 0, 0.214, 0, darkHoleMat);
}

function buildTrioPampas(ctx) {
  const { THREE, addCyl } = ctx;
  const mainCeramic = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.72, metalness: 0.02 });
  const warmCeramic = ctx.mkMat('#d5c4ae', 0.76, 0.02, false);
  const clayCeramic = ctx.mkMat('#b8896f', 0.78, 0.02, false);
  const holeMat = ctx.mkMat('#221f1d', 0.95, 0.0, false);

  const stemMat = ctx.mkMat('#a0845f', 0.86, 0.0, false);
  const plumeMats = [
    new THREE.MeshStandardMaterial({ color: '#e8dcc6', roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: '#d7c3a3', roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: '#f1e9da', roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide })
  ];

  // Helper to lathe a vase resting cleanly at y = 0
  const makeVase = (profile, x, z, mat) => {
    const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(pts, 24);
    mkMesh(ctx, geo, mat, x, 0, z);
    const [topR, topY] = profile[profile.length - 1];
    addCyl(Math.max(0.008, topR * 0.78), Math.max(0.008, topR * 0.78), 0.004, 16, x, topY - 0.006, z, holeMat);
    return topY;
  };

  // Left tall ribbed bottle
  const topL = makeVase([
    [0.024, 0.0], [0.036, 0.02], [0.042, 0.06], [0.038, 0.11], [0.020, 0.14], [0.017, 0.175], [0.021, 0.185]
  ], -0.075, -0.012, mainCeramic);

  // Center squat amphora
  const topC = makeVase([
    [0.028, 0.0], [0.046, 0.025], [0.050, 0.062], [0.038, 0.095], [0.019, 0.118], [0.023, 0.128]
  ], 0.008, 0.018, warmCeramic);

  // Right slim bud vase
  const topR = makeVase([
    [0.020, 0.0], [0.028, 0.035], [0.026, 0.088], [0.015, 0.125], [0.018, 0.145]
  ], 0.088, -0.010, clayCeramic);

  // Feathery arched pampas stems rising from each vase
  addPampasPlume(ctx, new THREE.Vector3(-0.075, topL - 0.02, -0.012), new THREE.Vector3(-0.045, 0.185, -0.012), stemMat, plumeMats, 1.05, 11);
  addPampasPlume(ctx, new THREE.Vector3(-0.075, topL - 0.02, -0.012), new THREE.Vector3(0.028, 0.165, 0.018), stemMat, plumeMats, 0.90, 22);
  addPampasPlume(ctx, new THREE.Vector3(0.008, topC - 0.02, 0.018), new THREE.Vector3(-0.015, 0.195, -0.010), stemMat, plumeMats, 1.10, 33);
  addPampasPlume(ctx, new THREE.Vector3(0.008, topC - 0.02, 0.018), new THREE.Vector3(0.045, 0.158, 0.022), stemMat, plumeMats, 0.85, 44);
  addPampasPlume(ctx, new THREE.Vector3(0.088, topR - 0.02, -0.010), new THREE.Vector3(0.032, 0.190, -0.015), stemMat, plumeMats, 0.98, 55);
}

function buildAmberCandle(ctx) {
  const { THREE, mats, addCyl, addTorus } = ctx;
  const amberGlass = makeTintStd(ctx, {
    color: ctx.colorHex,
    roughness: 0.14,
    metalness: 0.10,
    transparent: true,
    opacity: 0.78
  });
  const waxMat = ctx.mkMat('#f4ecdc', 0.86, 0.0, false);
  const wickMat = ctx.mkMat('#1e1c1a', 0.92, 0.0, false);
  const flameMat = new THREE.MeshStandardMaterial({
    color: '#ffdd88',
    emissive: '#ffaa44',
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.0
  });

  // Soy wax fill inside jar
  addCyl(0.042, 0.040, 0.072, 24, 0, 0.044, 0, waxMat);

  // Outer apothecary amber glass jar
  const pts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.049, 0.008),
    new THREE.Vector2(0.049, 0.092),
    new THREE.Vector2(0.045, 0.102),
    new THREE.Vector2(0.041, 0.102)
  ];
  const jarGeo = new THREE.LatheGeometry(pts, 28);
  mkMesh(ctx, jarGeo, amberGlass, 0, 0, 0, 0, 0, 0, false, true);

  // Slim brass rim band
  addTorus(0.0455, 0.0022, 8, 28, 0, 0.100, 0, mats.goldMat, Math.PI / 2, 0, 0);

  // Minimalist curved paper front label
  const labelGeo = new THREE.CylinderGeometry(0.0498, 0.0498, 0.048, 20, 1, true, -0.78, 1.56);
  const labelMat = new THREE.MeshStandardMaterial({
    map: getCandleLabelTex(THREE),
    roughness: 0.88,
    metalness: 0.0
  });
  mkMesh(ctx, labelGeo, labelMat, 0, 0.050, 0, 0, 0, 0, false, true);

  // Cotton wick & warm tiny flame
  addCyl(0.0014, 0.0016, 0.015, 8, 0, 0.086, 0, wickMat);
  const flame = mkMesh(ctx, new THREE.SphereGeometry(0.006, 10, 8), flameMat, 0, 0.100, 0, 0, 0, 0, false, false);
  flame.scale.set(0.65, 1.75, 0.65);
}

function buildReedDiffuser(ctx) {
  const { THREE, mats, addCyl } = ctx;
  const ceramicMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.48, metalness: 0.03 });
  const reedMat = ctx.mkMat('#b99768', 0.82, 0.0, false);

  const pts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.045, 0.018),
    new THREE.Vector2(0.045, 0.072),
    new THREE.Vector2(0.026, 0.098),
    new THREE.Vector2(0.016, 0.108),
    new THREE.Vector2(0.018, 0.122),
    new THREE.Vector2(0.012, 0.122)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(pts, 28), ceramicMat, 0, 0, 0);

  // Brass neck collar ring
  addCyl(0.0195, 0.0195, 0.014, 22, 0, 0.114, 0, mats.goldMat);

  // Minimal front label band
  const labelGeo = new THREE.CylinderGeometry(0.0456, 0.0456, 0.034, 18, 1, true, -0.72, 1.44);
  const labelMat = new THREE.MeshStandardMaterial({ map: getCandleLabelTex(THREE), roughness: 0.86, metalness: 0.0 });
  mkMesh(ctx, labelGeo, labelMat, 0, 0.046, 0, 0, 0, 0, false, true);

  // 7 gently curved rattan diffuser reeds fanning out cleanly to y = 0.24
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const spread = 0.028 + (i % 2) * 0.016;
    const topH = 0.215 + (i % 3) * 0.012;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.004, 0.095, Math.sin(a) * 0.004),
      new THREE.Vector3(Math.cos(a) * spread * 0.55, 0.165, Math.sin(a) * spread * 0.55),
      new THREE.Vector3(Math.cos(a) * spread, topH, Math.sin(a) * spread)
    ]);
    mkMesh(ctx, new THREE.TubeGeometry(curve, 10, 0.0018, 5, false), reedMat);
  }
}

function buildDoublePhotoFrame(ctx) {
  const { THREE, RoundedBoxGeometry, group, mats, textures } = ctx;
  const frameMat = ctx.mkPbr('wood', ctx.colorHex, { tint: true, roughness: 0.62, metalness: 0.03 });
  const backMat = ctx.mkMat('#2a2623', 0.86, 0.04, false);
  const passeMat = ctx.mkMat('#f7f4ee', 0.90, 0.0, false);

  const fw = 0.128;
  const fh = 0.194;
  const fd = 0.016;
  const border = 0.012;

  const makePanel = (photoTex, fallbackCol, side) => {
    const p = new THREE.Group();
    const ang = side * -0.24; // gentle V facing +Z
    p.position.set(0, fh / 2, 0);
    p.rotation.y = ang;

    const ox = side * (fw / 2 + 0.002);
    // Solid backing board
    const back = new THREE.Mesh(new THREE.BoxGeometry(fw - 0.004, fh - 0.004, 0.004), backMat);
    back.position.set(ox, 0, -fd / 2 + 0.002);
    back.castShadow = true;
    p.add(back);

    // 4 frame molding rails
    const hRail = new RoundedBoxGeometry(fw, border, fd, 2, 0.002);
    const vRail = new RoundedBoxGeometry(border, fh - border * 2, fd, 2, 0.002);
    const topR = new THREE.Mesh(hRail, frameMat);
    topR.position.set(ox, fh / 2 - border / 2, 0);
    topR.castShadow = true;
    p.add(topR);
    const botR = new THREE.Mesh(hRail, frameMat);
    botR.position.set(ox, -fh / 2 + border / 2, 0);
    botR.castShadow = true;
    p.add(botR);
    const lR = new THREE.Mesh(vRail, frameMat);
    lR.position.set(ox - fw / 2 + border / 2, 0, 0);
    lR.castShadow = true;
    p.add(lR);
    const rR = new THREE.Mesh(vRail, frameMat);
    rR.position.set(ox + fw / 2 - border / 2, 0, 0);
    rR.castShadow = true;
    p.add(rR);

    // Cream passe-partout mat
    const matPlane = new THREE.Mesh(new THREE.PlaneGeometry(fw - border * 1.9, fh - border * 1.9), passeMat);
    matPlane.position.set(ox, 0, 0.0005);
    p.add(matPlane);

    // Artwork print using studio textures
    const artMat = photoTex
      ? new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.42, metalness: 0.0 })
      : new THREE.MeshStandardMaterial({ color: fallbackCol, roughness: 0.55, metalness: 0.0 });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(fw - border * 3.4, fh - border * 3.8), artMat);
    art.position.set(ox, 0, 0.002);
    p.add(art);

    // Subtle glossy glass reflection plane
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(fw - border * 2, fh - border * 2),
      new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.16 })
    );
    glass.position.set(ox, 0, 0.0048);
    p.add(glass);

    group.add(p);
  };

  makePanel(textures?.texBotanical, '#7b947f', -1);
  makePanel(textures?.texToucan, '#c98a5f', 1);

  // Two brass hinges joining center seam
  for (const hy of [0.055, 0.140]) {
    ctx.addCyl(0.0038, 0.0038, 0.018, 10, 0, hy, -0.002, mats.goldMat);
  }
}

function buildSculpturalKnot(ctx) {
  const { THREE } = ctx;
  const stoneMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.78, metalness: 0.02 });
  const geo = new THREE.TorusKnotGeometry(0.05, 0.015, 36, 8);
  const knot = mkMesh(ctx, geo, stoneMat, 0, 0.075, 0, 0.55, 0.35, 0);
  // Precisely seat bottom on y = 0 after rotation
  knot.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(knot);
  knot.position.y -= bb.min.y;
}

function buildTravertineArch(ctx) {
  const { THREE, addSphere } = ctx;
  const travMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.80, metalness: 0.02 });
  const accentBrass = ctx.mats.goldMat;

  const outerR = 0.088;
  const innerR = 0.044;
  const legH = 0.125;

  const shape = new THREE.Shape();
  shape.moveTo(-outerR, 0);
  shape.lineTo(-outerR, legH);
  shape.absarc(0, legH, outerR, Math.PI, 0, true);
  shape.lineTo(outerR, 0);
  shape.lineTo(innerR, 0);
  shape.lineTo(innerR, legH);
  shape.absarc(0, legH, innerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 24
  });
  geo.translate(0, 0, -0.029);
  const arch = mkMesh(ctx, geo, travMat, 0, 0, 0);
  seatGeoOnY(arch, 0);

  // Delicate brushed brass sphere resting inside arch cavity
  addSphere(0.022, 18, 0, 0.022, 0, accentBrass);
}

function buildRetroDeskClock(ctx) {
  const { THREE, mats, addCyl, addTorus, addBox } = ctx;
  const bodyMat = ctx.mkPbr('metal', ctx.colorHex, { tint: true, roughness: 0.34, metalness: 0.45 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: getClockDialTex(THREE),
    roughness: 0.55,
    metalness: 0.0
  });
  const handMat = ctx.mkMat('#1e293b', 0.4, 0.6, false);

  const r = 0.062;
  const cy = 0.076;

  // Two angled brass peg feet resting flush at y = 0
  addRodBetween(ctx, new THREE.Vector3(-0.044, 0.003, 0), new THREE.Vector3(-0.026, 0.026, 0), 0.005, mats.goldMat, 10);
  addRodBetween(ctx, new THREE.Vector3(0.044, 0.003, 0), new THREE.Vector3(0.026, 0.026, 0), 0.005, mats.goldMat, 10);

  // Main cylindrical drum body
  addCyl(r, r, 0.054, 32, 0, cy, 0, bodyMat, Math.PI / 2, 0, 0);

  // Brass front bezel ring
  addTorus(r - 0.002, 0.005, 10, 32, 0, cy, 0.027, mats.goldMat);

  // Crisp clock dial
  const dial = mkMesh(ctx, new THREE.CircleGeometry(r - 0.005, 28), faceMat, 0, cy, 0.028, 0, 0, 0, false, true);
  void dial;

  // Clock hands (10:10 iconic pose)
  addBox(0.0032, 0.028, 0.002, -0.008, cy + 0.006, 0.030, handMat, 0, 0, 0.92);
  addBox(0.0024, 0.040, 0.002, 0.011, cy + 0.010, 0.031, handMat, 0, 0, -0.82);
  addCyl(0.004, 0.004, 0.005, 10, 0, cy, 0.0315, mats.goldMat, Math.PI / 2, 0, 0);

  // Glossy protective glass lens
  mkMesh(
    ctx,
    new THREE.CircleGeometry(r - 0.004, 24),
    new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.06, metalness: 0.16, transparent: true, opacity: 0.18 }),
    0, cy, 0.033, 0, 0, 0, false, false
  );

  // Twin brass bells + arched top handle
  for (const sx of [-0.042, 0.042]) {
    const bell = mkMesh(ctx, new THREE.SphereGeometry(0.019, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.goldMat, sx, cy + 0.056, 0, 0, 0, -sx * 11);
    void bell;
  }
  addTorus(0.042, 0.003, 8, 20, 0, cy + 0.048, 0, mats.goldMat, 0, 0, 0, Math.PI);
  // Hammer knob center
  addCyl(0.004, 0.004, 0.018, 8, 0, cy + 0.068, 0, mats.goldMat);
}

function buildLinenBox(ctx) {
  const { mats, addRoundedBox, addBox, addCyl } = ctx;
  const linenMat = ctx.mkPbr('fabric', ctx.colorHex, { tint: true, roughness: 0.90, metalness: 0.01 });
  const leatherMat = ctx.mkMat('#8b5230', 0.72, 0.04, false);
  const tagMat = ctx.mkMat('#faf6ee', 0.90, 0.0, false);

  // Base box
  addRoundedBox(0.246, 0.100, 0.178, 0.006, 2, 0, 0.050, 0, linenMat);
  // Slightly overlapping lift-off lid
  addRoundedBox(0.258, 0.032, 0.188, 0.006, 2, 0, 0.112, 0, linenMat);
  // Subtle recessed dark seam shadow band
  addBox(0.248, 0.003, 0.180, 0, 0.095, 0, mats.darkMetal);

  // Brass label frame + cream tag on front
  addBox(0.062, 0.028, 0.005, 0, 0.058, 0.090, mats.goldMat);
  addBox(0.050, 0.018, 0.004, 0, 0.058, 0.092, tagMat);

  // Stitched leather pull tab + brass rivet
  addRoundedBox(0.022, 0.034, 0.006, 0.003, 2, 0, 0.098, 0.096, leatherMat, 0.12, 0, 0);
  addCyl(0.0036, 0.0036, 0.004, 10, 0, 0.108, 0.099, mats.goldMat, Math.PI / 2, 0, 0);
}

function buildMushroomLamp(ctx) {
  const { THREE, mats, addPointLight, addCyl } = ctx;
  const stemMat = ctx.mkMat('#f2ece1', 0.34, 0.06, false);

  // Glowing tintable dome shade
  const domeMat = makeTintStd(ctx, {
    color: ctx.colorHex,
    emissive: ctx.colorHex,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.02
  });

  // Flared trumpet base resting cleanly at y = 0
  const basePts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.058, 0.008),
    new THREE.Vector2(0.044, 0.028),
    new THREE.Vector2(0.028, 0.072),
    new THREE.Vector2(0.024, 0.128),
    new THREE.Vector2(0.030, 0.148)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(basePts, 28), stemMat, 0, 0, 0);

  // Brass base trim ring
  addCyl(0.0595, 0.0595, 0.006, 28, 0, 0.003, 0, mats.goldMat);

  // Smooth mushroom dome shade curving inward at bottom rim
  const domePts = [
    new THREE.Vector2(0.030, 0.142),
    new THREE.Vector2(0.082, 0.142),
    new THREE.Vector2(0.091, 0.150),
    new THREE.Vector2(0.090, 0.172),
    new THREE.Vector2(0.078, 0.202),
    new THREE.Vector2(0.052, 0.226),
    new THREE.Vector2(0.018, 0.236),
    new THREE.Vector2(0.002, 0.237)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(domePts, 32), domeMat, 0, 0, 0);

  // Brass apex finial button
  addCyl(0.008, 0.008, 0.006, 14, 0, 0.238, 0, mats.goldMat);

  // Warm point light (automatically skipped when forPreview is true)
  addPointLight(ctx.colorHex, 1.1, 3.2, 1.8, 0, 0.16, 0);
}

function buildMinimalGlobe(ctx) {
  const { THREE, mats, addTorus, addCyl } = ctx;
  const globeMat = makeTintStd(ctx, {
    color: ctx.colorHex,
    map: getGlobeTex(THREE),
    roughness: 0.56,
    metalness: 0.04
  });

  // Weighted stepped brushed-brass round base resting at y = 0
  const basePts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.054, 0.0),
    new THREE.Vector2(0.054, 0.012),
    new THREE.Vector2(0.042, 0.020),
    new THREE.Vector2(0.011, 0.026),
    new THREE.Vector2(0.009, 0.068)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(basePts, 28), mats.goldMat, 0, 0, 0);

  const centerY = 0.160;
  const r = 0.076;
  const tilt = 0.41; // ~23.5 deg axial tilt

  // Tilted meridian group
  const tiltGroup = new THREE.Group();
  tiltGroup.position.set(0, centerY, 0);
  tiltGroup.rotation.z = tilt;

  // Globe sphere
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 22), globeMat);
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  tiltGroup.add(sphere);

  // Slender meridian C-arm cradling sphere
  const arc = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.0038, 10, 32, Math.PI * 1.12), mats.goldMat);
  arc.rotation.z = -Math.PI * 0.56;
  arc.castShadow = true;
  tiltGroup.add(arc);

  // Axis pivot pins top & bottom
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, r * 2 + 0.028, 10), mats.goldMat);
  tiltGroup.add(pin);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), mats.goldMat);
  knob.position.y = r + 0.015;
  tiltGroup.add(knob);

  ctx.group.add(tiltGroup);

  // Subtle brass connector collar linking vertical stem to meridian bottom
  addCyl(0.009, 0.009, 0.014, 12, 0, 0.070, 0, mats.goldMat);
  void addTorus;
}

function buildIncenseHolder(ctx) {
  const { THREE, mats, addCyl } = ctx;
  const woodMat = getShelfMaterial(ctx, 'wood');
  const stickMat = ctx.mkMat('#4f3829', 0.88, 0.0, false);
  const ashMat = ctx.mkMat('#a7a29b', 0.96, 0.0, false);
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#ff6622',
    emissive: '#ff4411',
    emissiveIntensity: 1.4,
    roughness: 0.4
  });
  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#f2f0ec',
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.28
  });

  // Curved canoe-shaped wooden ash-catcher tray
  const shape = new THREE.Shape();
  shape.moveTo(-0.118, 0.020);
  shape.quadraticCurveTo(-0.085, 0.002, 0, 0.0);
  shape.quadraticCurveTo(0.085, 0.002, 0.118, 0.016);
  shape.lineTo(0.110, 0.022);
  shape.quadraticCurveTo(0.065, 0.010, 0, 0.009);
  shape.quadraticCurveTo(-0.065, 0.010, -0.108, 0.026);
  shape.closePath();

  const boatGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 16
  });
  boatGeo.translate(0, 0, -0.018);
  const boat = mkMesh(ctx, boatGeo, woodMat, 0, 0, 0);
  seatGeoOnY(boat, 0);

  // Brass insert seat on left end
  addCyl(0.006, 0.007, 0.007, 10, -0.095, 0.021, 0, mats.goldMat);

  // Angled incense stick + glowing ember tip
  const p0 = new THREE.Vector3(-0.095, 0.022, 0);
  const p1 = new THREE.Vector3(0.068, 0.056, 0);
  addRodBetween(ctx, p0, p1, 0.0016, stickMat, 6);
  mkMesh(ctx, new THREE.SphereGeometry(0.0028, 8, 6), emberMat, p1.x, p1.y, p1.z, 0, 0, 0, false, false);

  // Subtle ash dust streak inside tray groove
  mkMesh(ctx, new THREE.BoxGeometry(0.095, 0.002, 0.010), ashMat, 0.022, 0.013, 0, 0, 0, 0, false, true);

  // Delicate curling translucent incense smoke ribbon
  const smokeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.068, 0.058, 0),
    new THREE.Vector3(0.074, 0.066, 0.005),
    new THREE.Vector3(0.062, 0.074, -0.004),
    new THREE.Vector3(0.070, 0.080, 0.002)
  ]);
  mkMesh(ctx, new THREE.TubeGeometry(smokeCurve, 14, 0.0018, 6, false), smokeMat, 0, 0, 0, 0, 0, 0, false, false);
}

function buildSculpturalVase(ctx) {
  const { THREE, addCyl } = ctx;
  const ceramicMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.72, metalness: 0.02 });
  const holeMat = ctx.mkMat('#221f1c', 0.95, 0.0, false);

  // Minimalist gallery amphora silhouette (LatheGeometry)
  const pts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.030, 0.026),
    new THREE.Vector2(0.044, 0.062),
    new THREE.Vector2(0.054, 0.112),
    new THREE.Vector2(0.048, 0.156),
    new THREE.Vector2(0.024, 0.184),
    new THREE.Vector2(0.022, 0.222),
    new THREE.Vector2(0.028, 0.238),
    new THREE.Vector2(0.021, 0.238)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(pts, 32), ceramicMat, 0, 0, 0);
  addCyl(0.020, 0.020, 0.004, 18, 0, 0.232, 0, holeMat);

  // Two slender curved sculptural ear handles
  for (const side of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.022, 0.214, 0),
      new THREE.Vector3(side * 0.066, 0.194, 0),
      new THREE.Vector3(side * 0.072, 0.142, 0),
      new THREE.Vector3(side * 0.050, 0.104, 0)
    ]);
    mkMesh(ctx, new THREE.TubeGeometry(hCurve, 18, 0.0055, 8, false), ceramicMat);
  }
}

function buildTeapotAndMugs(ctx) {
  const { THREE, mats, addRoundedBox, addCyl, addTorus } = ctx;
  const ceramicMat = ctx.mkPbr('stone', ctx.colorHex, { tint: true, roughness: 0.42, metalness: 0.04 });
  const teaMat = ctx.mkMat('#4e3222', 0.25, 0.06, false);

  // Natural walnut serving tray resting flush at y = 0
  addRoundedBox(0.276, 0.014, 0.172, 0.005, 2, 0, 0.007, 0, mats.warmWood);
  // Subtle raised perimeter lip rails
  addRoundedBox(0.276, 0.012, 0.009, 0.002, 2, 0, 0.016, -0.081, mats.warmWood);
  addRoundedBox(0.276, 0.012, 0.009, 0.002, 2, 0, 0.016, 0.081, mats.warmWood);
  addRoundedBox(0.009, 0.012, 0.168, 0.002, 2, -0.133, 0.016, 0, mats.warmWood);
  addRoundedBox(0.009, 0.012, 0.168, 0.002, 2, 0.133, 0.016, 0, mats.warmWood);

  const trayY = 0.014;

  // Artisanal ceramic teapot on left side
  const tx = -0.052;
  const tpPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.055, 0.026),
    new THREE.Vector2(0.058, 0.058),
    new THREE.Vector2(0.048, 0.094),
    new THREE.Vector2(0.032, 0.108),
    new THREE.Vector2(0.035, 0.114),
    new THREE.Vector2(0.026, 0.126),
    new THREE.Vector2(0.002, 0.130)
  ];
  mkMesh(ctx, new THREE.LatheGeometry(tpPts, 28), ceramicMat, tx, trayY, 0);
  // Wooden knob finial
  mkMesh(ctx, new THREE.SphereGeometry(0.009, 12, 10), mats.warmWood, tx, trayY + 0.136, 0);

  // Curved teapot spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(tx + 0.048, trayY + 0.048, 0),
    new THREE.Vector3(tx + 0.078, trayY + 0.068, 0),
    new THREE.Vector3(tx + 0.092, trayY + 0.104, 0)
  ]);
  mkMesh(ctx, new THREE.TubeGeometry(spoutCurve, 14, 0.0085, 8, false), ceramicMat);

  // Arched ear handle on left side
  addTorus(0.029, 0.0055, 8, 18, tx - 0.052, trayY + 0.068, 0, ceramicMat, 0, 0, Math.PI * 0.5, Math.PI * 1.15);

  // Two matching ceramic mugs on right side of tray
  const mugPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.026, 0.058),
    new THREE.Vector2(0.022, 0.058),
    new THREE.Vector2(0.021, 0.006),
    new THREE.Vector2(0.002, 0.006)
  ];
  const mugGeo = new THREE.LatheGeometry(mugPts, 22);
  for (const [mx, mz, rotY] of [[0.068, -0.032, 0.3], [0.078, 0.034, -0.5]]) {
    const mg = new THREE.Group();
    mg.position.set(mx, trayY, mz);
    mg.rotation.y = rotY;
    const cup = new THREE.Mesh(mugGeo, ceramicMat);
    cup.castShadow = true;
    cup.receiveShadow = true;
    mg.add(cup);
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0036, 8, 14, Math.PI * 1.1), ceramicMat);
    hdl.position.set(0.026, 0.032, 0);
    hdl.rotation.z = -Math.PI * 0.5;
    hdl.castShadow = true;
    mg.add(hdl);
    // Warm tea surface inside
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), teaMat);
    tea.rotation.x = -Math.PI / 2;
    tea.position.y = 0.044;
    mg.add(tea);
    ctx.group.add(mg);
  }
  void addCyl;
}

function buildOrganicTableMirror(ctx) {
  const { THREE, addRoundedBox } = ctx;
  const woodMat = getShelfMaterial(ctx, 'wood');
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: '#e6ecf2',
    roughness: 0.04,
    metalness: 0.96
  });

  // Solid beveled wooden stand resting at y = 0
  addRoundedBox(0.145, 0.028, 0.074, 0.006, 2, 0, 0.014, 0, woodMat);

  // Organic pebble/arch mirror outline
  const shape = new THREE.Shape();
  shape.moveTo(-0.068, 0.0);
  shape.bezierCurveTo(-0.095, 0.075, -0.088, 0.195, -0.012, 0.242);
  shape.bezierCurveTo(0.056, 0.268, 0.100, 0.205, 0.094, 0.118);
  shape.bezierCurveTo(0.088, 0.048, 0.066, 0.012, 0.060, 0.0);
  shape.closePath();

  // Backing frame slightly larger
  const backGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 24
  });
  backGeo.translate(0, 0, -0.0045);
  mkMesh(ctx, backGeo, woodMat, 0, 0.022, -0.001, -0.06, 0, 0);

  // Glossy metallic glass front mirror
  const faceGeo = new THREE.ShapeGeometry(shape, 24);
  mkMesh(ctx, faceGeo, mirrorMat, 0, 0.022, 0.006, -0.06, 0, 0, false, true);
}

function buildVintageCamera(ctx) {
  const { mats, addRoundedBox, addCyl, addBox } = ctx;
  const leatherMat = ctx.mkPbr('fabric', ctx.colorHex, { tint: true, roughness: 0.80, metalness: 0.08 });
  const lensBlack = ctx.mkMat('#181c22', 0.36, 0.55, false);
  const lensGlass = ctx.mkMat('#1e3a5f', 0.06, 0.88, false);
  const redAccent = ctx.mkMat('#c94035', 0.38, 0.30, false);

  // Bottom chrome plate resting flush at y = 0
  addRoundedBox(0.146, 0.012, 0.044, 0.003, 2, 0, 0.006, -0.016, mats.chromeMat);
  // Leatherette wrapped body
  addRoundedBox(0.144, 0.062, 0.042, 0.005, 2, 0, 0.043, -0.016, leatherMat);
  // Brushed chrome top deck
  addRoundedBox(0.146, 0.018, 0.044, 0.003, 2, 0, 0.082, -0.016, mats.chromeMat);

  // Subtle grip ridge on right side
  addRoundedBox(0.018, 0.056, 0.008, 0.002, 2, 0.058, 0.043, 0.007, leatherMat);

  // Rangefinder viewfinder window on top deck front
  addBox(0.024, 0.010, 0.004, -0.036, 0.083, 0.006, lensGlass);
  addBox(0.010, 0.008, 0.004, -0.008, 0.083, 0.006, mats.goldMat);

  // Top deck dials: rewind crank, hot shoe, shutter speed dial, shutter button
  addCyl(0.012, 0.012, 0.014, 16, -0.052, 0.097, -0.016, mats.chromeMat);
  addBox(0.022, 0.005, 0.020, 0.0, 0.093, -0.016, mats.darkMetal);
  addCyl(0.010, 0.010, 0.012, 16, 0.034, 0.096, -0.016, mats.chromeMat);
  addCyl(0.005, 0.005, 0.010, 12, 0.054, 0.095, -0.016, redAccent);

  // Multi-ring protruding telephoto lens
  const ly = 0.043;
  // Mount collar
  addCyl(0.033, 0.034, 0.014, 28, 0.004, ly, 0.011, mats.chromeMat, Math.PI / 2, 0, 0);
  // Black knurled barrel
  addCyl(0.029, 0.030, 0.026, 28, 0.004, ly, 0.030, lensBlack, Math.PI / 2, 0, 0);
  // Chrome aperture ring
  addCyl(0.0295, 0.0295, 0.007, 28, 0.004, ly, 0.043, mats.chromeMat, Math.PI / 2, 0, 0);
  // Outer matte hood lip
  addCyl(0.028, 0.028, 0.010, 28, 0.004, ly, 0.050, lensBlack, Math.PI / 2, 0, 0);
  // Glossy bluish optical lens element recessed inside hood
  addCyl(0.022, 0.022, 0.004, 24, 0.004, ly, 0.052, lensGlass, Math.PI / 2, 0, 0);
}

// =============================================================================
// MAPA DE CONSTRUTORES EXPORTADO
// =============================================================================
export const SHELVES_DECOR_BUILDERS = {
  shf_floating: buildFloatingShelf,
  shf_bracket: buildBracketShelf,
  shf_picture_ledge: buildPictureLedge,
  shf_multi_wall: buildMultiTierWallShelf,
  shf_corner_l: buildCornerLShelf,
  shf_leather_strap: buildLeatherStrapShelf,
  shf_double_niche: buildDoubleNicheShelf,
  shf_ladder_4: buildLadderBookcase4,
  shf_open_5: buildOpenBookcase5,
  shf_low_2: buildLowBookcase2,
  dec_book_stack: buildBookStack,
  dec_books_bookend: buildBooksWithBookend,
  dec_donut_vase: buildDonutVase,
  dec_trio_pampas: buildTrioPampas,
  dec_amber_candle: buildAmberCandle,
  dec_reed_diffuser: buildReedDiffuser,
  dec_double_frame: buildDoublePhotoFrame,
  dec_sculpt_knot: buildSculpturalKnot,
  dec_travertine_arch: buildTravertineArch,
  dec_retro_clock: buildRetroDeskClock,
  dec_linen_box: buildLinenBox,
  dec_mushroom_lamp: buildMushroomLamp,
  dec_minimal_globe: buildMinimalGlobe,
  dec_incense_holder: buildIncenseHolder,
  dec_sculpt_vase: buildSculpturalVase,
  dec_teapot_mugs: buildTeapotAndMugs,
  dec_organic_mirror: buildOrganicTableMirror,
  dec_vintage_camera: buildVintageCamera
};

// =============================================================================
// RECEITAS DECLARATIVAS (32 itens)
// =============================================================================
export const RECIPES_SHELVES_DECOR = {
  // 11 Prateleiras de Parede
  shf_flutuante_60:         { builder: 'shf_floating',      thickness: 0.040, topY: 0.020, style: 'wood' },
  shf_flutuante_90:         { builder: 'shf_floating',      thickness: 0.040, topY: 0.020, style: 'wood' },
  shf_flutuante_120:        { builder: 'shf_floating',      thickness: 0.044, topY: 0.022, style: 'wood', frontReveal: true },
  shf_mao_francesa_dourada: { builder: 'shf_bracket',       thickness: 0.032, topY: 0.090, style: 'painted', bracket: 'gold',  drop: 0.165 },
  shf_mao_francesa_preta:   { builder: 'shf_bracket',       thickness: 0.038, topY: 0.100, style: 'wood',    bracket: 'black', drop: 0.180 },
  shf_canaleta_quadros:     { builder: 'shf_picture_ledge', topY: -0.015 },
  shf_dupla_industrial:     { builder: 'shf_multi_wall',    thickness: 0.032, surfaceHeights: [-0.20, 0.18] },
  shf_tripla_parede:        { builder: 'shf_multi_wall',    thickness: 0.028, surfaceHeights: [-0.36, 0.0, 0.36] },
  shf_canto_l:              { builder: 'shf_corner_l',      topY: 0.020 },
  shf_corda_couro:          { builder: 'shf_leather_strap', topY: -0.140 },
  shf_nicho_duplo:          { builder: 'shf_double_niche',  surfaceHeights: [-0.145, 0.17] },

  // 3 Estantes Multi-Andares de Piso
  shf_estante_escada_4:     { builder: 'shf_ladder_4',      surfaceHeights: [0.22, 0.62, 1.02, 1.40] },
  shf_estante_aberta_5:     { builder: 'shf_open_5',        surfaceHeights: [0.16, 0.54, 0.92, 1.30, 1.68] },
  shf_estante_baixa_2:      { builder: 'shf_low_2',         surfaceHeights: [0.24, 0.74] },

  // 18 Objetos Decorativos de Prateleira
  dec_pilha_livros:         { builder: 'dec_book_stack' },
  dec_livros_aparador:      { builder: 'dec_books_bookend' },
  dec_vaso_donut:           { builder: 'dec_donut_vase' },
  dec_trio_pampas:          { builder: 'dec_trio_pampas' },
  dec_vela_ambar:           { builder: 'dec_amber_candle' },
  dec_difusor_varetas:      { builder: 'dec_reed_diffuser' },
  dec_porta_retrato_duplo:  { builder: 'dec_double_frame' },
  dec_no_escultural:        { builder: 'dec_sculpt_knot' },
  dec_arco_travertino:      { builder: 'dec_travertine_arch' },
  dec_relogio_mesa:         { builder: 'dec_retro_clock' },
  dec_caixa_linho:          { builder: 'dec_linen_box' },
  dec_abajur_cogumelo:      { builder: 'dec_mushroom_lamp' },
  dec_globo_minimal:        { builder: 'dec_minimal_globe' },
  dec_incensario:           { builder: 'dec_incense_holder' },
  dec_busto_ceramica:       { builder: 'dec_sculpt_vase' },
  dec_bule_canecas:         { builder: 'dec_teapot_mugs' },
  dec_espelho_mesa:         { builder: 'dec_organic_mirror' },
  dec_camera_vintage:       { builder: 'dec_vintage_camera' }
};
