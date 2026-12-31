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
  registerCustomItem, removeCustomItemById, hydrateCustomCatalog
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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#ECE7DF');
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
ceilingPoint.castShadow = true;
ceilingPoint.shadow.mapSize.set(1024, 1024);
ceilingPoint.shadow.bias = -0.0015;
scene.add(ceilingPoint);

const doorFill = new THREE.DirectionalLight('#fff6ea', 0.88);
doorFill.position.set(-4.5, 6.5, 1.5);
doorFill.target.position.set(0, 0, 0.6);
doorFill.castShadow = true;
doorFill.shadow.mapSize.set(2048, 2048);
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

const roomState = {
  wallColors: { north: '#eceae4', south: '#eceae4', east: '#eceae4', west: '#eceae4' },
  floorStyle: 'mosaic',
  lightPreset: 'day',
  bathDoorEnabled: false
};

// Gizmo Visual
const gizmoGroup = new THREE.Group();
gizmoGroup.visible = false;
scene.add(gizmoGroup);

const gizmoRing = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.47, 48),
  new THREE.MeshBasicMaterial({ color: '#A94E2B', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthTest: false })
);
gizmoRing.rotation.x = -Math.PI / 2;
gizmoRing.renderOrder = 10;
gizmoGroup.add(gizmoRing);

const gizmoStem = new THREE.Mesh(
  new THREE.BoxGeometry(0.02, 0.012, 0.34),
  new THREE.MeshBasicMaterial({ color: '#A94E2B', depthTest: false })
);
gizmoStem.position.set(0, 0.01, 0.58);
gizmoStem.renderOrder = 10;
gizmoGroup.add(gizmoStem);

const gizmoHandle = new THREE.Mesh(
  new THREE.SphereGeometry(0.075, 16, 16),
  new THREE.MeshBasicMaterial({ color: '#C4623B', depthTest: false })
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

  group.position.set(cfg.x || 0, cfg.y || 0, cfg.z || 0);
  group.rotation.y = cfg.rotY || 0;
  group.scale.setScalar(scale);

  const item = {
    uid: nextItemUid++,
    catalogId: meta.id,
    name: meta.name,
    placement: meta.placement,
    meta,
    color,
    scale,
    wall: cfg.wall || null,
    isClutter: !!cfg.isClutter,
    group,
    tintMats,
    lights
  };

  group.traverse(obj => { obj.userData.itemUid = item.uid; });

  itemsGroup.add(group);
  sceneItems.push(item);
  refreshSceneList();
  return item;
}

function removeSceneItem(item, recordUndo = true) {
  if (!item) return;
  if (recordUndo) pushUndo();
  itemsGroup.remove(item.group);
  disposeObject3D(item.group);
  sceneItems = sceneItems.filter(i => i.uid !== item.uid);
  if (selectedItem && selectedItem.uid === item.uid) selectItem(null);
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
      color: it.color,
      wall: it.wall,
      isClutter: it.isClutter
    }))
  };
}

function pushUndo() {
  undoStack.push(getSnapshot());
  if (undoStack.length > 35) undoStack.shift();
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
    Object.keys(wallMats).forEach(k => wallMats[k].color.set(roomState.wallColors[k]));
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
      wallColors: { north: '#eceae4', south: '#eceae4', east: '#eceae4', west: '#eceae4' },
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

function setPointer(ev) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
}

function snapVal(v) {
  return snapEnabled ? Math.round(v * 10) / 10 : v;
}

function findSurfaceHeightAt(x, z, excludeUid) {
  const baseFloorY = getFloorYAt(x, z, CZ_WORLD, BN_WORLD, QT_WORLD);
  let topY = baseFloorY;
  for (const other of sceneItems) {
    if (other.uid === excludeUid || !other.meta.isSurface) continue;
    const dx = Math.abs(x - other.group.position.x);
    const dz = Math.abs(z - other.group.position.z);
    const cos = Math.abs(Math.cos(other.group.rotation.y));
    const sin = Math.abs(Math.sin(other.group.rotation.y));
    const halfX = (other.meta.w * cos + other.meta.d * sin) * 0.5 * other.scale;
    const halfZ = (other.meta.w * sin + other.meta.d * cos) * 0.5 * other.scale;
    if (dx <= halfX && dz <= halfZ) {
      const sh = other.meta.surfaceHeight ?? 0.75;
      topY = Math.max(topY, other.group.position.y + sh * other.scale);
    }
  }
  return topY;
}

function getPlaneYForItem(item) {
  if (item.placement === 'tabletop') return item.group.position.y;
  if (item.placement === 'ceiling') return getCeilingYAt(item.group.position.x, item.group.position.z, CZ_WORLD, BN_WORLD, QT_WORLD);
  return getFloorYAt(item.group.position.x, item.group.position.z, CZ_WORLD, BN_WORLD, QT_WORLD);
}

canvas.addEventListener('pointerdown', (ev) => {
  if (fpMode.active) return;
  if (ev.button !== 0) return;
  setPointer(ev);
  raycaster.setFromCamera(pointer, camera);

  // 1. Alça de rotação no plano do piso do item selecionado (fix parallax)
  if (selectedItem && gizmoHandle.visible) {
    const hHits = raycaster.intersectObject(gizmoHandle, false);
    if (hHits.length > 0) {
      setFloorPlaneY(getPlaneYForItem(selectedItem));
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
        pushUndo();
        dragMode = 'rotate';
        dragDidMove = false;
        controls.enabled = false;
        rotStartAngle = Math.atan2(hitPt.x - selectedItem.group.position.x, hitPt.z - selectedItem.group.position.z);
        itemStartRotY = selectedItem.group.rotation.y;
      }
      return;
    }
  }

  // 2. Seleção e início de arraste de móvel
  const hits = raycaster.intersectObjects(itemsGroup.children, true);
  if (hits.length > 0) {
    const hitUid = hits[0].object.userData.itemUid;
    const found = sceneItems.find(i => i.uid === hitUid);
    if (found) {
      selectItem(found);
      controls.enabled = false;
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

  if (selectedItem) selectItem(null);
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
    }
  } else if (dragMode === 'ceiling') {
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      const targetCeilY = getCeilingYAt(pt.x + dragOffset.x, pt.z + dragOffset.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      if (Math.abs(-floorPlane.constant - targetCeilY) > 0.01) {
        setFloorPlaneY(targetCeilY);
        raycaster.ray.intersectPlane(floorPlane, pt);
      }
      let nx = snapVal(pt.x + dragOffset.x);
      let nz = snapVal(pt.z + dragOffset.z);
      const room = getRoomAt(nx, nz);
      if (room === 'quintal') {
        nx = THREE.MathUtils.clamp(nx, QT_WORLD.minX + 0.14, QT_WORLD.maxX - 0.14);
        nz = THREE.MathUtils.clamp(nz, QT_WORLD.minZ + 0.14, QT_WORLD.maxZ - 0.14);
      } else if (room === 'banheiro') {
        nx = THREE.MathUtils.clamp(nx, BN_WORLD.minX + 0.14, BN_WORLD.maxX - 0.14);
        nz = THREE.MathUtils.clamp(nz, BN_WORLD.minZ + 0.14, -HALF_D - 0.10);
      } else if (room === 'cozinha') {
        nx = THREE.MathUtils.clamp(nx, CZ_WORLD.minX + 0.18, CZ_WORLD.maxX - 0.18);
        nz = THREE.MathUtils.clamp(nz, HALF_D + 0.10, CZ_WORLD.maxZ - 0.18);
      } else {
        nx = THREE.MathUtils.clamp(nx, -HALF_W + 0.18, HALF_W - 0.18);
        nz = THREE.MathUtils.clamp(nz, -HALF_D + 0.18, HALF_D - 0.18);
      }
      const ceilY = getCeilingYAt(nx, nz, CZ_WORLD, BN_WORLD, QT_WORLD);
      selectedItem.group.position.set(nx, ceilY - selectedItem.meta.h * selectedItem.scale, nz);
      syncInspector();
      updateGizmo();
    }
  } else if (dragMode === 'floor') {
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, pt)) {
      // Detecta troca de cômodo e atualiza floorPlane para eliminar parallax
      const targetFloorY = getFloorYAt(pt.x + dragOffset.x, pt.z + dragOffset.z, CZ_WORLD, BN_WORLD, QT_WORLD);
      if (selectedItem.placement !== 'tabletop' && Math.abs(-floorPlane.constant - targetFloorY) > 0.01) {
        setFloorPlaneY(targetFloorY);
        raycaster.ray.intersectPlane(floorPlane, pt);
      }

      let nx = snapVal(pt.x + dragOffset.x);
      let nz = snapVal(pt.z + dragOffset.z);
      const room = getRoomAt(nx, nz);

      if (room === 'quintal') {
        nx = THREE.MathUtils.clamp(nx, QT_WORLD.minX + 0.10, QT_WORLD.maxX - 0.10);
        nz = THREE.MathUtils.clamp(nz, QT_WORLD.minZ + 0.10, QT_WORLD.maxZ - 0.10);
      } else if (room === 'banheiro') {
        nx = THREE.MathUtils.clamp(nx, BN_WORLD.minX + 0.09, BN_WORLD.maxX - 0.09);
        nz = THREE.MathUtils.clamp(nz, BN_WORLD.minZ + 0.09, -HALF_D - 0.06);
      } else if (room === 'cozinha') {
        nx = THREE.MathUtils.clamp(nx, CZ_WORLD.minX + 0.14, CZ_WORLD.maxX - 0.14);
        nz = THREE.MathUtils.clamp(nz, HALF_D + 0.06, CZ_WORLD.maxZ - 0.14);
      } else {
        nx = THREE.MathUtils.clamp(nx, -HALF_W + 0.14, HALF_W - 0.14);
        nz = THREE.MathUtils.clamp(nz, -HALF_D + 0.10, HALF_D - 0.10);
      }

      selectedItem.group.position.x = nx;
      selectedItem.group.position.z = nz;
      if (selectedItem.placement === 'tabletop') {
        selectedItem.group.position.y = findSurfaceHeightAt(nx, nz, selectedItem.uid);
      } else {
        selectedItem.group.position.y = getFloorYAt(nx, nz, CZ_WORLD, BN_WORLD, QT_WORLD);
      }
      syncInspector();
      updateGizmo();
    }
  } else if (dragMode === 'wall') {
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
      if (cutawayEnabled && wallObj && !wallObj.visible) continue;
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(wp.plane, pt)) {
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
    if (best) {
      const { wp, pt } = best;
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
        selectedItem.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), -HALF_W + 0.12, HALF_W - 0.12), ny, pt.z);
      } else if (wp.name === 'west' || wp.name === 'east') {
        selectedItem.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), -HALF_D + 0.12, HALF_D - 0.12));
      } else if (wp.name === 'cz_north' || wp.name === 'cz_south') {
        selectedItem.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), CZ_WORLD.minX + 0.12, CZ_WORLD.maxX - 0.12), ny, pt.z);
      } else if (wp.name === 'cz_west' || wp.name === 'cz_east') {
        selectedItem.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), CZ_WORLD.minZ + 0.12, CZ_WORLD.maxZ - 0.12));
      } else if (wp.name === 'qt_north' || wp.name === 'qt_south') {
        selectedItem.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), QT_WORLD.minX + 0.10, QT_WORLD.maxX - 0.10), ny, pt.z);
      } else if (wp.name === 'qt_west' || wp.name === 'qt_east') {
        selectedItem.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), QT_WORLD.minZ + 0.10, QT_WORLD.maxZ - 0.10));
      } else if (wp.name === 'bn_north' || wp.name === 'bn_south') {
        selectedItem.group.position.set(THREE.MathUtils.clamp(snapVal(pt.x), BN_WORLD.minX + 0.08, BN_WORLD.maxX - 0.08), ny, pt.z);
      } else {
        selectedItem.group.position.set(pt.x, ny, THREE.MathUtils.clamp(snapVal(pt.z), BN_WORLD.minZ + 0.08, BN_WORLD.maxZ - 0.08));
      }
      selectedItem.group.rotation.y = wp.rotY;
      selectedItem.wall = wp.name;
      syncInspector();
      updateGizmo();
    }
  }
});

window.addEventListener('pointerup', () => {
  if (dragMode) {
    dragMode = null;
    controls.enabled = true;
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
  const insp = document.getElementById('inspector');
  const hint = document.getElementById('hint-bar');
  if (!item) {
    insp.classList.add('hidden');
    if (typeof fpMode === 'undefined' || !fpMode.active) hint.classList.remove('hidden');
    updateGizmo();
    refreshSceneList();
    return;
  }
  insp.classList.remove('hidden');
  hint.classList.add('hidden');
  syncInspector();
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
  document.getElementById('insp-scale').value = sc;
  document.getElementById('insp-scale-val').textContent = sc + '%';

  const pal = it.meta.isLight ? LIGHT_PALETTE : COLOR_PALETTE;
  const colBox = document.getElementById('insp-colors');
  colBox.innerHTML = '';
  pal.forEach(hex => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Cor ${hex}`);
    b.className = 'swatch w-5 h-5 rounded-full border border-[#7A736A] cursor-pointer transition' + (it.color.toLowerCase() === hex.toLowerCase() ? ' active' : '');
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
};
document.getElementById('insp-y').oninput = (e) => {
  if (!selectedItem) return;
  const v = parseFloat(e.target.value);
  selectedItem.group.position.y = v;
  document.getElementById('insp-y-val').textContent = v.toFixed(2) + 'm';
  updateGizmo();
};
document.getElementById('insp-scale').oninput = (e) => {
  if (!selectedItem) return;
  const sc = parseFloat(e.target.value) / 100;
  selectedItem.scale = sc;
  selectedItem.group.scale.setScalar(sc);
  document.getElementById('insp-scale-val').textContent = e.target.value + '%';
  updateGizmo();
};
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
    color: it.color,
    wall: it.wall
  }, true);
  selectItem(copy);
  showToast(`${it.name} duplicado`);
}

// =============================================================================
// 7. INVENTÁRIO LAZY (IntersectionObserver) E LISTA DA CENA
// =============================================================================
let activeCat = 'all';
let activeMount = 'all';

function clearInventoryFilters() {
  activeCat = 'all';
  activeMount = 'all';
  const searchEl = document.getElementById('inventory-search');
  if (searchEl) searchEl.value = '';
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
  document.querySelectorAll('.mount-btn').forEach(b => b.classList.toggle('active', b.dataset.mount === 'all'));
  renderInventory('all', '', 'all');
}

function renderInventory(cat = activeCat, query = '', mount = activeMount) {
  const scrollRoot = document.getElementById('inventory-scroll');
  const grid = document.getElementById('inventory-grid');
  grid.innerHTML = '';
  thumbGen.resetObserver(scrollRoot);

  const q = query.trim().toLowerCase();
  const filtered = CATALOG.filter(c =>
    (cat === 'all' || c.cat === cat) &&
    (mount === 'all' || c.placement === mount) &&
    (!q || c.name.toLowerCase().includes(q) || c.dims.toLowerCase().includes(q))
  );

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-2 py-8 px-3 text-center space-y-2.5">
        <div class="text-xs text-[#57534E]">Nenhum item encontrado com esse filtro.</div>
        <button id="btn-clear-filters" type="button" class="ui-btn !bg-white !text-xs">Limpar filtros</button>
      </div>
    `;
    document.getElementById('btn-clear-filters')?.addEventListener('click', clearInventoryFilters);
    return;
  }

  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'inv-card min-h-[164px] flex flex-col overflow-hidden group cursor-pointer';
    const mountLabel = MOUNT_LABELS[c.placement] || 'Chão';
    const customBadge = c.isCustom
      ? `<span class="px-1.5 py-0.5 rounded bg-[#F6EBE5] text-[9px] font-semibold text-[#8F3F20] border border-[#E6C9BC]">IA / Custom</span>`
      : '';
    const customDelBtn = c.isCustom
      ? `<button type="button" class="btn-del-custom w-6 h-6 rounded-[6px] bg-[#FEF2F2] hover:bg-[#B91C1C] text-[#B91C1C] hover:text-white border border-[#DCA5A5] flex items-center justify-center transition cursor-pointer" title="Excluir item customizado" aria-label="Excluir ${c.name}">✕</button>`
      : '';

    card.innerHTML = `
      <div class="relative h-24 w-full shrink-0 thumb-placeholder flex items-center justify-center p-1.5 overflow-hidden border-b border-[#EFEAE0]">
        <img alt="${c.name}" class="thumb-img w-full h-full object-contain group-hover:scale-105 transition-transform duration-200 pointer-events-none" />
        <div class="absolute top-1.5 left-1.5 flex flex-col gap-1 items-start">
          <span class="px-1.5 py-0.5 rounded bg-[#FAF8F4]/95 text-[9px] font-semibold text-[#1C1917] border border-[#DDD6CA]">
            ${mountLabel}
          </span>
          ${customBadge}
        </div>
        <div class="absolute top-1.5 right-1.5 flex items-center gap-1">
          ${customDelBtn}
          <button type="button" class="btn-3d-view w-6 h-6 rounded-[6px] bg-[#FAF8F4]/95 hover:bg-[#A94E2B] text-[#1C1917] hover:text-white border border-[#DDD6CA] flex items-center justify-center transition cursor-pointer" title="Inspecionar em 3D (360°)" aria-label="Inspecionar ${c.name} em 3D">
            <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
        </div>
      </div>
      <div class="p-2 flex-1 flex flex-col justify-between gap-1 bg-white">
        <div class="text-[11px] font-semibold text-[#1C1917] leading-tight line-clamp-2">${c.name}</div>
        <div class="flex items-center justify-between text-[10px] text-[#57534E] tabular-nums">
          <span>${c.dims}</span>
          <span class="text-[#9A4221] font-semibold group-hover:translate-x-0.5 transition-transform">+ Colocar</span>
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
          renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount);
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
  } else if (c.id.startsWith('qt_')) {
    if (c.placement === 'wall') {
      cfg.x = QT_WORLD.maxX - 0.012;
      cfg.y = QT_WORLD.floorY + (c.defaultY || 0.72);
      cfg.z = QT_WORLD.maxZ - 0.45;
      cfg.rotY = -Math.PI / 2;
      cfg.wall = 'qt_east';
    } else if (c.placement === 'tabletop') {
      cfg.x = QT_WORLD.maxX - 0.34;
      cfg.z = QT_WORLD.maxZ - 0.45;
      cfg.y = findSurfaceHeightAt(cfg.x, cfg.z, -1);
      cfg.rotY = -Math.PI / 2;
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

function refreshSceneList() {
  const list = document.getElementById('scene-list');
  document.getElementById('scene-count').textContent = sceneItems.length;
  list.innerHTML = '';
  if (sceneItems.length === 0) {
    list.innerHTML = `<div class="py-8 px-3 text-center text-xs text-[#57534E]">Nenhum objeto na cena. Escolha um item no Inventário para começar.</div>`;
    return;
  }
  sceneItems.forEach(it => {
    const active = selectedItem && selectedItem.uid === it.uid;
    const row = document.createElement('div');
    row.className = `flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] border text-xs cursor-pointer transition ${active ? 'bg-[#F6EBE5] border-[#A94E2B] text-[#1C1917] font-semibold' : 'bg-white border-[#DDD6CA] text-[#1C1917] hover:bg-[#F1EDE5]'}`;
    row.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-3 h-3 rounded-full border border-[#7A736A] shrink-0" style="background:${it.color}"></span>
        <span class="truncate">${it.name}</span>
      </div>
      <button type="button" class="del-row text-[#57534E] hover:text-[#B91C1C] px-1.5 py-0.5 rounded cursor-pointer" title="Remover" aria-label="Remover ${it.name}">✕</button>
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
  b.className = 'swatch w-7 h-7 rounded-full border border-[#7A736A] cursor-pointer transition';
  b.style.background = wc.hex;
  b.title = wc.name;
  b.onclick = () => {
    pushUndo();
    const target = document.getElementById('wall-target').value;
    if (target === 'all') {
      Object.keys(wallMats).forEach(k => {
        roomState.wallColors[k] = wc.hex;
        wallMats[k].color.set(wc.hex);
      });
    } else {
      roomState.wallColors[target] = wc.hex;
      wallMats[target].color.set(wc.hex);
    }
    showToast(`Parede pintada: ${wc.name}`);
  };
  wallSwatchBox.appendChild(b);
});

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
    scene.background.set('#ECE7DF');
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
    scene.background.set('#E5DCCB');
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
    scene.background.set('#1B2230');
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
document.querySelectorAll('.cat-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCat = btn.dataset.cat;
    renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount);
  };
});
document.querySelectorAll('.mount-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.mount-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeMount = btn.dataset.mount;
    renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount);
  };
});
document.getElementById('inventory-search').oninput = (e) => renderInventory(activeCat, e.target.value, activeMount);

const sidebar = document.getElementById('sidebar');
let sidebarOpen = window.innerWidth >= 768;
if (!sidebarOpen) sidebar.classList.add('-translate-x-[120%]');
document.getElementById('btn-toggle-sidebar').onclick = () => {
  sidebarOpen = !sidebarOpen;
  sidebar.classList.toggle('-translate-x-[120%]', !sidebarOpen);
};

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

document.getElementById('btn-snap').onclick = (e) => {
  snapEnabled = !snapEnabled;
  e.currentTarget.classList.toggle('active', snapEnabled);
  showToast(snapEnabled ? 'Grade 10 cm ativada' : 'Movimento livre ativado');
};
document.getElementById('btn-cutaway').onclick = (e) => {
  cutawayEnabled = !cutawayEnabled;
  e.currentTarget.classList.toggle('active', cutawayEnabled);
  showToast(cutawayEnabled ? 'Paredes automáticas ligadas' : 'Todas as paredes visíveis');
};
document.getElementById('btn-door').onclick = (e) => {
  doorOpen = !doorOpen;
  doorTargetAngle = doorOpen ? Math.PI * 0.52 : 0;
  cozinhaApi.setDoorOpen('cz_open_porta_ext', doorOpen ? 0.55 : 0);
  banheiroApi.setDoorOpen('opening_passage_01', doorOpen ? 0.88 : 0);
  e.currentTarget.classList.toggle('active', doorOpen);
};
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
document.getElementById('btn-undo').onclick = () => {
  if (undoStack.length === 0) {
    showToast('Nada para desfazer');
    return;
  }
  restoreFromSnapshot(undoStack.pop());
  showToast('Última ação desfeita');
};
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
    renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount);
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
  showToast
});

const aiArchitect = createAiArchitect({
  THREE, CZ_WORLD, BN_WORLD, QT_WORLD, roomState, wallMats, controls,
  getSceneItems: () => sceneItems,
  pushUndo,
  createSceneItem,
  removeSceneItem,
  findSurfaceHeightAt,
  applyFloorStyle,
  applyLightPreset,
  selectItem,
  renderInventory: () => renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount),
  thumbGen,
  showToast
});

const githubSync = createGithubSyncUi({
  getSnapshot,
  getCustomItems,
  hydrateCustomCatalog,
  saveCustomCatalog,
  restoreFromSnapshot,
  renderInventory: () => renderInventory(activeCat, document.getElementById('inventory-search').value, activeMount),
  showToast
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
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
  if (fpMode.active) {
    fpMode.handleKeyDown(e);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    document.getElementById('btn-undo').click();
    return;
  }
  if (e.key.toLowerCase() === 'v') {
    fpMode.enter();
    return;
  }
  if (!selectedItem) return;
  const k = e.key.toLowerCase();
  if (k === 'r' || k === 'e') rotateSelectedBy(15);
  else if (k === 'q') rotateSelectedBy(-15);
  else if (k === 'd') duplicateSelected();
  else if (k === 'delete' || k === 'backspace') removeSceneItem(selectedItem, true);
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

function updateCutaway() {
  if (!cutawayEnabled || fpMode.active) {
    Object.values(wallGroups).forEach(w => (w.visible = true));
    ceilingGroup.visible = true;
    Object.values(cozinhaApi.shell.walls).forEach(w => (w.visible = true));
    cozinhaApi.shell.ceiling.visible = true;
    Object.values(banheiroApi.shell.walls).forEach(w => (w.visible = true));
    banheiroApi.shell.ceiling.visible = true;
    Object.values(quintalApi.shell.walls).forEach(w => (w.visible = true));
    quintalApi.shell.ceiling.visible = true;
    sceneItems.forEach(it => (it.group.visible = true));
    return;
  }

  const camVecQ = camera.position.clone().sub(new THREE.Vector3(0, 1.1, 0)).normalize();
  Object.keys(wallGroups).forEach(name => {
    const dot = wallNormals[name].dot(camVecQ);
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

  const czCenter = new THREE.Vector3((CZ_WORLD.minX + CZ_WORLD.maxX) * 0.5, 0.9, (CZ_WORLD.minZ + CZ_WORLD.maxZ) * 0.5);
  const camVecC = camera.position.clone().sub(czCenter).normalize();
  Object.keys(cozinhaApi.shell.walls).forEach(name => {
    const dot = czWorldNormals[name].dot(camVecC);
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

  const bnCenter = new THREE.Vector3((BN_WORLD.minX + BN_WORLD.maxX) * 0.5, BN_WORLD.floorY + 1.0, (BN_WORLD.minZ + BN_WORLD.maxZ) * 0.5);
  const camVecB = camera.position.clone().sub(bnCenter).normalize();
  Object.keys(banheiroApi.shell.walls).forEach(name => {
    const dot = bnWorldNormals[name].dot(camVecB);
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

  const qtCenter = new THREE.Vector3((QT_WORLD.minX + QT_WORLD.maxX) * 0.5, QT_WORLD.floorY + 1.0, (QT_WORLD.minZ + QT_WORLD.maxZ) * 0.5);
  const camVecQt = camera.position.clone().sub(qtCenter).normalize();
  Object.keys(quintalApi.shell.walls).forEach(name => {
    const dot = qtWorldNormals[name].dot(camVecQt);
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
  quintalApi.shell.ceiling.visible = camera.position.y < (QT_WORLD.floorY + QT_WORLD.height - 0.25) && camera.position.z < -HALF_D;

  sceneItems.forEach(it => {
    if (it.placement === 'ceiling') {
      const room = getRoomAt(it.group.position.x, it.group.position.z);
      if (room === 'quintal') it.group.visible = quintalApi.shell.ceiling.visible;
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

  doorPivot.rotation.y += (doorTargetAngle - doorPivot.rotation.y) * 0.12;
  quintalApi.update(delta);

  if (fpMode.active) {
    fpMode.update(delta);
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
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot imediato sem bloquear por prewarmAll()
function bootStudio() {
  try {
    // Hidrata catalogo customizado antes de restaurar snapshot e renderizar inventario
    hydrateCustomCatalog(loadCustomCatalog());

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) restoreFromSnapshot(JSON.parse(saved));
      else loadOriginalRoom(false);
    } catch {
      loadOriginalRoom(false);
    }

    renderInventory();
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
