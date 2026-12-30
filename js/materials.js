// =============================================================================
// TEXTURAS PROCEDURAIS CACHEADAS E DESCARTE DE MEMÓRIA WEBGL
// =============================================================================
import * as THREE from 'three';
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

// --- Texturas cacheadas do quarto ---
export function createSharedRoomTextures() {
  const texFloorMosaic = makeCanvasTex(512, (ctx, s) => {
    const cells = 4;
    const cell = s / cells;
    const palette = ['#f1eee7', '#2b211c', '#cbb597', '#dfd7c6', '#a8abae', '#bea481'];
    const grid = [
      [0, 1, 0, 2],
      [3, 0, 2, 4],
      [2, 5, 3, 0],
      [4, 2, 1, 3]
    ];
    ctx.fillStyle = '#5c4d41';
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const x = c * cell + 3;
        const y = r * cell + 3;
        const w = cell - 6;
        ctx.fillStyle = palette[grid[r][c]];
        ctx.fillRect(x, y, w, w);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 8, y + 12, w * 0.65, w * 0.25);
        ctx.fillStyle = 'rgba(0,0,0,0.05)';
        ctx.fillRect(x + 16, y + w * 0.55, w * 0.5, w * 0.22);
      }
    }
  }, ROOM_W / 1.85, ROOM_D / 1.85);

  const texFloorWood = makeCanvasTex(512, (ctx, s) => {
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
      for (let k = 0; k < 10; k++) {
        ctx.fillStyle = 'rgba(70,40,15,0.06)';
        ctx.fillRect(0, i * ph + k * (ph / 10), s, 1.5);
      }
    }
  }, 2.2, 2.2);

  const texFloorConcrete = makeCanvasTex(512, (ctx, s) => {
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
  }, 2, 2);

  const texFloorPorcelain = makeCanvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#d2cbc0';
    ctx.fillRect(0, 0, s, s);
    const half = s / 2;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ebe6dc' : '#e6e0d5';
        ctx.fillRect(c * half + 2, r * half + 2, half - 4, half - 4);
      }
    }
  }, 2.6, 3.0);

  const texPlaster = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const x = (i * 53) % s;
      const y = (i * 97) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, y, 3, 3);
    }
  }, 2.5, 2.5);

  const texPVC = makeCanvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#eff3f8';
    ctx.fillRect(0, 0, s, s);
    const strips = 4;
    const sw = s / strips;
    for (let i = 0; i < strips; i++) {
      const g = ctx.createLinearGradient(0, i * sw, 0, (i + 1) * sw);
      g.addColorStop(0, '#cfd7e2');
      g.addColorStop(0.08, '#f1f5f9');
      g.addColorStop(0.92, '#e8eef5');
      g.addColorStop(1, '#c7d0dc');
      ctx.fillStyle = g;
      ctx.fillRect(0, i * sw, s, sw);
    }
  }, 1, 4.5);

  const texToucan = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#1f3a2e';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(62, 76, 20, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(58, 60, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(76, 56, 20, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(58, 54, 3, 0, Math.PI * 2);
    ctx.fill();
  });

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
    [
      [0.36, 0.64, -0.5], [0.64, 0.56, 0.5],
      [0.35, 0.42, -0.45], [0.65, 0.34, 0.45],
      [0.50, 0.20, 0]
    ].forEach(([lx, ly, rot]) => {
      ctx.save();
      ctx.translate(s * lx, s * ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });

  // Cache de plaidTex do tapete xadrez original do banheiro (evita recriar por instância)
  const texBathmatPlaid = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(226,232,240,0.45)';
    for (let i = 0; i < s; i += 20) {
      ctx.fillRect(i, 0, 4, s);
      ctx.fillRect(0, i, s, 4);
    }
  });

  return {
    texFloorMosaic,
    texFloorWood,
    texFloorConcrete,
    texFloorPorcelain,
    texPlaster,
    texPVC,
    texToucan,
    texBotanical,
    texBathmatPlaid
  };
}
