// =============================================================================
// MATERIAIS PBR PROCEDURAIS CACHEADOS, ROOMENVIRONMENT, SOMBRAS E DISPOSE
// =============================================================================
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM_W, ROOM_D } from './constants.js';

export function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.userData.shared = true;
  return tex;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function applyStudioEnvironment(renderer, targetScene, intensity = 0.65) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
  envTex.userData.shared = true;
  targetScene.environment = envTex;
  if ('environmentIntensity' in targetScene) {
    targetScene.environmentIntensity = intensity;
  }
  roomEnv.dispose();
  pmrem.dispose();
  return envTex;
}

function disposeMaterial(mat) {
  if (!mat || mat.userData?.shared) return;
  const texKeys = ['map', 'bumpMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'emissiveMap', 'alphaMap', 'aoMap'];
  for (const k of texKeys) {
    const tex = mat[k];
    if (tex && tex.isTexture && !tex.userData?.shared) {
      tex.dispose();
    }
  }
  mat.dispose();
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.shared) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(disposeMaterial);
      } else {
        disposeMaterial(obj.material);
      }
    }
  });
}

// --- Sombra de contato compartilhada para móveis de chão ---
let cachedContactShadowGeo = null;
let cachedContactShadowMat = null;

export function getContactShadowResources() {
  if (!cachedContactShadowGeo) {
    cachedContactShadowGeo = new THREE.PlaneGeometry(1, 1);
    cachedContactShadowGeo.rotateX(-Math.PI / 2);
    cachedContactShadowGeo.userData.shared = true;
  }
  if (!cachedContactShadowMat) {
    const tex = makeCanvasTex(128, (ctx, s) => {
      const grd = ctx.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.5);
      grd.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
      grd.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
      grd.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, s, s);
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    cachedContactShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    cachedContactShadowMat.userData.shared = true;
  }
  return { geo: cachedContactShadowGeo, mat: cachedContactShadowMat };
}

export function addContactShadow(group, w, d) {
  const { geo, mat } = getContactShadowResources();
  const plane = new THREE.Mesh(geo, mat);
  plane.scale.set(Math.max(0.24, w * 1.18), 1, Math.max(0.24, d * 1.18));
  plane.position.set(0, 0.0025, 0);
  plane.renderOrder = 1;
  plane.userData.isContactShadow = true;
  group.add(plane);
  return plane;
}

// --- Texturas PBR do Quarto (map + bumpMap + roughnessMap) + Presets Móveis ---
export function createSharedRoomTextures() {
  // 1. Piso Mosaico Cerâmico (calibrado pelas fotos reais em refs/)
  const rxM = ROOM_W / 1.85;
  const ryM = ROOM_D / 1.85;
  const tilePalette = [
    { base: '#e7e1d4', light: '#f2ede2', vein: '#c4bcae' }, // creme veiado
    { base: '#cbb99c', light: '#dcd0ba', vein: '#a69274' }, // travertino areia
    { base: '#9ea5ab', light: '#bec4c9', vein: '#788087' }, // mármore cinza-azulado
    { base: '#6c7680', light: '#8b959e', vein: '#4d565e' }, // pedra ardósia azul
    { base: '#d7ccb8', light: '#e8e0d1', vein: '#b5a78f' }, // bege quente suave
    { base: '#5a4233', light: '#765946', vein: '#3f2c20' }  // cerâmica nogueira escura
  ];
  const mosaicGrid = [
    [0, 5, 0, 1],
    [2, 0, 1, 4],
    [1, 3, 4, 0],
    [4, 1, 2, 0]
  ];
  const groutPx = 4;

  const mosaicMap = makeCanvasTex(512, (ctx, s) => {
    const cells = 4;
    const cell = s / cells;
    const rnd = seededRand(100);
    ctx.fillStyle = '#4a3e35';
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const pal = tilePalette[mosaicGrid[r][c]];
        const x0 = c * cell + groutPx * 0.5;
        const y0 = r * cell + groutPx * 0.5;
        const w = cell - groutPx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, w, w);
        ctx.clip();
        ctx.fillStyle = pal.base;
        ctx.fillRect(x0, y0, w, w);
        for (let i = 0; i < 12; i++) {
          const cx = x0 + rnd() * w;
          const cy = y0 + rnd() * w;
          const rad = 14 + rnd() * 44;
          const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
          g.addColorStop(0, i % 2 === 0 ? pal.light : pal.vein);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.2 + rnd() * 0.16;
          ctx.fillStyle = g;
          ctx.fillRect(x0, y0, w, w);
        }
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = pal.vein;
        for (let v = 0; v < 4; v++) {
          ctx.lineWidth = 0.9 + rnd() * 1.8;
          ctx.beginPath();
          let vx = x0 + rnd() * w;
          let vy = y0 + rnd() * w;
          ctx.moveTo(vx, vy);
          ctx.quadraticCurveTo(
            vx + (rnd() - 0.5) * w * 0.7,
            vy + (rnd() - 0.5) * w * 0.7,
            x0 + rnd() * w,
            y0 + rnd() * w
          );
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, w - 1);
      }
    }
  }, rxM, ryM, true);

  const mosaicBump = makeCanvasTex(512, (ctx, s) => {
    const cells = 4;
    const cell = s / cells;
    ctx.fillStyle = '#323232';
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const x0 = c * cell + groutPx * 0.5;
        const y0 = r * cell + groutPx * 0.5;
        const w = cell - groutPx;
        ctx.fillStyle = '#dcdcdc';
        ctx.fillRect(x0, y0, w, w);
        ctx.strokeStyle = '#a8a8a8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + 1, y0 + 1, w - 2, w - 2);
      }
    }
  }, rxM, ryM, false);

  const mosaicRough = makeCanvasTex(512, (ctx, s) => {
    const cells = 4;
    const cell = s / cells;
    const rnd = seededRand(101);
    ctx.fillStyle = '#e4e4e4'; // rejunte fosco
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const x0 = c * cell + groutPx * 0.5;
        const y0 = r * cell + groutPx * 0.5;
        const w = cell - groutPx;
        const v = Math.floor(70 + rnd() * 25); // cerâmica acetinada (~0.28-0.37)
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x0, y0, w, w);
        for (let i = 0; i < 6; i++) {
          const sv = Math.floor(62 + rnd() * 36);
          ctx.fillStyle = `rgba(${sv},${sv},${sv},0.35)`;
          ctx.beginPath();
          ctx.arc(x0 + rnd() * w, y0 + rnd() * w, 10 + rnd() * 28, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, rxM, ryM, false);

  // 2. Piso Madeira Laminada
  const woodMap = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#b4885a';
    ctx.fillRect(0, 0, s, s);
    const planks = 6;
    const ph = s / planks;
    const tones = ['#b6895b', '#a87a4e', '#c09567', '#9e7248', '#b88c5e', '#ad8052'];
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.fillRect(0, i * ph, s, ph - 2);
      ctx.strokeStyle = 'rgba(60,35,15,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i * ph);
      ctx.lineTo(s, i * ph);
      ctx.stroke();
      for (let k = 0; k < 14; k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(70,40,15,0.08)' : 'rgba(255,230,200,0.05)';
        ctx.fillRect(0, i * ph + k * (ph / 14), s, 1.5);
      }
    }
  }, 2.2, 2.2, true);

  const woodBump = makeCanvasTex(512, (ctx, s) => {
    const planks = 6;
    const ph = s / planks;
    const rnd = seededRand(202);
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, i * ph + 1, s, ph - 3);
      for (let k = 0; k < 24; k++) {
        const v = Math.floor(175 + rnd() * 50);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, i * ph + k * (ph / 24), s, 2);
      }
    }
  }, 2.2, 2.2, false);

  const woodRough = makeCanvasTex(512, (ctx, s) => {
    const planks = 6;
    const ph = s / planks;
    const rnd = seededRand(203);
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < planks; i++) {
      const base = Math.floor(110 + rnd() * 35);
      ctx.fillStyle = `rgb(${base},${base},${base})`;
      ctx.fillRect(0, i * ph + 1, s, ph - 3);
      for (let k = 0; k < 14; k++) {
        const v = base + Math.floor((rnd() - 0.5) * 32);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, i * ph + k * (ph / 14), s, 2);
      }
    }
  }, 2.2, 2.2, false);

  // 3. Piso Cimento Queimado
  const concreteMap = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#9ea4aa';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      const x = (i * 73) % s;
      const y = (i * 137) % s;
      const r = 35 + (i % 5) * 22;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(40,48,58,0.09)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  }, 2, 2, true);

  const concreteBump = makeCanvasTex(512, (ctx, s) => {
    const rnd = seededRand(303);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = Math.floor(100 + rnd() * 56);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 4, 2 + rnd() * 4);
    }
  }, 2, 2, false);

  const concreteRough = makeCanvasTex(512, (ctx, s) => {
    const rnd = seededRand(304);
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 55; i++) {
      const x = rnd() * s, y = rnd() * s, r = 24 + rnd() * 70;
      const v = rnd() > 0.5 ? 165 : 225;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.45)`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  }, 2, 2, false);

  // 4. Piso Porcelanato Claro
  const porcelainMap = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#d2cbc0';
    ctx.fillRect(0, 0, s, s);
    const half = s / 2;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ebe6dc' : '#e6e0d5';
        ctx.fillRect(c * half + 2, r * half + 2, half - 4, half - 4);
      }
    }
  }, 2.6, 3.0, true);

  const porcelainBump = makeCanvasTex(512, (ctx, s) => {
    const half = s / 2;
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#e8e8e8';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillRect(c * half + 2, r * half + 2, half - 4, half - 4);
      }
    }
  }, 2.6, 3.0, false);

  const porcelainRough = makeCanvasTex(512, (ctx, s) => {
    const half = s / 2;
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#525252'; // porcelanato acetinado brilhante
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillRect(c * half + 2, r * half + 2, half - 4, half - 4);
      }
    }
  }, 2.6, 3.0, false);

  // 5. Reboco da Parede (calibrado pelas fotos em refs/: desempenado suave + micro-grão)
  const plasterMap = makeCanvasTex(512, (ctx, s) => {
    const rnd = seededRand(504);
    ctx.fillStyle = '#fcfbf8';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * s, y = rnd() * s, r = 24 + rnd() * 96;
      const shade = rnd() > 0.42 ? 'rgba(170,165,156,0.06)' : 'rgba(255,255,252,0.08)';
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, shade);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * s, y = rnd() * s, sz = 1 + rnd() * 2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(90,85,78,0.025)' : 'rgba(255,255,255,0.035)';
      ctx.fillRect(x, y, sz, sz);
    }
  }, 2.2, 2.2, true);

  const plasterBump = makeCanvasTex(512, (ctx, s) => {
    const rnd = seededRand(505);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * s, y = rnd() * s, r = 20 + rnd() * 75;
      const v = rnd() > 0.5 ? 152 : 104;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
      g.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(96 + rnd() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rnd() * s, rnd() * s, 2, 2);
    }
  }, 2.2, 2.2, false);

  const plasterRough = makeCanvasTex(512, (ctx, s) => {
    const rnd = seededRand(506);
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 65; i++) {
      const v = Math.floor(204 + rnd() * 44);
      const x = rnd() * s, y = rnd() * s, r = 22 + rnd() * 64;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.38)`);
      g.addColorStop(1, 'rgba(220,220,220,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
  }, 2.2, 2.2, false);

  // 6. Forro PVC (calibrado pelas fotos em refs/: réguas estreitas brancas com friso V)
  const pvcMap = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, s, s);
    const strips = 6;
    const sw = s / strips;
    for (let i = 0; i < strips; i++) {
      const y = i * sw;
      const g = ctx.createLinearGradient(0, y, 0, y + sw);
      g.addColorStop(0, '#c6ced8');
      g.addColorStop(0.08, '#eef2f6');
      g.addColorStop(0.5, '#f9fbfd');
      g.addColorStop(0.92, '#e6ecf2');
      g.addColorStop(1, '#bcc5d0');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, s, sw);
    }
  }, 1, 3.2, true);

  const pvcBump = makeCanvasTex(256, (ctx, s) => {
    const strips = 6;
    const sw = s / strips;
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < strips; i++) {
      const y = i * sw;
      ctx.fillStyle = '#2d2d2d';
      ctx.fillRect(0, y, s, 2);
      ctx.fillRect(0, y + sw - 2, s, 2);
      ctx.fillStyle = '#888888';
      ctx.fillRect(0, y + 2, s, 1);
      ctx.fillRect(0, y + sw - 3, s, 1);
    }
  }, 1, 3.2, false);

  const pvcRough = makeCanvasTex(256, (ctx, s) => {
    const strips = 6;
    const sw = s / strips;
    ctx.fillStyle = '#6c6c6c'; // PVC acetinado com leve reflexo
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < strips; i++) {
      const y = i * sw;
      ctx.fillStyle = '#767676';
      ctx.fillRect(0, y + 3, s, sw - 6);
      ctx.fillStyle = '#c8c8c8'; // friso mais fosco
      ctx.fillRect(0, y, s, 3);
      ctx.fillRect(0, y + sw - 3, s, 3);
    }
  }, 1, 3.2, false);

  // Artes e Tapete original
  const texToucan = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#1f3a2e';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.ellipse(62, 76, 20, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.ellipse(58, 60, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(76, 56, 20, 10, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(58, 54, 3, 0, Math.PI * 2); ctx.fill();
  }, 1, 1, true);

  const texBotanical = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#f5efe6';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#3d6349';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.88);
    ctx.quadraticCurveTo(s * 0.45, s * 0.5, s * 0.52, s * 0.16);
    ctx.stroke();
    ctx.fillStyle = '#4e7a5b';
    [[0.36, 0.64, -0.5], [0.64, 0.56, 0.5], [0.35, 0.42, -0.45], [0.65, 0.34, 0.45], [0.50, 0.20, 0]].forEach(([lx, ly, rot]) => {
      ctx.save(); ctx.translate(s * lx, s * ly); ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
  }, 1, 1, true);

  const texBathmatPlaid = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(226,232,240,0.45)';
    for (let i = 0; i < s; i += 20) {
      ctx.fillRect(i, 0, 4, s);
      ctx.fillRect(0, i, s, 4);
    }
  }, 1, 1, true);

  // --- Presets PBR neutros para móveis (permitem color.set() sem distorcer matiz!) ---
  const pbrWood = {
    map: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(701);
      ctx.fillStyle = '#f2f0ec';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        const shade = 228 + Math.floor((rnd() - 0.5) * 26);
        ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
        ctx.fillRect(0, y, s, 2);
      }
      ctx.strokeStyle = 'rgba(130, 118, 102, 0.16)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 16; i++) {
        const y0 = rnd() * s;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(s * 0.33, y0 + (rnd() - 0.5) * 14, s * 0.66, y0 + (rnd() - 0.5) * 14, s, y0);
        ctx.stroke();
      }
    }, 1.6, 1.6, true),
    bumpMap: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(702);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        const v = Math.floor(110 + rnd() * 38);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 2);
      }
    }, 1.6, 1.6, false),
    roughnessMap: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(703);
      ctx.fillStyle = '#999999';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 3) {
        const v = Math.floor(138 + rnd() * 36);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 3);
      }
    }, 1.6, 1.6, false),
    bumpScale: 0.004,
    roughness: 0.85,
    metalness: 0.03
  };

  const pbrFabric = {
    map: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(801);
      ctx.fillStyle = '#f1efeb';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, y, s, 2);
      }
      for (let x = 0; x < s; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
        ctx.fillRect(x, 0, 2, s);
      }
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.035)';
        ctx.fillRect(rnd() * s, rnd() * s, 2, 2);
      }
    }, 2.4, 2.4, true),
    bumpMap: makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 4) {
        for (let x = 0; x < s; x += 4) {
          ctx.fillStyle = ((x + y) / 4) % 2 === 0 ? '#a8a8a8' : '#646464';
          ctx.fillRect(x, y, 3, 3);
        }
      }
    }, 2.4, 2.4, false),
    bumpScale: 0.006,
    roughness: 0.92,
    metalness: 0.0
  };

  const pbrRug = {
    map: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(851);
      ctx.fillStyle = '#efefef';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2600; i++) {
        const v = Math.floor(215 + rnd() * 38);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 2, 2 + rnd() * 2);
      }
    }, 3.2, 3.2, true),
    bumpMap: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(852);
      ctx.fillStyle = '#585858';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3200; i++) {
        const v = Math.floor(85 + rnd() * 145);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 2, 2);
      }
    }, 3.2, 3.2, false),
    bumpScale: 0.012,
    roughness: 0.98,
    metalness: 0.0
  };

  const pbrBrushedMetal = {
    map: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(901);
      ctx.fillStyle = '#e6e8ea';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        const alpha = 0.03 + rnd() * 0.05;
        ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,88,95,${alpha})`;
        ctx.fillRect(0, y, s, 1);
      }
    }, 1, 1, true),
    bumpMap: makeCanvasTex(256, (ctx, s) => {
      const rnd = seededRand(902);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y++) {
        const v = Math.floor(115 + rnd() * 26);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 1);
      }
    }, 1, 1, false),
    bumpScale: 0.002,
    roughness: 0.30,
    metalness: 0.82
  };

  const pbrPresets = {
    wood: pbrWood,
    fabric: pbrFabric,
    rug: pbrRug,
    metal: pbrBrushedMetal
  };

  function createPbrMaterial(presetName, colorHex, opts = {}) {
    const p = pbrPresets[presetName];
    const params = {
      color: colorHex,
      roughness: opts.roughness ?? (p ? p.roughness : 0.58),
      metalness: opts.metalness ?? (p ? p.metalness : 0.05)
    };
    if (p) {
      params.map = p.map;
      params.bumpMap = p.bumpMap;
      params.bumpScale = opts.bumpScale ?? p.bumpScale;
      if (p.roughnessMap) params.roughnessMap = p.roughnessMap;
    }
    if (opts.emissive !== undefined) params.emissive = opts.emissive;
    if (opts.emissiveIntensity !== undefined) params.emissiveIntensity = opts.emissiveIntensity;
    if (opts.transparent) { params.transparent = true; params.opacity = opts.opacity ?? 0.5; }
    if (opts.side) params.side = opts.side;
    const mat = new THREE.MeshStandardMaterial(params);
    if (opts.tint) mat.userData.tintable = true;
    return mat;
  }

  return {
    texFloorMosaic: mosaicMap,
    texFloorWood: woodMap,
    texFloorConcrete: concreteMap,
    texFloorPorcelain: porcelainMap,
    texPlaster: plasterMap,
    texPVC: pvcMap,
    floorPBR: {
      mosaic:    { map: mosaicMap,    bumpMap: mosaicBump,    roughnessMap: mosaicRough,    bumpScale: 0.007, roughness: 0.90 },
      wood:      { map: woodMap,      bumpMap: woodBump,      roughnessMap: woodRough,      bumpScale: 0.005, roughness: 0.90 },
      concrete:  { map: concreteMap,  bumpMap: concreteBump,  roughnessMap: concreteRough,  bumpScale: 0.005, roughness: 0.95 },
      porcelain: { map: porcelainMap, bumpMap: porcelainBump, roughnessMap: porcelainRough, bumpScale: 0.004, roughness: 0.88 }
    },
    plasterPBR: { map: plasterMap, bumpMap: plasterBump, roughnessMap: plasterRough, bumpScale: 0.007, roughness: 0.95 },
    pvcPBR:     { map: pvcMap,     bumpMap: pvcBump,     roughnessMap: pvcRough,     bumpScale: 0.006, roughness: 0.85 },
    texToucan,
    texBotanical,
    texBathmatPlaid,
    pbrPresets,
    createPbrMaterial
  };
}
