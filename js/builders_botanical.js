// =============================================================================
// CONSTRUTORES PROCEDURAIS BOTANICOS 3D (18 PLANTAS REALISTAS)
// =============================================================================

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkLeafMat(THREE, hex, rough = 0.58) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: Math.min(0.72, Math.max(0.52, rough)),
    metalness: 0.02,
    side: THREE.DoubleSide
  });
}

function mkSolidMat(THREE, hex, rough = 0.85, metal = 0.02) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    metalness: metal
  });
}

function mkPotMat(ctx, style = 'ceramic', rough = 0.58) {
  if (style === 'straw') {
    return ctx.mkPbr('rug', ctx.colorHex, { tint: true, roughness: 0.86, metalness: 0.02 });
  }
  return ctx.mkMat(ctx.colorHex, rough, 0.04, true);
}

function placeMesh(THREE, group, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function orientAlong(THREE, mesh, dir, upHint, roll = 0) {
  const yAxis = dir.clone().normalize();
  const hint = upHint.clone();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, hint);
  if (xAxis.lengthSq() < 1e-6) {
    hint.set(Math.abs(yAxis.x) < 0.8 ? 1 : 0, 0, Math.abs(yAxis.x) < 0.8 ? 0 : 1);
    xAxis.crossVectors(yAxis, hint);
  }
  xAxis.normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  const mat4 = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  mesh.quaternion.setFromRotationMatrix(mat4);
  if (roll) mesh.rotateY(roll);
}

function addTube(THREE, group, pts, radius, mat, tubSeg = 9, radSeg = 5) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, tubSeg, radius, radSeg, false);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return { mesh: m, curve };
}

// =============================================================================
// VASOS EM LATHEGEOMETRY + SUBSTRATO
// =============================================================================
function addLathePot(ctx, opts) {
  const { THREE, group } = ctx;
  const {
    rBottom, rMid, rTop, potH,
    rimH = 0.02, rimOut = 0.012,
    style = 'ceramic',
    yBase = 0, zOffset = 0,
    seg = 18,
    saucer = false,
    halfWall = false,
    soilColor = '#3b281c'
  } = opts;

  const potMat = mkPotMat(ctx, style, style === 'terracotta' ? 0.78 : style === 'cement' ? 0.84 : 0.54);
  const soilMat = mkSolidMat(THREE, soilColor, 0.94, 0.01);

  let saucerH = 0;
  if (saucer) {
    saucerH = 0.022;
    const sPts = [
      new THREE.Vector2(0.002, yBase),
      new THREE.Vector2(rBottom * 1.12, yBase),
      new THREE.Vector2(rBottom * 1.28, yBase + saucerH),
      new THREE.Vector2(rBottom * 1.22, yBase + saucerH + 0.003),
      new THREE.Vector2(rBottom * 1.05, yBase + 0.008),
      new THREE.Vector2(0.002, yBase + 0.008)
    ];
    const sGeo = new THREE.LatheGeometry(sPts, seg);
    const sMesh = placeMesh(THREE, group, sGeo, potMat, 0, 0, zOffset);
    sMesh.receiveShadow = true;
  }

  const y0 = yBase + (saucer ? 0.008 : 0);
  const wallTop = yBase + potH;
  const rimBot = wallTop - rimH;

  let pts;
  if (style === 'cement') {
    pts = [
      new THREE.Vector2(0.002, y0),
      new THREE.Vector2(rBottom, y0),
      new THREE.Vector2(rMid, y0 + potH * 0.55),
      new THREE.Vector2(rTop, wallTop - 0.012),
      new THREE.Vector2(rTop + rimOut * 0.5, wallTop),
      new THREE.Vector2(rTop - 0.012, wallTop),
      new THREE.Vector2(rTop - 0.016, wallTop - 0.032)
    ];
  } else if (style === 'terracotta') {
    pts = [
      new THREE.Vector2(0.002, y0),
      new THREE.Vector2(rBottom, y0),
      new THREE.Vector2(rMid, y0 + potH * 0.45),
      new THREE.Vector2(rTop - 0.002, rimBot),
      new THREE.Vector2(rTop + rimOut, rimBot + rimH * 0.25),
      new THREE.Vector2(rTop + rimOut, wallTop),
      new THREE.Vector2(rTop - 0.012, wallTop),
      new THREE.Vector2(rTop - 0.016, rimBot - 0.012)
    ];
  } else if (style === 'straw') {
    pts = [
      new THREE.Vector2(0.002, y0),
      new THREE.Vector2(rBottom, y0),
      new THREE.Vector2(rMid, y0 + potH * 0.48),
      new THREE.Vector2(rTop, wallTop - 0.014),
      new THREE.Vector2(rTop + 0.008, wallTop),
      new THREE.Vector2(rTop - 0.014, wallTop),
      new THREE.Vector2(rTop - 0.018, wallTop - 0.035)
    ];
  } else {
    pts = [
      new THREE.Vector2(0.002, y0),
      new THREE.Vector2(rBottom, y0),
      new THREE.Vector2(rMid, y0 + potH * 0.42),
      new THREE.Vector2(rTop, rimBot),
      new THREE.Vector2(rTop + rimOut * 0.7, wallTop - rimH * 0.35),
      new THREE.Vector2(rTop + rimOut * 0.3, wallTop),
      new THREE.Vector2(rTop - 0.011, wallTop),
      new THREE.Vector2(rTop - 0.014, wallTop - 0.028)
    ];
  }

  const pGeo = halfWall
    ? new THREE.LatheGeometry(pts, Math.max(10, Math.floor(seg * 0.65)), -Math.PI * 0.5, Math.PI)
    : new THREE.LatheGeometry(pts, seg);
  placeMesh(THREE, group, pGeo, potMat, 0, 0, zOffset);

  if (style === 'straw') {
    const braidGeo = new THREE.TorusGeometry(rTop + 0.002, 0.012, 6, seg);
    const braid = placeMesh(THREE, group, braidGeo, potMat, 0, wallTop - 0.006, zOffset, Math.PI / 2, 0, 0);
    braid.castShadow = true;
  }

  const soilY = wallTop - 0.022;
  if (halfWall) {
    // Semicircle soil + flat back wall panel flush at z = zOffset
    const sShape = new THREE.Shape();
    sShape.absarc(0, 0, rTop - 0.013, 0, Math.PI, false);
    sShape.closePath();
    const sGeo = new THREE.ShapeGeometry(sShape, 10);
    sGeo.rotateX(Math.PI / 2);
    placeMesh(THREE, group, sGeo, soilMat, 0, soilY, zOffset);

    const backShape = new THREE.Shape();
    backShape.moveTo(-rBottom, y0);
    backShape.quadraticCurveTo(-rMid, y0 + potH * 0.45, -rTop - rimOut * 0.4, wallTop);
    backShape.lineTo(rTop + rimOut * 0.4, wallTop);
    backShape.quadraticCurveTo(rMid, y0 + potH * 0.45, rBottom, y0);
    backShape.closePath();
    const backGeo = new THREE.ShapeGeometry(backShape, 6);
    backGeo.rotateY(Math.PI);
    const backMat = mkPotMat(ctx, style, style === 'terracotta' ? 0.78 : 0.56);
    backMat.side = THREE.DoubleSide;
    placeMesh(THREE, group, backGeo, backMat, 0, 0, zOffset);
  } else {
    const soilGeo = new THREE.CircleGeometry(rTop - 0.012, seg);
    soilGeo.rotateX(-Math.PI / 2);
    placeMesh(THREE, group, soilGeo, soilMat, 0, soilY, zOffset);
  }

  return { rimY: wallTop, soilY, rTop, potMat, soilMat };
}

// =============================================================================
// CURVAS E GEOMETRIAS COMPARTILHADAS DE FOLHAS (SHAPEGEOMETRY + BENDING)
// =============================================================================
function bendLeafGeometry(geo, len, halfWid, arch, fold, waveAmp = 0, waveFreq = 0) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = Math.max(0, Math.min(1, y / Math.max(1e-4, len)));
    const v = Math.min(1, Math.abs(x) / Math.max(1e-4, halfWid));
    let z = -arch * u * u + fold * Math.pow(v, 1.35) * (0.4 + 0.6 * Math.sin(u * Math.PI));
    if (waveAmp) z += Math.sin(u * Math.PI * waveFreq) * waveAmp * v;
    pos.setZ(i, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildHeartLeafGeo(THREE, len = 0.072, wid = 0.056, arch = 0.018, fold = 0.008) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.65, -len * 0.10, -hw * 1.15, len * 0.18, -hw * 0.90, len * 0.48);
  s.bezierCurveTo(-hw * 0.62, len * 0.78, -hw * 0.22, len * 0.90, 0, len);
  s.bezierCurveTo(hw * 0.22, len * 0.90, hw * 0.62, len * 0.78, hw * 0.90, len * 0.48);
  s.bezierCurveTo(hw * 1.15, len * 0.18, hw * 0.65, -len * 0.10, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 3), len, hw, arch, fold);
}

function buildIvyLeafGeo(THREE, len = 0.056, wid = 0.058, arch = 0.012, fold = 0.006) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(-hw * 0.55, len * 0.06);
  s.lineTo(-hw * 0.98, len * 0.30);
  s.lineTo(-hw * 0.56, len * 0.44);
  s.lineTo(-hw * 0.78, len * 0.68);
  s.lineTo(-hw * 0.26, len * 0.66);
  s.lineTo(0, len);
  s.lineTo(hw * 0.26, len * 0.66);
  s.lineTo(hw * 0.78, len * 0.68);
  s.lineTo(hw * 0.56, len * 0.44);
  s.lineTo(hw * 0.98, len * 0.30);
  s.lineTo(hw * 0.55, len * 0.06);
  s.closePath();
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 1), len, hw, arch, fold, 0.003, 2.5);
}

function buildPeperomiaLeafGeo(THREE, len = 0.050, wid = 0.044, arch = 0.010, cup = 0.009) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.95, len * 0.02, -hw * 1.05, len * 0.58, -hw * 0.42, len * 0.88);
  s.quadraticCurveTo(0, len * 1.04, hw * 0.42, len * 0.88);
  s.bezierCurveTo(hw * 1.05, len * 0.58, hw * 0.95, len * 0.02, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 3), len, hw, arch, cup);
}

function buildRibbonBladeGeo(THREE, len = 0.22, wid = 0.018, arch = 0.085, fold = 0.005) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.45, 0);
  s.quadraticCurveTo(-hw * 1.05, len * 0.38, -hw * 0.55, len * 0.78);
  s.lineTo(0, len);
  s.lineTo(hw * 0.55, len * 0.78);
  s.quadraticCurveTo(hw * 1.05, len * 0.38, hw * 0.45, 0);
  s.closePath();
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 3), len, hw, arch, fold);
}

function buildPinnateFrondGeo(THREE, len = 0.34, wid = 0.12, arch = 0.11, pairs = 8, leafletScale = 0.78) {
  const hw = wid * 0.5;
  const spineW = hw * 0.11;
  const s = new THREE.Shape();
  s.moveTo(-spineW, 0);
  for (let i = 0; i < pairs; i++) {
    const t0 = i / pairs;
    const tMid = (i + 0.46) / pairs;
    const t1 = (i + 0.90) / pairs;
    const env = Math.sin(Math.pow(tMid, 0.76) * Math.PI);
    const reach = hw * (0.28 + 0.78 * env);
    s.lineTo(-spineW, len * (t0 + 0.02));
    s.lineTo(-reach, len * (tMid - 0.015 * leafletScale));
    s.lineTo(-reach * 0.94, len * (tMid + 0.032 * leafletScale));
    s.lineTo(-spineW, len * t1);
  }
  s.lineTo(0, len);
  for (let i = pairs - 1; i >= 0; i--) {
    const t0 = i / pairs;
    const tMid = (i + 0.46) / pairs;
    const t1 = (i + 0.90) / pairs;
    const env = Math.sin(Math.pow(tMid, 0.76) * Math.PI);
    const reach = hw * (0.28 + 0.78 * env);
    s.lineTo(spineW, len * t1);
    s.lineTo(reach * 0.94, len * (tMid + 0.032 * leafletScale));
    s.lineTo(reach, len * (tMid - 0.015 * leafletScale));
    s.lineTo(spineW, len * (t0 + 0.02));
  }
  s.closePath();
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 1), len, hw, arch, 0.012);
}

function buildMonsteraLeafGeo(THREE, len = 0.34, wid = 0.28, arch = 0.085, fold = 0.026) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, len * 0.06);
  // Left side with real deep fenestration notches
  s.bezierCurveTo(-hw * 0.52, -len * 0.05, -hw * 0.95, len * 0.08, -hw * 0.96, len * 0.24);
  s.lineTo(-hw * 0.40, len * 0.31);
  s.lineTo(-hw * 0.99, len * 0.37);
  s.lineTo(-hw * 0.94, len * 0.52);
  s.lineTo(-hw * 0.38, len * 0.55);
  s.lineTo(-hw * 0.86, len * 0.63);
  s.lineTo(-hw * 0.72, len * 0.78);
  s.lineTo(-hw * 0.30, len * 0.78);
  s.lineTo(-hw * 0.50, len * 0.88);
  s.quadraticCurveTo(-hw * 0.22, len * 0.98, 0, len);
  // Right side mirror
  s.quadraticCurveTo(hw * 0.22, len * 0.98, hw * 0.50, len * 0.88);
  s.lineTo(hw * 0.30, len * 0.78);
  s.lineTo(hw * 0.72, len * 0.78);
  s.lineTo(hw * 0.86, len * 0.63);
  s.lineTo(hw * 0.38, len * 0.55);
  s.lineTo(hw * 0.94, len * 0.52);
  s.lineTo(hw * 0.99, len * 0.37);
  s.lineTo(hw * 0.40, len * 0.31);
  s.lineTo(hw * 0.96, len * 0.24);
  s.bezierCurveTo(hw * 0.95, len * 0.08, hw * 0.52, -len * 0.05, 0, len * 0.06);

  // Real inner elliptical holes along both sides of midrib
  const holes = [
    [-hw * 0.22, len * 0.44, hw * 0.11, len * 0.038],
    [hw * 0.22, len * 0.46, hw * 0.11, len * 0.038],
    [-hw * 0.20, len * 0.66, hw * 0.09, len * 0.030],
    [hw * 0.20, len * 0.68, hw * 0.09, len * 0.030]
  ];
  for (const [cx, cy, rx, ry] of holes) {
    const h = new THREE.Path();
    h.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, true, 0);
    s.holes.push(h);
  }
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, arch, fold);
}

function buildFiddleLeafGeo(THREE, len = 0.28, wid = 0.18, arch = 0.048, fold = 0.018) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.58, 0, -hw * 0.72, len * 0.20, -hw * 0.52, len * 0.36);
  s.bezierCurveTo(-hw * 0.38, len * 0.46, -hw * 1.05, len * 0.56, -hw * 0.98, len * 0.76);
  s.bezierCurveTo(-hw * 0.90, len * 0.96, -hw * 0.36, len * 1.02, 0, len * 0.98);
  s.bezierCurveTo(hw * 0.36, len * 1.02, hw * 0.90, len * 0.96, hw * 0.98, len * 0.76);
  s.bezierCurveTo(hw * 1.05, len * 0.56, hw * 0.38, len * 0.46, hw * 0.52, len * 0.36);
  s.bezierCurveTo(hw * 0.72, len * 0.20, hw * 0.58, 0, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, arch, fold, 0.008, 3.0);
}

function buildOvalLeafletGeo(THREE, len = 0.088, wid = 0.042, arch = 0.014, fold = 0.006) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.92, len * 0.16, -hw * 0.98, len * 0.62, 0, len);
  s.bezierCurveTo(hw * 0.98, len * 0.62, hw * 0.92, len * 0.16, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, arch, fold);
}

function buildStrelitziaLeafGeo(THREE, len = 0.56, wid = 0.24, arch = 0.12, fold = 0.028) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.78, len * 0.04, -hw * 0.96, len * 0.22, -hw * 0.94, len * 0.38);
  s.lineTo(-hw * 0.52, len * 0.41);
  s.lineTo(-hw * 0.96, len * 0.44);
  s.lineTo(-hw * 0.92, len * 0.68);
  s.lineTo(-hw * 0.50, len * 0.70);
  s.lineTo(-hw * 0.86, len * 0.74);
  s.bezierCurveTo(-hw * 0.68, len * 0.92, -hw * 0.25, len * 0.98, 0, len);
  s.bezierCurveTo(hw * 0.25, len * 0.98, hw * 0.68, len * 0.92, hw * 0.86, len * 0.74);
  s.lineTo(hw * 0.50, len * 0.70);
  s.lineTo(hw * 0.92, len * 0.68);
  s.lineTo(hw * 0.96, len * 0.44);
  s.lineTo(hw * 0.52, len * 0.41);
  s.lineTo(hw * 0.94, len * 0.38);
  s.bezierCurveTo(hw * 0.96, len * 0.22, hw * 0.78, len * 0.04, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, arch, fold, 0.008, 2.0);
}

function buildOliveLeafGeo(THREE, len = 0.072, wid = 0.017) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(-hw, len * 0.42, 0, len);
  s.quadraticCurveTo(hw, len * 0.42, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, 0.012, 0.003);
}

function buildSucculentPetalGeo(THREE, len = 0.062, wid = 0.042, cup = 0.014) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.42, 0);
  s.bezierCurveTo(-hw * 0.92, len * 0.35, -hw * 1.02, len * 0.74, -hw * 0.38, len * 0.92);
  s.lineTo(0, len);
  s.lineTo(hw * 0.38, len * 0.92);
  s.bezierCurveTo(hw * 1.02, len * 0.74, hw * 0.92, len * 0.35, hw * 0.42, 0);
  s.closePath();
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, -0.012, cup);
}

function buildOrchidPetalGeo(THREE, len = 0.048, wid = 0.044, arch = 0.006, cup = 0.008) {
  const hw = wid * 0.5;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-hw * 0.85, len * 0.08, -hw * 1.06, len * 0.62, -hw * 0.48, len * 0.95);
  s.quadraticCurveTo(0, len * 1.04, hw * 0.48, len * 0.95);
  s.bezierCurveTo(hw * 1.06, len * 0.62, hw * 0.85, len * 0.08, 0, 0);
  return bendLeafGeometry(new THREE.ShapeGeometry(s, 2), len, hw, arch, cup);
}

// =============================================================================
// SUPORTE MACRAME COMPARTILHADO
// =============================================================================
function addMacrameHanger(THREE, group, { topY, potY, potH, rTop, rMid, numCords = 4, cordColor = '#e6dcc8', ringColor = '#c9a354' }) {
  const cordMat = mkSolidMat(THREE, cordColor, 0.92, 0.01);
  const ringMat = mkSolidMat(THREE, ringColor, 0.32, 0.84);
  const knotMat = mkSolidMat(THREE, '#d8cab0', 0.9, 0.01);

  placeMesh(THREE, group, new THREE.TorusGeometry(0.022, 0.0045, 6, 14), ringMat, 0, topY - 0.022, 0);
  const ringBottom = topY - 0.042;
  const midY = potY + potH + (ringBottom - (potY + potH)) * 0.42;
  const rimY = potY + potH;
  const waistY = potY + potH * 0.46;

  for (let i = 0; i < numCords; i++) {
    const a = (i / numCords) * Math.PI * 2 + Math.PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const aNext = ((i + 1) / numCords) * Math.PI * 2 + Math.PI * 0.25;
    const cMid = Math.cos((a + aNext) * 0.5);
    const sMid = Math.sin((a + aNext) * 0.5);

    const pts = [
      new THREE.Vector3(ca * 0.008, ringBottom, sa * 0.008),
      new THREE.Vector3(ca * rTop * 0.58, midY, sa * rTop * 0.58),
      new THREE.Vector3(ca * (rTop + 0.012), rimY, sa * (rTop + 0.012))
    ];
    addTube(THREE, group, pts, 0.0038, cordMat, 6, 4);

    // Diamond cradle cords hugging the pot belly
    const dPts1 = [
      new THREE.Vector3(ca * (rTop + 0.012), rimY, sa * (rTop + 0.012)),
      new THREE.Vector3(cMid * (rMid + 0.014), waistY, sMid * (rMid + 0.014)),
      new THREE.Vector3(0, potY - 0.016, 0)
    ];
    addTube(THREE, group, dPts1, 0.0032, cordMat, 6, 4);

    const knot = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, -0.009),
      new THREE.Vector2(0.008, 0),
      new THREE.Vector2(0.001, 0.009)
    ], 7), knotMat);
    knot.position.set(ca * rTop * 0.58, midY, sa * rTop * 0.58);
    group.add(knot);
  }

  // Hanging tassel beneath pot
  const tasselBase = potY - 0.018;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addTube(THREE, group, [
      new THREE.Vector3(0, tasselBase, 0),
      new THREE.Vector3(Math.cos(a) * 0.016, tasselBase - 0.055, Math.sin(a) * 0.016),
      new THREE.Vector3(Math.cos(a) * 0.022, tasselBase - 0.11, Math.sin(a) * 0.022)
    ], 0.0032, cordMat, 4, 4);
  }
}

// =============================================================================
// HELPERS PARA VINHAS PENDENTES
// =============================================================================
function populateVineLeaves(THREE, group, curve, leafGeo, mats, opts) {
  const { count, rng, upBias = 0.65, scaleBase = 1, scaleTip = 0.56 } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  const radial = new THREE.Vector3();
  const upHint = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const t = 0.10 + (i / Math.max(1, count - 1)) * 0.88;
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t);
    const side = (i % 2 === 0 ? 1 : -1);
    const mat = mats[(i + (rng() > 0.62 ? 1 : 0)) % mats.length];
    const s = (scaleBase + (scaleTip - scaleBase) * t) * (0.86 + rng() * 0.28);

    const mesh = placeMesh(THREE, group, leafGeo, mat, p.x, p.y, p.z);
    mesh.scale.set(s, s, s);

    radial.set(p.x, 0, p.z);
    if (radial.lengthSq() < 1e-5) radial.set(0, 0, 1);
    radial.normalize();

    const dir = tang.clone().multiplyScalar(0.65).addScaledVector(radial, 0.35);
    const perp = new THREE.Vector3(-radial.z, 0, radial.x).multiplyScalar(side * (0.34 + rng() * 0.25));
    dir.add(perp).normalize();
    upHint.copy(radial).multiplyScalar(0.82).addScaledVector(up, upBias).normalize();
    orientAlong(THREE, mesh, dir, upHint, (rng() - 0.5) * 0.36);
  }
}

// =============================================================================
// BUILDER 1: PENDENTES DE PRATELEIRA (JIBOIA, HERA, PEPEROMIA)
// =============================================================================
function buildTrailingVinePlant(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 101);
  const potH = recipe.potH || 0.135;
  const rTop = recipe.rTop || 0.085;
  const pot = addLathePot(ctx, {
    rBottom: rTop * 0.72,
    rMid: rTop * 1.06,
    rTop,
    potH,
    style: recipe.potStyle || 'terracotta',
    saucer: recipe.potStyle === 'terracotta'
  });

  const stemMat = mkSolidMat(THREE, recipe.stemColor || '#476b38', 0.78, 0.02);
  const leafMats = (recipe.leafColors || ['#356b38', '#4f8c46', '#7ba84f']).map((c, idx) =>
    mkLeafMat(THREE, c, 0.54 + idx * 0.04)
  );

  let leafGeo;
  if (recipe.leafType === 'ivy') {
    leafGeo = buildIvyLeafGeo(THREE, 0.056, 0.058, 0.013, 0.006);
  } else if (recipe.leafType === 'peperomia') {
    leafGeo = buildPeperomiaLeafGeo(THREE, 0.048, 0.042, 0.010, 0.009);
  } else {
    leafGeo = buildHeartLeafGeo(THREE, 0.068, 0.054, 0.018, 0.008);
  }

  // Front cascading vines (+Z arch over rim and hang BELOW y = 0!)
  const frontCount = recipe.frontVines || 5;
  const minDrop = recipe.minDrop || -0.26;
  const maxDrop = recipe.maxDrop || -0.46;

  for (let i = 0; i < frontCount; i++) {
    const spread = frontCount === 1 ? 0 : (i / (frontCount - 1) - 0.5) * 1.32; // radians around +Z
    const angle = spread + (rng() - 0.5) * 0.14;
    const sx = Math.sin(angle);
    const sz = Math.cos(angle);
    const dropY = minDrop + (maxDrop - minDrop) * (0.28 + 0.72 * (1 - Math.abs(spread) * 0.55)) * (0.85 + rng() * 0.25);
    const outZ = rTop + 0.04 + rng() * 0.055;
    const swayX = (rng() - 0.5) * 0.055;

    const pts = [
      new THREE.Vector3(sx * rTop * 0.28, pot.soilY, sz * rTop * 0.28),
      new THREE.Vector3(sx * (rTop + 0.018), pot.rimY + 0.022 + rng() * 0.018, sz * (rTop + 0.018)),
      new THREE.Vector3(sx * (outZ + 0.018), pot.rimY * 0.55, sz * (outZ + 0.024)),
      new THREE.Vector3(sx * outZ + swayX, dropY * 0.42, sz * (outZ + 0.036)),
      new THREE.Vector3(sx * (outZ + 0.012) - swayX * 0.6, dropY, sz * (outZ + 0.028))
    ];
    const { curve } = addTube(THREE, group, pts, 0.0042, stemMat, 8, 4);
    populateVineLeaves(THREE, group, curve, leafGeo, leafMats, {
      count: recipe.leavesPerFront || 7,
      rng,
      upBias: 0.72,
      scaleBase: 1.06,
      scaleTip: 0.54
    });
  }

  // Side/back crown vines to fill top cleanly
  const sideAngles = [Math.PI * 0.58, -Math.PI * 0.58, Math.PI * 0.88, -Math.PI * 0.88];
  for (let i = 0; i < sideAngles.length; i++) {
    const a = sideAngles[i] + (rng() - 0.5) * 0.18;
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    const shortEnd = i < 2 ? 0.035 + rng() * 0.05 : pot.rimY + 0.03 + rng() * 0.04;
    const pts = [
      new THREE.Vector3(sx * rTop * 0.24, pot.soilY, sz * rTop * 0.24),
      new THREE.Vector3(sx * (rTop + 0.015), pot.rimY + 0.035 + rng() * 0.02, sz * (rTop + 0.015)),
      new THREE.Vector3(sx * (rTop + 0.048), shortEnd, sz * (rTop + 0.048))
    ];
    const { curve } = addTube(THREE, group, pts, 0.0038, stemMat, 6, 4);
    populateVineLeaves(THREE, group, curve, leafGeo, leafMats, {
      count: i < 2 ? 4 : 3,
      rng,
      upBias: 0.9,
      scaleBase: 1.0,
      scaleTip: 0.72
    });
  }
}

// =============================================================================
// BUILDER 2: COLAR DE PEROLAS (SENECIO ROWLEYANUS)
// =============================================================================
function buildStringOfPearls(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 202);
  const potH = 0.115;
  const rTop = 0.074;
  const pot = addLathePot(ctx, {
    rBottom: rTop * 0.72,
    rMid: rTop * 1.08,
    rTop,
    potH,
    style: 'ceramic'
  });

  const stemMat = mkSolidMat(THREE, '#537846', 0.72, 0.02);
  const beadMat1 = mkSolidMat(THREE, '#6b9a4b', 0.44, 0.02);
  const beadMat2 = mkSolidMat(THREE, '#55853d', 0.48, 0.02);
  const beadGeo = new THREE.SphereGeometry(1, 5, 4);

  const strandCount = 10;
  for (let i = 0; i < strandCount; i++) {
    const isFront = i < 7;
    const angle = isFront
      ? ((i / 6) - 0.5) * 1.55 + (rng() - 0.5) * 0.12
      : Math.PI * (i === 7 ? 0.65 : i === 8 ? -0.65 : 1.0) + (rng() - 0.5) * 0.2;
    const sx = Math.sin(angle);
    const sz = Math.cos(angle);
    const dropY = isFront
      ? -0.22 - rng() * 0.22
      : 0.02 + rng() * 0.06;
    const out = rTop + 0.028 + rng() * 0.032;

    const pts = [
      new THREE.Vector3(sx * rTop * 0.35, pot.soilY, sz * rTop * 0.35),
      new THREE.Vector3(sx * (rTop + 0.01), pot.rimY + 0.016, sz * (rTop + 0.01)),
      new THREE.Vector3(sx * out, (pot.rimY + dropY) * 0.5, sz * out),
      new THREE.Vector3(sx * (out + (rng() - 0.5) * 0.018), dropY, sz * (out + 0.012))
    ];
    const { curve } = addTube(THREE, group, pts, 0.0022, stemMat, 8, 4);

    const beads = isFront ? 5 : 4;
    for (let b = 0; b < beads; b++) {
      const t = 0.18 + (b / (beads - 1)) * 0.80;
      const p = curve.getPoint(t);
      const r = (0.0095 - t * 0.0028) * (0.9 + rng() * 0.2);
      const bm = placeMesh(THREE, group, beadGeo, (b + i) % 2 === 0 ? beadMat1 : beadMat2, p.x, p.y, p.z);
      bm.scale.set(r, r * 1.12, r);
    }
  }
}

// =============================================================================
// BUILDER 3: CLOROFITO (GRAVATINHA)
// =============================================================================
function buildChlorophytum(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 303);
  const potH = 0.125;
  const rTop = 0.088;
  const pot = addLathePot(ctx, {
    rBottom: rTop * 0.72,
    rMid: rTop * 1.08,
    rTop,
    potH,
    style: 'ceramic'
  });

  const greenMat = mkLeafMat(THREE, '#3d8242', 0.56);
  const creamMat = mkLeafMat(THREE, '#dce7be', 0.58);
  const stemMat = mkSolidMat(THREE, '#b9c87a', 0.72, 0.02);
  const bladeGeo = buildRibbonBladeGeo(THREE, 0.21, 0.019, 0.105, 0.005);
  const miniGeo = buildRibbonBladeGeo(THREE, 0.078, 0.010, 0.032, 0.003);

  const count = 24;
  for (let i = 0; i < count; i++) {
    const ring = i < 8 ? 0 : i < 16 ? 1 : 2;
    const angle = (i / count) * Math.PI * 2 + ring * 0.45 + (rng() - 0.5) * 0.2;
    const r = 0.012 + ring * 0.016;
    const sx = Math.cos(angle);
    const sz = Math.sin(angle);
    const mat = i % 3 === 0 ? creamMat : greenMat;
    const m = placeMesh(THREE, group, bladeGeo, mat, sx * r, pot.soilY + 0.004, sz * r);
    const sc = (0.72 + ring * 0.19) * (0.88 + rng() * 0.22);
    m.scale.set(sc, sc, sc);

    const dir = new THREE.Vector3(sx * (0.45 + ring * 0.32), 0.92 - ring * 0.24, sz * (0.45 + ring * 0.32)).normalize();
    const upHint = new THREE.Vector3(sx, 0.45, sz).normalize();
    orientAlong(THREE, m, dir, upHint, (rng() - 0.5) * 0.24);
  }

  // 3 arching stolon runners with baby spiderettes
  const runnerAngles = [0.25, -0.58, 2.35];
  for (let i = 0; i < runnerAngles.length; i++) {
    const a = runnerAngles[i];
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    const tip = new THREE.Vector3(sx * 0.185, pot.soilY - 0.02 - i * 0.035, sz * 0.185);
    addTube(THREE, group, [
      new THREE.Vector3(sx * 0.02, pot.soilY + 0.01, sz * 0.02),
      new THREE.Vector3(sx * 0.11, pot.rimY + 0.095, sz * 0.11),
      tip
    ], 0.0032, stemMat, 8, 4);

    for (let j = 0; j < 7; j++) {
      const ba = (j / 7) * Math.PI * 2;
      const bm = placeMesh(THREE, group, miniGeo, j % 2 === 0 ? greenMat : creamMat, tip.x, tip.y, tip.z);
      const bs = 0.85 + rng() * 0.28;
      bm.scale.set(bs, bs, bs);
      orientAlong(
        THREE,
        bm,
        new THREE.Vector3(Math.cos(ba) * 0.78, 0.65, Math.sin(ba) * 0.78).normalize(),
        new THREE.Vector3(Math.cos(ba), 0.5, Math.sin(ba)).normalize(),
        0
      );
    }
  }
}

// =============================================================================
// BUILDER 4: ORQUIDEA PHALAENOPSIS
// =============================================================================
function buildOrchidPhalaenopsis(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 404);
  const potH = 0.135;
  const rTop = 0.082;
  const pot = addLathePot(ctx, {
    rBottom: rTop * 0.68,
    rMid: rTop * 1.12,
    rTop,
    potH,
    style: 'ceramic',
    soilColor: '#3a2c24'
  });

  const baseLeafMat = mkLeafMat(THREE, '#2e6036', 0.52);
  const stemMat = mkSolidMat(THREE, '#3a6835', 0.64, 0.02);
  const stakeMat = mkSolidMat(THREE, '#5a432e', 0.82, 0.02);
  const petalMat = mkLeafMat(THREE, '#f6f5f2', 0.54);
  const lipMat = mkLeafMat(THREE, '#b9487a', 0.56);
  const goldMat = mkSolidMat(THREE, '#e2b53e', 0.58, 0.02);

  const baseLeafGeo = buildOvalLeafletGeo(THREE, 0.145, 0.064, 0.042, 0.012);
  const petalGeo = buildOrchidPetalGeo(THREE, 0.048, 0.044, 0.006, 0.008);
  const sepalGeo = buildOrchidPetalGeo(THREE, 0.044, 0.028, 0.008, 0.005);
  const lipGeo = buildOrchidPetalGeo(THREE, 0.022, 0.018, 0.006, 0.006);

  // Glossy basal rosette leaves
  const leafAngles = [0.2, 1.5, 3.05, 4.45];
  for (let i = 0; i < leafAngles.length; i++) {
    const a = leafAngles[i];
    const lm = placeMesh(THREE, group, baseLeafGeo, baseLeafMat, 0, pot.soilY + 0.008, 0);
    const sc = i < 2 ? 1.0 : 0.86;
    lm.scale.set(sc, sc, sc);
    orientAlong(
      THREE,
      lm,
      new THREE.Vector3(Math.cos(a) * 0.9, 0.42, Math.sin(a) * 0.9).normalize(),
      new THREE.Vector3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35).normalize(),
      0
    );
  }

  // Build 1 bloom facing forward (+Z) slightly varied
  const addBloom = (pos, forwardDir, scale = 1) => {
    const bGroup = new THREE.Group();
    bGroup.position.copy(pos);
    const lookTarget = pos.clone().add(forwardDir);
    bGroup.lookAt(lookTarget);
    bGroup.scale.setScalar(scale);

    // 2 wide lateral petals
    const lp = new THREE.Mesh(petalGeo, petalMat);
    lp.rotation.set(0.18, 0, 1.38);
    lp.castShadow = true;
    bGroup.add(lp);

    const rp = new THREE.Mesh(petalGeo, petalMat);
    rp.rotation.set(0.18, 0, -1.38);
    rp.castShadow = true;
    bGroup.add(rp);

    // Top dorsal sepal + 2 lower lateral sepals
    const ds = new THREE.Mesh(sepalGeo, petalMat);
    ds.rotation.set(0.12, 0, 0);
    bGroup.add(ds);

    const lls = new THREE.Mesh(sepalGeo, petalMat);
    lls.rotation.set(0.16, 0, 2.52);
    bGroup.add(lls);

    const rls = new THREE.Mesh(sepalGeo, petalMat);
    rls.rotation.set(0.16, 0, -2.52);
    bGroup.add(rls);

    // Labellum lip + tiny golden column
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.set(0, -0.004, 0.012);
    lip.rotation.set(0.75, 0, Math.PI);
    bGroup.add(lip);

    const col = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.001, -0.005),
      new THREE.Vector2(0.0045, 0),
      new THREE.Vector2(0.001, 0.005)
    ], 6), goldMat);
    col.position.set(0, 0.002, 0.014);
    bGroup.add(col);

    group.add(bGroup);
  };

  // Two gracefully arching flower spikes
  const spikes = [
    {
      pts: [
        new THREE.Vector3(-0.018, pot.soilY, -0.01),
        new THREE.Vector3(-0.025, 0.28, -0.01),
        new THREE.Vector3(0.005, 0.40, 0.025),
        new THREE.Vector3(0.068, 0.435, 0.065),
        new THREE.Vector3(0.115, 0.36, 0.088)
      ],
      bloomTs: [0.56, 0.72, 0.86, 0.98],
      scales: [1.05, 0.98, 0.90, 0.78]
    },
    {
      pts: [
        new THREE.Vector3(0.022, pot.soilY, -0.005),
        new THREE.Vector3(0.028, 0.25, -0.005),
        new THREE.Vector3(-0.012, 0.35, 0.02),
        new THREE.Vector3(-0.072, 0.365, 0.065),
        new THREE.Vector3(-0.108, 0.295, 0.082)
      ],
      bloomTs: [0.60, 0.78, 0.95],
      scales: [0.95, 0.88, 0.74]
    }
  ];

  // Subtle vertical bamboo support stakes
  placeMesh(THREE, group, new THREE.CylinderGeometry(0.0024, 0.0028, 0.24, 5), stakeMat, -0.022, pot.soilY + 0.12, -0.012);
  placeMesh(THREE, group, new THREE.CylinderGeometry(0.0022, 0.0026, 0.21, 5), stakeMat, 0.026, pot.soilY + 0.105, -0.008);

  const budGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.009),
    new THREE.Vector2(0.008, 0.001),
    new THREE.Vector2(0.002, 0.011)
  ], 7);

  for (const sp of spikes) {
    const { curve } = addTube(THREE, group, sp.pts, 0.0038, stemMat, 10, 5);
    sp.bloomTs.forEach((t, idx) => {
      const p = curve.getPoint(t);
      const side = idx % 2 === 0 ? 1 : -1;
      const forward = new THREE.Vector3(side * 0.26 + (rng() - 0.5) * 0.14, 0.08, 0.94).normalize();
      addBloom(p.addScaledVector(forward, 0.016), forward, sp.scales[idx]);
    });
    const endP = curve.getPoint(1);
    placeMesh(THREE, group, budGeo, petalMat, endP.x, endP.y - 0.01, endP.z + 0.006, 0.6, 0, 0);
  }
}

// =============================================================================
// BUILDER 5: SUCULENTA ECHEVERIA ROSETA
// =============================================================================
function buildEcheveriaRosette(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 505);
  const potH = 0.088;
  const rTop = 0.072;
  const pot = addLathePot(ctx, {
    rBottom: rTop * 0.64,
    rMid: rTop * 1.05,
    rTop,
    potH,
    style: 'terracotta',
    saucer: false
  });

  const matInner = mkLeafMat(THREE, '#89b49d', 0.64);
  const matMid = mkLeafMat(THREE, '#6f9d8c', 0.62);
  const matOuter = mkLeafMat(THREE, '#7b8c82', 0.66);
  const petalGeo = buildSucculentPetalGeo(THREE, 0.062, 0.044, 0.014);

  const rings = [
    { n: 6, pitch: 1.24, r: 0.006, sc: 0.52, mat: matInner, y: 0.022 },
    { n: 8, pitch: 0.92, r: 0.014, sc: 0.72, mat: matInner, y: 0.016 },
    { n: 10, pitch: 0.58, r: 0.020, sc: 0.92, mat: matMid, y: 0.009 },
    { n: 12, pitch: 0.28, r: 0.024, sc: 1.06, mat: matOuter, y: 0.003 }
  ];

  let offset = 0;
  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const a = offset + (i / ring.n) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      const sx = Math.cos(a);
      const sz = Math.sin(a);
      const pm = placeMesh(THREE, group, petalGeo, ring.mat, sx * ring.r, pot.soilY + ring.y, sz * ring.r);
      pm.scale.set(ring.sc, ring.sc, ring.sc);
      const dir = new THREE.Vector3(sx * Math.cos(ring.pitch), Math.sin(ring.pitch), sz * Math.cos(ring.pitch)).normalize();
      const upHint = new THREE.Vector3(-sx * Math.sin(ring.pitch), Math.cos(ring.pitch), -sz * Math.sin(ring.pitch)).normalize();
      orientAlong(THREE, pm, dir, upHint, 0);
    }
    offset += 0.34;
  }
}

// =============================================================================
// BUILDER 6: FILODENDRO BRASIL PAREDE (SUPORTE FERRO)
// =============================================================================
function buildWallTrailingPlant(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 606);
  const ironMat = mkSolidMat(THREE, '#262b30', 0.38, 0.82);

  const potR = 0.082;
  const potH = 0.135;
  const potCenterZ = 0.125;
  const potBaseY = 0.02;

  // Backplate flush at z = 0
  const plateGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 12);
  plateGeo.rotateX(Math.PI / 2);
  placeMesh(THREE, group, plateGeo, ironMat, 0, potBaseY + potH + 0.04, 0.006);

  // Curved arm + wall ring holding pot
  addTube(THREE, group, [
    new THREE.Vector3(0, potBaseY + potH + 0.04, 0.01),
    new THREE.Vector3(0, potBaseY + potH * 0.72, 0.038),
    new THREE.Vector3(0, potBaseY + potH * 0.68, potCenterZ - potR)
  ], 0.006, ironMat, 6, 5);
  placeMesh(THREE, group, new THREE.TorusGeometry(potR + 0.004, 0.0055, 6, 16), ironMat, 0, potBaseY + potH * 0.68, potCenterZ, Math.PI / 2, 0, 0);

  const pot = addLathePot(ctx, {
    rBottom: potR * 0.72,
    rMid: potR * 1.05,
    rTop: potR,
    potH,
    style: 'terracotta',
    yBase: potBaseY,
    zOffset: potCenterZ
  });

  const stemMat = mkSolidMat(THREE, '#3e6232', 0.74, 0.02);
  const mats = [
    mkLeafMat(THREE, '#295b30', 0.54),
    mkLeafMat(THREE, '#49823a', 0.56),
    mkLeafMat(THREE, '#9db945', 0.58)
  ];
  const leafGeo = buildHeartLeafGeo(THREE, 0.072, 0.056, 0.018, 0.009);

  const vines = 8;
  for (let i = 0; i < vines; i++) {
    const spread = ((i / (vines - 1)) - 0.5) * 1.85;
    const sx = Math.sin(spread);
    const sz = Math.cos(spread);
    const dropY = -0.20 - (1 - Math.abs(spread) * 0.35) * 0.17 - rng() * 0.05;
    const out = potR + 0.045 + rng() * 0.04;

    const pts = [
      new THREE.Vector3(sx * 0.02, pot.soilY, potCenterZ + sz * 0.02),
      new THREE.Vector3(sx * (potR + 0.02), pot.rimY + 0.045 + rng() * 0.03, potCenterZ + sz * (potR + 0.01)),
      new THREE.Vector3(sx * out * 1.25, potBaseY + 0.04, potCenterZ + Math.max(0.04, sz * out)),
      new THREE.Vector3(sx * out * 1.32 + (rng() - 0.5) * 0.04, dropY, potCenterZ + Math.max(0.05, sz * (out + 0.02)))
    ];
    const { curve } = addTube(THREE, group, pts, 0.0042, stemMat, 8, 4);
    populateVineLeaves(THREE, group, curve, leafGeo, mats, {
      count: 6,
      rng,
      upBias: 0.72,
      scaleBase: 1.05,
      scaleTip: 0.56
    });
  }
}

// =============================================================================
// BUILDER 7: SAMAMBAIA AMERICANA PAREDE
// =============================================================================
function buildWallFern(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 707);

  const pot = addLathePot(ctx, {
    rBottom: 0.068,
    rMid: 0.105,
    rTop: 0.102,
    potH: 0.145,
    style: 'ceramic',
    yBase: -0.02,
    zOffset: 0.004,
    halfWall: true
  });

  const frondGeo = buildPinnateFrondGeo(THREE, 0.34, 0.125, 0.12, 8, 0.78);
  const mats = [
    mkLeafMat(THREE, '#3a7a3f', 0.60),
    mkLeafMat(THREE, '#539649', 0.58)
  ];

  const count = 21;
  for (let i = 0; i < count; i++) {
    const tier = i < 7 ? 0 : i < 14 ? 1 : 2;
    const fan = ((i % 7) / 6 - 0.5) * Math.PI * 0.96 + (rng() - 0.5) * 0.12;
    const sx = Math.sin(fan);
    const sz = Math.cos(fan);
    const fm = placeMesh(THREE, group, frondGeo, mats[(i + tier) % 2], sx * 0.025, pot.soilY + 0.006, 0.025 + sz * 0.025);
    const sc = (0.76 + tier * 0.16) * (0.88 + rng() * 0.22);
    fm.scale.set(sc, sc, sc);

    const elev = tier === 0 ? 0.95 : tier === 1 ? 0.42 : -0.14;
    const dir = new THREE.Vector3(sx * 0.88, elev, Math.max(0.28, sz * 0.92)).normalize();
    const upHint = new THREE.Vector3(sx * 0.3, 1.0, sz * 0.5).normalize();
    orientAlong(THREE, fm, dir, upHint, (rng() - 0.5) * 0.18);
  }
}

// =============================================================================
// BUILDER 8: MACRAME JIBOIA PAREDE
// =============================================================================
function buildWallMacramePothos(ctx, recipe) {
  const { THREE, group } = ctx;
  const rng = makeRng(recipe.seed || 808);
  const woodMat = ctx.mkPbr('wood', '#b98d5d', { roughness: 0.72, metalness: 0.03 });
  const cordMat = mkSolidMat(THREE, '#e8dfd0', 0.92, 0.01);

  const dowelY = 0.32;
  const dowelZ = 0.022;
  // Wall peg/hook flush at z = 0
  const pegGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.018, 8);
  pegGeo.rotateX(Math.PI / 2);
  placeMesh(THREE, group, pegGeo, woodMat, 0, dowelY + 0.09, 0.009);

  // Horizontal wooden dowel
  const dowelGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.26, 10);
  dowelGeo.rotateZ(Math.PI / 2);
  placeMesh(THREE, group, dowelGeo, woodMat, 0, dowelY, dowelZ);

  // Top triangle hanger cords
  addTube(THREE, group, [
    new THREE.Vector3(-0.10, dowelY, dowelZ),
    new THREE.Vector3(0, dowelY + 0.09, 0.014),
    new THREE.Vector3(0.10, dowelY, dowelZ)
  ], 0.0038, cordMat, 6, 4);

  const potR = 0.078;
  const potH = 0.125;
  const potBaseY = -0.09;
  const potCenterZ = 0.115;

  // Decorative macrame back panel cords from dowel down to pot
  for (let i = 0; i < 4; i++) {
    const x = -0.078 + i * 0.052;
    addTube(THREE, group, [
      new THREE.Vector3(x, dowelY, dowelZ),
      new THREE.Vector3(x * 0.95, 0.18, 0.045),
      new THREE.Vector3(x * 0.92, potBaseY + potH, potCenterZ + (i === 1 || i === 2 ? potR * 0.65 : -potR * 0.45)),
      new THREE.Vector3(x * 0.35, potBaseY - 0.02, potCenterZ)
    ], 0.0036, cordMat, 8, 4);
  }
  // Tassel beneath pot
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 0.018;
    addTube(THREE, group, [
      new THREE.Vector3(0, potBaseY - 0.015, potCenterZ),
      new THREE.Vector3(ox, potBaseY - 0.11, potCenterZ + 0.005)
    ], 0.0032, cordMat, 4, 4);
  }

  const pot = addLathePot(ctx, {
    rBottom: potR * 0.72,
    rMid: potR * 1.06,
    rTop: potR,
    potH,
    style: 'ceramic',
    yBase: potBaseY,
    zOffset: potCenterZ
  });

  const stemMat = mkSolidMat(THREE, '#466a35', 0.76, 0.02);
  const leafMats = [
    mkLeafMat(THREE, '#356c38', 0.54),
    mkLeafMat(THREE, '#538e44', 0.56),
    mkLeafMat(THREE, '#8fb24d', 0.58)
  ];
  const leafGeo = buildHeartLeafGeo(THREE, 0.064, 0.052, 0.016, 0.008);

  const vines = 6;
  for (let i = 0; i < vines; i++) {
    const spread = ((i / (vines - 1)) - 0.5) * 1.6;
    const sx = Math.sin(spread);
    const sz = Math.cos(spread);
    const dropY = -0.34 - (1 - Math.abs(spread) * 0.3) * 0.08 + (rng() - 0.5) * 0.04;
    const out = potR + 0.04 + rng() * 0.032;

    const pts = [
      new THREE.Vector3(sx * 0.018, pot.soilY, potCenterZ + sz * 0.018),
      new THREE.Vector3(sx * (potR + 0.016), pot.rimY + 0.035, potCenterZ + sz * (potR + 0.012)),
      new THREE.Vector3(sx * out * 1.2, potBaseY - 0.02, potCenterZ + Math.max(0.03, sz * out)),
      new THREE.Vector3(sx * out * 1.15 + (rng() - 0.5) * 0.035, dropY, potCenterZ + Math.max(0.04, sz * (out + 0.02)))
    ];
    const { curve } = addTube(THREE, group, pts, 0.0038, stemMat, 8, 4);
    populateVineLeaves(THREE, group, curve, leafGeo, leafMats, {
      count: 6,
      rng,
      upBias: 0.72,
      scaleBase: 1.0,
      scaleTip: 0.56
    });
  }
}

// =============================================================================
// BUILDER 9: SAMAMBAIA BOSTON SUSPENSA (TETO)
// =============================================================================
function buildCeilingFern(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 909);
  const topY = h; // 0.92
  const potH = 0.165;
  const potR = 0.118;
  const potBaseY = 0.28;

  addMacrameHanger(THREE, group, {
    topY,
    potY: potBaseY,
    potH,
    rTop: potR,
    rMid: potR * 1.06,
    numCords: 4,
    cordColor: '#e6decb'
  });

  const pot = addLathePot(ctx, {
    rBottom: potR * 0.68,
    rMid: potR * 1.08,
    rTop: potR,
    potH,
    style: 'ceramic',
    yBase: potBaseY
  });

  const frondGeo = buildPinnateFrondGeo(THREE, 0.38, 0.135, 0.15, 8, 0.80);
  const mats = [
    mkLeafMat(THREE, '#37773c', 0.60),
    mkLeafMat(THREE, '#4e9146', 0.58)
  ];

  const total = 24;
  for (let i = 0; i < total; i++) {
    const tier = i < 8 ? 0 : i < 16 ? 1 : 2;
    const angle = (i / 8) * Math.PI * 2 + tier * 0.42 + (rng() - 0.5) * 0.15;
    const sx = Math.cos(angle);
    const sz = Math.sin(angle);
    const fm = placeMesh(THREE, group, frondGeo, mats[(i + tier) % 2], sx * 0.032, pot.soilY + 0.008, sz * 0.032);
    const sc = (0.76 + tier * 0.16) * (0.88 + rng() * 0.20);
    fm.scale.set(sc, sc, sc);

    const elev = tier === 0 ? 0.96 : tier === 1 ? 0.34 : -0.26;
    const dir = new THREE.Vector3(sx * 0.92, elev, sz * 0.92).normalize();
    const upHint = new THREE.Vector3(sx * 0.25, 1, sz * 0.25).normalize();
    orientAlong(THREE, fm, dir, upHint, (rng() - 0.5) * 0.16);
  }
}

// =============================================================================
// BUILDER 10: RHIPSALIS SUSPENSO MACRAME (TETO)
// =============================================================================
function buildCeilingRhipsalis(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1010);
  const topY = h; // 1.05
  const potH = 0.145;
  const potR = 0.095;
  const potBaseY = 0.44;

  addMacrameHanger(THREE, group, {
    topY,
    potY: potBaseY,
    potH,
    rTop: potR,
    rMid: potR * 1.06,
    numCords: 4,
    cordColor: '#e4dac6'
  });

  const pot = addLathePot(ctx, {
    rBottom: potR * 0.72,
    rMid: potR * 1.06,
    rTop: potR,
    potH,
    style: 'terracotta',
    yBase: potBaseY
  });

  const stemMat = mkLeafMat(THREE, '#4a7f42', 0.58);
  const stemMat2 = mkLeafMat(THREE, '#60984c', 0.56);
  const ribbonGeo = buildRibbonBladeGeo(THREE, 0.38, 0.015, 0.045, 0.003);

  const count = 26;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const sx = Math.cos(angle);
    const sz = Math.sin(angle);
    const isOuter = i % 2 === 0;
    const r = potR * (isOuter ? 0.88 : 0.48);

    const dropY = isOuter ? 0.06 + rng() * 0.16 : 0.18 + rng() * 0.14;
    addTube(THREE, group, [
      new THREE.Vector3(sx * r * 0.65, pot.soilY, sz * r * 0.65),
      new THREE.Vector3(sx * (potR + 0.022), pot.rimY + 0.018, sz * (potR + 0.022)),
      new THREE.Vector3(sx * (potR + 0.045 + rng() * 0.03), dropY + 0.16, sz * (potR + 0.045 + rng() * 0.03)),
      new THREE.Vector3(sx * (potR + 0.03 + rng() * 0.04), dropY, sz * (potR + 0.03 + rng() * 0.04))
    ], 0.0036, i % 3 === 0 ? stemMat2 : stemMat, 7, 4);

    // Secondary forked drooping ribbon leaflet
    const bm = placeMesh(THREE, group, ribbonGeo, i % 2 === 0 ? stemMat : stemMat2, sx * (potR + 0.028), pot.rimY - 0.02 - rng() * 0.08, sz * (potR + 0.028));
    const sc = 0.72 + rng() * 0.45;
    bm.scale.set(sc, sc, sc);
    orientAlong(
      THREE,
      bm,
      new THREE.Vector3(sx * 0.28, -0.95, sz * 0.28).normalize(),
      new THREE.Vector3(sx, 0.2, sz).normalize(),
      (rng() - 0.5) * 0.3
    );
  }
}

// =============================================================================
// BUILDER 11: COSTELA-DE-ADAO ESCULTURAL (MONSTERA REAL)
// =============================================================================
function buildMonsteraReal(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1111);
  const potH = 0.29;
  const rTop = 0.165;
  const pot = addLathePot(ctx, {
    rBottom: 0.125,
    rMid: 0.185,
    rTop,
    potH,
    style: 'ceramic'
  });

  const stemMat = mkSolidMat(THREE, '#2e5732', 0.72, 0.02);
  const mossMat = mkSolidMat(THREE, '#6b533c', 0.94, 0.01);
  const leafDark = mkLeafMat(THREE, '#245834', 0.52);
  const leafBright = mkLeafMat(THREE, '#357441', 0.54);
  const leafGeo = buildMonsteraLeafGeo(THREE, 0.33, 0.28, 0.082, 0.024);

  // Subtle coco-coir moss pole
  placeMesh(THREE, group, new THREE.CylinderGeometry(0.022, 0.024, 0.62, 8), mossMat, 0, pot.soilY + 0.30, -0.02);

  const leafCount = 11;
  for (let i = 0; i < leafCount; i++) {
    const t = i / (leafCount - 1);
    const angle = i * 2.39996 + 0.3; // golden angle phyllotaxis
    const sx = Math.cos(angle);
    const sz = Math.sin(angle);
    const height = 0.48 + t * (h - 0.58) * (0.9 + rng() * 0.15);
    const reach = 0.16 + (1 - t * 0.35) * 0.17 + rng() * 0.04;
    const tip = new THREE.Vector3(sx * reach, height, sz * reach);

    addTube(THREE, group, [
      new THREE.Vector3(sx * 0.028, pot.soilY, sz * 0.028),
      new THREE.Vector3(sx * reach * 0.42, (pot.soilY + height) * 0.56, sz * reach * 0.42),
      tip
    ], 0.0085 - t * 0.002, stemMat, 8, 5);

    const lm = placeMesh(THREE, group, leafGeo, i % 3 === 0 ? leafBright : leafDark, tip.x, tip.y, tip.z);
    const sc = (0.76 + (1 - Math.abs(t - 0.5)) * 0.42) * (0.92 + rng() * 0.14);
    lm.scale.set(sc, sc, sc);

    const dir = new THREE.Vector3(sx * 0.92, -0.18 + t * 0.42, sz * 0.92).normalize();
    const upHint = new THREE.Vector3(sx * 0.2, 1.0, sz * 0.2).normalize();
    orientAlong(THREE, lm, dir, upHint, (rng() - 0.5) * 0.2);
  }
}

// =============================================================================
// BUILDER 12: FICUS LYRATA CESTO PALHA
// =============================================================================
function buildFicusLyrata(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1212);
  const potH = 0.32;
  const rTop = 0.17;
  const pot = addLathePot(ctx, {
    rBottom: 0.138,
    rMid: 0.195,
    rTop,
    potH,
    style: 'straw'
  });

  const barkMat = mkSolidMat(THREE, '#6a523e', 0.88, 0.02);
  const leafDark = mkLeafMat(THREE, '#2a5a30', 0.52);
  const leafMid = mkLeafMat(THREE, '#3c7138', 0.54);
  const leafGeo = buildFiddleLeafGeo(THREE, 0.27, 0.175, 0.048, 0.018);

  // Main sinuous woody trunk
  const { curve: trunk } = addTube(THREE, group, [
    new THREE.Vector3(0, pot.soilY, 0),
    new THREE.Vector3(0.02, pot.soilY + 0.28, 0.012),
    new THREE.Vector3(-0.018, pot.soilY + 0.58, -0.015),
    new THREE.Vector3(0.012, 1.12, 0.01)
  ], 0.018, barkMat, 10, 6);

  // 3 main branches
  const branches = [
    [trunk.getPoint(0.62), new THREE.Vector3(0.11, 1.08, 0.08), new THREE.Vector3(0.16, 1.24, 0.11)],
    [trunk.getPoint(0.72), new THREE.Vector3(-0.12, 1.15, 0.04), new THREE.Vector3(-0.17, 1.32, 0.06)],
    [trunk.getPoint(0.84), new THREE.Vector3(0.02, 1.26, -0.10), new THREE.Vector3(0.03, h - 0.14, -0.12)]
  ];

  const attachLeaf = (basePos, angle, elev, sc, mat) => {
    const sx = Math.cos(angle);
    const sz = Math.sin(angle);
    const dir = new THREE.Vector3(sx * Math.cos(elev), Math.sin(elev), sz * Math.cos(elev)).normalize();
    const petEnd = basePos.clone().addScaledVector(dir, 0.045);
    addTube(THREE, group, [basePos, petEnd], 0.0042, barkMat, 3, 4);

    const lm = placeMesh(THREE, group, leafGeo, mat, petEnd.x, petEnd.y, petEnd.z);
    lm.scale.set(sc, sc, sc);
    const upHint = new THREE.Vector3(-sx * 0.25, 1.0, -sz * 0.25).normalize();
    orientAlong(THREE, lm, dir, upHint, (rng() - 0.5) * 0.2);
  };

  for (let b = 0; b < branches.length; b++) {
    const { curve } = addTube(THREE, group, branches[b], 0.010, barkMat, 6, 5);
    for (let i = 0; i < 6; i++) {
      const t = 0.22 + (i / 5) * 0.78;
      const p = curve.getPoint(t);
      const a = b * 2.1 + i * 2.35 + (rng() - 0.5) * 0.25;
      attachLeaf(p, a, 0.25 + t * 0.48, 0.76 + (1 - t * 0.32) * 0.32, (i + b) % 2 === 0 ? leafDark : leafMid);
    }
  }

  // Crown leaves around top of central trunk
  for (let i = 0; i < 7; i++) {
    const t = 0.68 + (i / 6) * 0.32;
    const p = trunk.getPoint(t);
    const a = i * 2.399 + 0.5;
    attachLeaf(p, a, 0.32 + (i / 6) * 0.52, 0.85 + rng() * 0.22, i % 3 === 0 ? leafMid : leafDark);
  }
}

// =============================================================================
// BUILDER 13: PALMEIRA ARECA BAMBU
// =============================================================================
function buildArecaPalm(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1313);
  const potH = 0.34;
  const rTop = 0.165;
  const pot = addLathePot(ctx, {
    rBottom: 0.118,
    rMid: 0.15,
    rTop,
    potH,
    style: 'ceramic'
  });

  const caneMat = mkSolidMat(THREE, '#728c4b', 0.68, 0.02);
  const frondGeo = buildPinnateFrondGeo(THREE, 0.58, 0.26, 0.22, 10, 0.52);
  const leafDark = mkLeafMat(THREE, '#3a7a3e', 0.56);
  const leafLight = mkLeafMat(THREE, '#539448', 0.58);

  const caneCount = 8;
  for (let i = 0; i < caneCount; i++) {
    const a = (i / caneCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const sx = Math.cos(a);
    const sz = Math.sin(a);
    const r = 0.02 + rng() * 0.048;
    const caneH = 0.64 + (i % 3) * 0.20 + rng() * 0.12;
    const top = new THREE.Vector3(sx * (r + 0.08 + rng() * 0.06), caneH, sz * (r + 0.08 + rng() * 0.06));
    addTube(THREE, group, [
      new THREE.Vector3(sx * r, pot.soilY, sz * r),
      new THREE.Vector3(sx * (r + 0.03), (pot.soilY + caneH) * 0.52, sz * (r + 0.03)),
      top
    ], 0.011 - (i % 2) * 0.002, caneMat, 7, 5);

    const fronds = i < 6 ? 2 : 1;
    for (let f = 0; f < fronds; f++) {
      const fa = a + (f === 0 ? 0.18 : -0.42) + (rng() - 0.5) * 0.2;
      const fx = Math.cos(fa);
      const fz = Math.sin(fa);
      const fm = placeMesh(THREE, group, frondGeo, (i + f) % 2 === 0 ? leafDark : leafLight, top.x, top.y, top.z);
      const sc = 0.78 + (caneH / h) * 0.34;
      fm.scale.set(sc, sc, sc);
      const elev = f === 0 ? 0.68 + rng() * 0.22 : 0.24 + rng() * 0.20;
      const dir = new THREE.Vector3(fx * Math.cos(elev), Math.sin(elev), fz * Math.cos(elev)).normalize();
      const upHint = new THREE.Vector3(fx * 0.2, 1.0, fz * 0.2).normalize();
      orientAlong(THREE, fm, dir, upHint, (rng() - 0.5) * 0.18);
    }
  }
}

// =============================================================================
// BUILDER 14: ZAMIOCULCA VASO CIMENTO
// =============================================================================
function buildZamioculca(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1414);
  const potH = 0.28;
  const rTop = 0.145;
  const pot = addLathePot(ctx, {
    rBottom: 0.118,
    rMid: 0.136,
    rTop,
    potH,
    style: 'cement'
  });

  const stemMat = mkSolidMat(THREE, '#355c2e', 0.56, 0.02);
  const darkLeaf = mkLeafMat(THREE, '#24522a', 0.52);
  const brightLeaf = mkLeafMat(THREE, '#49823c', 0.52);
  const leafletGeo = buildOvalLeafletGeo(THREE, 0.088, 0.044, 0.015, 0.008);

  const stems = 9;
  for (let i = 0; i < stems; i++) {
    const ring = i < 3 ? 0 : 1;
    const a = (i / stems) * Math.PI * 2 + ring * 0.4 + (rng() - 0.5) * 0.2;
    const sx = Math.cos(a);
    const sz = Math.sin(a);
    const r = ring === 0 ? 0.02 : 0.058 + rng() * 0.02;
    const sH = 0.56 + (ring === 0 ? 0.24 : 0.04) + rng() * 0.09;
    const lean = ring === 0 ? 0.09 : 0.17 + rng() * 0.04;

    const { curve } = addTube(THREE, group, [
      new THREE.Vector3(sx * r, pot.soilY, sz * r),
      new THREE.Vector3(sx * (r + lean * 0.45), (pot.soilY + sH) * 0.58, sz * (r + lean * 0.45)),
      new THREE.Vector3(sx * (r + lean), Math.min(h - 0.04, sH), sz * (r + lean))
    ], 0.0085, stemMat, 7, 5);

    const pairs = 4;
    for (let pIdx = 0; pIdx < pairs; pIdx++) {
      const t = 0.26 + (pIdx / (pairs - 1)) * 0.70;
      const pt = curve.getPoint(t);
      const tang = curve.getTangent(t);
      const sideVec = new THREE.Vector3(-sz, 0, sx).normalize();
      const mat = pIdx === pairs - 1 ? brightLeaf : darkLeaf;

      for (const side of [-1, 1]) {
        const lm = placeMesh(THREE, group, leafletGeo, mat, pt.x, pt.y, pt.z);
        const sc = 0.96 - pIdx * 0.08 + (rng() - 0.5) * 0.08;
        lm.scale.set(sc, sc, sc);
        const dir = sideVec.clone().multiplyScalar(side * 0.85).addScaledVector(tang, 0.52).normalize();
        const upHint = new THREE.Vector3(sx * 0.35, 1.0, sz * 0.35).normalize();
        orientAlong(THREE, lm, dir, upHint, side * 0.14);
      }
    }
  }
}

// =============================================================================
// BUILDER 15: AVE-DO-PARAISO (STRELITZIA NICOLAI)
// =============================================================================
function buildBirdOfParadise(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1515);
  const potH = 0.35;
  const rTop = 0.17;
  const pot = addLathePot(ctx, {
    rBottom: 0.125,
    rMid: 0.155,
    rTop,
    potH,
    style: 'ceramic'
  });

  const stemMat = mkSolidMat(THREE, '#3a6636', 0.68, 0.02);
  const leafDark = mkLeafMat(THREE, '#2a6035', 0.54);
  const leafMid = mkLeafMat(THREE, '#3e7c41', 0.56);
  const leafGeo = buildStrelitziaLeafGeo(THREE, 0.54, 0.24, 0.13, 0.028);

  const count = 9;
  for (let i = 0; i < count; i++) {
    const a = ((i / (count - 1)) - 0.5) * Math.PI * 1.45 + (i % 2 === 0 ? 0.12 : -0.12);
    const sx = Math.sin(a);
    const sz = Math.cos(a) * (i % 2 === 0 ? 1 : -0.85);
    const topY = 0.68 + (1 - Math.abs(a) / 2.6) * 0.56 + (rng() - 0.5) * 0.12;
    const reach = 0.14 + Math.abs(sx) * 0.14 + rng() * 0.05;
    const tip = new THREE.Vector3(sx * reach, Math.min(h - 0.36, topY), sz * reach * 0.72);

    addTube(THREE, group, [
      new THREE.Vector3(sx * 0.028, pot.soilY, sz * 0.018),
      new THREE.Vector3(sx * reach * 0.45, (pot.soilY + tip.y) * 0.54, sz * reach * 0.32),
      tip
    ], 0.010, stemMat, 8, 5);

    const lm = placeMesh(THREE, group, leafGeo, i % 3 === 0 ? leafMid : leafDark, tip.x, tip.y, tip.z);
    const sc = 0.78 + (tip.y / 1.26) * 0.34;
    lm.scale.set(sc, sc, sc);
    const dir = new THREE.Vector3(sx * 0.62, 0.76 - Math.abs(sx) * 0.24, sz * 0.54).normalize();
    const upHint = new THREE.Vector3(sx * 0.2, 0.9, sz * 0.4).normalize();
    orientAlong(THREE, lm, dir, upHint, (rng() - 0.5) * 0.14);
  }

  // Two signature orange-and-blue Strelitzia blooms
  const orangeMat = mkLeafMat(THREE, '#e66c1f', 0.56);
  const blueMat = mkLeafMat(THREE, '#2e589e', 0.56);
  const bractGeo = buildOliveLeafGeo(THREE, 0.135, 0.032);
  const crestGeo = buildOliveLeafGeo(THREE, 0.088, 0.022);

  for (const fx of [-0.08, 0.09]) {
    const base = new THREE.Vector3(fx, 0.88 + (fx > 0 ? 0.14 : 0), 0.06);
    addTube(THREE, group, [
      new THREE.Vector3(fx * 0.3, pot.soilY, 0.02),
      base
    ], 0.007, stemMat, 6, 4);

    const spathe = placeMesh(THREE, group, bractGeo, stemMat, base.x, base.y, base.z);
    orientAlong(THREE, spathe, new THREE.Vector3(fx > 0 ? 0.86 : -0.86, 0.34, 0.36).normalize(), new THREE.Vector3(0, 1, 0), 0);

    for (let c = 0; c < 3; c++) {
      const mat = c === 2 ? blueMat : orangeMat;
      const cm = placeMesh(THREE, group, crestGeo, mat, base.x + (fx > 0 ? 0.045 : -0.045), base.y + 0.022, base.z + 0.015);
      orientAlong(
        THREE,
        cm,
        new THREE.Vector3((fx > 0 ? 0.2 : -0.2) + (c - 1) * 0.34, 0.92, 0.22).normalize(),
        new THREE.Vector3(0, 0, 1),
        0
      );
    }
  }
}

// =============================================================================
// BUILDER 16: OLIVEIRA VASO TERRACOTA
// =============================================================================
function buildOliveTree(ctx, recipe) {
  const { THREE, group, h } = ctx;
  const rng = makeRng(recipe.seed || 1616);
  const potH = 0.34;
  const rTop = 0.175;
  const pot = addLathePot(ctx, {
    rBottom: 0.125,
    rMid: 0.188,
    rTop,
    potH,
    style: 'terracotta',
    saucer: true
  });

  const barkMat = mkSolidMat(THREE, '#7c6b5a', 0.92, 0.02);
  const sageDark = mkLeafMat(THREE, '#566d4e', 0.66);
  const sageSilver = mkLeafMat(THREE, '#8fa086', 0.64);
  const oliveLeafGeo = buildOliveLeafGeo(THREE, 0.074, 0.018);

  // Gnarled twisting Mediterranean trunk
  const { curve: trunk } = addTube(THREE, group, [
    new THREE.Vector3(0, pot.soilY, 0),
    new THREE.Vector3(-0.028, pot.soilY + 0.24, 0.022),
    new THREE.Vector3(0.032, pot.soilY + 0.50, -0.018),
    new THREE.Vector3(-0.008, 0.98, 0.01)
  ], 0.021, barkMat, 10, 6);

  const limbs = [
    [trunk.getPoint(0.76), new THREE.Vector3(0.14, 1.12, 0.10), new THREE.Vector3(0.24, 1.28, 0.14)],
    [trunk.getPoint(0.82), new THREE.Vector3(-0.15, 1.16, 0.08), new THREE.Vector3(-0.25, 1.32, 0.11)],
    [trunk.getPoint(0.88), new THREE.Vector3(0.09, 1.24, -0.15), new THREE.Vector3(0.14, 1.39, -0.22)],
    [trunk.getPoint(0.95), new THREE.Vector3(-0.07, 1.28, -0.12), new THREE.Vector3(-0.11, h - 0.14, -0.16)],
    [trunk.getPoint(0.99), new THREE.Vector3(0.02, 1.26, 0.04), new THREE.Vector3(0.04, h - 0.08, 0.06)]
  ];

  const clusterLeaf = (center, spread, count) => {
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const phi = (rng() - 0.35) * Math.PI * 0.72;
      const r = spread * (0.28 + rng() * 0.72);
      const lx = center.x + Math.cos(a) * Math.cos(phi) * r;
      const ly = center.y + Math.sin(phi) * r * 0.7;
      const lz = center.z + Math.sin(a) * Math.cos(phi) * r;
      const mat = i % 2 === 0 ? sageDark : sageSilver;
      const lm = placeMesh(THREE, group, oliveLeafGeo, mat, lx, ly, lz);
      const sc = 0.88 + rng() * 0.38;
      lm.scale.set(sc, sc, sc);
      const dir = new THREE.Vector3(lx - center.x, ly - center.y + 0.04, lz - center.z).normalize();
      orientAlong(THREE, lm, dir, new THREE.Vector3(0, 1, 0), (rng() - 0.5) * 0.45);
    }
  };

  for (const lPts of limbs) {
    const { curve } = addTube(THREE, group, lPts, 0.009, barkMat, 6, 5);
    clusterLeaf(curve.getPoint(0.62), 0.11, 6);
    clusterLeaf(curve.getPoint(0.98), 0.15, 10);
  }
}

// =============================================================================
// EXPORTS
// =============================================================================
export const BOTANICAL_BUILDERS = {
  bot_trailing_vine: buildTrailingVinePlant,
  bot_string_of_pearls: buildStringOfPearls,
  bot_chlorophytum: buildChlorophytum,
  bot_orchid: buildOrchidPhalaenopsis,
  bot_echeveria: buildEcheveriaRosette,
  bot_wall_trailing: buildWallTrailingPlant,
  bot_wall_fern: buildWallFern,
  bot_wall_macrame: buildWallMacramePothos,
  bot_ceiling_fern: buildCeilingFern,
  bot_ceiling_rhipsalis: buildCeilingRhipsalis,
  bot_monstera: buildMonsteraReal,
  bot_ficus_lyrata: buildFicusLyrata,
  bot_areca_palm: buildArecaPalm,
  bot_zamioculca: buildZamioculca,
  bot_bird_of_paradise: buildBirdOfParadise,
  bot_olive_tree: buildOliveTree
};

export const RECIPES_BOTANICAL = {
  bot_jiboia_cascata: {
    builder: 'bot_trailing_vine',
    seed: 111,
    potStyle: 'terracotta',
    potH: 0.135,
    rTop: 0.088,
    leafType: 'heart',
    leafColors: ['#2e6635', '#4b8c42', '#95b84b'],
    stemColor: '#486c36',
    frontVines: 5,
    leavesPerFront: 7,
    minDrop: -0.32,
    maxDrop: -0.48
  },
  bot_colar_perolas: {
    builder: 'bot_string_of_pearls',
    seed: 222
  },
  bot_hera_inglesa: {
    builder: 'bot_trailing_vine',
    seed: 333,
    potStyle: 'ceramic',
    potH: 0.125,
    rTop: 0.082,
    leafType: 'ivy',
    leafColors: ['#2d5732', '#3d6f3d', '#588751'],
    stemColor: '#465838',
    frontVines: 5,
    leavesPerFront: 7,
    minDrop: -0.28,
    maxDrop: -0.44
  },
  bot_clorofito_prateleira: {
    builder: 'bot_chlorophytum',
    seed: 444
  },
  bot_peperomia_cascata: {
    builder: 'bot_trailing_vine',
    seed: 555,
    potStyle: 'terracotta',
    potH: 0.128,
    rTop: 0.082,
    leafType: 'peperomia',
    leafColors: ['#3b7438', '#528f44', '#6ba354'],
    stemColor: '#6f5c44',
    frontVines: 5,
    leavesPerFront: 7,
    minDrop: -0.26,
    maxDrop: -0.40
  },
  bot_orquidea_branca: {
    builder: 'bot_orchid',
    seed: 666
  },
  bot_suculenta_roseta: {
    builder: 'bot_echeveria',
    seed: 777
  },
  bot_filodendro_parede: {
    builder: 'bot_wall_trailing',
    seed: 888
  },
  bot_samambaia_parede: {
    builder: 'bot_wall_fern',
    seed: 999
  },
  bot_jiboia_macrame_parede: {
    builder: 'bot_wall_macrame',
    seed: 1011
  },
  bot_samambaia_teto: {
    builder: 'bot_ceiling_fern',
    seed: 1112
  },
  bot_rhipsalis_teto: {
    builder: 'bot_ceiling_rhipsalis',
    seed: 1213
  },
  bot_costela_adao_real: {
    builder: 'bot_monstera',
    seed: 1314
  },
  bot_ficus_lyrata_real: {
    builder: 'bot_ficus_lyrata',
    seed: 1415
  },
  bot_palmeira_areca: {
    builder: 'bot_areca_palm',
    seed: 1516
  },
  bot_zamioculca: {
    builder: 'bot_zamioculca',
    seed: 1617
  },
  bot_ave_paraiso: {
    builder: 'bot_bird_of_paradise',
    seed: 1718
  },
  bot_oliveira_vaso: {
    builder: 'bot_olive_tree',
    seed: 1819
  }
};
