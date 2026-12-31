// =============================================================================
// CONSTRUTORES PROCEDURAIS 3D: PAREDE, TAPETES/DECOR, PLANTAS, ILUMINAÇÃO & TECH
// Seções G (32) + H (28) + I (20) + J (24) + K (24) = 128 itens
// =============================================================================

const TEX_CACHE = new Map();

function seededRand(seed) {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getTex(THREE, key, sizeW, sizeH, drawFn, opts = {}) {
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = sizeW;
  canvas.height = sizeH;
  const g = canvas.getContext('2d');
  drawFn(g, sizeW, sizeH);
  const tex = new THREE.CanvasTexture(canvas);
  if (opts.isColor !== false) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = opts.wrapS ?? (opts.repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping);
  tex.wrapT = opts.wrapT ?? (opts.repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping);
  if (opts.repeatX || opts.repeatY) {
    tex.repeat.set(opts.repeatX || 1, opts.repeatY || 1);
  }
  tex.userData = { ...(tex.userData || {}), shared: true };
  TEX_CACHE.set(key, tex);
  return tex;
}

// -----------------------------------------------------------------------------
// TEXTURAS PROCEDURAIS CACHEADAS
// -----------------------------------------------------------------------------
function getArtAbstractTex(THREE) {
  return getTex(THREE, 'art_abstract_lg', 512, 640, (g, w, h) => {
    g.fillStyle = '#f2eae0';
    g.fillRect(0, 0, w, h);
    const r = seededRand(101);
    for (let i = 0; i < 650; i++) {
      g.fillStyle = `rgba(120,95,75,${0.015 + r() * 0.025})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 2);
    }
    // Arch terracotta
    g.fillStyle = '#c56b43';
    g.beginPath();
    g.moveTo(w * 0.14, h * 0.88);
    g.lineTo(w * 0.14, h * 0.42);
    g.arc(w * 0.40, h * 0.42, w * 0.26, Math.PI, 0, false);
    g.lineTo(w * 0.66, h * 0.88);
    g.closePath();
    g.fill();
    // Cream cut circle
    g.fillStyle = '#e7d7c5';
    g.beginPath();
    g.ellipse(w * 0.64, h * 0.56, w * 0.24, h * 0.20, -0.18, 0, Math.PI * 2);
    g.fill();
    // Sun disc
    g.fillStyle = '#d49a6a';
    g.beginPath();
    g.arc(w * 0.68, h * 0.24, w * 0.14, 0, Math.PI * 2);
    g.fill();
    // Charcoal organic stroke
    g.strokeStyle = '#2b2825';
    g.lineWidth = 8;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(w * 0.22, h * 0.72);
    g.bezierCurveTo(w * 0.34, h * 0.46, w * 0.62, h * 0.68, w * 0.78, h * 0.36);
    g.stroke();
    // Sage wedge
    g.fillStyle = '#6f8574';
    g.beginPath();
    g.moveTo(w * 0.12, h * 0.22);
    g.quadraticCurveTo(w * 0.36, h * 0.10, w * 0.48, h * 0.28);
    g.quadraticCurveTo(w * 0.26, h * 0.38, w * 0.12, h * 0.22);
    g.fill();
  });
}

function getPosterMusicTex(THREE) {
  return getTex(THREE, 'art_poster_music', 384, 512, (g, w, h) => {
    g.fillStyle = '#f5efe3';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#18202c';
    g.fillRect(22, 22, w - 44, h * 0.64);
    // Concentric retro sun & vinyl grooves
    const cx = w * 0.5;
    const cy = h * 0.36;
    const colors = ['#d96b43', '#e8a256', '#f2d08f', '#253244'];
    [118, 92, 66, 36].forEach((rad, idx) => {
      g.fillStyle = colors[idx];
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    });
    // Record groove lines
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 2;
    for (let rad = 48; rad < 114; rad += 8) {
      g.beginPath();
      g.arc(cx, cy, rad, -0.4, 1.3);
      g.stroke();
    }
    // Diagonal cream slice
    g.fillStyle = '#18202c';
    g.fillRect(22, cy + 58, w - 44, 12);
    // Graphic typography bars
    g.fillStyle = '#18202c';
    g.font = 'bold 42px sans-serif';
    g.textAlign = 'center';
    g.fillText('BOSSA', w * 0.5, h * 0.78);
    g.fillStyle = '#c8603c';
    g.fillRect(w * 0.16, h * 0.82, w * 0.68, 6);
    g.fillStyle = '#475569';
    g.font = '600 18px sans-serif';
    g.fillText('STUDIO SESSIONS • 1974', w * 0.5, h * 0.89);
    g.fillRect(w * 0.30, h * 0.92, w * 0.40, 3);
  });
}

function getBotanicalTex(THREE, side = 'left') {
  return getTex(THREE, `botanical_${side}`, 384, 512, (g, w, h) => {
    g.fillStyle = '#f6f2ea';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(130,115,96,0.22)';
    g.lineWidth = 2;
    g.strokeRect(20, 20, w - 40, h - 40);
    // Organic stem
    g.strokeStyle = '#3f5243';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    if (side === 'left') {
      g.moveTo(w * 0.48, h * 0.86);
      g.bezierCurveTo(w * 0.40, h * 0.62, w * 0.58, h * 0.36, w * 0.50, h * 0.16);
    } else {
      g.moveTo(w * 0.52, h * 0.86);
      g.bezierCurveTo(w * 0.62, h * 0.58, w * 0.40, h * 0.34, w * 0.54, h * 0.15);
    }
    g.stroke();
    // Leaves
    const leaves = side === 'left'
      ? [[0.46, 0.72, -0.7, 68], [0.50, 0.60, 0.68, 72], [0.46, 0.47, -0.75, 66], [0.54, 0.36, 0.62, 62], [0.51, 0.24, -0.5, 48]]
      : [[0.54, 0.74, 0.72, 64], [0.50, 0.58, -0.72, 74], [0.48, 0.44, 0.64, 68], [0.49, 0.32, -0.68, 58], [0.53, 0.21, 0.45, 44]];
    leaves.forEach(([lx, ly, ang, sz], idx) => {
      g.save();
      g.translate(w * lx, h * ly);
      g.rotate(ang);
      g.fillStyle = idx % 2 === 0 ? '#5c7862' : '#7b977e';
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(sz * 0.45, -sz * 0.38, sz, 0);
      g.quadraticCurveTo(sz * 0.45, sz * 0.38, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(246,242,234,0.6)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(2, 0);
      g.lineTo(sz * 0.85, 0);
      g.stroke();
      g.restore();
    });
  });
}

function getPolaroidTex(THREE, idx) {
  return getTex(THREE, `polaroid_${idx}`, 192, 224, (g, w, h) => {
    g.fillStyle = '#faf8f5';
    g.fillRect(0, 0, w, h);
    const pad = 14;
    const iw = w - pad * 2;
    const ih = w - pad * 2 - 4;
    g.save();
    g.beginPath();
    g.rect(pad, pad, iw, ih);
    g.clip();
    const palettes = [
      ['#f7b267', '#f4845f', '#2b4f60'],
      ['#98c1d9', '#e0fbfc', '#3d5a80'],
      ['#d8e2dc', '#ffe5d9', '#7f5539'],
      ['#e9d8a6', '#ee9b00', '#3b5249'],
      ['#22223b', '#4a4e69', '#f2e9e4'],
      ['#a3c9a8', '#f6f1e7', '#c87d55']
    ];
    const [c1, c2, c3] = palettes[idx % palettes.length];
    const grad = g.createLinearGradient(0, pad, 0, pad + ih);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    g.fillStyle = grad;
    g.fillRect(pad, pad, iw, ih);
    // Simple scenic silhouette
    g.fillStyle = c3;
    if (idx % 3 === 0) {
      g.beginPath();
      g.arc(w * 0.65, h * 0.34, 24, 0, Math.PI * 2);
      g.fillStyle = '#fff3d6';
      g.fill();
      g.fillStyle = c3;
      g.beginPath();
      g.moveTo(pad, pad + ih);
      g.lineTo(pad + iw * 0.35, pad + ih * 0.56);
      g.lineTo(pad + iw * 0.68, pad + ih * 0.78);
      g.lineTo(pad + iw, pad + ih * 0.52);
      g.lineTo(pad + iw, pad + ih);
      g.closePath();
      g.fill();
    } else if (idx % 3 === 1) {
      g.fillRect(pad, pad + ih * 0.68, iw, ih * 0.32);
      g.beginPath();
      g.arc(w * 0.36, pad + ih * 0.42, 18, 0, Math.PI * 2);
      g.fillStyle = '#fff8e8';
      g.fill();
    } else {
      g.fillRect(pad + iw * 0.42, pad + ih * 0.35, 16, ih * 0.65);
      g.fillRect(pad + iw * 0.25, pad + ih * 0.52, 22, 12);
      g.fillRect(pad + iw * 0.56, pad + ih * 0.45, 20, 12);
    }
    g.restore();
    // Tiny caption bar
    g.fillStyle = '#cbd5e1';
    g.fillRect(w * 0.32, h - 22, w * 0.36, 4);
  });
}

function getTerracottaArchTex(THREE) {
  const color = getTex(THREE, 'terracotta_color', 384, 512, (g, w, h) => {
    g.fillStyle = '#f5f5f5';
    g.fillRect(0, 0, w, h);
    const r = seededRand(202);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.06 + r() * 0.08})` : `rgba(80,60,50,${0.03 + r() * 0.05})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    // Subtle plaster shading ridges
    g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(w * 0.5, h * 0.85, 58 + i * 44, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    }
  });
  const bump = getTex(THREE, 'terracotta_bump', 384, 512, (g, w, h) => {
    g.fillStyle = '#707070';
    g.fillRect(0, 0, w, h);
    const r = seededRand(203);
    for (let i = 0; i < 2000; i++) {
      const v = 96 + Math.floor(r() * 48);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    // Relief arches
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = i % 2 === 0 ? '#d8d8d8' : '#3a3a3a';
      g.lineWidth = 16;
      g.beginPath();
      g.arc(w * 0.5, h * 0.85, 56 + i * 42, Math.PI * 1.06, Math.PI * 1.94);
      g.stroke();
    }
  }, { isColor: false });
  return { color, bump };
}

function getCorkTex(THREE) {
  return getTex(THREE, 'cork_board', 256, 256, (g, w, h) => {
    g.fillStyle = '#b98957';
    g.fillRect(0, 0, w, h);
    const r = seededRand(303);
    for (let i = 0; i < 2600; i++) {
      const pick = r();
      g.fillStyle = pick < 0.35 ? '#a37141' : pick < 0.7 ? '#c99b6a' : '#8a5d32';
      g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3);
    }
  }, { repeatX: 2, repeatY: 1.5, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getChalkMenuTex(THREE) {
  return getTex(THREE, 'chalk_menu', 384, 512, (g, w, h) => {
    g.fillStyle = '#1f262a';
    g.fillRect(0, 0, w, h);
    const r = seededRand(404);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
      g.fillRect(r() * w, r() * h, 4 + r() * 18, 1 + r() * 2);
    }
    g.strokeStyle = 'rgba(241,245,249,0.72)';
    g.lineWidth = 3;
    g.strokeRect(20, 20, w - 40, h - 40);
    g.fillStyle = '#f1f5f9';
    g.textAlign = 'center';
    g.font = 'bold 34px Georgia, serif';
    g.fillText('CAFÉ DO DIA', w * 0.5, 86);
    g.beginPath();
    g.moveTo(56, 108);
    g.lineTo(w - 56, 108);
    g.stroke();
    g.textAlign = 'left';
    g.font = '22px Georgia, serif';
    const items = [
      ['Espresso', '6,00'],
      ['Cappuccino', '11,00'],
      ['Café Coado', '7,50'],
      ['Pão de Queijo', '8,00'],
      ['Bolo Caseiro', '9,50']
    ];
    items.forEach(([label, price], i) => {
      const y = 166 + i * 52;
      g.fillText(label, 48, y);
      g.textAlign = 'right';
      g.fillText(price, w - 48, y);
      g.textAlign = 'left';
      g.strokeStyle = 'rgba(241,245,249,0.28)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.setLineDash([4, 6]);
      g.moveTo(48, y + 12);
      g.lineTo(w - 48, y + 12);
      g.stroke();
      g.setLineDash([]);
    });
    // Little coffee cup doodle
    g.strokeStyle = 'rgba(241,245,249,0.78)';
    g.lineWidth = 3;
    g.strokeRect(w * 0.5 - 24, 434, 48, 34);
    g.beginPath();
    g.arc(w * 0.5 + 24, 451, 10, -Math.PI * 0.5, Math.PI * 0.5);
    g.stroke();
    g.beginPath();
    g.moveTo(w * 0.5 - 8, 424);
    g.quadraticCurveTo(w * 0.5 - 14, 412, w * 0.5 - 6, 404);
    g.moveTo(w * 0.5 + 8, 424);
    g.quadraticCurveTo(w * 0.5 + 2, 412, w * 0.5 + 10, 404);
    g.stroke();
  });
}

function getPegboardTex(THREE, baseCol, holeCol) {
  return getTex(THREE, `pegboard_${baseCol}_${holeCol}`, 256, 256, (g, w, h) => {
    g.fillStyle = '#f2f2f2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = holeCol;
    const step = 32;
    for (let y = 16; y < h; y += step) {
      for (let x = 16; x < w; x += step) {
        g.beginPath();
        g.arc(x, y, 4.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, { repeatX: 2, repeatY: 1.5, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getVinylCoverTex(THREE, idx) {
  return getTex(THREE, `vinyl_cover_${idx}`, 256, 256, (g, w, h) => {
    if (idx === 0) {
      g.fillStyle = '#e76f51';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f4e8d1';
      g.fillRect(0, 0, w, h * 0.34);
      g.fillStyle = '#264653';
      g.beginPath();
      g.arc(w * 0.5, h * 0.58, 74, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#e9c46a';
      g.beginPath();
      g.arc(w * 0.5, h * 0.58, 42, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = '#1d3557';
      g.fillRect(0, 0, w, h);
      const stripes = ['#a8dadc', '#f1faee', '#e63946', '#f4a261'];
      stripes.forEach((col, i) => {
        g.fillStyle = col;
        g.fillRect(28 + i * 24, 24, 14, h - 48);
      });
      g.fillStyle = '#f1faee';
      g.beginPath();
      g.arc(w * 0.72, h * 0.35, 34, 0, Math.PI * 2);
      g.fill();
    }
  });
}

function getRugGeoScandiTex(THREE) {
  return getTex(THREE, 'rug_geo_scandi', 512, 512, (g, w, h) => {
    g.fillStyle = '#eae3d5';
    g.fillRect(0, 0, w, h);
    const r = seededRand(505);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = `rgba(120,105,88,${r() * 0.04})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 6, 1 + r() * 2);
    }
    g.strokeStyle = '#2b2b2b';
    g.lineWidth = 7;
    const step = 128;
    for (let y = -step; y <= h + step; y += step) {
      for (let x = -step; x <= w + step; x += step) {
        g.beginPath();
        g.moveTo(x + step * 0.5, y);
        g.lineTo(x + step, y + step * 0.5);
        g.lineTo(x + step * 0.5, y + step);
        g.lineTo(x, y + step * 0.5);
        g.closePath();
        g.stroke();
      }
    }
  }, { repeatX: 1.5, repeatY: 1, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getRugSisalTex(THREE) {
  return getTex(THREE, 'rug_sisal', 256, 256, (g, w, h) => {
    g.fillStyle = '#ededed';
    g.fillRect(0, 0, w, h);
    const r = seededRand(606);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 16) {
        const shade = 228 + Math.floor((r() - 0.5) * 34);
        g.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
        g.fillRect(x + ((y / 8) % 2) * 8, y, 14, 6);
        g.fillStyle = 'rgba(0,0,0,0.16)';
        g.fillRect(x + ((y / 8) % 2) * 8, y + 6, 14, 2);
      }
    }
  }, { repeatX: 4, repeatY: 3, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getRugCrochetTex(THREE) {
  const color = getTex(THREE, 'rug_crochet_c', 512, 512, (g, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    g.fillStyle = '#f2ede3';
    g.fillRect(0, 0, w, h);
    for (let rad = 240; rad > 12; rad -= 22) {
      g.strokeStyle = rad % 44 === 0 ? '#d8cfc0' : '#ebe4d6';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.stroke();
      const petals = Math.max(8, Math.floor(rad * 0.24));
      g.fillStyle = '#cfc4b2';
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        g.beginPath();
        g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  const bump = getTex(THREE, 'rug_crochet_b', 512, 512, (g, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    g.fillStyle = '#555555';
    g.fillRect(0, 0, w, h);
    for (let rad = 240; rad > 12; rad -= 22) {
      g.strokeStyle = '#d4d4d4';
      g.lineWidth = 12;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.stroke();
    }
  }, { isColor: false });
  return { color, bump };
}

function getRugRunnerTex(THREE) {
  return getTex(THREE, 'rug_runner', 512, 256, (g, w, h) => {
    g.fillStyle = '#d4d8de';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.78)';
    g.lineWidth = 6;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.lineWidth = 4;
    for (let x = 48; x < w - 48; x += 64) {
      g.beginPath();
      g.moveTo(x, 38);
      g.lineTo(x + 32, h * 0.5);
      g.lineTo(x, h - 38);
      g.lineTo(x - 32, h * 0.5);
      g.closePath();
      g.stroke();
    }
  });
}

function getShaggyBumpTex(THREE) {
  return getTex(THREE, 'shaggy_bump', 256, 256, (g, w, h) => {
    g.fillStyle = '#606060';
    g.fillRect(0, 0, w, h);
    const r = seededRand(707);
    for (let i = 0; i < 6500; i++) {
      const v = 50 + Math.floor(r() * 190);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
  }, { isColor: false, repeatX: 4, repeatY: 3, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getCoirTex(THREE) {
  return getTex(THREE, 'doormat_coir', 256, 256, (g, w, h) => {
    g.fillStyle = '#e6e2dc';
    g.fillRect(0, 0, w, h);
    const r = seededRand(808);
    for (let i = 0; i < 5000; i++) {
      const pick = r();
      g.fillStyle = pick < 0.4 ? '#bfb8ae' : pick < 0.8 ? '#f5f2ed' : '#968f86';
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 2);
    }
  }, { repeatX: 2, repeatY: 1, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getKnitBumpTex(THREE) {
  return getTex(THREE, 'knit_bump', 256, 256, (g, w, h) => {
    g.fillStyle = '#666666';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#dcdcdc';
    g.lineWidth = 4;
    for (let x = 8; x < w; x += 20) {
      for (let y = 0; y < h; y += 14) {
        g.beginPath();
        g.moveTo(x - 6, y + 2);
        g.lineTo(x, y + 10);
        g.lineTo(x + 6, y + 2);
        g.stroke();
      }
    }
  }, { isColor: false, repeatX: 2, repeatY: 2, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getSeagrassTex(THREE) {
  return getTex(THREE, 'seagrass_weave', 256, 256, (g, w, h) => {
    g.fillStyle = '#eceae6';
    g.fillRect(0, 0, w, h);
    const r = seededRand(909);
    for (let y = 0; y < h; y += 14) {
      const d = 226 + Math.floor((r() - 0.5) * 30);
      g.fillStyle = `rgb(${d},${d - 2},${d - 6})`;
      g.fillRect(0, y, w, 10);
      g.fillStyle = 'rgba(0,0,0,0.24)';
      g.fillRect(0, y + 10, w, 4);
      for (let x = 0; x < w; x += 24) {
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x + ((y / 14) % 2) * 12, y + 2, 10, 6);
      }
    }
  }, { repeatX: 2, repeatY: 2, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getMarbleTex(THREE) {
  return getTex(THREE, 'marble_slab', 512, 512, (g, w, h) => {
    g.fillStyle = '#f3f4f6';
    g.fillRect(0, 0, w, h);
    const r = seededRand(1111);
    for (let v = 0; v < 11; v++) {
      g.strokeStyle = `rgba(120,130,145,${0.08 + r() * 0.16})`;
      g.lineWidth = 1.5 + r() * 4;
      g.beginPath();
      let x = r() * w;
      let y = r() * h;
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (r() - 0.35) * 110;
        y += (r() - 0.25) * 110;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

function getEarthGlobeTex(THREE) {
  return getTex(THREE, 'earth_globe', 512, 256, (g, w, h) => {
    g.fillStyle = '#334e5c';
    g.fillRect(0, 0, w, h);
    // Subtle graticule
    g.strokeStyle = 'rgba(235,228,210,0.15)';
    g.lineWidth = 1.2;
    for (let x = 0; x < w; x += 64) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    // Stylized continents
    g.fillStyle = '#d8ccb4';
    const blobs = [
      [[90, 62], [140, 48], [160, 86], [122, 118], [88, 96]],
      [[136, 134], [166, 146], [156, 202], [134, 212], [124, 168]],
      [[240, 52], [320, 42], [392, 68], [380, 118], [304, 108], [244, 96]],
      [[252, 114], [298, 120], [306, 174], [274, 202], [246, 162]],
      [[396, 166], [438, 162], [446, 198], [404, 202]]
    ];
    blobs.forEach((pts) => {
      g.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
      g.closePath();
      g.fill();
    });
  });
}

function getClockLedTex(THREE) {
  return getTex(THREE, 'clock_digital_led', 256, 128, (g, w, h) => {
    g.fillStyle = '#241b14';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.shadowColor = '#fff7e6';
    g.shadowBlur = 14;
    g.font = 'bold 68px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('21:45', w * 0.5, h * 0.52);
  });
}

function getNeonSignTex(THREE) {
  return getTex(THREE, 'neon_sign_wall', 512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 4;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.font = 'italic bold 82px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#ff7da0';
    g.shadowBlur = 24;
    g.fillStyle = '#fff2f5';
    g.fillText('Good', w * 0.5, h * 0.36);
    g.fillText('Vibes', w * 0.5, h * 0.70);
  });
}

function getRattanWeaveTex(THREE) {
  return getTex(THREE, 'rattan_open_weave', 256, 256, (g, w, h) => {
    g.fillStyle = '#c89b60';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(55,35,14,0.42)';
    for (let y = 8; y < h; y += 24) {
      for (let x = 8; x < w; x += 24) {
        g.beginPath();
        g.arc(x, y, 6, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.strokeStyle = '#d9b17a';
    g.lineWidth = 3;
    for (let y = 0; y < h; y += 24) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  }, { repeatX: 4, repeatY: 2, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getMacrameTex(THREE) {
  return getTex(THREE, 'macrame_weave', 256, 256, (g, w, h) => {
    g.fillStyle = '#f5f4f2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8c3bb';
    g.lineWidth = 5;
    const step = 32;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        g.beginPath();
        g.moveTo(x + step * 0.5, y);
        g.lineTo(x + step, y + step * 0.5);
        g.lineTo(x + step * 0.5, y + step);
        g.lineTo(x, y + step * 0.5);
        g.closePath();
        g.stroke();
      }
    }
  }, { repeatX: 2, repeatY: 2, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

function getScreenUiTex(THREE, mode = 'monitor') {
  return getTex(THREE, `screen_ui_${mode}`, 512, 288, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    if (mode === 'tv') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e3a5f');
      grad.addColorStop(1, '#312e81');
    } else {
      grad.addColorStop(0, '#172554');
      grad.addColorStop(0.5, '#0f766e');
      grad.addColorStop(1, '#1e293b');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Soft ambient orbs
    g.fillStyle = mode === 'tv' ? 'rgba(249,115,22,0.22)' : 'rgba(56,189,248,0.20)';
    g.beginPath();
    g.arc(w * 0.72, h * 0.35, 92, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = mode === 'tv' ? 'rgba(244,114,182,0.16)' : 'rgba(167,139,250,0.18)';
    g.beginPath();
    g.arc(w * 0.25, h * 0.68, 78, 0, Math.PI * 2);
    g.fill();
    if (mode !== 'tv') {
      g.fillStyle = 'rgba(15,23,42,0.45)';
      g.fillRect(36, 36, 170, 150);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(48, 52, 92, 8);
      g.fillRect(48, 72, 130, 6);
      g.fillRect(48, 88, 118, 6);
      g.fillStyle = 'rgba(15,23,42,0.65)';
      g.fillRect(0, h - 22, w, 22);
    }
  });
}

// -----------------------------------------------------------------------------
// HELPERS GEOMÉTRICOS
// -----------------------------------------------------------------------------
function addMesh(group, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) {
  const m = new geoMeshCtor(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = true;
  group.add(m);
  return m;
}
let geoMeshCtor = null;

function bindCtx(ctx) {
  geoMeshCtor = ctx.THREE.Mesh;
}

function mkEmissive(ctx, col, intensity = 1.6, rough = 0.28, metal = 0.04, tint = true, extra = {}) {
  const m = new ctx.THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: intensity,
    roughness: rough,
    metalness: metal,
    ...extra
  });
  if (tint) {
    m.userData.tintable = true;
    ctx.tintMats.push(m);
  }
  return m;
}

function mkMirrorMat(ctx) {
  return new ctx.THREE.MeshStandardMaterial({
    color: 0xe6edf4,
    metalness: 0.96,
    roughness: 0.06
  });
}

function mkGlassMat(THREE, col = 0xdce8f2, opacity = 0.34, rough = 0.08) {
  return new THREE.MeshStandardMaterial({
    color: col,
    transparent: true,
    opacity,
    roughness: rough,
    metalness: 0.1
  });
}

function addTube(ctx, pts, radius, segs, radSegs, mat) {
  const vectors = pts.map((p) => (p.isVector3 ? p : new ctx.THREE.Vector3(p[0], p[1], p[2])));
  const curve = new ctx.THREE.CatmullRomCurve3(vectors);
  const geo = new ctx.THREE.TubeGeometry(curve, segs, radius, radSegs, false);
  return addMesh(ctx.group, geo, mat);
}

function addLathe(ctx, pts, segs, mat, x = 0, y = 0, z = 0) {
  const vecs = pts.map(([r, py]) => new ctx.THREE.Vector2(Math.max(0.001, r), py));
  const geo = new ctx.THREE.LatheGeometry(vecs, segs);
  return addMesh(ctx.group, geo, mat, x, y, z);
}

function makeOrganicShape(THREE, w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw * 0.18, -hh);
  s.bezierCurveTo(hw * 0.68, -hh * 0.96, hw * 1.04, -hh * 0.42, hw * 0.86, hh * 0.08);
  s.bezierCurveTo(hw * 0.72, hh * 0.46, hw * 0.98, hh * 0.82, hw * 0.24, hh * 0.98);
  s.bezierCurveTo(-hw * 0.46, hh * 1.04, -hw * 0.98, hh * 0.62, -hw * 0.88, hh * 0.08);
  s.bezierCurveTo(-hw * 0.78, -hh * 0.36, -hw * 1.02, -hh * 0.88, -hw * 0.18, -hh);
  return s;
}

function makeArchShape(THREE, w, h) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const archR = hw;
  const springY = hh - archR;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, springY);
  s.absarc(0, springY, archR, 0, Math.PI, false);
  s.closePath();
  return s;
}

function makeHollowFrame(THREE, outerShape, insetRatio, depth) {
  const s = outerShape.clone();
  const pts = outerShape.getPoints(32);
  const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const hole = new THREE.Path();
  pts.forEach((p, i) => {
    const hx = cx + (p.x - cx) * insetRatio;
    const hy = cy + (p.y - cy) * insetRatio;
    if (i === 0) hole.moveTo(hx, hy);
    else hole.lineTo(hx, hy);
  });
  hole.closePath();
  s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 });
}

function addHexBox(ctx, radius, depth, wallT, cx, cy, zBack, mat) {
  const { THREE } = ctx;
  const outer = new THREE.Shape();
  const hole = new THREE.Path();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ox = Math.cos(a) * radius;
    const oy = Math.sin(a) * radius;
    const ix = Math.cos(a) * (radius - wallT);
    const iy = Math.sin(a) * (radius - wallT);
    if (i === 0) {
      outer.moveTo(ox, oy);
      hole.moveTo(ix, iy);
    } else {
      outer.lineTo(ox, oy);
      hole.lineTo(ix, iy);
    }
  }
  outer.closePath();
  hole.closePath();
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false });
  return addMesh(ctx.group, geo, mat, cx, cy, zBack);
}

function addBook(ctx, bw, bh, bd, x, y, z, coverCol, rx = 0, ry = 0, rz = 0) {
  const { THREE, group } = ctx;
  const coverMat = ctx.mkMat(coverCol, 0.78, 0.02);
  const pageMat = ctx.mkMat(0xf3ede1, 0.9, 0.0);
  const book = new THREE.Group();
  book.position.set(x, y, z);
  book.rotation.set(rx, ry, rz);
  addMesh(book, new THREE.BoxGeometry(bw, bh, bd), coverMat, 0, 0, 0);
  addMesh(book, new THREE.BoxGeometry(bw * 0.94, bh * 0.86, bd * 0.92), pageMat, bw * 0.02, 0, bd * 0.015);
  group.add(book);
  return book;
}

function makeLeafGeo(THREE, len, wid, curl = 0.03) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wid * 0.58, len * 0.28, wid * 0.42, len * 0.68);
  s.quadraticCurveTo(wid * 0.16, len * 0.92, 0, len);
  s.quadraticCurveTo(-wid * 0.16, len * 0.92, -wid * 0.42, len * 0.68);
  s.quadraticCurveTo(-wid * 0.58, len * 0.28, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const t = py / Math.max(0.001, len);
    const droop = -curl * t * t;
    const cup = Math.abs(px) * 0.16;
    pos.setZ(i, droop + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

function addPampasStem(ctx, bx, by, bz, tx, ty, tz, plumeLen, plumeRad, stemMat, plumeMat) {
  addTube(ctx, [
    [bx, by, bz],
    [(bx + tx) * 0.5, by + (ty - by) * 0.55, (bz + tz) * 0.5],
    [tx, ty, tz]
  ], 0.0035, 10, 5, stemMat);
  const dirX = tx - bx;
  const dirZ = tz - bz;
  const tiltX = Math.atan2(dirZ, Math.max(0.15, ty - by)) * 0.35;
  const tiltZ = -Math.atan2(dirX, Math.max(0.15, ty - by)) * 0.35;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const s = Math.sin(t * Math.PI * 0.85 + 0.25);
    ctx.addSphere(
      plumeRad * (0.45 + s * 0.65),
      8,
      tx + Math.sin(tiltZ) * -plumeLen * t * 0.4,
      ty - plumeLen * 0.22 + t * plumeLen,
      tz + Math.sin(tiltX) * plumeLen * t * 0.4,
      plumeMat,
      0.85,
      1.6,
      0.85
    );
  }
}

// =============================================================================
// BUILDER 1: buildWallArtOrMirror (Seção G - 32 itens)
// =============================================================================
function buildWallArtOrMirror(ctx, recipe) {
  bindCtx(ctx);
  const { THREE, group, w, d, h, colorHex, mats } = ctx;
  const v = recipe.variant;
  const mirrorMat = mkMirrorMat(ctx);
  const mainWood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.68, metalness: 0.04 });

  if (v === 'mirror_organic_lg' || v === 'mirror_organic_led') {
    const hasLed = v === 'mirror_organic_led';
    const outer = makeOrganicShape(THREE, w, h);
    const frameDepth = hasLed ? 0.022 : Math.min(d * 0.72, 0.026);
    const zBack = hasLed ? d * 0.36 : 0.002;
    if (hasLed) {
      const haloMat = mkEmissive(ctx, colorHex, 1.55, 0.4, 0.02, true);
      const haloGeo = new THREE.ExtrudeGeometry(outer, { depth: 0.012, bevelEnabled: false, curveSegments: 24 });
      addMesh(group, haloGeo, haloMat, 0, 0, 0.002, 0, 0, 0, false).scale.set(1.02, 1.015, 1);
      ctx.addPointLight(colorHex, 0.75, 2.2, 2, 0, 0, d + 0.16);
    }
    const frameMat = hasLed ? ctx.mkMat(0xd4af37, 0.32, 0.85) : mainWood;
    const frameGeo = new THREE.ExtrudeGeometry(outer, { depth: frameDepth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 24 });
    addMesh(group, frameGeo, frameMat, 0, 0, zBack);
    const innerGeo = new THREE.ShapeGeometry(outer, 28);
    const glass = addMesh(group, innerGeo, mirrorMat, 0, 0, zBack + frameDepth + 0.005);
    glass.scale.set(0.92, 0.935, 1);
    return;
  }

  if (v === 'mirror_arch_lean') {
    // floor placement: bottom at y = 0, top at y = h, centered in X/Z
    const frameMat = ctx.mkMat(colorHex, 0.38, 0.72, true);
    const tilt = -0.095;
    const mh = h * 0.985;
    const mw = w * 0.98;
    const shape = makeArchShape(THREE, mw, mh);
    const mirGroup = new THREE.Group();
    mirGroup.position.set(0, mh * 0.5 + 0.006, d * 0.12);
    mirGroup.rotation.x = tilt;
    const frameGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 24 });
    addMesh(mirGroup, frameGeo, frameMat, 0, 0, -0.014);
    const glassGeo = new THREE.ShapeGeometry(shape, 24);
    const glass = addMesh(mirGroup, glassGeo, mirrorMat, 0, 0, 0.019);
    glass.scale.set(0.92, 0.955, 1);
    group.add(mirGroup);
    // Rear kickstand easel legs (bottom sits flush at y = 0)
    const legH = h * 0.52;
    [-w * 0.28, w * 0.28].forEach((lx) => {
      addTube(ctx, [[lx, h * 0.44, -0.02], [lx, 0.008, -d * 0.42]], 0.009, 6, 8, mats.darkMetal);
    });
    ctx.addBox(w * 0.56, 0.012, 0.012, 0, legH * 0.3, -d * 0.32, mats.darkMetal);
    return;
  }

  if (v === 'mirror_grid_ind') {
    const frameMat = ctx.mkMat(colorHex, 0.35, 0.78, true);
    ctx.addBox(w - 0.01, h - 0.01, 0.01, 0, 0, 0.006, mirrorMat);
    const barT = 0.022;
    const barD = Math.min(d, 0.036);
    // Outer frame
    ctx.addBox(w, barT, barD, 0, h * 0.5 - barT * 0.5, barD * 0.5, frameMat);
    ctx.addBox(w, barT, barD, 0, -h * 0.5 + barT * 0.5, barD * 0.5, frameMat);
    ctx.addBox(barT, h, barD, -w * 0.5 + barT * 0.5, 0, barD * 0.5, frameMat);
    ctx.addBox(barT, h, barD, w * 0.5 - barT * 0.5, 0, barD * 0.5, frameMat);
    // 2 cols x 3 rows inner grid
    ctx.addBox(0.016, h - barT * 2, barD * 0.85, 0, 0, barD * 0.45, frameMat);
    [-h / 6, h / 6].forEach((gy) => {
      ctx.addBox(w - barT * 2, 0.016, barD * 0.85, 0, gy, barD * 0.45, frameMat);
    });
    return;
  }

  if (v === 'mirror_arch_wall') {
    const frameMat = ctx.mkMat(colorHex, 0.28, 0.85, true);
    const outer = makeArchShape(THREE, w, h);
    const frameGeo = new THREE.ExtrudeGeometry(outer, { depth: Math.min(d, 0.028), bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 28 });
    addMesh(group, frameGeo, frameMat, 0, 0, 0.002);
    const innerGeo = new THREE.ShapeGeometry(outer, 28);
    const glass = addMesh(group, innerGeo, mirrorMat, 0, 0, Math.min(d, 0.028) + 0.006);
    glass.scale.set(0.92, 0.94, 1);
    return;
  }

  if (v === 'panel_slatted_wood') {
    const backMat = ctx.mkMat(0x23201e, 0.92, 0.02);
    ctx.addBox(w, h, d * 0.34, 0, 0, d * 0.17, backMat);
    const count = 16;
    const slatW = (w * 0.96) / count * 0.66;
    const step = (w * 0.96) / (count - 1);
    const slatD = d * 0.62;
    for (let i = 0; i < count; i++) {
      const x = -w * 0.48 + i * step;
      ctx.addRoundedBox(slatW, h - 0.004, slatD, 0.004, 2, x, 0, d * 0.34 + slatD * 0.5, mainWood);
    }
    return;
  }

  if (v === 'pegboard_office_blk' || v === 'pegboard_wood_kit') {
    const isOffice = v === 'pegboard_office_blk';
    const boardTex = getPegboardTex(THREE, isOffice ? '#1e293b' : '#c8a97e', isOffice ? '#090d14' : '#7b5b36');
    const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: isOffice ? 0.52 : 0.76, metalness: isOffice ? 0.35 : 0.04, color: colorHex });
    boardMat.userData.tintable = true;
    ctx.tintMats.push(boardMat);
    ctx.addRoundedBox(w, h, 0.018, 0.008, 2, 0, 0, 0.012, boardMat);
    const accent = isOffice ? mats.darkMetal : mainWood;
    // 2 small shelves
    ctx.addBox(w * 0.38, 0.014, d - 0.02, -w * 0.22, -h * 0.16, 0.02 + (d - 0.02) * 0.5, accent);
    ctx.addBox(w * 0.32, 0.014, d * 0.78, w * 0.24, h * 0.14, 0.02 + d * 0.39, accent);
    // Hooks
    for (let i = 0; i < 4; i++) {
      const hx = -w * 0.34 + i * (w * 0.14);
      ctx.addCyl(0.005, 0.005, d * 0.45, 8, hx, h * 0.28, 0.02 + d * 0.22, mats.chromeMat, Math.PI * 0.5);
    }
    if (isOffice) {
      // Pen cup & pens
      ctx.addCyl(0.028, 0.025, 0.08, 12, -w * 0.22, -h * 0.16 + 0.047, 0.06, ctx.mkMat(0xf4f4f5, 0.55, 0.05));
      [-0.008, 0.008, 0.0].forEach((px, idx) => {
        ctx.addCyl(0.003, 0.003, 0.09, 6, -w * 0.22 + px, -h * 0.16 + 0.09, 0.06 + (idx - 1) * 0.006, ctx.mkMat([0x3b82f6, 0xef4444, 0x1e293b][idx], 0.4, 0.1), 0, 0, (idx - 1) * 0.18);
      });
      // Mini notebook on upper shelf
      addBook(ctx, 0.11, 0.13, 0.02, w * 0.24, h * 0.14 + 0.072, 0.055, 0xd4a373);
    } else {
      // Kitchen mini jars & hanging wooden spoon
      [-0.05, 0.04].forEach((jx, idx) => {
        ctx.addCyl(0.024, 0.024, 0.075, 12, w * 0.24 + jx, h * 0.14 + 0.045, 0.062, mkGlassMat(THREE, 0xe8f1f5, 0.45));
        ctx.addCyl(0.025, 0.025, 0.015, 12, w * 0.24 + jx, h * 0.14 + 0.088, 0.062, ctx.mkMat(idx === 0 ? 0x8b5e3c : 0xc8a97e, 0.72, 0.02));
      });
      ctx.addCyl(0.006, 0.004, 0.20, 8, -w * 0.20, h * 0.16, 0.042, mats.warmWood);
      ctx.addSphere(0.022, 10, -w * 0.20, h * 0.05, 0.042, mats.warmWood, 0.9, 1.35, 0.3);
      ctx.addBox(0.18, 0.12, 0.06, -w * 0.22, -h * 0.10, 0.05, mats.warmWood);
    }
    return;
  }

  if (v === 'shelf_hex_trio') {
    const r = Math.min(w * 0.195, h * 0.31);
    const dep = Math.min(d, 0.15);
    const wt = 0.014;
    const dx = r * 1.54;
    const dy = r * 0.88;
    addHexBox(ctx, r, dep, wt, -dx, -dy * 0.35, 0.002, mainWood);
    addHexBox(ctx, r, dep, wt, 0, dy * 0.52, 0.002, mainWood);
    addHexBox(ctx, r, dep, wt, dx, -dy * 0.35, 0.002, mainWood);
    // Tiny succulent inside top hex
    ctx.addCyl(0.032, 0.024, 0.05, 12, 0, dy * 0.52 - r * 0.62, dep * 0.5, mats.whiteMat);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.addSphere(0.016, 8, Math.cos(a) * 0.016, dy * 0.52 - r * 0.62 + 0.035, dep * 0.5 + Math.sin(a) * 0.016, mats.leafMat1, 1, 0.6, 1.6);
    }
    return;
  }

  if (v === 'shelf_box_niche') {
    const t = 0.022;
    ctx.addBox(w, t, d, 0, h * 0.5 - t * 0.5, d * 0.5, mainWood);
    ctx.addBox(w, t, d, 0, -h * 0.5 + t * 0.5, d * 0.5, mainWood);
    ctx.addBox(t, h - t * 2, d, -w * 0.5 + t * 0.5, 0, d * 0.5, mainWood);
    ctx.addBox(t, h - t * 2, d, w * 0.5 - t * 0.5, 0, d * 0.5, mainWood);
    // 2 leaning books
    addBook(ctx, 0.032, h * 0.66, d * 0.72, -w * 0.28, -h * 0.5 + t + h * 0.33, d * 0.48, 0x6b8ea6, 0, 0, -0.05);
    addBook(ctx, 0.03, h * 0.58, d * 0.70, -w * 0.18, -h * 0.5 + t + h * 0.29, d * 0.48, 0xc87d55, 0, 0, -0.22);
    return;
  }

  if (v === 'shelf_floating_140') {
    ctx.addRoundedBox(w, h, d, 0.008, 2, 0, 0, d * 0.5, mainWood);
    return;
  }

  if (v === 'shelf_picture_ledge') {
    ctx.addBox(w, 0.016, d, 0, -h * 0.5 + 0.008, d * 0.5, mainWood);
    ctx.addBox(w, h * 0.45, 0.014, 0, -h * 0.5 + h * 0.225, d - 0.007, mainWood);
    ctx.addBox(w, h, 0.014, 0, 0, 0.007, mainWood);
    // 2 small propped frames
    const f1 = new THREE.Group();
    f1.position.set(-w * 0.22, 0.08, d * 0.45);
    f1.rotation.x = -0.14;
    addMesh(f1, new THREE.BoxGeometry(0.18, 0.24, 0.014), mats.darkMetal);
    addMesh(f1, new THREE.BoxGeometry(0.15, 0.21, 0.004), new THREE.MeshStandardMaterial({ map: getArtAbstractTex(THREE), roughness: 0.75 }), 0, 0, 0.008);
    group.add(f1);
    const f2 = new THREE.Group();
    f2.position.set(w * 0.20, 0.065, d * 0.45);
    f2.rotation.x = -0.14;
    addMesh(f2, new THREE.BoxGeometry(0.16, 0.20, 0.014), mats.warmWood);
    addMesh(f2, new THREE.BoxGeometry(0.13, 0.17, 0.004), new THREE.MeshStandardMaterial({ map: getBotanicalTex(THREE, 'left'), roughness: 0.8 }), 0, 0, 0.008);
    group.add(f2);
    return;
  }

  if (v === 'shelf_corner_l') {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5, 0);
    s.lineTo(w * 0.5, 0);
    s.lineTo(w * 0.5, d * 0.34);
    s.quadraticCurveTo(w * 0.06, d * 0.52, -w * 0.5, d);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: h * 0.42, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
    addMesh(group, geo, mainWood, 0, h * 0.12, 0, Math.PI * 0.5);
    // Discreet metal pin brackets
    ctx.addBox(0.025, h * 0.42, d * 0.25, -w * 0.28, -h * 0.22, d * 0.125, mats.darkMetal);
    ctx.addBox(0.025, h * 0.42, d * 0.25, w * 0.28, -h * 0.22, d * 0.125, mats.darkMetal);
    return;
  }

  if (v === 'hook_rail_wood_5') {
    ctx.addRoundedBox(w, h * 0.72, 0.022, 0.006, 2, 0, 0, 0.011, mainWood);
    for (let i = 0; i < 5; i++) {
      const px = -w * 0.38 + i * (w * 0.19);
      ctx.addCyl(0.011, 0.012, d * 0.78, 10, px, 0.005, 0.02 + d * 0.36, mats.warmWood, Math.PI * 0.40);
    }
    return;
  }

  if (v === 'hook_rail_metal_6') {
    const mMat = ctx.mkMat(colorHex, 0.35, 0.8, true);
    ctx.addRoundedBox(w, h * 0.46, 0.012, 0.004, 2, 0, 0, 0.006, mMat);
    for (let i = 0; i < 6; i++) {
      const px = -w * 0.40 + i * (w * 0.16);
      ctx.addCyl(0.005, 0.005, d * 0.75, 8, px, -0.006, 0.012 + d * 0.34, mMat, Math.PI * 0.48);
      ctx.addSphere(0.013, 10, px, -0.008, d - 0.012, mMat);
    }
    return;
  }

  if (v === 'art_abstract_lg' || v === 'art_poster_music') {
    const isPoster = v === 'art_poster_music';
    const frameMat = ctx.mkMat(colorHex, isPoster ? 0.42 : 0.65, isPoster ? 0.3 : 0.04, true);
    const tex = isPoster ? getPosterMusicTex(THREE) : getArtAbstractTex(THREE);
    const artMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
    const fT = 0.024;
    ctx.addBox(w, fT, d, 0, h * 0.5 - fT * 0.5, d * 0.5, frameMat);
    ctx.addBox(w, fT, d, 0, -h * 0.5 + fT * 0.5, d * 0.5, frameMat);
    ctx.addBox(fT, h - fT * 2, d, -w * 0.5 + fT * 0.5, 0, d * 0.5, frameMat);
    ctx.addBox(fT, h - fT * 2, d, w * 0.5 - fT * 0.5, 0, d * 0.5, frameMat);
    ctx.addBox(w - fT * 1.8, h - fT * 1.8, d * 0.42, 0, 0, d * 0.25, artMat);
    return;
  }

  if (v === 'art_botanical_diptych') {
    const gap = 0.05;
    const pw = (w - gap) * 0.5;
    const frameMat = ctx.mkMat(colorHex, 0.68, 0.04, true);
    ['left', 'right'].forEach((side, idx) => {
      const cx = idx === 0 ? -(pw + gap) * 0.5 : (pw + gap) * 0.5;
      const fT = 0.018;
      ctx.addBox(pw, fT, d, cx, h * 0.5 - fT * 0.5, d * 0.5, frameMat);
      ctx.addBox(pw, fT, d, cx, -h * 0.5 + fT * 0.5, d * 0.5, frameMat);
      ctx.addBox(fT, h - fT * 2, d, cx - pw * 0.5 + fT * 0.5, 0, d * 0.5, frameMat);
      ctx.addBox(fT, h - fT * 2, d, cx + pw * 0.5 - fT * 0.5, 0, d * 0.5, frameMat);
      const artMat = new THREE.MeshStandardMaterial({ map: getBotanicalTex(THREE, side), roughness: 0.85, metalness: 0.0 });
      ctx.addBox(pw - fT * 1.8, h - fT * 1.8, d * 0.4, cx, 0, d * 0.22, artMat);
    });
    return;
  }

  if (v === 'art_map_wood') {
    const wood = mainWood;
    const darkWood = ctx.mkMat(0x7c5733, 0.78, 0.02);
    const makePoly = (pts, cx, cy, mat, dep = d * 0.78) => {
      const s = new THREE.Shape();
      pts.forEach(([px, py], i) => (i === 0 ? s.moveTo(px * w, py * h) : s.lineTo(px * w, py * h)));
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
      addMesh(group, geo, mat, cx, cy, 0.003);
    };
    // North America
    makePoly([[-0.44, 0.36], [-0.20, 0.42], [-0.14, 0.22], [-0.26, 0.06], [-0.32, 0.02], [-0.42, 0.16]], 0, 0, wood);
    // South America
    makePoly([[-0.25, -0.02], [-0.14, -0.08], [-0.16, -0.34], [-0.24, -0.44], [-0.28, -0.22]], 0, 0, darkWood);
    // Europe + Asia
    makePoly([[-0.06, 0.38], [0.16, 0.42], [0.42, 0.32], [0.38, 0.08], [0.22, 0.04], [0.10, 0.14], [-0.04, 0.18]], 0, 0, wood);
    // Africa
    makePoly([[-0.03, 0.10], [0.12, 0.08], [0.14, -0.18], [0.04, -0.34], [-0.05, -0.12]], 0, 0, darkWood);
    // Australia
    makePoly([[0.28, -0.18], [0.42, -0.16], [0.44, -0.34], [0.30, -0.34]], 0, 0, wood);
    return;
  }

  if (v === 'art_polaroid_grid') {
    const wireMat = ctx.mkMat(colorHex, 0.38, 0.78, true);
    const cols = 7;
    const rows = 5;
    for (let i = 0; i <= cols; i++) {
      const gx = -w * 0.5 + (i / cols) * w;
      ctx.addBox(0.006, h, 0.006, gx, 0, 0.005, wireMat);
    }
    for (let j = 0; j <= rows; j++) {
      const gy = -h * 0.5 + (j / rows) * h;
      ctx.addBox(w, 0.006, 0.006, 0, gy, 0.005, wireMat);
    }
    const coords = [
      [-w * 0.30, h * 0.19, -0.07],
      [0, h * 0.21, 0.05],
      [w * 0.30, h * 0.18, -0.04],
      [-w * 0.29, -h * 0.19, 0.06],
      [0.01, -h * 0.18, -0.05],
      [w * 0.30, -h * 0.20, 0.07]
    ];
    coords.forEach(([px, py, rot], idx) => {
      const pm = new THREE.MeshStandardMaterial({ map: getPolaroidTex(THREE, idx), roughness: 0.65 });
      ctx.addBox(0.145, 0.17, 0.004, px, py, 0.012, pm, 0, 0, rot);
      ctx.addBox(0.014, 0.024, 0.01, px, py + 0.085, 0.014, mats.warmWood, 0, 0, rot);
    });
    return;
  }

  if (v === 'art_canvas_terracotta') {
    const { color, bump } = getTerracottaArchTex(THREE);
    const mat = new THREE.MeshStandardMaterial({ map: color, bumpMap: bump, bumpScale: 0.014, roughness: 0.92, metalness: 0.0, color: colorHex });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addRoundedBox(w, h, d, 0.008, 2, 0, 0, d * 0.5, mat);
    return;
  }

  if (v === 'board_cork_memo') {
    const fT = 0.024;
    ctx.addBox(w, fT, d, 0, h * 0.5 - fT * 0.5, d * 0.5, mainWood);
    ctx.addBox(w, fT, d, 0, -h * 0.5 + fT * 0.5, d * 0.5, mainWood);
    ctx.addBox(fT, h - fT * 2, d, -w * 0.5 + fT * 0.5, 0, d * 0.5, mainWood);
    ctx.addBox(fT, h - fT * 2, d, w * 0.5 - fT * 0.5, 0, d * 0.5, mainWood);
    const corkMat = new THREE.MeshStandardMaterial({ map: getCorkTex(THREE), roughness: 0.95 });
    ctx.addBox(w - fT * 1.9, h - fT * 1.9, d * 0.5, 0, 0, d * 0.28, corkMat);
    // 3 colored notes + pins
    [
      [-w * 0.22, h * 0.12, 0xfef08a, 0.06, 0xef4444],
      [w * 0.06, h * 0.04, 0xbfdbfe, -0.08, 0x2563eb],
      [w * 0.24, -h * 0.10, 0xfecdd3, 0.04, 0xf59e0b]
    ].forEach(([nx, ny, col, rot, pinCol]) => {
      ctx.addBox(0.11, 0.12, 0.003, nx, ny, d * 0.58, ctx.mkMat(col, 0.85, 0.0), 0, 0, rot);
      ctx.addSphere(0.008, 8, nx, ny + 0.048, d * 0.65, ctx.mkMat(pinCol, 0.35, 0.2));
    });
    return;
  }

  if (v === 'board_white_mag') {
    const fMat = ctx.mkMat(colorHex, 0.32, 0.72, true);
    const fT = 0.018;
    ctx.addBox(w, fT, 0.02, 0, h * 0.5 - fT * 0.5, 0.01, fMat);
    ctx.addBox(w, fT, 0.02, 0, -h * 0.5 + fT * 0.5, 0.01, fMat);
    ctx.addBox(fT, h - fT * 2, 0.02, -w * 0.5 + fT * 0.5, 0, 0.01, fMat);
    ctx.addBox(fT, h - fT * 2, 0.02, w * 0.5 - fT * 0.5, 0, 0.01, fMat);
    ctx.addBox(w - fT * 1.9, h - fT * 1.9, 0.012, 0, 0, 0.008, ctx.mkMat(0xf8fafc, 0.22, 0.05));
    // Pen tray + eraser + markers
    ctx.addBox(w * 0.42, 0.012, d - 0.012, 0, -h * 0.5 + 0.006, 0.012 + (d - 0.012) * 0.5, fMat);
    ctx.addBox(0.09, 0.022, 0.026, -0.09, -h * 0.5 + 0.022, 0.032, ctx.mkMat(0x334155, 0.7, 0.05));
    ctx.addCyl(0.006, 0.006, 0.11, 8, 0.06, -h * 0.5 + 0.018, 0.032, ctx.mkMat(0xef4444, 0.4, 0.05), 0, 0, Math.PI * 0.5);
    return;
  }

  if (v === 'board_chalk_menu') {
    const fT = 0.026;
    const fMat = ctx.mkMat(0x8b5e3c, 0.78, 0.02);
    ctx.addBox(w, fT, d, 0, h * 0.5 - fT * 0.5, d * 0.5, fMat);
    ctx.addBox(w, fT, d, 0, -h * 0.5 + fT * 0.5, d * 0.5, fMat);
    ctx.addBox(fT, h - fT * 2, d, -w * 0.5 + fT * 0.5, 0, d * 0.5, fMat);
    ctx.addBox(fT, h - fT * 2, d, w * 0.5 - fT * 0.5, 0, d * 0.5, fMat);
    const chalkMat = new THREE.MeshStandardMaterial({ map: getChalkMenuTex(THREE), roughness: 0.94, metalness: 0.0 });
    ctx.addBox(w - fT * 1.9, h - fT * 1.9, d * 0.45, 0, 0, d * 0.25, chalkMat);
    return;
  }

  if (v === 'spice_rack_wall_wire') {
    const wire = ctx.mkMat(colorHex, 0.35, 0.82, true);
    [-w * 0.48, w * 0.48].forEach((sx) => {
      ctx.addBox(0.012, h, 0.012, sx, 0, 0.008, wire);
    });
    [-h * 0.36, h * 0.14].forEach((ry) => {
      ctx.addBox(w, 0.008, d - 0.012, 0, ry, d * 0.5, wire);
      // Front rail
      ctx.addBox(w, 0.008, 0.008, 0, ry + 0.042, d - 0.006, wire);
      [-w * 0.48, w * 0.48].forEach((sx) => {
        ctx.addBox(0.008, 0.008, d - 0.012, sx, ry + 0.042, d * 0.5, wire);
      });
      // Spice jars
      const spiceCols = [0xc87d55, 0x7c9a68, 0xd4a34c, 0x8d5533];
      for (let i = 0; i < 4; i++) {
        const jx = -w * 0.33 + i * (w * 0.22);
        ctx.addCyl(0.025, 0.025, 0.088, 12, jx, ry + 0.048, d * 0.52, ctx.mkMat(spiceCols[i], 0.55, 0.05));
        ctx.addCyl(0.026, 0.026, 0.018, 12, jx, ry + 0.098, d * 0.52, mats.darkMetal);
      }
    });
    return;
  }

  if (v === 'macrame_wall_lg') {
    const tex = getMacrameTex(THREE);
    const macMat = new THREE.MeshStandardMaterial({ map: tex, color: colorHex, roughness: 0.96, metalness: 0.0 });
    macMat.userData.tintable = true;
    ctx.tintMats.push(macMat);
    // Hanging string
    addTube(ctx, [[-w * 0.36, h * 0.36, 0.024], [0, h * 0.49, 0.018], [w * 0.36, h * 0.36, 0.024]], 0.004, 10, 6, macMat);
    // Wood dowel
    ctx.addCyl(0.014, 0.014, w, 12, 0, h * 0.36, 0.028, mats.warmWood, 0, 0, Math.PI * 0.5);
    // Woven V-panel
    const s = new THREE.Shape();
    s.moveTo(-w * 0.42, h * 0.35);
    s.lineTo(w * 0.42, h * 0.35);
    s.lineTo(w * 0.40, -h * 0.02);
    s.lineTo(0, -h * 0.30);
    s.lineTo(-w * 0.40, -h * 0.02);
    s.closePath();
    const panelGeo = new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false });
    addMesh(group, panelGeo, macMat, 0, 0, 0.018);
    // Vertical V-shaped fringe tassels
    const strands = 19;
    for (let i = 0; i < strands; i++) {
      const t = (i / (strands - 1)) * 2 - 1;
      const sx = t * w * 0.40;
      const topY = -h * 0.02 - (1 - Math.abs(t)) * h * 0.24;
      const botY = -h * 0.26 - (1 - Math.abs(t)) * h * 0.22;
      const len = Math.max(0.08, topY - botY);
      ctx.addCyl(0.006, 0.0045, len, 6, sx, (topY + botY) * 0.5, 0.028, macMat);
    }
    return;
  }

  if (v === 'vinyl_shelf_wall') {
    const shelfMat = ctx.mkMat(colorHex, 0.4, 0.72, true);
    ctx.addBox(w, 0.014, d, 0, -h * 0.5 + 0.007, d * 0.5, shelfMat);
    ctx.addBox(w, 0.028, 0.012, 0, -h * 0.5 + 0.02, d - 0.006, shelfMat);
    ctx.addBox(w, 0.048, 0.012, 0, -h * 0.5 + 0.024, 0.006, shelfMat);
    // 2 vinyl sleeves
    const sz = Math.min(h * 0.88, 0.31);
    const c1 = new THREE.MeshStandardMaterial({ map: getVinylCoverTex(THREE, 0), roughness: 0.65 });
    const c2 = new THREE.MeshStandardMaterial({ map: getVinylCoverTex(THREE, 1), roughness: 0.65 });
    ctx.addBox(sz, sz, 0.008, -w * 0.24, -h * 0.5 + 0.014 + sz * 0.5, d * 0.46, c1, -0.10);
    ctx.addBox(sz, sz, 0.008, w * 0.16, -h * 0.5 + 0.014 + sz * 0.5, d * 0.46, c2, -0.10);
    // Vinyl record peeking out of second sleeve
    ctx.addCyl(sz * 0.46, sz * 0.46, 0.004, 28, w * 0.30, -h * 0.5 + 0.014 + sz * 0.5, d * 0.38, ctx.mkMat(0x111827, 0.26, 0.35), Math.PI * 0.5 - 0.10);
    ctx.addCyl(sz * 0.15, sz * 0.15, 0.006, 20, w * 0.30, -h * 0.5 + 0.014 + sz * 0.5, d * 0.38, ctx.mkMat(0xe76f51, 0.5, 0.05), Math.PI * 0.5 - 0.10);
    return;
  }

  if (v === 'curtain_blackout_win' || v === 'curtain_rod_double') {
    const isDouble = v === 'curtain_rod_double';
    const fabric = ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.9, metalness: 0.0 });
    const rodY = h * 0.5 - 0.05;
    // Rod(s) & brackets
    ctx.addCyl(0.012, 0.012, w, 12, 0, rodY, d * 0.68, mats.darkMetal, 0, 0, Math.PI * 0.5);
    [-w * 0.46, w * 0.46].forEach((bx) => {
      ctx.addBox(0.018, 0.04, d * 0.72, bx, rodY, d * 0.36, mats.darkMetal);
      ctx.addSphere(0.02, 10, bx + Math.sign(bx) * 0.05, rodY, d * 0.68, mats.darkMetal);
    });
    if (isDouble) {
      ctx.addCyl(0.009, 0.009, w * 0.96, 10, 0, rodY - 0.01, d * 0.30, mats.chromeMat, 0, 0, Math.PI * 0.5);
      // Translucent voile center sheet
      const voilMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, transparent: true, opacity: 0.52, roughness: 0.95 });
      const vPleats = 10;
      for (let i = 0; i < vPleats; i++) {
        const px = -w * 0.34 + (i / (vPleats - 1)) * w * 0.68;
        ctx.addCyl(0.024, 0.028, h - 0.07, 10, px, -0.025, d * 0.30 + (i % 2) * 0.012, voilMat);
      }
    }
    // Side pleated panels
    const panelW = isDouble ? w * 0.24 : w * 0.30;
    const pleatCount = 6;
    [-1, 1].forEach((side) => {
      const startX = side * (w * 0.46 - panelW * 0.5);
      for (let i = 0; i < pleatCount; i++) {
        const px = startX - panelW * 0.5 + (i / (pleatCount - 1)) * panelW;
        const pz = d * 0.68 + (i % 2 === 0 ? 0.018 : -0.014);
        ctx.addCyl(0.032, 0.038, h - 0.06, 10, px, -0.025, pz, fabric);
        // Grommet ring
        ctx.addTorus(0.018, 0.004, 6, 12, px, rodY, d * 0.68, mats.darkMetal, 0, Math.PI * 0.5);
      }
    });
    return;
  }

  if (v === 'blind_roller_win') {
    const shadeMat = ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.88, metalness: 0.0 });
    // Top roller cassette
    ctx.addCyl(0.032, 0.032, w, 16, 0, h * 0.5 - 0.036, d * 0.5, shadeMat, 0, 0, Math.PI * 0.5);
    [-w * 0.49, w * 0.49].forEach((bx) => {
      ctx.addBox(0.016, 0.068, d * 0.9, bx, h * 0.5 - 0.036, d * 0.45, mats.whiteMat);
    });
    // Flat panel
    ctx.addBox(w - 0.04, h - 0.08, 0.008, 0, -0.01, d * 0.56, shadeMat);
    // Weighted bottom bar
    ctx.addBox(w - 0.03, 0.026, 0.022, 0, -h * 0.5 + 0.018, d * 0.56, mats.whiteMat);
    // Bead chain cord
    ctx.addCyl(0.003, 0.003, h * 0.55, 6, w * 0.48, h * 0.16, d * 0.56, mats.chromeMat);
    return;
  }

  if (v === 'pennant_flag_decor') {
    const flagMat = ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.92, metalness: 0.0 });
    addTube(ctx, [[-w * 0.40, h * 0.34, 0.012], [0, h * 0.48, 0.006], [w * 0.40, h * 0.34, 0.012]], 0.0025, 10, 6, mats.warmWood);
    ctx.addCyl(0.007, 0.007, w, 10, 0, h * 0.34, 0.012, mats.warmWood, 0, 0, Math.PI * 0.5);
    const s = new THREE.Shape();
    s.moveTo(-w * 0.44, h * 0.33);
    s.lineTo(w * 0.44, h * 0.33);
    s.lineTo(w * 0.44, -h * 0.24);
    s.lineTo(0, -h * 0.49);
    s.lineTo(-w * 0.44, -h * 0.24);
    s.closePath();
    addMesh(group, new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false }), flagMat, 0, 0, 0.008);
    // Decorative stitch border line
    ctx.addBox(w * 0.62, 0.014, 0.006, 0, h * 0.06, 0.012, mats.whiteMat);
    return;
  }

  // fallback tv_wall_50_arm if called directly
  buildTechUnit(ctx, { variant: 'tv_wall_arm' });
}

// =============================================================================
// BUILDER 2: buildRugOrTextile (Seção H - 28 itens)
// =============================================================================
function buildRugOrTextile(ctx, recipe) {
  bindCtx(ctx);
  const { THREE, group, w, d, h, colorHex, mats } = ctx;
  const v = recipe.variant;

  if (v === 'rug_shaggy_200') {
    const bump = getShaggyBumpTex(THREE);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, bumpMap: bump, bumpScale: 0.025, roughness: 0.98, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addRoundedBox(w, h, d, 0.012, 3, 0, h * 0.5, 0, mat);
    return;
  }

  if (v === 'rug_geo_scandi') {
    const mat = new THREE.MeshStandardMaterial({ map: getRugGeoScandiTex(THREE), color: colorHex, roughness: 0.96, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addRoundedBox(w * 0.94, h, d, 0.004, 2, 0, h * 0.5, 0, mat);
    // End fringes
    const fringeMat = ctx.mkMat(0xeae3d5, 0.98, 0.0);
    const count = 24;
    [-w * 0.485, w * 0.485].forEach((fx) => {
      for (let i = 0; i < count; i++) {
        const fz = -d * 0.46 + (i / (count - 1)) * d * 0.92;
        ctx.addCyl(0.004, 0.004, 0.055, 5, fx, 0.004, fz, fringeMat, 0, 0, Math.PI * 0.5);
      }
    });
    return;
  }

  if (v === 'rug_sisal_natural') {
    const mat = new THREE.MeshStandardMaterial({ map: getRugSisalTex(THREE), color: colorHex, roughness: 0.95, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addBox(w - 0.06, h, d - 0.06, 0, h * 0.5, 0, mat);
    const borderMat = ctx.mkMat(0x1f2428, 0.88, 0.02);
    const bt = 0.04;
    ctx.addBox(w, h * 1.05, bt, 0, h * 0.52, -d * 0.5 + bt * 0.5, borderMat);
    ctx.addBox(w, h * 1.05, bt, 0, h * 0.52, d * 0.5 - bt * 0.5, borderMat);
    ctx.addBox(bt, h * 1.05, d, -w * 0.5 + bt * 0.5, h * 0.52, 0, borderMat);
    ctx.addBox(bt, h * 1.05, d, w * 0.5 - bt * 0.5, h * 0.52, 0, borderMat);
    return;
  }

  if (v === 'rug_round_crochet') {
    const { color, bump } = getRugCrochetTex(THREE);
    const mat = new THREE.MeshStandardMaterial({ map: color, bumpMap: bump, bumpScale: 0.012, color: colorHex, roughness: 0.96, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addCyl(w * 0.5, w * 0.5, h, 40, 0, h * 0.5, 0, mat);
    return;
  }

  if (v === 'rug_kitchen_runner') {
    const mat = new THREE.MeshStandardMaterial({ map: getRugRunnerTex(THREE), color: colorHex, roughness: 0.82, metalness: 0.02 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addRoundedBox(w, h, d, 0.005, 2, 0, h * 0.5, 0, mat);
    return;
  }

  if (v === 'doormat_coir') {
    const mat = new THREE.MeshStandardMaterial({ map: getCoirTex(THREE), color: colorHex, roughness: 0.99, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addBox(w - 0.04, h, d - 0.04, 0, h * 0.5, 0, mat);
    const borderMat = ctx.mkMat(0x262626, 0.92, 0.0);
    ctx.addBox(w, h * 0.9, 0.025, 0, h * 0.45, -d * 0.5 + 0.0125, borderMat);
    ctx.addBox(w, h * 0.9, 0.025, 0, h * 0.45, d * 0.5 - 0.0125, borderMat);
    ctx.addBox(0.025, h * 0.9, d, -w * 0.5 + 0.0125, h * 0.45, 0, borderMat);
    ctx.addBox(0.025, h * 0.9, d, w * 0.5 - 0.0125, h * 0.45, 0, borderMat);
    return;
  }

  if (v === 'pillow_stack_3') {
    const p1 = ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.92 });
    const p2 = ctx.mkPbr('fabric', 0xe6dfd3, { roughness: 0.92 });
    const p3 = ctx.mkPbr('fabric', 0x6f8574, { roughness: 0.92 });
    ctx.addRoundedBox(w * 0.62, h * 0.88, 0.11, 0.045, 3, -w * 0.12, h * 0.44, -d * 0.16, p2, -0.18, 0.24);
    ctx.addRoundedBox(w * 0.56, h * 0.80, 0.10, 0.042, 3, w * 0.14, h * 0.40, 0.02, p1, -0.20, -0.28);
    ctx.addRoundedBox(w * 0.52, h * 0.62, 0.095, 0.038, 3, -0.02, h * 0.31, d * 0.22, p3, -0.26, 0.08);
    return;
  }

  if (v === 'throw_blanket_folded') {
    const bump = getKnitBumpTex(THREE);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, bumpMap: bump, bumpScale: 0.012, roughness: 0.96, metalness: 0.0 });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addRoundedBox(w * 0.94, h * 0.52, d * 0.92, 0.028, 3, 0, h * 0.26, 0, mat);
    ctx.addRoundedBox(w * 0.88, h * 0.48, d * 0.86, 0.026, 3, 0.008, h * 0.72, -0.006, mat, 0, 0.08);
    for (let i = 0; i < 6; i++) {
      ctx.addCyl(0.006, 0.005, 0.048, 6, -w * 0.49, 0.014, -d * 0.34 + i * (d * 0.135), mat, 0, 0, Math.PI * 0.5);
    }
    return;
  }

  if (v === 'basket_seagrass_lg' || v === 'basket_seagrass_md') {
    const isMd = v === 'basket_seagrass_md';
    const sgTex = getSeagrassTex(THREE);
    const mat = new THREE.MeshStandardMaterial({ map: sgTex, color: colorHex, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    const r = w * 0.46;
    const bodyH = h * 0.84;
    addLathe(ctx, [
      [0.01, 0],
      [r * 0.74, 0],
      [r, bodyH * 0.46],
      [r * 0.88, bodyH]
    ], 24, mat);
    if (isMd) {
      // Colored lower band
      const bandMat = ctx.mkMat(0x2f3b3a, 0.88, 0.0);
      addLathe(ctx, [
        [r * 0.745, 0.004],
        [r * 0.92, bodyH * 0.26],
        [r * 0.96, bodyH * 0.36]
      ], 24, bandMat);
    }
    // 2 arch rope handles
    [-r * 0.86, r * 0.86].forEach((hx) => {
      ctx.addTorus(r * 0.22, 0.014, 8, 16, hx, bodyH, 0, mat, 0, Math.PI * 0.5, 0, Math.PI);
    });
    return;
  }

  if (v === 'basket_fabric_bin') {
    const mat = ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.92 });
    const leather = ctx.mkMat(0x8b5e3c, 0.58, 0.05);
    ctx.addRoundedBox(w, h, d, 0.02, 3, 0, h * 0.5, 0, mat);
    // Dark inner recess illusion on top
    ctx.addRoundedBox(w * 0.88, 0.02, d * 0.86, 0.01, 2, 0, h - 0.006, 0, ctx.mkMat(0x3a3733, 0.95, 0.0));
    [-w * 0.5, w * 0.5].forEach((hx) => {
      ctx.addRoundedBox(0.014, 0.022, d * 0.38, 0.005, 2, hx + Math.sign(hx) * 0.006, h * 0.72, 0, leather);
    });
    return;
  }

  if (v === 'tray_mirror_perfume') {
    const rimMat = ctx.mkMat(colorHex, 0.25, 0.88, true);
    ctx.addRoundedBox(w, 0.018, d, 0.008, 2, 0, 0.009, 0, rimMat);
    ctx.addBox(w - 0.024, 0.004, d - 0.024, 0, 0.018, 0, mkMirrorMat(ctx));
    // 3 perfume bottles
    const bCols = [0xecdfc8, 0xd8c3c8, 0xdce8f2];
    [[-w * 0.26, 0.01, 0.028, 0.11], [0, -0.02, 0.032, 0.14], [w * 0.25, 0.02, 0.024, 0.095]].forEach(([bx, bz, br, bh], i) => {
      ctx.addRoundedBox(br * 1.9, bh * 0.72, br * 1.5, 0.006, 2, bx, 0.02 + bh * 0.36, bz, mkGlassMat(THREE, bCols[i], 0.58));
      ctx.addCyl(br * 0.35, br * 0.35, bh * 0.24, 12, bx, 0.02 + bh * 0.82, bz, rimMat);
    });
    return;
  }

  if (v === 'candles_scented_trio') {
    const lidMat = ctx.mkMat(0xb99062, 0.72, 0.02);
    const jarCols = [0x8b4513, 0xf4f1ea, 0x3b4d3e];
    [[-w * 0.30, 0.01, 0.034, 0.10], [0, -0.015, 0.038, 0.135], [w * 0.30, 0.015, 0.032, 0.088]].forEach(([cx, cz, cr, ch], i) => {
      const mat = i === 1 ? ctx.mkMat(colorHex, 0.6, 0.05, true) : mkGlassMat(THREE, jarCols[i], 0.62);
      ctx.addCyl(cr, cr * 0.96, ch, 18, cx, ch * 0.5, cz, mat);
      ctx.addCyl(cr * 0.98, cr * 0.98, 0.014, 18, cx, ch + 0.006, cz, lidMat);
      ctx.addCyl(cr * 0.84, cr * 0.84, 0.008, 16, cx, ch - 0.006, cz, ctx.mkMat(0xfef3c7, 0.82, 0.0));
    });
    return;
  }

  if (v === 'reed_diffuser') {
    const glassMat = mkGlassMat(THREE, 0xe8e2d8, 0.54);
    addLathe(ctx, [[0.001, 0], [w * 0.38, 0], [w * 0.44, h * 0.24], [w * 0.22, h * 0.42], [w * 0.16, h * 0.48]], 8, glassMat);
    ctx.addCyl(w * 0.18, w * 0.18, h * 0.09, 14, 0, h * 0.50, 0, mats.chromeMat);
    const reedMat = ctx.mkMat(0x523b24, 0.82, 0.02);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addTube(ctx, [[0, h * 0.38, 0], [Math.cos(a) * w * 0.38, h * 0.96, Math.sin(a) * w * 0.38]], 0.0028, 6, 5, reedMat);
    }
    return;
  }

  if (v === 'sculpture_knot') {
    const mat = ctx.mkMat(colorHex, 0.84, 0.02, true);
    const knotGeo = new THREE.TorusKnotGeometry(Math.min(w, h) * 0.26, Math.min(w, h) * 0.08, 72, 12, 2, 3);
    addMesh(group, knotGeo, mat, 0, h * 0.5, 0, 0.2, 0.4);
    return;
  }

  if (v === 'book_stack_decor') {
    const cols = [colorHex, '#475569', '#8aa693'];
    const bh = h / 3;
    addBook(ctx, w * 0.96, bh * 0.94, d * 0.94, 0, bh * 0.47, 0, cols[1], 0, -0.06);
    addBook(ctx, w * 0.88, bh * 0.94, d * 0.86, 0.008, bh * 1.44, -0.004, cols[0], 0, 0.08);
    addBook(ctx, w * 0.78, bh * 0.90, d * 0.78, -0.006, bh * 2.42, 0.004, cols[2], 0, -0.14);
    return;
  }

  if (v === 'photo_frame_duo') {
    const fMat = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.65 });
    const configs = [
      [-w * 0.23, h * 0.46, 0.14, 0.18, 0.10, getBotanicalTex(THREE, 'left')],
      [w * 0.24, h * 0.40, 0.12, 0.155, -0.12, getArtAbstractTex(THREE)]
    ];
    configs.forEach(([fx, fy, fw, fh, rotY, tex]) => {
      const fg = new THREE.Group();
      fg.position.set(fx, fy, 0.01);
      fg.rotation.set(-0.16, rotY, 0);
      addMesh(fg, new THREE.BoxGeometry(fw, fh, 0.014), fMat);
      addMesh(fg, new THREE.BoxGeometry(fw - 0.024, fh - 0.024, 0.004), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), 0, 0, 0.008);
      addMesh(fg, new THREE.BoxGeometry(0.022, fh * 0.58, 0.006), mats.darkMetal, 0, -fh * 0.14, -0.026, 0.44);
      group.add(fg);
    });
    return;
  }

  if (v === 'hourglass_glass') {
    const capMat = ctx.mkMat(colorHex, 0.62, 0.08, true);
    const glassMat = mkGlassMat(THREE, 0xeef5fa, 0.34);
    const sandMat = ctx.mkMat(0xd4b483, 0.92, 0.0);
    ctx.addCyl(w * 0.48, w * 0.48, 0.014, 20, 0, 0.007, 0, capMat);
    ctx.addCyl(w * 0.48, w * 0.48, 0.014, 20, 0, h - 0.007, 0, capMat);
    // Double glass cones
    addLathe(ctx, [[w * 0.42, 0.014], [w * 0.40, h * 0.24], [0.008, h * 0.5], [w * 0.40, h * 0.76], [w * 0.42, h - 0.014]], 24, glassMat);
    // Sand inside bottom + tiny cone top
    ctx.addCyl(0.004, w * 0.35, h * 0.22, 16, 0, 0.014 + h * 0.11, 0, sandMat);
    ctx.addCyl(w * 0.18, 0.004, h * 0.06, 16, 0, h * 0.58, 0, sandMat);
    return;
  }

  if (v === 'globe_desk_gold') {
    const gold = mats.goldMat;
    ctx.addCyl(w * 0.30, w * 0.36, 0.026, 20, 0, 0.013, 0, mats.warmWood);
    ctx.addCyl(0.010, 0.012, h * 0.24, 10, 0, 0.026 + h * 0.12, 0, gold);
    const gr = w * 0.42;
    const gy = h - gr - 0.02;
    ctx.addTorus(gr + 0.016, 0.007, 8, 32, 0, gy, 0, gold, 0, 0, -0.35, Math.PI * 1.15);
    const earthMat = new THREE.MeshStandardMaterial({ map: getEarthGlobeTex(THREE), roughness: 0.72, metalness: 0.04 });
    const sphere = ctx.addSphere(gr, 24, 0, gy, 0, earthMat);
    sphere.rotation.z = 0.41;
    return;
  }

  if (v === 'vanity_mirror_round') {
    const gold = ctx.mkMat(colorHex, 0.26, 0.88, true);
    ctx.addCyl(w * 0.34, w * 0.36, 0.016, 24, 0, 0.008, 0, gold);
    ctx.addCyl(0.007, 0.007, h * 0.38, 10, 0, 0.016 + h * 0.19, 0, gold);
    const r = Math.min(w * 0.46, h * 0.34);
    const my = h - r - 0.01;
    ctx.addTorus(r + 0.012, 0.008, 8, 32, 0, my, 0, gold);
    const mg = ctx.addCyl(r, r, 0.01, 28, 0, my, 0, mkMirrorMat(ctx), Math.PI * 0.5 - 0.12);
    mg.rotation.z = 0;
    return;
  }

  if (v === 'tray_marble_rect') {
    const marbleMat = new THREE.MeshStandardMaterial({ map: getMarbleTex(THREE), color: colorHex, roughness: 0.28, metalness: 0.06 });
    marbleMat.userData.tintable = true;
    ctx.tintMats.push(marbleMat);
    ctx.addRoundedBox(w, h * 0.45, d, 0.006, 2, 0, h * 0.225, 0, marbleMat);
    [-w * 0.46, w * 0.46].forEach((hx) => {
      ctx.addTorus(0.018, 0.0045, 6, 14, hx, h * 0.52, 0, mats.goldMat, 0, Math.PI * 0.5, 0, Math.PI);
    });
    return;
  }

  // Fallback for routed items
  buildPlantOrVase(ctx, recipe);
}

// =============================================================================
// BUILDER 3: buildPlantOrVase (Seção I - 20 itens + vasos H)
// =============================================================================
function buildPlantOrVase(ctx, recipe) {
  bindCtx(ctx);
  const { THREE, group, w, d, h, colorHex, mats } = ctx;
  const v = recipe.variant;
  const potMat = ctx.mkMat(colorHex, 0.78, 0.03, true);
  const soilMat = ctx.mkMat(0x3a2c20, 0.96, 0.0);
  const trunkMat = ctx.mkMat(0x6b4f36, 0.90, 0.0);
  const l1 = mats.leafMat1;
  const l2 = mats.leafMat2;

  if (v === 'vase_floor_ceramic_lg') {
    const mat = ctx.mkMat(colorHex, 0.86, 0.02, true);
    addLathe(ctx, [
      [0.001, 0],
      [w * 0.26, 0],
      [w * 0.48, h * 0.34],
      [w * 0.46, h * 0.56],
      [w * 0.16, h * 0.82],
      [w * 0.18, h],
      [w * 0.14, h]
    ], 28, mat);
    return;
  }

  if (v === 'vase_trio_minimal') {
    const mat = ctx.mkMat(colorHex, 0.84, 0.02, true);
    const mat2 = ctx.mkMat(0xd6cbc0, 0.86, 0.02);
    // Bottle
    addLathe(ctx, [[0.001, 0], [0.034, 0], [0.044, 0.08], [0.018, 0.17], [0.020, h]], 20, mat, -w * 0.32, 0, 0);
    // Donut vase
    ctx.addTorus(0.056, 0.022, 14, 24, 0, 0.078, 0, mat2);
    ctx.addCyl(0.018, 0.018, 0.036, 12, 0, 0.145, 0, mat2);
    // Cylindrical fluted-feel vase
    ctx.addCyl(0.030, 0.034, h * 0.62, 18, w * 0.34, h * 0.31, 0, mat);
    return;
  }

  if (v === 'vase_pampas_table' || v === 'vase_pampas_floor') {
    const isFloor = v === 'vase_pampas_floor';
    const vaseH = isFloor ? h * 0.42 : h * 0.38;
    const vr = isFloor ? w * 0.42 : w * 0.38;
    const vaseMat = isFloor ? potMat : mkGlassMat(THREE, 0xc8935a, 0.56);
    addLathe(ctx, [[0.001, 0], [vr * 0.62, 0], [vr, vaseH * 0.48], [vr * 0.38, vaseH * 0.88], [vr * 0.44, vaseH]], 24, vaseMat);
    const stemMat = ctx.mkMat(0xa38b68, 0.9, 0.0);
    const plumeMat = ctx.mkMat(0xeae0cf, 0.96, 0.0);
    const count = isFloor ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.3;
      const spread = isFloor ? w * 0.32 : w * 0.34;
      const topY = vaseH + (h - vaseH) * (0.64 + (i % 3) * 0.14);
      addPampasStem(ctx, 0, vaseH * 0.72, 0, Math.cos(a) * spread, topY, Math.sin(a) * spread, isFloor ? 0.24 : 0.13, isFloor ? 0.032 : 0.022, stemMat, plumeMat);
    }
    return;
  }

  if (v === 'jug_terracotta') {
    const mat = ctx.mkMat(colorHex, 0.92, 0.0, true);
    addLathe(ctx, [[0.001, 0], [w * 0.28, 0], [w * 0.44, h * 0.38], [w * 0.22, h * 0.76], [w * 0.26, h]], 24, mat);
    addTube(ctx, [[w * 0.20, h * 0.86, 0], [w * 0.48, h * 0.70, 0], [w * 0.40, h * 0.40, 0]], 0.012, 12, 8, mat);
    return;
  }

  if (v === 'amber_bottles_trio') {
    const cols = [colorHex, '#6e3814', '#9c5221'];
    [[-w * 0.32, 0.036, h * 0.78], [0, 0.042, h], [w * 0.32, 0.034, h * 0.68]].forEach(([bx, br, bh], i) => {
      const bm = i === 0 ? mkGlassMat(THREE, colorHex, 0.64) : mkGlassMat(THREE, cols[i], 0.64);
      addLathe(ctx, [[0.001, 0], [br, 0], [br, bh * 0.56], [br * 0.34, bh * 0.74], [br * 0.32, bh]], 18, bm, bx, 0, 0);
    });
    return;
  }

  if (v === 'plant_ficus_lyrata') {
    const potH = h * 0.24;
    ctx.addCyl(w * 0.24, w * 0.19, potH, 20, 0, potH * 0.5, 0, potMat);
    ctx.addCyl(w * 0.22, w * 0.22, 0.015, 16, 0, potH - 0.012, 0, soilMat);
    // Branched slender trunk
    addTube(ctx, [[0, potH - 0.02, 0], [0.02, h * 0.48, 0.01], [-0.01, h * 0.76, -0.02]], 0.016, 10, 8, trunkMat);
    addTube(ctx, [[0.01, h * 0.50, 0], [0.10, h * 0.68, 0.06]], 0.010, 8, 6, trunkMat);
    addTube(ctx, [[0, h * 0.56, 0], [-0.11, h * 0.74, -0.05]], 0.010, 8, 6, trunkMat);
    const leafGeo = makeLeafGeo(THREE, 0.21, 0.14, 0.05);
    const lfMat = new THREE.MeshStandardMaterial({ color: 0x3b6640, roughness: 0.48, side: THREE.DoubleSide });
    const leafPts = [
      [0.10, h * 0.66, 0.06, 0.4, 0.2], [0.12, h * 0.74, 0.02, 0.2, 1.4],
      [-0.11, h * 0.72, -0.04, 0.35, -1.2], [-0.08, h * 0.80, 0.06, 0.25, -2.1],
      [0.02, h * 0.82, -0.04, 0.3, 0.7], [-0.02, h * 0.90, 0.02, 0.2, 2.6],
      [0.08, h * 0.86, 0.08, 0.35, 1.9], [-0.12, h * 0.64, 0.05, 0.45, -0.6],
      [0.04, h * 0.60, -0.08, 0.5, 3.0], [0.00, h * 0.93, -0.01, 0.15, 0.1],
      [-0.04, h * 0.75, 0.09, 0.35, 2.8], [0.09, h * 0.78, -0.09, 0.35, -2.4]
    ];
    leafPts.forEach(([x, y, z, rx, ry], idx) => {
      addMesh(group, leafGeo, idx % 2 === 0 ? lfMat : l1, x, y, z, rx + 0.6, ry, 0);
    });
    return;
  }

  if (v === 'plant_zz_concrete') {
    const potH = h * 0.40;
    ctx.addCyl(w * 0.36, w * 0.33, potH, 20, 0, potH * 0.5, 0, potMat);
    ctx.addCyl(w * 0.32, w * 0.32, 0.014, 16, 0, potH - 0.01, 0, soilMat);
    const shinyLeaf = new THREE.MeshStandardMaterial({ color: 0x2f5e36, roughness: 0.28, metalness: 0.04, side: THREE.DoubleSide });
    const leafGeo = makeLeafGeo(THREE, 0.075, 0.042, 0.01);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 0.055;
      const sz = Math.sin(a) * 0.055;
      const topH = h * (0.76 + (s % 3) * 0.10);
      addTube(ctx, [[sx * 0.6, potH - 0.02, sz * 0.6], [sx * 1.4, topH, sz * 1.4]], 0.006, 6, 5, trunkMat);
      for (let l = 0; l < 4; l++) {
        const ly = potH + 0.06 + l * ((topH - potH - 0.06) / 3.5);
        addMesh(group, leafGeo, shinyLeaf, sx * (0.8 + l * 0.18), ly, sz * (0.8 + l * 0.18), 0.9, a + 1.5, 0);
        addMesh(group, leafGeo, shinyLeaf, sx * (0.8 + l * 0.18), ly, sz * (0.8 + l * 0.18), 0.9, a - 1.5, 0);
      }
    }
    return;
  }

  if (v === 'plant_raphis_tall') {
    const potH = h * 0.25;
    addLathe(ctx, [[0.001, 0], [w * 0.20, 0], [w * 0.28, potH * 0.55], [w * 0.24, potH]], 22, potMat);
    const frondGeo = makeLeafGeo(THREE, 0.22, 0.036, 0.05);
    const caneMat = ctx.mkMat(0x6e6243, 0.85, 0.0);
    [[-0.04, 0.02, h * 0.72], [0.04, -0.02, h * 0.88], [0, 0.04, h * 0.60]].forEach(([cx, cz, ch]) => {
      ctx.addCyl(0.008, 0.011, ch - potH * 0.7, 8, cx, potH * 0.7 + (ch - potH * 0.7) * 0.5, cz, caneMat);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addMesh(group, frondGeo, i % 2 === 0 ? l1 : l2, cx, ch, cz, 0.75, a, 0);
      }
    });
    return;
  }

  if (v === 'plant_dracaena') {
    const potH = h * 0.28;
    const sgMat = new THREE.MeshStandardMaterial({ map: getSeagrassTex(THREE), color: colorHex, roughness: 0.92 });
    sgMat.userData.tintable = true;
    ctx.tintMats.push(sgMat);
    ctx.addCyl(w * 0.28, w * 0.24, potH, 18, 0, potH * 0.5, 0, sgMat);
    const bladeGeo = makeLeafGeo(THREE, 0.24, 0.032, 0.09);
    [[-0.03, 0, h * 0.72], [0.03, 0.02, h * 0.86]].forEach(([tx, tz, th]) => {
      addTube(ctx, [[tx * 0.5, potH - 0.02, tz], [tx * 1.4, th, tz * 1.4]], 0.012, 8, 7, trunkMat);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        addMesh(group, bladeGeo, i % 2 === 0 ? l1 : l2, tx * 1.4, th, tz * 1.4, 0.65 + (i % 3) * 0.25, a, 0);
      }
    });
    return;
  }

  if (v === 'plant_calathea_desk' || v === 'plant_basil_pot') {
    const isBasil = v === 'plant_basil_pot';
    const potH = h * (isBasil ? 0.48 : 0.42);
    ctx.addCyl(w * 0.34, w * 0.26, potH, 18, 0, potH * 0.5, 0, potMat);
    if (isBasil) {
      ctx.addBox(0.04, 0.024, 0.004, 0, potH * 0.62, w * 0.315, mats.whiteMat);
    }
    const lfGeo = makeLeafGeo(THREE, isBasil ? 0.075 : 0.13, isBasil ? 0.05 : 0.075, 0.03);
    const count = isBasil ? 10 : 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      addMesh(group, lfGeo, i % 2 === 0 ? l1 : l2, Math.cos(a) * 0.025, potH + 0.02, Math.sin(a) * 0.025, 0.8 + (i % 2) * 0.35, a, 0);
    }
    return;
  }

  if (v === 'plant_fern_basket') {
    // WALL placement: back flush at z=0, centered vertically -h/2..h/2
    const bracketMat = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.72 });
    ctx.addBox(0.035, h * 0.38, 0.024, 0, h * 0.26, 0.012, bracketMat);
    ctx.addBox(0.035, 0.024, d * 0.82, 0, h * 0.44, d * 0.41, bracketMat);
    ctx.addBox(0.024, 0.024, d * 0.62, 0, h * 0.30, d * 0.30, bracketMat, -0.72);
    // Hanging rope + bowl
    const bowlY = h * 0.06;
    const bowlZ = d * 0.64;
    ctx.addCyl(0.004, 0.004, h * 0.36, 6, 0, h * 0.24, bowlZ, mats.warmWood);
    addLathe(ctx, [[0.001, -0.05], [0.06, -0.035], [0.095, 0.025], [0.10, 0.05]], 18, ctx.mkMat(0x7c5838, 0.96, 0.0), 0, bowlY, bowlZ);
    const frondGeo = makeLeafGeo(THREE, 0.22, 0.055, 0.14);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addMesh(group, frondGeo, i % 2 === 0 ? l1 : l2, Math.cos(a) * 0.03, bowlY + 0.04, bowlZ + Math.sin(a) * 0.03, 1.05 + (i % 3) * 0.2, a, 0);
    }
    return;
  }

  if (v === 'plant_fern_stand') {
    const standMat = ctx.mkMat(colorHex, 0.38, 0.78, true);
    const ringY = h * 0.44;
    const pr = w * 0.28;
    ctx.addTorus(pr, 0.009, 8, 24, 0, ringY, 0, standMat, Math.PI * 0.5);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addTube(ctx, [[Math.cos(a) * pr, ringY, Math.sin(a) * pr], [Math.cos(a) * pr * 1.18, 0.008, Math.sin(a) * pr * 1.18]], 0.008, 6, 8, standMat);
    }
    ctx.addCyl(pr * 0.92, pr * 0.74, h * 0.24, 20, 0, ringY + 0.04, 0, mats.whiteMat);
    const frondGeo = makeLeafGeo(THREE, 0.26, 0.06, 0.16);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      addMesh(group, frondGeo, i % 2 === 0 ? l1 : l2, Math.cos(a) * 0.04, ringY + 0.16, Math.sin(a) * 0.04, 0.95 + (i % 3) * 0.22, a, 0);
    }
    return;
  }

  if (v === 'plant_cactus_tall') {
    const potH = h * 0.26;
    ctx.addCyl(w * 0.36, w * 0.26, potH, 20, 0, potH * 0.5, 0, potMat);
    const cMat = ctx.mkMat(0x4b7447, 0.80, 0.02);
    // Main ribbed column
    ctx.addCyl(w * 0.14, w * 0.15, h * 0.72, 10, 0, potH + h * 0.36 - 0.02, 0, cMat);
    ctx.addSphere(w * 0.14, 10, 0, potH + h * 0.72 - 0.02, 0, cMat);
    // 2 arms
    addTube(ctx, [[w * 0.12, potH + h * 0.28, 0], [w * 0.30, potH + h * 0.30, 0], [w * 0.30, potH + h * 0.54, 0]], w * 0.08, 12, 8, cMat);
    addTube(ctx, [[-w * 0.12, potH + h * 0.38, 0], [-w * 0.28, potH + h * 0.40, 0], [-w * 0.28, potH + h * 0.60, 0]], w * 0.075, 12, 8, cMat);
    return;
  }

  if (v === 'plant_cactus_mini') {
    const potH = h * 0.44;
    ctx.addCyl(w * 0.42, w * 0.32, potH, 16, 0, potH * 0.5, 0, potMat);
    ctx.addSphere(w * 0.36, 12, 0, potH + w * 0.28, 0, ctx.mkMat(0x4d7c49, 0.82, 0.02), 1, 0.92, 1);
    ctx.addSphere(w * 0.12, 8, 0, potH + w * 0.62, 0, ctx.mkMat(0xf472b6, 0.55, 0.0), 1.2, 0.7, 1.2);
    return;
  }

  if (v === 'plant_orchid_white') {
    const potH = h * 0.28;
    addLathe(ctx, [[0.001, 0], [w * 0.24, 0], [w * 0.32, potH * 0.55], [w * 0.28, potH]], 20, potMat);
    const leafGeo = makeLeafGeo(THREE, 0.11, 0.048, 0.04);
    addMesh(group, leafGeo, l1, -0.02, potH, 0.01, 1.2, -1.2, 0);
    addMesh(group, leafGeo, l1, 0.02, potH, -0.01, 1.2, 1.4, 0);
    // Arching stem
    const stemPts = [[0, potH - 0.01, 0], [-0.02, h * 0.66, 0.01], [0.05, h * 0.92, 0.02], [0.10, h * 0.84, 0.02]];
    addTube(ctx, stemPts, 0.004, 14, 6, l1);
    const petalMat = ctx.mkMat(0xfdfcfa, 0.52, 0.02);
    const heartMat = ctx.mkMat(0xeab308, 0.5, 0.0);
    [[0.01, h * 0.74, 0.03], [0.035, h * 0.84, 0.035], [0.07, h * 0.90, 0.035], [0.095, h * 0.85, 0.03], [-0.01, h * 0.66, 0.028]].forEach(([fx, fy, fz]) => {
      ctx.addSphere(0.024, 8, fx, fy, fz, petalMat, 1.15, 0.95, 0.45);
      ctx.addSphere(0.008, 6, fx, fy, fz + 0.008, heartMat);
    });
    return;
  }

  if (v === 'plant_terrarium_geo') {
    const wireMat = ctx.mkMat(colorHex, 0.3, 0.82, true);
    const geo = new THREE.IcosahedronGeometry(Math.min(w, h) * 0.48, 0);
    addMesh(group, geo, mkGlassMat(THREE, 0xe8f3f8, 0.24), 0, h * 0.48, 0);
    const wf = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: wireMat.color }));
    wf.position.set(0, h * 0.48, 0);
    group.add(wf);
    ctx.addCyl(w * 0.28, w * 0.20, 0.035, 8, 0, h * 0.24, 0, ctx.mkMat(0xd6be96, 0.94, 0.0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.addSphere(0.018, 6, Math.cos(a) * 0.016, h * 0.32, Math.sin(a) * 0.016, l1, 1.3, 0.55, 0.7);
    }
    return;
  }

  if (v === 'plant_bonsai') {
    ctx.addRoundedBox(w * 0.76, h * 0.20, d * 0.78, 0.012, 2, 0, h * 0.10, 0, potMat);
    addTube(ctx, [[0, h * 0.18, 0], [-0.04, h * 0.44, 0.02], [0.04, h * 0.68, -0.01], [0.01, h * 0.84, 0]], 0.018, 12, 8, trunkMat);
    addTube(ctx, [[-0.02, h * 0.48, 0.01], [-0.09, h * 0.60, 0.02]], 0.010, 8, 6, trunkMat);
    addTube(ctx, [[0.03, h * 0.62, -0.01], [0.10, h * 0.70, 0]], 0.010, 8, 6, trunkMat);
    [[0.01, h * 0.88, 0, 0.075], [-0.09, h * 0.64, 0.02, 0.055], [0.10, h * 0.72, 0, 0.052]].forEach(([cx, cy, cz, r], i) => {
      ctx.addSphere(r, 12, cx, cy, cz, i % 2 === 0 ? l1 : l2, 1.4, 0.48, 1.15);
    });
    return;
  }

  if (v === 'plant_olive_tree') {
    const potH = h * 0.25;
    addLathe(ctx, [[0.001, 0], [w * 0.19, 0], [w * 0.26, potH * 0.56], [w * 0.22, potH]], 22, potMat);
    addTube(ctx, [[0, potH - 0.02, 0], [0.02, h * 0.54, 0], [-0.02, h * 0.82, 0]], 0.013, 10, 8, trunkMat);
    addTube(ctx, [[0.01, h * 0.60, 0], [0.14, h * 0.78, 0.06]], 0.008, 8, 6, trunkMat);
    addTube(ctx, [[-0.01, h * 0.66, 0], [-0.14, h * 0.84, -0.06]], 0.008, 8, 6, trunkMat);
    const oliveMat = ctx.mkMat(0x7c8f79, 0.82, 0.0);
    const oliveMat2 = ctx.mkMat(0x637660, 0.82, 0.0);
    [[0, h * 0.88, 0, 0.13], [0.13, h * 0.78, 0.05, 0.10], [-0.13, h * 0.82, -0.05, 0.10], [0.05, h * 0.72, -0.08, 0.09], [-0.06, h * 0.76, 0.08, 0.095]].forEach(([x, y, z, r], i) => {
      ctx.addSphere(r, 12, x, y, z, i % 2 === 0 ? oliveMat : oliveMat2, 1.25, 0.72, 1.15);
    });
    return;
  }

  if (v === 'plant_herb_wall') {
    // WALL placement: back flush at z=0, centered vertically
    const wood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.74 });
    // Trellis frame
    [-w * 0.44, 0, w * 0.44].forEach((sx) => ctx.addBox(0.022, h, 0.018, sx, 0, 0.012, wood));
    [-h * 0.42, -h * 0.08, h * 0.26].forEach((sy) => ctx.addBox(w, 0.022, 0.018, 0, sy, 0.02, wood));
    // 3 hanging herb pots
    [-w * 0.30, 0, w * 0.30].forEach((px, i) => {
      const py = i === 1 ? h * 0.04 : -h * 0.18;
      ctx.addCyl(0.058, 0.045, 0.10, 14, px, py, 0.085, mats.whiteMat);
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * Math.PI * 2;
        ctx.addSphere(0.032, 8, px + Math.cos(a) * 0.028, py + 0.08, 0.085 + Math.sin(a) * 0.028, j % 2 === 0 ? l1 : l2, 1.2, 0.7, 1.1);
      }
    });
    return;
  }

  if (v === 'planter_box_3_wood') {
    const wood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.72 });
    const boxH = h * 0.38;
    const legH = h * 0.40;
    [[-w * 0.42, -d * 0.36], [w * 0.42, -d * 0.36], [-w * 0.42, d * 0.36], [w * 0.42, d * 0.36]].forEach(([lx, lz]) => {
      ctx.addBox(0.03, legH, 0.03, lx, legH * 0.5, lz, wood);
    });
    ctx.addBox(w, boxH, d, 0, legH + boxH * 0.5, 0, wood);
    ctx.addBox(w - 0.04, 0.014, d - 0.04, 0, legH + boxH - 0.006, 0, soilMat);
    [-w * 0.30, 0, w * 0.30].forEach((tx, idx) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.addSphere(0.068, 8, tx + Math.cos(a) * 0.045, legH + boxH + 0.08 + (idx % 2) * 0.02, Math.sin(a) * 0.045, i % 2 === 0 ? l1 : l2, 1.15, 0.88, 1.15);
      }
    });
    return;
  }

  if (v === 'plant_stand_2tier') {
    const frameMat = ctx.mkMat(colorHex, 0.38, 0.78, true);
    const h1 = h * 0.54;
    const h2 = h * 0.88;
    [[-w * 0.34, -d * 0.32], [w * 0.34, -d * 0.32], [-w * 0.34, d * 0.32], [w * 0.34, d * 0.32]].forEach(([lx, lz]) => {
      const top = lx < 0 ? h1 : h2;
      ctx.addCyl(0.008, 0.008, top, 8, lx, top * 0.5, lz, frameMat);
    });
    ctx.addCyl(w * 0.30, w * 0.30, 0.014, 18, -w * 0.14, h1, 0, frameMat);
    ctx.addCyl(w * 0.28, w * 0.28, 0.014, 18, w * 0.16, h2, 0, frameMat);
    // 2 potted plants
    ctx.addCyl(0.07, 0.055, 0.11, 14, -w * 0.14, h1 + 0.062, 0, mats.whiteMat);
    ctx.addSphere(0.085, 10, -w * 0.14, h1 + 0.15, 0, l1, 1.2, 0.75, 1.2);
    ctx.addCyl(0.065, 0.05, 0.10, 14, w * 0.16, h2 + 0.057, 0, ctx.mkMat(0xc87d55, 0.82, 0.0));
    ctx.addSphere(0.07, 10, w * 0.16, h2 + 0.135, 0, l2, 1.15, 0.82, 1.15);
    return;
  }

  if (v === 'watering_can_copper') {
    const cuMat = ctx.mkMat(colorHex, 0.24, 0.88, true);
    ctx.addCyl(w * 0.19, w * 0.23, h * 0.76, 20, -w * 0.06, h * 0.38, 0, cuMat);
    // Long spout
    addTube(ctx, [[w * 0.10, h * 0.18, 0], [w * 0.44, h * 0.78, 0]], 0.012, 8, 8, cuMat);
    ctx.addCyl(0.016, 0.010, 0.022, 12, w * 0.46, h * 0.80, 0, cuMat, 0, 0, -0.65);
    // Curved rear handle
    addTube(ctx, [[-w * 0.22, h * 0.68, 0], [-w * 0.46, h * 0.56, 0], [-w * 0.42, h * 0.24, 0], [-w * 0.24, h * 0.18, 0]], 0.008, 12, 8, cuMat);
    return;
  }

  if (v === 'vase_sunflowers') {
    addLathe(ctx, [[0.001, 0], [w * 0.24, 0], [w * 0.32, h * 0.24], [w * 0.16, h * 0.44], [w * 0.18, h * 0.52]], 20, potMat);
    const petalMat = ctx.mkMat(0xfacc15, 0.68, 0.0);
    const centerMat = ctx.mkMat(0x5b3617, 0.92, 0.0);
    [[-0.04, h * 0.84, 0.02], [0.05, h * 0.92, -0.02], [0.00, h * 0.78, 0.06]].forEach(([fx, fy, fz]) => {
      addTube(ctx, [[0, h * 0.46, 0], [fx, fy, fz]], 0.005, 8, 6, l1);
      ctx.addCyl(0.028, 0.028, 0.014, 14, fx, fy, fz, centerMat, Math.PI * 0.38);
      for (let p = 0; p < 10; p++) {
        const a = (p / 10) * Math.PI * 2;
        ctx.addSphere(0.016, 6, fx + Math.cos(a) * 0.036, fy + Math.sin(a) * 0.032, fz + Math.sin(a) * 0.012, petalMat, 1.35, 0.55, 0.3);
      }
    });
    return;
  }

  // Fallback generic potted plant
  ctx.addCyl(w * 0.3, w * 0.24, h * 0.35, 16, 0, h * 0.175, 0, potMat);
  ctx.addSphere(w * 0.38, 12, 0, h * 0.65, 0, l1);
}

// =============================================================================
// BUILDER 4: buildLighting (Seção J - 24 itens)
// =============================================================================
function buildLighting(ctx, recipe) {
  bindCtx(ctx);
  const { THREE, group, w, d, h, colorHex, mats } = ctx;
  const v = recipe.variant;
  const glowMat = (intensity = 1.65, rough = 0.28, extra = {}) => mkEmissive(ctx, colorHex, intensity, rough, 0.04, true, extra);

  if (v === 'lamp_mushroom_retro') {
    const shade = glowMat(1.35, 0.22);
    addLathe(ctx, [[0.001, 0], [w * 0.34, 0], [w * 0.20, h * 0.26], [w * 0.16, h * 0.58], [w * 0.30, h * 0.62]], 28, shade);
    const domeGeo = new THREE.SphereGeometry(w * 0.49, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
    addMesh(group, domeGeo, shade, 0, h * 0.52, 0);
    ctx.addPointLight(colorHex, 1.1, 3.6, 2, 0, h * 0.50, 0);
    return;
  }

  if (v === 'lamp_pleated_wood') {
    addLathe(ctx, [[0.001, 0], [w * 0.26, 0], [w * 0.30, h * 0.26], [w * 0.14, h * 0.54]], 20, mats.warmWood);
    const shade = glowMat(1.25, 0.65, { side: THREE.DoubleSide });
    addLathe(ctx, [[w * 0.48, h * 0.48], [w * 0.24, h]], 18, shade);
    ctx.addPointLight(colorHex, 1.0, 3.5, 2, 0, h * 0.68, 0);
    return;
  }

  if (v === 'lamp_orb_glass') {
    ctx.addCyl(w * 0.34, w * 0.38, h * 0.16, 24, 0, h * 0.08, 0, mats.goldMat);
    const r = Math.min(w, h) * 0.45;
    ctx.addSphere(r, 24, 0, h * 0.16 + r * 0.88, 0, glowMat(1.75, 0.20));
    ctx.addPointLight(colorHex, 1.15, 3.8, 2, 0, h * 0.58, 0);
    return;
  }

  if (v === 'lamp_architect_arm') {
    ctx.addCyl(w * 0.42, w * 0.44, 0.024, 22, 0, 0.012, -d * 0.18, mats.darkMetal);
    addTube(ctx, [[0, 0.024, -d * 0.18], [0, h * 0.52, -d * 0.36], [0, h * 0.90, d * 0.08]], 0.009, 12, 8, mats.darkMetal);
    ctx.addSphere(0.016, 10, 0, h * 0.52, -d * 0.36, mats.chromeMat);
    const coneMat = mats.darkMetal;
    ctx.addCyl(0.028, w * 0.34, h * 0.22, 20, 0, h * 0.80, d * 0.20, coneMat, 0.42);
    ctx.addSphere(0.028, 12, 0, h * 0.72, d * 0.22, glowMat(2.2, 0.15));
    ctx.addPointLight(colorHex, 1.25, 3.6, 2, 0, h * 0.62, d * 0.24);
    return;
  }

  if (v === 'lamp_sunset_proj') {
    ctx.addCyl(w * 0.46, w * 0.48, 0.022, 20, 0, 0.011, 0, mats.darkMetal);
    ctx.addCyl(0.009, 0.009, h * 0.72, 10, 0, 0.022 + h * 0.36, 0, mats.darkMetal);
    ctx.addCyl(0.042, 0.036, 0.055, 18, 0, h * 0.82, 0.01, mats.darkMetal, Math.PI * 0.42);
    ctx.addSphere(0.038, 18, 0, h * 0.82, 0.036, glowMat(2.2, 0.12), 1, 1, 0.45);
    ctx.addPointLight(colorHex, 1.5, 4.2, 2, 0, h * 0.82, 0.16);
    return;
  }

  if (v === 'lamp_salt_himalaya') {
    ctx.addCyl(w * 0.44, w * 0.46, 0.024, 18, 0, 0.012, 0, mats.warmWood);
    const rockGeo = new THREE.DodecahedronGeometry(Math.min(w, h) * 0.44, 0);
    const rockMat = glowMat(1.45, 0.42, { transparent: true, opacity: 0.90 });
    const rock = addMesh(group, rockGeo, rockMat, 0, h * 0.54, 0);
    rock.scale.set(0.88, 1.18, 0.88);
    ctx.addPointLight(colorHex, 0.95, 3.0, 2, 0, h * 0.55, 0);
    return;
  }

  if (v === 'candle_led_set') {
    const wax = ctx.mkMat(0xf5efe0, 0.84, 0.0);
    const flame = glowMat(2.3, 0.15);
    [[-w * 0.30, 0.01, 0.026, h * 0.64], [0, -0.01, 0.030, h * 0.90], [w * 0.30, 0.01, 0.025, h * 0.50]].forEach(([cx, cz, cr, ch]) => {
      ctx.addCyl(cr, cr, ch, 16, cx, ch * 0.5, cz, wax);
      ctx.addSphere(0.008, 8, cx, ch + 0.014, cz, flame, 0.8, 1.8, 0.8);
    });
    ctx.addPointLight(colorHex, 0.8, 2.8, 2, 0, h * 0.92, 0);
    return;
  }

  if (v === 'neon_desk_moon') {
    ctx.addCyl(w * 0.38, w * 0.42, 0.036, 20, 0, 0.018, 0, mats.whiteMat);
    const tubeMat = glowMat(2.1, 0.18);
    ctx.addTorus(w * 0.38, 0.012, 10, 28, 0.02, h * 0.54, 0, tubeMat, 0, 0, 0.72, Math.PI * 1.42);
    ctx.addPointLight(colorHex, 0.95, 2.8, 2, 0, h * 0.54, 0.06);
    return;
  }

  if (v === 'lamp_floor_tripod') {
    const shadeY = h - 0.18;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addTube(ctx, [[Math.cos(a) * w * 0.16, shadeY - 0.06, Math.sin(a) * d * 0.16], [Math.cos(a) * w * 0.44, 0.008, Math.sin(a) * d * 0.44]], 0.014, 6, 8, mats.warmWood);
    }
    const shadeMat = glowMat(1.15, 0.78, { side: THREE.DoubleSide });
    ctx.addCyl(w * 0.44, w * 0.48, 0.30, 28, 0, shadeY, 0, shadeMat);
    ctx.addPointLight(colorHex, 1.5, 5.5, 2, 0, shadeY - 0.06, 0);
    return;
  }

  if (v === 'lamp_floor_corner_rgb') {
    const legLen = w * 0.48;
    ctx.addBox(legLen, 0.018, 0.024, -legLen * 0.34, 0.009, legLen * 0.34, mats.darkMetal, 0, -Math.PI * 0.25);
    ctx.addBox(legLen, 0.018, 0.024, legLen * 0.34, 0.009, legLen * 0.34, mats.darkMetal, 0, Math.PI * 0.25);
    ctx.addBox(0.024, h - 0.018, 0.018, 0, h * 0.5 + 0.009, 0, mats.darkMetal);
    ctx.addBox(0.016, h - 0.06, 0.010, 0, h * 0.5 + 0.015, -0.012, glowMat(2.0, 0.2));
    ctx.addPointLight(colorHex, 1.35, 4.6, 2, 0, h * 0.55, -0.18);
    return;
  }

  if (v === 'lamp_floor_slim_bar') {
    ctx.addCyl(w * 0.44, w * 0.46, 0.024, 24, 0, 0.012, 0, mats.darkMetal);
    ctx.addCyl(0.010, 0.010, h - 0.08, 12, 0, (h - 0.08) * 0.5 + 0.024, 0, mats.darkMetal);
    const gm = glowMat(1.85, 0.18);
    ctx.addSphere(0.072, 18, 0.078, h * 0.72, 0, gm);
    ctx.addSphere(0.068, 18, -0.074, h * 0.90, 0, gm);
    ctx.addPointLight(colorHex, 1.45, 5.2, 2, 0, h * 0.80, 0);
    return;
  }

  if (v === 'led_strip_ceiling' || v === 'light_bar_under_cab') {
    ctx.addBox(w, h, d * 0.52, 0, 0, d * 0.26, mats.chromeMat);
    ctx.addBox(w - 0.02, h * 0.58, d * 0.46, 0, -h * 0.12, d * 0.74, glowMat(2.0, 0.2));
    ctx.addPointLight(colorHex, v === 'led_strip_ceiling' ? 1.4 : 0.95, v === 'led_strip_ceiling' ? 5.5 : 3.2, 2, 0, -0.08, d + 0.14);
    return;
  }

  if (v === 'sconce_updown_blk') {
    ctx.addRoundedBox(w * 0.88, h * 0.88, d, 0.008, 2, 0, 0, d * 0.5, mats.darkMetal);
    const gm = glowMat(2.1, 0.16);
    ctx.addCyl(w * 0.30, w * 0.30, 0.012, 14, 0, h * 0.45, d * 0.5, gm);
    ctx.addCyl(w * 0.30, w * 0.30, 0.012, 14, 0, -h * 0.45, d * 0.5, gm);
    ctx.addPointLight(colorHex, 0.9, 3.0, 2, 0, h * 0.24, d + 0.12);
    ctx.addPointLight(colorHex, 0.7, 2.6, 2, 0, -h * 0.24, d + 0.12);
    return;
  }

  if (v === 'sconce_bedside_arm') {
    ctx.addCyl(w * 0.42, w * 0.44, 0.026, 20, 0, 0, 0.013, mats.darkMetal, Math.PI * 0.5);
    addTube(ctx, [[0, 0, 0.026], [0, h * 0.22, d * 0.46], [0, h * 0.10, d * 0.78]], 0.008, 10, 8, mats.darkMetal);
    ctx.addCyl(0.024, 0.068, 0.095, 18, 0, h * 0.04, d * 0.80, mats.darkMetal, 0.28);
    ctx.addSphere(0.028, 12, 0, -0.008, d * 0.82, glowMat(2.0, 0.16));
    ctx.addPointLight(colorHex, 1.0, 3.0, 2, 0, -0.06, d * 0.86);
    return;
  }

  if (v === 'neon_sign_wall') {
    const tex = getNeonSignTex(THREE);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      emissive: new THREE.Color(colorHex),
      emissiveMap: tex,
      emissiveIntensity: 1.9,
      roughness: 0.2
    });
    mat.userData.tintable = true;
    ctx.tintMats.push(mat);
    ctx.addBox(w, h, 0.012, 0, 0, d * 0.55, mat);
    ctx.addPointLight(colorHex, 1.0, 3.4, 2, 0, 0, d + 0.16);
    return;
  }

  if (v === 'string_lights_globe') {
    const bulbs = 10;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = -w * 0.5 + t * w;
      const sag = Math.sin(t * Math.PI) * h * 0.62;
      pts.push([x, h * 0.44 - sag, 0.018]);
    }
    addTube(ctx, pts, 0.004, 28, 6, mats.darkMetal);
    const bm = glowMat(2.1, 0.18);
    for (let i = 0; i < bulbs; i++) {
      const t = (i + 0.5) / bulbs;
      const x = -w * 0.5 + t * w;
      const sag = Math.sin(t * Math.PI) * h * 0.62;
      const y = h * 0.44 - sag - 0.036;
      ctx.addCyl(0.008, 0.008, 0.022, 8, x, y + 0.024, 0.024, mats.darkMetal);
      ctx.addSphere(0.024, 12, x, y, 0.026, bm);
    }
    ctx.addPointLight(colorHex, 1.0, 4.2, 2, 0, 0, 0.22);
    return;
  }

  if (v === 'mirror_bar_camarim') {
    ctx.addBox(w, h * 0.52, d * 0.48, 0, 0, d * 0.24, mats.whiteMat);
    const bm = glowMat(2.1, 0.18);
    for (let i = 0; i < 5; i++) {
      const gx = -w * 0.40 + i * (w * 0.20);
      ctx.addSphere(0.026, 12, gx, 0, d * 0.62, bm);
    }
    ctx.addPointLight(colorHex, 1.15, 3.6, 2, 0, 0, d + 0.18);
    return;
  }

  // --- CEILING FIXTURES (canopy flush at y = h, cord drops down) ---
  if (v === 'pendant_ind_metal') {
    ctx.addCyl(0.055, 0.055, 0.024, 18, 0, h - 0.012, 0, mats.darkMetal);
    const shadeTop = h * 0.34;
    ctx.addCyl(0.004, 0.004, h - shadeTop, 6, 0, (h + shadeTop) * 0.5, 0, mats.darkMetal);
    const domeGeo = new THREE.SphereGeometry(w * 0.49, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    addMesh(group, domeGeo, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.72, side: THREE.DoubleSide }), 0, shadeTop - w * 0.22, 0);
    // Copper rim detail
    ctx.addTorus(w * 0.49, 0.006, 6, 28, 0, shadeTop - w * 0.30, 0, mats.goldMat, Math.PI * 0.5);
    ctx.addSphere(0.042, 16, 0, 0.068, 0, glowMat(2.2, 0.16));
    ctx.addPointLight(colorHex, 1.65, 6.2, 2, 0, 0.02, 0);
    return;
  }

  if (v === 'pendant_rattan_boho') {
    ctx.addCyl(0.05, 0.05, 0.024, 16, 0, h - 0.012, 0, mats.warmWood);
    const shadeY = h * 0.26;
    ctx.addCyl(0.004, 0.004, h - shadeY, 6, 0, (h + shadeY) * 0.5, 0, mats.warmWood);
    const ratMat = new THREE.MeshStandardMaterial({ map: getRattanWeaveTex(THREE), roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide });
    addLathe(ctx, [[w * 0.14, shadeY + 0.06], [w * 0.48, shadeY - 0.06], [w * 0.40, 0.02]], 24, ratMat);
    ctx.addSphere(0.044, 16, 0, 0.10, 0, glowMat(2.1, 0.18));
    ctx.addPointLight(colorHex, 1.6, 6.0, 2, 0, 0.04, 0);
    return;
  }

  if (v === 'pendant_double_globe') {
    ctx.addCyl(0.055, 0.055, 0.022, 18, 0, h - 0.011, 0, mats.goldMat);
    ctx.addCyl(0.006, 0.006, h * 0.66, 8, 0, h - h * 0.33, 0, mats.goldMat);
    ctx.addCyl(0.008, 0.008, w * 0.72, 10, 0, h * 0.30, 0, mats.goldMat, 0, 0, Math.PI * 0.5 + 0.14);
    const gm = glowMat(1.85, 0.18);
    ctx.addSphere(0.09, 20, -w * 0.30, h * 0.20, 0, gm);
    ctx.addSphere(0.075, 20, w * 0.30, h * 0.36, 0, gm);
    ctx.addPointLight(colorHex, 1.6, 6.0, 2, 0, h * 0.22, 0);
    return;
  }

  if (v === 'track_light_3spot') {
    ctx.addBox(w, 0.026, 0.046, 0, h - 0.013, 0, mats.darkMetal);
    const gm = glowMat(2.2, 0.15);
    [-w * 0.34, 0, w * 0.34].forEach((sx, i) => {
      const ang = (i - 1) * 0.35;
      ctx.addCyl(0.010, 0.010, 0.05, 8, sx, h - 0.05, 0, mats.darkMetal);
      ctx.addCyl(0.032, 0.036, 0.10, 14, sx, h - 0.10, 0, mats.darkMetal, 0.28, ang);
      ctx.addSphere(0.026, 10, sx, h - 0.145, 0.016, gm);
    });
    ctx.addPointLight(colorHex, 1.55, 6.2, 2, 0, h - 0.20, 0);
    return;
  }

  if (v === 'plafon_wood_round') {
    ctx.addCyl(w * 0.5, w * 0.5, h, 32, 0, h * 0.5, 0, mats.warmWood);
    ctx.addCyl(w * 0.43, w * 0.43, 0.018, 32, 0, 0.009, 0, glowMat(1.7, 0.22));
    ctx.addPointLight(colorHex, 1.65, 6.5, 2, 0, -0.08, 0);
    return;
  }

  if (v === 'chandelier_sputnik') {
    ctx.addCyl(0.055, 0.055, 0.022, 18, 0, h - 0.011, 0, mats.goldMat);
    const cy = h * 0.42;
    ctx.addCyl(0.008, 0.008, h - cy, 8, 0, (h + cy) * 0.5, 0, mats.goldMat);
    ctx.addSphere(0.044, 16, 0, cy, 0, mats.goldMat);
    const gm = glowMat(2.0, 0.18);
    const arms = [
      [0.32, 0.12, 0], [-0.32, -0.10, 0],
      [0.14, -0.12, 0.28], [-0.14, 0.10, -0.28],
      [-0.22, 0.14, 0.22], [0.22, -0.14, -0.22]
    ];
    arms.forEach(([ax, ay, az]) => {
      addTube(ctx, [[0, cy, 0], [ax * w / 0.68, cy + ay, az * d / 0.68]], 0.006, 6, 8, mats.goldMat);
      ctx.addSphere(0.042, 14, ax * w / 0.68, cy + ay, az * d / 0.68, gm);
    });
    ctx.addPointLight(colorHex, 1.85, 7.0, 2, 0, cy - 0.06, 0);
  }
}

// =============================================================================
// BUILDER 5: buildTechUnit (Seção K - 24 itens + extras G/H)
// =============================================================================
function buildTechUnit(ctx, recipe) {
  bindCtx(ctx);
  const { THREE, group, w, d, h, colorHex, mats } = ctx;
  const v = recipe.variant;
  const bodyMat = ctx.mkMat(colorHex, 0.44, 0.35, true);
  const uiMat = new THREE.MeshStandardMaterial({ map: getScreenUiTex(THREE, 'monitor'), emissive: 0x1a365d, emissiveIntensity: 0.42, roughness: 0.18, metalness: 0.05 });
  const tvMat = new THREE.MeshStandardMaterial({ map: getScreenUiTex(THREE, 'tv'), emissive: 0x111e33, emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.1 });

  if (v === 'clock_digital_led') {
    const wood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.72 });
    ctx.addRoundedBox(w, h, d, 0.006, 2, 0, h * 0.5, 0, wood);
    const ledTex = getClockLedTex(THREE);
    ctx.addBox(w * 0.82, h * 0.68, 0.004, 0, h * 0.5, d * 0.5 + 0.001, new THREE.MeshStandardMaterial({ map: ledTex, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: 1.25, roughness: 0.25 }));
    return;
  }

  if (v === 'turntable_vinyl') {
    const wood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.66 });
    ctx.addRoundedBox(w, h * 0.54, d, 0.008, 2, 0, h * 0.27, 0, wood);
    ctx.addCyl(d * 0.40, d * 0.40, 0.014, 32, -w * 0.12, h * 0.54 + 0.007, 0, ctx.mkMat(0x111827, 0.25, 0.35));
    ctx.addCyl(d * 0.12, d * 0.12, 0.018, 20, -w * 0.12, h * 0.54 + 0.009, 0, ctx.mkMat(0xd97706, 0.5, 0.05));
    // Tonearm
    ctx.addCyl(0.022, 0.022, 0.028, 12, w * 0.34, h * 0.54 + 0.014, -d * 0.28, mats.chromeMat);
    addTube(ctx, [[w * 0.34, h * 0.54 + 0.024, -d * 0.28], [w * 0.16, h * 0.54 + 0.024, d * 0.14]], 0.004, 6, 6, mats.chromeMat);
    // Open acrylic dust cover
    ctx.addBox(w * 0.98, h * 0.44, 0.008, 0, h * 0.72, -d * 0.48, mkGlassMat(THREE, 0xeef4f8, 0.24), -0.35);
    return;
  }

  if (v === 'pc_ultrawide_arm') {
    // Clamp & arm
    ctx.addBox(0.08, 0.04, 0.08, 0, 0.02, -d * 0.32, mats.darkMetal);
    addTube(ctx, [[0, 0.04, -d * 0.32], [0, h * 0.58, -d * 0.36], [0, h * 0.62, -0.02]], 0.012, 10, 8, mats.darkMetal);
    // Curved screen simulated by 3 angled segments
    const sw = w / 3;
    const sh = h * 0.62;
    [-sw * 0.94, 0, sw * 0.94].forEach((sx, i) => {
      const ang = i === 0 ? 0.16 : i === 2 ? -0.16 : 0;
      const sz = i === 1 ? 0.02 : 0.048;
      ctx.addBox(sw * 1.02, sh, 0.02, sx, h * 0.64, sz, bodyMat, 0, ang);
      ctx.addBox(sw * 0.96, sh * 0.90, 0.004, sx, h * 0.64, sz + 0.012, uiMat, 0, ang);
    });
    return;
  }

  if (v === 'pc_dual_monitor') {
    ctx.addBox(0.18, 0.016, 0.14, 0, 0.008, -d * 0.26, mats.darkMetal);
    ctx.addCyl(0.012, 0.012, h * 0.68, 10, 0, h * 0.34, -d * 0.26, mats.darkMetal);
    // Left horizontal
    ctx.addBox(w * 0.56, h * 0.62, 0.02, -w * 0.16, h * 0.62, 0.01, bodyMat, 0, 0.10);
    ctx.addBox(w * 0.53, h * 0.56, 0.004, -w * 0.16, h * 0.62, 0.022, uiMat, 0, 0.10);
    // Right vertical
    ctx.addBox(w * 0.26, h * 0.92, 0.02, w * 0.30, h * 0.52, 0.03, bodyMat, 0, -0.18);
    ctx.addBox(w * 0.235, h * 0.86, 0.004, w * 0.30, h * 0.52, 0.042, uiMat, 0, -0.18);
    return;
  }

  if (v === 'pc_tower_glass_rgb') {
    ctx.addRoundedBox(w, h, d, 0.012, 2, 0, h * 0.5, 0, mats.darkMetal);
    ctx.addBox(0.006, h * 0.86, d * 0.84, -w * 0.5 - 0.001, h * 0.5, 0, mkGlassMat(THREE, 0x0f172a, 0.45));
    const rgbMat = mkEmissive(ctx, colorHex, 2.0, 0.2, 0.1, true);
    for (let i = 0; i < 3; i++) {
      ctx.addTorus(0.046, 0.008, 8, 22, 0, h * (0.24 + i * 0.26), d * 0.5 + 0.001, rgbMat);
    }
    return;
  }

  if (v === 'laptop_mouse_set') {
    // Laptop base
    ctx.addRoundedBox(w * 0.68, 0.014, d * 0.88, 0.005, 2, -w * 0.14, 0.007, 0.02, bodyMat);
    ctx.addBox(w * 0.60, 0.004, d * 0.44, -w * 0.14, 0.015, -0.01, mats.darkMetal);
    // Open lid
    const lid = new THREE.Group();
    lid.position.set(-w * 0.14, 0.014, -d * 0.40);
    lid.rotation.x = -0.26;
    addMesh(lid, new THREE.BoxGeometry(w * 0.68, h * 0.90, 0.01), bodyMat, 0, h * 0.45, 0);
    addMesh(lid, new THREE.BoxGeometry(w * 0.63, h * 0.82, 0.004), uiMat, 0, h * 0.45, 0.006);
    group.add(lid);
    // Mouse
    ctx.addSphere(0.032, 14, w * 0.36, 0.014, 0.04, mats.darkMetal, 0.92, 0.45, 1.48);
    return;
  }

  if (v === 'tablet_stand') {
    ctx.addBox(w * 0.64, 0.012, d * 0.86, 0, 0.006, 0, bodyMat);
    ctx.addBox(w * 0.42, h * 0.48, 0.012, 0, h * 0.24, -d * 0.28, bodyMat, 0.24);
    ctx.addRoundedBox(w * 0.96, h * 0.78, 0.012, 0.008, 2, 0, h * 0.56, 0.01, mats.darkMetal, -0.32);
    ctx.addBox(w * 0.88, h * 0.68, 0.004, 0, h * 0.56, 0.018, uiMat, -0.32);
    return;
  }

  if (v === 'smart_speaker_echo') {
    ctx.addSphere(w * 0.48, 22, 0, h * 0.48, 0, ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.92 }), 1, 0.88, 1);
    ctx.addTorus(w * 0.36, 0.006, 8, 28, 0, 0.010, 0, mkEmissive(ctx, 0x38bdf8, 2.0, 0.2, 0.0, false), Math.PI * 0.5);
    return;
  }

  if (v === 'studio_monitors_pair') {
    const sw = w * 0.32;
    [-w * 0.32, w * 0.32].forEach((sx) => {
      ctx.addRoundedBox(sw, h, d, 0.012, 2, sx, h * 0.5, 0, bodyMat);
      ctx.addCyl(sw * 0.32, sw * 0.32, 0.01, 20, sx, h * 0.36, d * 0.5 + 0.001, ctx.mkMat(0xfacc15, 0.48, 0.05), Math.PI * 0.5);
      ctx.addCyl(sw * 0.14, sw * 0.14, 0.012, 16, sx, h * 0.36, d * 0.5 + 0.002, mats.darkMetal, Math.PI * 0.5);
      ctx.addCyl(sw * 0.16, sw * 0.16, 0.008, 16, sx, h * 0.78, d * 0.5 + 0.001, mats.chromeMat, Math.PI * 0.5);
    });
    return;
  }

  if (v === 'mic_condenser_arm') {
    ctx.addBox(0.06, 0.04, 0.06, 0, 0.02, -d * 0.40, bodyMat);
    addTube(ctx, [[0, 0.04, -d * 0.40], [0, h * 0.62, -d * 0.26], [0, h * 0.88, d * 0.26]], 0.009, 12, 8, bodyMat);
    ctx.addCyl(0.024, 0.024, 0.11, 14, 0, h * 0.76, d * 0.30, mats.darkMetal);
    ctx.addCyl(0.042, 0.042, 0.006, 18, 0, h * 0.76, d * 0.38, ctx.mkMat(0x111827, 0.9, 0.0), Math.PI * 0.5);
    return;
  }

  if (v === 'ring_light_tripod') {
    // Tripod 3 legs
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addTube(ctx, [[0, h * 0.34, 0], [Math.cos(a) * w * 0.46, 0.008, Math.sin(a) * d * 0.46]], 0.010, 6, 8, mats.darkMetal);
    }
    ctx.addCyl(0.010, 0.012, h * 0.76, 10, 0, h * 0.38, 0, mats.darkMetal);
    const rr = w * 0.44;
    ctx.addTorus(rr, 0.022, 12, 36, 0, h - rr - 0.02, 0, mkEmissive(ctx, colorHex, 1.9, 0.22, 0.02, true));
    // Center phone clip
    ctx.addBox(0.06, 0.11, 0.012, 0, h - rr - 0.02, 0.01, mats.darkMetal);
    ctx.addPointLight(colorHex, 1.6, 5.5, 2, 0, h - rr - 0.02, 0.16);
    return;
  }

  if (v === 'printer_compact') {
    ctx.addRoundedBox(w, h * 0.68, d * 0.84, 0.02, 2, 0, h * 0.34, 0.02, bodyMat);
    // Rear paper feed tray + white paper
    ctx.addBox(w * 0.52, h * 0.42, 0.008, 0, h * 0.78, -d * 0.34, mats.whiteMat, -0.26);
    ctx.addBox(w * 0.46, 0.012, 0.12, 0, h * 0.20, d * 0.44, mats.whiteMat);
    ctx.addBox(0.08, 0.04, 0.01, w * 0.28, h * 0.58, d * 0.44, mats.chromeMat, -0.35);
    return;
  }

  if (v === 'mech_kb_deskmat') {
    ctx.addRoundedBox(w, 0.005, d, 0.004, 2, 0, 0.0025, 0, ctx.mkMat(colorHex, 0.85, 0.02, true));
    // Compact mechanical keyboard
    ctx.addRoundedBox(w * 0.48, 0.024, d * 0.38, 0.004, 2, -w * 0.14, 0.016, 0, mats.darkMetal);
    for (let r = 0; r < 4; r++) {
      ctx.addBox(w * 0.44, 0.012, d * 0.065, -w * 0.14, 0.032, -d * 0.12 + r * d * 0.08, ctx.mkMat(r === 0 ? 0xc87d55 : 0xe5e7eb, 0.6, 0.02));
    }
    ctx.addSphere(0.030, 12, w * 0.32, 0.018, 0.02, mats.darkMetal, 0.9, 0.5, 1.5);
    return;
  }

  if (v === 'game_console_tower') {
    ctx.addBox(w * 0.34, h * 0.94, d * 0.84, 0, h * 0.47, 0, mats.darkMetal);
    [-w * 0.20, w * 0.20].forEach((sx) => {
      ctx.addRoundedBox(0.018, h, d * 0.92, 0.008, 2, sx, h * 0.5, 0, bodyMat);
    });
    ctx.addBox(0.006, h * 0.56, 0.008, -w * 0.16, h * 0.64, d * 0.42, mkEmissive(ctx, 0x38bdf8, 2.0, 0.2, 0.0, false));
    return;
  }

  if (v === 'gamepad_dock') {
    ctx.addRoundedBox(w, h * 0.28, d, 0.008, 2, 0, h * 0.14, 0, bodyMat);
    [-w * 0.24, w * 0.24].forEach((cx) => {
      ctx.addRoundedBox(w * 0.36, h * 0.42, d * 0.72, 0.012, 2, cx, h * 0.48, 0, mats.darkMetal, -0.45);
      ctx.addSphere(0.012, 8, cx - 0.014, h * 0.56, 0.022, mats.whiteMat);
      ctx.addSphere(0.012, 8, cx + 0.014, h * 0.56, 0.022, mats.whiteMat);
    });
    return;
  }

  if (v === 'soundbar_tv') {
    ctx.addRoundedBox(w, h, d, 0.024, 3, 0, h * 0.5, 0, ctx.mkPbr('fabric', colorHex, { tint: true, roughness: 0.92 }));
    ctx.addSphere(0.006, 8, w * 0.38, h * 0.5, d * 0.5 + 0.002, mkEmissive(ctx, 0x38bdf8, 1.8, 0.2, 0.0, false));
    return;
  }

  if (v === 'tv_wall_32' || v === 'tv_wall_55' || v === 'tv_wall_arm') {
    // WALL placement: back flush at z = 0, centered vertically around y = 0
    const bracketZ = v === 'tv_wall_arm' ? d * 0.46 : d * 0.34;
    if (v === 'tv_wall_arm') {
      ctx.addBox(0.14, 0.18, 0.016, 0, 0, 0.008, mats.darkMetal);
      addTube(ctx, [[0, 0, 0.016], [0, 0, bracketZ * 1.4]], 0.018, 6, 8, mats.darkMetal);
    } else {
      ctx.addBox(w * 0.36, h * 0.36, bracketZ, 0, 0, bracketZ * 0.5, mats.darkMetal);
    }
    const zScreen = v === 'tv_wall_arm' ? d * 0.78 : d * 0.74;
    ctx.addBox(w, h, 0.022, 0, 0, zScreen, bodyMat);
    ctx.addBox(w - 0.022, h - 0.026, 0.004, 0, 0, zScreen + 0.013, tvMat);
    return;
  }

  if (v === 'mini_projector') {
    ctx.addRoundedBox(w, h, d, 0.018, 3, 0, h * 0.5, 0, bodyMat);
    ctx.addCyl(h * 0.30, h * 0.32, 0.022, 20, -w * 0.14, h * 0.52, d * 0.5, mats.darkMetal, Math.PI * 0.5);
    ctx.addCyl(h * 0.22, h * 0.22, 0.024, 18, -w * 0.14, h * 0.52, d * 0.502, mkGlassMat(THREE, 0x0ea5e9, 0.72), Math.PI * 0.5);
    return;
  }

  if (v === 'wifi_router') {
    ctx.addRoundedBox(w, h * 0.22, d, 0.008, 2, 0, h * 0.11, 0, bodyMat);
    for (let i = 0; i < 4; i++) {
      const ax = -w * 0.36 + i * (w * 0.24);
      ctx.addCyl(0.005, 0.007, h * 0.80, 8, ax, h * 0.20 + h * 0.40, -d * 0.38, bodyMat);
    }
    for (let i = 0; i < 3; i++) {
      ctx.addSphere(0.004, 6, -w * 0.28 + i * 0.022, h * 0.11, d * 0.5 + 0.002, mkEmissive(ctx, 0x22c55e, 1.8, 0.2, 0.0, false));
    }
    return;
  }

  if (v === 'power_strip_floor') {
    ctx.addRoundedBox(w, h, d, 0.008, 2, 0, h * 0.5, 0, bodyMat);
    ctx.addBox(0.024, 0.012, 0.016, -w * 0.38, h + 0.002, 0, ctx.mkMat(0xef4444, 0.45, 0.05));
    for (let i = 0; i < 5; i++) {
      ctx.addBox(0.028, 0.004, 0.032, -w * 0.18 + i * 0.048, h + 0.001, 0, ctx.mkMat(0x0f172a, 0.7, 0.1));
    }
    return;
  }

  if (v === 'laptop_stand_alu') {
    ctx.addBox(w, 0.010, d * 0.90, 0, 0.005, 0, bodyMat);
    ctx.addBox(w * 0.88, 0.010, h * 0.95, 0, h * 0.48, 0, bodyMat, -0.58);
    ctx.addBox(w * 0.88, 0.010, d * 0.90, 0, h * 0.80, 0, bodyMat, 0.26);
    return;
  }

  if (v === 'monitor_light_bar') {
    ctx.addCyl(0.014, 0.014, w, 16, 0, h * 0.5, d * 0.36, mats.darkMetal, 0, 0, Math.PI * 0.5);
    ctx.addBox(w * 0.92, 0.008, 0.012, 0, h * 0.34, d * 0.36, mkEmissive(ctx, colorHex, 1.9, 0.2, 0.0, true));
    ctx.addBox(0.048, h * 0.68, d * 0.68, 0, h * 0.40, -d * 0.10, mats.darkMetal);
    ctx.addPointLight(colorHex, 0.95, 3.0, 2, 0, -0.06, d * 0.40);
    return;
  }

  if (v === 'headphone_stand_desk') {
    ctx.addCyl(w * 0.44, w * 0.48, 0.016, 20, 0, 0.008, 0, bodyMat);
    ctx.addCyl(0.009, 0.009, h * 0.84, 10, 0, h * 0.44, 0, bodyMat);
    // Headset resting on top
    ctx.addTorus(w * 0.42, 0.014, 10, 22, 0, h * 0.72, 0, mats.darkMetal, 0, 0, 0, Math.PI);
    [-w * 0.42, w * 0.42].forEach((ex) => {
      ctx.addCyl(0.036, 0.036, 0.028, 16, ex, h * 0.68, 0, mats.darkMetal, 0, 0, Math.PI * 0.5);
    });
    return;
  }

  if (v === 'keyboard_piano_61') {
    const keyY = h * 0.78;
    // X-stand
    [-w * 0.30, w * 0.30].forEach((sx) => {
      addTube(ctx, [[sx, 0.008, -d * 0.36], [sx, keyY, d * 0.32]], 0.012, 6, 8, mats.darkMetal);
      addTube(ctx, [[sx, 0.008, d * 0.36], [sx, keyY, -d * 0.32]], 0.012, 6, 8, mats.darkMetal);
    });
    // Body
    ctx.addRoundedBox(w, 0.088, d * 0.74, 0.012, 2, 0, keyY + 0.044, 0, bodyMat);
    // Keys
    ctx.addBox(w * 0.90, 0.018, d * 0.34, 0, keyY + 0.09, d * 0.14, mats.whiteMat);
    for (let i = 0; i < 15; i++) {
      if (i % 7 === 2 || i % 7 === 6) continue;
      ctx.addBox(0.018, 0.022, d * 0.20, -w * 0.40 + i * (w * 0.80 / 15), keyY + 0.104, d * 0.08, ctx.mkMat(0x111827, 0.5, 0.05));
    }
    // Music sheet stand
    ctx.addBox(w * 0.44, h * 0.22, 0.008, 0, keyY + 0.18, -d * 0.22, mats.darkMetal, -0.32);
    return;
  }

  if (v === 'guitar_acoustic_stand') {
    const wood = ctx.mkPbr('wood', colorHex, { tint: true, roughness: 0.55 });
    // A-frame stand
    [-w * 0.32, w * 0.32].forEach((sx) => {
      addTube(ctx, [[sx, 0.008, d * 0.30], [0, h * 0.38, -d * 0.28]], 0.010, 6, 8, mats.darkMetal);
    });
    // Guitar body shape (classic figure-8)
    const gs = new THREE.Shape();
    gs.moveTo(0, -0.22);
    gs.bezierCurveTo(0.20, -0.22, 0.22, -0.04, 0.11, 0.04);
    gs.bezierCurveTo(0.18, 0.10, 0.16, 0.24, 0, 0.24);
    gs.bezierCurveTo(-0.16, 0.24, -0.18, 0.10, -0.11, 0.04);
    gs.bezierCurveTo(-0.22, -0.04, -0.20, -0.22, 0, -0.22);
    const bodyGeo = new THREE.ExtrudeGeometry(gs, { depth: 0.095, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 });
    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0.26, 0.04);
    gGroup.rotation.x = -0.16;
    addMesh(gGroup, bodyGeo, wood, 0, 0, -0.045);
    addMesh(gGroup, new THREE.CylinderGeometry(0.052, 0.052, 0.01, 20), ctx.mkMat(0x1b1512, 0.9, 0.0), 0, 0.07, 0.052, Math.PI * 0.5);
    // Bridge
    addMesh(gGroup, new THREE.BoxGeometry(0.11, 0.024, 0.014), ctx.mkMat(0x3a2515, 0.7, 0.02), 0, -0.10, 0.056);
    // Neck & headstock
    addMesh(gGroup, new THREE.BoxGeometry(0.05, 0.44, 0.024), ctx.mkMat(0x4e3521, 0.65, 0.02), 0, 0.44, 0.04);
    addMesh(gGroup, new THREE.BoxGeometry(0.076, 0.14, 0.022), ctx.mkMat(0x3a2515, 0.65, 0.02), 0, 0.70, 0.036, 0.14);
    // Strings
    for (let s = -2.5; s <= 2.5; s += 1) {
      addMesh(gGroup, new THREE.CylinderGeometry(0.0014, 0.0014, 0.78, 5), mats.chromeMat, s * 0.007, 0.29, 0.058);
    }
    group.add(gGroup);
  }
}

// =============================================================================
// EXPORTS
// =============================================================================
export const DECOR_LIGHTING_BUILDERS = {
  buildWallArtOrMirror,
  buildRugOrTextile,
  buildPlantOrVase,
  buildLighting,
  buildTechUnit
};

export const RECIPES_DECOR_LIGHTING = {
  // G. PAREDE — ARTE, ESPELHOS, PAINÉIS & CORTINAS (32 itens)
  mirror_organic_lg:     { builder: 'buildWallArtOrMirror', variant: 'mirror_organic_lg' },
  mirror_organic_led:    { builder: 'buildWallArtOrMirror', variant: 'mirror_organic_led' },
  mirror_arch_lean:      { builder: 'buildWallArtOrMirror', variant: 'mirror_arch_lean' },
  mirror_grid_ind:       { builder: 'buildWallArtOrMirror', variant: 'mirror_grid_ind' },
  mirror_arch_wall:      { builder: 'buildWallArtOrMirror', variant: 'mirror_arch_wall' },
  panel_slatted_wood:    { builder: 'buildWallArtOrMirror', variant: 'panel_slatted_wood' },
  pegboard_office_blk:   { builder: 'buildWallArtOrMirror', variant: 'pegboard_office_blk' },
  pegboard_wood_kit:     { builder: 'buildWallArtOrMirror', variant: 'pegboard_wood_kit' },
  shelf_hex_trio:        { builder: 'buildWallArtOrMirror', variant: 'shelf_hex_trio' },
  shelf_box_niche:       { builder: 'buildWallArtOrMirror', variant: 'shelf_box_niche' },
  shelf_floating_140:    { builder: 'buildWallArtOrMirror', variant: 'shelf_floating_140' },
  shelf_picture_ledge:   { builder: 'buildWallArtOrMirror', variant: 'shelf_picture_ledge' },
  shelf_corner_l:        { builder: 'buildWallArtOrMirror', variant: 'shelf_corner_l' },
  hook_rail_wood_5:      { builder: 'buildWallArtOrMirror', variant: 'hook_rail_wood_5' },
  hook_rail_metal_6:     { builder: 'buildWallArtOrMirror', variant: 'hook_rail_metal_6' },
  art_abstract_lg:       { builder: 'buildWallArtOrMirror', variant: 'art_abstract_lg' },
  art_poster_music:      { builder: 'buildWallArtOrMirror', variant: 'art_poster_music' },
  art_botanical_diptych: { builder: 'buildWallArtOrMirror', variant: 'art_botanical_diptych' },
  art_map_wood:          { builder: 'buildWallArtOrMirror', variant: 'art_map_wood' },
  art_polaroid_grid:     { builder: 'buildWallArtOrMirror', variant: 'art_polaroid_grid' },
  art_canvas_terracotta: { builder: 'buildWallArtOrMirror', variant: 'art_canvas_terracotta' },
  board_cork_memo:       { builder: 'buildWallArtOrMirror', variant: 'board_cork_memo' },
  board_white_mag:       { builder: 'buildWallArtOrMirror', variant: 'board_white_mag' },
  board_chalk_menu:      { builder: 'buildWallArtOrMirror', variant: 'board_chalk_menu' },
  spice_rack_wall_wire:  { builder: 'buildWallArtOrMirror', variant: 'spice_rack_wall_wire' },
  macrame_wall_lg:       { builder: 'buildWallArtOrMirror', variant: 'macrame_wall_lg' },
  vinyl_shelf_wall:      { builder: 'buildWallArtOrMirror', variant: 'vinyl_shelf_wall' },
  curtain_blackout_win:  { builder: 'buildWallArtOrMirror', variant: 'curtain_blackout_win' },
  blind_roller_win:      { builder: 'buildWallArtOrMirror', variant: 'blind_roller_win' },
  curtain_rod_double:    { builder: 'buildWallArtOrMirror', variant: 'curtain_rod_double' },
  pennant_flag_decor:    { builder: 'buildWallArtOrMirror', variant: 'pennant_flag_decor' },
  tv_wall_50_arm:        { builder: 'buildTechUnit',        variant: 'tv_wall_arm' },

  // H. TAPETES, TÊXTEIS & DECOR GERAL (28 itens)
  rug_shaggy_200:        { builder: 'buildRugOrTextile',    variant: 'rug_shaggy_200' },
  rug_geo_scandi:        { builder: 'buildRugOrTextile',    variant: 'rug_geo_scandi' },
  rug_sisal_natural:     { builder: 'buildRugOrTextile',    variant: 'rug_sisal_natural' },
  rug_round_crochet:     { builder: 'buildRugOrTextile',    variant: 'rug_round_crochet' },
  rug_kitchen_runner:    { builder: 'buildRugOrTextile',    variant: 'rug_kitchen_runner' },
  doormat_coir:          { builder: 'buildRugOrTextile',    variant: 'doormat_coir' },
  pillow_stack_3:        { builder: 'buildRugOrTextile',    variant: 'pillow_stack_3' },
  throw_blanket_folded:  { builder: 'buildRugOrTextile',    variant: 'throw_blanket_folded' },
  basket_seagrass_lg:    { builder: 'buildRugOrTextile',    variant: 'basket_seagrass_lg' },
  basket_seagrass_md:    { builder: 'buildRugOrTextile',    variant: 'basket_seagrass_md' },
  basket_fabric_bin:     { builder: 'buildRugOrTextile',    variant: 'basket_fabric_bin' },
  vase_floor_ceramic_lg: { builder: 'buildPlantOrVase',     variant: 'vase_floor_ceramic_lg' },
  vase_trio_minimal:     { builder: 'buildPlantOrVase',     variant: 'vase_trio_minimal' },
  vase_pampas_table:     { builder: 'buildPlantOrVase',     variant: 'vase_pampas_table' },
  jug_terracotta:        { builder: 'buildPlantOrVase',     variant: 'jug_terracotta' },
  tray_mirror_perfume:   { builder: 'buildRugOrTextile',    variant: 'tray_mirror_perfume' },
  candles_scented_trio:  { builder: 'buildRugOrTextile',    variant: 'candles_scented_trio' },
  reed_diffuser:         { builder: 'buildRugOrTextile',    variant: 'reed_diffuser' },
  sculpture_knot:        { builder: 'buildRugOrTextile',    variant: 'sculpture_knot' },
  book_stack_decor:      { builder: 'buildRugOrTextile',    variant: 'book_stack_decor' },
  photo_frame_duo:       { builder: 'buildRugOrTextile',    variant: 'photo_frame_duo' },
  hourglass_glass:       { builder: 'buildRugOrTextile',    variant: 'hourglass_glass' },
  globe_desk_gold:       { builder: 'buildRugOrTextile',    variant: 'globe_desk_gold' },
  vanity_mirror_round:   { builder: 'buildRugOrTextile',    variant: 'vanity_mirror_round' },
  tray_marble_rect:      { builder: 'buildRugOrTextile',    variant: 'tray_marble_rect' },
  amber_bottles_trio:    { builder: 'buildPlantOrVase',     variant: 'amber_bottles_trio' },
  clock_digital_led:     { builder: 'buildTechUnit',        variant: 'clock_digital_led' },
  turntable_vinyl:       { builder: 'buildTechUnit',        variant: 'turntable_vinyl' },

  // I. PLANTAS, VASOS & VERDE (20 itens)
  plant_ficus_lyrata:    { builder: 'buildPlantOrVase',     variant: 'plant_ficus_lyrata' },
  plant_zz_concrete:     { builder: 'buildPlantOrVase',     variant: 'plant_zz_concrete' },
  plant_raphis_tall:     { builder: 'buildPlantOrVase',     variant: 'plant_raphis_tall' },
  plant_dracaena:        { builder: 'buildPlantOrVase',     variant: 'plant_dracaena' },
  plant_calathea_desk:   { builder: 'buildPlantOrVase',     variant: 'plant_calathea_desk' },
  plant_fern_basket:     { builder: 'buildPlantOrVase',     variant: 'plant_fern_basket' },
  plant_fern_stand:      { builder: 'buildPlantOrVase',     variant: 'plant_fern_stand' },
  plant_cactus_tall:     { builder: 'buildPlantOrVase',     variant: 'plant_cactus_tall' },
  plant_cactus_mini:     { builder: 'buildPlantOrVase',     variant: 'plant_cactus_mini' },
  plant_orchid_white:    { builder: 'buildPlantOrVase',     variant: 'plant_orchid_white' },
  plant_terrarium_geo:   { builder: 'buildPlantOrVase',     variant: 'plant_terrarium_geo' },
  plant_bonsai:          { builder: 'buildPlantOrVase',     variant: 'plant_bonsai' },
  plant_olive_tree:      { builder: 'buildPlantOrVase',     variant: 'plant_olive_tree' },
  plant_herb_wall:       { builder: 'buildPlantOrVase',     variant: 'plant_herb_wall' },
  planter_box_3_wood:    { builder: 'buildPlantOrVase',     variant: 'planter_box_3_wood' },
  plant_stand_2tier:     { builder: 'buildPlantOrVase',     variant: 'plant_stand_2tier' },
  plant_basil_pot:       { builder: 'buildPlantOrVase',     variant: 'plant_basil_pot' },
  watering_can_copper:   { builder: 'buildPlantOrVase',     variant: 'watering_can_copper' },
  vase_sunflowers:       { builder: 'buildPlantOrVase',     variant: 'vase_sunflowers' },
  vase_pampas_floor:     { builder: 'buildPlantOrVase',     variant: 'vase_pampas_floor' },

  // J. ILUMINAÇÃO — MESA, PISO, PAREDE & TETO (24 itens)
  lamp_mushroom_retro:   { builder: 'buildLighting',        variant: 'lamp_mushroom_retro' },
  lamp_pleated_wood:     { builder: 'buildLighting',        variant: 'lamp_pleated_wood' },
  lamp_orb_glass:        { builder: 'buildLighting',        variant: 'lamp_orb_glass' },
  lamp_architect_arm:    { builder: 'buildLighting',        variant: 'lamp_architect_arm' },
  lamp_sunset_proj:      { builder: 'buildLighting',        variant: 'lamp_sunset_proj' },
  lamp_salt_himalaya:    { builder: 'buildLighting',        variant: 'lamp_salt_himalaya' },
  candle_led_set:        { builder: 'buildLighting',        variant: 'candle_led_set' },
  lamp_floor_tripod:     { builder: 'buildLighting',        variant: 'lamp_floor_tripod' },
  lamp_floor_corner_rgb: { builder: 'buildLighting',        variant: 'lamp_floor_corner_rgb' },
  lamp_floor_slim_bar:   { builder: 'buildLighting',        variant: 'lamp_floor_slim_bar' },
  neon_desk_moon:        { builder: 'buildLighting',        variant: 'neon_desk_moon' },
  led_strip_ceiling:     { builder: 'buildLighting',        variant: 'led_strip_ceiling' },
  sconce_updown_blk:     { builder: 'buildLighting',        variant: 'sconce_updown_blk' },
  sconce_bedside_arm:    { builder: 'buildLighting',        variant: 'sconce_bedside_arm' },
  neon_sign_wall:        { builder: 'buildLighting',        variant: 'neon_sign_wall' },
  string_lights_globe:   { builder: 'buildLighting',        variant: 'string_lights_globe' },
  light_bar_under_cab:   { builder: 'buildLighting',        variant: 'light_bar_under_cab' },
  mirror_bar_camarim:    { builder: 'buildLighting',        variant: 'mirror_bar_camarim' },
  pendant_ind_metal:     { builder: 'buildLighting',        variant: 'pendant_ind_metal' },
  pendant_rattan_boho:   { builder: 'buildLighting',        variant: 'pendant_rattan_boho' },
  pendant_double_globe:  { builder: 'buildLighting',        variant: 'pendant_double_globe' },
  track_light_3spot:     { builder: 'buildLighting',        variant: 'track_light_3spot' },
  plafon_wood_round:     { builder: 'buildLighting',        variant: 'plafon_wood_round' },
  chandelier_sputnik:    { builder: 'buildLighting',        variant: 'chandelier_sputnik' },

  // K. TECH, HOME OFFICE & MÚSICA (24 itens)
  pc_ultrawide_arm:      { builder: 'buildTechUnit',        variant: 'pc_ultrawide_arm' },
  pc_dual_monitor:       { builder: 'buildTechUnit',        variant: 'pc_dual_monitor' },
  pc_tower_glass_rgb:    { builder: 'buildTechUnit',        variant: 'pc_tower_glass_rgb' },
  laptop_mouse_set:      { builder: 'buildTechUnit',        variant: 'laptop_mouse_set' },
  tablet_stand:          { builder: 'buildTechUnit',        variant: 'tablet_stand' },
  smart_speaker_echo:    { builder: 'buildTechUnit',        variant: 'smart_speaker_echo' },
  studio_monitors_pair:  { builder: 'buildTechUnit',        variant: 'studio_monitors_pair' },
  mic_condenser_arm:     { builder: 'buildTechUnit',        variant: 'mic_condenser_arm' },
  ring_light_tripod:     { builder: 'buildTechUnit',        variant: 'ring_light_tripod' },
  printer_compact:       { builder: 'buildTechUnit',        variant: 'printer_compact' },
  mech_kb_deskmat:       { builder: 'buildTechUnit',        variant: 'mech_kb_deskmat' },
  game_console_tower:    { builder: 'buildTechUnit',        variant: 'game_console_tower' },
  gamepad_dock:          { builder: 'buildTechUnit',        variant: 'gamepad_dock' },
  soundbar_tv:           { builder: 'buildTechUnit',        variant: 'soundbar_tv' },
  tv_wall_32:            { builder: 'buildTechUnit',        variant: 'tv_wall_32' },
  tv_wall_55:            { builder: 'buildTechUnit',        variant: 'tv_wall_55' },
  mini_projector:        { builder: 'buildTechUnit',        variant: 'mini_projector' },
  wifi_router:           { builder: 'buildTechUnit',        variant: 'wifi_router' },
  power_strip_floor:     { builder: 'buildTechUnit',        variant: 'power_strip_floor' },
  laptop_stand_alu:      { builder: 'buildTechUnit',        variant: 'laptop_stand_alu' },
  monitor_light_bar:     { builder: 'buildTechUnit',        variant: 'monitor_light_bar' },
  headphone_stand_desk:  { builder: 'buildTechUnit',        variant: 'headphone_stand_desk' },
  keyboard_piano_61:     { builder: 'buildTechUnit',        variant: 'keyboard_piano_61' },
  guitar_acoustic_stand: { builder: 'buildTechUnit',        variant: 'guitar_acoustic_stand' }
};
