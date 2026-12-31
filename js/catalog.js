// =============================================================================
// CATALOGO COMPLETO (51 BASE + 334 EXTRA = 385 ITENS + CUSTOM) + ORIGINAIS (9)
// =============================================================================
import { EXTRA_CATALOG } from './extra_catalog.js';
import { BOTANICAL_CATALOG } from './botanical_catalog.js';
import { SHELVES_DECOR_CATALOG } from './shelves_decor_catalog.js';

const BASE_CATALOG = [
  // --- MÓVEIS (10) ---
  { id: 'desk_laptop',    name: 'Escrivaninha c/ Notebook', cat: 'furniture', placement: 'floor',    w: 1.20, d: 0.58, h: 0.76, dims: '120×58 cm', defaultColor: '#c8a97e', isSurface: true, surfaceHeight: 0.76 },
  { id: 'office_chair',   name: 'Cadeira de Escritório',    cat: 'furniture', placement: 'floor',    w: 0.58, d: 0.58, h: 0.96, dims: '58×58 cm',  defaultColor: '#1e293b' },
  { id: 'dresser_4',      name: 'Cômoda 4 Gavetas',         cat: 'furniture', placement: 'floor',    w: 0.95, d: 0.46, h: 0.88, dims: '95×46 cm',  defaultColor: '#f4f4f5', isSurface: true, surfaceHeight: 0.88 },
  { id: 'wardrobe_2d',    name: 'Guarda-Roupa 2 Portas',    cat: 'furniture', placement: 'floor',    w: 1.15, d: 0.54, h: 2.05, dims: '115×54 cm', defaultColor: '#f4f4f5' },
  { id: 'clothes_rack',   name: 'Arara de Roupas',          cat: 'furniture', placement: 'floor',    w: 1.05, d: 0.44, h: 1.62, dims: '105×44 cm', defaultColor: '#1e293b' },
  { id: 'nightstand',     name: 'Mesa de Cabeceira',        cat: 'furniture', placement: 'floor',    w: 0.44, d: 0.38, h: 0.54, dims: '44×38 cm',  defaultColor: '#c8a97e', isSurface: true, surfaceHeight: 0.54 },
  { id: 'armchair',       name: 'Poltrona Confortável',     cat: 'furniture', placement: 'floor',    w: 0.76, d: 0.74, h: 0.82, dims: '76×74 cm',  defaultColor: '#8aa693' },
  { id: 'pouf_round',     name: 'Puff Redondo',             cat: 'furniture', placement: 'floor',    w: 0.46, d: 0.46, h: 0.42, dims: 'Ø 46 cm',   defaultColor: '#c4969a' },
  { id: 'tv_console',     name: 'Rack com TV 43"',          cat: 'furniture', placement: 'floor',    w: 1.30, d: 0.40, h: 1.24, dims: '130×40 cm', defaultColor: '#8b5e3c', isSurface: true, surfaceHeight: 0.52 },
  { id: 'industrial_shf', name: 'Estante Industrial',       cat: 'furniture', placement: 'floor',    w: 0.82, d: 0.36, h: 1.78, dims: '82×36 cm',  defaultColor: '#c8a97e', isSurface: true, surfaceHeight: 1.754, surfaceHeights: [0.154, 0.554, 0.954, 1.354, 1.754] },

  // --- PAREDE (8) ---
  { id: 'headboard',      name: 'Cabeceira Estofada',       cat: 'wall',      placement: 'wall',     w: 1.02, d: 0.08, h: 0.65, dims: '102×65 cm', defaultColor: '#c4969a', defaultY: 0.88 },
  { id: 'wall_shelf',     name: 'Prateleira c/ Livros',     cat: 'wall',      placement: 'wall',     w: 0.90, d: 0.22, h: 0.28, dims: '90×22 cm',  defaultColor: '#c8a97e', defaultY: 1.58, isSurface: true, surfaceHeight: -0.042, surfaceHeights: [-0.042] },
  { id: 'art_trio',       name: 'Trio de Quadros',          cat: 'wall',      placement: 'wall',     w: 1.12, d: 0.04, h: 0.48, dims: '112×48 cm', defaultColor: '#1e293b', defaultY: 1.65 },
  { id: 'art_botanical',  name: 'Quadro Botânico Grande',   cat: 'wall',      placement: 'wall',     w: 0.62, d: 0.04, h: 0.82, dims: '62×82 cm',  defaultColor: '#8b5e3c', defaultY: 1.58 },
  { id: 'mirror_full',    name: 'Espelho Corpo Inteiro',    cat: 'wall',      placement: 'wall',     w: 0.56, d: 0.04, h: 1.58, dims: '56×158 cm', defaultColor: '#1e293b', defaultY: 1.02 },
  { id: 'mirror_round',   name: 'Espelho Redondo',          cat: 'wall',      placement: 'wall',     w: 0.68, d: 0.04, h: 0.68, dims: 'Ø 68 cm',   defaultColor: '#c8a97e', defaultY: 1.58 },
  { id: 'curtain_door',   name: 'Cortina para Vão',         cat: 'wall',      placement: 'wall',     w: 1.02, d: 0.09, h: 2.18, dims: '102×218 cm',defaultColor: '#e5dccb', defaultY: 1.10 },
  { id: 'wall_clock',     name: 'Relógio Minimalista',      cat: 'wall',      placement: 'wall',     w: 0.36, d: 0.05, h: 0.36, dims: 'Ø 36 cm',   defaultColor: '#1e293b', defaultY: 1.85 },

  // --- TAPETES & PLANTAS (7) ---
  { id: 'rug_rect',       name: 'Tapete Felpudo Grande',    cat: 'decor',     placement: 'floor',    w: 1.80, d: 1.30, h: 0.02, dims: '180×130 cm',defaultColor: '#e5dccb' },
  { id: 'rug_round',      name: 'Tapete Redondo Juta',      cat: 'decor',     placement: 'floor',    w: 1.35, d: 1.35, h: 0.02, dims: 'Ø 135 cm',  defaultColor: '#c8a97e' },
  { id: 'rug_runner',     name: 'Passadeira Lateral',       cat: 'decor',     placement: 'floor',    w: 1.65, d: 0.62, h: 0.02, dims: '165×62 cm', defaultColor: '#8aa693' },
  { id: 'plant_monstera', name: 'Costela-de-Adão',          cat: 'decor',     placement: 'floor',    w: 0.56, d: 0.56, h: 0.92, dims: 'Ø 56×92 cm',defaultColor: '#c87d55' },
  { id: 'plant_snake',    name: 'Espada-de-São-Jorge',      cat: 'decor',     placement: 'floor',    w: 0.36, d: 0.36, h: 0.78, dims: 'Ø 36×78 cm',defaultColor: '#f4f4f5' },
  { id: 'plant_hanging',  name: 'Jiboia Pendente Parede',   cat: 'decor',     placement: 'wall',     w: 0.42, d: 0.24, h: 0.62, dims: '42×62 cm',  defaultColor: '#c87d55', defaultY: 1.85 },
  { id: 'plant_mini',     name: 'Vasinho Suculenta',        cat: 'decor',     placement: 'tabletop', w: 0.16, d: 0.16, h: 0.22, dims: '16×22 cm',  defaultColor: '#c87d55' },

  // --- ILUMINAÇÃO (5) ---
  { id: 'lamp_table',     name: 'Abajur de Mesa',           cat: 'lighting',  placement: 'tabletop', w: 0.24, d: 0.24, h: 0.40, dims: 'Ø 24×40 cm',defaultColor: '#ffddaa', isLight: true },
  { id: 'lamp_floor',     name: 'Luminária de Piso Arco',   cat: 'lighting',  placement: 'floor',    w: 0.45, d: 0.62, h: 1.68, dims: '45×168 cm', defaultColor: '#ffddaa', isLight: true },
  { id: 'led_strip',      name: 'Fita LED de Parede',       cat: 'lighting',  placement: 'wall',     w: 1.85, d: 0.04, h: 0.05, dims: '185 cm',    defaultColor: '#a78bfa', defaultY: 2.38, isLight: true },
  { id: 'fairy_lights',   name: 'Varal Fairy Lights',       cat: 'lighting',  placement: 'wall',     w: 1.65, d: 0.06, h: 0.45, dims: '165×45 cm', defaultColor: '#ffddaa', defaultY: 1.98, isLight: true },
  { id: 'wall_sconce',    name: 'Arandela Minimalista',     cat: 'lighting',  placement: 'wall',     w: 0.18, d: 0.16, h: 0.28, dims: '18×28 cm',  defaultColor: '#ffddaa', defaultY: 1.55, isLight: true },

  // --- COZINHA (11) ---
  { id: 'cz_geladeira',          name: 'Geladeira Duplex',         cat: 'kitchen', placement: 'floor',    w: 0.64, d: 0.68, h: 1.75, dims: '64×68 cm',  defaultColor: '#eef0f2', isSurface: true, surfaceHeight: 1.75 },
  { id: 'cz_armario_dispensa',   name: 'Armário Dispensa 2P',      cat: 'kitchen', placement: 'floor',    w: 0.62, d: 0.40, h: 1.52, dims: '62×40 cm',  defaultColor: '#f0f1ef', isSurface: true, surfaceHeight: 1.52 },
  { id: 'cz_estante_aramada',    name: 'Estante Aramada',          cat: 'kitchen', placement: 'floor',    w: 0.64, d: 0.34, h: 0.96, dims: '64×34 cm',  defaultColor: '#b8bec4', isSurface: true, surfaceHeight: 0.96 },
  { id: 'cz_pia_bancada',        name: 'Pia de Inox Alvenaria',    cat: 'kitchen', placement: 'floor',    w: 1.20, d: 0.55, h: 0.86, dims: '120×55 cm', defaultColor: '#cfd4d8', isSurface: true, surfaceHeight: 0.86 },
  { id: 'cz_suporte_fogao',      name: 'Bancada Auxiliar Fogão',   cat: 'kitchen', placement: 'floor',    w: 0.50, d: 0.52, h: 0.72, dims: '50×52 cm',  defaultColor: '#e6e8e8', isSurface: true, surfaceHeight: 0.72 },
  { id: 'cz_fogao_mesa',         name: 'Fogão de Mesa 2 Bocas',    cat: 'kitchen', placement: 'tabletop', w: 0.44, d: 0.28, h: 0.14, dims: '44×28 cm',  defaultColor: '#1f2124' },
  { id: 'cz_airfryer',           name: 'Fritadeira Air Fryer',     cat: 'kitchen', placement: 'tabletop', w: 0.26, d: 0.28, h: 0.31, dims: '26×28 cm',  defaultColor: '#1d1f22' },
  { id: 'cz_escorredor',         name: 'Escorredor de Louça',      cat: 'kitchen', placement: 'tabletop', w: 0.36, d: 0.30, h: 0.22, dims: '36×30 cm',  defaultColor: '#26282b' },
  { id: 'cz_cadeira_escritorio', name: 'Cadeira Giratória Preta',  cat: 'kitchen', placement: 'floor',    w: 0.60, d: 0.58, h: 0.94, dims: '60×58 cm',  defaultColor: '#1e1f22' },
  { id: 'cz_bicicleta',          name: 'Bicicleta Branca e Rosa',  cat: 'kitchen', placement: 'floor',    w: 0.62, d: 1.72, h: 1.06, dims: '62×172 cm', defaultColor: '#f2a6c2' },
  { id: 'cz_lixeira',            name: 'Lixeira Plástica',         cat: 'kitchen', placement: 'floor',    w: 0.22, d: 0.22, h: 0.28, dims: 'Ø 22×28 cm',defaultColor: '#3a3d40' },

  // --- BANHEIRO (10) ---
  { id: 'bn_vaso_01',            name: 'Vaso Sanitário',           cat: 'bathroom', placement: 'floor',    w: 0.38, d: 0.58, h: 0.44, dims: '38×58 cm',  defaultColor: '#f0f0ee' },
  { id: 'bn_caixa_descarga_01',  name: 'Caixa de Descarga Alta',   cat: 'bathroom', placement: 'wall',     w: 0.38, d: 0.17, h: 1.76, dims: '38×176 cm', defaultColor: '#e7e8e6', defaultY: 1.24 },
  { id: 'bn_pia_01',             name: 'Lavatório Suspenso',       cat: 'bathroom', placement: 'wall',     w: 0.46, d: 0.36, h: 0.44, dims: '46×36 cm',  defaultColor: '#f0f0ee', defaultY: 0.80, isSurface: true, surfaceHeight: 0.83 },
  { id: 'bn_espelho_01',         name: 'Espelho Moldura Laranja',  cat: 'bathroom', placement: 'wall',     w: 0.30, d: 0.03, h: 0.42, dims: '30×42 cm',  defaultColor: '#e0621b', defaultY: 1.56 },
  { id: 'bn_estante_01',         name: 'Organizador 4 Andares',    cat: 'bathroom', placement: 'floor',    w: 0.40, d: 0.28, h: 0.86, dims: '40×28 cm',  defaultColor: '#ecece9', isSurface: true, surfaceHeight: 0.86 },
  { id: 'bn_lixeira_01',         name: 'Lixeira Preta Banheiro',   cat: 'bathroom', placement: 'floor',    w: 0.18, d: 0.16, h: 0.28, dims: '18×16 cm',  defaultColor: '#1e1f22' },
  { id: 'bn_papeleira_01',       name: 'Porta-Papel Higiênico',    cat: 'bathroom', placement: 'wall',     w: 0.15, d: 0.13, h: 0.22, dims: '15×22 cm',  defaultColor: '#59483b', defaultY: 0.72 },
  { id: 'bn_chuveiro_01',        name: 'Chuveiro Elétrico',        cat: 'bathroom', placement: 'wall',     w: 0.16, d: 0.44, h: 0.24, dims: '16×44 cm',  defaultColor: '#eceeed', defaultY: 2.12 },
  { id: 'bn_cesto_parede_01',    name: 'Cesto de Parede Furado',   cat: 'bathroom', placement: 'wall',     w: 0.22, d: 0.15, h: 0.18, dims: '22×18 cm',  defaultColor: '#d9dad6', defaultY: 1.24 },
  { id: 'bn_frascos_janela_01',  name: 'Frascos no Peitoril',      cat: 'bathroom', placement: 'tabletop', w: 0.52, d: 0.10, h: 0.22, dims: '52×10 cm',  defaultColor: '#249c7a' },

  // --- QUINTAL / LAVANDERIA (8) ---
  { id: 'qt_tanque_01',          name: 'Tanque de Lavar',          cat: 'bath_laundry', placement: 'wall',     w: 0.52, d: 0.44, h: 0.30, dims: '52×44 cm',   defaultColor: '#eceef0', defaultY: 0.72, isSurface: true, surfaceHeight: 0.15 },
  { id: 'qt_vassoura_01',        name: 'Vassoura',                 cat: 'bath_laundry', placement: 'floor',    w: 0.28, d: 0.14, h: 1.32, dims: '28×14 cm',   defaultColor: '#525860' },
  { id: 'qt_rodo_01',            name: 'Rodo de Limpeza',          cat: 'bath_laundry', placement: 'floor',    w: 0.34, d: 0.16, h: 0.06, dims: '34×16 cm',   defaultColor: '#2c3035' },
  { id: 'qt_galao_agua_01',      name: 'Galão 5L',                 cat: 'bath_laundry', placement: 'floor',    w: 0.18, d: 0.18, h: 0.32, dims: '18×18 cm',   defaultColor: '#3b7ab8' },
  { id: 'qt_frascos_limpeza_01', name: 'Frascos de Limpeza',       cat: 'bath_laundry', placement: 'floor',    w: 0.26, d: 0.22, h: 0.24, dims: '26×22 cm',   defaultColor: '#8f3f71' },
  { id: 'qt_saco_plastico_01',   name: 'Sacola de Limpeza',        cat: 'bath_laundry', placement: 'floor',    w: 0.28, d: 0.26, h: 0.22, dims: '28×26 cm',   defaultColor: '#d9d7dc' },
  { id: 'qt_balde_preto_01',     name: 'Balde Preto',              cat: 'bath_laundry', placement: 'floor',    w: 0.28, d: 0.28, h: 0.26, dims: 'Ø 28×26 cm', defaultColor: '#1d1f22' },
  { id: 'qt_pochete_01',         name: 'Pochete Preta',            cat: 'bath_laundry', placement: 'tabletop', w: 0.24, d: 0.12, h: 0.10, dims: '24×12 cm',   defaultColor: '#1f2023' }
];

// Enriquece estantes e prateleiras existentes com suporte multi-andar para empilhar itens
const SURFACE_PATCHES = {
  shelf_floating_140: { isSurface: true, surfaceHeight: 0.02, surfaceHeights: [0.02] },
  shelf_picture_ledge: { isSurface: true, surfaceHeight: -0.015, surfaceHeights: [-0.015] },
  shelf_corner_l: { isSurface: true, surfaceHeight: 0.02, surfaceHeights: [0.02] },
  shelf_box_niche: { isSurface: true, surfaceHeight: 0.14, surfaceHeights: [-0.12, 0.14] },
  shelf_hex_trio: { isSurface: true, surfaceHeight: 0.0, surfaceHeights: [-0.16, 0.0, 0.16] },
  shelf_ladder_5: { isSurface: true, surfaceHeight: 1.56, surfaceHeights: [0.24, 0.57, 0.90, 1.23, 1.56] },
  shelf_cube_2x4: { isSurface: true, surfaceHeight: 1.48, surfaceHeights: [0.38, 0.74, 1.11, 1.48] },
  shelf_cube_3x3: { isSurface: true, surfaceHeight: 1.12, surfaceHeights: [0.38, 0.75, 1.12] },
  shelf_book_tall_slim: { isSurface: true, surfaceHeight: 1.66, surfaceHeights: [0.28, 0.62, 0.96, 1.30, 1.66] },
  tv_rack_slatted: { isSurface: true, surfaceHeight: 0.52, surfaceHeights: [0.52] },
  console_hall_slim: { isSurface: true, surfaceHeight: 0.80, surfaceHeights: [0.80] },
  nightstand_rustic: { isSurface: true, surfaceHeight: 0.54, surfaceHeights: [0.54] },
  coffee_bar_cabinet: { isSurface: true, surfaceHeight: 0.88, surfaceHeights: [0.88] },
  desk_compact_90: { isSurface: true, surfaceHeight: 0.75, surfaceHeights: [0.75] },
  dining_table_round_80: { isSurface: true, surfaceHeight: 0.75, surfaceHeights: [0.75] },
  coffee_table_round: { isSurface: true, surfaceHeight: 0.42, surfaceHeights: [0.42] }
};

const PATCHED_EXTRA_CATALOG = EXTRA_CATALOG.map(item => (
  SURFACE_PATCHES[item.id] ? { ...item, ...SURFACE_PATCHES[item.id] } : item
));

export const CATALOG = [
  ...BASE_CATALOG,
  ...BOTANICAL_CATALOG,
  ...SHELVES_DECOR_CATALOG,
  ...PATCHED_EXTRA_CATALOG
];

export const ORIGINAL_META = {
  orig_bed:        { id: 'orig_bed',        name: 'Cama Box Baú (Original)',    placement: 'floor', w: 1.92, d: 0.92, h: 0.56, defaultColor: '#c4969a' },
  orig_bookcase:   { id: 'orig_bookcase',   name: 'Estante Branca (Original)',  placement: 'floor', w: 0.88, d: 0.34, h: 1.66, defaultColor: '#f4f4f5', isSurface: true, surfaceHeight: 1.652, surfaceHeights: [0.45, 0.73, 1.03, 1.33, 1.652] },
  orig_shoerack:   { id: 'orig_shoerack',   name: 'Sapateira Preta (Original)', placement: 'floor', w: 0.58, d: 0.28, h: 0.96, defaultColor: '#1e293b' },
  orig_backpacks:  { id: 'orig_backpacks',  name: 'Mochilas e Bolsas',          placement: 'floor', w: 1.65, d: 0.46, h: 0.46, defaultColor: '#1e293b' },
  orig_bin:        { id: 'orig_bin',        name: 'Caixa Organizadora Preta',   placement: 'floor', w: 0.34, d: 0.28, h: 0.30, defaultColor: '#1e293b' },
  orig_bathmat:    { id: 'orig_bathmat',    name: 'Tapete Xadrez Banheiro',     placement: 'floor', w: 0.62, d: 0.38, h: 0.02, defaultColor: '#334155' },
  orig_doorplant:  { id: 'orig_doorplant',  name: 'Palmeirinha da Porta',       placement: 'floor', w: 0.26, d: 0.26, h: 0.44, defaultColor: '#5c4033' },
  orig_toucan:     { id: 'orig_toucan',     name: 'Quadrinho Tucano',           placement: 'wall',  w: 0.16, d: 0.03, h: 0.20, defaultColor: '#1e293b', defaultY: 1.72 },
  orig_headphones: { id: 'orig_headphones', name: 'Fone Rosa na Parede',        placement: 'wall',  w: 0.22, d: 0.12, h: 0.26, defaultColor: '#d4b2b5', defaultY: 1.18 }
};

export function getMeta(id) {
  return CATALOG.find(c => c.id === id) || ORIGINAL_META[id];
}

export function getAllCatalogIds() {
  return new Set(CATALOG.map(c => c.id));
}

export function getCustomItems() {
  return CATALOG.filter(c => c.isCustom);
}

export function registerCustomItem(item) {
  if (!item || !item.id) return null;
  const idx = CATALOG.findIndex(c => c.id === item.id);
  if (idx >= 0) {
    CATALOG[idx] = item;
  } else {
    // Novos itens customizados aparecem no topo do Inventário
    CATALOG.unshift(item);
  }
  return item;
}

export function removeCustomItemById(id) {
  const idx = CATALOG.findIndex(c => c.id === id && c.isCustom);
  if (idx < 0) return false;
  CATALOG.splice(idx, 1);
  return true;
}

export function hydrateCustomCatalog(items) {
  if (!Array.isArray(items)) return;
  for (let i = items.length - 1; i >= 0; i--) {
    registerCustomItem(items[i]);
  }
}

// =============================================================================
// CLASSIFICACAO HIERARQUICA DO CATALOGO (ENCAIXE -> SUBGRUPO)
// =============================================================================
export const SUBGROUPS_BY_MOUNT = {
  all: [
    'Estantes e Nichos',
    'Armários e Cômodas',
    'Camas',
    'Sofás e Poltronas',
    'Mesas e Escrivaninhas',
    'Cadeiras e Bancos',
    'Plantas',
    'Tapetes',
    'Decoração e Livros',
    'Vasos, Velas e Aromas',
    'Quadros e Arte',
    'Espelhos',
    'Iluminação',
    'Cozinha e Eletro',
    'Banheiro e Lavanderia',
    'Tech e Extras',
    'Customizados IA'
  ],
  floor: [
    'Estantes e Nichos',
    'Armários e Cômodas',
    'Camas',
    'Sofás e Poltronas',
    'Mesas e Escrivaninhas',
    'Cadeiras e Bancos',
    'Plantas',
    'Tapetes',
    'Iluminação',
    'Cozinha e Eletro',
    'Banheiro e Lavanderia',
    'Tech e Extras',
    'Customizados IA'
  ],
  wall: [
    'Prateleiras e Nichos',
    'Plantas Pendentes',
    'Quadros e Arte',
    'Espelhos',
    'Iluminação',
    'Cabeceiras e Cortinas',
    'Banheiro e Lavanderia',
    'Cozinha e Eletro',
    'Tech e Extras',
    'Customizados IA'
  ],
  tabletop: [
    'Plantas de Prateleira',
    'Decoração e Livros',
    'Vasos, Velas e Aromas',
    'Iluminação',
    'Cozinha e Eletro',
    'Banheiro e Lavanderia',
    'Tech e Som',
    'Customizados IA'
  ],
  ceiling: [
    'Plantas Suspensas',
    'Pendentes e Lustres',
    'Plafons',
    'Outros',
    'Customizados IA'
  ]
};

export function getCatalogSubgroup(item, mountContext = 'all') {
  if (!item) return 'Tech e Extras';
  if (item.isCustom) return 'Customizados IA';

  const id = (item.id || '').toLowerCase();
  const n = (item.name || '').toLowerCase();
  const p = item.placement || 'floor';
  const c = item.cat || '';

  const isPlant = id.startsWith('bot_') || id.startsWith('plant_') ||
    /planta|jiboia|samambaia|costela|ficus|palmeira|zamioculca|oliveira|orquídea|orquidea|suculenta|cacto|hera|clorofito|peperômia|peperomia|rhipsalis|filodendro|strelitzia|ave-do-paraíso|colar de pérolas|pampas/.test(n);

  if (mountContext === 'ceiling' || (mountContext === 'all' && p === 'ceiling')) {
    if (isPlant) return 'Plantas Suspensas';
    if (mountContext === 'ceiling') {
      if (/plafon|trilho|spot/.test(n) || /plafon|track/.test(id)) return 'Plafons';
      if (/pendente|lustre|globo|luminária|luminaria/.test(n) || c === 'lighting') return 'Pendentes e Lustres';
      return 'Outros';
    }
  }

  if (p === 'wall') {
    if (isPlant) return mountContext === 'wall' ? 'Plantas Pendentes' : 'Plantas';
    if (/pratel|nicho|canaleta|estante|rack|suporte/.test(n) || id.startsWith('shf_') || id.includes('shelf')) {
      if (c === 'bathroom' || c === 'bath_laundry' || id.startsWith('bn_') || id.startsWith('qt_')) {
        return 'Banheiro e Lavanderia';
      }
      if (c === 'kitchen' && !/pratel/.test(n)) return 'Cozinha e Eletro';
      return mountContext === 'wall' ? 'Prateleiras e Nichos' : 'Estantes e Nichos';
    }
    if (/espelho/.test(n) || id.includes('mirror')) return 'Espelhos';
    if (/quadro|arte|pôster|poster|tela|placa|relógio|relogio|flâmula|flamula|painel decor/.test(n) || id.startsWith('art_') || id.includes('clock')) {
      return 'Quadros e Arte';
    }
    if (/cabeceira|cortina|persiana/.test(n) || id.includes('headboard') || id.includes('curtain')) {
      return mountContext === 'wall' ? 'Cabeceiras e Cortinas' : 'Camas';
    }
    if (c === 'lighting') return 'Iluminação';
    if (c === 'bathroom' || c === 'bath_laundry' || id.startsWith('bn_') || id.startsWith('qt_')) return 'Banheiro e Lavanderia';
    if (c === 'kitchen' || c === 'appliances') return 'Cozinha e Eletro';
    return mountContext === 'wall' ? 'Tech e Extras' : 'Tech e Extras';
  }

  if (p === 'tabletop') {
    if (isPlant) return mountContext === 'tabletop' ? 'Plantas de Prateleira' : 'Plantas';
    if (c === 'lighting' || /abajur|luminária|luminaria|velas? led/.test(n)) return 'Iluminação';
    if (c === 'tech' || /som|caixa de som|fone|console|notebook|monitor|tablet|vitrola|alexa|router|teclado|mouse|controle/.test(n)) {
      return mountContext === 'tabletop' ? 'Tech e Som' : 'Tech e Extras';
    }
    if (c === 'bathroom' || c === 'bath_laundry' || id.startsWith('bn_') || id.startsWith('qt_')) return 'Banheiro e Lavanderia';
    if (c === 'kitchen' || c === 'appliances' || /air fryer|cafeteira|batedeira|torradeira|liquidificador|fogão|micro|forno|chaleira|escorredor|panela|prato/.test(n)) {
      return 'Cozinha e Eletro';
    }
    if (/vela|difusor|incens|vaso|garrafa|cerâmica|ceramica|pote|bowl|bandeja|trio/.test(n) && !/pampas/.test(n)) {
      return 'Vasos, Velas e Aromas';
    }
    if (/livro|porta-retrato|escultura|arco|nó|globo|relógio|relogio|caixa|espelho|câmera|camera|busto|bule|caneca|decor/.test(n) || id.startsWith('dec_') || c === 'decor') {
      return 'Decoração e Livros';
    }
    return 'Decoração e Livros';
  }

  // Floor (e fallback geral)
  if (isPlant) return 'Plantas';
  if (/tapete|passadeira|capacho|yoga/.test(n) || id.startsWith('rug_')) return 'Tapetes';
  if (c === 'lighting') return 'Iluminação';
  if (/estante|nicho|rack|livreiro|sapateira|arara|pratel|escada/.test(n) || id.startsWith('shf_') || id.includes('shelf') || id.includes('bookcase') || id.includes('clothes_rack')) {
    return 'Estantes e Nichos';
  }
  if (/guarda-roupa|cômoda|comoda|armário|armario|buffet|dispensa|gaveteiro|sapateira|baú|bau|balcão|balcao|aparador|cabinet/.test(n) || id.includes('wardrobe') || id.includes('dresser')) {
    if (c === 'kitchen' && !/aparador|buffet/.test(n)) return 'Cozinha e Eletro';
    if (c === 'bathroom' || c === 'bath_laundry') return 'Banheiro e Lavanderia';
    return 'Armários e Cômodas';
  }
  if (/cama|beliche|colchão|colchao|box/.test(n) || id.includes('bed')) return 'Camas';
  if (/sofá|sofa|poltrona|puff|chaise|recamier|futon|bean/.test(n) || id.includes('sofa') || id.includes('armchair') || id.includes('pouf')) {
    return 'Sofás e Poltronas';
  }
  if (/mesa|escrivaninha|penteadeira|bancada|ilha/.test(n) || id.includes('desk') || id.includes('table') || id.includes('nightstand')) {
    if (id.startsWith('cz_') || (c === 'kitchen' && /pia|fogão|bancada/.test(n))) return 'Cozinha e Eletro';
    return 'Mesas e Escrivaninhas';
  }
  if (/cadeira|banqueta|banco/.test(n) || id.includes('chair') || id.includes('stool') || id.includes('bench')) {
    return 'Cadeiras e Bancos';
  }
  if (c === 'bathroom' || c === 'bath_laundry' || id.startsWith('bn_') || id.startsWith('qt_')) return 'Banheiro e Lavanderia';
  if (c === 'kitchen' || c === 'appliances' || id.startsWith('cz_')) return 'Cozinha e Eletro';
  return 'Tech e Extras';
}
