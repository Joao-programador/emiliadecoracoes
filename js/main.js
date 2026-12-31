// =============================================================================
// ORQUESTRADOR PRINCIPAL: CENA, RAYCAST, UNDO, CUTAWAY, UI E ARQUITETA IA
// =============================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {
  ROOM_W, ROOM_D, ROOM_H, HALF_W, HALF_D, STORAGE_KEY,
  KITCHEN_ANCHOR, BATH_ANCHOR, QUINTAL_ANCHOR, WALL_COLORS, COLOR_PALETTE, LIGHT_PALETTE,
  MOUNT_LABELS, CAM_PRESETS,
  kitchenLocalToWorld, bathLocalToWorld, quintalLocalToWorld, getRoomAt, getFloorYAt, getCeilingYAt
} from './constants.js';
import { createSharedRoomTextures, disposeObject3D, applyStudioEnvironment } from './materials.js';
import { buildBedroomArchitecture, createCozinha, createBanheiro } from './rooms.js';
import { createQuintal } from './quintal.js';
import {
  CATALOG, getMeta, getAllCatalogIds, getCustomItems,
  registerCustomItem, removeCustomItemById, hydrateCustomCatalog,
  SUBGROUPS_BY_MOUNT, getCatalogSubgroup
} from './catalog.js';
import {
  loadCustomCatalog, saveCustomCatalog,
  exportCustomCatalogJson, parseImportedCustomCatalog
} from './custom_catalog.js';
import { createModelBuilder, applySelectiveTint } from './builders.js';
import { createFpMode } from './fpMode.js';
import { ThumbnailGenerator, createPreviewModal, thumbCache } from './preview.js';
import { createAiArchitect } from './ai_architect.js';
import { createGithubSyncUi } from './github_sync.js';

// =============================================================================
// 1. RENDERER, CENA, CÂMERA E CONTROLES
// =============================================================================
const canvas = document.getElementById('viewport');
const PERF_MODE_STORAGE = 'minha_casa_3d_perf_mode';
let perfMode = (() => {
  try { return localStorage.getItem(PERF_MODE_STORAGE) === 'high' ? 'high' : 'balanced'; }
  catch { return 'balanced'; }
})();

const getTargetPixelRatio = () => {
  const dpr = window.devicePixelRatio || 1;
  if (perfMode === 'high') return Math.min(dpr, 2);
  return Math.min(dpr, window.innerWidth < 768 ? 1.15 : 1.35);
};

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(getTargetPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

function markShadowsDirty() {
  renderer.shadowMap.needsUpdate = true;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color('#FAF0EE');
applyStudioEnvironment(renderer, scene, 0.72);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.08, 60);
camera.position.set(-5.6, 5.4, 4.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxDistance = 18.0;
controls.minDistance = 0.8;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.target.set(0.05, 0.70, 0.65);

// =============================================================================
// 2. ILUMINAÇÃO GLOBAL
// =============================================================================
const ambLight = new THREE.AmbientLight('#f1f5f9', 0.52);
const hemiLight = new THREE.HemisphereLight('#f8fafc', '#8b7e74', 0.55);
scene.add(ambLight, hemiLight);

const ceilingPoint = new THREE.PointLight('#f8fbff', 3.4, 9.5, 1.45);
ceilingPoint.position.set(0, ROOM_H - 0.14, 0);
ceilingPoint.castShadow = false;
scene.add(ceilingPoint);

const doorFill = new THREE.DirectionalLight('#fff6ea', 0.88);
doorFill.position.set(-4.5, 6.5, 1.5);
doorFill.target.position.set(0, 0, 0.6);
doorFill.castShadow = true;
const initialShadowSize = perfMode === 'high' ? 2048 : 1024;
doorFill.shadow.mapSize.set(initialShadowSize, initialShadowSize);
doorFill.shadow.camera.left = -6.5;
doorFill.shadow.camera.right = 6.5;
doorFill.shadow.camera.top = 6.5;
doorFill.shadow.camera.bottom = -6.5;
doorFill.shadow.camera.near = 0.5;
doorFill.shadow.camera.far = 22;
doorFill.shadow.bias = -0.0006;
doorFill.shadow.normalBias = 0.02;
scene.add(doorFill, doorFill.target);

// =============================================================================
// 3. TEXTURAS COMPARTILHADAS E ARQUITETURA DOS 3 CÔMODOS
// =============================================================================
const sharedTex = createSharedRoomTextures();
const {
  floorMat, ceilingGroup, plafonMat, wallMats, wallGroups, wallNormals, doorPivot
} = buildBedroomArchitecture(THREE, scene, sharedTex);

const cozinhaApi = createCozinha(THREE, { includeLights: true, castShadows: true, receiveShadows: true, showCeiling: true });
cozinhaApi.root.position.set(KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y, KITCHEN_ANCHOR.z);
cozinhaApi.root.rotation.y = KITCHEN_ANCHOR.rotY;
scene.add(cozinhaApi.root);

const CZ_WORLD = {
  minX: KITCHEN_ANCHOR.x - cozinhaApi.bounds.maxX,
  maxX: KITCHEN_ANCHOR.x - cozinhaApi.bounds.minX,
  minZ: KITCHEN_ANCHOR.z,
  maxZ: KITCHEN_ANCHOR.z - cozinhaApi.bounds.minZ,
  floorY: KITCHEN_ANCHOR.y,
  height: cozinhaApi.bounds.height
};

const banheiroApi = createBanheiro(THREE, { includeLights: true, includeDoor: false, castShadows: true, receiveShadows: true, showCeiling: true });
banheiroApi.root.position.set(BATH_ANCHOR.x, BATH_ANCHOR.y, BATH_ANCHOR.z);
banheiroApi.root.rotation.y = BATH_ANCHOR.rotY;
scene.add(banheiroApi.root);

const BN_WORLD = {
  minX: BATH_ANCHOR.x + banheiroApi.bounds.minX,
  maxX: BATH_ANCHOR.x + banheiroApi.bounds.maxX,
  minZ: BATH_ANCHOR.z + banheiroApi.bounds.minZ,
  maxZ: BATH_ANCHOR.z + banheiroApi.bounds.maxZ,
  floorY: BATH_ANCHOR.y,
  height: banheiroApi.bounds.height
};

const quintalApi = createQuintal(THREE, {
  includeLights: true,
  castShadows: true,
  receiveShadows: true,
  showCeiling: true,
  spawnFurnitureInRoot: false,
  includeWindowBlades: false
});
quintalApi.root.position.set(QUINTAL_ANCHOR.x, QUINTAL_ANCHOR.y, QUINTAL_ANCHOR.z);
quintalApi.root.rotation.y = QUINTAL_ANCHOR.rotY;
scene.add(quintalApi.root);

const QT_WORLD = {
  minX: QUINTAL_ANCHOR.x + quintalApi.bounds.minX,
  maxX: QUINTAL_ANCHOR.x + quintalApi.bounds.maxX,
  minZ: QUINTAL_ANCHOR.z + quintalApi.bounds.minZ,
  maxZ: QUINTAL_ANCHOR.z + quintalApi.bounds.maxZ,
  floorY: QUINTAL_ANCHOR.y,
  height: quintalApi.bounds.height
};

const QT_ORIGINALS = [
  { catalogId: 'qt_tanque_01',          ...quintalLocalToWorld(1.1,  0.72, -0.29, -Math.PI / 2), wall: 'qt_east', color: '#eceef0' },
  { catalogId: 'qt_vassoura_01',        ...quintalLocalToWorld(0.54, 0,    -0.1,   0.25),        color: '#525860' },
  { catalogId: 'qt_rodo_01',            ...quintalLocalToWorld(0.64, 0,    -0.56,  0.55),        color: '#2c3035' },
  { catalogId: 'qt_galao_agua_01',      ...quintalLocalToWorld(0.46, 0,    -0.68,  0.4),         color: '#3b7ab8' },
  { catalogId: 'qt_frascos_limpeza_01', ...quintalLocalToWorld(0.68, 0,    -0.72, -0.3),         color: '#8f3f71' },
  { catalogId: 'qt_saco_plastico_01',   ...quintalLocalToWorld(0.34, 0,    -0.44,  0.7),         color: '#d9d7dc' },
  { catalogId: 'qt_balde_preto_01',     ...quintalLocalToWorld(0.18, 0,    -0.82,  0),           color: '#1d1f22' },
  { catalogId: 'qt_pochete_01',         ...quintalLocalToWorld(0.76, 0.86, -0.53, -1.1),         color: '#1f2023' }
];

const buildModel = createModelBuilder({ THREE, cozinhaApi, banheiroApi, quintalApi, sharedTex });

// =============================================================================
// 4. ESTADO DA CENA, GIZMO E UNDO
// =============================================================================
const itemsGroup = new THREE.Group();
scene.add(itemsGroup);

let sceneItems = [];
let selectedItem = null;
let snapEnabled = true;
let cutawayEnabled = true;
let doorOpen = true;
let doorTargetAngle = Math.PI * 0.52;
let nextItemUid = 1;
const undoStack = [];
const redoStack = [];

const roomState = {
  wallColors: {
    north: '#eceae4', south: '#eceae4', east: '#eceae4', west: '#eceae4',
    cz_north: '#eceae4', cz_south: '#eceae4', cz_east: '#eceae4', cz_west: '#eceae4'
  },
  floorStyle: 'mosaic',
  lightPreset: 'day',
  bathDoorEnabled: false
};

// Gizmo Visual (Rosé Pastel: --primary-deep / --primary)
const gizmoGroup = new THREE.Group();
gizmoGroup.visible = false;
scene.add(gizmoGroup);

const gizmoRing = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.47, 48),
  new THREE.MeshBasicMaterial({ color: '#B85C73', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthTest: false })
);
gizmoRing.rotation.x = -Math.PI / 2;
gizmoRing.renderOrder = 10;
gizmoGroup.add(gizmoRing);

const gizmoStem = new THREE.Mesh(
  new THREE.BoxGeometry(0.02, 0.012, 0.34),
  new THREE.MeshBasicMaterial({ color: '#B85C73', depthTest: false })
);
gizmoStem.position.set(0, 0.01, 0.58);
gizmoStem.renderOrder = 10;
gizmoGroup.add(gizmoStem);

const gizmoHandle = new THREE.Mesh(
  new THREE.SphereGeometry(0.075, 16, 16),
  new THREE.MeshBasicMaterial({ color: '#D98E9E', depthTest: false })
);
gizmoHandle.position.set(0, 0.04, 0.78);
gizmoHandle.userData.isRotHandle = true;
gizmoHandle.renderOrder = 11;
gizmoGroup.add(gizmoHandle);

// Bug Fix #5: gizmoRing fica paralelo à parede em itens 'wall'
function updateGizmo() {
  if (!selectedItem) {
    gizmoGroup.visible = false;
    return;
  }
  const it = selectedItem;
  gizmoGroup.visible = true;
  const isWall = it.placement === 'wall';

  gizmoGroup.rotation.set(0, it.group.rotation.y, 0);
  if (isWall) {
    const rad = Math.max(it.meta.w, it.meta.h) * 0.56 * it.scale;
    gizmoGroup.position.copy(it.group.position);
    gizmoRing.rotation.set(0, 0, 0);
    gizmoRing.position.set(0, 0, 0.04);
    gizmoRing.scale.setScalar(Math.max(0.45, rad / 0.44));
    gizmoStem.visible = false;
    gizmoHandle.visible = false;
  } else {
    const rad = Math.max(it.meta.w, it.meta.d) * 0.58 * it.scale;
    gizmoGroup.position.set(it.group.position.x, it.group.position.y + 0.02, it.group.position.z);
    gizmoRing.rotation.set(-Math.PI / 2, 0, 0);
    gizmoRing.position.set(0, 0, 0);
    gizmoRing.scale.setScalar(Math.max(0.45, rad / 0.44));
    gizmoStem.visible = true;
    gizmoHandle.visible = true;
    const stemZ = Math.max(0.45, rad) + 0.14;
    gizmoStem.position.z = stemZ;
    gizmoHandle.position.z = stemZ + 0.20;
  }
}

function createSceneItem(cfg, recordUndo = false) {
  const meta = getMeta(cfg.catalogId);
  if (!meta) return null;
  if (recordUndo) pushUndo();

  const color = cfg.color || meta.defaultColor;
  const { group, tintMats, lights } = buildModel(meta.id, color, { forPreview: false });
  const scale = cfg.scale || 1.0;
  const scaleXYZ = {
    x: Number(cfg.scaleXYZ?.x) || 1,
    y: Number(cfg.scaleXYZ?.y) || 1,
    z: Number(cfg.scaleXYZ?.z) || 1
  };

  group.position.set(cfg.x || 0, cfg.y || 0, cfg.z || 0);
  group.rotation.y = cfg.rotY || 0;
  group.scale.set(scale * scaleXYZ.x, scale * scaleXYZ.y, scale * scaleXYZ.z);

  const item = {
    uid: nextItemUid++,
    catalogId: meta.id,
    name: meta.name,
    placement: meta.placement,
    meta,
    color,
    scale,
    scaleXYZ,
    wall: cfg.wall || null,
    isClutter: !!cfg.isClutter,
    group,
    tintMats,
    lights
  };

  group.traverse(obj => { obj.userData.itemUid = item.uid; });

  itemsGroup.add(group);
  sceneItems.push(item);
  markShadowsDirty();
  refreshSceneList();
  return item;
}

function removeSceneItem(item, recordUndo = true) {
  if (!item) return;
  if (recordUndo) pushUndo();
  if (carryingItem && carryingItem.uid === item.uid) stopCarry(false);
  itemsGroup.remove(item.group);
  disposeObject3D(item.group);
  sceneItems = sceneItems.filter(i => i.uid !== item.uid);
  if (selectedItem && selectedItem.uid === item.uid) selectItem(null);
  markShadowsDirty();
  refreshSceneList();
}

function getSnapshot() {
  return {
    hasQuintal: true,
    roomState: JSON.parse(JSON.stringify(roomState)),
    doorOpen,
    items: sceneItems.map(it => ({
      catalogId: it.catalogId,
      x: +it.group.position.x.toFixed(3),
      y: +it.group.position.y.toFixed(3),
      z: +it.group.position.z.toFixed(3),
      rotY: +it.group.rotation.y.toFixed(4),
      scale: +it.scale.toFixed(3),
      scaleXYZ: it.scaleXYZ ? { x: +it.scaleXYZ.x.toFixed(3), y: +it.scaleXYZ.y.toFixed(3), z: +it.scaleXYZ.z.toFixed(3) } : undefined,
      color: it.color,
      wall: it.wall,
      isClutter: it.isClutter
    }))
  };
}

function syncUndoRedoButtons() {
  const u1 = document.getElementById('btn-undo');
  const u2 = document.getElementById('fp-btn-undo');
  const r1 = document.getElementById('btn-redo');
  const r2 = document.getElementById('fp-btn-redo');
  if (u1) u1.disabled = undoStack.length === 0;
  if (u2) u2.disabled = undoStack.length === 0;
  if (r1) r1.disabled = redoStack.length === 0;
  if (r2) r2.disabled = redoStack.length === 0;
}

function pushUndo() {
  undoStack.push(getSnapshot());
  if (undoStack.length > 35) undoStack.shift();
  redoStack.length = 0;
  syncUndoRedoButtons();
}

function performUndo() {
  if (undoStack.length === 0) {
    showToast('Nada para desfazer');
    return;
  }
  redoStack.push(getSnapshot());
  restoreFromSnapshot(undoStack.pop());
  syncUndoRedoButtons();
  showToast('Última ação desfeita');
}

function performRedo() {
  if (redoStack.length === 0) {
    showToast('Nada para refazer');
    return;
  }
  undoStack.push(getSnapshot());
  restoreFromSnapshot(redoStack.pop());
  syncUndoRedoButtons();
  showToast('Ação refeita');
}

function applyAllWallColorsFromState() {
  ['north', 'south', 'east', 'west'].forEach(k => {
    const col = roomState.wallColors[k] || '#eceae4';
    roomState.wallColors[k] = col;
    if (wallMats[k]) wallMats[k].color.set(col);
  });
  if (cozinhaApi.wallMats) {
    ['north', 'south', 'east', 'west'].forEach(k => {
      const stateKey = 'cz_' + k;
      const col = roomState.wallColors[stateKey] || '#eceae4';
      roomState.wallColors[stateKey] = col;
      if (cozinhaApi.wallMats[k]) cozinhaApi.wallMats[k].color.set(col);
    });
  }
}

function restoreFromSnapshot(snap) {
  selectItem(null);
  sceneItems.forEach(it => {
    itemsGroup.remove(it.group);
    disposeObject3D(it.group);
  });
  sceneItems = [];

  if (snap.roomState) {
    Object.assign(roomState.wallColors, snap.roomState.wallColors || {});
    applyAllWallColorsFromState();
    applyFloorStyle(snap.roomState.floorStyle || 'mosaic', false);
    applyLightPreset(snap.roomState.lightPreset || 'day', false);
    applyBathDoorEnabled(Boolean(snap.roomState.bathDoorEnabled), false);
  }
  if (typeof snap.doorOpen === 'boolean') {
    doorOpen = snap.doorOpen;
    doorTargetAngle = doorOpen ? Math.PI * 0.52 : 0;
    cozinhaApi.setDoorOpen('cz_open_porta_ext', doorOpen ? 0.55 : 0);
    banheiroApi.setDoorOpen('opening_passage_01', doorOpen ? 0.88 : 0);
    document.getElementById('btn-door').classList.toggle('active', doorOpen);
  }

  (snap.items || []).forEach(cfg => createSceneItem(cfg, false));
  // Auto-popula itens do quintal em saves antigos anteriores a integracao
  if (!snap.hasQuintal && !(snap.items || []).some(i => i.catalogId?.startsWith('qt_'))) {
    QT_ORIGINALS.forEach(cfg => createSceneItem(cfg, false));
  }
  refreshSceneList();
}

function loadOriginalRoom(recordUndo = true) {
  if (recordUndo) pushUndo();
  const czOriginals = [
    { catalogId: 'cz_geladeira',          ...kitchenLocalToWorld(-2.02, 0,    -0.78,  Math.PI * 0.5), color: '#eef0f2' },
    { catalogId: 'cz_armario_dispensa',   ...kitchenLocalToWorld(-1.34, 0,    -0.21,  Math.PI),       color: '#f0f1ef' },
    { catalogId: 'cz_estante_aramada',    ...kitchenLocalToWorld(-2.01, 0,    -0.18,  Math.PI),       color: '#b8bec4' },
    { catalogId: 'cz_pia_bancada',        ...kitchenLocalToWorld(-1.25, 0,    -3.325, 0),             color: '#cfd4d8' },
    { catalogId: 'cz_suporte_fogao',      ...kitchenLocalToWorld(-2.11, 0,    -3.33,  0),             color: '#e6e8e8' },
    { catalogId: 'cz_fogao_mesa',         ...kitchenLocalToWorld(-2.10, 0.72, -3.22,  0),             color: '#1f2124' },
    { catalogId: 'cz_airfryer',           ...kitchenLocalToWorld(-2.03, 0.72, -3.44, -0.25),          color: '#1d1f22' },
    { catalogId: 'cz_escorredor',         ...kitchenLocalToWorld(-0.84, 0.86, -3.31,  0),             color: '#26282b' },
    { catalogId: 'cz_cadeira_escritorio', ...kitchenLocalToWorld(-1.65, 0,    -2.35,  0.38),          color: '#1e1f22' },
    { catalogId: 'cz_bicicleta',          ...kitchenLocalToWorld( 0.08, 0,    -2.18,  3.06),          color: '#f2a6c2' },
    { catalogId: 'cz_lixeira',            ...kitchenLocalToWorld(-2.23, 0,    -2.90,  0.30),          color: '#3a3d40' }
  ];

  const bnOriginals = [
    { catalogId: 'bn_vaso_01',           ...bathLocalToWorld(-0.10, 0,     -2.02, 0),             color: '#f0f0ee' },
    { catalogId: 'bn_caixa_descarga_01', ...bathLocalToWorld(-0.04, 1.24,  -2.38, 0),             wall: 'bn_north', color: '#e7e8e6' },
    { catalogId: 'bn_pia_01',            ...bathLocalToWorld(-0.68, 0.80,  -0.74, Math.PI * 0.5), wall: 'bn_west',  color: '#f0f0ee' },
    { catalogId: 'bn_espelho_01',        ...bathLocalToWorld(-0.68, 1.56,  -0.68, Math.PI * 0.5), wall: 'bn_west',  color: '#e0621b' },
    { catalogId: 'bn_estante_01',        ...bathLocalToWorld(-0.53, 0,     -0.22, Math.PI * 0.5), color: '#ecece9' },
    { catalogId: 'bn_lixeira_01',        ...bathLocalToWorld(-0.56, 0,     -2.18, 0),             color: '#1e1f22' },
    { catalogId: 'bn_papeleira_01',      ...bathLocalToWorld(-0.68, 0.72,  -1.86, Math.PI * 0.5), wall: 'bn_west',  color: '#59483b' },
    { catalogId: 'bn_chuveiro_01',       ...bathLocalToWorld(-0.68, 2.12,  -1.28, Math.PI * 0.5), wall: 'bn_west',  color: '#eceeed' },
    { catalogId: 'bn_cesto_parede_01',   ...bathLocalToWorld(-0.68, 1.24,  -0.15, Math.PI * 0.5), wall: 'bn_west',  color: '#d9dad6' },
    { catalogId: 'bn_frascos_janela_01', ...bathLocalToWorld(-0.73, 1.425, -1.57, Math.PI * 0.5), wall: 'bn_west',  color: '#249c7a' }
  ];

  restoreFromSnapshot({
    roomState: {
      wallColors: {
        north: '#eceae4', south: '#eceae4', east: '#eceae4', west: '#eceae4',
        cz_north: '#eceae4', cz_south: '#eceae4', cz_east: '#eceae4', cz_west: '#eceae4'
      },
      floorStyle: 'mosaic',
      lightPreset: 'day',
      bathDoorEnabled: false
    },
    doorOpen: true,
    items: [
      { catalogId: 'orig_bed',        x:  0.56, y: 0,    z:  1.26, rotY: 0,           color: '#c4969a' },
      { catalogId: 'orig_bookcase',   x:  0.04, y: 0,    z: -1.56, rotY: 0,           color: '#f4f4f5' },
      { catalogId: 'orig_shoerack',   x: -1.28, y: 0,    z:  1.42, rotY: Math.PI / 2, color: '#1e293b' },
      { catalogId: 'orig_backpacks',  x: -1.30, y: 0,    z:  0.15, rotY: Math.PI / 2, color: '#1e293b', isClutter: true },
      { catalogId: 'orig_bin',        x:  0.64, y: 0,    z: -1.54, rotY: 0,           color: '#1e293b', isClutter: true },
      { catalogId: 'orig_bathmat',    x:  1.06, y: 0,    z: -1.48, rotY: 0.14,        color: '#334155' },
      { catalogId: 'orig_doorplant',  x: -0.52, y: 0,    z: -1.52, rotY: 0,           color: '#5c4033' },
      { catalogId: 'orig_toucan',     x: -HALF_W + 0.01, y: 1.72, z: 0.35, rotY: Math.PI / 2, wall: 'west',  color: '#1e293b' },
      { catalogId: 'orig_headphones', x: -0.18,          y: 1.18, z: HALF_D - 0.01, rotY: Math.PI, wall: 'south', color: '#d4b2b5' },
      ...czOriginals,
      ...bnOriginals,
      ...QT_ORIGINALS
    ]
  });
}

// =============================================================================
// 5. RAYCASTER, ARRASTE DINÂMICO (FIX PARALLAX), PAREDES E GIRO 3D
// =============================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function setFloorPlaneY(y) {
  floorPlane.constant = -y;
}

const wallPlanes = [
  { name: 'north',    room: 'quarto',   plane: new THREE.Plane(new THREE.Vector3(0, 0,  1), HALF_D - 0.015),           rotY: 0 },
  { name: 'south',    room: 'quarto',   plane: new THREE.Plane(new THREE.Vector3(0, 0, -1), HALF_D - 0.015),           rotY: Math.PI },
  { name: 'west',     room: 'quarto',   plane: new THREE.Plane(new THREE.Vector3(1, 0,  0), HALF_W - 0.015),           rotY: Math.PI / 2 },
  { name: 'east',     room: 'quarto',   plane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), HALF_W - 0.015),           rotY: -Math.PI / 2 },
  { name: 'cz_north', room: 'cozinha',  plane: new THREE.Plane(new THREE.Vector3(0, 0, -1), CZ_WORLD.maxZ - 0.015),    rotY: Math.PI },
  { name: 'cz_south', room: 'cozinha',  plane: new THREE.Plane(new THREE.Vector3(0, 0,  1), -(CZ_WORLD.minZ + 0.015)), rotY: 0 },
  { name: 'cz_west',  room: 'cozinha',  plane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), CZ_WORLD.maxX - 0.015),    rotY: -Math.PI / 2 },
  { name: 'cz_east',  room: 'cozinha',  plane: new THREE.Plane(new THREE.Vector3(1, 0,  0), -(CZ_WORLD.minX + 0.015)), rotY: Math.PI / 2 },
  { name: 'bn_north', room: 'banheiro', plane: new THREE.Plane(new THREE.Vector3(0, 0,  1), -(BN_WORLD.minZ + 0.01)),  rotY: 0 },
  { name: 'bn_south', room: 'banheiro', plane: new THREE.Plane(new THREE.Vector3(0, 0, -1), BN_WORLD.maxZ - 0.01),     rotY: Math.PI },
  { name: 'bn_west',  room: 'banheiro', plane: new THREE.Plane(new THREE.Vector3(1, 0,  0), -(BN_WORLD.minX + 0.01)),  rotY: Math.PI / 2 },
  { name: 'bn_east',  room: 'banheiro', plane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), BN_WORLD.maxX - 0.01),     rotY: -Math.PI / 2 },
  { name: 'qt_north', room: 'quintal',  plane: new THREE.Plane(new THREE.Vector3(0, 0,  1), -(QT_WORLD.minZ + 0.01)),  rotY: 0 },
  { name: 'qt_south', room: 'quintal',  plane: new THREE.Plane(new THREE.Vector3(0, 0, -1), QT_WORLD.maxZ - 0.012),    rotY: Math.PI },
  { name: 'qt_west',  room: 'quintal',  plane: new THREE.Plane(new THREE.Vector3(1, 0,  0), -(QT_WORLD.minX + 0.01)),  rotY: Math.PI / 2 },
  { name: 'qt_east',  room: 'quintal',  plane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), QT_WORLD.maxX - 0.01),     rotY: -Math.PI / 2 }
];

let dragMode = null;
let dragOffset = new THREE.Vector3();
let dragDidMove = false;
let rotStartAngle = 0;
let itemStartRotY = 0;
let carryingItem = null;
let fpHitItemThisDown = false;

function setPointer(ev) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
}

function snapVal(v) {
  return snapEnabled ? Math.round(v * 10) / 10 : v;
}

function getSurfaceTiers(item) {
  if (Array.isArray(item.meta?.surfaceHeights) && item.meta.surfaceHeights.length > 0) {
    return item.meta.surfaceHeights;
  }
  return [item.meta?.surfaceHeight ?? (item.placement === 'wall' ? 0 : 0.75)];
}

function clampLocalToSurface(other, lx, lz, pad = 0.04) {
  const halfW = Math.max(0.02, other.meta.w * 0.5 * other.scale - pad);
  const clampedLx = THREE.MathUtils.clamp(lx, -halfW, halfW);
  if (other.placement === 'wall') {
    const minZ = Math.min(other.meta.d * 0.35 * other.scale, pad);
    const maxZ = Math.max(minZ, other.meta.d * other.scale - pad);
    return { lx: clampedLx, lz: THREE.MathUtils.clamp(lz, minZ, maxZ) };
  }
  const halfD = Math.max(0.02, other.meta.d * 0.5 * other.scale - pad);
  return { lx: clampedLx, lz: THREE.MathUtils.clamp(lz, -halfD, halfD) };
}

function localToWorldXZ(other, lx, lz) {
  const cos = Math.cos(other.group.rotation.y);
  const sin = Math.sin(other.group.rotation.y);
  return {
    x: other.group.position.x + lx * cos + lz * sin,
    z: other.group.position.z - lx * sin + lz * cos
  };
}

function findSurfaceHeightAt(x, z, excludeUid, preferredY = null) {
  const baseFloorY = getFloorYAt(x, z, CZ_WORLD, BN_WORLD, QT_WORLD);
  let bestY = baseFloorY;
  let bestDist = preferredY !== null ? Math.abs(baseFloorY - preferredY) : Infinity;

  for (const other of sceneItems) {
    if (other.uid === excludeUid || !other.meta?.isSurface || !other.group.visible) continue;
    const dx = x - other.group.position.x;
    const dz = z - other.group.position.z;
    const rot = other.group.rotation.y;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    // Inversa da rotacao Y do Three.js (x' = x*cos - z*sin, z' = x*sin + z*cos)
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const halfW = other.meta.w * 0.5 * other.scale;
    const insideX = Math.abs(lx) <= halfW;
    const insideZ = other.placement === 'wall'
      ? (lz >= -0.02 && lz <= other.meta.d * other.scale + 0.04)
      : (Math.abs(lz) <= other.meta.d * 0.5 * other.scale);

    if (insideX && insideZ) {
      const tiers = getSurfaceTiers(other);
      for (const tLocal of tiers) {
        const wy = other.group.position.y + tLocal * other.scale;
        if (preferredY !== null) {
          const d = Math.abs(wy - preferredY);
          if (d < bestDist) {
            bestDist = d;
            bestY = wy;
          }
        } else if (wy > bestY) {
          bestY = wy;
        }
      }
    }
  }
  return bestY;
}

function raycastSurfaceTarget(rc, excludeUid) {
  const candidates = [];
  for (const other of sceneItems) {
    if (other.uid === excludeUid || !other.meta?.isSurface || !other.group.visible) continue;
    candidates.push(other.group);
  }
  if (candidates.length === 0) return null;
  const hits = rc.intersectObjects(candidates, true);
  if (hits.length === 0) return null;

  const hit = hits[0];
  const uid = hit.object.userData.itemUid;
  const other = sceneItems.find(i => i.uid === uid);
  if (!other) return null;

  const tiers = getSurfaceTiers(other);
  let bestTierY = other.group.position.y + tiers[0] * other.scale;
  let bestDist = Infinity;
  for (const tLocal of tiers) {
    const wy = other.group.position.y + tLocal * other.scale;
    const d = Math.abs(wy - hit.point.y);
    if (d < bestDist) {
      bestDist = d;
      bestTierY = wy;
    }
  }

  const dx = hit.point.x - other.group.position.x;
  const dz = hit.point.z - other.group.position.z;
  const rot = other.group.rotation.y;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const clamped = clampLocalToSurface(other, lx, lz, 0.045);
  const worldXZ = localToWorldXZ(other, clamped.lx, clamped.lz);
  return { x: worldXZ.x, y: bestTierY, z: worldXZ.z, surface: other };
}

function findBestWallHit(rc, onlyVisible = true) {
  let best = null;
  let bestDist = Infinity;
  for (const wp of wallPlanes) {
    const wallObj = wp.room === 'quarto'
      ? wallGroups[wp.name]
      : wp.room === 'cozinha'
        ? cozinhaApi.shell.walls[wp.name.replace('cz_', '')]
        : wp.room === 'quintal'
          ? quintalApi.shell.walls[wp.name.replace('qt_', '')]
          : banheiroApi.shell.walls[wp.name.replace('bn_', '')];
    if (onlyVisible && cutawayEnabled && !fpMode.active && wallObj && !wallObj.visible) continue;
    const pt = new THREE.Vector3();
    if (rc.ray.intersectPlane(wp.plane, pt)) {
      let inBounds = false;
      if (wp.room === 'quarto') {
        inBounds = (wp.name === 'north' || wp.name === 'south')
          ? (pt.x >= -HALF_W && pt.x <= HALF_W && pt.y >= 0.12 && pt.y <= ROOM_H - 0.12)
          : (pt.z >= -HALF_D && pt.z <= HALF_D && pt.y >= 0.12 && pt.y <= ROOM_H - 0.12);
      } else if (wp.room === 'cozinha') {
        inBounds = (wp.name === 'cz_north' || wp.name === 'cz_south')
          ? (pt.x >= CZ_WORLD.minX && pt.x <= CZ_WORLD.maxX && pt.y >= CZ_WORLD.floorY + 0.12 && pt.y <= CZ_WORLD.floorY + 2.50)
          : (pt.z >= CZ_WORLD.minZ && pt.z <= CZ_WORLD.maxZ && pt.y >= CZ_WORLD.floorY + 0.12 && pt.y <= CZ_WORLD.floorY + 2.50);
      } else if (wp.room === 'quintal') {
        inBounds = (wp.name === 'qt_north' || wp.name === 'qt_south')
          ? (pt.x >= QT_WORLD.minX && pt.x <= QT_WORLD.maxX && pt.y >= QT_WORLD.floorY + 0.12 && pt.y <= QT_WORLD.floorY + QT_WORLD.height - 0.12)
          : (pt.z >= QT_WORLD.minZ && pt.z <= QT_WORLD.maxZ && pt.y >= QT_WORLD.floorY + 0.12 && pt.y <= QT_WORLD.floorY + QT_WORLD.height - 0.12);
      } else {
        inBounds = (wp.name === 'bn_north' || wp.name === 'bn_south')
          ? (pt.x >= BN_WORLD.minX && pt.x <= BN_WORLD.maxX && pt.y >= BN_WORLD.floorY + 0.12 && pt.y <= BN_WORLD.floorY + BN_WORLD.height - 0.12)
          : (pt.z >= BN_WORLD.minZ && pt.z <= BN_WORLD.maxZ && pt.y >= BN_WORLD.floorY + 0.12 && pt.y <= BN_WORLD.floorY + BN_WORLD.height - 0.12);
      }
      if (inBounds) {
        const dist = camera.position.distanceTo(pt);
        if (dist < bestDist) {
          bestDist = dist;
          best = { wp, pt };
        }
      }
    }
  }
  return best;
}

function applyWallPlacement(item, wp, pt) {
  const minY = wp.room === 'cozinha'
    ? CZ_WORLD.floorY + 0.18
    : wp.room === 'banheiro'
      ? BN_WORLD.floorY + 0.15
      : wp.room === 'quintal'
        ? QT_WORLD.floorY + 0.15
        : 0.18;
  const maxY = wp.room === 'cozinha'
    ? CZ_WORLD.floorY + 2.45
    : wp.room === 'banheiro'
      ? BN_WORLD.floorY + BN_WORLD.height - 0.15
      : wp.room === 'quintal'
        ? QT_WORLD.floorY + QT_WORLD.height - 0.15
        : ROOM_H - 0.18;
  const ny = THREE.MathUtils.clamp(snapVal(pt.y), minY, maxY);
  if (wp.name === 'north' || wp.name === 'south') {
    item.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), -HALF_W + 0.12, HALF_W - 0.12), ny, pt.z);
  } else if (wp.name === 'west' || wp.name === 'east') {
    item.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), -HALF_D + 0.12, HALF_D - 0.12));
  } else if (wp.name === 'cz_north' || wp.name === 'cz_south') {
    item.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), CZ_WORLD.minX + 0.12, CZ_WORLD.maxX - 0.12), ny, pt.z);
  } else if (wp.name === 'cz_west' || wp.name === 'cz_east') {
    item.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), CZ_WORLD.minZ + 0.12, CZ_WORLD.maxZ - 0.12));
  } else if (wp.name === 'qt_north' || wp.name === 'qt_south') {
    item.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), QT_WORLD.minX + 0.10, QT_WORLD.maxX - 0.10), ny, pt.z);
  } else if (wp.name === 'qt_west' || wp.name === 'qt_east') {
    item.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), QT_WORLD.minZ + 0.10, QT_WORLD.maxZ - 0.10));
  } else if (wp.name === 'bn_north' || wp.name === 'bn_south') {
    item.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), BN_WORLD.minX + 0.08, BN_WORLD.maxX - 0.08), ny, pt.z);
  } else {
    item.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), BN_WORLD.minZ + 0.08, BN_WORLD.maxZ - 0.08));
  }
  item.group.rotation.y = wp.rotY;
  item.wall = wp.name;
}

function clampXZToRoom(room, nx, nz) {
  if (room === 'quintal') {
    return {
      x: THREE.MathUtils.clamp(nx, QT_WORLD.minX + 0.10, QT_WORLD.maxX - 0.10),
      z: THREE.MathUtils.clamp(nz, QT_WORLD.minZ + 0.10, QT_WORLD.maxZ - 0.10)
    };
  }
  if (room === 'banheiro') {
    return {
      x: THREE.MathUtils.clamp(nx, BN_WORLD.minX + 0.09, BN_WORLD.maxX - 0.09),
      z: THREE.MathUtils.clamp(nz, BN_WORLD.minZ + 0.09, -HALF_D - 0.06)
    };
  }
  if (room === 'cozinha') {
    return {
      x: THREE.MathUtils.clamp(nx, CZ_WORLD.minX + 0.14, CZ_WORLD.maxX - 0.14),
      z: THREE.MathUtils.clamp(nz, HALF_D + 0.06, CZ_WORLD.maxZ - 0.14)
    };
  }
  return {
    x: THREE.MathUtils.clamp(nx, -HALF_W + 0.14, HALF_W - 0.14),
    z: THREE.MathUtils.clamp(nz, -HALF_D + 0.10, HALF_D - 0.10)
  };
}

function syncCarryUI() {
  const carryBtn = document.getElementById('insp-carry');
  const hint = document.getElementById('fp-carry-hint');
  const active = Boolean(carryingItem);
  if (carryBtn) {
    carryBtn.textContent = active ? 'Soltar (G)' : 'Carregar (G)';
    carryBtn.classList.toggle('active', active);
  }
  if (hint) {
    hint.classList.toggle('hidden', !active || !fpMode.active);
  }
}

function startCarry(item) {
  if (!item) return;
  if (carryingItem && carryingItem.uid === item.uid) {
    stopCarry(true);
    return;
  }
  pushUndo();
  carryingItem = item;
  selectItem(item);
  syncCarryUI();
  showToast(`Carregando ${item.name}. G ou clique solta.`);
}

function stopCarry(notify = true) {
  if (!carryingItem) return;
  const n = carryingItem.name;
  carryingItem = null;
  markShadowsDirty();
  syncCarryUI();
  if (notify) showToast(`${n} solto no lugar`);
}

const _carryDir = new THREE.Vector3();
const _carryTarget = new THREE.Vector3();
const _centerRay = new THREE.Vector2(0, 0);

function updateCarry() {
  if (!carryingItem) return;
  const it = carryingItem;
  if (fpMode.active) {
    raycaster.setFromCamera(_centerRay, camera);
    camera.getWorldDirection(_carryDir);

    if (it.placement === 'wall') {
      const hit = findBestWallHit(raycaster, false);
      if (hit && camera.position.distanceTo(hit.pt) < 4.5) {
        applyWallPlacement(it, hit.wp, hit.pt);
      }
    } else if (it.placement === 'ceiling') {
      const dist = 1.45;
      _carryTarget.copy(camera.position).addScaledVector(_carryDir, dist);
      const room = getRoomAt(_carryTarget.x, _carryTarget.z);
      const cXZ = clampXZToRoom(room, _carryTarget.x, _carryTarget.z);
      const ceilY = getCeilingYAt(cXZ.x, cXZ.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      it.group.position.set(cXZ.x, ceilY - it.meta.h * it.scale, cXZ.z);
    } else if (it.placement === 'tabletop') {
      const surf = raycastSurfaceTarget(raycaster, it.uid);
      if (surf && camera.position.distanceTo(new THREE.Vector3(surf.x, surf.y, surf.z)) < 3.6) {
        it.group.position.set(surf.x, surf.y, surf.z);
      } else {
        const dist = 1.15;
        _carryTarget.copy(camera.position).addScaledVector(_carryDir, dist);
        const room = getRoomAt(_carryTarget.x, _carryTarget.z);
        const cXZ = clampXZToRoom(room, _carryTarget.x, _carryTarget.z);
        const sy = findSurfaceHeightAt(cXZ.x, cXZ.z, it.uid, _carryTarget.y);
        it.group.position.set(cXZ.x, sy, cXZ.z);
      }
    } else {
      const dist = 1.35;
      _carryTarget.copy(camera.position).addScaledVector(_carryDir, dist);
      const room = getRoomAt(_carryTarget.x, _carryTarget.z);
      const cXZ = clampXZToRoom(room, snapVal(_carryTarget.x), snapVal(_carryTarget.z));
      const fy = getFloorYAt(cXZ.x, cXZ.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      it.group.position.set(cXZ.x, fy, cXZ.z);
    }
    syncInspector();
    updateGizmo();
    markShadowsDirty();
  }
}

function getPlaneYForItem(item) {
  if (item.placement === 'tabletop') return item.group.position.y;
  if (item.placement === 'ceiling') return getCeilingYAt(item.group.position.x, item.group.position.z, CZ_WORLD, BN_WORLD, QT_WORLD);
  return getFloorYAt(item.group.position.x, item.group.position.z, CZ_WORLD, BN_WORLD, QT_WORLD);
}

canvas.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  fpHitItemThisDown = false;

  // 1ª pessoa no toque: arrastar é olhar em volta, nunca arrastar móvel.
  // Pegar/soltar objeto é toque curto, tratado no fpMode.
  if (fpMode.active && ev.pointerType !== 'mouse') return;

  if (fpMode.active && carryingItem) {
    stopCarry(true);
    fpHitItemThisDown = true;
    return;
  }

  if (fpMode.active && fpMode.isPointerLocked) {
    pointer.set(0, 0);
  } else {
    setPointer(ev);
  }
  raycaster.setFromCamera(pointer, camera);

  // 1. Alça de rotação no plano do piso do item selecionado (fix parallax)
  if (selectedItem && gizmoHandle.visible && !(fpMode.active && fpMode.isPointerLocked)) {
    const hHits = raycaster.intersectObject(gizmoHandle, false);
    if (hHits.length > 0) {
      setFloorPlaneY(getPlaneYForItem(selectedItem));
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
        pushUndo();
        dragMode = 'rotate';
        dragDidMove = false;
        fpHitItemThisDown = true;
        if (!fpMode.active) controls.enabled = false;
        rotStartAngle = Math.atan2(hitPt.x - selectedItem.group.position.x, hitPt.z - selectedItem.group.position.z);
        itemStartRotY = selectedItem.group.rotation.y;
      }
      return;
    }
  }

  // 2. Seleção e início de arraste de móvel (funciona em Orbital e em 1ª Pessoa!)
  const hits = raycaster.intersectObjects(itemsGroup.children, true);
  if (hits.length > 0) {
    const hitUid = hits[0].object.userData.itemUid;
    const found = sceneItems.find(i => i.uid === hitUid);
    if (found) {
      fpHitItemThisDown = true;
      selectItem(found);
      if (fpMode.active && fpMode.isPointerLocked) return;

      if (!fpMode.active) controls.enabled = false;
      dragDidMove = false;

      if (found.placement === 'wall') {
        dragMode = 'wall';
      } else if (found.placement === 'ceiling') {
        dragMode = 'ceiling';
        setFloorPlaneY(getCeilingYAt(found.group.position.x, found.group.position.z, CZ_WORLD, BN_WORLD, QT_WORLD));
        const pt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(floorPlane, pt)) {
          dragOffset.set(found.group.position.x - pt.x, 0, found.group.position.z - pt.z);
        }
      } else {
        dragMode = 'floor';
        setFloorPlaneY(getPlaneYForItem(found));
        const pt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(floorPlane, pt)) {
          dragOffset.set(found.group.position.x - pt.x, 0, found.group.position.z - pt.z);
        }
      }
      return;
    }
  }

  if (!fpMode.active && selectedItem) selectItem(null);
});

window.addEventListener('pointermove', (ev) => {
  if (!dragMode || !selectedItem) return;
  setPointer(ev);
  raycaster.setFromCamera(pointer, camera);

  if (!dragDidMove) {
    if (dragMode !== 'rotate') pushUndo();
    dragDidMove = true;
  }

  if (dragMode === 'rotate') {
    setFloorPlaneY(getPlaneYForItem(selectedItem));
    const hitPt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
      const curAng = Math.atan2(hitPt.x - selectedItem.group.position.x, hitPt.z - selectedItem.group.position.z);
      let newRot = itemStartRotY + (curAng - rotStartAngle);
      if (snapEnabled) {
        const step = THREE.MathUtils.degToRad(15);
        newRot = Math.round(newRot / step) * step;
      }
      selectedItem.group.rotation.y = newRot;
      syncInspector();
      updateGizmo();
      markShadowsDirty();
    }
  } else if (dragMode === 'ceiling') {
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      const targetCeilY = getCeilingYAt(pt.x + dragOffset.x, pt.z + dragOffset.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      if (Math.abs(-floorPlane.constant - targetCeilY) > 0.01) {
        setFloorPlaneY(targetCeilY);
        raycaster.ray.intersectPlane(floorPlane, pt);
      }
      const room = getRoomAt(pt.x + dragOffset.x, pt.z + dragOffset.z);
      const clamped = clampXZToRoom(room, snapVal(pt.x + dragOffset.x), snapVal(pt.z + dragOffset.z));
      const ceilY = getCeilingYAt(clamped.x, clamped.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      selectedItem.group.position.set(clamped.x, ceilY - selectedItem.meta.h * selectedItem.scale, clamped.z);
      syncInspector();
      updateGizmo();
      markShadowsDirty();
    }
  } else if (dragMode === 'floor') {
    // Itens tabletop (plantas, livros, decor): raycast direto sobre prateleiras/estantes/mesas primeiro!
    if (selectedItem.placement === 'tabletop') {
      const surf = raycastSurfaceTarget(raycaster, selectedItem.uid);
      if (surf) {
        selectedItem.group.position.set(surf.x, surf.y, surf.z);
        syncInspector();
        updateGizmo();
        markShadowsDirty();
        return;
      }
    }
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      const targetFloorY = getFloorYAt(pt.x + dragOffset.x, pt.z + dragOffset.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      if (selectedItem.placement !== 'tabletop' && Math.abs(-floorPlane.constant - targetFloorY) > 0.01) {
        setFloorPlaneY(targetFloorY);
        raycaster.ray.intersectPlane(floorPlane, pt);
      }

      const room = getRoomAt(pt.x + dragOffset.x, pt.z + dragOffset.z);
      const clamped = clampXZToRoom(room, snapVal(pt.x + dragOffset.x), snapVal(pt.z + dragOffset.z));

      selectedItem.group.position.x = clamped.x;
      selectedItem.group.position.z = clamped.z;
      if (selectedItem.placement === 'tabletop') {
        selectedItem.group.position.y = findSurfaceHeightAt(clamped.x, clamped.z, selectedItem.uid, selectedItem.group.position.y);
      } else {
        selectedItem.group.position.y = getFloorYAt(clamped.x, clamped.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      }
      syncInspector();
      updateGizmo();
      markShadowsDirty();
    }
  } else if (dragMode === 'wall') {
    const best = findBestWallHit(raycaster, true);
    if (best) {
      applyWallPlacement(selectedItem, best.wp, best.pt);
      syncInspector();
      updateGizmo();
      markShadowsDirty();
    }
  }
});

window.addEventListener('pointerup', () => {
  if (dragMode) {
    dragMode = null;
    if (!fpMode.active) controls.enabled = true;
    markShadowsDirty();
  }
});

// =============================================================================
// 6. THUMBNAIL GENERATOR LAZY, PREVIEW MODAL 360° E INSPECTOR
// =============================================================================
const thumbGen = new ThumbnailGenerator(THREE, buildModel);
const previewModal = createPreviewModal(THREE, buildModel, (item, color) => spawnFromCatalog(item, color));

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('opacity-0');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('opacity-0'), 2200);
}

function selectItem(item) {
  selectedItem = item;
  if (!item && carryingItem) {
    carryingItem = null;
  }
  const insp = document.getElementById('inspector');
  const hint = document.getElementById('hint-bar');
  if (!item) {
    insp.classList.add('hidden');
    if (typeof fpMode === 'undefined' || !fpMode.active) hint.classList.remove('hidden');
    updateGizmo();
    syncCarryUI();
    refreshSceneList();
    return;
  }
  insp.classList.remove('hidden');
  hint.classList.add('hidden');
  syncInspector();
  syncCarryUI();
  updateGizmo();
  refreshSceneList();
}

function syncInspector() {
  if (!selectedItem) return;
  const it = selectedItem;
  document.getElementById('insp-name').textContent = it.name;
  document.getElementById('insp-badge').textContent = MOUNT_LABELS[it.placement] || 'Chão';

  let deg = Math.round(THREE.MathUtils.radToDeg(it.group.rotation.y)) % 360;
  if (deg < 0) deg += 360;
  document.getElementById('insp-rot').value = deg;
  document.getElementById('insp-rot-val').textContent = deg + '°';

  document.getElementById('insp-y').value = it.group.position.y.toFixed(2);
  document.getElementById('insp-y-val').textContent = it.group.position.y.toFixed(2) + 'm';

  const sc = Math.round(it.scale * 100);
  document.getElementById('insp-scale').value = Math.min(300, Math.max(25, sc));
  const scaleNumEl = document.getElementById('insp-scale-num');
  if (scaleNumEl) scaleNumEl.value = sc;
  ['x', 'y', 'z'].forEach(axis => {
    const pct = Math.round((it.scaleXYZ?.[axis] || 1) * 100);
    const slider = document.getElementById('insp-s' + axis);
    const num = document.getElementById('insp-s' + axis + '-num');
    if (slider) slider.value = Math.min(300, Math.max(25, pct));
    if (num) num.value = pct;
  });
  updateInspectorDims();

  const pal = it.meta.isLight ? LIGHT_PALETTE : COLOR_PALETTE;
  const colBox = document.getElementById('insp-colors');
  colBox.innerHTML = '';
  pal.forEach(hex => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Cor ${hex}`);
    b.className = 'swatch w-5 h-5 cursor-pointer' + (it.color.toLowerCase() === hex.toLowerCase() ? ' active' : '');
    b.style.background = hex;
    b.onclick = () => {
      pushUndo();
      it.color = hex;
      // Bug Fix #3: só clona e pinta materiais marcados explicitamente como tintable
      if ((it.catalogId.startsWith('cz_') || it.catalogId.startsWith('bn_') || it.catalogId.startsWith('qt_')) && it.tintMats.length === 0) {
        it.tintMats = applySelectiveTint(it.group, hex, it.meta, true);
      } else {
        it.tintMats.forEach(m => {
          m.color.set(hex);
          if (m.emissive && it.meta.isLight) m.emissive.set(hex);
        });
      }
      it.lights.forEach(l => l.color.set(hex));
      syncInspector();
    };
    colBox.appendChild(b);
  });
}

function rotateSelectedBy(degDelta) {
  if (!selectedItem) return;
  pushUndo();
  selectedItem.group.rotation.y += THREE.MathUtils.degToRad(degDelta);
  syncInspector();
  updateGizmo();
}

document.getElementById('insp-carry')?.addEventListener('click', () => {
  if (!selectedItem) return;
  if (carryingItem && carryingItem.uid === selectedItem.uid) stopCarry(true);
  else startCarry(selectedItem);
});
document.getElementById('insp-rot-m90').onclick = () => rotateSelectedBy(-90);
document.getElementById('insp-rot-m15').onclick = () => rotateSelectedBy(-15);
document.getElementById('insp-rot-p15').onclick = () => rotateSelectedBy(15);
document.getElementById('insp-rot-p90').onclick = () => rotateSelectedBy(90);

// Bug Fix #5: pushUndo() no pointerdown / primeiro keydown dos sliders do inspector
['insp-rot', 'insp-y', 'insp-scale'].forEach((id) => {
  const el = document.getElementById(id);
  let keyUndoDone = false;
  el.addEventListener('pointerdown', () => {
    if (selectedItem) pushUndo();
  });
  el.addEventListener('keydown', (e) => {
    if (!selectedItem || keyUndoDone) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      pushUndo();
      keyUndoDone = true;
    }
  });
  el.addEventListener('keyup', () => { keyUndoDone = false; });
  el.addEventListener('blur', () => { keyUndoDone = false; });
});

document.getElementById('insp-rot').oninput = (e) => {
  if (!selectedItem) return;
  selectedItem.group.rotation.y = THREE.MathUtils.degToRad(parseFloat(e.target.value));
  document.getElementById('insp-rot-val').textContent = e.target.value + '°';
  updateGizmo();
  markShadowsDirty();
};
document.getElementById('insp-y').oninput = (e) => {
  if (!selectedItem) return;
  const v = parseFloat(e.target.value);
  selectedItem.group.position.y = v;
  document.getElementById('insp-y-val').textContent = v.toFixed(2) + 'm';
  updateGizmo();
  markShadowsDirty();
};
function updateInspectorDims() {
  if (!selectedItem) return;
  const it = selectedItem;
  const cm = (v, axis) => Math.round(v * it.scale * (it.scaleXYZ?.[axis] || 1) * 100);
  const dimsEl = document.getElementById('insp-dims');
  if (dimsEl) dimsEl.textContent =
    `Medidas: ${cm(it.meta.w, 'x')} × ${cm(it.meta.d, 'z')} × ${cm(it.meta.h, 'y')} cm (largura × profundidade × altura)`;
}

function applyItemScale(it) {
  const xyz = it.scaleXYZ || { x: 1, y: 1, z: 1 };
  it.group.scale.set(it.scale * xyz.x, it.scale * xyz.y, it.scale * xyz.z);
}

function applyInspectorScale(pct) {
  if (!selectedItem) return;
  const clamped = Math.min(500, Math.max(10, pct));
  const sc = clamped / 100;
  selectedItem.scale = sc;
  applyItemScale(selectedItem);
  document.getElementById('insp-scale').value = Math.min(300, Math.max(25, clamped));
  const scaleNumEl2 = document.getElementById('insp-scale-num');
  if (scaleNumEl2) scaleNumEl2.value = Math.round(clamped);
  updateInspectorDims();
  updateGizmo();
  markShadowsDirty();
}

document.getElementById('insp-scale').oninput = (e) => applyInspectorScale(parseFloat(e.target.value));
document.getElementById('insp-scale-num').addEventListener('change', (e) => {
  if (!selectedItem) return;
  pushUndo();
  applyInspectorScale(parseFloat(e.target.value) || 100);
});

// Voltar à proporção ideal: escala geral e eixos em 100%
document.getElementById('insp-reset-scale')?.addEventListener('click', () => {
  if (!selectedItem) return;
  pushUndo();
  selectedItem.scale = 1;
  selectedItem.scaleXYZ = { x: 1, y: 1, z: 1 };
  applyItemScale(selectedItem);
  syncInspector();
  updateGizmo();
  markShadowsDirty();
  showToast('Proporção original restaurada');
});

// Proporção por eixo: largura (x), altura do objeto (y), profundidade (z)
['x', 'y', 'z'].forEach(axis => {
  const slider = document.getElementById('insp-s' + axis);
  const num = document.getElementById('insp-s' + axis + '-num');
  const applyAxis = (pct) => {
    if (!selectedItem) return;
    const clamped = Math.min(500, Math.max(10, pct));
    if (!selectedItem.scaleXYZ) selectedItem.scaleXYZ = { x: 1, y: 1, z: 1 };
    selectedItem.scaleXYZ[axis] = clamped / 100;
    applyItemScale(selectedItem);
    if (slider) slider.value = Math.min(300, Math.max(25, clamped));
    if (num) num.value = Math.round(clamped);
    updateInspectorDims();
    updateGizmo();
    markShadowsDirty();
  };
  slider?.addEventListener('pointerdown', () => { if (selectedItem) pushUndo(); });
  slider?.addEventListener('input', (e) => applyAxis(parseFloat(e.target.value)));
  num?.addEventListener('change', (e) => {
    if (!selectedItem) return;
    pushUndo();
    applyAxis(parseFloat(e.target.value) || 100);
  });
});
document.getElementById('insp-dup').onclick = () => duplicateSelected();
document.getElementById('insp-del').onclick = () => {
  if (!selectedItem) return;
  const n = selectedItem.name;
  removeSceneItem(selectedItem, true);
  showToast(`${n} removido`);
};
document.getElementById('insp-close').onclick = () => selectItem(null);

// Bug Fix #2: duplicateSelected() respeita os limites do cômodo do item original
function duplicateSelected() {
  if (!selectedItem) return;
  const it = selectedItem;
  const room = it.wall?.startsWith('bn_')
    ? 'banheiro'
    : it.wall?.startsWith('cz_')
      ? 'cozinha'
      : it.wall?.startsWith('qt_')
        ? 'quintal'
        : getRoomAt(it.group.position.x, it.group.position.z);

  let nx = it.group.position.x;
  let ny = it.group.position.y;
  let nz = it.group.position.z;

  if (it.placement === 'wall') {
    const maxY = room === 'cozinha'
      ? CZ_WORLD.floorY + 2.45
      : room === 'banheiro'
        ? BN_WORLD.floorY + BN_WORLD.height - 0.15
        : room === 'quintal'
          ? QT_WORLD.floorY + QT_WORLD.height - 0.15
          : ROOM_H - 0.18;
    const minY = room === 'cozinha'
      ? CZ_WORLD.floorY + 0.18
      : room === 'banheiro'
        ? BN_WORLD.floorY + 0.15
        : room === 'quintal'
          ? QT_WORLD.floorY + 0.15
          : 0.18;
    ny = THREE.MathUtils.clamp(ny + 0.12, minY, maxY);
  } else if (it.placement === 'ceiling') {
    const offset = 0.24;
    if (room === 'quintal') {
      nx = THREE.MathUtils.clamp(nx + offset, QT_WORLD.minX + 0.14, QT_WORLD.maxX - 0.14);
      nz = THREE.MathUtils.clamp(nz + offset, QT_WORLD.minZ + 0.14, QT_WORLD.maxZ - 0.14);
    } else if (room === 'banheiro') {
      nx = THREE.MathUtils.clamp(nx + offset, BN_WORLD.minX + 0.14, BN_WORLD.maxX - 0.14);
      nz = THREE.MathUtils.clamp(nz + offset, BN_WORLD.minZ + 0.14, BN_WORLD.maxZ - 0.14);
    } else if (room === 'cozinha') {
      nx = THREE.MathUtils.clamp(nx + offset, CZ_WORLD.minX + 0.18, CZ_WORLD.maxX - 0.18);
      nz = THREE.MathUtils.clamp(nz + offset, CZ_WORLD.minZ + 0.18, CZ_WORLD.maxZ - 0.18);
    } else {
      nx = THREE.MathUtils.clamp(nx + offset, -HALF_W + 0.18, HALF_W - 0.18);
      nz = THREE.MathUtils.clamp(nz + offset, -HALF_D + 0.18, HALF_D - 0.18);
    }
    ny = getCeilingYAt(nx, nz, CZ_WORLD, BN_WORLD, QT_WORLD) - it.meta.h * it.scale;
  } else {
    const offset = 0.22;
    if (room === 'quintal') {
      nx = THREE.MathUtils.clamp(nx + offset, QT_WORLD.minX + 0.10, QT_WORLD.maxX - 0.10);
      nz = THREE.MathUtils.clamp(nz + offset, QT_WORLD.minZ + 0.10, QT_WORLD.maxZ - 0.10);
    } else if (room === 'banheiro') {
      nx = THREE.MathUtils.clamp(nx + offset, BN_WORLD.minX + 0.09, BN_WORLD.maxX - 0.09);
      nz = THREE.MathUtils.clamp(nz + offset, BN_WORLD.minZ + 0.09, BN_WORLD.maxZ - 0.09);
    } else if (room === 'cozinha') {
      nx = THREE.MathUtils.clamp(nx + offset, CZ_WORLD.minX + 0.14, CZ_WORLD.maxX - 0.14);
      nz = THREE.MathUtils.clamp(nz + offset, CZ_WORLD.minZ + 0.14, CZ_WORLD.maxZ - 0.14);
    } else {
      nx = THREE.MathUtils.clamp(nx + offset, -HALF_W + 0.14, HALF_W - 0.14);
      nz = THREE.MathUtils.clamp(nz + offset, -HALF_D + 0.10, HALF_D - 0.10);
    }
  }

  const copy = createSceneItem({
    catalogId: it.catalogId,
    x: nx,
    y: ny,
    z: nz,
    rotY: it.group.rotation.y,
    scale: it.scale,
    scaleXYZ: it.scaleXYZ ? { ...it.scaleXYZ } : undefined,
    color: it.color,
    wall: it.wall
  }, true);
  selectItem(copy);
  showToast(`${it.name} duplicado`);
}

// =============================================================================
// 7. CATALOGO HIERARQUICO (ENCAIXE -> SUBGRUPO) E LISTA DA CENA
// =============================================================================
let activeMount = 'all';
let activeSubgroup = 'all';
let activeSceneRoom = 'all';

const MOUNT_OPTIONS = [
  { key: 'all',      label: 'Todos' },
  { key: 'floor',    label: 'Chão' },
  { key: 'wall',     label: 'Parede' },
  { key: 'tabletop', label: 'Prateleira/Mesa' },
  { key: 'ceiling',  label: 'Teto' }
];

const CHECK_SVG = `<svg class="ui-dd-check" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>`;

function normText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const ddState = {
  openId: null,
  highlightIdx: -1
};

function getDropdownEls(id) {
  const root = document.getElementById(id);
  const trigger = document.getElementById(`${id}-trigger`);
  const menu = document.getElementById(`${id}-menu`);
  const list = document.getElementById(`${id}-list`);
  return { root, trigger, menu, list };
}

function isAnyCatalogDropdownOpen() {
  return ddState.openId !== null;
}

function closeCatalogDropdowns(returnFocusId = null) {
  ['dd-mount', 'dd-subgroup'].forEach(id => {
    const { trigger, menu, list } = getDropdownEls(id);
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('data-open', 'false');
    }
    if (menu) menu.classList.add('hidden');
    if (list) list.querySelectorAll('.ui-dd-option.highlighted').forEach(el => el.classList.remove('highlighted'));
  });
  ddState.openId = null;
  ddState.highlightIdx = -1;
  if (returnFocusId) {
    document.getElementById(`${returnFocusId}-trigger`)?.focus();
  }
}

function setDropdownHighlight(list, idx) {
  if (!list) return;
  const opts = Array.from(list.querySelectorAll('.ui-dd-option'));
  if (opts.length === 0) {
    ddState.highlightIdx = -1;
    return;
  }
  const clamped = ((idx % opts.length) + opts.length) % opts.length;
  ddState.highlightIdx = clamped;
  opts.forEach((el, i) => el.classList.toggle('highlighted', i === clamped));
  opts[clamped].scrollIntoView({ block: 'nearest' });
}

function openCatalogDropdown(id) {
  if (ddState.openId === id) {
    closeCatalogDropdowns();
    return;
  }
  closeCatalogDropdowns();
  const { trigger, menu, list } = getDropdownEls(id);
  if (!trigger || !menu) return;
  menu.classList.remove('hidden');
  trigger.setAttribute('aria-expanded', 'true');
  trigger.setAttribute('data-open', 'true');
  ddState.openId = id;

  if (id === 'dd-subgroup') {
    const searchInput = document.getElementById('dd-subgroup-search');
    if (searchInput) {
      searchInput.value = '';
      renderSubgroupOptions(activeMount, document.getElementById('inventory-search')?.value || '');
      requestAnimationFrame(() => searchInput.focus());
    }
  }

  const opts = list ? Array.from(list.querySelectorAll('.ui-dd-option')) : [];
  const selIdx = opts.findIndex(o => o.classList.contains('selected'));
  setDropdownHighlight(list, selIdx >= 0 ? selIdx : 0);
}

function clearInventoryFilters() {
  activeMount = 'all';
  activeSubgroup = 'all';
  const searchEl = document.getElementById('inventory-search');
  if (searchEl) searchEl.value = '';
  const ddSearchEl = document.getElementById('dd-subgroup-search');
  if (ddSearchEl) ddSearchEl.value = '';
  closeCatalogDropdowns();
  renderInventory();
}

function buildDropdownOption({ key, label, count, selected, onSelect }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.role = 'option';
  btn.setAttribute('aria-selected', selected ? 'true' : 'false');
  btn.className = 'ui-dd-option' + (selected ? ' selected' : '');
  btn.dataset.value = key;
  btn.innerHTML = `
    <span class="ui-dd-option-left">
      ${CHECK_SVG}
      <span class="truncate">${label}</span>
    </span>
    <span class="ui-dd-count">${count}</span>
  `;
  btn.onclick = () => onSelect(key);
  return btn;
}

function renderSubgroupOptions(mount = activeMount, query = '') {
  const list = document.getElementById('dd-subgroup-list');
  const labelEl = document.getElementById('dd-subgroup-label');
  if (!list) return;

  const q = query.trim().toLowerCase();
  const baseList = CATALOG.filter(c =>
    (mount === 'all' || c.placement === mount) &&
    (!q || c.name.toLowerCase().includes(q) || c.dims.toLowerCase().includes(q))
  );

  const counts = new Map();
  for (const c of baseList) {
    const sg = getCatalogSubgroup(c, mount);
    counts.set(sg, (counts.get(sg) || 0) + 1);
  }

  const order = SUBGROUPS_BY_MOUNT[mount] || SUBGROUPS_BY_MOUNT.all;
  const allOptions = [{ key: 'all', label: 'Todos', count: baseList.length }];
  for (const sg of order) {
    const cnt = counts.get(sg) || 0;
    if (cnt > 0) allOptions.push({ key: sg, label: sg, count: cnt });
  }
  for (const [sg, cnt] of counts.entries()) {
    if (!order.includes(sg) && cnt > 0) allOptions.push({ key: sg, label: sg, count: cnt });
  }

  if (activeSubgroup !== 'all' && !allOptions.some(o => o.key === activeSubgroup)) {
    activeSubgroup = 'all';
  }

  const activeObj = allOptions.find(o => o.key === activeSubgroup) || allOptions[0];
  if (labelEl) {
    labelEl.textContent = activeObj.key === 'all'
      ? `Todos (${activeObj.count})`
      : `${activeObj.label} (${activeObj.count})`;
  }

  const filterRaw = document.getElementById('dd-subgroup-search')?.value || '';
  const filterNorm = normText(filterRaw.trim());
  const visibleOptions = filterNorm
    ? allOptions.filter(o => normText(o.label).includes(filterNorm))
    : allOptions;

  list.innerHTML = '';
  if (visibleOptions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'ui-dd-empty';
    empty.textContent = 'Nenhuma categoria encontrada.';
    list.appendChild(empty);
    ddState.highlightIdx = -1;
    return;
  }

  visibleOptions.forEach(o => {
    list.appendChild(buildDropdownOption({
      key: o.key,
      label: o.label,
      count: o.count,
      selected: activeSubgroup === o.key,
      onSelect: (val) => {
        activeSubgroup = val;
        closeCatalogDropdowns('dd-subgroup');
        renderInventory();
      }
    }));
  });

  if (ddState.openId === 'dd-subgroup') {
    const selIdx = visibleOptions.findIndex(o => o.key === activeSubgroup);
    setDropdownHighlight(list, selIdx >= 0 ? selIdx : 0);
  }
}

function renderCatalogDropdowns(mount = activeMount, query = '') {
  const mountList = document.getElementById('dd-mount-list');
  const mountLabel = document.getElementById('dd-mount-label');
  const q = query.trim().toLowerCase();

  const matchingQuery = CATALOG.filter(c =>
    !q || c.name.toLowerCase().includes(q) || c.dims.toLowerCase().includes(q)
  );

  const mountCounts = { all: matchingQuery.length, floor: 0, wall: 0, tabletop: 0, ceiling: 0 };
  for (const c of matchingQuery) {
    if (c.placement in mountCounts) mountCounts[c.placement] += 1;
  }

  if (mountLabel) {
    const current = MOUNT_OPTIONS.find(m => m.key === mount) || MOUNT_OPTIONS[0];
    mountLabel.textContent = `${current.label} (${mountCounts[current.key] ?? 0})`;
  }

  if (mountList) {
    mountList.innerHTML = '';
    MOUNT_OPTIONS.forEach(m => {
      mountList.appendChild(buildDropdownOption({
        key: m.key,
        label: m.label,
        count: mountCounts[m.key] ?? 0,
        selected: mount === m.key,
        onSelect: (val) => {
          activeMount = val;
          activeSubgroup = 'all';
          closeCatalogDropdowns('dd-mount');
          renderInventory();
        }
      }));
    });
  }

  renderSubgroupOptions(mount, query);
}

function renderInventory(_ignored = null, queryOverride = null, mountOverride = null) {
  if (mountOverride !== null) activeMount = mountOverride;
  const query = queryOverride !== null
    ? queryOverride
    : (document.getElementById('inventory-search')?.value || '');

  renderCatalogDropdowns(activeMount, query);

  const scrollRoot = document.getElementById('inventory-scroll');
  const grid = document.getElementById('inventory-grid');
  grid.innerHTML = '';
  thumbGen.resetObserver(scrollRoot);

  const q = query.trim().toLowerCase();
  const filtered = CATALOG.filter(c => {
    if (activeMount !== 'all' && c.placement !== activeMount) return false;
    if (q && !c.name.toLowerCase().includes(q) && !c.dims.toLowerCase().includes(q)) return false;
    if (activeSubgroup !== 'all' && getCatalogSubgroup(c, activeMount) !== activeSubgroup) return false;
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-2 py-8 px-3 text-center space-y-2.5">
        <div class="text-xs text-muted">Nenhum item encontrado com esse filtro.</div>
        <button id="btn-clear-filters" type="button" class="ui-btn !text-xs">Limpar filtros</button>
      </div>
    `;
    document.getElementById('btn-clear-filters')?.addEventListener('click', clearInventoryFilters);
    return;
  }

  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'inv-card min-h-[172px] flex flex-col overflow-hidden group cursor-pointer';
    const mountLabel = MOUNT_LABELS[c.placement] || 'Chão';
    const mountClass = c.placement === 'tabletop' ? 'badge-mount-tabletop' : 'badge-mount';
    const customBadge = c.isCustom
      ? `<span class="px-1.5 py-0.5 text-[9px] font-semibold badge-custom">IA / Custom</span>`
      : '';
    const surfaceBadge = c.isSurface && (c.id.startsWith('shf_') || c.id === 'wall_shelf' || c.id.includes('shelf'))
      ? `<span class="px-1.5 py-0.5 text-[9px] font-semibold badge-surface">Empilhável</span>`
      : '';
    const customDelBtn = c.isCustom
      ? `<button type="button" class="btn-del-custom w-6 h-6 inv-icon-btn-danger flex items-center justify-center cursor-pointer" title="Excluir item customizado" aria-label="Excluir ${c.name}">✕</button>`
      : '';

    card.innerHTML = `
      <div class="relative h-24 shrink-0 thumb-stage thumb-placeholder flex items-center justify-center p-2 overflow-hidden">
        <img alt="${c.name}" class="thumb-img w-full h-full object-contain group-hover:scale-105 transition-transform duration-200 pointer-events-none" />
        <div class="absolute top-2 left-2 flex flex-col gap-1 items-start">
          <span class="px-1.5 py-0.5 text-[9px] font-semibold ${mountClass}">
            ${mountLabel}
          </span>
          ${customBadge}${surfaceBadge}
        </div>
        <div class="absolute top-2 right-2 flex items-center gap-1">
          ${customDelBtn}
          <button type="button" class="btn-3d-view w-6 h-6 inv-icon-btn flex items-center justify-center cursor-pointer" title="Inspecionar em 3D (360°)" aria-label="Inspecionar ${c.name} em 3D">
            <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
        </div>
      </div>
      <div class="p-2.5 flex-1 flex flex-col justify-between gap-1 bg-surface">
        <div class="text-[11px] font-semibold text-ink leading-tight line-clamp-2">${c.name}</div>
        <div class="flex items-center justify-between text-[10px] text-muted tabular-nums">
          <span>${c.dims}</span>
          <span class="text-accent font-semibold group-hover:translate-x-0.5 transition-transform">+ Colocar</span>
        </div>
      </div>
    `;
    const img = card.querySelector('img');
    card.onclick = (e) => {
      if (e.target.closest('.btn-del-custom')) {
        e.stopPropagation();
        if (removeCustomItemById(c.id)) {
          saveCustomCatalog(getCustomItems());
          for (const k of [...thumbCache.keys()]) {
            if (k.startsWith(c.id + '_')) thumbCache.delete(k);
          }
          renderInventory();
          showToast(`${c.name} removido do catálogo`);
        }
      } else if (e.target.closest('.btn-3d-view')) {
        e.stopPropagation();
        previewModal.open(c);
      } else {
        spawnFromCatalog(c);
      }
    };
    grid.appendChild(card);
    thumbGen.observe(img, c);
  });
}

function spawnFromCatalog(c, customColor = null) {
  const cfg = { catalogId: c.id, color: customColor || c.defaultColor };

  if (typeof fpMode !== 'undefined' && fpMode.active) {
    // Em 1ª Pessoa: coloca direto à frente do olhar no cômodo atual
    raycaster.setFromCamera(_centerRay, camera);
    camera.getWorldDirection(_carryDir);
    if (c.placement === 'wall') {
      const hit = findBestWallHit(raycaster, false);
      if (hit) {
        const tempItem = createSceneItem({ ...cfg, x: hit.pt.x, y: hit.pt.y, z: hit.pt.z }, true);
        applyWallPlacement(tempItem, hit.wp, hit.pt);
        selectItem(tempItem);
        showToast(`${c.name} adicionado. Pressione G para mover.`);
        return;
      }
    } else if (c.placement === 'tabletop') {
      const surf = raycastSurfaceTarget(raycaster, -1);
      if (surf) {
        cfg.x = surf.x;
        cfg.y = surf.y;
        cfg.z = surf.z;
        const item = createSceneItem(cfg, true);
        selectItem(item);
        showToast(`${c.name} colocado na prateleira!`);
        return;
      }
    }
    _carryTarget.copy(camera.position).addScaledVector(_carryDir, 1.25);
    const room = getRoomAt(_carryTarget.x, _carryTarget.z);
    const cXZ = clampXZToRoom(room, _carryTarget.x, _carryTarget.z);
    cfg.x = cXZ.x;
    cfg.z = cXZ.z;
    cfg.y = c.placement === 'ceiling'
      ? getCeilingYAt(cXZ.x, cXZ.z, CZ_WORLD, BN_WORLD, QT_WORLD) - c.h
      : c.placement === 'tabletop'
        ? findSurfaceHeightAt(cXZ.x, cXZ.z, -1)
        : getFloorYAt(cXZ.x, cXZ.z, CZ_WORLD, BN_WORLD, QT_WORLD);
    const item = createSceneItem(cfg, true);
    selectItem(item);
    showToast(`${c.name} adicionado à sua frente. G carrega.`);
    return;
  }

  if (c.placement === 'ceiling') {
    const tgtRoom = getRoomAt(controls.target.x, controls.target.z);
    if (tgtRoom === 'quintal') {
      cfg.x = (QT_WORLD.minX + QT_WORLD.maxX) * 0.5;
      cfg.z = (QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5;
    } else if (tgtRoom === 'banheiro' || c.cat === 'bathroom') {
      cfg.x = (BN_WORLD.minX + BN_WORLD.maxX) * 0.5;
      cfg.z = (BN_WORLD.minZ + BN_WORLD.maxZ) * 0.5;
    } else if (tgtRoom === 'cozinha' || c.cat === 'kitchen') {
      cfg.x = (CZ_WORLD.minX + CZ_WORLD.maxX) * 0.5;
      cfg.z = (CZ_WORLD.minZ + CZ_WORLD.maxZ) * 0.5;
    } else {
      cfg.x = 0;
      cfg.z = 0;
    }
    cfg.y = getCeilingYAt(cfg.x, cfg.z, CZ_WORLD, BN_WORLD, QT_WORLD) - c.h;
    cfg.rotY = 0;
  } else if (c.placement === 'tabletop') {
    // Tenta apoiar sobre uma prateleira ou estante visível no quarto/cômodo atual
    const tgtRoom = getRoomAt(controls.target.x, controls.target.z);
    const surf = sceneItems.find(it => it.meta?.isSurface && getRoomAt(it.group.position.x, it.group.position.z) === tgtRoom);
    if (surf) {
      const tiers = getSurfaceTiers(surf);
      const localZ = surf.placement === 'wall' ? Math.min(surf.meta.d * 0.55 * surf.scale, surf.meta.d * surf.scale - 0.05) : 0;
      const wp = localToWorldXZ(surf, 0, localZ);
      cfg.x = wp.x;
      cfg.z = wp.z;
      cfg.y = surf.group.position.y + tiers[tiers.length - 1] * surf.scale;
      cfg.rotY = surf.group.rotation.y;
    } else {
      cfg.x = 0;
      cfg.z = 0;
      cfg.y = findSurfaceHeightAt(0, 0, -1);
      cfg.rotY = 0;
    }
  } else if (c.id.startsWith('qt_')) {
    if (c.placement === 'wall') {
      cfg.x = QT_WORLD.maxX - 0.012;
      cfg.y = QT_WORLD.floorY + (c.defaultY || 0.72);
      cfg.z = QT_WORLD.maxZ - 0.45;
      cfg.rotY = -Math.PI / 2;
      cfg.wall = 'qt_east';
    } else {
      cfg.x = (QT_WORLD.minX + QT_WORLD.maxX) * 0.5 + (Math.random() - 0.5) * 0.35;
      cfg.y = QT_WORLD.floorY;
      cfg.z = (QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5 + (Math.random() - 0.5) * 0.35;
      cfg.rotY = 0;
    }
  } else if (c.cat === 'bathroom' || c.cat === 'bath_laundry') {
    if (c.placement === 'wall') {
      cfg.x = BN_WORLD.minX + 0.012;
      cfg.y = BN_WORLD.floorY + (c.defaultY || 1.35);
      cfg.z = -3.05;
      cfg.rotY = Math.PI / 2;
      cfg.wall = 'bn_west';
    } else {
      cfg.x = (BN_WORLD.minX + BN_WORLD.maxX) * 0.5;
      cfg.y = BN_WORLD.floorY;
      cfg.z = -3.00 + (Math.random() - 0.5) * 0.35;
      cfg.rotY = 0;
    }
  } else if (c.placement === 'wall') {
    cfg.x = -HALF_W + 0.015;
    cfg.y = c.defaultY || 1.60;
    cfg.z = 0;
    cfg.rotY = Math.PI / 2;
    cfg.wall = 'west';
  } else if (c.cat === 'kitchen') {
    cfg.x = -0.10 + (Math.random() - 0.5) * 0.4;
    cfg.y = CZ_WORLD.floorY;
    cfg.z = 3.65 + (Math.random() - 0.5) * 0.4;
    cfg.rotY = 0;
  } else {
    cfg.x = (Math.random() - 0.5) * 0.4;
    cfg.y = 0;
    cfg.z = (Math.random() - 0.5) * 0.4;
    cfg.rotY = 0;
  }
  const item = createSceneItem(cfg, true);
  selectItem(item);
  showToast(`${c.name} adicionado. Arraste para posicionar.`);
}

function getItemRoom(it) {
  if (it.wall?.startsWith('bn_')) return 'banheiro';
  if (it.wall?.startsWith('cz_')) return 'cozinha';
  if (it.wall?.startsWith('qt_')) return 'quintal';
  return getRoomAt(it.group.position.x, it.group.position.z);
}

function refreshSceneList() {
  const list = document.getElementById('scene-list');
  const visible = activeSceneRoom === 'all'
    ? sceneItems
    : sceneItems.filter(it => getItemRoom(it) === activeSceneRoom);
  document.getElementById('scene-count').textContent = visible.length;
  list.innerHTML = '';
  if (visible.length === 0) {
    list.innerHTML = `<div class="py-8 px-3 text-center text-xs text-muted">Nenhum objeto neste filtro. Escolha um item no Catálogo para começar.</div>`;
    return;
  }
  visible.forEach(it => {
    const active = selectedItem && selectedItem.uid === it.uid;
    const row = document.createElement('div');
    row.className = `scene-row flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer ${active ? 'active' : ''}`;
    row.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-3 h-3 rounded-full border border-rose-strong shrink-0" style="background:${it.color}"></span>
        <span class="truncate">${it.name}</span>
      </div>
      <button type="button" class="del-row text-muted hover:text-error px-1.5 py-0.5 rounded-full cursor-pointer" title="Remover" aria-label="Remover ${it.name}">✕</button>
    `;
    row.onclick = (e) => {
      if (e.target.closest('.del-row')) {
        e.stopPropagation();
        removeSceneItem(it, true);
      } else {
        selectItem(it);
      }
    };
    list.appendChild(row);
  });
}

// =============================================================================
// 8. AMBIENTE (PAREDES, PISO, LUZ, PORTA BANHEIRO) E CONTROLES GLOBAIS
// =============================================================================
const wallSwatchBox = document.getElementById('wall-swatches');
WALL_COLORS.forEach(wc => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch w-7 h-7 cursor-pointer';
  b.style.background = wc.hex;
  b.title = wc.name;
  b.onclick = () => paintWalls(wc.hex, wc.name);
  wallSwatchBox.appendChild(b);
});

function paintWalls(hex, name) {
    pushUndo();
    const target = document.getElementById('wall-target').value;
    const wc = { hex, name };
    if (target === 'all') {
      Object.keys(wallMats).forEach(k => {
        roomState.wallColors[k] = wc.hex;
        wallMats[k].color.set(wc.hex);
      });
    } else if (target === 'cz_all') {
      if (cozinhaApi.wallMats) {
        Object.keys(cozinhaApi.wallMats).forEach(k => {
          roomState.wallColors['cz_' + k] = wc.hex;
          cozinhaApi.wallMats[k].color.set(wc.hex);
        });
      }
    } else if (target.startsWith('cz_')) {
      const k = target.slice(3);
      if (cozinhaApi.wallMats && cozinhaApi.wallMats[k]) {
        roomState.wallColors[target] = wc.hex;
        cozinhaApi.wallMats[k].color.set(wc.hex);
      }
    } else {
      roomState.wallColors[target] = wc.hex;
      wallMats[target].color.set(wc.hex);
    }
    showToast(`Parede pintada: ${wc.name}`);
}

// Cor personalizada: pinta ao vivo enquanto escolhe no seletor do sistema
const customColorInput = document.getElementById('wall-custom-color');
if (customColorInput) {
  let customUndoPushed = false;
  customColorInput.addEventListener('input', () => {
    if (!customUndoPushed) { pushUndo(); customUndoPushed = true; }
    const hex = customColorInput.value;
    const target = document.getElementById('wall-target').value;
    const apply = (mats, prefix) => Object.keys(mats).forEach(k => {
      roomState.wallColors[prefix + k] = hex;
      mats[k].color.set(hex);
    });
    if (target === 'all') apply(wallMats, '');
    else if (target === 'cz_all') { if (cozinhaApi.wallMats) apply(cozinhaApi.wallMats, 'cz_'); }
    else if (target.startsWith('cz_')) {
      const k = target.slice(3);
      if (cozinhaApi.wallMats && cozinhaApi.wallMats[k]) {
        roomState.wallColors[target] = hex;
        cozinhaApi.wallMats[k].color.set(hex);
      }
    } else if (wallMats[target]) {
      roomState.wallColors[target] = hex;
      wallMats[target].color.set(hex);
    }
  });
  customColorInput.addEventListener('change', () => {
    customUndoPushed = false;
    showToast(`Parede pintada: ${customColorInput.value}`);
  });
}

// Dropdown customizado do seletor de parede (o <select> fica escondido
// só como fonte do valor, pra não mexer no resto do código)
(function setupWallSelect() {
  const select = document.getElementById('wall-target');
  const btn = document.getElementById('wall-target-btn');
  const menu = document.getElementById('wall-target-menu');
  const label = document.getElementById('wall-target-label');
  if (!select || !btn || !menu) return;

  const render = () => {
    menu.innerHTML = '';
    select.querySelectorAll('optgroup').forEach(group => {
      const g = document.createElement('div');
      g.className = 'wall-select-group';
      g.textContent = group.label;
      menu.appendChild(g);
      group.querySelectorAll('option').forEach(opt => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'wall-select-item' + (opt.value === select.value ? ' active' : '');
        item.textContent = opt.textContent;
        item.onclick = () => {
          select.value = opt.value;
          label.textContent = opt.textContent;
          menu.classList.add('hidden');
          btn.setAttribute('aria-expanded', 'false');
        };
        menu.appendChild(item);
      });
    });
  };
  btn.onclick = (e) => {
    e.stopPropagation();
    const opening = menu.classList.contains('hidden');
    if (opening) render();
    menu.classList.toggle('hidden', !opening);
    btn.setAttribute('aria-expanded', String(opening));
  };
  document.addEventListener('click', (e) => {
    if (!menu.classList.contains('hidden') && !e.target.closest('.wall-select')) {
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    }
  });
})();

function applyFloorStyle(style, recordUndo = true) {
  if (recordUndo) pushUndo();
  roomState.floorStyle = style;
  const pbr = sharedTex.floorPBR[style] || sharedTex.floorPBR.mosaic;
  floorMat.map = pbr.map;
  floorMat.bumpMap = pbr.bumpMap;
  floorMat.bumpScale = pbr.bumpScale;
  floorMat.roughnessMap = pbr.roughnessMap;
  floorMat.roughness = pbr.roughness;
  floorMat.needsUpdate = true;
  document.querySelectorAll('.floor-btn').forEach(b => b.classList.toggle('active', b.dataset.floor === style));
}

function applyLightPreset(preset, recordUndo = true) {
  if (recordUndo) pushUndo();
  roomState.lightPreset = preset;
  if (preset === 'day') {
    scene.background.set('#FAF0EE');
    ambLight.intensity = 0.55; ambLight.color.set('#f1f5f9');
    ceilingPoint.intensity = 3.4; ceilingPoint.color.set('#f8fbff');
    doorFill.intensity = 0.88; doorFill.color.set('#fff6ea');
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
    plafonMat.emissiveIntensity = 2.2;
    cozinhaApi.mainLight.intensity = 2.4; cozinhaApi.mainLight.color.set('#f4f8ff');
    cozinhaApi.sinkFill.intensity = 0.7;
    cozinhaApi.plafonMat.emissiveIntensity = 1.2;
    banheiroApi.ceilingLight.intensity = 2.4; banheiroApi.ceilingLight.color.set('#fff8ee');
    banheiroApi.windowBounce.intensity = 0.65;
    banheiroApi.bulbMat.emissiveIntensity = 0.95;
    quintalApi.ceilingLight.intensity = 1.4; quintalApi.ceilingLight.color.set('#f4f7fc');
    quintalApi.hemiLight.intensity = 0.65;
  } else if (preset === 'warm') {
    scene.background.set('#F3E4DF');
    ambLight.intensity = 0.42; ambLight.color.set('#fde68a');
    ceilingPoint.intensity = 2.6; ceilingPoint.color.set('#ffdfb8');
    doorFill.intensity = 0.65; doorFill.color.set('#fdba74');
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.52;
    plafonMat.emissiveIntensity = 1.6;
    cozinhaApi.mainLight.intensity = 1.8; cozinhaApi.mainLight.color.set('#ffdfb8');
    cozinhaApi.sinkFill.intensity = 0.5;
    cozinhaApi.plafonMat.emissiveIntensity = 0.9;
    banheiroApi.ceilingLight.intensity = 1.8; banheiroApi.ceilingLight.color.set('#ffdfb8');
    banheiroApi.windowBounce.intensity = 0.45;
    banheiroApi.bulbMat.emissiveIntensity = 0.75;
    quintalApi.ceilingLight.intensity = 1.1; quintalApi.ceilingLight.color.set('#ffdfb8');
    quintalApi.hemiLight.intensity = 0.45;
  } else {
    scene.background.set('#1C1A17');
    ambLight.intensity = 0.16; ambLight.color.set('#64748b');
    ceilingPoint.intensity = 0.45; ceilingPoint.color.set('#ffd29d');
    doorFill.intensity = 0.16; doorFill.color.set('#64748b');
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.18;
    plafonMat.emissiveIntensity = 0.35;
    cozinhaApi.mainLight.intensity = 0.45; cozinhaApi.mainLight.color.set('#ffd29d');
    cozinhaApi.sinkFill.intensity = 0.25;
    cozinhaApi.plafonMat.emissiveIntensity = 0.3;
    banheiroApi.ceilingLight.intensity = 0.65; banheiroApi.ceilingLight.color.set('#ffd29d');
    banheiroApi.windowBounce.intensity = 0.15;
    banheiroApi.bulbMat.emissiveIntensity = 0.35;
    quintalApi.ceilingLight.intensity = 0.45; quintalApi.ceilingLight.color.set('#ffd29d');
    quintalApi.hemiLight.intensity = 0.18;
  }
  document.querySelectorAll('.light-btn').forEach(b => b.classList.toggle('active', b.dataset.light === preset));
  markShadowsDirty();
}

function applyBathDoorEnabled(enabled, recordUndo = true) {
  if (recordUndo) pushUndo();
  roomState.bathDoorEnabled = Boolean(enabled);
  banheiroApi.setDoorEnabled(roomState.bathDoorEnabled);
  banheiroApi.setDoorOpen('opening_passage_01', doorOpen ? 0.88 : 0);
  const btn = document.getElementById('btn-bath-door');
  const st = document.getElementById('btn-bath-door-status');
  btn.classList.toggle('active', roomState.bathDoorEnabled);
  st.textContent = roomState.bathDoorEnabled ? 'Instalada' : 'Vão Aberto';
}

document.getElementById('btn-bath-door').onclick = () => {
  applyBathDoorEnabled(!roomState.bathDoorEnabled, true);
  showToast(roomState.bathDoorEnabled ? 'Porta branca instalada no banheiro' : 'Porta do banheiro removida');
};
document.querySelectorAll('.floor-btn').forEach(b => { b.onclick = () => applyFloorStyle(b.dataset.floor, true); });
document.querySelectorAll('.light-btn').forEach(b => { b.onclick = () => applyLightPreset(b.dataset.light, true); });

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById(btn.dataset.tab).classList.remove('hidden');
  };
});
document.getElementById('dd-mount-trigger')?.addEventListener('click', (e) => {
  e.stopPropagation();
  openCatalogDropdown('dd-mount');
});
document.getElementById('dd-subgroup-trigger')?.addEventListener('click', (e) => {
  e.stopPropagation();
  openCatalogDropdown('dd-subgroup');
});
document.getElementById('dd-subgroup-search')?.addEventListener('input', () => {
  renderSubgroupOptions(activeMount, document.getElementById('inventory-search')?.value || '');
});
document.getElementById('dd-subgroup-search')?.addEventListener('keydown', (e) => {
  const list = document.getElementById('dd-subgroup-list');
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    setDropdownHighlight(list, ddState.highlightIdx + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setDropdownHighlight(list, ddState.highlightIdx - 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const opts = list ? Array.from(list.querySelectorAll('.ui-dd-option')) : [];
    const target = opts[ddState.highlightIdx] || opts[0];
    if (target) target.click();
  }
});
document.addEventListener('pointerdown', (e) => {
  if (!ddState.openId) return;
  if (!e.target.closest('#dd-mount') && !e.target.closest('#dd-subgroup')) {
    closeCatalogDropdowns();
  }
});
document.querySelectorAll('.scene-room-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.scene-room-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeSceneRoom = btn.dataset.sroom;
    refreshSceneList();
  };
});
document.getElementById('inventory-search').oninput = () => renderInventory();

const sidebar = document.getElementById('sidebar');
let sidebarOpen = window.innerWidth >= 768;
if (!sidebarOpen) sidebar.classList.add('-translate-x-[120%]');
document.getElementById('btn-toggle-sidebar').onclick = () => {
  sidebarOpen = !sidebarOpen;
  sidebar.classList.toggle('-translate-x-[120%]', !sidebarOpen);
};

// Menu inferior do celular: abre a folha na aba tocada; tocar de novo fecha.
document.querySelectorAll('#mobile-bottom-nav button').forEach(btn => {
  btn.onclick = () => {
    const wasOpen = sidebarOpen && btn.classList.contains('active');
    document.querySelectorAll('#mobile-bottom-nav button').forEach(b => b.classList.remove('active'));
    if (wasOpen) {
      sidebarOpen = false;
      sidebar.classList.add('-translate-x-[120%]');
      return;
    }
    btn.classList.add('active');
    document.querySelector(`.tab-btn[data-tab="${btn.dataset.openTab}"]`)?.click();
    sidebarOpen = true;
    sidebar.classList.remove('-translate-x-[120%]');
  };
});

let camAnim = null;
document.querySelectorAll('.cam-btn').forEach(btn => {
  btn.onclick = () => {
    const p = CAM_PRESETS[btn.dataset.cam];
    if (!p) return;
    document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === btn.dataset.cam));
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...p.pos),
      startTgt: controls.target.clone(),
      endTgt: new THREE.Vector3(...p.tgt),
      t: 0
    };
  };
});

function syncOptionButtons() {
  const snapBtn = document.getElementById('btn-snap');
  if (snapBtn) {
    snapBtn.classList.toggle('active', snapEnabled);
    const st = snapBtn.querySelector('.opt-state');
    if (st) st.textContent = snapEnabled ? 'Ligada' : 'Livre';
  }
  const cutBtn = document.getElementById('btn-cutaway');
  if (cutBtn) {
    cutBtn.classList.toggle('active', cutawayEnabled);
    const st = cutBtn.querySelector('.opt-state');
    if (st) st.textContent = cutawayEnabled ? 'Ligada' : 'Desligada';
  }
  const doorBtn = document.getElementById('btn-door');
  if (doorBtn) {
    doorBtn.classList.toggle('active', doorOpen);
    const st = doorBtn.querySelector('.opt-state');
    if (st) st.textContent = doorOpen ? 'Aberta' : 'Fechada';
  }
  const perfBtn = document.getElementById('btn-perf-mode');
  const perfLabel = document.getElementById('perf-mode-label');
  if (perfBtn) perfBtn.classList.toggle('active', perfMode === 'balanced');
  if (perfLabel) perfLabel.textContent = perfMode === 'balanced' ? 'Ativo' : 'Qualidade Alta';
}

function applyPerfMode(mode) {
  perfMode = mode === 'high' ? 'high' : 'balanced';
  try { localStorage.setItem(PERF_MODE_STORAGE, perfMode); } catch {}
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  const sSize = perfMode === 'high' ? 2048 : 1024;
  if (doorFill.shadow.mapSize.x !== sSize) {
    doorFill.shadow.mapSize.set(sSize, sSize);
    if (doorFill.shadow.map) {
      doorFill.shadow.map.dispose();
      doorFill.shadow.map = null;
    }
  }
  markShadowsDirty();
  syncOptionButtons();
}

document.getElementById('btn-snap').onclick = () => {
  snapEnabled = !snapEnabled;
  syncOptionButtons();
  showToast(snapEnabled ? 'Grade 10 cm ativada' : 'Movimento livre ativado');
};
document.getElementById('btn-cutaway').onclick = () => {
  cutawayEnabled = !cutawayEnabled;
  syncOptionButtons();
  markShadowsDirty();
  showToast(cutawayEnabled ? 'Paredes automáticas ligadas' : 'Todas as paredes visíveis');
};
document.getElementById('btn-door').onclick = () => {
  doorOpen = !doorOpen;
  doorTargetAngle = doorOpen ? Math.PI * 0.52 : 0;
  cozinhaApi.setDoorOpen('cz_open_porta_ext', doorOpen ? 0.55 : 0);
  banheiroApi.setDoorOpen('opening_passage_01', doorOpen ? 0.88 : 0);
  syncOptionButtons();
  markShadowsDirty();
};
document.getElementById('btn-perf-mode')?.addEventListener('click', () => {
  applyPerfMode(perfMode === 'balanced' ? 'high' : 'balanced');
  showToast(perfMode === 'balanced' ? 'Modo Leve ativado (mais FPS)' : 'Qualidade Alta ativada');
});
document.getElementById('btn-clean').onclick = () => {
  const clutter = sceneItems.filter(i => i.isClutter);
  if (clutter.length === 0) {
    showToast('Quarto já está sem bagunça');
    return;
  }
  pushUndo();
  clutter.forEach(c => removeSceneItem(c, false));
  showToast('Mochilas e caixa organizadora removidas');
};
document.getElementById('btn-undo').onclick = () => performUndo();
document.getElementById('btn-redo')?.addEventListener('click', () => performRedo());
document.getElementById('fp-btn-undo')?.addEventListener('click', () => performUndo());
document.getElementById('fp-btn-redo')?.addEventListener('click', () => performRedo());
// Salvamento automático: F5 ou fechar a aba não perde mais o layout.
// Grava no navegador a cada poucos segundos se algo mudou, e ao sair da página.
let lastAutoSaveJson = '';
function autoSaveLayout() {
  try {
    const json = JSON.stringify(getSnapshot());
    if (json === lastAutoSaveJson) return;
    lastAutoSaveJson = json;
    localStorage.setItem(STORAGE_KEY, json);
  } catch { /* navegador sem espaço/permissão: ignora */ }
}
setInterval(autoSaveLayout, 4000);
window.addEventListener('beforeunload', autoSaveLayout);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') autoSaveLayout();
});

document.getElementById('btn-save').onclick = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getSnapshot()));
    showToast('Layout salvo no navegador');
    if (githubSync && githubSync.hasToken()) {
      githubSync.pushNow(true);
    }
  } catch {
    showToast('Não foi possível salvar no navegador');
  }
};
document.getElementById('btn-reset').onclick = () => {
  loadOriginalRoom(true);
  showToast('Quarto original restaurado');
};
document.getElementById('btn-reset-mobile')?.addEventListener('click', () => {
  loadOriginalRoom(true);
  showToast('Quarto original restaurado');
});

// Exportar e Importar catálogo customizado (JSON)
document.getElementById('btn-export-custom')?.addEventListener('click', () => {
  const custom = getCustomItems();
  if (custom.length === 0) {
    showToast('Nenhum item customizado para exportar');
    return;
  }
  exportCustomCatalogJson(custom);
  showToast(`${custom.length} item(ns) customizado(s) exportado(s)`);
});
document.getElementById('btn-import-custom')?.addEventListener('click', () => {
  document.getElementById('input-import-custom')?.click();
});
document.getElementById('input-import-custom')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const added = parseImportedCustomCatalog(text, getAllCatalogIds());
    if (added.length === 0) {
      showToast('Nenhum item válido encontrado no JSON');
      return;
    }
    added.forEach(item => {
      registerCustomItem(item);
      thumbGen.renderItem(item);
    });
    saveCustomCatalog(getCustomItems());
    renderInventory();
    showToast(`${added.length} item(ns) customizado(s) importado(s)`);
  } catch (err) {
    showToast(`Erro ao importar JSON: ${err.message}`);
  } finally {
    e.target.value = '';
  }
});

const fpMode = createFpMode({
  THREE, canvas, camera, controls, sidebar,
  CZ_WORLD, BN_WORLD, QT_WORLD, roomState,
  getSceneItems: () => sceneItems,
  getDoorOpen: () => doorOpen,
  getSidebarOpen: () => sidebarOpen,
  setSidebarOpen: (v) => { sidebarOpen = v; },
  clearCamAnim: () => { camAnim = null; },
  selectItem,
  showToast,
  shouldStartLook: () => !fpHitItemThisDown && !carryingItem && !dragMode,
  onShortEmptyClick: () => {
    if (!fpHitItemThisDown && !carryingItem && selectedItem) selectItem(null);
  }
});

const aiArchitect = createAiArchitect({
  THREE, CZ_WORLD, BN_WORLD, QT_WORLD, roomState, wallMats, czWallMats: cozinhaApi.wallMats, controls,
  getSceneItems: () => sceneItems,
  pushUndo,
  createSceneItem,
  removeSceneItem,
  findSurfaceHeightAt,
  applyFloorStyle,
  applyLightPreset,
  selectItem,
  renderInventory: () => renderInventory(),
  thumbGen,
  showToast
});

const githubSync = createGithubSyncUi({
  getSnapshot,
  getCustomItems,
  hydrateCustomCatalog,
  saveCustomCatalog,
  restoreFromSnapshot,
  renderInventory: () => renderInventory(),
  showToast
});

window.addEventListener('keydown', (e) => {
  if (isAnyCatalogDropdownOpen()) {
    const { list } = getDropdownEls(ddState.openId);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCatalogDropdowns(ddState.openId);
      return;
    }
    if (e.target.id !== 'dd-subgroup-search') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setDropdownHighlight(list, ddState.highlightIdx + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setDropdownHighlight(list, ddState.highlightIdx - 1);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const opts = list ? Array.from(list.querySelectorAll('.ui-dd-option')) : [];
        const target = opts[ddState.highlightIdx] || opts[0];
        if (target) target.click();
        return;
      }
    }
  }
  if (e.key === 'Escape') {
    if (carryingItem) {
      stopCarry(true);
      return;
    }
    if (githubSync.isOpen()) {
      githubSync.closeModal();
      return;
    }
    if (aiArchitect.isSettingsOpen()) {
      aiArchitect.closeSettings();
      return;
    }
    if (previewModal.isOpen()) {
      previewModal.close();
      return;
    }
    if (aiArchitect.isDrawerOpen()) {
      aiArchitect.closeDrawer();
      return;
    }
  }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  // Desfazer e refazer funcionam tanto no modo orbital quanto no modo andar
  if ((e.ctrlKey || e.metaKey) && k === 'z') {
    e.preventDefault();
    if (e.shiftKey) performRedo();
    else performUndo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k === 'y') {
    e.preventDefault();
    performRedo();
    return;
  }
  if (selectedItem && (k === 'g' || k === 'r' || k === 'q' || k === 'delete' || k === 'backspace')) {
    if (k === 'g') {
      if (carryingItem && carryingItem.uid === selectedItem.uid) stopCarry(true);
      else startCarry(selectedItem);
      return;
    }
    if (k === 'r') { rotateSelectedBy(15); markShadowsDirty(); return; }
    if (k === 'q') { rotateSelectedBy(-15); markShadowsDirty(); return; }
    if (k === 'delete' || k === 'backspace') { removeSceneItem(selectedItem, true); return; }
  }
  if (fpMode.active) {
    fpMode.handleKeyDown(e);
    return;
  }
  if (k === 'v') {
    fpMode.enter();
    return;
  }
  if (!selectedItem) return;
  if (k === 'e') rotateSelectedBy(15);
  else if (k === 'd') duplicateSelected();
  else if (k === 'escape') selectItem(null);
});

// =============================================================================
// 9. CUTAWAY AUTOMÁTICO, LOOP PRINCIPAL E BOOT INSTANTÂNEO (BUG FIX #4)
// =============================================================================
const czWorldNormals = {
  north: new THREE.Vector3(0, 0, -1),
  south: new THREE.Vector3(0, 0,  1),
  east:  new THREE.Vector3(1, 0,  0),
  west:  new THREE.Vector3(-1, 0, 0)
};

const bnWorldNormals = {
  north: new THREE.Vector3(0, 0,  1),
  south: new THREE.Vector3(0, 0, -1),
  east:  new THREE.Vector3(-1, 0, 0),
  west:  new THREE.Vector3(1, 0,  0)
};

const qtWorldNormals = {
  north: new THREE.Vector3(0, 0,  1),
  south: new THREE.Vector3(0, 0, -1),
  east:  new THREE.Vector3(-1, 0, 0),
  west:  new THREE.Vector3(1, 0,  0)
};

const _camVec = new THREE.Vector3();
const _centerQ = new THREE.Vector3(0, 1.1, 0);
const _centerC = new THREE.Vector3((CZ_WORLD.minX + CZ_WORLD.maxX) * 0.5, 0.9, (CZ_WORLD.minZ + CZ_WORLD.maxZ) * 0.5);
const _centerB = new THREE.Vector3((BN_WORLD.minX + BN_WORLD.maxX) * 0.5, BN_WORLD.floorY + 1.0, (BN_WORLD.minZ + BN_WORLD.maxZ) * 0.5);
const _centerQt = new THREE.Vector3((QT_WORLD.minX + QT_WORLD.maxX) * 0.5, QT_WORLD.floorY + 1.0, (QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5);

function updateCutaway() {
  if (!cutawayEnabled || (fpMode.active && !fpMode.transition)) {
    Object.values(wallGroups).forEach(w => (w.visible = true));
    ceilingGroup.visible = true;
    Object.values(cozinhaApi.shell.walls).forEach(w => (w.visible = true));
    cozinhaApi.shell.ceiling.visible = true;
    Object.values(banheiroApi.shell.walls).forEach(w => (w.visible = true));
    banheiroApi.shell.ceiling.visible = true;
    Object.values(quintalApi.shell.walls).forEach(w => (w.visible = true));
    sceneItems.forEach(it => (it.group.visible = true));
    return;
  }

  _camVec.copy(camera.position).sub(_centerQ).normalize();
  Object.keys(wallGroups).forEach(name => {
    const dot = wallNormals[name].dot(_camVec);
    const outside =
      (name === 'north' && camera.position.z < -HALF_D + 0.05) ||
      (name === 'south' && camera.position.z >  HALF_D - 0.05) ||
      (name === 'west'  && camera.position.x < -HALF_W + 0.05) ||
      (name === 'east'  && camera.position.x >  HALF_W - 0.05);
    if (name === 'south' && camera.position.z > CZ_WORLD.minZ && controls.target.z > HALF_D) {
      wallGroups.south.visible = true;
    } else if (name === 'north' && camera.position.z < BN_WORLD.maxZ && controls.target.z < -HALF_D) {
      wallGroups.north.visible = true;
    } else {
      wallGroups[name].visible = !(outside && dot < -0.12);
    }
  });
  ceilingGroup.visible = camera.position.y < ROOM_H - 0.25 && camera.position.z > -HALF_D - 0.2 && camera.position.z < HALF_D + 0.3;

  _camVec.copy(camera.position).sub(_centerC).normalize();
  Object.keys(cozinhaApi.shell.walls).forEach(name => {
    const dot = czWorldNormals[name].dot(_camVec);
    const outside =
      (name === 'north' && camera.position.z > CZ_WORLD.maxZ - 0.05) ||
      (name === 'south' && camera.position.z < CZ_WORLD.minZ + 0.05) ||
      (name === 'east'  && camera.position.x < CZ_WORLD.minX + 0.05) ||
      (name === 'west'  && camera.position.x > CZ_WORLD.maxX - 0.05);
    if (name === 'south' && camera.position.z < HALF_D && controls.target.z < HALF_D) {
      cozinhaApi.shell.walls.south.visible = true;
    } else {
      cozinhaApi.shell.walls[name].visible = !(outside && dot < -0.12);
    }
  });
  cozinhaApi.shell.ceiling.visible = camera.position.y < (CZ_WORLD.floorY + 2.35) && camera.position.z > HALF_D;

  _camVec.copy(camera.position).sub(_centerB).normalize();
  Object.keys(banheiroApi.shell.walls).forEach(name => {
    const dot = bnWorldNormals[name].dot(_camVec);
    const outside =
      (name === 'north' && camera.position.z < BN_WORLD.minZ + 0.05) ||
      (name === 'south' && camera.position.z > BN_WORLD.maxZ - 0.05) ||
      (name === 'west'  && camera.position.x < BN_WORLD.minX + 0.05) ||
      (name === 'east'  && camera.position.x > BN_WORLD.maxX - 0.05);
    if (name === 'south' && camera.position.z > -HALF_D && controls.target.z > -HALF_D) {
      banheiroApi.shell.walls.south.visible = true;
    } else {
      banheiroApi.shell.walls[name].visible = !(outside && dot < -0.12);
    }
  });
  banheiroApi.shell.ceiling.visible = camera.position.y < (BN_WORLD.floorY + BN_WORLD.height - 0.25) && camera.position.z < -HALF_D;

  _camVec.copy(camera.position).sub(_centerQt).normalize();
  Object.keys(quintalApi.shell.walls).forEach(name => {
    const dot = qtWorldNormals[name].dot(_camVec);
    const outside =
      (name === 'north' && camera.position.z < QT_WORLD.minZ + 0.05) ||
      (name === 'south' && camera.position.z > QT_WORLD.maxZ - 0.05) ||
      (name === 'west'  && camera.position.x < QT_WORLD.minX + 0.05) ||
      (name === 'east'  && camera.position.x > QT_WORLD.maxX - 0.05);
    if (name === 'south' && camera.position.z > -HALF_D && controls.target.z > -HALF_D) {
      quintalApi.shell.walls.south.visible = true;
    } else if (name === 'east' && camera.position.x > BN_WORLD.minX && controls.target.x > 0.25) {
      quintalApi.shell.walls.east.visible = true;
    } else {
      quintalApi.shell.walls[name].visible = !(outside && dot < -0.12);
    }
  });

  sceneItems.forEach(it => {
    if (it.placement === 'ceiling') {
      const room = getRoomAt(it.group.position.x, it.group.position.z);
      if (room === 'quintal') it.group.visible = true;
      else if (room === 'banheiro') it.group.visible = banheiroApi.shell.ceiling.visible;
      else if (room === 'cozinha') it.group.visible = cozinhaApi.shell.ceiling.visible;
      else it.group.visible = ceilingGroup.visible;
    } else if ((it.placement === 'wall' || it.wall) && it.wall) {
      if (wallGroups[it.wall]) it.group.visible = wallGroups[it.wall].visible;
      else if (it.wall.startsWith('cz_')) {
        const wObj = cozinhaApi.shell.walls[it.wall.replace('cz_', '')];
        it.group.visible = wObj ? wObj.visible : true;
      } else if (it.wall.startsWith('bn_')) {
        const wObj = banheiroApi.shell.walls[it.wall.replace('bn_', '')];
        it.group.visible = wObj ? wObj.visible : true;
      } else if (it.wall.startsWith('qt_')) {
        const wObj = quintalApi.shell.walls[it.wall.replace('qt_', '')];
        it.group.visible = wObj ? wObj.visible : true;
      } else {
        it.group.visible = true;
      }
    } else {
      it.group.visible = true;
    }
  });
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();

  const doorDiff = doorTargetAngle - doorPivot.rotation.y;
  if (Math.abs(doorDiff) > 0.002) {
    doorPivot.rotation.y += doorDiff * 0.12;
    markShadowsDirty();
  }
  quintalApi.update(delta);

  if (fpMode.active) {
    fpMode.update(delta);
    if (carryingItem) updateCarry();
  } else {
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + 0.055);
      const ease = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTgt, camAnim.endTgt, ease);
      if (camAnim.t >= 1) camAnim = null;
    }
    controls.update();
  }

  updateCutaway();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot imediato sem bloquear por prewarmAll()
function bootStudio() {
  try {
    // Hidrata catalogo customizado antes de restaurar snapshot e renderizar inventario
    hydrateCustomCatalog(loadCustomCatalog());
    syncOptionButtons();

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) restoreFromSnapshot(JSON.parse(saved));
      else loadOriginalRoom(false);
    } catch {
      loadOriginalRoom(false);
    }

    renderInventory();
    syncUndoRedoButtons();
    markShadowsDirty();
    animate();
    // Busca estado mais recente no GitHub sem bloquear o boot
    githubSync.autoLoadOnBoot();
  } catch (err) {
    console.error(err);
    document.getElementById('error-msg').textContent = String(err && err.stack ? err.stack : err);
    document.getElementById('error-box').classList.remove('hidden');
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootStudio);
} else {
  bootStudio();
}
