// =============================================================================
// ARQUITETURA REAL: QUARTO, COZINHA (createCozinha) E BANHEIRO (createBanheiro)
// =============================================================================
import { ROOM_W, ROOM_D, ROOM_H, WALL_T, HALF_W, HALF_D } from './constants.js';

function markTintable(mesh) {
  if (mesh) mesh.userData.tintable = true;
  return mesh;
}

export function buildBedroomArchitecture(THREE, scene, sharedTex) {
  const { floorPBR, plasterPBR, pvcPBR } = sharedTex;

  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorPBR.mosaic.map,
    bumpMap: floorPBR.mosaic.bumpMap,
    bumpScale: floorPBR.mosaic.bumpScale,
    roughnessMap: floorPBR.mosaic.roughnessMap,
    roughness: floorPBR.mosaic.roughness,
    metalness: 0.04
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  roomGroup.add(floorMesh);

  // Base externa (pedestal arquitetônico sutil abaixo do piso)
  const slabMesh = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_W + WALL_T * 2, 0.12, ROOM_D + WALL_T * 2),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 })
  );
  slabMesh.position.y = -0.062;
  roomGroup.add(slabMesh);

  // Teto PVC + Plafon LED
  const ceilingGroup = new THREE.Group();
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: pvcPBR.map,
    bumpMap: pvcPBR.bumpMap,
    bumpScale: pvcPBR.bumpScale,
    roughnessMap: pvcPBR.roughnessMap,
    roughness: pvcPBR.roughness,
    metalness: 0.04
  });
  const ceilingMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilingMat);
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.y = ROOM_H;
  ceilingGroup.add(ceilingMesh);

  const plafonMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#f8fbff',
    emissiveIntensity: 2.2,
    roughness: 0.2
  });
  const plafon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.28), plafonMat);
  plafon.position.set(0, ROOM_H - 0.014, 0);
  ceilingGroup.add(plafon);
  roomGroup.add(ceilingGroup);

  // Materiais individuais para cada parede (suporta parede de destaque)
  const mkWallMat = () => new THREE.MeshStandardMaterial({
    color: '#eceae4',
    map: plasterPBR.map,
    bumpMap: plasterPBR.bumpMap,
    bumpScale: plasterPBR.bumpScale,
    roughnessMap: plasterPBR.roughnessMap,
    roughness: plasterPBR.roughness
  });
  const wallMats = {
    north: mkWallMat(),
    south: mkWallMat(),
    east:  mkWallMat(),
    west:  mkWallMat()
  };

  const wallGroups = {
    north: new THREE.Group(),
    south: new THREE.Group(),
    east:  new THREE.Group(),
    west:  new THREE.Group()
  };
  const wallNormals = {
    north: new THREE.Vector3(0, 0, 1),
    south: new THREE.Vector3(0, 0, -1),
    east:  new THREE.Vector3(-1, 0, 0),
    west:  new THREE.Vector3(1, 0, 0)
  };
  Object.values(wallGroups).forEach(g => roomGroup.add(g));

  function addWallBox(group, mat, w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }

  // --- PAREDE NORTE (z = -HALF_D) ---
  const zn = -HALF_D - WALL_T / 2;
  addWallBox(wallGroups.north, wallMats.north, 0.20, ROOM_H, WALL_T, -1.45, ROOM_H / 2, zn);
  addWallBox(wallGroups.north, wallMats.north, 0.83, ROOM_H - 2.08, WALL_T, -0.935, 2.08 + (ROOM_H - 2.08) / 2, zn);
  addWallBox(wallGroups.north, wallMats.north, 1.14, ROOM_H, WALL_T, 0.05, ROOM_H / 2, zn);
  addWallBox(wallGroups.north, wallMats.north, 0.76, ROOM_H - 2.18, WALL_T, 1.00, 2.18 + (ROOM_H - 2.18) / 2, zn);
  addWallBox(wallGroups.north, wallMats.north, 0.17, ROOM_H, WALL_T, 1.465, ROOM_H / 2, zn);

  // Porta de Alumínio com pivô na esquerda (abre para dentro do quarto)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.35, 0, -HALF_D + 0.01);
  wallGroups.north.add(doorPivot);
  const aluMat = new THREE.MeshStandardMaterial({ color: '#b4bcc4', roughness: 0.32, metalness: 0.78 });
  const frostedMat = new THREE.MeshStandardMaterial({ color: '#dce8f2', roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0.65 });

  const doorLeaf = new THREE.Group();
  const dFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.06, 0.04), aluMat); dFrameL.position.set(0.025, 1.03, 0);
  const dFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.06, 0.04), aluMat); dFrameR.position.set(0.785, 1.03, 0);
  const dFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.06, 0.04), aluMat); dFrameT.position.set(0.405, 2.03, 0);
  const dPanelB = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.96, 0.028), aluMat); dPanelB.position.set(0.405, 0.48, 0);
  const dGlass  = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.02, 0.012), frostedMat); dGlass.position.set(0.405, 1.49, 0);
  doorLeaf.add(dFrameL, dFrameR, dFrameT, dPanelB, dGlass);
  for (let i = 1; i <= 3; i++) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.02, 0.024), aluMat);
    vBar.position.set(0.05 + i * 0.18, 1.49, 0);
    doorLeaf.add(vBar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.026), aluMat);
  hBar.position.set(0.405, 1.56, 0);
  doorLeaf.add(hBar);
  const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.06), aluMat);
  dHandle.position.set(0.75, 0.98, 0.035);
  doorLeaf.add(dHandle);
  doorPivot.add(doorLeaf);

  // --- PAREDE SUL (z = +HALF_D) ---
  const zs = HALF_D + WALL_T / 2;
  addWallBox(wallGroups.south, wallMats.south, 0.10, ROOM_H, WALL_T, -1.50, ROOM_H / 2, zs);
  addWallBox(wallGroups.south, wallMats.south, 0.87, ROOM_H - 2.08, WALL_T, -1.015, 2.08 + (ROOM_H - 2.08) / 2, zs);
  addWallBox(wallGroups.south, wallMats.south, 2.13, ROOM_H, WALL_T, 0.485, ROOM_H / 2, zs);

  // Soleira / espelho do degrau superior ligando quarto (y=0) à cozinha (y=-0.30)
  const thresholdStep = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.30, 0.18),
    new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.55 })
  );
  thresholdStep.position.set(-1.015, -0.15, HALF_D + 0.08);
  thresholdStep.receiveShadow = true;
  roomGroup.add(thresholdStep);

  // --- PAREDE OESTE ---
  addWallBox(wallGroups.west, wallMats.west, WALL_T, ROOM_H, ROOM_D + WALL_T * 2, -HALF_W - WALL_T / 2, ROOM_H / 2, 0);

  // --- PAREDE LESTE ---
  addWallBox(wallGroups.east, wallMats.east, WALL_T, ROOM_H, ROOM_D + WALL_T * 2, HALF_W + WALL_T / 2, ROOM_H / 2, 0);

  // Tomadas e interruptores
  function addOutlet(wallName, x, y, z, rotY) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.11, 0.012),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    wallGroups[wallName].add(m);
  }
  addOutlet('west', -HALF_W + 0.008, 1.15, -0.45, Math.PI / 2);
  addOutlet('south', -0.42, 1.22, HALF_D - 0.008, Math.PI);
  addOutlet('south', 0.62, 1.15, HALF_D - 0.008, Math.PI);
  addOutlet('east', HALF_W - 0.008, 1.05, 1.12, -Math.PI / 2);

  return { roomGroup, floorMat, floorMesh, ceilingGroup, ceilingMat, plafonMat, wallMats, wallGroups, wallNormals, doorPivot };
}

// =============================================================================
// MÓDULO INTEGRADO DA COZINHA (createCozinha)
// =============================================================================
export function createCozinha(THREE, options = {}) {
  const {
    includeLights = false,
    castShadows = true,
    receiveShadows = true,
    showCeiling = true
  } = options;

  const DIM = {
    width: 2.85,
    depth: 3.6,
    height: 2.65,
    wallThickness: 0.15,
    minX: -2.37,
    maxX: 0.48,
    minZ: -3.6,
    maxZ: 0,
    stepHeight: 0.3
  };

  const bounds = { ...DIM };
  const openings = [
    { id: 'cz_open_passagem_sul', type: 'passage', wall: 'south', centerLocal: [0, 1.15, 0], width: 0.96, height: 2.3, sillHeight: 0, connectsTo: 'corredor' },
    { id: 'cz_open_porta_ext', type: 'door', wall: 'north', centerLocal: [-0.01, 1.05, -3.6], width: 0.78, height: 2.1, sillHeight: 0, connectsTo: 'area_externa' },
    { id: 'cz_open_janela_norte', type: 'window', wall: 'north', centerLocal: [-1.25, 2.0, -3.6], width: 0.78, height: 0.76, sillHeight: 1.62, connectsTo: 'area_externa' }
  ];

  // Recursos de cozinha são compartilhados entre instâncias e protegidos contra dispose indevido
  const trackGeo = (geo) => { geo.userData.shared = true; return geo; };
  const trackMat = (mat) => { mat.userData.shared = true; return mat; };
  const trackTex = (tex, isColor = true) => {
    if (isColor && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.shared = true;
    return tex;
  };

  function makeCanvas(w, h) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function createFloorTextures() {
    const size = 1024, cells = 4, cellPx = size / cells;
    const colorCanvas = makeCanvas(size, size);
    const bumpCanvas = makeCanvas(size, size);
    if (!colorCanvas || !bumpCanvas) return { map: null, bumpMap: null };

    const ctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');
    const rand = seededRandom(51214);

    const tilePalette = [
      { base: '#a7acb0', vein: '#7e848a', light: '#c5cacd' },
      { base: '#dcd9ce', vein: '#beb9ab', light: '#eceae1' },
      { base: '#cabca5', vein: '#a9987e', light: '#dfd3be' },
      { base: '#b7a58c', vein: '#968369', light: '#cbbba4' }
    ];
    const layoutGrid = [
      [0, 1, 2, 1],
      [2, 0, 1, 3],
      [1, 2, 0, 1],
      [3, 1, 2, 0]
    ];

    ctx.fillStyle = '#594f45';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#404040';
    bctx.fillRect(0, 0, size, size);

    const grout = 6;
    for (let gy = 0; gy < cells; gy++) {
      for (let gx = 0; gx < cells; gx++) {
        const pal = tilePalette[layoutGrid[gy][gx]];
        const x0 = gx * cellPx + grout * 0.5;
        const y0 = gy * cellPx + grout * 0.5;
        const w = cellPx - grout;
        const h = cellPx - grout;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, w, h);
        ctx.clip();
        ctx.fillStyle = pal.base;
        ctx.fillRect(x0, y0, w, h);

        for (let i = 0; i < 16; i++) {
          const cx = x0 + rand() * w, cy = y0 + rand() * h, rad = 18 + rand() * 58;
          const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
          grad.addColorStop(0, i % 2 === 0 ? pal.light : pal.vein);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.22 + rand() * 0.16;
          ctx.fillStyle = grad;
          ctx.fillRect(x0, y0, w, h);
        }

        ctx.globalAlpha = 0.26;
        ctx.strokeStyle = pal.vein;
        for (let v = 0; v < 5; v++) {
          ctx.lineWidth = 1 + rand() * 2.2;
          ctx.beginPath();
          let vx = x0 + rand() * w, vy = y0 + rand() * h;
          ctx.moveTo(vx, vy);
          for (let s = 0; s < 4; s++) {
            vx += (rand() - 0.5) * 90;
            vy += (rand() - 0.5) * 90;
            ctx.lineTo(vx, vy);
          }
          ctx.stroke();
        }
        ctx.restore();

        bctx.fillStyle = '#e8e8e8';
        bctx.fillRect(x0, y0, w, h);
        bctx.strokeStyle = '#b8b8b8';
        bctx.lineWidth = 2;
        bctx.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
      }
    }

    const map = trackTex(new THREE.CanvasTexture(colorCanvas), true);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(DIM.width / 1.8, DIM.depth / 1.8);
    map.anisotropy = 4;

    const bumpMap = trackTex(new THREE.CanvasTexture(bumpCanvas), false);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(DIM.width / 1.8, DIM.depth / 1.8);
    return { map, bumpMap };
  }

  function createWallPlasterTextures() {
    const size = 512;
    const colorCanvas = makeCanvas(size, size);
    const bumpCanvas = makeCanvas(size, size);
    if (!colorCanvas || !bumpCanvas) return { map: null, bumpMap: null };

    const ctx = colorCanvas.getContext('2d');
    const bctx = bumpCanvas.getContext('2d');
    const rand = seededRandom(51208);

    ctx.fillStyle = '#e2e3df';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 60; i++) {
      const x = rand() * size, y = rand() * size, r = 20 + rand() * 85;
      const shade = rand() > 0.35 ? 'rgba(155,158,152,0.08)' : 'rgba(250,250,247,0.09)';
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, shade);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    for (let i = 0; i < 3200; i++) {
      const x = rand() * size, y = rand() * size, s = 1 + rand() * 2;
      const v = Math.floor(105 + rand() * 45);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(x, y, s, s);
      if (i % 5 === 0) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(140,142,138,0.06)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, s, s);
      }
    }

    const map = trackTex(new THREE.CanvasTexture(colorCanvas), true);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(0.65, 0.65);

    const bumpMap = trackTex(new THREE.CanvasTexture(bumpCanvas), false);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(0.65, 0.65);
    return { map, bumpMap };
  }

  function createWhiteTileTextures(repeatX = 1, repeatY = 1) {
    const size = 512, cells = 2, cellPx = size / cells;
    const c = makeCanvas(size, size), bc = makeCanvas(size, size);
    if (!c || !bc) return { map: null, bumpMap: null };

    const ctx = c.getContext('2d'), bctx = bc.getContext('2d');
    ctx.fillStyle = '#c8ccc9';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#505050';
    bctx.fillRect(0, 0, size, size);

    const g = 5;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const px = x * cellPx + g * 0.5, py = y * cellPx + g * 0.5;
        const w = cellPx - g, h = cellPx - g;
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f2f4f3' : '#eef0ef';
        ctx.fillRect(px, py, w, h);
        bctx.fillStyle = '#ececec';
        bctx.fillRect(px, py, w, h);
      }
    }

    const map = trackTex(new THREE.CanvasTexture(c), true);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);

    const bumpMap = trackTex(new THREE.CanvasTexture(bc), false);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX, repeatY);
    return { map, bumpMap };
  }

  function createPVCCeilingTextures() {
    const w = 512, h = 256;
    const c = makeCanvas(w, h), bc = makeCanvas(w, h);
    if (!c || !bc) return { map: null, bumpMap: null };

    const ctx = c.getContext('2d'), bctx = bc.getContext('2d');
    const strips = 4, sw = w / strips;
    for (let i = 0; i < strips; i++) {
      const x = i * sw;
      const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
      grad.addColorStop(0, '#d8dee4');
      grad.addColorStop(0.05, '#eef1f5');
      grad.addColorStop(0.5, '#f4f6f9');
      grad.addColorStop(0.95, '#e8edf2');
      grad.addColorStop(1, '#cfd6de');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, sw, h);

      bctx.fillStyle = '#e0e0e0';
      bctx.fillRect(x + 3, 0, sw - 6, h);
      bctx.fillStyle = '#555555';
      bctx.fillRect(x, 0, 3, h);
      bctx.fillRect(x + sw - 3, 0, 3, h);
    }

    const map = trackTex(new THREE.CanvasTexture(c), true);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(DIM.width / 0.8, 1);

    const bumpMap = trackTex(new THREE.CanvasTexture(bc), false);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(DIM.width / 0.8, 1);
    return { map, bumpMap };
  }

  function createStainlessTexture() {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    const rand = seededRandom(901);
    ctx.fillStyle = '#cfd5da';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const alpha = 0.04 + rand() * 0.06;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,88,95,${alpha})`;
      ctx.fillRect(0, y, 256, 1);
    }
    const map = trackTex(new THREE.CanvasTexture(c), true);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }

  function createLambriTexture() {
    const c = makeCanvas(256, 512), bc = makeCanvas(256, 512);
    if (!c || !bc) return { map: null, bumpMap: null };
    const ctx = c.getContext('2d'), bctx = bc.getContext('2d');
    const slats = 16, sh = 512 / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * sh;
      const g = ctx.createLinearGradient(0, y, 0, y + sh);
      g.addColorStop(0, '#9fa6ad');
      g.addColorStop(0.18, '#d4dae0');
      g.addColorStop(0.82, '#c2c9d0');
      g.addColorStop(1, '#8c939a');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 256, sh);

      bctx.fillStyle = '#dadada';
      bctx.fillRect(0, y + 3, 256, sh - 6);
      bctx.fillStyle = '#484848';
      bctx.fillRect(0, y, 256, 3);
    }
    return {
      map: trackTex(new THREE.CanvasTexture(c), true),
      bumpMap: trackTex(new THREE.CanvasTexture(bc), false)
    };
  }

  function createEnergyStickerTexture() {
    const c = makeCanvas(128, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#1c6ab3';
    ctx.fillRect(6, 6, 116, 36);
    ['#2ca048', '#76b82a', '#d9d224', '#e88b23', '#d63b2b'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(12, 54 + i * 24, 48 + i * 12, 16);
    });
    ctx.fillStyle = '#4a535c';
    ctx.fillRect(12, 188, 104, 10);
    ctx.fillRect(12, 206, 84, 8);
    ctx.fillRect(12, 224, 96, 8);
    return trackTex(new THREE.CanvasTexture(c), true);
  }

  const floorTex = createFloorTextures();
  const wallTex = createWallPlasterTextures();
  const pvcTex = createPVCCeilingTextures();
  const inoxTex = createStainlessTexture();
  const lambriTex = createLambriTexture();
  const stickerTex = createEnergyStickerTexture();

  const mkWallMat = () => trackMat(new THREE.MeshStandardMaterial({
    color: '#eceae4',
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.9,
    metalness: 0.0
  }));
  const wallMats = {
    north: mkWallMat(),
    south: mkWallMat(),
    east:  mkWallMat(),
    west:  mkWallMat()
  };

  const MAT = {
    floor: trackMat(new THREE.MeshStandardMaterial({ map: floorTex.map, bumpMap: floorTex.bumpMap, bumpScale: 0.004, roughness: 0.36, metalness: 0.04 })),
    wall: wallMats.south,
    ceiling: trackMat(new THREE.MeshStandardMaterial({ map: pvcTex.map, bumpMap: pvcTex.bumpMap, bumpScale: 0.005, roughness: 0.44, metalness: 0.04 })),
    pvcTrim: trackMat(new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.42, metalness: 0.02 })),
    aluminum: trackMat(new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.34, metalness: 0.72 })),
    aluminumLambri: trackMat(new THREE.MeshStandardMaterial({ map: lambriTex.map, bumpMap: lambriTex.bumpMap, bumpScale: 0.008, roughness: 0.36, metalness: 0.68 })),
    darkGlass: trackMat(new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.72 })),
    inox: trackMat(new THREE.MeshStandardMaterial({ map: inoxTex, color: 0xd7dde2, roughness: 0.28, metalness: 0.82 })),
    chrome: trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e6ea, roughness: 0.18, metalness: 0.92 })),
    whiteAppliance: trackMat(new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.26, metalness: 0.12 })),
    whiteMdf: trackMat(new THREE.MeshStandardMaterial({ color: 0xf0f1ef, roughness: 0.56, metalness: 0.02 })),
    whitePlastic: trackMat(new THREE.MeshStandardMaterial({ color: 0xecedeb, roughness: 0.48, metalness: 0.02 })),
    blackMatte: trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2023, roughness: 0.72, metalness: 0.08 })),
    blackGloss: trackMat(new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.24, metalness: 0.22 })),
    blackFabric: trackMat(new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.92, metalness: 0.0 })),
    darkGrayPlastic: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.65, metalness: 0.05 })),
    rubber: trackMat(new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.88, metalness: 0.04 })),
    bikeWhite: trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.3, metalness: 0.35 })),
    bikePink: trackMat(new THREE.MeshStandardMaterial({ color: 0xf29ebc, roughness: 0.34, metalness: 0.28 })),
    yellowSoap: trackMat(new THREE.MeshStandardMaterial({ color: 0xe8d025, roughness: 0.35, metalness: 0.02 })),
    turquoise: trackMat(new THREE.MeshStandardMaterial({ color: 0x1f9ea6, roughness: 0.42, metalness: 0.02 })),
    redPot: trackMat(new THREE.MeshStandardMaterial({ color: 0x9b2d30, roughness: 0.36, metalness: 0.4 })),
    blueCable: trackMat(new THREE.MeshStandardMaterial({ color: 0x2f5387, roughness: 0.6, metalness: 0.05 })),
    plafonEmissive: trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2f7ff, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.0 })),
    sticker: trackMat(new THREE.MeshStandardMaterial({ map: stickerTex, roughness: 0.45, metalness: 0.02 }))
  };

  function makeTiledMat(widthM, heightM) {
    const tex = createWhiteTileTextures(widthM / 0.76, heightM / 0.76);
    return trackMat(new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.003, roughness: 0.22, metalness: 0.05 }));
  }

  function applyShadows(obj, cast = castShadows, receive = receiveShadows) {
    obj.traverse((child) => {
      if (child.isMesh) { child.castShadow = cast; child.receiveShadow = receive; }
    });
    return obj;
  }

  function scaleBoxUVsToMeters(boxGeo, sx, sy, sz) {
    const uv = boxGeo.attributes.uv;
    const norm = boxGeo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i)), ny = Math.abs(norm.getY(i));
      let uScale = sx, vScale = sy;
      if (nx > 0.5) { uScale = sz; vScale = sy; }
      else if (ny > 0.5) { uScale = sx; vScale = sz; }
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    }
    uv.needsUpdate = true;
    return boxGeo;
  }

  const root = new THREE.Group();
  root.name = 'cozinha_root';
  const shellGroup = new THREE.Group();
  shellGroup.name = 'cozinha_shell';
  root.add(shellGroup);
  const doorControllers = {};

  function buildFloorAndCeiling() {
    const cx = (DIM.minX + DIM.maxX) * 0.5;
    const cz = (DIM.minZ + DIM.maxZ) * 0.5;

    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.width, 0.04, DIM.depth)), MAT.floor);
    floor.name = 'floor';
    floor.position.set(cx, -0.02, cz);
    floor.userData = { isFloor: true, room: 'cozinha' };
    floor.receiveShadow = receiveShadows;
    shellGroup.add(floor);

    const czSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(DIM.width + DIM.wallThickness * 2, 0.10, DIM.depth + DIM.wallThickness * 2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }))
    );
    czSlab.position.set(cx, -0.09, cz);
    shellGroup.add(czSlab);

    const ceilingGroup = new THREE.Group();
    ceilingGroup.name = 'ceiling';
    ceilingGroup.userData = { isCeiling: true, room: 'cozinha' };
    ceilingGroup.visible = showCeiling;

    const ceilMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.width, 0.04, DIM.depth)), MAT.ceiling);
    ceilMesh.position.set(cx, DIM.height + 0.02, cz);
    ceilMesh.userData = { isCeiling: true, room: 'cozinha' };
    ceilMesh.receiveShadow = receiveShadows;
    ceilingGroup.add(ceilMesh);

    const trimH = 0.03, trimD = 0.025;
    const trimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.width, trimH, trimD)), MAT.pvcTrim);
    trimN.position.set(cx, DIM.height - trimH * 0.5, DIM.minZ + trimD * 0.5);
    const trimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(DIM.width, trimH, trimD)), MAT.pvcTrim);
    trimS.position.set(cx, DIM.height - trimH * 0.5, DIM.maxZ - trimD * 0.5);
    const trimW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trimD, trimH, DIM.depth)), MAT.pvcTrim);
    trimW.position.set(DIM.minX + trimD * 0.5, DIM.height - trimH * 0.5, cz);
    const trimE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trimD, trimH, DIM.depth)), MAT.pvcTrim);
    trimE.position.set(DIM.maxX - trimD * 0.5, DIM.height - trimH * 0.5, cz);
    ceilingGroup.add(trimN, trimS, trimW, trimE);

    shellGroup.add(ceilingGroup);
    return { floor, ceiling: ceilingGroup };
  }

  function buildWallPlate(isSwitch) {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.075, 0.008)), MAT.whitePlastic);
    const detail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(isSwitch ? 0.025 : 0.032, isSwitch ? 0.038 : 0.024, 0.01)), MAT.whiteMdf);
    detail.position.z = 0.004;
    g.add(plate, detail);
    return g;
  }

  function buildWallSouth() {
    const group = new THREE.Group();
    group.name = 'wall_south';
    group.userData = { isWall: true, wallNormal: [0, 0, -1], room: 'cozinha' };

    const t = DIM.wallThickness, xL = DIM.minX - t, xR = DIM.maxX + t;
    const openL = -0.48, openR = 0.48, openH = 2.3;

    const shape = new THREE.Shape();
    shape.moveTo(xL, 0); shape.lineTo(openL, 0); shape.lineTo(openL, openH);
    shape.lineTo(openR, openH); shape.lineTo(openR, 0); shape.lineTo(xR, 0);
    shape.lineTo(xR, DIM.height); shape.lineTo(xL, DIM.height); shape.closePath();

    const mesh = new THREE.Mesh(trackGeo(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false })), wallMats.south);
    mesh.position.set(0, 0, 0);
    group.add(mesh);

    const sw = buildWallPlate(true);
    sw.position.set(-0.78, 1.12, -0.008);
    sw.rotation.y = Math.PI;
    group.add(sw);

    const hookBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.09, 0.015)), MAT.blackMatte);
    hookBase.position.set(0.06, 2.48, -0.008);
    const hookTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.02, 0.04)), MAT.blackMatte);
    hookTip.position.set(0.06, 2.45, -0.028);
    group.add(hookBase, hookTip);

    applyShadows(group, castShadows, receiveShadows);
    shellGroup.add(group);
    return group;
  }

  function buildBasculanteWindow(w, h, wallT) {
    const g = new THREE.Group();
    const f = 0.035, d = 0.055;
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, f, d)), MAT.aluminum); top.position.y = h * 0.5 - f * 0.5;
    const bot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, f, d)), MAT.aluminum); bot.position.y = -h * 0.5 + f * 0.5;
    const left = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f, h - f * 2, d)), MAT.aluminum); left.position.x = -w * 0.5 + f * 0.5;
    const right = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f, h - f * 2, d)), MAT.aluminum); right.position.x = w * 0.5 - f * 0.5;
    g.add(top, bot, left, right);

    const innerW = w - f * 2, innerH = h - f * 2, louverCount = 4;
    const louverH = (innerH - 0.14) / louverCount;
    const louverPivots = [];
    for (let i = 0; i < louverCount; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, innerH * 0.5 - louverH * (i + 0.5), 0);
      const frameBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(innerW - 0.01, 0.018, 0.016)), MAT.aluminum);
      frameBar.position.y = -louverH * 0.45;
      const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(innerW - 0.014, louverH - 0.012, 0.006)), MAT.darkGlass);
      pivot.add(pane, frameBar);
      pivot.rotation.x = 0.35;
      louverPivots.push(pivot);
      g.add(pivot);
    }

    const fixedBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(innerW, 0.13, 0.014)), MAT.darkGrayPlastic);
    fixedBot.position.set(0, -innerH * 0.5 + 0.068, 0);
    const lever = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.52, 8)), MAT.aluminum);
    lever.position.set(w * 0.5 - 0.02, 0, 0.032);
    const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.02, 0.02, wallT + 0.01)), wallMats.north);
    sill.position.set(0, -h * 0.5 - 0.005, 0);
    g.add(fixedBot, lever, sill);

    doorControllers['cz_open_janela_norte'] = (amount) => {
      const angle = Math.max(0, Math.min(1, amount)) * 0.62;
      louverPivots.forEach((p) => { p.rotation.x = angle; });
    };
    return g;
  }

  function buildExteriorAluminumDoor(w, h) {
    const g = new THREE.Group();
    const f = 0.04, fd = 0.06;
    const topF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, f, fd)), MAT.aluminum); topF.position.set(0, h - f * 0.5, 0);
    const leftF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f, h, fd)), MAT.aluminum); leftF.position.set(-w * 0.5 + f * 0.5, h * 0.5, 0);
    const rightF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f, h, fd)), MAT.aluminum); rightF.position.set(w * 0.5 - f * 0.5, h * 0.5, 0);
    g.add(topF, leftF, rightF);

    const leafW = w - f * 2, leafH = h - f - 0.01, leafT = 0.036;
    const hingePivot = new THREE.Group();
    hingePivot.position.set(w * 0.5 - f, 0, fd * 0.5);
    g.add(hingePivot);

    const leaf = new THREE.Group();
    leaf.position.set(-leafW * 0.5, 0, -leafT * 0.5);
    hingePivot.add(leaf);

    const lowerH = 0.98;
    const lowerPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, lowerH, leafT)), MAT.aluminumLambri);
    lowerPanel.position.set(0, lowerH * 0.5 + 0.01, 0);
    leaf.add(lowerPanel);

    const upperH = leafH - lowerH, upperMidY = lowerH + upperH * 0.5 + 0.01, stileW = 0.05;
    const leftStile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stileW, upperH, leafT)), MAT.aluminum); leftStile.position.set(-leafW * 0.5 + stileW * 0.5, upperMidY, 0);
    const rightStile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stileW, upperH, leafT)), MAT.aluminum); rightStile.position.set(leafW * 0.5 - stileW * 0.5, upperMidY, 0);
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, stileW, leafT)), MAT.aluminum); topRail.position.set(0, leafH - stileW * 0.5 + 0.01, 0);
    const midRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, 0.045, leafT)), MAT.aluminum); midRail.position.set(0, lowerH + 0.025, 0);
    leaf.add(leftStile, rightStile, topRail, midRail);

    const glassW = leafW - stileW * 2, glassH = upperH - stileW - 0.025, glassY = lowerH + 0.04 + glassH * 0.5;
    const glassMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(glassW, glassH, 0.008)), MAT.darkGlass);
    glassMesh.position.set(0, glassY, -0.006);
    const vBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, glassH, 0.02)), MAT.aluminum);
    vBar.position.set(-glassW * 0.16, glassY, 0);
    leaf.add(glassMesh, vBar);

    for (let r = 1; r <= 2; r++) {
      const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(glassW, 0.018, 0.02)), MAT.aluminum);
      hBar.position.set(0, lowerH + 0.04 + (glassH * r) / 3, 0);
      leaf.add(hBar);
    }

    const postigoPivot = new THREE.Group();
    postigoPivot.position.set(glassW * 0.5, glassY, 0.015);
    const pW = glassW * 0.54;
    const pFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pW, glassH - 0.02, 0.022)), MAT.aluminum); pFrame.position.x = -pW * 0.5;
    const pGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pW - 0.05, glassH - 0.08, 0.025)), MAT.darkGlass); pGlass.position.x = -pW * 0.5;
    postigoPivot.add(pFrame, pGlass);
    postigoPivot.rotation.y = 0.72;
    leaf.add(postigoPivot);

    const handleBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.13, 0.015)), MAT.chrome); handleBase.position.set(-leafW * 0.5 + 0.038, 0.99, leafT * 0.5 + 0.008);
    const handleLever = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.018, 0.02)), MAT.chrome); handleLever.position.set(-leafW * 0.5 + 0.075, 1.01, leafT * 0.5 + 0.032);
    leaf.add(handleBase, handleLever);

    doorControllers['cz_open_porta_ext'] = (amount) => {
      hingePivot.rotation.y = Math.max(0, Math.min(1, amount)) * (Math.PI * 0.52);
    };
    return g;
  }

  function buildWallNorth() {
    const group = new THREE.Group();
    group.name = 'wall_north';
    group.userData = { isWall: true, wallNormal: [0, 0, 1], room: 'cozinha' };

    const t = DIM.wallThickness, xL = DIM.minX - t, xR = DIM.maxX + t;
    const doorL = -0.4, doorR = 0.38, doorH = 2.1;
    const winL = -1.64, winR = -0.86, winB = 1.62, winT = 2.38;

    const shape = new THREE.Shape();
    shape.moveTo(xL, 0); shape.lineTo(doorL, 0); shape.lineTo(doorL, doorH);
    shape.lineTo(doorR, doorH); shape.lineTo(doorR, 0); shape.lineTo(xR, 0);
    shape.lineTo(xR, DIM.height); shape.lineTo(xL, DIM.height); shape.closePath();

    const winHole = new THREE.Path();
    winHole.moveTo(winL, winB); winHole.lineTo(winL, winT);
    winHole.lineTo(winR, winT); winHole.lineTo(winR, winB); winHole.closePath();
    shape.holes.push(winHole);

    const mesh = new THREE.Mesh(trackGeo(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false })), wallMats.north);
    mesh.position.set(0, 0, DIM.minZ - t);
    group.add(mesh);

    const tileW = 1.82, tileH = 1.48;
    const tileNorth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tileW, tileH, 0.008)), makeTiledMat(tileW, tileH));
    tileNorth.position.set(DIM.minX + tileW * 0.5, tileH * 0.5, DIM.minZ + 0.004);
    group.add(tileNorth);

    const breakerBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.2, 0.024)), MAT.whitePlastic);
    breakerBox.position.set(-0.64, 1.66, DIM.minZ + 0.012);
    const breakerDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.006)), MAT.whiteMdf);
    breakerDoor.position.set(-0.64, 1.66, DIM.minZ + 0.025);
    group.add(breakerBox, breakerDoor);

    const swDoor = buildWallPlate(true); swDoor.position.set(-0.48, 1.15, DIM.minZ + 0.008);
    const outSink = buildWallPlate(false); outSink.position.set(-1.68, 1.14, DIM.minZ + 0.012);
    group.add(swDoor, outSink);

    const winGroup = buildBasculanteWindow(winR - winL, winT - winB, t);
    winGroup.position.set((winL + winR) * 0.5, (winB + winT) * 0.5, DIM.minZ - t * 0.5);
    group.add(winGroup);

    const doorGroup = buildExteriorAluminumDoor(doorR - doorL, doorH);
    doorGroup.position.set((doorL + doorR) * 0.5, 0, DIM.minZ - 0.03);
    group.add(doorGroup);

    applyShadows(group, castShadows, receiveShadows);
    shellGroup.add(group);
    return group;
  }

  function buildWallWest() {
    const group = new THREE.Group();
    group.name = 'wall_west';
    group.userData = { isWall: true, wallNormal: [1, 0, 0], room: 'cozinha' };

    const t = DIM.wallThickness;
    const mesh = new THREE.Mesh(
      trackGeo(scaleBoxUVsToMeters(new THREE.BoxGeometry(t, DIM.height, DIM.depth), t, DIM.height, DIM.depth)),
      wallMats.west
    );
    mesh.position.set(DIM.minX - t * 0.5, DIM.height * 0.5, DIM.minZ * 0.5);
    group.add(mesh);

    const tileLen = 0.68, tileH = 1.48;
    const tileWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, tileH, tileLen)), makeTiledMat(tileLen, tileH));
    tileWest.position.set(DIM.minX + 0.004, tileH * 0.5, DIM.minZ + tileLen * 0.5);
    group.add(tileWest);

    const outWest = buildWallPlate(false);
    outWest.position.set(DIM.minX + 0.008, 1.05, -2.5);
    outWest.rotation.y = Math.PI * 0.5;
    group.add(outWest);

    applyShadows(group, castShadows, receiveShadows);
    shellGroup.add(group);
    return group;
  }

  function buildWallEast() {
    const group = new THREE.Group();
    group.name = 'wall_east';
    group.userData = { isWall: true, wallNormal: [-1, 0, 0], room: 'cozinha' };

    const t = DIM.wallThickness;
    const mesh = new THREE.Mesh(
      trackGeo(scaleBoxUVsToMeters(new THREE.BoxGeometry(t, DIM.height, DIM.depth), t, DIM.height, DIM.depth)),
      wallMats.east
    );
    mesh.position.set(DIM.maxX + t * 0.5, DIM.height * 0.5, DIM.minZ * 0.5);
    group.add(mesh);

    const outEast = buildWallPlate(false);
    outEast.position.set(DIM.maxX - 0.008, 1.12, -1.78);
    outEast.rotation.y = -Math.PI * 0.5;
    group.add(outEast);

    applyShadows(group, castShadows, receiveShadows);
    shellGroup.add(group);
    return group;
  }

  // --- Fábricas da Cozinha (com userData.tintable = true apenas em partes principais) ---
  function createGeladeiraFactory() {
    const g = new THREE.Group();
    const w = 0.64, h = 1.75, d = 0.68;
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.025, 0.03, 10));
    [[-w * 0.42, 0.015, -d * 0.4], [w * 0.42, 0.015, -d * 0.4], [-w * 0.42, 0.015, d * 0.38], [w * 0.42, 0.015, d * 0.38]].forEach(([fx, fy, fz]) => {
      const f = new THREE.Mesh(footGeo, MAT.whitePlastic); f.position.set(fx, fy, fz); g.add(f);
    });
    const body = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h - 0.03, d - 0.06)), MAT.whiteAppliance));
    body.position.set(0, 0.03 + (h - 0.03) * 0.5, -0.03);
    const lowH = 1.12, upH = 0.56;
    const lowDoor = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.008, lowH, 0.055)), MAT.whiteAppliance)); lowDoor.position.set(0, 0.04 + lowH * 0.5, d * 0.5 - 0.0275);
    const upDoor = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.008, upH, 0.055)), MAT.whiteAppliance)); upDoor.position.set(0, 0.04 + lowH + 0.015 + upH * 0.5, d * 0.5 - 0.0275);
    const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.01, 0.012, 0.045)), MAT.darkGrayPlastic); seam.position.set(0, 0.04 + lowH + 0.007, d * 0.5 - 0.03);
    const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.022, 0.008)), MAT.chrome); badge.position.set(0, 1.56, d * 0.5 + 0.003);
    g.add(body, lowDoor, upDoor, seam, badge);

    const makeHandle = (yCenter, len) => {
      const hg = new THREE.Group();
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, len, 0.018)), MAT.aluminum); bar.position.set(0, 0, 0.034);
      const topS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.022, 0.034)), MAT.aluminum); topS.position.set(0, len * 0.5 - 0.011, 0.017);
      const botS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.022, 0.034)), MAT.aluminum); botS.position.set(0, -len * 0.5 + 0.011, 0.017);
      hg.add(bar, topS, botS); hg.position.set(-w * 0.38, yCenter, d * 0.5);
      return hg;
    };
    g.add(makeHandle(1.36, 0.25), makeHandle(0.88, 0.42));

    const sticker = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.14, 0.26)), MAT.sticker);
    sticker.position.set(-w * 0.5 - 0.002, 1.44, 0.08);
    sticker.rotation.y = -Math.PI * 0.5;
    g.add(sticker);
    return applyShadows(g);
  }

  function createArmarioDispensaFactory() {
    const g = new THREE.Group();
    const w = 0.62, h = 1.52, d = 0.4;
    const carcass = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d - 0.02)), MAT.whiteMdf)); carcass.position.set(0, h * 0.5, -0.01);
    const doorW = w * 0.5 - 0.016, doorH = h - 0.05;
    const leftDoor = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.018)), MAT.whiteMdf)); leftDoor.position.set(-w * 0.25 - 0.005, h * 0.5 + 0.015, d * 0.5 - 0.009);
    const rightDoor = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.018)), MAT.whiteMdf)); rightDoor.position.set(w * 0.25 + 0.005, h * 0.5 + 0.015, d * 0.5 - 0.009);
    const centerGap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, doorH, 0.012)), MAT.blackMatte); centerGap.position.set(0, h * 0.5 + 0.015, d * 0.5 - 0.014);
    const topBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.16, 0.3)), MAT.blackMatte); topBox.position.set(-0.02, h + 0.08, -0.01); topBox.rotation.y = 0.08;
    g.add(carcass, leftDoor, rightDoor, centerGap, topBox);
    return applyShadows(g);
  }

  function createEstanteAramadaFactory() {
    const g = new THREE.Group();
    const w = 0.64, h = 0.96, d = 0.34, cols = 2, rows = 3, cw = w / cols, ch = h / rows;
    const rodGeoV = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, h, 6));
    const rodGeoH = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, w, 6));
    const rodGeoD = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, d, 6));
    const connGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.024, 0.024));

    for (let ix = 0; ix <= cols; ix++) {
      const x = -w * 0.5 + ix * cw;
      for (let iz = 0; iz <= 1; iz++) {
        const z = -d * 0.5 + iz * d;
        const v = markTintable(new THREE.Mesh(rodGeoV, MAT.chrome)); v.position.set(x, h * 0.5, z); g.add(v);
        for (let iy = 0; iy <= rows; iy++) {
          const c = new THREE.Mesh(connGeo, MAT.blackMatte); c.position.set(x, Math.max(0.012, iy * ch), z); g.add(c);
        }
      }
    }
    for (let iy = 0; iy <= rows; iy++) {
      const y = Math.max(0.015, iy * ch);
      for (let iz = 0; iz <= 1; iz++) {
        const hb = markTintable(new THREE.Mesh(rodGeoH, MAT.chrome)); hb.rotation.z = Math.PI * 0.5; hb.position.set(0, y, -d * 0.5 + iz * d); g.add(hb);
      }
      for (let s = 1; s <= 4; s++) {
        const wire = markTintable(new THREE.Mesh(rodGeoH, MAT.chrome)); wire.rotation.z = Math.PI * 0.5; wire.position.set(0, y, -d * 0.5 + (d * s) / 5); g.add(wire);
      }
      for (let ix = 0; ix <= cols; ix++) {
        const db = markTintable(new THREE.Mesh(rodGeoD, MAT.chrome)); db.rotation.x = Math.PI * 0.5; db.position.set(-w * 0.5 + ix * cw, y, 0); g.add(db);
      }
    }
    const itemColors = [MAT.whitePlastic, MAT.darkGrayPlastic, MAT.blueCable];
    [[-0.16, 0.72, 0.01, 0.22, 0.16, 0.24, 0], [0.16, 0.71, -0.02, 0.22, 0.14, 0.22, 1], [-0.15, 0.4, 0.0, 0.2, 0.15, 0.22, 2], [0.15, 1.0, 0.0, 0.26, 0.07, 0.24, 1]].forEach(([ix, iy, iz, iw, ih, id, ci]) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(iw, ih, id)), itemColors[ci]); m.position.set(ix, iy, iz); g.add(m);
    });
    return applyShadows(g);
  }

  function createPiaBancadaFactory() {
    const g = new THREE.Group();
    const w = 1.2, h = 0.86, d = 0.55, legT = 0.085, topT = 0.04, shelfH = 0.09;
    const tileMatSide = makeTiledMat(d, h - topT), tileMatShelf = makeTiledMat(w, d);

    const leftWall = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(legT, h - topT, d - 0.02)), tileMatSide)); leftWall.position.set(-w * 0.5 + legT * 0.5, (h - topT) * 0.5, -0.01);
    const rightWall = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(legT, h - topT, d - 0.02)), tileMatSide)); rightWall.position.set(w * 0.5 - legT * 0.5, (h - topT) * 0.5, -0.01);
    const baseShelf = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - legT * 2, shelfH, d - 0.03)), tileMatShelf)); baseShelf.position.set(0, shelfH * 0.5, -0.015);
    const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.028, 0.22)), MAT.blackFabric); cloth.position.set(-0.04, shelfH + 0.014, 0.08); cloth.rotation.y = -0.08;
    g.add(leftWall, rightWall, baseShelf, cloth);

    const basinW = 0.44, basinD = 0.34, basinDepth = 0.14, basinX = -0.22, topY = h - topT * 0.5;
    const frontRimD = 0.09, backRimD = d - basinD - frontRimD;
    const leftRimW = w * 0.5 + basinX - basinW * 0.5, rightRimW = w * 0.5 - (basinX + basinW * 0.5);

    const frontRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, topT, frontRimD)), MAT.inox); frontRim.position.set(0, topY, d * 0.5 - frontRimD * 0.5);
    const backRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, topT, backRimD)), MAT.inox); backRim.position.set(0, topY, -d * 0.5 + backRimD * 0.5);
    const leftRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leftRimW, topT, basinD)), MAT.inox); leftRim.position.set(-w * 0.5 + leftRimW * 0.5, topY, d * 0.5 - frontRimD - basinD * 0.5);
    const rightRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rightRimW, topT, basinD)), MAT.inox); rightRim.position.set(w * 0.5 - rightRimW * 0.5, topY, d * 0.5 - frontRimD - basinD * 0.5);
    const backsplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.045, 0.015)), MAT.inox); backsplash.position.set(0, h + 0.022, -d * 0.5 + 0.008);
    g.add(frontRim, backRim, leftRim, rightRim, backsplash);

    const bZ = d * 0.5 - frontRimD - basinD * 0.5, wallT = 0.012;
    const bBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(basinW, wallT, basinD)), MAT.inox); bBottom.position.set(basinX, h - basinDepth, bZ);
    const bFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(basinW, basinDepth, wallT)), MAT.inox); bFront.position.set(basinX, h - basinDepth * 0.5, bZ + basinD * 0.5);
    const bBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(basinW, basinDepth, wallT)), MAT.inox); bBack.position.set(basinX, h - basinDepth * 0.5, bZ - basinD * 0.5);
    const bLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, basinDepth, basinD)), MAT.inox); bLeft.position.set(basinX - basinW * 0.5, h - basinDepth * 0.5, bZ);
    const bRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, basinDepth, basinD)), MAT.inox); bRight.position.set(basinX + basinW * 0.5, h - basinDepth * 0.5, bZ);
    const drain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12)), MAT.darkGrayPlastic); drain.position.set(basinX, h - basinDepth + 0.008, bZ);
    g.add(bBottom, bFront, bBack, bLeft, bRight, drain);

    const siphonV = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10)), MAT.whitePlastic); siphonV.position.set(basinX, h - basinDepth - 0.08, bZ);
    const siphonH = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10)), MAT.whitePlastic); siphonH.rotation.x = Math.PI * 0.5; siphonH.position.set(basinX, h - basinDepth - 0.14, bZ - 0.12);
    g.add(siphonV, siphonH);

    const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10)), MAT.chrome); fBase.rotation.x = Math.PI * 0.5; fBase.position.set(basinX + 0.08, h + 0.16, -d * 0.5 + 0.04);
    const fArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.011, 8, 18, Math.PI)), MAT.chrome); fArch.rotation.y = Math.PI * 0.5; fArch.position.set(basinX + 0.08, h + 0.22, -d * 0.5 + 0.15);
    const fHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.026, 0.045, 10)), MAT.whitePlastic); fHead.position.set(basinX + 0.08, h + 0.2, -d * 0.5 + 0.26);
    const soap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.18, 12)), MAT.yellowSoap); soap.position.set(-0.48, h + 0.09, -0.14);
    const redPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.07, 0.09, 14)), MAT.redPot); redPot.position.set(0.16, h + 0.045, -0.06);
    g.add(fBase, fArch, fHead, soap, redPot);
    return applyShadows(g);
  }

  function createSuporteFogaoFactory() {
    const g = new THREE.Group();
    const w = 0.5, h = 0.72, d = 0.52;
    const top = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.03, d)), MAT.whiteMdf)); top.position.set(0, h - 0.015, 0);
    const shelf = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.04, 0.02, d - 0.04)), MAT.whiteMdf)); shelf.position.set(0, 0.22, 0);
    g.add(top, shelf);
    const legGeo = trackGeo(new THREE.BoxGeometry(0.03, h - 0.03, 0.03));
    [[-w * 0.5 + 0.025, -d * 0.5 + 0.025], [w * 0.5 - 0.025, -d * 0.5 + 0.025], [-w * 0.5 + 0.025, d * 0.5 - 0.025], [w * 0.5 - 0.025, d * 0.5 - 0.025]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, MAT.aluminum); leg.position.set(lx, (h - 0.03) * 0.5, lz); g.add(leg);
    });
    return applyShadows(g);
  }

  function createFogaoMesaFactory() {
    const g = new THREE.Group();
    const w = 0.44, d = 0.28;
    const base = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.075, d)), MAT.blackGloss)); base.position.set(0, 0.0375, 0); g.add(base);
    const burnerGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.015, 14));
    [-0.11, 0.11].forEach((bx, idx) => {
      const b = new THREE.Mesh(burnerGeo, MAT.blackMatte); b.position.set(bx, 0.082, 0);
      const knob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 10)), MAT.chrome); knob.rotation.x = Math.PI * 0.5; knob.position.set(bx, 0.038, d * 0.5 + 0.006);
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.082, 0.074, 0.055, 16)), idx === 0 ? MAT.redPot : MAT.darkGrayPlastic); pot.position.set(bx, 0.114, 0);
      const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.014, 0.02)), MAT.blackMatte); handle.position.set(bx - 0.11, 0.125, 0.03); handle.rotation.y = 0.35;
      g.add(b, knob, pot, handle);
    });
    return applyShadows(g);
  }

  function createAirFryerFactory() {
    const g = new THREE.Group();
    const body = markTintable(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.13, 0.27, 18)), MAT.blackGloss)); body.position.set(0, 0.135, 0);
    const dome = markTintable(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.125, 0.04, 18)), MAT.blackGloss)); dome.position.set(0, 0.29, 0);
    const inoxTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.02)), MAT.inox); inoxTrim.position.set(0, 0.2, 0.122);
    const dial1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 12)), MAT.blackMatte); dial1.rotation.x = Math.PI * 0.5; dial1.position.set(0, 0.225, 0.134);
    const dial2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 12)), MAT.blackMatte); dial2.rotation.x = Math.PI * 0.5; dial2.position.set(0, 0.175, 0.134);
    const basketHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.1, 0.045)), MAT.blackMatte); basketHandle.position.set(0, 0.095, 0.138);
    g.add(body, dome, inoxTrim, dial1, dial2, basketHandle);
    return applyShadows(g);
  }

  function createEscorredorFactory() {
    const g = new THREE.Group();
    const w = 0.36, d = 0.3;
    const tray = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.025, d)), MAT.blackMatte)); tray.position.set(0, 0.0125, 0);
    const sideL = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, 0.11, d)), MAT.blackMatte)); sideL.position.set(-w * 0.5 + 0.008, 0.065, 0);
    const sideR = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, 0.11, d)), MAT.blackMatte)); sideR.position.set(w * 0.5 - 0.008, 0.065, 0);
    g.add(tray, sideL, sideR);
    const plateGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.01, 14));
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(plateGeo, MAT.whitePlastic); p.rotation.z = Math.PI * 0.5 - 0.15; p.position.set(-0.08 + i * 0.042, 0.115, 0.02); g.add(p);
    }
    const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.055, 0.08, 12)), MAT.turquoise); bowl.position.set(0.09, 0.15, -0.06); bowl.rotation.x = 0.3;
    g.add(bowl);
    return applyShadows(g);
  }

  function createCadeiraEscritorioFactory() {
    const g = new THREE.Group();
    const casterGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 10));
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.028, 0.27));
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(spokeGeo, MAT.blackMatte); spoke.position.set(Math.sin(ang) * 0.135, 0.075, Math.cos(ang) * 0.135); spoke.rotation.y = ang;
      const wheel = new THREE.Mesh(casterGeo, MAT.rubber); wheel.rotation.z = Math.PI * 0.5; wheel.position.set(Math.sin(ang) * 0.26, 0.024, Math.cos(ang) * 0.26);
      g.add(spoke, wheel);
    }
    const piston = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.36, 12)), MAT.blackMatte); piston.position.set(0, 0.26, 0);
    const seat = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.47, 0.075, 0.45)), MAT.blackFabric)); seat.position.set(0, 0.46, 0.02);
    g.add(piston, seat);
    [-0.255, 0.255].forEach((ax) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.2, 0.04)), MAT.blackMatte); post.position.set(ax, 0.56, 0.0);
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.026, 0.24)), MAT.blackMatte); pad.position.set(ax, 0.665, 0.02);
      g.add(post, pad);
    });
    const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.03)), MAT.blackMatte); spine.position.set(0, 0.58, -0.22); spine.rotation.x = -0.14;
    const backrest = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.43, 0.38, 0.065)), MAT.blackFabric)); backrest.position.set(0, 0.75, -0.21); backrest.rotation.x = -0.08;
    g.add(spine, backrest);
    return applyShadows(g);
  }

  function createBicicletaFactory() {
    const g = new THREE.Group();
    const wheelR = 0.32, tireT = 0.028;
    const buildWheel = (zPos) => {
      const wg = new THREE.Group(); wg.position.set(0, wheelR + tireT, zPos);
      // Pneus, aros e raios nunca são tintable
      const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelR, tireT, 10, 24)), MAT.rubber); tire.rotation.y = Math.PI * 0.5;
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelR - 0.018, 0.012, 8, 22)), MAT.aluminum); rim.rotation.y = Math.PI * 0.5;
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 10)), MAT.chrome); hub.rotation.z = Math.PI * 0.5;
      wg.add(tire, rim, hub);
      const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.0025, 0.0025, wheelR * 1.9, 4));
      for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(spokeGeo, MAT.chrome); sp.rotation.x = (i * Math.PI) / 6; wg.add(sp); }
      const fender = markTintable(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelR + 0.036, 0.022, 6, 16, Math.PI * 0.82)), MAT.bikeWhite));
      fender.rotation.y = Math.PI * 0.5; fender.rotation.z = Math.PI * 0.08; wg.add(fender);
      return wg;
    };
    const zFront = 0.51, zRear = -0.51;
    g.add(buildWheel(zFront), buildWheel(zRear));
    const addTube = (p1, p2, radius, mat, tintable = false) => {
      const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
      const dir = new THREE.Vector3().subVectors(v2, v1);
      const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, dir.length(), 8)), mat);
      cyl.position.copy(v1).addScaledVector(dir, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      if (tintable) markTintable(cyl);
      g.add(cyl);
    };
    // Quadro e bagageiro (somente partes pintadas são tintable)
    addTube([0, 0.35, -0.04], [0, 0.78, -0.18], 0.017, MAT.bikeWhite, true);
    addTube([0, 0.35, -0.04], [0, 0.74, 0.37], 0.018, MAT.bikeWhite, true);
    addTube([0, 0.56, -0.11], [0, 0.78, 0.36], 0.015, MAT.bikeWhite, true);
    addTube([0, 0.65, 0.39], [0, 0.92, 0.34], 0.018, MAT.bikeWhite, true);
    addTube([-0.045, 0.35, zFront], [-0.02, 0.68, 0.39], 0.012, MAT.bikeWhite, true);
    addTube([0.045, 0.35, zFront], [0.02, 0.68, 0.39], 0.012, MAT.bikeWhite, true);
    addTube([-0.045, 0.35, zRear], [-0.015, 0.71, -0.16], 0.011, MAT.bikePink, true);
    addTube([0.045, 0.35, zRear], [0.015, 0.71, -0.16], 0.011, MAT.bikePink, true);
    addTube([-0.045, 0.35, zRear], [-0.02, 0.35, -0.04], 0.011, MAT.bikePink, true);
    addTube([0.045, 0.35, zRear], [0.02, 0.35, -0.04], 0.011, MAT.bikePink, true);

    const rackTop = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.016, 0.44)), MAT.bikePink)); rackTop.position.set(0, 0.74, -0.49); g.add(rackTop);
    addTube([-0.07, 0.36, zRear], [-0.07, 0.74, -0.66], 0.008, MAT.bikePink, true);
    addTube([0.07, 0.36, zRear], [0.07, 0.74, -0.66], 0.008, MAT.bikePink, true);
    addTube([-0.07, 0.74, -0.28], [-0.02, 0.71, -0.16], 0.008, MAT.bikePink, true);
    addTube([0.07, 0.74, -0.28], [0.02, 0.71, -0.16], 0.008, MAT.bikePink, true);

    const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.05, 0.24)), MAT.blackMatte); saddle.position.set(0, 0.84, -0.19); g.add(saddle);
    addTube([0, 0.92, 0.34], [0, 1.02, 0.32], 0.013, MAT.chrome);
    addTube([-0.29, 1.03, 0.24], [0, 1.02, 0.32], 0.012, MAT.blackMatte);
    addTube([0.29, 1.03, 0.24], [0, 1.02, 0.32], 0.012, MAT.blackMatte);
    const basket = markTintable(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.18)), MAT.bikeWhite)); basket.position.set(0, 0.82, 0.49); g.add(basket);
    addTube([0.07, 0.35, -0.04], [0.11, 0.25, -0.09], 0.009, MAT.chrome);
    addTube([-0.07, 0.35, -0.04], [-0.11, 0.45, 0.01], 0.009, MAT.chrome);
    const pedalL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.02, 0.06)), MAT.blackMatte); pedalL.position.set(-0.14, 0.45, 0.01);
    const pedalR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.02, 0.06)), MAT.blackMatte); pedalR.position.set(0.14, 0.25, -0.09);
    addTube([-0.03, 0.35, -0.1], [-0.16, 0.01, -0.18], 0.007, MAT.blackMatte);
    g.add(pedalL, pedalR);
    return applyShadows(g);
  }

  function createLixeiraFactory() {
    const g = new THREE.Group();
    const bin = markTintable(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.085, 0.28, 14)), MAT.darkGrayPlastic)); bin.position.set(0, 0.14, 0);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.009, 8, 16)), MAT.blackMatte); rim.rotation.x = Math.PI * 0.5; rim.position.set(0, 0.275, 0);
    g.add(bin, rim);
    return applyShadows(g);
  }

  function createPlafonLedFactory() {
    const g = new THREE.Group();
    const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.02, 0.22)), MAT.whitePlastic); housing.position.set(0, 0.03, 0);
    const diffuser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.02, 0.18)), MAT.plafonEmissive); diffuser.position.set(0, 0.01, 0);
    g.add(housing, diffuser);
    return g;
  }

  const catalogFactories = {
    cz_geladeira: createGeladeiraFactory,
    cz_armario_dispensa: createArmarioDispensaFactory,
    cz_estante_aramada: createEstanteAramadaFactory,
    cz_pia_bancada: createPiaBancadaFactory,
    cz_suporte_fogao: createSuporteFogaoFactory,
    cz_fogao_mesa: createFogaoMesaFactory,
    cz_airfryer: createAirFryerFactory,
    cz_escorredor: createEscorredorFactory,
    cz_cadeira_escritorio: createCadeiraEscritorioFactory,
    cz_bicicleta: createBicicletaFactory,
    cz_lixeira: createLixeiraFactory,
    cz_plafon_led: createPlafonLedFactory
  };

  const { floor, ceiling } = buildFloorAndCeiling();
  const walls = {
    north: buildWallNorth(),
    south: buildWallSouth(),
    east: buildWallEast(),
    west: buildWallWest()
  };
  const shell = { floor, ceiling, walls, openings };

  const czPlafon = createPlafonLedFactory();
  czPlafon.position.set(-0.95, 2.61, -1.78);
  ceiling.add(czPlafon);

  const fixedDecorGroup = new THREE.Group();
  root.add(fixedDecorGroup);
  const stepGroup = new THREE.Group();
  const stepW = 0.96, stepH = 0.15, stepD = 0.36;
  const stepMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stepW, stepH, stepD)), makeTiledMat(stepW, stepD));
  stepMesh.position.set(0, stepH * 0.5, -stepD * 0.5);
  stepGroup.add(stepMesh);
  [-0.08, 0.08].forEach((sx, i) => {
    const sandal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.016, 0.24)), MAT.blackMatte);
    sandal.position.set(sx - 0.02, stepH + 0.008, -0.18);
    sandal.rotation.y = i === 0 ? 0.18 : -0.12;
    stepGroup.add(sandal);
  });
  applyShadows(stepGroup);
  fixedDecorGroup.add(stepGroup);

  const cableCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.005, 6, 20)), MAT.blueCable);
  cableCoil.rotation.x = Math.PI * 0.5;
  cableCoil.position.set(0.28, 0.006, -0.46);
  const cornerWire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 2.2, 6)), MAT.blackMatte);
  cornerWire.position.set(0.45, 1.1, -3.57);
  fixedDecorGroup.add(cableCoil, cornerWire);

  const lightsGroup = new THREE.Group();
  const mainLight = new THREE.PointLight(0xf4f8ff, 2.2, 8.0, 1.5);
  mainLight.position.set(-0.95, 2.52, -1.78);
  const sinkFill = new THREE.PointLight(0xeef5ff, 0.65, 4.0, 1.7);
  sinkFill.position.set(-1.25, 1.85, -3.15);
  lightsGroup.add(mainLight, sinkFill);
  if (includeLights) root.add(lightsGroup);

  return {
    root,
    shell,
    wallMats,
    lightsGroup,
    mainLight,
    sinkFill,
    plafonMat: MAT.plafonEmissive,
    bounds,
    openings,
    catalogFactories,
    setDoorOpen: (id, amt) => { if (doorControllers[id]) doorControllers[id](amt); }
  };
}

// =============================================================================
// MÓDULO INTEGRADO DO BANHEIRO (createBanheiro)
// =============================================================================
export function createBanheiro(THREE, options = {}) {
  const {
    includeLights = false,
    includeDoor = false,
    castShadows = true,
    receiveShadows = true,
    showCeiling = true
  } = options;

  const MIN_X = -0.68;
  const MAX_X = 0.40;
  const WIDTH = MAX_X - MIN_X;
  const DEPTH = 2.38;
  const HEIGHT = 2.35;
  const WALL_T_BN = 0.15;
  const STEP_H = 0.12;

  const PASSAGE_W = 0.72;
  const PASSAGE_H = 2.05;
  const WIN_Z_START = -1.26;
  const WIN_Z_END = -1.88;
  const WIN_W = WIN_Z_START - WIN_Z_END;
  const WIN_SILL = 1.42;
  const WIN_H = 0.56;
  const WIN_TOP = WIN_SILL + WIN_H;

  const openings = [
    { id: 'opening_passage_01', type: 'passage', wall: 'south', centerLocal: [0, PASSAGE_H * 0.5, 0], width: PASSAGE_W, height: PASSAGE_H, sillHeight: 0, connectsTo: 'quarto', optionalDoorSupported: true },
    { id: 'opening_window_01', type: 'window', wall: 'west', centerLocal: [MIN_X, WIN_SILL + WIN_H * 0.5, (WIN_Z_START + WIN_Z_END) * 0.5], width: WIN_W, height: WIN_H, sillHeight: WIN_SILL, connectsTo: 'exterior' }
  ];

  const trackGeo = (g) => { g.userData.shared = true; return g; };
  const trackMat = (m) => { m.userData.shared = true; return m; };
  const trackTex = (t) => { t.userData.shared = true; return t; };

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeCanvasTexture(canvas, isColor = true, repeatX = 1, repeatY = 1) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return trackTex(tex);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function paintStoneNoise(ctx, x, y, w, h, baseHex, seed, strength = 18) {
    const rnd = mulberry32(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 24; i++) {
      const rx = x + rnd() * w;
      const ry = y + rnd() * h;
      const rad = (0.12 + rnd() * 0.35) * Math.min(w, h);
      const bright = rnd() > 0.5;
      ctx.fillStyle = bright
        ? `rgba(255,250,240,${(rnd() * strength) / 255})`
        : `rgba(35,30,25,${(rnd() * strength) / 255})`;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintMarbleVeins(ctx, x, y, w, h, seed, alpha = 0.16) {
    const rnd = mulberry32(seed);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = `rgba(118, 126, 134, ${alpha})`;
    for (let v = 0; v < 4; v++) {
      ctx.lineWidth = 1 + rnd() * 2.5;
      ctx.beginPath();
      let px = x + rnd() * w;
      let py = y;
      ctx.moveTo(px, py);
      for (let s = 1; s <= 5; s++) {
        px += (rnd() - 0.5) * w * 0.42;
        py = y + (s / 5) * h;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function createFloorTextures() {
    const W = 512, H = 1024;
    const cColor = createCanvas(W, H), ctx = cColor.getContext('2d');
    const cBump = createCanvas(W, H), bCtx = cBump.getContext('2d');

    ctx.fillStyle = '#3b3630'; ctx.fillRect(0, 0, W, H);
    bCtx.fillStyle = '#202020'; bCtx.fillRect(0, 0, W, H);

    const rows = [
      ['#968f80', '#8d8677', '#9a9283'],
      ['#9b9384', '#8f5538', '#968e7e'],
      ['#7e7463', '#8a806f', '#9e9687'],
      ['#6f6657', '#978d7b', '#6c6354'],
      ['#847967', '#7e7565', '#948c7d'],
      ['#968c7a', '#4f4a40', '#a69e8e'],
      ['#8d8576', '#c98c6f', '#c98c6f']
    ];

    const cols = 3, numRows = rows.length, cellW = W / cols, cellH = H / numRows, grout = 5;
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = c * cellW + grout * 0.5, ty = r * cellH + grout * 0.5;
        const tw = cellW - grout, th = cellH - grout;
        paintStoneNoise(ctx, tx, ty, tw, th, rows[r][c], 100 + r * 17 + c * 31, 26);
        bCtx.fillStyle = '#d8d8d8';
        bCtx.fillRect(tx, ty, tw, th);
      }
    }
    return { map: makeCanvasTexture(cColor, true), bumpMap: makeCanvasTexture(cBump, false) };
  }

  function createThresholdTexture() {
    const c = createCanvas(512, 128), ctx = c.getContext('2d');
    ctx.fillStyle = '#c2c5bf'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#8a8f88'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const x0 = i * 128;
      ctx.strokeRect(x0 + 2, 2, 124, 124);
      ctx.beginPath();
      ctx.moveTo(x0 + 6, 120); ctx.lineTo(x0 + 64, 12); ctx.lineTo(x0 + 122, 120);
      ctx.moveTo(x0 + 26, 120); ctx.lineTo(x0 + 64, 48); ctx.lineTo(x0 + 102, 120);
      ctx.stroke();
    }
    return makeCanvasTexture(c, true);
  }

  function createWallTileTextures(variant) {
    const W = variant === 'north' || variant === 'south' ? 512 : 1024, H = 1024;
    const cColor = createCanvas(W, H), ctx = cColor.getContext('2d');
    const cBump = createCanvas(W, H), bCtx = cBump.getContext('2d');

    ctx.fillStyle = '#4c4a46'; ctx.fillRect(0, 0, W, H);
    bCtx.fillStyle = '#262626'; bCtx.fillRect(0, 0, W, H);

    const yToPx = (ym) => H * (1 - ym / HEIGHT);
    const rowBounds = [
      { y0: 0.0, y1: 0.42, band: 'r1' },
      { y0: 0.42, y1: 0.84, band: 'r2' },
      { y0: 0.84, y1: 1.26, band: 'r3' },
      { y0: 1.26, y1: 1.44, band: 'faixa' },
      { y0: 1.44, y1: 1.90, band: 'r5' },
      { y0: 1.90, y1: HEIGHT, band: 'r6' }
    ];
    const grout = 4;

    function drawTile(px, py, pw, ph, hex, seed, marble = false, embossed = false) {
      const ix = px + grout * 0.5, iy = py + grout * 0.5;
      const iw = Math.max(1, pw - grout), ih = Math.max(1, ph - grout);
      paintStoneNoise(ctx, ix, iy, iw, ih, hex, seed, embossed ? 24 : 14);
      if (marble) paintMarbleVeins(ctx, ix, iy, iw, ih, seed + 77, 0.22);
      if (embossed) {
        ctx.strokeStyle = 'rgba(88, 66, 44, 0.22)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(ix + (k + 0.5) * (iw / 3), iy + ih * 0.5, ih * 0.26, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      bCtx.fillStyle = embossed ? '#e4e4e4' : '#d0d0d0';
      bCtx.fillRect(ix, iy, iw, ih);
    }

    const cols = variant === 'north' || variant === 'south' ? 3 : 6;
    const colW = W / cols;

    rowBounds.forEach((rb, rIdx) => {
      const pyTop = yToPx(rb.y1), pyBot = yToPx(rb.y0), ph = pyBot - pyTop;
      for (let c = 0; c < cols; c++) {
        const px = c * colW;
        const seed = 300 + rIdx * 41 + c * 19 + variant.charCodeAt(0) * 13;

        if (rb.band === 'faixa') {
          let hex = '#a08364', embossed = true;
          if (variant === 'west' && c === 0) { hex = '#5e6870'; embossed = false; }
          if (variant === 'east' && c === 2) { hex = '#b4b6b5'; embossed = true; }
          drawTile(px, pyTop, colW, ph, hex, seed, false, embossed);
          continue;
        }

        if (variant === 'west') {
          if (rb.band === 'r1') drawTile(px, pyTop, colW, ph, ['#a9a69f', '#b2ada3', '#9b8c79', '#8c7f6f', '#9e988c', '#8f8b82'][c], seed);
          else if (rb.band === 'r2') drawTile(px, pyTop, colW, ph, ['#b69d7c', '#b49876', '#9f5d34', '#7b8185', '#94785a', '#6e7275'][c], seed);
          else if (rb.band === 'r3') drawTile(px, pyTop, colW, ph, c === 5 ? '#b5b4ae' : '#cdcecc', seed, true);
          else drawTile(px, pyTop, colW, ph, c >= 4 ? '#c2c4c2' : '#cfd1d0', seed, true);
        } else if (variant === 'north') {
          if (rb.band === 'r1') drawTile(px, pyTop, colW, ph, c === 1 ? '#999e97' : '#a3a49d', seed);
          else if (rb.band === 'r2') {
            if (c === 2) {
              const subH = ph / 3;
              for (let s = 0; s < 3; s++) drawTile(px, pyTop + s * subH, colW, subH, '#e2e3e1', seed + s * 5);
            } else drawTile(px, pyTop, colW, ph, '#d1d2d0', seed);
          } else if (rb.band === 'r3') drawTile(px, pyTop, colW, ph, ['#c8c1b4', '#c5baaa', '#d0cec9'][c], seed);
          else drawTile(px, pyTop, colW, ph, '#c6c8c7', seed, true);
        } else if (variant === 'east') {
          if (rb.band === 'r1' || rb.band === 'r2') drawTile(px, pyTop, colW, ph, c % 2 === 0 ? '#d7d9d8' : '#cfd2d3', seed, true);
          else drawTile(px, pyTop, colW, ph, '#d3d5d5', seed, true);
        } else {
          if (rb.band === 'r6') drawTile(px, pyTop, colW, ph, ['#9c9d9a', '#a69c8a', '#7f8488'][c], seed);
          else if (rb.band === 'r3') {
            const stripH = ph * 0.28;
            drawTile(px, pyTop, colW, stripH, '#b9bab6', seed + 1);
            drawTile(px, pyTop + stripH, colW, ph - stripH, '#a79f91', seed + 2);
          } else drawTile(px, pyTop, colW, ph, rb.band === 'r5' ? '#a8aaa9' : '#b3aca0', seed);
        }
      }
    });

    if (variant === 'north') {
      const rx = W * 0.25, rw = W * 0.42, ry = yToPx(HEIGHT), rh = yToPx(2.14) - ry;
      ctx.fillStyle = '#59554e'; ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = '#b7b5ae'; ctx.fillRect(rx + 6, ry + 4, rw - 12, rh - 10);
      ctx.fillStyle = '#2b2824'; ctx.fillRect(rx + rw - 42, ry + 2, 34, 24);
    }

    if (variant === 'south') {
      const bx = W * 0.03, bw = W * 0.11, by = yToPx(2.31), bh = yToPx(2.14) - by;
      ctx.fillStyle = '#19191b'; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#484540'; ctx.lineWidth = 4; ctx.strokeRect(bx, by, bw, bh);
    }

    return { map: makeCanvasTexture(cColor, true), bumpMap: makeCanvasTexture(cBump, false) };
  }

  function createJambTexture() {
    const c = createCanvas(256, 256), ctx = c.getContext('2d');
    paintStoneNoise(ctx, 0, 0, 256, 256, '#d7d4cb', 808, 12);
    ctx.strokeStyle = '#625e57'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 252);
    return makeCanvasTexture(c, true, 1, 4);
  }

  function createPvcCeilingTextures() {
    const W = 512, H = 1024;
    const cColor = createCanvas(W, H), ctx = cColor.getContext('2d');
    const cBump = createCanvas(W, H), bCtx = cBump.getContext('2d');
    ctx.fillStyle = '#e6e9ec'; ctx.fillRect(0, 0, W, H);
    bCtx.fillStyle = '#e0e0e0'; bCtx.fillRect(0, 0, W, H);

    const slats = 24, step = H / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * step;
      const grad = ctx.createLinearGradient(0, y, 0, y + step);
      grad.addColorStop(0, '#cfd4d9'); grad.addColorStop(0.12, '#eef1f4');
      grad.addColorStop(0.88, '#e3e6ea'); grad.addColorStop(1, '#bfc5cb');
      ctx.fillStyle = grad; ctx.fillRect(0, y, W, step);
      bCtx.fillStyle = '#404040'; bCtx.fillRect(0, y, W, 3);
    }
    return { map: makeCanvasTexture(cColor, true), bumpMap: makeCanvasTexture(cBump, false) };
  }

  function createRibbedGlassBump() {
    const c = createCanvas(128, 128), ctx = c.getContext('2d');
    for (let y = 0; y < 128; y++) {
      const v = Math.floor(128 + 110 * Math.sin((y / 128) * Math.PI * 24));
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, y, 128, 1);
    }
    return makeCanvasTexture(c, false, 1, 1);
  }

  function createPerforatedBasketTexture() {
    const c = createCanvas(128, 128), ctx = c.getContext('2d');
    ctx.fillStyle = '#dcdcd7'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#7a7d79';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        ctx.beginPath(); ctx.arc(12 + col * 21, 18 + row * 22, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    return makeCanvasTexture(c, true);
  }

  const floorTex = createFloorTextures();
  const bnFloorMat = trackMat(new THREE.MeshStandardMaterial({ map: floorTex.map, bumpMap: floorTex.bumpMap, bumpScale: 0.008, roughness: 0.78, metalness: 0.04 }));
  const thresholdMat = trackMat(new THREE.MeshStandardMaterial({ map: createThresholdTexture(), roughness: 0.65, metalness: 0.05 }));
  const pvcTex = createPvcCeilingTextures();
  const ceilingMat = trackMat(new THREE.MeshStandardMaterial({ map: pvcTex.map, bumpMap: pvcTex.bumpMap, bumpScale: 0.006, roughness: 0.42, metalness: 0.05 }));
  const jambMat = trackMat(new THREE.MeshStandardMaterial({ map: createJambTexture(), roughness: 0.35, metalness: 0.05 }));
  const basketPerfTex = createPerforatedBasketTexture();

  const bnWallMats = {};
  ['north', 'south', 'east', 'west'].forEach((side) => {
    const t = createWallTileTextures(side);
    bnWallMats[side] = trackMat(new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bumpMap, bumpScale: 0.005, roughness: 0.28, metalness: 0.06 }));
  });

  const pvcWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e7e4, roughness: 0.42, metalness: 0.02 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4dade, roughness: 0.15, metalness: 0.92 }));
  const aluminumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.35, metalness: 0.78 }));
  const glassLouverMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xdbe7ec, roughness: 0.28, metalness: 0.12,
    transparent: true, opacity: 0.48, bumpMap: createRibbedGlassBump(), bumpScale: 0.006, side: THREE.DoubleSide
  }));

  function setShadowFlags(obj, cast = castShadows, receive = receiveShadows) {
    obj.traverse((child) => {
      if (child.isMesh) { child.castShadow = cast; child.receiveShadow = receive; }
    });
  }

  function normalizeExtrudeWallUVs(geo, uMin, uMax, vMin, vMax) {
    const pos = geo.attributes.position, norm = geo.attributes.normal, uv = geo.attributes.uv;
    const du = uMax - uMin || 1, dv = vMax - vMin || 1;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(norm.getZ(i)) > 0.5) uv.setXY(i, (pos.getX(i) - uMin) / du, (pos.getY(i) - vMin) / dv);
      else uv.setXY(i, pos.getZ(i) / WALL_T_BN, pos.getY(i) / 0.5);
    }
    uv.needsUpdate = true;
  }

  const root = new THREE.Group();
  root.name = 'banheiro_root';
  const shellGroup = new THREE.Group();
  shellGroup.name = 'banheiro_shell';
  root.add(shellGroup);

  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WIDTH, 0.06, DEPTH)), bnFloorMat);
  floor.name = 'floor';
  floor.position.set((MIN_X + MAX_X) * 0.5, -0.03, -DEPTH * 0.5);
  floor.userData = { isFloor: true, room: 'banheiro' };
  floor.receiveShadow = receiveShadows;
  shellGroup.add(floor);

  const bnSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(WIDTH + WALL_T_BN * 2, 0.16, DEPTH + WALL_T_BN * 2 - 0.03)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }))
  );
  bnSlab.position.set((MIN_X + MAX_X) * 0.5, -0.16, -DEPTH * 0.5 - 0.015);
  shellGroup.add(bnSlab);

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'ceiling';
  ceilingGroup.visible = showCeiling;
  ceilingGroup.userData = { isCeiling: true, room: 'banheiro' };

  const ceilingMeshBn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WIDTH, 0.04, DEPTH)), ceilingMat);
  ceilingMeshBn.position.set((MIN_X + MAX_X) * 0.5, HEIGHT + 0.02, -DEPTH * 0.5);
  ceilingMeshBn.receiveShadow = receiveShadows;
  ceilingGroup.add(ceilingMeshBn);

  const trimSize = 0.028, trimY = HEIGHT - trimSize * 0.5;
  const trimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WIDTH, trimSize, trimSize)), pvcWhiteMat); trimN.position.set((MIN_X + MAX_X) * 0.5, trimY, -DEPTH + trimSize * 0.5);
  const trimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(WIDTH, trimSize, trimSize)), pvcWhiteMat); trimS.position.set((MIN_X + MAX_X) * 0.5, trimY, -trimSize * 0.5);
  const trimW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trimSize, trimSize, DEPTH)), pvcWhiteMat); trimW.position.set(MIN_X + trimSize * 0.5, trimY, -DEPTH * 0.5);
  const trimE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trimSize, trimSize, DEPTH)), pvcWhiteMat); trimE.position.set(MAX_X - trimSize * 0.5, trimY, -DEPTH * 0.5);
  ceilingGroup.add(trimN, trimS, trimW, trimE);
  shellGroup.add(ceilingGroup);

  const southShape = new THREE.Shape();
  southShape.moveTo(MIN_X - WALL_T_BN, 0);
  southShape.lineTo(-PASSAGE_W * 0.5, 0);
  southShape.lineTo(-PASSAGE_W * 0.5, PASSAGE_H);
  southShape.lineTo(PASSAGE_W * 0.5, PASSAGE_H);
  southShape.lineTo(PASSAGE_W * 0.5, 0);
  southShape.lineTo(MAX_X + WALL_T_BN, 0);
  southShape.lineTo(MAX_X + WALL_T_BN, HEIGHT);
  southShape.lineTo(MIN_X - WALL_T_BN, HEIGHT);
  southShape.closePath();

  const wallSouthGeo = trackGeo(new THREE.ExtrudeGeometry(southShape, { depth: WALL_T_BN, bevelEnabled: false }));
  normalizeExtrudeWallUVs(wallSouthGeo, MIN_X, MAX_X, 0, HEIGHT);
  const wallSouth = new THREE.Mesh(wallSouthGeo, [bnWallMats.south, jambMat]);
  wallSouth.name = 'wall_south';
  wallSouth.userData = { isWall: true, wallNormal: [0, 0, -1], room: 'banheiro' };
  setShadowFlags(wallSouth);
  shellGroup.add(wallSouth);

  const northShape = new THREE.Shape();
  northShape.moveTo(MIN_X - WALL_T_BN, 0);
  northShape.lineTo(MAX_X + WALL_T_BN, 0);
  northShape.lineTo(MAX_X + WALL_T_BN, HEIGHT);
  northShape.lineTo(MIN_X - WALL_T_BN, HEIGHT);
  northShape.closePath();

  const wallNorthGeo = trackGeo(new THREE.ExtrudeGeometry(northShape, { depth: WALL_T_BN, bevelEnabled: false }));
  normalizeExtrudeWallUVs(wallNorthGeo, MIN_X, MAX_X, 0, HEIGHT);
  wallNorthGeo.translate(0, 0, -DEPTH - WALL_T_BN);
  const wallNorth = new THREE.Mesh(wallNorthGeo, [bnWallMats.north, jambMat]);
  wallNorth.name = 'wall_north';
  wallNorth.userData = { isWall: true, wallNormal: [0, 0, 1], room: 'banheiro' };
  setShadowFlags(wallNorth);
  shellGroup.add(wallNorth);

  const wallWestGroup = new THREE.Group();
  wallWestGroup.name = 'wall_west';
  wallWestGroup.userData = { isWall: true, wallNormal: [1, 0, 0], room: 'banheiro' };

  const westShape = new THREE.Shape();
  westShape.moveTo(0, 0); westShape.lineTo(DEPTH, 0); westShape.lineTo(DEPTH, HEIGHT); westShape.lineTo(0, HEIGHT); westShape.closePath();
  const winHole = new THREE.Path();
  winHole.moveTo(-WIN_Z_START, WIN_SILL); winHole.lineTo(-WIN_Z_END, WIN_SILL);
  winHole.lineTo(-WIN_Z_END, WIN_TOP); winHole.lineTo(-WIN_Z_START, WIN_TOP); winHole.closePath();
  westShape.holes.push(winHole);

  const wallWestGeo = trackGeo(new THREE.ExtrudeGeometry(westShape, { depth: WALL_T_BN, bevelEnabled: false }));
  normalizeExtrudeWallUVs(wallWestGeo, 0, DEPTH, 0, HEIGHT);
  wallWestGeo.rotateY(Math.PI * 0.5);
  wallWestGeo.translate(MIN_X - WALL_T_BN, 0, 0);
  const wallWestMesh = new THREE.Mesh(wallWestGeo, [bnWallMats.west, jambMat]);
  setShadowFlags(wallWestMesh);
  wallWestGroup.add(wallWestMesh);
  shellGroup.add(wallWestGroup);

  const eastShape = new THREE.Shape();
  eastShape.moveTo(0, 0); eastShape.lineTo(DEPTH, 0); eastShape.lineTo(DEPTH, HEIGHT); eastShape.lineTo(0, HEIGHT); eastShape.closePath();
  const wallEastGeo = trackGeo(new THREE.ExtrudeGeometry(eastShape, { depth: WALL_T_BN, bevelEnabled: false }));
  normalizeExtrudeWallUVs(wallEastGeo, 0, DEPTH, 0, HEIGHT);
  wallEastGeo.rotateY(Math.PI * 0.5);
  wallEastGeo.translate(MAX_X, 0, 0);
  const wallEast = new THREE.Mesh(wallEastGeo, [bnWallMats.east, jambMat]);
  wallEast.name = 'wall_east';
  wallEast.userData = { isWall: true, wallNormal: [-1, 0, 0], room: 'banheiro' };
  setShadowFlags(wallEast);
  shellGroup.add(wallEast);

  const shell = {
    floor,
    ceiling: ceilingGroup,
    walls: { north: wallNorth, south: wallSouth, east: wallEast, west: wallWestGroup },
    openings
  };

  const fixedGroup = new THREE.Group();
  root.add(fixedGroup);

  const thresholdGroup = new THREE.Group();
  const sillH = 0.025;
  const riserH = STEP_H - sillH;
  const sillTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(PASSAGE_W, sillH, WALL_T_BN + 0.004)), thresholdMat);
  sillTop.position.set(0, -sillH * 0.5, WALL_T_BN * 0.5 + 0.002);
  const stepRiser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(PASSAGE_W, riserH, 0.02)), jambMat);
  stepRiser.position.set(0, -sillH - riserH * 0.5, WALL_T_BN - 0.01);
  thresholdGroup.add(sillTop, stepRiser);
  setShadowFlags(thresholdGroup, false, receiveShadows);
  fixedGroup.add(thresholdGroup);

  const drainGroup = new THREE.Group();
  drainGroup.position.set(-0.14, 0.001, -1.04);
  drainGroup.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.004, 24)), pvcWhiteMat));
  const slotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3833, roughness: 0.9 }));
  const slotGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.005, 0.006));
  for (let s = -2; s <= 2; s++) {
    const sl = new THREE.Mesh(slotGeo, slotMat); sl.position.set(0, 0.001, s * 0.015); drainGroup.add(sl);
  }
  fixedGroup.add(drainGroup);

  const windowPivots = [];
  const windowGroup = new THREE.Group();
  windowGroup.position.set(MIN_X - WALL_T_BN * 0.72, WIN_SILL + WIN_H * 0.5, (WIN_Z_START + WIN_Z_END) * 0.5);
  const frameT = 0.025, frameD = 0.04;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameD, frameT, WIN_W)), aluminumMat); topBar.position.y = WIN_H * 0.5 - frameT * 0.5;
  const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameD, frameT, WIN_W)), aluminumMat); botBar.position.y = -WIN_H * 0.5 + frameT * 0.5;
  const leftBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameD, WIN_H, frameT)), aluminumMat); leftBar.position.z = WIN_W * 0.5 - frameT * 0.5;
  const rightBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameD, WIN_H, frameT)), aluminumMat); rightBar.position.z = -WIN_W * 0.5 + frameT * 0.5;
  windowGroup.add(topBar, botBar, leftBar, rightBar);

  const louverCount = 3, innerH = WIN_H - frameT * 2, louverH = innerH / louverCount, louverW = WIN_W - frameT * 2 - 0.01;
  const glassGeo = trackGeo(new THREE.BoxGeometry(0.006, louverH - 0.012, louverW));
  const rimGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.012, louverW + 0.004));
  for (let i = 0; i < louverCount; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, -innerH * 0.5 + (i + 0.5) * louverH, 0);
    const pane = new THREE.Mesh(glassGeo, glassLouverMat);
    const topRim = new THREE.Mesh(rimGeo, aluminumMat); topRim.position.y = (louverH - 0.012) * 0.5;
    const botRim = new THREE.Mesh(rimGeo, aluminumMat); botRim.position.y = -(louverH - 0.012) * 0.5;
    pivot.add(pane, topRim, botRim);
    pivot.rotation.z = 0.72 * (Math.PI * 0.34);
    windowGroup.add(pivot);
    windowPivots.push(pivot);
  }
  wallWestGroup.add(windowGroup);

  const valveGroup = new THREE.Group();
  valveGroup.position.set(MIN_X, 1.22, -1.32);
  valveGroup.rotation.y = Math.PI * 0.5;
  const escutcheon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.018, 20)), chromeMat); escutcheon.rotation.x = Math.PI * 0.5; escutcheon.position.z = 0.009;
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.036, 16)), chromeMat); stem.rotation.x = Math.PI * 0.5; stem.position.z = 0.03;
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 16)), chromeMat); hub.rotation.x = Math.PI * 0.5; hub.position.z = 0.052;
  valveGroup.add(escutcheon, stem, hub);
  const prongGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.007, 0.032, 10));
  for (let p = 0; p < 3; p++) {
    const ang = (p * Math.PI * 2) / 3 + Math.PI / 6;
    const prong = new THREE.Mesh(prongGeo, chromeMat);
    prong.position.set(Math.cos(ang) * 0.022, Math.sin(ang) * 0.022, 0.052);
    prong.rotation.z = ang - Math.PI * 0.5;
    valveGroup.add(prong);
  }
  setShadowFlags(valveGroup);
  wallWestGroup.add(valveGroup);

  const hookPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.022, 10)), chromeMat);
  hookPin.rotation.z = Math.PI * 0.5;
  hookPin.position.set(MIN_X + 0.011, 0.90, -1.16);
  wallWestGroup.add(hookPin);

  const wireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.7 }));
  const tapeRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb82824, roughness: 0.55 }));
  const curve1 = new THREE.CatmullRomCurve3([new THREE.Vector3(MIN_X + 0.006, HEIGHT - 0.01, -1.04), new THREE.Vector3(MIN_X + 0.012, 2.22, -1.10), new THREE.Vector3(MIN_X + 0.012, 2.13, -1.24)]);
  const curve2 = new THREE.CatmullRomCurve3([new THREE.Vector3(MIN_X + 0.006, HEIGHT - 0.01, -1.13), new THREE.Vector3(MIN_X + 0.015, 2.20, -1.17), new THREE.Vector3(MIN_X + 0.014, 2.10, -1.25)]);
  wallWestGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve1, 14, 0.0035, 6, false)), wireMat),
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve2, 14, 0.0035, 6, false)), wireMat)
  );
  const connGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.022, 8));
  const conn1 = new THREE.Mesh(connGeo, tapeRedMat); conn1.position.set(MIN_X + 0.018, 2.12, -1.23); conn1.rotation.z = 0.6;
  const conn2 = new THREE.Mesh(connGeo, tapeRedMat); conn2.position.set(MIN_X + 0.018, 2.09, -1.25); conn2.rotation.z = 0.9;
  wallWestGroup.add(conn1, conn2);

  const thinWireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3d3a, roughness: 0.65 }));
  const swWireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(MIN_X + 0.09, 2.18, -0.008), new THREE.Vector3(MIN_X + 0.06, 1.85, -0.025),
    new THREE.Vector3(MIN_X + 0.13, 1.54, -0.018), new THREE.Vector3(MIN_X + 0.08, 1.24, -0.03),
    new THREE.Vector3(MIN_X + 0.14, 1.18, -0.02), new THREE.Vector3(MIN_X + 0.02, 1.26, -0.08)
  ]);
  const coverPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.125, 0.08)), pvcWhiteMat);
  coverPlate.position.set(MIN_X + 0.006, 2.16, -0.22);
  wallWestGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(swWireCurve, 24, 0.0028, 6, false)), thinWireMat), coverPlate);

  // --- Fábricas do Banheiro (com userData.tintable = true apenas em partes principais) ---
  function makeVasoSanitario(T3) {
    const g = new T3.Group();
    const cerMat = new T3.MeshStandardMaterial({ color: 0xf0f0ee, roughness: 0.16, metalness: 0.05 });
    const grayMat = new T3.MeshStandardMaterial({ color: 0x99a0a4, roughness: 0.36, metalness: 0.04 });
    const base = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.095, 0.115, 0.18, 20), cerMat)); base.scale.set(0.95, 1, 1.45); base.position.set(0, 0.09, -0.02);
    const backCol = markTintable(new T3.Mesh(new T3.BoxGeometry(0.19, 0.36, 0.19), cerMat)); backCol.position.set(0, 0.18, -0.17);
    const bowl = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.185, 0.11, 0.22, 24), cerMat)); bowl.scale.set(1.0, 1, 1.38); bowl.position.set(0, 0.28, 0.02);
    const rim = markTintable(new T3.Mesh(new T3.TorusGeometry(0.165, 0.024, 12, 28), cerMat)); rim.rotation.x = Math.PI * 0.5; rim.scale.set(1.02, 1.34, 1); rim.position.set(0, 0.39, 0.025);
    const seat = new T3.Mesh(new T3.CylinderGeometry(0.178, 0.182, 0.022, 28), grayMat); seat.scale.set(1.02, 1, 1.34); seat.position.set(0, 0.415, 0.025);
    const lid = new T3.Mesh(new T3.CylinderGeometry(0.172, 0.176, 0.016, 28), grayMat); lid.scale.set(1.0, 1, 1.32); lid.position.set(0, 0.432, 0.025);
    g.add(base, backCol, bowl, rim, seat, lid);
    const hingeGeo = new T3.CylinderGeometry(0.01, 0.01, 0.03, 10);
    [-0.075, 0.075].forEach((hx) => { const h = new T3.Mesh(hingeGeo, cerMat); h.rotation.z = Math.PI * 0.5; h.position.set(hx, 0.422, -0.195); g.add(h); });
    return g;
  }

  function makeCaixaDescarga(T3) {
    const g = new T3.Group();
    const tankMat = new T3.MeshStandardMaterial({ color: 0xe7e8e6, roughness: 0.36, metalness: 0.02 });
    const hoseMat = new T3.MeshStandardMaterial({ color: 0xd9dad6, roughness: 0.5 });
    const tankBody = markTintable(new T3.Mesh(new T3.BoxGeometry(0.34, 0.27, 0.15), tankMat)); tankBody.position.set(0, 0.72, 0.08);
    const tankLid = markTintable(new T3.Mesh(new T3.BoxGeometry(0.36, 0.026, 0.165), tankMat)); tankLid.position.set(0, 0.865, 0.085);
    const funnel = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.025, 0.06, 16), tankMat); funnel.position.set(-0.02, 0.56, 0.06);
    const pipeCurve = new T3.CatmullRomCurve3([new T3.Vector3(-0.02, 0.55, 0.055), new T3.Vector3(-0.035, 0.0, 0.045), new T3.Vector3(-0.06, -0.80, 0.055), new T3.Vector3(-0.06, -0.88, 0.11)]);
    const downPipe = new T3.Mesh(new T3.TubeGeometry(pipeCurve, 20, 0.019, 12, false), tankMat);
    const hoseCurve = new T3.CatmullRomCurve3([new T3.Vector3(-0.17, 0.78, 0.07), new T3.Vector3(-0.28, 0.76, 0.06), new T3.Vector3(-0.34, 0.82, 0.04), new T3.Vector3(-0.27, 0.88, 0.015)]);
    const hose = new T3.Mesh(new T3.TubeGeometry(hoseCurve, 18, 0.008, 8, false), hoseMat);
    const cord = new T3.Mesh(new T3.CylinderGeometry(0.0025, 0.0025, 0.62, 6), hoseMat); cord.position.set(0.14, 0.34, 0.08);
    const pull = new T3.Mesh(new T3.CylinderGeometry(0.012, 0.014, 0.036, 10), tankMat); pull.position.set(0.14, 0.02, 0.08);
    g.add(tankBody, tankLid, funnel, downPipe, hose, cord, pull);
    const clipGeo = new T3.BoxGeometry(0.06, 0.02, 0.05);
    [0.15, -0.45].forEach((cy) => { const clip = new T3.Mesh(clipGeo, tankMat); clip.position.set(-0.04, cy, 0.025); g.add(clip); });
    return g;
  }

  function makePiaParede(T3) {
    const g = new T3.Group();
    const cerMat = new T3.MeshStandardMaterial({ color: 0xf0f0ee, roughness: 0.16, metalness: 0.05, side: T3.DoubleSide });
    const innerCerMat = new T3.MeshStandardMaterial({ color: 0xe6e7e5, roughness: 0.14, metalness: 0.04, side: T3.DoubleSide });
    const metalMat = new T3.MeshStandardMaterial({ color: 0xd4dade, roughness: 0.15, metalness: 0.92 });
    const blueSiphonMat = new T3.MeshStandardMaterial({ color: 0x26598f, roughness: 0.48, metalness: 0.05 });
    const soapPinkMat = new T3.MeshStandardMaterial({ color: 0xe57a8a, roughness: 0.55 });
    const soapCreamMat = new T3.MeshStandardMaterial({ color: 0xe8d9bf, roughness: 0.55 });
    const potBlueMat = new T3.MeshStandardMaterial({ color: 0x3b6ca8, roughness: 0.42 });

    const backDeck = markTintable(new T3.Mesh(new T3.BoxGeometry(0.46, 0.045, 0.11), cerMat)); backDeck.position.set(0, 0.008, 0.055);
    const outerBowl = markTintable(new T3.Mesh(new T3.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), cerMat)); outerBowl.scale.set(1.04, 0.72, 0.74); outerBowl.position.set(0, 0.03, 0.195);
    const innerBowl = markTintable(new T3.Mesh(new T3.SphereGeometry(0.205, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), innerCerMat)); innerBowl.scale.set(1.01, 0.68, 0.70); innerBowl.position.set(0, 0.032, 0.195);
    const innerBottom = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.095, 0.085, 0.014, 20), innerCerMat)); innerBottom.position.set(0, -0.098, 0.195);
    const rim = markTintable(new T3.Mesh(new T3.TorusGeometry(0.195, 0.022, 12, 28), cerMat)); rim.rotation.x = Math.PI * 0.5; rim.scale.set(1.12, 0.80, 1); rim.position.set(0, 0.028, 0.19);
    const drain = new T3.Mesh(new T3.CylinderGeometry(0.022, 0.022, 0.006, 16), metalMat); drain.position.set(0, -0.090, 0.195);
    const fBase = new T3.Mesh(new T3.CylinderGeometry(0.018, 0.022, 0.035, 16), metalMat); fBase.position.set(-0.08, 0.048, 0.055);
    const spoutCurve = new T3.CatmullRomCurve3([new T3.Vector3(-0.08, 0.06, 0.055), new T3.Vector3(-0.08, 0.18, 0.06), new T3.Vector3(-0.05, 0.215, 0.12), new T3.Vector3(-0.03, 0.175, 0.17)]);
    const spout = new T3.Mesh(new T3.TubeGeometry(spoutCurve, 18, 0.009, 10, false), metalMat);
    const handle = new T3.Mesh(new T3.CylinderGeometry(0.006, 0.006, 0.055, 8), metalMat); handle.rotation.z = Math.PI * 0.5; handle.position.set(-0.115, 0.058, 0.055);
    const siphonCurve = new T3.CatmullRomCurve3([new T3.Vector3(0, -0.115, 0.19), new T3.Vector3(0, -0.225, 0.18), new T3.Vector3(0, -0.23, 0.10), new T3.Vector3(0, -0.185, 0.015)]);
    const siphon = new T3.Mesh(new T3.TubeGeometry(siphonCurve, 20, 0.019, 12, false), blueSiphonMat);
    const wallCollar = new T3.Mesh(new T3.CylinderGeometry(0.025, 0.025, 0.028, 12), blueSiphonMat); wallCollar.rotation.x = Math.PI * 0.5; wallCollar.position.set(0, -0.185, 0.014);
    const pot = new T3.Mesh(new T3.CylinderGeometry(0.024, 0.024, 0.018, 14), potBlueMat); pot.position.set(-0.155, 0.04, 0.062);
    const soap1 = new T3.Mesh(new T3.BoxGeometry(0.065, 0.02, 0.042), soapPinkMat); soap1.position.set(0.085, 0.042, 0.064); soap1.rotation.y = 0.20;
    const soap2 = new T3.Mesh(new T3.BoxGeometry(0.052, 0.018, 0.036), soapCreamMat); soap2.position.set(0.155, 0.041, 0.066); soap2.rotation.y = -0.18;
    g.add(backDeck, outerBowl, innerBowl, innerBottom, rim, drain, fBase, spout, handle, siphon, wallCollar, pot, soap1, soap2);
    return g;
  }

  function makeEspelhoLaranja(T3) {
    const g = new T3.Group();
    const orangeMat = new T3.MeshStandardMaterial({ color: 0xe0621b, roughness: 0.42, metalness: 0.05 });
    const mirrorMat = new T3.MeshStandardMaterial({ color: 0xdbe2e8, roughness: 0.06, metalness: 0.94 });
    const W = 0.30, H = 0.42, D = 0.024, border = 0.028;
    const back = markTintable(new T3.Mesh(new T3.BoxGeometry(W, H, 0.008), orangeMat)); back.position.z = 0.004;
    const topF = markTintable(new T3.Mesh(new T3.BoxGeometry(W, border, D), orangeMat)); topF.position.set(0, H * 0.5 - border * 0.5, D * 0.5);
    const botF = markTintable(new T3.Mesh(new T3.BoxGeometry(W, border, D), orangeMat)); botF.position.set(0, -H * 0.5 + border * 0.5, D * 0.5);
    const leftF = markTintable(new T3.Mesh(new T3.BoxGeometry(border, H - border * 2, D), orangeMat)); leftF.position.set(-W * 0.5 + border * 0.5, 0, D * 0.5);
    const rightF = markTintable(new T3.Mesh(new T3.BoxGeometry(border, H - border * 2, D), orangeMat)); rightF.position.set(W * 0.5 - border * 0.5, 0, D * 0.5);
    const glass = new T3.Mesh(new T3.PlaneGeometry(W - border * 2, H - border * 2), mirrorMat); glass.position.z = 0.014;
    g.add(back, topF, botF, leftF, rightF, glass);
    return g;
  }

  function makeOrganizadorQuatroAndares(T3) {
    const g = new T3.Group();
    const whiteMat = new T3.MeshStandardMaterial({ color: 0xecece9, roughness: 0.4 });
    const rodMat = new T3.MeshStandardMaterial({ color: 0xc8ced4, roughness: 0.22, metalness: 0.88 });
    const W = 0.40, H = 0.86, D = 0.28;
    const rodGeo = new T3.CylinderGeometry(0.0065, 0.0065, H, 10);
    [[-W * 0.46, -D * 0.43], [W * 0.46, -D * 0.43], [-W * 0.46, D * 0.43], [W * 0.46, D * 0.43]].forEach(([cx, cz]) => {
      const rod = new T3.Mesh(rodGeo, rodMat); rod.position.set(cx, H * 0.5, cz); g.add(rod);
    });
    const bottomGeo = new T3.BoxGeometry(W, 0.014, D), rimFBGeo = new T3.BoxGeometry(W, 0.052, 0.012), rimLRGeo = new T3.BoxGeometry(0.012, 0.052, D);
    [0.05, 0.30, 0.55, 0.79].forEach((ty) => {
      const tray = new T3.Group(); tray.position.y = ty;
      const b = markTintable(new T3.Mesh(bottomGeo, whiteMat));
      const rF = markTintable(new T3.Mesh(rimFBGeo, whiteMat)); rF.position.set(0, 0.024, D * 0.5 - 0.006);
      const rB = markTintable(new T3.Mesh(rimFBGeo, whiteMat)); rB.position.set(0, 0.024, -D * 0.5 + 0.006);
      const rL = markTintable(new T3.Mesh(rimLRGeo, whiteMat)); rL.position.set(-W * 0.5 + 0.006, 0.024, 0);
      const rR = markTintable(new T3.Mesh(rimLRGeo, whiteMat)); rR.position.set(W * 0.5 - 0.006, 0.024, 0);
      tray.add(b, rF, rB, rL, rR); g.add(tray);
    });
    [
      { pos: [-0.11, 0.87, 0.04], size: [0.06, 0.16, 0.06], color: 0xe6b53c, cyl: true },
      { pos: [0.10, 0.86, -0.02], size: [0.072, 0.13, 0.065], color: 0x5c7858, cyl: false },
      { pos: [0.0, 0.825, 0.02], size: [0.13, 0.038, 0.04], color: 0x991f2e, cyl: false },
      { pos: [-0.07, 0.63, 0.02], size: [0.065, 0.15, 0.055], color: 0xded9d6, cyl: true },
      { pos: [0.08, 0.625, -0.02], size: [0.06, 0.14, 0.05], color: 0xd96e7d, cyl: false },
      { pos: [-0.10, 0.37, 0.03], size: [0.11, 0.12, 0.08], color: 0xa63168, cyl: false },
      { pos: [0.02, 0.38, -0.02], size: [0.05, 0.15, 0.05], color: 0x2a8f7a, cyl: true },
      { pos: [0.11, 0.38, 0.01], size: [0.055, 0.15, 0.055], color: 0x2a6696, cyl: true },
      { pos: [-0.11, 0.13, 0.02], size: [0.07, 0.15, 0.07], color: 0x2c4ea6, cyl: true },
      { pos: [0.02, 0.12, -0.02], size: [0.07, 0.13, 0.065], color: 0xe6e3dc, cyl: true },
      { pos: [0.12, 0.115, 0.02], size: [0.075, 0.11, 0.075], color: 0xc2b9a5, cyl: true }
    ].forEach((p) => {
      const mat = new T3.MeshStandardMaterial({ color: p.color, roughness: 0.42 });
      const geo = p.cyl ? new T3.CylinderGeometry(p.size[0] * 0.5, p.size[0] * 0.52, p.size[1], 12) : new T3.BoxGeometry(p.size[0], p.size[1], p.size[2]);
      const m = new T3.Mesh(geo, mat); m.position.set(p.pos[0], p.pos[1], p.pos[2]); g.add(m);
    });
    return g;
  }

  function makeLixeiraPreta(T3) {
    const g = new T3.Group();
    const blackMat = new T3.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.52, metalness: 0.08 });
    const bagMat = new T3.MeshStandardMaterial({ color: 0x2e3136, roughness: 0.35 });
    const body = markTintable(new T3.Mesh(new T3.BoxGeometry(0.165, 0.25, 0.15), blackMat)); body.position.y = 0.125;
    const bagLip = new T3.Mesh(new T3.BoxGeometry(0.175, 0.032, 0.158), bagMat); bagLip.position.y = 0.235;
    const lid = markTintable(new T3.Mesh(new T3.BoxGeometry(0.18, 0.03, 0.16), blackMat)); lid.position.y = 0.265;
    g.add(body, bagLip, lid);
    return g;
  }

  function makePortaPapel(T3) {
    const g = new T3.Group();
    const hoodMat = new T3.MeshStandardMaterial({ color: 0x59483b, roughness: 0.32, metalness: 0.06 });
    const topWhiteMat = new T3.MeshStandardMaterial({ color: 0xe9eae6, roughness: 0.42 });
    const paperMat = new T3.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.85 });
    const backPlate = markTintable(new T3.Mesh(new T3.BoxGeometry(0.145, 0.12, 0.015), hoodMat)); backPlate.position.set(0, 0.01, 0.0075);
    const hood = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.06, 0.06, 0.14, 16, 1, false, 0, Math.PI), hoodMat)); hood.rotation.z = Math.PI * 0.5; hood.rotation.x = -Math.PI * 0.15; hood.position.set(0, 0.015, 0.065);
    const topCap = new T3.Mesh(new T3.BoxGeometry(0.145, 0.024, 0.115), topWhiteMat); topCap.position.set(0, 0.072, 0.06);
    const roll = new T3.Mesh(new T3.CylinderGeometry(0.046, 0.046, 0.105, 16), paperMat); roll.rotation.z = Math.PI * 0.5; roll.position.set(0, 0.0, 0.065);
    const sheet = new T3.Mesh(new T3.BoxGeometry(0.095, 0.11, 0.004), paperMat); sheet.position.set(0, -0.055, 0.095);
    g.add(backPlate, hood, topCap, roll, sheet);
    return g;
  }

  function makeChuveiroEletrico(T3) {
    const g = new T3.Group();
    const whiteMat = new T3.MeshStandardMaterial({ color: 0xeceeed, roughness: 0.35, metalness: 0.04 });
    const nozzleMat = new T3.MeshStandardMaterial({ color: 0xd5d8d7, roughness: 0.5 });
    const flange = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.032, 0.035, 0.02, 16), whiteMat)); flange.rotation.x = Math.PI * 0.5; flange.position.set(0, 0.02, 0.01);
    const arm = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.015, 0.015, 0.32, 14), whiteMat)); arm.rotation.x = Math.PI * 0.5 - 0.12; arm.position.set(0, 0.04, 0.165);
    const body = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.052, 0.058, 0.11, 20), whiteMat)); body.position.set(0, 0.045, 0.355);
    const spreader = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.062, 0.082, 0.042, 24), whiteMat)); spreader.position.set(0, -0.028, 0.355);
    const face = new T3.Mesh(new T3.CylinderGeometry(0.076, 0.076, 0.006, 24), nozzleMat); face.position.set(0, -0.05, 0.355);
    const knob = markTintable(new T3.Mesh(new T3.CylinderGeometry(0.028, 0.03, 0.02, 14), whiteMat)); knob.position.set(0, 0.105, 0.355);
    g.add(flange, arm, body, spreader, face, knob);
    return g;
  }

  function makeCestoParede(T3) {
    const g = new T3.Group();
    const perfMat = new T3.MeshStandardMaterial({ map: basketPerfTex, roughness: 0.45 });
    const solidMat = new T3.MeshStandardMaterial({ color: 0xd9dad6, roughness: 0.45 });
    const brushMat = new T3.MeshStandardMaterial({ color: 0x878b8e, roughness: 0.55 });
    const redCapMat = new T3.MeshStandardMaterial({ color: 0xc2354e, roughness: 0.4 });
    const back = markTintable(new T3.Mesh(new T3.BoxGeometry(0.21, 0.14, 0.01), solidMat)); back.position.set(0, 0, 0.005);
    const bot = markTintable(new T3.Mesh(new T3.BoxGeometry(0.20, 0.01, 0.13), solidMat)); bot.position.set(0, -0.065, 0.07);
    const front = markTintable(new T3.Mesh(new T3.BoxGeometry(0.21, 0.125, 0.01), perfMat)); front.position.set(0, -0.008, 0.135);
    const left = markTintable(new T3.Mesh(new T3.BoxGeometry(0.01, 0.13, 0.135), perfMat)); left.position.set(-0.10, -0.005, 0.07);
    const right = markTintable(new T3.Mesh(new T3.BoxGeometry(0.01, 0.13, 0.135), perfMat)); right.position.set(0.10, -0.005, 0.07);
    const brush = new T3.Mesh(new T3.BoxGeometry(0.055, 0.19, 0.032), brushMat); brush.position.set(-0.02, 0.04, 0.07); brush.rotation.z = 0.42;
    const miniBottle = new T3.Mesh(new T3.CylinderGeometry(0.018, 0.02, 0.12, 10), redCapMat); miniBottle.position.set(-0.065, 0.01, 0.06); miniBottle.rotation.z = 0.25;
    g.add(back, bot, front, left, right, brush, miniBottle);
    return g;
  }

  function makeFrascosJanela(T3) {
    const g = new T3.Group();
    [
      { x: -0.21, r: 0.038, h: 0.14, color: 0x222327 }, { x: -0.13, r: 0.032, h: 0.17, color: 0x8b4c39 },
      { x: -0.05, r: 0.034, h: 0.21, color: 0xe9e8e4 }, { x: 0.03, r: 0.032, h: 0.20, color: 0xe5d8db },
      { x: 0.10, r: 0.028, h: 0.18, color: 0x8e2c42 }, { x: 0.18, r: 0.032, h: 0.19, color: 0x1b9a7a }
    ].forEach((s) => {
      const m = markTintable(new T3.Mesh(new T3.CylinderGeometry(s.r * 0.92, s.r, s.h, 12), new T3.MeshStandardMaterial({ color: s.color, roughness: 0.38 })));
      m.position.set(s.x, s.h * 0.5, 0); g.add(m);
    });
    return g;
  }

  function makePlafonLed(T3) {
    const g = new T3.Group();
    const baseMat = new T3.MeshStandardMaterial({ color: 0xeceeed, roughness: 0.4 });
    const bulbMat = new T3.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 0.85, roughness: 0.25 });
    const canopy = new T3.Mesh(new T3.CylinderGeometry(0.055, 0.048, 0.022, 20), baseMat); canopy.position.y = 0.149;
    const neck = new T3.Mesh(new T3.CylinderGeometry(0.022, 0.022, 0.058, 16), baseMat); neck.position.y = 0.11;
    const bulb = new T3.Mesh(new T3.SphereGeometry(0.036, 16, 14), bulbMat); bulb.scale.set(1, 1.15, 1); bulb.position.y = 0.0414;
    g.add(canopy, neck, bulb);
    g.userData.bulbMat = bulbMat;
    return g;
  }

  function makePortaOpcional(T3) {
    const g = new T3.Group();
    const woodWhiteMat = new T3.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.45, metalness: 0.04 });
    const trimMat = new T3.MeshStandardMaterial({ color: 0xe4e4e0, roughness: 0.5 });
    const handleMat = new T3.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.18, metalness: 0.9 });
    const frameT = 0.026, frameD = WALL_T_BN + 0.01, leafW = PASSAGE_W - frameT * 2, leafH = PASSAGE_H - frameT - 0.01, leafT = 0.035;

    const jambL = new T3.Mesh(new T3.BoxGeometry(frameT, PASSAGE_H, frameD), trimMat); jambL.position.set(-PASSAGE_W * 0.5 + frameT * 0.5, PASSAGE_H * 0.5, WALL_T_BN * 0.5);
    const jambR = new T3.Mesh(new T3.BoxGeometry(frameT, PASSAGE_H, frameD), trimMat); jambR.position.set(PASSAGE_W * 0.5 - frameT * 0.5, PASSAGE_H * 0.5, WALL_T_BN * 0.5);
    const jambT = new T3.Mesh(new T3.BoxGeometry(PASSAGE_W, frameT, frameD), trimMat); jambT.position.set(0, PASSAGE_H - frameT * 0.5, WALL_T_BN * 0.5);
    g.add(jambL, jambR, jambT);

    const doorPivotBn = new T3.Group();
    doorPivotBn.position.set(PASSAGE_W * 0.5 - frameT, 0, 0.02);
    g.add(doorPivotBn);

    const leaf = new T3.Mesh(new T3.BoxGeometry(leafW, leafH, leafT), woodWhiteMat); leaf.position.set(-leafW * 0.5, leafH * 0.5 + 0.005, 0);
    doorPivotBn.add(leaf);

    const grooveMat = new T3.MeshStandardMaterial({ color: 0xd9dad6, roughness: 0.6 });
    [0.52, 1.02, 1.52].forEach((gy) => {
      const gr = new T3.Mesh(new T3.BoxGeometry(leafW - 0.08, 0.012, leafT + 0.004), grooveMat); gr.position.set(-leafW * 0.5, gy, 0); doorPivotBn.add(gr);
    });

    const hx = -leafW + 0.07, hy = 0.98;
    const roseGeo = new T3.CylinderGeometry(0.026, 0.026, 0.01, 14), leverGeo = new T3.BoxGeometry(0.11, 0.018, 0.018);
    [-1, 1].forEach((side) => {
      const rose = new T3.Mesh(roseGeo, handleMat); rose.rotation.x = Math.PI * 0.5; rose.position.set(hx, hy, side * (leafT * 0.5 + 0.005));
      const stemH = new T3.Mesh(new T3.CylinderGeometry(0.009, 0.009, 0.04, 10), handleMat); stemH.rotation.x = Math.PI * 0.5; stemH.position.set(hx, hy, side * (leafT * 0.5 + 0.025));
      const lever = new T3.Mesh(leverGeo, handleMat); lever.position.set(hx + 0.045, hy, side * (leafT * 0.5 + 0.048));
      doorPivotBn.add(rose, stemH, lever);
    });

    const hingeGeo = new T3.CylinderGeometry(0.008, 0.008, 0.065, 10);
    [0.28, 1.02, 1.76].forEach((dy) => { const h = new T3.Mesh(hingeGeo, handleMat); h.position.set(0, dy, -leafT * 0.5); doorPivotBn.add(h); });
    g.userData.doorPivot = doorPivotBn;
    return g;
  }

  const bnPlafon = makePlafonLed(THREE);
  bnPlafon.position.set(-0.14, HEIGHT - 0.16, -1.52);
  ceilingGroup.add(bnPlafon);

  const optionalDoor = makePortaOpcional(THREE);
  optionalDoor.visible = Boolean(includeDoor);
  setShadowFlags(optionalDoor);
  root.add(optionalDoor);

  const lightsGroup = new THREE.Group();
  const ceilingLight = new THREE.PointLight(0xfff8ee, 2.4, 5.5, 1.8);
  ceilingLight.position.set(-0.14, 2.14, -1.52);
  const windowBounce = new THREE.PointLight(0xdce9f5, 0.65, 3.5, 2.0);
  windowBounce.position.set(-0.53, 1.7, -1.57);
  lightsGroup.add(ceilingLight, windowBounce);
  if (includeLights) root.add(lightsGroup);

  const catalogFactories = {
    bn_vaso_01: makeVasoSanitario,
    bn_caixa_descarga_01: makeCaixaDescarga,
    bn_pia_01: makePiaParede,
    bn_espelho_01: makeEspelhoLaranja,
    bn_estante_01: makeOrganizadorQuatroAndares,
    bn_lixeira_01: makeLixeiraPreta,
    bn_papeleira_01: makePortaPapel,
    bn_chuveiro_01: makeChuveiroEletrico,
    bn_cesto_parede_01: makeCestoParede,
    bn_frascos_janela_01: makeFrascosJanela,
    bn_plafon_01: makePlafonLed,
    bn_porta_01: makePortaOpcional
  };

  function setDoorEnabled(enabled) {
    optionalDoor.visible = Boolean(enabled);
    openings[0].type = enabled ? 'door' : 'passage';
  }

  function setDoorOpen(openingId, amount) {
    const clamped = Math.max(0, Math.min(1, Number(amount) || 0));
    if (openingId === 'opening_window_01') {
      const angle = clamped * (Math.PI * 0.34);
      windowPivots.forEach((p) => { p.rotation.z = angle; });
    } else if (openingId === 'opening_passage_01' && optionalDoor.userData.doorPivot) {
      optionalDoor.userData.doorPivot.rotation.y = -clamped * (Math.PI * 0.47);
    }
  }

  return {
    root,
    shell,
    lightsGroup,
    ceilingLight,
    windowBounce,
    bulbMat: bnPlafon.userData.bulbMat,
    bounds: { width: WIDTH, depth: DEPTH, height: HEIGHT, minX: MIN_X, maxX: MAX_X, minZ: -DEPTH, maxZ: 0 },
    openings,
    catalogFactories,
    setDoorOpen,
    setDoorEnabled,
    optionalDoor
  };
}
