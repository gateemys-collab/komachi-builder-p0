export const GRID_SIZE = 24;
export const CELL_SIZE = 1.6; // 1.6m per fine grid cell => 2x2 building = 3.2m x 3.2m
export const BOARD_EXTENT = GRID_SIZE * CELL_SIZE;
export const HALF_BOARD = BOARD_EXTENT * 0.5;

export const STORAGE_KEY = 'komachi_builder_p0_v1';

// Item definitions: 8 placeable objects + road (9 total)
// Ordered so opening dock exposes road, house, bakery immediately
export const ITEM_DEFS = {
  road: {
    id: 'road',
    name: '石板路',
    shortName: '石板路',
    category: 'path',
    w: 1,
    d: 1,
    rotatable: false,
    walkable: true,
    dragPaint: true,
    isRoad: true,
    dockOrder: 0,
  },
  house: {
    id: 'house',
    name: '临街木屋',
    shortName: '住宅',
    category: 'building',
    w: 2,
    d: 2,
    rotatable: true,
    walkable: false,
    needsRoad: true,
    role: 'home',
    capacity: 2,
    dockOrder: 1,
  },
  bakery: {
    id: 'bakery',
    name: '面包铺',
    shortName: '面包铺',
    category: 'building',
    w: 2,
    d: 2,
    rotatable: true,
    walkable: false,
    needsRoad: true,
    role: 'shop',
    dockOrder: 2,
  },
  corner_house: {
    id: 'corner_house',
    name: '转角住宅',
    shortName: '转角宅',
    category: 'building',
    w: 2,
    d: 2,
    rotatable: true,
    walkable: false,
    needsRoad: true,
    role: 'home',
    capacity: 2,
    dockOrder: 3,
  },
  stationery: {
    id: 'stationery',
    name: '文具店',
    shortName: '文具店',
    category: 'building',
    w: 2,
    d: 2,
    rotatable: true,
    walkable: false,
    needsRoad: true,
    role: 'shop',
    dockOrder: 4,
  },
  engawa: {
    id: 'engawa',
    name: '长檐连廊',
    shortName: '连廊',
    category: 'path',
    w: 1,
    d: 1,
    rotatable: true,
    walkable: true,
    isRoad: true,
    dockOrder: 5,
  },
  plaza: {
    id: 'plaza',
    name: '广场铺面',
    shortName: '广场',
    category: 'path',
    w: 1,
    d: 1,
    rotatable: false,
    walkable: true,
    dragPaint: true,
    isRoad: true,
    role: 'plaza',
    dockOrder: 6,
  },
  bench: {
    id: 'bench',
    name: '木长椅',
    shortName: '长椅',
    category: 'prop',
    w: 1,
    d: 1,
    rotatable: true,
    walkable: true, // small enough that pedestrians share its square / pause beside it
    role: 'rest',
    dockOrder: 7,
  },
  tree: {
    id: 'tree',
    name: '街角树',
    shortName: '树',
    category: 'prop',
    w: 1,
    d: 1,
    rotatable: true,
    walkable: false,
    dockOrder: 8,
  },
};

export const DOCK_ORDER = Object.values(ITEM_DEFS)
  .sort((a, b) => a.dockOrder - b.dockOrder)
  .map((item) => item.id);

export const ZOOM_PRESETS = {
  far: 34,   // Wide neighborhood layout view
  near: 16.5, // Close-up people & shopfront view
  min: 13.5,
  max: 42,
};

export const TIME_PRESETS = {
  day: {
    bg: 0xd9d5ca,
    fog: 0xd9d5ca,
    sunColor: 0xfff3de,
    sunIntensity: 2.35,
    sunPos: [26, 36, 20],
    hemiSky: 0xdbe7f2,
    hemiGround: 0x9c8e78,
    hemiIntensity: 1.05,
    fillColor: 0xcbd9e8,
    fillIntensity: 0.42,
    envIntensity: 0.85,
    exposure: 1.05,
    windowEmissive: 0.06,
    shopEmissive: 0.14,
    lanternIntensity: 0.0,
  },
  dusk: {
    bg: 0x2b2e3d,
    fog: 0x333546,
    sunColor: 0xff9347,
    sunIntensity: 1.15,
    sunPos: [-28, 13, 22],
    hemiSky: 0x5c6488,
    hemiGround: 0x362b26,
    hemiIntensity: 0.48,
    fillColor: 0x6a7aa6,
    fillIntensity: 0.24,
    envIntensity: 0.26,
    exposure: 1.0,
    windowEmissive: 1.85,
    shopEmissive: 2.35,
    lanternIntensity: 1.9,
  },
};

export function gridToWorld(gx, gz, w = 1, d = 1) {
  return {
    x: -HALF_BOARD + (gx + w * 0.5) * CELL_SIZE,
    z: -HALF_BOARD + (gz + d * 0.5) * CELL_SIZE,
  };
}

export function worldToGrid(wx, wz) {
  const gx = Math.floor((wx + HALF_BOARD) / CELL_SIZE);
  const gz = Math.floor((wz + HALF_BOARD) / CELL_SIZE);
  return { gx, gz };
}

export function inBounds(gx, gz, w = 1, d = 1) {
  return gx >= 0 && gz >= 0 && gx + w <= GRID_SIZE && gz + d <= GRID_SIZE;
}
