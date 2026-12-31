// =============================================================================
// FÁBRICA PROCEDURAL 3D DE MÓVEIS, ORIGINAIS E DECORAÇÕES (FASE 1)
// =============================================================================
import { getMeta } from './catalog.js';
import { addContactShadow } from './materials.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FURNITURE_BUILDERS, RECIPES_FURNITURE } from './builders_furniture.js';
import { APPLIANCES_BATH_BUILDERS, RECIPES_APPLIANCES_BATH } from './builders_appliances_bath.js';
import { DECOR_LIGHTING_BUILDERS, RECIPES_DECOR_LIGHTING } from './builders_decor_lighting.js';
import { BOTANICAL_BUILDERS, RECIPES_BOTANICAL } from './builders_botanical.js';
import { SHELVES_DECOR_BUILDERS, RECIPES_SHELVES_DECOR } from './builders_shelves_decor.js';
import { buildCustomArchetypeModel } from './custom_catalog.js';

export const PARAMETRIC_BUILDERS = {
  ...FURNITURE_BUILDERS,
  ...APPLIANCES_BATH_BUILDERS,
  ...DECOR_LIGHTING_BUILDERS,
  ...BOTANICAL_BUILDERS,
  ...SHELVES_DECOR_BUILDERS
};

export const MODEL_RECIPES = {
  ...RECIPES_FURNITURE,
  ...RECIPES_APPLIANCES_BATH,
  ...RECIPES_DECOR_LIGHTING,
  ...RECIPES_BOTANICAL,
  ...RECIPES_SHELVES_DECOR
};

export function applySelectiveTint(group, colorHex, meta, forceCollect = false) {
  const tintMats = [];
  const shouldTintNow = Boolean(colorHex && meta && colorHex.toLowerCase() !== meta.defaultColor.toLowerCase());
  const clonedMap = new Map();

  group.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    if (obj.userData?.tintable !== true && obj.material.userData?.tintable !== true) return;
    if (!shouldTintNow && !forceCollect) return;

    const srcMat = obj.material;
    let cloned = clonedMap.get(srcMat);
    if (!cloned) {
      cloned = srcMat.clone();
      cloned.userData = { ...(srcMat.userData || {}), shared: false, tintable: true };
      clonedMap.set(srcMat, cloned);
      tintMats.push(cloned);
    }
    obj.material = cloned;
    if (shouldTintNow) cloned.color.set(colorHex);
  });

  return tintMats;
}

export function createModelBuilder({ THREE, cozinhaApi, banheiroApi, quintalApi, sharedTex }) {
  const { texToucan, texBotanical, texBathmatPlaid, createPbrMaterial } = sharedTex;

  return function buildModel(catalogId, colorHex, opts = {}) {
    const { forPreview = false } = opts;
    const meta = getMeta(catalogId);

    // Itens da cozinha usam as fábricas oficiais de createCozinha
    if (catalogId.startsWith('cz_') && cozinhaApi.catalogFactories[catalogId]) {
      const g = cozinhaApi.catalogFactories[catalogId](THREE);
      const tintMats = applySelectiveTint(g, colorHex, meta, false);
      if (!forPreview && meta?.placement === 'floor' && catalogId !== 'cz_bicicleta') {
        addContactShadow(g, meta.w, meta.d);
      }
      return { group: g, tintMats, lights: [] };
    }

    // Itens do banheiro usam as fábricas oficiais de createBanheiro
    if (catalogId.startsWith('bn_') && banheiroApi.catalogFactories[catalogId]) {
      const g = banheiroApi.catalogFactories[catalogId](THREE);
      g.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      const tintMats = applySelectiveTint(g, colorHex, meta, false);
      if (!forPreview && meta?.placement === 'floor') {
        addContactShadow(g, meta.w, meta.d);
      }
      return { group: g, tintMats, lights: [] };
    }

    // Itens do quintal usam as fábricas oficiais de createQuintal
    if (catalogId.startsWith('qt_') && quintalApi?.catalogFactories[catalogId]) {
      const g = quintalApi.catalogFactories[catalogId](THREE);
      g.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      const tintMats = applySelectiveTint(g, colorHex, meta, false);
      if (!forPreview && meta?.placement === 'floor') {
        addContactShadow(g, meta.w, meta.d);
      }
      return { group: g, tintMats, lights: [] };
    }

    const group = new THREE.Group();
    const tintMats = [];
    const lights = [];

    const mkMat = (col, rough = 0.65, metal = 0.05, tint = false) => {
      const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
      if (tint) {
        m.userData.tintable = true;
        tintMats.push(m);
      }
      return m;
    };
    const mkPbr = (preset, col, mOpts = {}) => {
      const m = createPbrMaterial(preset, col, mOpts);
      if (mOpts.tint) tintMats.push(m);
      return m;
    };
    const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };
    const addRoundedBox = (w, h, d, r, seg, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
      const safeR = Math.min(r, w * 0.44, h * 0.44, d * 0.44);
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, safeR), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };
    const addCyl = (rt, rb, h, seg, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };
    const addPointLight = (col, intensity, dist, decay, x, y, z) => {
      if (forPreview) return null;
      const pt = new THREE.PointLight(col, intensity, dist, decay);
      pt.position.set(x, y, z);
      group.add(pt);
      lights.push(pt);
      return pt;
    };

    const mainMat    = mkPbr('wood', colorHex, { tint: true, roughness: 0.72, metalness: 0.04 });
    const fabricMat  = mkPbr('fabric', colorHex, { tint: true });
    const rugMat     = mkPbr('rug', colorHex, { tint: true });
    const metalMat   = mkPbr('metal', colorHex, { tint: true, roughness: 0.34, metalness: 0.76 });
    const darkMetal  = mkPbr('metal', '#27313d', { roughness: 0.36, metalness: 0.78 });
    const chromeMat  = mkPbr('metal', '#dce2e8', { roughness: 0.16, metalness: 0.92 });
    const goldMat    = mkPbr('metal', '#d4af37', { roughness: 0.24, metalness: 0.88 });
    const warmWood   = mkPbr('wood', '#b99062', { roughness: 0.72, metalness: 0.03 });
    const whiteMat   = mkMat('#f4f4f5', 0.48, 0.04);
    const glassMat   = new THREE.MeshStandardMaterial({ color: '#dce8f2', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.42 });
    const leafMat1   = mkMat('#3f7a4c', 0.68, 0.02);
    const leafMat2   = mkMat('#5b9a5b', 0.66, 0.02);
    const screenMat  = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.08, metalness: 0.65 });

    // Despacho para itens customizados criados pela Arquiteta IA
    if (meta?.isCustom) {
      const addSphere = (r, seg, x, y, z, mat, sx = 1, sy = 1, sz = 1) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.75))), mat);
        m.position.set(x, y, z);
        if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
        return m;
      };
      const addTorus = (r, tube, radSeg, tubSeg, x, y, z, mat, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, radSeg, tubSeg, arc), mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
        return m;
      };
      const ctx = {
        THREE, RoundedBoxGeometry, group,
        w: meta.w, d: meta.d, h: meta.h,
        colorHex, placement: meta.placement, forPreview,
        tintMats, lights,
        mkMat, mkPbr, addBox, addRoundedBox, addCyl, addSphere, addTorus, addPointLight,
        mats: { mainMat, fabricMat, rugMat, metalMat, darkMetal, chromeMat, goldMat, warmWood, whiteMat, glassMat, leafMat1, leafMat2, screenMat },
        textures: { texToucan, texBotanical, texBathmatPlaid }
      };
      buildCustomArchetypeModel(ctx, meta);
      if (!forPreview && meta.placement === 'floor' && meta.archetype !== 'rug') {
        addContactShadow(group, meta.w, meta.d);
      }
      return { group, tintMats, lights };
    }

    // Despacho declarativo via MODEL_RECIPES para os 334 itens do catálogo expandido
    const recipe = MODEL_RECIPES[catalogId];
    if (recipe && PARAMETRIC_BUILDERS[recipe.builder] && meta) {
      const addSphere = (r, seg, x, y, z, mat, sx = 1, sy = 1, sz = 1) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.75))), mat);
        m.position.set(x, y, z);
        if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
        return m;
      };
      const addTorus = (r, tube, radSeg, tubSeg, x, y, z, mat, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, radSeg, tubSeg, arc), mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
        return m;
      };
      const ctx = {
        THREE, RoundedBoxGeometry, group,
        w: meta.w, d: meta.d, h: meta.h,
        colorHex, placement: meta.placement, forPreview,
        tintMats, lights,
        mkMat, mkPbr, addBox, addRoundedBox, addCyl, addSphere, addTorus, addPointLight,
        mats: { mainMat, fabricMat, rugMat, metalMat, darkMetal, chromeMat, goldMat, warmWood, whiteMat, glassMat, leafMat1, leafMat2, screenMat },
        textures: { texToucan, texBotanical, texBathmatPlaid }
      };
      PARAMETRIC_BUILDERS[recipe.builder](ctx, recipe);
      const isFlatMat = catalogId.startsWith('rug_') || catalogId === 'orig_bathmat' || catalogId === 'doormat_coir' || catalogId === 'yoga_mat_flat' || catalogId === 'bath_mat_plush';
      if (!forPreview && meta.placement === 'floor' && !isFlatMat) {
        addContactShadow(group, meta.w, meta.d);
      }
      return { group, tintMats, lights };
    }

    switch (catalogId) {
      // ==================== ORIGINAIS DO QUARTO ====================
      case 'orig_bed': {
        addRoundedBox(1.88, 0.30, 0.88, 0.015, 2, 0, 0.20, 0, whiteMat);
        [[-0.86, -0.38], [0.86, -0.38], [-0.86, 0.38], [0.86, 0.38]].forEach(([px, pz]) => {
          addCyl(0.025, 0.02, 0.06, 10, px, 0.03, pz, darkMetal);
        });
        addBox(0.14, 0.028, 0.025, 0.32, 0.28, -0.45, darkMetal);
        const sheetMat = mkPbr('fabric', colorHex, { tint: true });
        addRoundedBox(1.90, 0.20, 0.90, 0.03, 3, 0, 0.45, 0, sheetMat);
        const pillowMat = mkPbr('fabric', '#a9d1cc');
        addRoundedBox(0.42, 0.14, 0.58, 0.035, 3, 0.68, 0.60, 0.02, pillowMat, 0, 0.08, 0.12);
        addRoundedBox(0.38, 0.12, 0.52, 0.025, 3, -0.66, 0.59, 0.12, mkPbr('fabric', '#9c84a8'));
        break;
      }
      case 'orig_bookcase': {
        addBox(0.86, 0.025, 0.32, 0, 1.64, 0, mainMat);
        addBox(0.86, 0.025, 0.32, 0, 0.06, 0, mainMat);
        addBox(0.024, 1.58, 0.31, -0.418, 0.85, 0, mainMat);
        addBox(0.024, 1.58, 0.31,  0.418, 0.85, 0, mainMat);
        addBox(0.84, 1.58, 0.015, 0, 0.85, -0.15, mainMat);
        [0.44, 0.72, 1.02, 1.32].forEach(y => addBox(0.82, 0.02, 0.30, 0, y, 0, mainMat));
        addBox(0.02, 0.62, 0.30, -0.12, 1.33, 0, mainMat);
        addBox(0.02, 0.58, 0.30,  0.14, 0.73, 0, mainMat);
        addBox(0.40, 0.37, 0.02, -0.205, 0.25, 0.15, mainMat);
        addBox(0.40, 0.37, 0.02,  0.205, 0.25, 0.15, mainMat);
        [[-0.36, -0.11], [0.36, -0.11], [-0.36, 0.11], [0.36, 0.11]].forEach(([px, pz]) => {
          addBox(0.05, 0.05, 0.05, px, 0.025, pz, warmWood);
        });
        const bookColors = ['#7f1d1d', '#991b1b', '#1e3a8a', '#eab308', '#0f766e', '#dc2626', '#334155', '#f59e0b'];
        for (let i = 0; i < 8; i++) {
          addBox(0.032, 0.21 + (i % 3) * 0.02, 0.17, -0.05 + i * 0.052, 1.44, 0.02, mkMat(bookColors[i % bookColors.length], 0.6));
        }
        for (let i = 0; i < 7; i++) {
          addBox(0.03, 0.20 + (i % 2) * 0.03, 0.16, -0.36 + i * 0.04, 1.43, 0.02, mkMat(bookColors[(i + 3) % bookColors.length], 0.6));
          addBox(0.032, 0.21, 0.16, -0.05 + i * 0.045, 1.14, 0.02, mkMat(bookColors[(i + 2) % bookColors.length], 0.6));
        }
        addCyl(0.09, 0.07, 0.12, 12, 0.02, 1.71, 0.02, mkMat('#7c4a32', 0.8));
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const r = 0.08 + (i % 3) * 0.07;
          const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), i % 2 ? leafMat1 : leafMat2);
          m.position.set(0.02 + Math.cos(ang) * r, 1.78 + (i % 3) * 0.04 - (i > 10 ? 0.12 : 0), 0.04 + Math.sin(ang) * r * 0.7);
          m.scale.set(1.2, 0.75, 1);
          m.castShadow = true;
          group.add(m);
        }
        break;
      }
      case 'orig_shoerack': {
        [[-0.27, -0.12], [0.27, -0.12], [-0.27, 0.12], [0.27, 0.12]].forEach(([px, pz]) => {
          addCyl(0.008, 0.008, 0.96, 8, px, 0.48, pz, mainMat);
        });
        const shoeCols = ['#e2e8f0', '#334155', '#d4a5a5', '#1e293b', '#94a3b8'];
        for (let lvl = 0; lvl < 5; lvl++) {
          const y = 0.10 + lvl * 0.19;
          addBox(0.55, 0.012, 0.25, 0, y, 0, mainMat);
          addBox(0.11, 0.08, 0.20, -0.14, y + 0.048, 0, mkMat(shoeCols[lvl % shoeCols.length], 0.8));
          addBox(0.11, 0.08, 0.20,  0.11, y + 0.048, 0.01, mkMat(shoeCols[(lvl + 2) % shoeCols.length], 0.8));
        }
        break;
      }
      case 'orig_backpacks': {
        addBox(0.30, 0.28, 0.24, -0.62, 0.14, 0.02, mkMat('#eab308', 0.75));
        addBox(0.34, 0.34, 0.22, -0.52, 0.32, -0.04, mkMat('#7e22ce', 0.75), 0.1, 0.2, -0.1);
        addBox(0.42, 0.36, 0.32, -0.14, 0.18, 0.03, mainMat, 0, 0.15, 0);
        addBox(0.52, 0.10, 0.30,  0.26, 0.05, 0.02, mkMat('#ea580c', 0.8));
        addBox(0.46, 0.24, 0.28,  0.30, 0.20, -0.02, mkMat('#334155', 0.82), 0, -0.12, 0);
        addBox(0.38, 0.22, 0.28,  0.66, 0.11, 0.05, mkMat('#1e3a5f', 0.75), 0, -0.25, 0);
        break;
      }
      case 'orig_bin': {
        addBox(0.34, 0.28, 0.26, 0, 0.14, 0, mainMat);
        addBox(0.36, 0.03, 0.28, 0, 0.285, 0, mkMat('#334155', 0.5));
        break;
      }
      case 'orig_bathmat': {
        const mat = new THREE.MeshStandardMaterial({ map: texBathmatPlaid, color: colorHex, roughness: 0.95 });
        mat.userData.tintable = true;
        tintMats.push(mat);
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.014, 0.36), mat);
        m.position.y = 0.007;
        m.receiveShadow = true;
        group.add(m);
        break;
      }
      case 'orig_doorplant': {
        addCyl(0.08, 0.06, 0.14, 12, 0, 0.07, 0, mainMat);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          addBox(0.03, 0.28, 0.012, Math.cos(a) * 0.07, 0.24, Math.sin(a) * 0.07, leafMat1, Math.sin(a) * 0.45, a, -Math.cos(a) * 0.45);
        }
        break;
      }
      case 'orig_toucan': {
        addBox(0.16, 0.20, 0.02, 0, 0, 0.01, mainMat);
        const art = new THREE.Mesh(
          new THREE.PlaneGeometry(0.14, 0.18),
          new THREE.MeshStandardMaterial({ map: texToucan, roughness: 0.45 })
        );
        art.position.set(0, 0, 0.021);
        group.add(art);
        break;
      }
      case 'orig_headphones': {
        addBox(0.04, 0.06, 0.05, 0, 0.04, 0.025, darkMetal);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 10, 24, Math.PI), mainMat);
        band.position.set(0, 0.02, 0.06);
        group.add(band);
        addCyl(0.042, 0.042, 0.035, 16, -0.072, -0.03, 0.06, mainMat, 0, 0, Math.PI / 2);
        addCyl(0.042, 0.042, 0.035, 16,  0.072, -0.03, 0.06, mainMat, 0, 0, Math.PI / 2);
        break;
      }

      // ==================== CATÁLOGO: MÓVEIS ====================
      case 'desk_laptop': {
        addRoundedBox(1.20, 0.038, 0.58, 0.012, 2, 0, 0.74, 0, mainMat);
        [[-0.56, 0], [0.56, 0]].forEach(([x]) => {
          addBox(0.035, 0.72, 0.035, x, 0.36, -0.25, darkMetal);
          addBox(0.035, 0.72, 0.035, x, 0.36,  0.25, darkMetal);
          addBox(0.035, 0.035, 0.52, x, 0.04, 0, darkMetal);
        });
        addRoundedBox(0.36, 0.14, 0.46, 0.01, 2, 0.34, 0.65, 0.02, whiteMat);
        addRoundedBox(0.34, 0.014, 0.24, 0.004, 2, -0.08, 0.768, 0.02, darkMetal);
        addRoundedBox(0.34, 0.22, 0.012, 0.004, 2, -0.08, 0.87, -0.10, darkMetal, -0.22, 0, 0);
        addBox(0.31, 0.19, 0.004, -0.08, 0.87, -0.093, new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9 }), -0.22, 0, 0);
        break;
      }
      case 'office_chair': {
        addCyl(0.028, 0.028, 0.38, 12, 0, 0.23, 0, darkMetal);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          addBox(0.28, 0.025, 0.035, Math.cos(a) * 0.13, 0.06, Math.sin(a) * 0.13, darkMetal, 0, -a, 0);
          addCyl(0.025, 0.025, 0.03, 10, Math.cos(a) * 0.26, 0.028, Math.sin(a) * 0.26, darkMetal);
        }
        addRoundedBox(0.48, 0.075, 0.46, 0.02, 3, 0, 0.45, 0.01, fabricMat);
        addRoundedBox(0.46, 0.48, 0.065, 0.02, 3, 0, 0.72, -0.21, fabricMat, -0.08, 0, 0);
        addRoundedBox(0.04, 0.18, 0.30, 0.01, 2, -0.25, 0.56, -0.02, darkMetal);
        addRoundedBox(0.04, 0.18, 0.30, 0.01, 2,  0.25, 0.56, -0.02, darkMetal);
        break;
      }
      case 'dresser_4': {
        addRoundedBox(0.95, 0.82, 0.45, 0.012, 2, 0, 0.47, 0, mainMat);
        [[-0.42, -0.18], [0.42, -0.18], [-0.42, 0.18], [0.42, 0.18]].forEach(([px, pz]) => {
          addCyl(0.022, 0.016, 0.06, 10, px, 0.03, pz, warmWood);
        });
        for (let i = 0; i < 4; i++) {
          const y = 0.18 + i * 0.19;
          addRoundedBox(0.89, 0.16, 0.022, 0.006, 2, 0, y, 0.23, mainMat);
          addRoundedBox(0.18, 0.018, 0.026, 0.005, 2, 0, y + 0.02, 0.245, warmWood);
        }
        break;
      }
      case 'wardrobe_2d': {
        addRoundedBox(1.15, 2.02, 0.53, 0.012, 2, 0, 1.03, 0, mainMat);
        addRoundedBox(0.55, 1.94, 0.022, 0.006, 2, -0.285, 1.03, 0.27, mainMat);
        addRoundedBox(0.55, 1.94, 0.022, 0.006, 2,  0.285, 1.03, 0.27, mainMat);
        addRoundedBox(0.024, 0.48, 0.03, 0.006, 2, -0.05, 1.05, 0.29, warmWood);
        addRoundedBox(0.024, 0.48, 0.03, 0.006, 2,  0.05, 1.05, 0.29, warmWood);
        break;
      }
      case 'clothes_rack': {
        [[-0.48, 0], [0.48, 0]].forEach(([x]) => {
          addCyl(0.014, 0.014, 1.60, 10, x, 0.80, 0, mainMat);
          addBox(0.03, 0.03, 0.44, x, 0.02, 0, mainMat);
        });
        addCyl(0.014, 0.014, 0.98, 10, 0, 1.59, 0, mainMat, 0, 0, Math.PI / 2);
        addBox(0.94, 0.025, 0.36, 0, 0.14, 0, warmWood);
        const clothColors = ['#e2e8f0', '#6b8ea6', '#c4969a', '#8aa693', '#334155', '#dfd3c3'];
        clothColors.forEach((c, i) => {
          addBox(0.075, 0.62 + (i % 3) * 0.12, 0.36, -0.32 + i * 0.125, 1.18 - (i % 3) * 0.06, 0, mkMat(c, 0.88));
        });
        break;
      }
      case 'nightstand': {
        addRoundedBox(0.44, 0.38, 0.38, 0.012, 2, 0, 0.35, 0, mainMat);
        [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]].forEach(([px, pz]) => {
          addCyl(0.018, 0.012, 0.16, 10, px, 0.08, pz, darkMetal);
        });
        addRoundedBox(0.39, 0.15, 0.022, 0.006, 2, 0, 0.43, 0.195, whiteMat);
        addBox(0.10, 0.015, 0.025, 0, 0.43, 0.21, darkMetal);
        break;
      }
      case 'armchair': {
        addRoundedBox(0.66, 0.18, 0.62, 0.03, 3, 0, 0.34, 0.02, fabricMat);
        addRoundedBox(0.66, 0.44, 0.16, 0.03, 3, 0, 0.62, -0.24, fabricMat, -0.14, 0, 0);
        addRoundedBox(0.12, 0.30, 0.62, 0.025, 3, -0.32, 0.46, 0.01, fabricMat);
        addRoundedBox(0.12, 0.30, 0.62, 0.025, 3,  0.32, 0.46, 0.01, fabricMat);
        [[-0.28, -0.24], [0.28, -0.24], [-0.28, 0.24], [0.28, 0.24]].forEach(([px, pz]) => {
          addCyl(0.024, 0.016, 0.25, 10, px, 0.125, pz, warmWood);
        });
        break;
      }
      case 'pouf_round': {
        addCyl(0.23, 0.22, 0.36, 24, 0, 0.22, 0, fabricMat);
        addCyl(0.21, 0.21, 0.04, 24, 0, 0.02, 0, warmWood);
        break;
      }
      case 'tv_console': {
        addRoundedBox(1.30, 0.38, 0.38, 0.012, 2, 0, 0.33, 0, mainMat);
        [[-0.58, -0.14], [0.58, -0.14], [-0.58, 0.14], [0.58, 0.14]].forEach(([px, pz]) => {
          addCyl(0.02, 0.014, 0.14, 10, px, 0.07, pz, darkMetal);
        });
        addRoundedBox(0.40, 0.32, 0.022, 0.006, 2, -0.42, 0.33, 0.195, whiteMat);
        addRoundedBox(0.40, 0.32, 0.022, 0.006, 2,  0.42, 0.33, 0.195, whiteMat);
        addBox(0.28, 0.02, 0.16, 0, 0.53, -0.02, darkMetal);
        addBox(0.08, 0.12, 0.04, 0, 0.59, -0.04, darkMetal);
        addRoundedBox(0.98, 0.58, 0.035, 0.008, 2, 0, 0.92, -0.04, darkMetal);
        addBox(0.94, 0.54, 0.008, 0, 0.92, -0.02, new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.08, metalness: 0.65 }));
        break;
      }
      case 'industrial_shf': {
        [[-0.39, -0.16], [0.39, -0.16], [-0.39, 0.16], [0.39, 0.16]].forEach(([px, pz]) => {
          addBox(0.028, 1.78, 0.028, px, 0.89, pz, darkMetal);
        });
        [0.14, 0.54, 0.94, 1.34, 1.74].forEach((y, idx) => {
          addBox(0.78, 0.028, 0.33, 0, y, 0, mainMat);
          if (idx === 2) addBox(0.24, 0.18, 0.18, -0.18, y + 0.10, 0, whiteMat);
          if (idx === 3) addCyl(0.06, 0.05, 0.12, 12, 0.20, y + 0.07, 0, mkMat('#c87d55', 0.7));
        });
        break;
      }

      // ==================== CATÁLOGO: PAREDE ====================
      case 'headboard': {
        for (let i = 0; i < 5; i++) {
          addRoundedBox(0.195, 0.64, 0.068, 0.02, 3, -0.40 + i * 0.20, 0, 0.034, fabricMat);
        }
        break;
      }
      case 'wall_shelf': {
        addBox(0.90, 0.035, 0.21, 0, -0.06, 0.105, mainMat);
        addBox(0.03, 0.12, 0.18, -0.34, -0.13, 0.09, darkMetal);
        addBox(0.03, 0.12, 0.18,  0.34, -0.13, 0.09, darkMetal);
        const cols = ['#334155', '#c87d55', '#e2e8f0', '#4c7c5d', '#eab308'];
        cols.forEach((c, i) => addBox(0.036, 0.19 + (i % 2) * 0.03, 0.14, -0.30 + i * 0.044, 0.05, 0.10, mkMat(c, 0.65)));
        addCyl(0.055, 0.045, 0.09, 12, 0.28, 0.005, 0.10, whiteMat);
        const pl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), leafMat1);
        pl.position.set(0.28, 0.08, 0.10);
        group.add(pl);
        break;
      }
      case 'art_trio': {
        const arts = [texBotanical, texToucan, texBotanical];
        [-0.38, 0, 0.38].forEach((x, idx) => {
          addBox(0.32, 0.46, 0.025, x, 0, 0.013, mainMat);
          const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(0.27, 0.41),
            new THREE.MeshStandardMaterial({ map: arts[idx], roughness: 0.5 })
          );
          plane.position.set(x, 0, 0.027);
          group.add(plane);
        });
        break;
      }
      case 'art_botanical': {
        addBox(0.62, 0.82, 0.03, 0, 0, 0.015, mainMat);
        const p = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.75),
          new THREE.MeshStandardMaterial({ map: texBotanical, roughness: 0.5 })
        );
        p.position.set(0, 0, 0.032);
        group.add(p);
        break;
      }
      case 'mirror_full': {
        addBox(0.56, 1.58, 0.03, 0, 0, 0.015, mainMat);
        const glass = new THREE.Mesh(
          new THREE.PlaneGeometry(0.50, 1.52),
          new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.06, metalness: 0.92 })
        );
        glass.position.set(0, 0, 0.032);
        group.add(glass);
        break;
      }
      case 'mirror_round': {
        addCyl(0.34, 0.34, 0.03, 32, 0, 0, 0.015, mainMat, Math.PI / 2, 0, 0);
        const glass = new THREE.Mesh(
          new THREE.CircleGeometry(0.31, 32),
          new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.06, metalness: 0.92 })
        );
        glass.position.set(0, 0, 0.032);
        group.add(glass);
        break;
      }
      case 'curtain_door': {
        addCyl(0.014, 0.014, 1.12, 12, 0, 1.06, 0.05, darkMetal, 0, 0, Math.PI / 2);
        for (let i = 0; i < 9; i++) {
          addCyl(0.045, 0.048, 2.12, 10, -0.44 + i * 0.11, -0.02, 0.05 + (i % 2) * 0.015, mainMat);
        }
        break;
      }
      case 'wall_clock': {
        addCyl(0.18, 0.18, 0.035, 28, 0, 0, 0.018, mainMat, Math.PI / 2, 0, 0);
        addCyl(0.155, 0.155, 0.01, 28, 0, 0, 0.034, whiteMat, Math.PI / 2, 0, 0);
        addBox(0.012, 0.10, 0.01, 0, 0.04, 0.042, darkMetal);
        addBox(0.08, 0.012, 0.01, 0.03, 0, 0.042, darkMetal);
        break;
      }

      // ==================== CATÁLOGO: TAPETES & PLANTAS ====================
      case 'rug_rect': {
        const rMat = mkPbr('rug', colorHex, { tint: true });
        addRoundedBox(1.80, 0.018, 1.30, 0.008, 2, 0, 0.009, 0, rMat);
        break;
      }
      case 'rug_round': {
        const rMat = mkPbr('rug', colorHex, { tint: true });
        addCyl(0.67, 0.67, 0.016, 36, 0, 0.008, 0, rMat);
        break;
      }
      case 'rug_runner': {
        const rMat = mkPbr('rug', colorHex, { tint: true });
        addRoundedBox(1.65, 0.018, 0.62, 0.008, 2, 0, 0.009, 0, rMat);
        break;
      }
      case 'plant_monstera': {
        addCyl(0.15, 0.12, 0.28, 16, 0, 0.14, 0, mainMat);
        addCyl(0.135, 0.135, 0.02, 16, 0, 0.275, 0, mkMat('#3b281c', 0.95));
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const h = 0.48 + (i % 3) * 0.13;
          addCyl(0.008, 0.01, h - 0.24, 6, Math.cos(a) * 0.08, 0.26 + (h - 0.24) / 2, Math.sin(a) * 0.08, leafMat1, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), i % 2 ? leafMat1 : leafMat2);
          lf.scale.set(1.15, 0.18, 1.35);
          lf.position.set(Math.cos(a) * 0.18, h, Math.sin(a) * 0.18);
          lf.rotation.set(0.35, -a, 0.15);
          lf.castShadow = true;
          group.add(lf);
        }
        break;
      }
      case 'plant_snake': {
        addCyl(0.12, 0.10, 0.26, 16, 0, 0.13, 0, mainMat);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const h = 0.36 + (i % 4) * 0.09;
          addBox(0.045, h, 0.01, Math.cos(a) * 0.055, 0.25 + h / 2, Math.sin(a) * 0.055, i % 2 ? leafMat1 : leafMat2, 0.08 * Math.sin(a), a, 0.08 * Math.cos(a));
        }
        break;
      }
      case 'plant_hanging': {
        addBox(0.24, 0.025, 0.20, 0, 0.16, 0.10, warmWood);
        addCyl(0.08, 0.06, 0.13, 14, 0, 0.24, 0.11, mainMat);
        for (let s = 0; s < 5; s++) {
          const sx = -0.10 + s * 0.05;
          for (let k = 0; k < 5; k++) {
            const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), k % 2 ? leafMat1 : leafMat2);
            lf.position.set(sx + Math.sin(k + s) * 0.03, 0.22 - k * 0.11, 0.15 + Math.cos(k) * 0.03);
            lf.castShadow = true;
            group.add(lf);
          }
        }
        break;
      }
      case 'plant_mini': {
        addCyl(0.065, 0.05, 0.10, 14, 0, 0.05, 0, mainMat);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.035, 0), leafMat2);
          lf.position.set(Math.cos(a) * 0.035, 0.125 + (i === 0 ? 0.025 : 0), Math.sin(a) * 0.035);
          group.add(lf);
        }
        break;
      }

      // ==================== CATÁLOGO: ILUMINAÇÃO ====================
      case 'lamp_table': {
        addCyl(0.075, 0.085, 0.03, 18, 0, 0.015, 0, warmWood);
        addCyl(0.014, 0.016, 0.22, 12, 0, 0.14, 0, darkMetal);
        const shadeMat = new THREE.MeshStandardMaterial({
          color: colorHex, emissive: colorHex, emissiveIntensity: 0.75, roughness: 0.65, side: THREE.DoubleSide
        });
        shadeMat.userData.tintable = true;
        tintMats.push(shadeMat);
        addCyl(0.085, 0.12, 0.17, 20, 0, 0.30, 0, shadeMat);
        addPointLight(colorHex, 1.35, 3.6, 1.8, 0, 0.28, 0);
        break;
      }
      case 'lamp_floor': {
        addCyl(0.16, 0.17, 0.035, 20, 0, 0.018, -0.15, darkMetal);
        addCyl(0.014, 0.018, 1.56, 12, 0, 0.80, -0.15, darkMetal);
        addBox(0.024, 0.024, 0.38, 0, 1.58, 0.02, darkMetal);
        const shadeMat = new THREE.MeshStandardMaterial({
          color: colorHex, emissive: colorHex, emissiveIntensity: 0.85, roughness: 0.55
        });
        shadeMat.userData.tintable = true;
        tintMats.push(shadeMat);
        addCyl(0.08, 0.15, 0.20, 20, 0, 1.46, 0.18, shadeMat);
        addPointLight(colorHex, 1.8, 4.5, 1.7, 0, 1.32, 0.18);
        break;
      }
      case 'led_strip': {
        const ledMat = new THREE.MeshStandardMaterial({
          color: colorHex, emissive: colorHex, emissiveIntensity: 2.4, roughness: 0.2
        });
        ledMat.userData.tintable = true;
        tintMats.push(ledMat);
        addBox(1.85, 0.03, 0.024, 0, 0, 0.015, ledMat);
        addPointLight(colorHex, 2.2, 4.8, 1.6, 0, -0.04, 0.22);
        break;
      }
      case 'fairy_lights': {
        const bulbMat = new THREE.MeshStandardMaterial({
          color: colorHex, emissive: colorHex, emissiveIntensity: 2.2, roughness: 0.2
        });
        bulbMat.userData.tintable = true;
        tintMats.push(bulbMat);
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          const x = -0.80 + t * 1.60;
          const y = -Math.sin(t * Math.PI) * 0.28 + 0.12;
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), bulbMat);
          b.position.set(x, y, 0.03);
          group.add(b);
        }
        addPointLight(colorHex, 1.6, 4.0, 1.7, 0, -0.05, 0.24);
        break;
      }
      case 'wall_sconce': {
        addBox(0.08, 0.14, 0.03, 0, 0, 0.015, darkMetal);
        const globeMat = new THREE.MeshStandardMaterial({
          color: colorHex, emissive: colorHex, emissiveIntensity: 1.5, roughness: 0.25
        });
        globeMat.userData.tintable = true;
        tintMats.push(globeMat);
        const g = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), globeMat);
        g.position.set(0, 0.02, 0.095);
        group.add(g);
        addPointLight(colorHex, 1.4, 3.6, 1.8, 0, 0.02, 0.20);
        break;
      }
    }

    const isFlatRug = catalogId.startsWith('rug_') || catalogId === 'orig_bathmat';
    if (!forPreview && meta?.placement === 'floor' && !isFlatRug) {
      addContactShadow(group, meta.w, meta.d);
    }

    return { group, tintMats, lights };
  };
}
