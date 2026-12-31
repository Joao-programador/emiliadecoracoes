// =============================================================================
// CONSTANTES TRAVADAS, ÂNCORAS, PALETAS E HELPERS ESPACIAIS
// =============================================================================

export const ROOM_W = 3.10;   // Eixo X: Oeste (-1.55) até Leste (+1.55)
export const ROOM_D = 3.50;   // Eixo Z: Norte (-1.75) até Sul (+1.75)
export const ROOM_H = 2.60;   // Pé-direito (forro PVC)
export const WALL_T = 0.14;   // Espessura da parede extrudada para fora
export const HALF_W = ROOM_W / 2;
export const HALF_D = ROOM_D / 2;

export const STORAGE_KEY = 'minha_casa_3d_criativo_v5';

// Ancoragem da Cozinha no vão sul do quarto (centro x=-1.015, desnível -0.30m, rotacionada 180°)
export const KITCHEN_ANCHOR = {
  x: -1.015,
  y: -0.30,
  z: HALF_D + 0.16,
  rotY: Math.PI
};

// Ancoragem do Banheiro no vão norte-direito do quarto (centro x=+1.00, desnível +0.12m)
export const BATH_ANCHOR = {
  x: 1.00,
  y: 0.12,
  z: -HALF_D - 0.152,
  rotY: 0
};

// Ancoragem do Quintal no vão norte-esquerdo da porta de alumínio (centro x=-0.935, desnível -0.025m)
export const QUINTAL_ANCHOR = {
  x: -0.935,
  y: -0.025,
  z: -HALF_D - WALL_T,
  rotY: 0
};

export const WALL_COLORS = [
  { name: 'Branco Original', hex: '#eceae4' },
  { name: 'Areia Quente',    hex: '#e5d9c5' },
  { name: 'Off-White Linho', hex: '#f4f1ea' },
  { name: 'Verde Sálvia',    hex: '#b7c7b7' },
  { name: 'Azul Névoa',      hex: '#b9cad8' },
  { name: 'Terracota Suave', hex: '#d49a89' },
  { name: 'Rosa Queimado',   hex: '#d7b8ba' },
  { name: 'Cinza Urbano',    hex: '#cbd1d6' },
  { name: 'Grafite Escuro',  hex: '#475569' }
];

export const COLOR_PALETTE = [
  '#f4f4f5', '#e5dccb', '#c8a97e', '#8b5e3c',
  '#1e293b', '#475569', '#8aa693', '#6b8ea6',
  '#c4969a', '#c87d55', '#a78bfa', '#eab308'
];

export const LIGHT_PALETTE = [
  '#ffddaa', '#fff4e0', '#ffffff', '#a78bfa',
  '#38bdf8', '#fb7185', '#4ade80', '#f97316'
];

export const MOUNT_LABELS = {
  floor: 'Chão',
  wall: 'Parede',
  tabletop: 'Mesa',
  ceiling: 'Teto'
};

export const CAM_PRESETS = {
  house:    { pos: [-5.60, 5.40,  4.60], tgt: [ 0.05, 0.70,  0.65] },
  overview: { pos: [-2.95, 2.55,  2.85], tgt: [ 0.05, 0.85,  0.05] },
  kitchen:  { pos: [-2.85, 2.40,  6.20], tgt: [-0.05, 0.65,  3.70] },
  bathroom: { pos: [-1.10, 2.30, -3.65], tgt: [ 0.85, 0.92, -3.05] },
  quintal:  { pos: [-2.45, 2.25, -4.55], tgt: [-0.75, 0.85, -2.85] },
  entrance: { pos: [-0.95, 1.52, -1.45], tgt: [ 0.20, 0.85,  0.90] },
  bed:      { pos: [-1.10, 1.50, -0.35], tgt: [ 0.65, 0.65,  1.25] },
  top:      { pos: [ 0.00, 12.20, 0.65], tgt: [ 0.00, 0.00,  0.64] }
};

export function kitchenLocalToWorld(lx, ly, lz, lRotY = 0) {
  return {
    x: KITCHEN_ANCHOR.x - lx,
    y: KITCHEN_ANCHOR.y + ly,
    z: KITCHEN_ANCHOR.z - lz,
    rotY: lRotY + Math.PI
  };
}

export function bathLocalToWorld(lx, ly, lz, lRotY = 0) {
  return {
    x: BATH_ANCHOR.x + lx,
    y: BATH_ANCHOR.y + ly,
    z: BATH_ANCHOR.z + lz,
    rotY: lRotY + BATH_ANCHOR.rotY
  };
}

export function quintalLocalToWorld(lx, ly, lz, lRotY = 0) {
  return {
    x: QUINTAL_ANCHOR.x + lx,
    y: QUINTAL_ANCHOR.y + ly,
    z: QUINTAL_ANCHOR.z + lz,
    rotY: lRotY + QUINTAL_ANCHOR.rotY
  };
}

export function getRoomAt(x, z) {
  if (z < -HALF_D - 0.05) return x < 0.25 ? 'quintal' : 'banheiro';
  if (z > HALF_D + 0.05) return 'cozinha';
  return 'quarto';
}

export function getFloorYAt(x, z, czWorld, bnWorld, qtWorld) {
  if (z < -HALF_D - 0.05) {
    return x < 0.25 ? (qtWorld ? qtWorld.floorY : QUINTAL_ANCHOR.y) : bnWorld.floorY;
  }
  if (z > HALF_D + 0.05) return czWorld.floorY;
  return 0;
}

export function getCeilingYAt(x, z, czWorld, bnWorld, qtWorld) {
  if (z < -HALF_D - 0.05) {
    return x < 0.25
      ? ((qtWorld ? qtWorld.floorY : QUINTAL_ANCHOR.y) + (qtWorld ? qtWorld.height : 2.45))
      : (bnWorld.floorY + bnWorld.height);
  }
  if (z > HALF_D + 0.05) return czWorld.floorY + (czWorld.height || 2.65);
  return ROOM_H;
}
