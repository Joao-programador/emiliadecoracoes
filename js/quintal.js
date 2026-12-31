export function createQuintal(THREE, options = {}) {
  const {
    includeLights = false,
    castShadows = true,
    receiveShadows = true,
    showCeiling = true,
    spawnFurnitureInRoot = false,
    includeWindowBlades = false,
  } = options;

  const DIM = {
    minX: -0.85,
    maxX: 1.1,
    width: 1.95,
    depth: 2.15,
    height: 2.45,
    wallT: 0.15,
    tileHeight: 1.95,
    eastTileHeight: 2.08,
    doorW: 0.83,
    doorH: 2.08,
    winCenterZ: -1.582,
    winW: 0.62,
    winH: 0.56,
    winSill: 1.565,
  };

  const bounds = {
    width: DIM.width,
    depth: DIM.depth,
    height: DIM.height,
    minX: DIM.minX,
    maxX: DIM.maxX,
    minZ: -DIM.depth,
    maxZ: 0,
  };

  const openings = [
    {
      id: "op_door_quarto",
      type: "door",
      wall: "south",
      centerLocal: [0, 1.04, 0],
      width: DIM.doorW,
      height: DIM.doorH,
      sillHeight: 0,
      connectsTo: "quarto",
    },
    {
      id: "op_window_banheiro",
      type: "window",
      wall: "east",
      centerLocal: [DIM.maxX, DIM.winSill + DIM.winH * 0.5, DIM.winCenterZ],
      width: DIM.winW,
      height: DIM.winH,
      sillHeight: DIM.winSill,
      connectsTo: "banheiro",
    },
  ];

  const trackedTextures = [];
  const trackedMaterials = [];
  const trackedGeometries = [];

  function trackTex(tex) {
    tex.userData = { ...(tex.userData || {}), shared: true };
    trackedTextures.push(tex);
    return tex;
  }

  function trackMat(mat) {
    mat.userData = { ...(mat.userData || {}), shared: true };
    trackedMaterials.push(mat);
    return mat;
  }

  function trackGeo(geo) {
    geo.userData = { ...(geo.userData || {}), shared: true };
    trackedGeometries.push(geo);
    return geo;
  }

  function markTintable(mesh) {
    if (mesh) mesh.userData.tintable = true;
    return mesh;
  }

  function makeSeededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function applyShadowFlags(obj, cast = castShadows, receive = receiveShadows) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
    return obj;
  }

  // ---------- TEXTURAS PROCEDURAIS ----------

  function createWallTileTextures({
    spanWidth = 2.25,
    wallHeight = DIM.height,
    tileLimitY = DIM.tileHeight,
    includeFaucetPatch = false,
    includeOutletChip = false,
    seed = 101,
  }) {
    const w = 1024;
    const h = 1024;
    const rand = makeSeededRand(seed);

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = w;
    colorCanvas.height = h;
    const ctx = colorCanvas.getContext("2d");

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bctx = bumpCanvas.getContext("2d");

    const tileTopPx = Math.round((1 - tileLimitY / wallHeight) * h);

    // 1. Faixa superior de reboco escurecido e mofo
    ctx.fillStyle = "#5b5e58";
    ctx.fillRect(0, 0, w, tileTopPx + 14);
    bctx.fillStyle = "#888888";
    bctx.fillRect(0, 0, w, tileTopPx + 14);

    for (let i = 0; i < 420; i++) {
      const rx = rand() * w;
      const ry = rand() * (tileTopPx + 22);
      const rad = 8 + rand() * 55;
      const tone = Math.floor(24 + rand() * 68);
      const alpha = 0.14 + rand() * 0.34;
      ctx.fillStyle = `rgba(${tone}, ${tone + 3}, ${tone - 2}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();

      const bt = Math.floor(70 + rand() * 110);
      bctx.fillStyle = `rgba(${bt}, ${bt}, ${bt}, 0.28)`;
      bctx.beginPath();
      bctx.arc(rx, ry, rad * 0.7, 0, Math.PI * 2);
      bctx.fill();
    }

    // Manchas brancas de salitre/cal na faixa mofada
    for (let i = 0; i < 65; i++) {
      const rx = rand() * w;
      const ry = tileTopPx * (0.25 + rand() * 0.75);
      const rad = 6 + rand() * 24;
      ctx.fillStyle = `rgba(182, 185, 178, ${0.12 + rand() * 0.22})`;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Área azulejada (azulejo retangular vertical ~0.33m x 0.48m)
    ctx.fillStyle = "#c9cbca";
    ctx.fillRect(0, tileTopPx, w, h - tileTopPx);
    bctx.fillStyle = "#d8d8d8";
    bctx.fillRect(0, tileTopPx, w, h - tileTopPx);

    const tileW = 0.33;
    const tileH = 0.48;
    const cols = Math.max(1, Math.round(spanWidth / tileW));
    const colPx = w / cols;
    const rowPx = (tileH / wallHeight) * h;

    // Veios cinza-escuro verticais característicos do azulejo das fotos
    for (let r = 0; tileTopPx + r * rowPx < h; r++) {
      const y0 = tileTopPx + r * rowPx;
      const y1 = Math.min(h, y0 + rowPx);
      for (let c = 0; c < cols; c++) {
        const x0 = c * colPx;
        const baseLum = 194 + Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${baseLum}, ${baseLum + 1}, ${baseLum})`;
        ctx.fillRect(x0 + 2, y0 + 2, colPx - 4, y1 - y0 - 4);

        // Veios finos rajados
        const streakCount = 16 + Math.floor(rand() * 14);
        for (let s = 0; s < streakCount; s++) {
          const sx = x0 + 6 + rand() * (colPx - 12);
          const sy = y0 + 6 + rand() * (y1 - y0 - 12);
          const len = 18 + rand() * 75;
          const slant = (rand() - 0.5) * 16;
          ctx.strokeStyle = `rgba(105, 110, 112, ${0.14 + rand() * 0.24})`;
          ctx.lineWidth = 0.8 + rand() * 1.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(
            sx + slant * 0.5 + (rand() - 0.5) * 10,
            sy + len * 0.5,
            sx + slant,
            Math.min(y1 - 4, sy + len)
          );
          ctx.stroke();
        }
      }
    }

    // Rejuntes verticais e horizontais
    ctx.strokeStyle = "#4d504c";
    ctx.lineWidth = 3;
    bctx.strokeStyle = "#282828";
    bctx.lineWidth = 4;

    for (let c = 0; c <= cols; c++) {
      const x = c * colPx;
      ctx.beginPath();
      ctx.moveTo(x, tileTopPx);
      ctx.lineTo(x, h);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(x, tileTopPx);
      bctx.lineTo(x, h);
      bctx.stroke();
    }

    for (let y = tileTopPx; y <= h; y += rowPx) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(w, y);
      bctx.stroke();
    }

    // Pátina / umidade nos rejuntes superiores e rodapé
    for (let i = 0; i < 38; i++) {
      const x = rand() * w;
      const y = tileTopPx + rand() * 55;
      const rad = 6 + rand() * 20;
      ctx.fillStyle = `rgba(74, 78, 60, ${0.14 + rand() * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const gradBottom = ctx.createLinearGradient(0, h - 75, 0, h);
    gradBottom.addColorStop(0, "rgba(45, 48, 40, 0)");
    gradBottom.addColorStop(1, "rgba(40, 44, 36, 0.34)");
    ctx.fillStyle = gradBottom;
    ctx.fillRect(0, h - 75, w, 75);

    // 3. Detalhe fiel da parede leste: azulejo faltando / reboco com musgo atrás da torneira
    if (includeFaucetPatch) {
      const px0 = Math.round((0.06 / spanWidth) * w);
      const px1 = Math.round((0.4 / spanWidth) * w);
      const py0 = Math.round((1 - 1.38 / wallHeight) * h);
      const py1 = Math.round((1 - 0.88 / wallHeight) * h);

      ctx.fillStyle = "#5c605a";
      ctx.fillRect(px0, py0, px1 - px0, py1 - py0);
      bctx.fillStyle = "#484848";
      bctx.fillRect(px0, py0, px1 - px0, py1 - py0);

      for (let i = 0; i < 160; i++) {
        const rx = px0 + rand() * (px1 - px0);
        const ry = py0 + rand() * (py1 - py0);
        const rad = 4 + rand() * 18;
        const isMoss = rand() < 0.28;
        ctx.fillStyle = isMoss
          ? `rgba(76, 86, 48, ${0.25 + rand() * 0.35})`
          : `rgba(${48 + Math.floor(rand() * 75)}, ${50 + Math.floor(rand() * 75)}, ${48 + Math.floor(rand() * 70)}, ${0.25 + rand() * 0.4})`;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = `rgba(${30 + Math.floor(rand() * 90)}, ${30 + Math.floor(rand() * 90)}, ${30 + Math.floor(rand() * 90)}, 0.45)`;
        bctx.beginPath();
        bctx.arc(rx, ry, rad * 0.8, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    // 4. Pequena quebra de argamassa acima da tomada na parede leste
    if (includeOutletChip) {
      const cx = Math.round((0.92 / spanWidth) * w);
      const cy = Math.round((1 - 1.13 / wallHeight) * h);
      ctx.fillStyle = "#585b52";
      ctx.beginPath();
      ctx.ellipse(cx + 8, cy, 24, 15, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const colorTex = trackTex(new THREE.CanvasTexture(colorCanvas));
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.ClampToEdgeWrapping;
    colorTex.anisotropy = 4;

    const bumpTex = trackTex(new THREE.CanvasTexture(bumpCanvas));
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.ClampToEdgeWrapping;

    return { colorTex, bumpTex };
  }

  function createFloorTextures() {
    const w = 1024;
    const h = 1024;
    const rand = makeSeededRand(303);

    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = w;
    colorCanvas.height = h;
    const ctx = colorCanvas.getContext("2d");

    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bctx = bumpCanvas.getContext("2d");

    // Base cerâmica bege antiderrapante (maior parte do quintal)
    ctx.fillStyle = "#a89d86";
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = "#9a9a9a";
    bctx.fillRect(0, 0, w, h);

    // Granulado antiderrapante no piso bege
    for (let i = 0; i < 6500; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const lum = 128 + Math.floor(rand() * 58);
      ctx.fillStyle = `rgba(${lum}, ${lum - 8}, ${lum - 24}, 0.35)`;
      ctx.fillRect(x, y, 2, 2);
      bctx.fillStyle = rand() > 0.5 ? "rgba(180,180,180,0.35)" : "rgba(110,110,110,0.35)";
      bctx.fillRect(x, y, 2, 2);
    }

    // Faixa de pisos cinza-claro perto da porta e sob o tanque
    // PlaneGeometry UV: u=0 -> minX (-0.85), u=1 -> maxX (+1.10)
    // v=0 -> z=0 (south) no canto inferior do canvas (y=h), v=1 -> z=-2.15 (north) no topo (y=0)
    const zToCanvasY = (z) => h * (1 - (-z / DIM.depth));
    const xToCanvasX = (x) => w * ((x - DIM.minX) / DIM.width);

    function drawGrayPatch(x0, x1, zNear, zFar) {
      const px0 = xToCanvasX(x0);
      const px1 = xToCanvasX(x1);
      const py0 = zToCanvasY(zFar);
      const py1 = zToCanvasY(zNear);
      ctx.fillStyle = "#c5c7c3";
      ctx.fillRect(px0, py0, px1 - px0, py1 - py0);

      for (let i = 0; i < 120; i++) {
        const sx = px0 + rand() * (px1 - px0);
        const sy = py0 + rand() * (py1 - py0);
        ctx.fillStyle = `rgba(148, 152, 150, ${0.1 + rand() * 0.16})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 6 + rand() * 20, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Área cinza clara sob o tanque e junto à porta (visível nas fotos 1, 4 e 5)
    drawGrayPatch(0.16, 1.1, 0, -0.95);
    drawGrayPatch(-0.85, -0.35, 0, -0.78);

    // Grade de rejuntes (~0.36m x 0.36m)
    const stepX = (0.36 / DIM.width) * w;
    const stepY = (0.36 / DIM.depth) * h;

    ctx.strokeStyle = "#524e46";
    ctx.lineWidth = 4;
    bctx.strokeStyle = "#2b2b2b";
    bctx.lineWidth = 5;

    for (let x = 0; x <= w; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.lineTo(x, h);
      bctx.stroke();
    }

    for (let y = h; y >= 0; y -= stepY) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(w, y);
      bctx.stroke();
    }

    // Leve escurecimento de umidade junto às paredes
    const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, w * 0.72);
    edgeGrad.addColorStop(0, "rgba(0,0,0,0)");
    edgeGrad.addColorStop(1, "rgba(32, 34, 28, 0.28)");
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, w, h);

    // Faixa estreita da soleira junto ao vão da porta (z = 0)
    const doorX0 = xToCanvasX(-DIM.doorW * 0.5);
    const doorX1 = xToCanvasX(DIM.doorW * 0.5);
    ctx.fillStyle = "#8a786b";
    ctx.fillRect(doorX0, h - 18, doorX1 - doorX0, 18);

    const colorTex = trackTex(new THREE.CanvasTexture(colorCanvas));
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = 4;

    const bumpTex = trackTex(new THREE.CanvasTexture(bumpCanvas));

    return { colorTex, bumpTex };
  }

  function createCeilingTexture() {
    const size = 512;
    const rand = makeSeededRand(505);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#222422";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 360; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 54;
      const v = Math.floor(20 + rand() * 38);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v}, ${0.15 + rand() * 0.3})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------- MATERIAIS COMPARTILHADOS ----------

  const southNorthSpan = DIM.width + DIM.wallT * 2;
  const southTex = createWallTileTextures({
    spanWidth: southNorthSpan,
    wallHeight: DIM.height,
    tileLimitY: DIM.tileHeight,
    seed: 101,
  });
  southTex.colorTex.repeat.set(1 / southNorthSpan, 1 / DIM.height);
  southTex.colorTex.offset.set(-(DIM.minX - DIM.wallT) / southNorthSpan, 0);
  southTex.bumpTex.repeat.copy(southTex.colorTex.repeat);
  southTex.bumpTex.offset.copy(southTex.colorTex.offset);

  const westTex = createWallTileTextures({
    spanWidth: DIM.depth,
    wallHeight: DIM.height,
    tileLimitY: DIM.tileHeight,
    seed: 202,
  });
  westTex.colorTex.repeat.set(1 / DIM.depth, 1 / DIM.height);
  westTex.bumpTex.repeat.copy(westTex.colorTex.repeat);

  const eastTex = createWallTileTextures({
    spanWidth: DIM.depth,
    wallHeight: DIM.height,
    tileLimitY: DIM.eastTileHeight,
    includeFaucetPatch: true,
    includeOutletChip: true,
    seed: 404,
  });
  eastTex.colorTex.repeat.set(1 / DIM.depth, 1 / DIM.height);
  eastTex.bumpTex.repeat.copy(eastTex.colorTex.repeat);

  const floorTex = createFloorTextures();
  const ceilingTex = createCeilingTexture();

  const wallMatSouthNorth = trackMat(
    new THREE.MeshStandardMaterial({
      map: southTex.colorTex,
      bumpMap: southTex.bumpTex,
      bumpScale: 0.012,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const wallMatWest = trackMat(
    new THREE.MeshStandardMaterial({
      map: westTex.colorTex,
      bumpMap: westTex.bumpTex,
      bumpScale: 0.012,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const wallMatEast = trackMat(
    new THREE.MeshStandardMaterial({
      map: eastTex.colorTex,
      bumpMap: eastTex.bumpTex,
      bumpScale: 0.014,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const wallOuterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8e8d87,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const beamTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8e9186,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex.colorTex,
      bumpMap: floorTex.bumpTex,
      bumpScale: 0.01,
      roughness: 0.76,
      metalness: 0.03,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: ceilingTex,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7bec4,
      roughness: 0.35,
      metalness: 0.78,
    })
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6dc,
      roughness: 0.22,
      metalness: 0.88,
    })
  );

  const pvcWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5d4cc,
      roughness: 0.62,
      metalness: 0.04,
    })
  );

  const pvcBrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x706c68,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const blueValveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a69a8,
      roughness: 0.5,
      metalness: 0.08,
    })
  );

  const frostedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe3e6,
      roughness: 0.42,
      metalness: 0.05,
      transmission: 0.35,
      transparent: true,
      opacity: 0.52,
    })
  );

  // ---------- CASCA ARQUITETÔNICA (SHELL) ----------

  const root = new THREE.Group();
  root.name = "quintal_root";

  const shellGroup = new THREE.Group();
  shellGroup.name = "quintal_shell";
  root.add(shellGroup);

  // Piso (topo exato em y = 0)
  const floorThickness = 0.08;
  const floorGroup = new THREE.Group();
  floorGroup.name = "floor";
  floorGroup.userData = { isFloor: true, room: "quintal" };

  const floorTopGeo = trackGeo(new THREE.PlaneGeometry(DIM.width, DIM.depth));
  floorTopGeo.rotateX(-Math.PI / 2);
  const floorTopMesh = new THREE.Mesh(floorTopGeo, floorMat);
  floorTopMesh.position.set((DIM.minX + DIM.maxX) * 0.5, 0, -DIM.depth * 0.5);
  floorTopMesh.userData = { isFloor: true, room: "quintal" };
  floorGroup.add(floorTopMesh);

  const floorSlabGeo = trackGeo(
    new THREE.BoxGeometry(DIM.width + DIM.wallT * 2, floorThickness, DIM.depth + DIM.wallT * 2)
  );
  const floorSlabMesh = new THREE.Mesh(floorSlabGeo, wallOuterMat);
  floorSlabMesh.position.set((DIM.minX + DIM.maxX) * 0.5, -floorThickness * 0.5 - 0.001, -DIM.depth * 0.5);
  floorSlabMesh.userData = { isFloor: true, room: "quintal" };
  floorGroup.add(floorSlabMesh);
  applyShadowFlags(floorGroup, false, receiveShadows);
  shellGroup.add(floorGroup);

  // Cobertura / Laje (y = DIM.height)
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = "ceiling";
  ceilingGroup.userData = { isCeiling: true, room: "quintal" };
  ceilingGroup.visible = Boolean(showCeiling);

  const slabH = 0.12;
  const ceilingGeo = trackGeo(
    new THREE.BoxGeometry(DIM.width + DIM.wallT * 2, slabH, DIM.depth + DIM.wallT * 2)
  );
  const ceilingMesh = new THREE.Mesh(ceilingGeo, [
    wallOuterMat,
    wallOuterMat,
    wallOuterMat,
    ceilingMat,
    wallOuterMat,
    wallOuterMat,
  ]);
  ceilingMesh.position.set((DIM.minX + DIM.maxX) * 0.5, DIM.height + slabH * 0.5, -DIM.depth * 0.5);
  ceilingMesh.userData = { isCeiling: true, room: "quintal" };
  ceilingGroup.add(ceilingMesh);
  applyShadowFlags(ceilingGroup, castShadows, receiveShadows);
  shellGroup.add(ceilingGroup);

  // Parede SOUTH (z = 0, extrudada para +Z, vão aberto da porta do quarto sem folha)
  const southShape = new THREE.Shape();
  const sxMin = DIM.minX - DIM.wallT;
  const sxMax = DIM.maxX + 0.012;
  const dHalf = DIM.doorW * 0.5;
  southShape.moveTo(sxMin, 0);
  southShape.lineTo(-dHalf, 0);
  southShape.lineTo(-dHalf, DIM.doorH);
  southShape.lineTo(dHalf, DIM.doorH);
  southShape.lineTo(dHalf, 0);
  southShape.lineTo(sxMax, 0);
  southShape.lineTo(sxMax, DIM.height);
  southShape.lineTo(sxMin, DIM.height);
  southShape.closePath();

  const southGeo = trackGeo(
    new THREE.ExtrudeGeometry(southShape, { depth: 0.012, bevelEnabled: false })
  );
  const wallSouth = new THREE.Group();
  wallSouth.name = "wall_south";
  wallSouth.userData = { isWall: true, wallNormal: [0, 0, -1], room: "quintal" };
  const wallSouthMesh = new THREE.Mesh(southGeo, [wallMatSouthNorth, wallOuterMat]);
  wallSouthMesh.position.set(0, 0, -0.012);
  wallSouthMesh.userData = { isWall: true, wallNormal: [0, 0, -1], room: "quintal" };
  wallSouth.add(wallSouthMesh);
  applyShadowFlags(wallSouth);
  shellGroup.add(wallSouth);

  // Parede NORTH (z = -depth, extrudada para -Z)
  const northShape = new THREE.Shape();
  northShape.moveTo(sxMin, 0);
  northShape.lineTo(sxMax, 0);
  northShape.lineTo(sxMax, DIM.height);
  northShape.lineTo(sxMin, DIM.height);
  northShape.closePath();

  const northGeo = trackGeo(
    new THREE.ExtrudeGeometry(northShape, { depth: DIM.wallT, bevelEnabled: false })
  );
  const wallNorth = new THREE.Group();
  wallNorth.name = "wall_north";
  wallNorth.userData = { isWall: true, wallNormal: [0, 0, 1], room: "quintal" };
  const wallNorthMesh = new THREE.Mesh(northGeo, [wallMatSouthNorth, wallOuterMat]);
  wallNorthMesh.position.set(0, 0, -DIM.depth - DIM.wallT);
  wallNorthMesh.userData = { isWall: true, wallNormal: [0, 0, 1], room: "quintal" };
  wallNorth.add(wallNorthMesh);
  applyShadowFlags(wallNorth);
  shellGroup.add(wallNorth);

  // Parede WEST (x = minX, extrudada para -X)
  const westShape = new THREE.Shape();
  westShape.moveTo(0, 0);
  westShape.lineTo(DIM.depth, 0);
  westShape.lineTo(DIM.depth, DIM.height);
  westShape.lineTo(0, DIM.height);
  westShape.closePath();

  const westGeo = trackGeo(
    new THREE.ExtrudeGeometry(westShape, { depth: DIM.wallT, bevelEnabled: false })
  );
  const wallWest = new THREE.Group();
  wallWest.name = "wall_west";
  wallWest.userData = { isWall: true, wallNormal: [1, 0, 0], room: "quintal" };
  const wallWestMesh = new THREE.Mesh(westGeo, [wallMatWest, wallOuterMat]);
  wallWestMesh.position.set(DIM.minX, 0, -DIM.depth);
  wallWestMesh.rotation.y = -Math.PI / 2;
  wallWestMesh.userData = { isWall: true, wallNormal: [1, 0, 0], room: "quintal" };
  wallWest.add(wallWestMesh);
  applyShadowFlags(wallWest);
  shellGroup.add(wallWest);

  // Parede EAST (x = maxX, extrudada para +X, com abertura real da basculante do banheiro e viga superior)
  const eastShape = new THREE.Shape();
  eastShape.moveTo(0, 0);
  eastShape.lineTo(DIM.depth, 0);
  eastShape.lineTo(DIM.depth, DIM.height);
  eastShape.lineTo(0, DIM.height);
  eastShape.closePath();

  const wx0 = -DIM.winCenterZ - DIM.winW * 0.5;
  const wx1 = -DIM.winCenterZ + DIM.winW * 0.5;
  const wy0 = DIM.winSill;
  const wy1 = DIM.winSill + DIM.winH;

  const winHole = new THREE.Path();
  winHole.moveTo(wx0, wy0);
  winHole.lineTo(wx1, wy0);
  winHole.lineTo(wx1, wy1);
  winHole.lineTo(wx0, wy1);
  winHole.closePath();
  eastShape.holes.push(winHole);

  const eastGeo = trackGeo(
    new THREE.ExtrudeGeometry(eastShape, { depth: 0.012, bevelEnabled: false })
  );
  const wallEast = new THREE.Group();
  wallEast.name = "wall_east";
  wallEast.userData = { isWall: true, wallNormal: [-1, 0, 0], room: "quintal" };

  const wallEastMesh = new THREE.Mesh(eastGeo, [wallMatEast, wallOuterMat]);
  wallEastMesh.position.set(DIM.maxX, 0, 0);
  wallEastMesh.rotation.y = Math.PI / 2;
  wallEastMesh.userData = { isWall: true, wallNormal: [-1, 0, 0], room: "quintal" };
  wallEast.add(wallEastMesh);

  // Viga/saliência azulejada superior na parede do banheiro (visível na foto 3)
  const beamW = 0.11;
  const beamH = 0.17;
  const beamGeo = trackGeo(new THREE.BoxGeometry(beamW, beamH, DIM.depth));
  const beamMesh = new THREE.Mesh(beamGeo, beamTileMat);
  beamMesh.position.set(DIM.maxX - beamW * 0.5, DIM.eastTileHeight + beamH * 0.5, -DIM.depth * 0.5);
  beamMesh.userData = { isWall: true, wallNormal: [-1, 0, 0], room: "quintal" };
  wallEast.add(beamMesh);

  applyShadowFlags(wallEast);
  shellGroup.add(wallEast);

  // ---------- DETALHES FIXOS (FIXED DECOR) ----------

  const fixedDecor = [];
  const fixedGroup = new THREE.Group();
  fixedGroup.name = "quintal_fixed_decor";
  root.add(fixedGroup);

  function addFixed(obj) {
    applyShadowFlags(obj, castShadows, receiveShadows);
    fixedGroup.add(obj);
    fixedDecor.push(obj);
    return obj;
  }

  // 1. Janela Basculante de Alumínio no vão da parede EAST (animável)
  const windowPivotBlades = [];
  const winGroup = new THREE.Group();
  winGroup.name = "fixed_basculante_banheiro";
  winGroup.position.set(DIM.maxX + 0.006, DIM.winSill + DIM.winH * 0.5, DIM.winCenterZ);

  const frameThick = 0.025;
  const frameDepth = 0.022;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, frameThick, DIM.winW)), aluminumMat);
  topBar.position.y = DIM.winH * 0.5 - frameThick * 0.5;
  const botBar = topBar.clone();
  botBar.position.y = -DIM.winH * 0.5 + frameThick * 0.5;
  const leftBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(frameDepth, DIM.winH, frameThick)), aluminumMat);
  leftBar.position.z = -DIM.winW * 0.5 + frameThick * 0.5;
  const rightBar = leftBar.clone();
  rightBar.position.z = DIM.winW * 0.5 - frameThick * 0.5;
  winGroup.add(topBar, botBar, leftBar, rightBar);

  // Haste lateral de acionamento
  const lever = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.005, 0.005, DIM.winH * 0.78, 8)),
    aluminumMat
  );
  lever.position.set(-0.02, -0.02, -DIM.winW * 0.5 + 0.04);
  winGroup.add(lever);

  // 3 folhas basculantes horizontais com vidro canelado translúcido
  const bladeCount = 3;
  const innerH = DIM.winH - frameThick * 2;
  const bladeH = innerH / bladeCount;
  const bladeW = DIM.winW - frameThick * 2 - 0.01;
  const bladeFrameGeo = trackGeo(new THREE.BoxGeometry(0.014, bladeH - 0.008, bladeW));
  const bladeGlassGeo = trackGeo(new THREE.BoxGeometry(0.005, bladeH - 0.026, bladeW - 0.02));
  const bladeRailGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.014, bladeW));

  if (includeWindowBlades) {
    for (let i = 0; i < bladeCount; i++) {
      const pivot = new THREE.Group();
      const py = -innerH * 0.5 + bladeH * (i + 0.5);
      pivot.position.set(0, py, 0);

      const glass = new THREE.Mesh(bladeGlassGeo, frostedGlassMat);
      const railTop = new THREE.Mesh(bladeRailGeo, aluminumMat);
      railTop.position.y = (bladeH - 0.016) * 0.5;
      const railBot = new THREE.Mesh(bladeRailGeo, aluminumMat);
      railBot.position.y = -(bladeH - 0.016) * 0.5;
      const sideL = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.015, bladeH - 0.01, 0.012)),
        aluminumMat
      );
      sideL.position.z = -bladeW * 0.5 + 0.006;
      const sideR = sideL.clone();
      sideR.position.z = bladeW * 0.5 - 0.006;

      pivot.add(glass, railTop, railBot, sideL, sideR);
      winGroup.add(pivot);
      windowPivotBlades.push(pivot);
    }
  }
  bladeFrameGeo.dispose();
  addFixed(winGroup);

  function setDoorOpen(openingId, amount) {
    if (openingId !== "op_window_banheiro") return;
    const clamped = Math.max(0, Math.min(1, Number(amount) || 0));
    const angle = clamped * 1.05; // até ~60 graus
    for (const blade of windowPivotBlades) {
      blade.rotation.z = angle;
    }
  }
  setDoorOpen("op_window_banheiro", 0.42);

  // 2. Torneira do tanque na parede EAST (sobre o reboco exposto)
  const faucetGroup = new THREE.Group();
  faucetGroup.name = "fixed_torneira_tanque";
  faucetGroup.position.set(DIM.maxX, 1.06, -0.25);

  const escutcheon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.016, 12)),
    chromeMat
  );
  escutcheon.rotation.z = Math.PI / 2;
  escutcheon.position.x = -0.008;

  const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.085, 10)), chromeMat);
  body.rotation.z = Math.PI / 2;
  body.position.x = -0.05;

  const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.009, 0.075, 10)), pvcWhiteMat);
  spout.position.set(-0.092, -0.028, 0);
  spout.rotation.z = -0.32;

  const handleStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8)), chromeMat);
  handleStem.position.set(-0.055, 0.022, 0);

  const handleCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.012, 0.016)), pvcWhiteMat);
  handleCross.position.set(-0.055, 0.038, 0);

  const machineTap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.045, 8)),
    chromeMat
  );
  machineTap.position.set(-0.035, 0.032, 0.022);
  machineTap.rotation.x = 0.6;

  faucetGroup.add(escutcheon, body, spout, handleStem, handleCross, machineTap);
  addFixed(faucetGroup);

  // 3. Sifão e tubulação PVC sob o tanque indo para a parede SOUTH
  const siphonGroup = new THREE.Group();
  siphonGroup.name = "fixed_sifao_tanque";

  const drainNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.026, 0.04, 12)), pvcWhiteMat);
  drainNut.position.set(0.86, 0.56, -0.29);

  const vertPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 12)), pvcWhiteMat);
  vertPipe.position.set(0.86, 0.32, -0.29);

  const elbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 10, 10)), pvcWhiteMat);
  elbow.position.set(0.86, 0.08, -0.29);

  const horizPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.021, 0.021, 0.29, 12)), pvcWhiteMat);
  horizPipe.rotation.x = Math.PI / 2;
  horizPipe.position.set(0.86, 0.08, -0.145);

  const wallFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 12)),
    pvcWhiteMat
  );
  wallFlange.rotation.x = Math.PI / 2;
  wallFlange.position.set(0.86, 0.08, -0.021);

  siphonGroup.add(drainNut, vertPipe, elbow, horizPipe, wallFlange);
  addFixed(siphonGroup);

  // 4. Tubulação aérea PVC acima da viga na parede EAST (visível na foto 3)
  const pipesGroup = new THREE.Group();
  pipesGroup.name = "fixed_tubulacao_aerea";

  const mainPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 12)), pvcWhiteMat);
  mainPipe.rotation.x = Math.PI / 2;
  mainPipe.position.set(DIM.maxX - 0.075, 2.31, -0.69);

  const mainElbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 10)), pvcWhiteMat);
  mainElbow.position.set(DIM.maxX - 0.075, 2.31, -1.38);

  const mainStub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 10)), pvcWhiteMat);
  mainStub.rotation.z = Math.PI / 2;
  mainStub.position.set(DIM.maxX - 0.025, 2.31, -1.38);

  // Tubos finos de água fria + registro azul perto do canto norte-leste
  const thinVert1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)), pvcBrownMat);
  thinVert1.position.set(DIM.maxX - 0.09, 2.34, -1.86);
  const thinHoriz = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 8)), pvcBrownMat);
  thinHoriz.rotation.x = Math.PI / 2;
  thinHoriz.position.set(DIM.maxX - 0.09, 2.38, -1.99);
  const thinVert2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8)), pvcBrownMat);
  thinVert2.position.set(DIM.maxX - 0.09, 2.29, -2.11);
  const valveHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.016, 0.055)), blueValveMat);
  valveHandle.position.set(DIM.maxX - 0.105, 2.28, -1.86);

  pipesGroup.add(mainPipe, mainElbow, mainStub, thinVert1, thinHoriz, thinVert2, valveHandle);
  addFixed(pipesGroup);

  // 5. Tomada elétrica branca na parede EAST (entre o tanque e a basculante)
  const outletGroup = new THREE.Group();
  outletGroup.name = "fixed_tomada_east";
  outletGroup.position.set(DIM.maxX - 0.005, 1.07, -0.92);

  const outletPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.12, 0.082)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe9eae7, roughness: 0.45 }))
  );
  const outletSocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.014, 0.044, 0.036)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd4d6d2, roughness: 0.5 }))
  );
  outletGroup.add(outletPlate, outletSocket);
  addFixed(outletGroup);

  // 6. Gancho com cordinha na parede EAST (à esquerda da basculante)
  const hookGroup = new THREE.Group();
  hookGroup.name = "fixed_gancho_cordinha";
  hookGroup.position.set(DIM.maxX - 0.008, 1.72, -1.87);

  const hookNail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.025, 8)), pvcBrownMat);
  hookNail.rotation.z = Math.PI / 2;
  const cordPivot = new THREE.Group();
  cordPivot.position.set(-0.01, 0, 0);
  const cordMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3631, roughness: 0.85 }));
  const cordGeo = trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.34, 6));
  const cordL = new THREE.Mesh(cordGeo, cordMat);
  cordL.position.set(0, -0.17, -0.008);
  cordL.rotation.x = 0.04;
  const cordR = new THREE.Mesh(cordGeo, cordMat);
  cordR.position.set(0, -0.17, 0.008);
  cordR.rotation.x = -0.04;
  cordPivot.add(cordL, cordR);
  hookGroup.add(hookNail, cordPivot);
  addFixed(hookGroup);

  // 7. Ralo quadrado discreto no piso
  const drainGroup = new THREE.Group();
  drainGroup.name = "fixed_ralo_piso";
  drainGroup.position.set(0.76, 0.002, -1.78);
  const drainFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.004, 0.11)), aluminumMat);
  const drainDark = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.088, 0.005, 0.088)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x222526, roughness: 0.9 }))
  );
  drainGroup.add(drainFrame, drainDark);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.006, 0.007)), aluminumMat);
    slat.position.z = i * 0.016;
    drainGroup.add(slat);
  }
  addFixed(drainGroup);

  // ---------- FÁBRICAS DE ITENS INTERATIVOS (CATALOG FACTORIES) ----------

  function createTanqueFactory(T) {
    const group = new T.Group();
    group.name = "qt_tanque_01";
    // mountType: "wall" -> pivô no centro da face traseira (min.z === 0), projeta para +Z
    const W = 0.52;
    const H = 0.3;
    const D = 0.44;

    const resinMat = new T.MeshStandardMaterial({
      color: 0xeceef0,
      roughness: 0.36,
      metalness: 0.05,
    });
    const innerShadowMat = new T.MeshStandardMaterial({
      color: 0xd9dcdf,
      roughness: 0.48,
      metalness: 0.04,
    });
    const metalDrainMat = new T.MeshStandardMaterial({
      color: 0x7b8288,
      roughness: 0.32,
      metalness: 0.8,
    });

    // Painel traseiro encostado em z = 0
    const backWall = markTintable(new T.Mesh(new T.BoxGeometry(W, H * 0.92, 0.028), resinMat));
    backWall.position.set(0, 0.01, 0.014);
    group.add(backWall);

    // Dois furos/parafusos pretos no topo do painel traseiro
    const boltMat = new T.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.6 });
    for (const bx of [-0.11, 0.11]) {
      const bolt = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.012, 8), boltMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, 0.115, 0.029);
      group.add(bolt);
    }

    // Paredes laterais da cuba (afunilando levemente para baixo)
    const sideGeo = new T.BoxGeometry(0.026, H * 0.86, D - 0.03);
    const leftSide = markTintable(new T.Mesh(sideGeo, resinMat));
    leftSide.position.set(-W * 0.5 + 0.013, 0.005, D * 0.5);
    const rightSide = markTintable(new T.Mesh(sideGeo, resinMat));
    rightSide.position.set(W * 0.5 - 0.013, 0.005, D * 0.5);
    group.add(leftSide, rightSide);

    // Parede frontal inclinada + aba superior
    const frontWall = markTintable(new T.Mesh(new T.BoxGeometry(W, H * 0.82, 0.028), resinMat));
    frontWall.position.set(0, 0.005, D - 0.024);
    frontWall.rotation.x = 0.16;
    group.add(frontWall);

    // Borda superior envolvente (y = +H/2 = +0.15)
    const rimFront = markTintable(new T.Mesh(new T.BoxGeometry(W + 0.02, 0.022, 0.042), resinMat));
    rimFront.position.set(0, H * 0.5 - 0.011, D - 0.014);
    const rimL = markTintable(new T.Mesh(new T.BoxGeometry(0.036, 0.022, D), resinMat));
    rimL.position.set(-W * 0.5 + 0.008, H * 0.5 - 0.011, D * 0.5);
    const rimR = markTintable(rimL.clone());
    rimR.position.x = W * 0.5 - 0.008;
    group.add(rimFront, rimL, rimR);

    // Fundo da cuba
    const bottom = new T.Mesh(new T.BoxGeometry(W - 0.05, 0.024, D - 0.08), innerShadowMat);
    bottom.position.set(0, -H * 0.5 + 0.03, D * 0.44);
    group.add(bottom);

    // Esfregador canelado inclinado na parte frontal interna
    const scrubBase = new T.Mesh(new T.BoxGeometry(W - 0.14, 0.016, 0.16), innerShadowMat);
    scrubBase.position.set(-0.04, -0.02, D - 0.11);
    scrubBase.rotation.x = -0.58;
    group.add(scrubBase);

    for (let i = 0; i < 6; i++) {
      const rib = new T.Mesh(new T.CylinderGeometry(0.005, 0.005, W - 0.16, 6), resinMat);
      rib.rotation.z = Math.PI / 2;
      rib.position.set(-0.04, -0.06 + i * 0.024, D - 0.16 + i * 0.018);
      group.add(rib);
    }

    // Porta-sabonete com divisória no canto direito (+X, junto à parede south)
    const soapTray = markTintable(new T.Mesh(new T.BoxGeometry(0.11, 0.018, 0.16), resinMat));
    soapTray.position.set(W * 0.5 - 0.075, 0.085, D - 0.11);
    const soapDiv = markTintable(new T.Mesh(new T.BoxGeometry(0.1, 0.024, 0.012), resinMat));
    soapDiv.position.set(W * 0.5 - 0.075, 0.098, D - 0.11);
    group.add(soapTray, soapDiv);

    // Válvula/ralo no fundo da cuba
    const valve = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.008, 12), metalDrainMat);
    valve.position.set(0, -H * 0.5 + 0.044, D * 0.36);
    group.add(valve);

    group.userData = {
      id: "qt_tanque_01",
      name: "Tanque de Lavar",
      room: "quintal",
      category: "lavanderia",
      mountType: "wall",
      movable: false,
      wallSide: "east",
      size: { w: W, h: H, d: D },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#eceef0",
    };
    return group;
  }

  function createVassouraFactory(T) {
    const group = new T.Group();
    group.name = "qt_vassoura_01";
    // mountType: "floor", min.y === 0
    const bristleMat = new T.MeshStandardMaterial({ color: 0xb5b8bc, roughness: 0.92 });
    const headMat = new T.MeshStandardMaterial({ color: 0x22252a, roughness: 0.55 });
    const poleMat = new T.MeshStandardMaterial({ color: 0x6c737c, roughness: 0.4, metalness: 0.5 });

    const bristles = markTintable(new T.Mesh(new T.BoxGeometry(0.26, 0.09, 0.055), bristleMat));
    bristles.position.set(0, 0.045, 0);

    const head = markTintable(new T.Mesh(new T.BoxGeometry(0.27, 0.048, 0.062), headMat));
    head.position.set(0, 0.114, 0);

    const pole = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1.2, 10), poleMat);
    pole.position.set(0, 0.72, -0.02);
    pole.rotation.x = -0.06;

    const cap = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.05, 10), headMat);
    cap.position.set(0, 1.3, -0.055);
    cap.rotation.x = -0.06;

    group.add(bristles, head, pole, cap);
    group.userData = {
      id: "qt_vassoura_01",
      name: "Vassoura",
      room: "quintal",
      category: "acessorios",
      mountType: "floor",
      movable: true,
      wallSide: "south",
      size: { w: 0.28, h: 1.32, d: 0.14 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#525860",
    };
    return group;
  }

  function createRodoFactory(T) {
    const group = new T.Group();
    group.name = "qt_rodo_01";
    const bodyMat = new T.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.55 });
    const rubberMat = new T.MeshStandardMaterial({ color: 0x16181a, roughness: 0.85 });
    const stubMat = new T.MeshStandardMaterial({ color: 0x8d9399, roughness: 0.45, metalness: 0.4 });

    const blade = markTintable(new T.Mesh(new T.BoxGeometry(0.34, 0.036, 0.044), bodyMat));
    blade.position.set(0, 0.022, 0);

    const rubber = new T.Mesh(new T.BoxGeometry(0.34, 0.012, 0.024), rubberMat);
    rubber.position.set(0, 0.006, 0.022);

    const socket = new T.Mesh(new T.CylinderGeometry(0.013, 0.015, 0.11, 8), stubMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.set(0, 0.03, -0.06);

    group.add(blade, rubber, socket);
    group.userData = {
      id: "qt_rodo_01",
      name: "Rodo de Limpeza",
      room: "quintal",
      category: "acessorios",
      mountType: "floor",
      movable: true,
      wallSide: null,
      size: { w: 0.34, h: 0.06, d: 0.16 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#2c3035",
    };
    return group;
  }

  function createGalaoFactory(T) {
    const group = new T.Group();
    group.name = "qt_galao_agua_01";

    const bottleMat = new T.MeshPhysicalMaterial({
      color: 0xaad0ea,
      roughness: 0.2,
      metalness: 0.02,
      transparent: true,
      opacity: 0.72,
    });
    const labelMat = new T.MeshStandardMaterial({ color: 0x2a66ad, roughness: 0.48 });
    const capMat = new T.MeshStandardMaterial({ color: 0x1e4c8f, roughness: 0.42 });

    const body = markTintable(new T.Mesh(new T.CylinderGeometry(0.088, 0.09, 0.22, 16), bottleMat));
    body.position.y = 0.11;

    const shoulder = markTintable(new T.Mesh(new T.CylinderGeometry(0.032, 0.088, 0.07, 16), bottleMat));
    shoulder.position.y = 0.255;

    const neck = markTintable(new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.024, 12), bottleMat));
    neck.position.y = 0.3;

    const cap = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.018, 12), capMat);
    cap.position.y = 0.314;

    const label = markTintable(new T.Mesh(new T.CylinderGeometry(0.091, 0.091, 0.09, 16, 1, true), labelMat));
    label.position.y = 0.125;

    group.add(body, shoulder, neck, cap, label);
    group.userData = {
      id: "qt_galao_agua_01",
      name: "Galão 5L",
      room: "quintal",
      category: "lavanderia",
      mountType: "floor",
      movable: true,
      wallSide: null,
      size: { w: 0.18, h: 0.32, d: 0.18 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#3b7ab8",
    };
    return group;
  }

  function createFrascosFactory(T) {
    const group = new T.Group();
    group.name = "qt_frascos_limpeza_01";

    // Frasco verde largo (detergente/amaciante)
    const greenMat = new T.MeshStandardMaterial({ color: 0x456b4d, roughness: 0.45 });
    const greenBottle = markTintable(new T.Mesh(new T.CylinderGeometry(0.048, 0.052, 0.19, 12), greenMat));
    greenBottle.position.set(-0.06, 0.095, 0.03);
    const greenCap = new T.Mesh(
      new T.CylinderGeometry(0.018, 0.02, 0.025, 10),
      new T.MeshStandardMaterial({ color: 0x26412c, roughness: 0.4 })
    );
    greenCap.position.set(-0.06, 0.202, 0.03);

    // Frasco aerosol roxo/vinho com tampa branca
    const purpleMat = new T.MeshStandardMaterial({ color: 0x8f3f71, roughness: 0.38, metalness: 0.18 });
    const whiteMat = new T.MeshStandardMaterial({ color: 0xededeb, roughness: 0.45 });
    const purpleCan = markTintable(new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.18, 12), purpleMat));
    purpleCan.position.set(0.05, 0.09, 0.05);
    const purpleCap = new T.Mesh(new T.CylinderGeometry(0.026, 0.028, 0.032, 12), whiteMat);
    purpleCap.position.set(0.05, 0.196, 0.05);

    // Frasco rosa com borrifador branco
    const pinkMat = new T.MeshStandardMaterial({ color: 0xd13882, roughness: 0.42 });
    const pinkBody = markTintable(new T.Mesh(new T.CylinderGeometry(0.034, 0.04, 0.15, 12), pinkMat));
    pinkBody.position.set(0.01, 0.075, -0.06);
    const sprayHead = new T.Mesh(new T.BoxGeometry(0.028, 0.04, 0.065), whiteMat);
    sprayHead.position.set(0.01, 0.175, -0.05);

    // Frasquinho laranja pequeno
    const orangeCan = new T.Mesh(
      new T.CylinderGeometry(0.022, 0.022, 0.11, 10),
      new T.MeshStandardMaterial({ color: 0xd86b24, roughness: 0.45 })
    );
    orangeCan.position.set(0.1, 0.055, -0.02);

    group.add(greenBottle, greenCap, purpleCan, purpleCap, pinkBody, sprayHead, orangeCan);
    group.userData = {
      id: "qt_frascos_limpeza_01",
      name: "Frascos de Limpeza",
      room: "quintal",
      category: "lavanderia",
      mountType: "floor",
      movable: true,
      wallSide: null,
      size: { w: 0.26, h: 0.24, d: 0.22 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#8f3f71",
    };
    return group;
  }

  const cachedBagCanvas = document.createElement("canvas");
  cachedBagCanvas.width = 128;
  cachedBagCanvas.height = 128;
  const cachedBagCtx = cachedBagCanvas.getContext("2d");
  cachedBagCtx.fillStyle = "#dad8dd";
  cachedBagCtx.fillRect(0, 0, 128, 128);
  cachedBagCtx.fillStyle = "#8a2d6b";
  for (let i = 0; i < 128; i += 28) {
    cachedBagCtx.fillRect(i, 0, 11, 128);
  }
  const cachedBagTex = trackTex(new THREE.CanvasTexture(cachedBagCanvas));
  cachedBagTex.colorSpace = THREE.SRGBColorSpace;

  function createSacolaFactory(T) {
    const group = new T.Group();
    group.name = "qt_saco_plastico_01";

    const bagMat = new T.MeshStandardMaterial({
      map: cachedBagTex,
      roughness: 0.55,
      metalness: 0.04,
    });

    const body = markTintable(new T.Mesh(new T.DodecahedronGeometry(0.135, 1), bagMat));
    body.scale.set(1.05, 0.72, 0.96);
    body.position.y = 0.095;

    const knot = markTintable(new T.Mesh(new T.ConeGeometry(0.055, 0.075, 7), bagMat));
    knot.position.set(0, 0.195, 0);
    knot.rotation.x = 0.15;

    group.add(body, knot);
    group.userData = {
      id: "qt_saco_plastico_01",
      name: "Sacola de Limpeza",
      room: "quintal",
      category: "acessorios",
      mountType: "floor",
      movable: true,
      wallSide: null,
      size: { w: 0.28, h: 0.22, d: 0.26 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#d9d7dc",
    };
    return group;
  }

  function createBaldePretoFactory(T) {
    const group = new T.Group();
    group.name = "qt_balde_preto_01";

    const bucketMat = new T.MeshStandardMaterial({
      color: 0x1d1f22,
      roughness: 0.52,
      metalness: 0.08,
    });
    const wireMat = new T.MeshStandardMaterial({
      color: 0x9aa1a8,
      roughness: 0.35,
      metalness: 0.8,
    });

    const outer = markTintable(new T.Mesh(new T.CylinderGeometry(0.138, 0.105, 0.25, 18, 1, true), bucketMat));
    outer.material.side = T.DoubleSide;
    outer.position.y = 0.125;

    const bottom = markTintable(new T.Mesh(new T.CylinderGeometry(0.105, 0.105, 0.012, 18), bucketMat));
    bottom.position.y = 0.006;

    const rim = markTintable(new T.Mesh(new T.TorusGeometry(0.139, 0.008, 8, 20), bucketMat));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.25;

    const handle = new T.Mesh(new T.TorusGeometry(0.135, 0.004, 6, 18, Math.PI), wireMat);
    handle.position.y = 0.24;
    handle.rotation.x = 1.1;

    group.add(outer, bottom, rim, handle);
    group.userData = {
      id: "qt_balde_preto_01",
      name: "Balde Preto",
      room: "quintal",
      category: "lavanderia",
      mountType: "floor",
      movable: true,
      wallSide: null,
      size: { w: 0.28, h: 0.26, d: 0.28 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#1d1f22",
    };
    return group;
  }

  function createPocheteFactory(T) {
    const group = new T.Group();
    group.name = "qt_pochete_01";
    // mountType: "surface", min.y === 0

    const fabricMat = new T.MeshStandardMaterial({ color: 0x1f2023, roughness: 0.85 });
    const accentMat = new T.MeshStandardMaterial({ color: 0xd95724, roughness: 0.72 });

    const pouch = markTintable(new T.Mesh(new T.BoxGeometry(0.22, 0.08, 0.11), fabricMat));
    pouch.position.set(0, 0.04, 0);

    const stripe = new T.Mesh(new T.BoxGeometry(0.224, 0.014, 0.02), accentMat);
    stripe.position.set(0, 0.068, 0.048);

    const strap = new T.Mesh(new T.BoxGeometry(0.04, 0.012, 0.12), fabricMat);
    strap.position.set(-0.11, 0.01, 0.02);
    strap.rotation.z = 0.4;

    group.add(pouch, stripe, strap);
    group.userData = {
      id: "qt_pochete_01",
      name: "Pochete Preta",
      room: "quintal",
      category: "acessorios",
      mountType: "surface",
      movable: true,
      wallSide: null,
      size: { w: 0.24, h: 0.1, d: 0.12 },
      isSurface: false,
      surfaceHeight: null,
      baseColor: "#1f2023",
    };
    return group;
  }

  const catalogFactories = {
    qt_tanque_01: createTanqueFactory,
    qt_vassoura_01: createVassouraFactory,
    qt_rodo_01: createRodoFactory,
    qt_galao_agua_01: createGalaoFactory,
    qt_frascos_limpeza_01: createFrascosFactory,
    qt_saco_plastico_01: createSacolaFactory,
    qt_balde_preto_01: createBaldePretoFactory,
    qt_pochete_01: createPocheteFactory,
  };

  // ---------- INSTANCIAÇÃO DOS ITENS EM FURNITURE ----------

  const furniture = [];
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = "quintal_furniture";
  root.add(furnitureGroup);

  function placeItem(factoryKey, pos, rotY = 0) {
    const item = catalogFactories[factoryKey](THREE);
    item.position.set(pos[0], pos[1], pos[2]);
    item.rotation.y = rotY;
    applyShadowFlags(item, castShadows, receiveShadows);
    furnitureGroup.add(item);
    furniture.push(item);
    return item;
  }

  if (spawnFurnitureInRoot) {
    placeItem("qt_tanque_01", [DIM.maxX, 0.72, -0.29], -Math.PI / 2);
    placeItem("qt_vassoura_01", [0.54, 0, -0.1], 0.25);
    placeItem("qt_rodo_01", [0.64, 0, -0.56], 0.55);
    placeItem("qt_galao_agua_01", [0.46, 0, -0.68], 0.4);
    placeItem("qt_frascos_limpeza_01", [0.68, 0, -0.72], -0.3);
    placeItem("qt_saco_plastico_01", [0.34, 0, -0.44], 0.7);
    placeItem("qt_balde_preto_01", [0.18, 0, -0.82], 0);
    placeItem("qt_pochete_01", [0.76, 0.86, -0.53], -1.1);
  }

  // ---------- ILUMINAÇÃO (LIGHTS GROUP) ----------

  const lightsGroup = new THREE.Group();
  lightsGroup.name = "quintal_lights";

  const hemiLight = new THREE.HemisphereLight(0xeef3f8, 0x585550, 0.65);
  hemiLight.position.set((DIM.minX + DIM.maxX) * 0.5, DIM.height - 0.05, -DIM.depth * 0.5);
  lightsGroup.add(hemiLight);

  const ceilingLight = new THREE.PointLight(0xf4f7fc, 1.4, 5.5, 1.6);
  ceilingLight.position.set((DIM.minX + DIM.maxX) * 0.5, DIM.height - 0.13, -DIM.depth * 0.5);
  ceilingLight.castShadow = false;
  lightsGroup.add(ceilingLight);

  if (includeLights) {
    root.add(lightsGroup);
  }

  // ---------- UPDATE & DISPOSE ----------

  let elapsed = 0;
  function update(delta = 0) {
    elapsed += delta;
    cordPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.015;
  }

  function dispose() {
    const seenGeo = new Set(trackedGeometries);
    const seenMat = new Set(trackedMaterials);
    const seenTex = new Set(trackedTextures);

    root.traverse((obj) => {
      if (obj.geometry) seenGeo.add(obj.geometry);
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          seenMat.add(m);
          if (m.map) seenTex.add(m.map);
          if (m.bumpMap) seenTex.add(m.bumpMap);
          if (m.roughnessMap) seenTex.add(m.roughnessMap);
        }
      }
    });

    for (const geo of seenGeo) geo.dispose();
    for (const mat of seenMat) mat.dispose();
    for (const tex of seenTex) tex.dispose();
  }

  return {
    root,
    shell: {
      floor: floorGroup,
      ceiling: ceilingGroup,
      walls: {
        north: wallNorth,
        south: wallSouth,
        east: wallEast,
        west: wallWest,
      },
      openings,
    },
    furniture,
    fixedDecor,
    lightsGroup,
    ceilingLight,
    hemiLight,
    bounds,
    openings,
    catalogFactories,
    setDoorOpen,
    update,
    dispose,
  };
}