import { GRID_SIZE, ITEM_DEFS, STORAGE_KEY, inBounds } from './constants.js';

const DIRS = [
  { dx: 0, dz: -1, bit: 1 }, // N (-z)
  { dx: 1, dz: 0, bit: 2 },  // E (+x)
  { dx: 0, dz: 1, bit: 4 },  // S (+z)
  { dx: -1, dz: 0, bit: 8 }, // W (-x)
];

export class TownGrid {
  constructor() {
    this.items = new Map(); // id -> { id, type, gx, gz, rot, variant }
    this.cells = Array.from({ length: GRID_SIZE }, () => new Array(GRID_SIZE).fill(null));
    this.nextId = 1;
    this.undoStack = [];
    this.maxUndo = 40;
    this.version = 1;
  }

  getItem(id) {
    return this.items.get(id) || null;
  }

  getItemAt(gx, gz) {
    if (!inBounds(gx, gz, 1, 1)) return null;
    const id = this.cells[gz][gx];
    return id ? this.items.get(id) : null;
  }

  canPlace(type, gx, gz, ignoreId = null) {
    const def = ITEM_DEFS[type];
    if (!def) return false;
    if (!inBounds(gx, gz, def.w, def.d)) return false;

    for (let z = gz; z < gz + def.d; z++) {
      for (let x = gx; x < gx + def.w; x++) {
        const occ = this.cells[z][x];
        if (occ !== null && occ !== ignoreId) return false;
      }
    }
    return true;
  }

  pushUndoSnapshot() {
    this.undoStack.push(this.serialize());
    if (this.undoStack.length > this.maxUndo) {
      this.undoStack.shift();
    }
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  undo() {
    if (!this.undoStack.length) return false;
    const snap = this.undoStack.pop();
    this.deserialize(snap);
    this.version++;
    return true;
  }

  placeItem(type, gx, gz, rot = 0, { recordUndo = true, variant = null } = {}) {
    const def = ITEM_DEFS[type];
    if (!def || !this.canPlace(type, gx, gz)) return null;
    if (recordUndo) this.pushUndoSnapshot();

    const id = this.nextId++;
    const item = {
      id,
      type,
      gx,
      gz,
      rot: ((rot % 4) + 4) % 4,
      variant: variant !== null ? variant : (gx * 7 + gz * 13 + id) % 3,
    };
    this.items.set(id, item);
    for (let z = gz; z < gz + def.d; z++) {
      for (let x = gx; x < gx + def.w; x++) {
        this.cells[z][x] = id;
      }
    }
    this.version++;
    return item;
  }

  removeItem(id, { recordUndo = true } = {}) {
    const item = this.items.get(id);
    if (!item) return false;
    if (recordUndo) this.pushUndoSnapshot();

    const def = ITEM_DEFS[item.type];
    for (let z = item.gz; z < item.gz + def.d; z++) {
      for (let x = item.gx; x < item.gx + def.w; x++) {
        if (this.cells[z][x] === id) this.cells[z][x] = null;
      }
    }
    this.items.delete(id);
    this.version++;
    return true;
  }

  rotateItem(id, delta = 1, { recordUndo = true } = {}) {
    const item = this.items.get(id);
    if (!item) return false;
    const def = ITEM_DEFS[item.type];
    if (!def.rotatable) return false;
    if (recordUndo) this.pushUndoSnapshot();

    item.rot = (((item.rot + delta) % 4) + 4) % 4;
    this.version++;
    return true;
  }

  moveItem(id, newGx, newGz, newRot, { recordUndo = true } = {}) {
    const item = this.items.get(id);
    if (!item) return false;
    if (!this.canPlace(item.type, newGx, newGz, id)) return false;
    if (recordUndo) this.pushUndoSnapshot();

    const def = ITEM_DEFS[item.type];
    for (let z = item.gz; z < item.gz + def.d; z++) {
      for (let x = item.gx; x < item.gx + def.w; x++) {
        if (this.cells[z][x] === id) this.cells[z][x] = null;
      }
    }

    item.gx = newGx;
    item.gz = newGz;
    item.rot = ((newRot % 4) + 4) % 4;

    for (let z = newGz; z < newGz + def.d; z++) {
      for (let x = newGx; x < newGx + def.w; x++) {
        this.cells[z][x] = id;
      }
    }
    this.version++;
    return true;
  }

  // Batch road/plaza painting along an array of {gx, gz} cells as a single undo step
  paintPathCells(type, cellList) {
    const validCells = cellList.filter(({ gx, gz }) => this.canPlace(type, gx, gz));
    if (!validCells.length) return [];
    this.pushUndoSnapshot();
    const placed = [];
    for (const { gx, gz } of validCells) {
      const it = this.placeItem(type, gx, gz, 0, { recordUndo: false });
      if (it) placed.push(it);
    }
    return placed;
  }

  isWalkableCell(gx, gz) {
    const item = this.getItemAt(gx, gz);
    if (!item) return false;
    return Boolean(ITEM_DEFS[item.type].walkable);
  }

  // Bitmask for road curb auto-connection (connects to roads, plazas, engawa, benches)
  getRoadMask(gx, gz) {
    let mask = 0;
    for (const { dx, dz, bit } of DIRS) {
      const n = this.getItemAt(gx + dx, gz + dz);
      if (n && ITEM_DEFS[n.type].walkable) {
        mask |= bit;
      }
    }
    return mask;
  }

  // Find all walkable cells adjacent to an item's perimeter (prioritizing front-facing cells)
  getAdjacentWalkableCells(item) {
    const def = ITEM_DEFS[item.type];
    const results = [];
    const seen = new Set();

    // Front direction vector based on item.rot (0=+Z, 1=+X, 2=-Z, 3=-X)
    const frontVecs = [
      { dx: 0, dz: 1 },
      { dx: 1, dz: 0 },
      { dx: 0, dz: -1 },
      { dx: -1, dz: 0 },
    ];
    const fv = frontVecs[item.rot % 4];

    for (let z = item.gz; z < item.gz + def.d; z++) {
      for (let x = item.gx; x < item.gx + def.w; x++) {
        for (const { dx, dz } of DIRS) {
          const nx = x + dx;
          const nz = z + dz;
          if (!inBounds(nx, nz, 1, 1)) continue;
          if (nx >= item.gx && nx < item.gx + def.w && nz >= item.gz && nz < item.gz + def.d) continue;
          const key = `${nx},${nz}`;
          if (seen.has(key)) continue;
          if (this.isWalkableCell(nx, nz)) {
            seen.add(key);
            const isFront = dx === fv.dx && dz === fv.dz;
            results.push({ gx: nx, gz: nz, isFront });
          }
        }
      }
    }
    results.sort((a, b) => Number(b.isFront) - Number(a.isFront));
    return results;
  }

  isConnectedToRoad(item) {
    const def = ITEM_DEFS[item.type];
    if (!def.needsRoad) return true;
    return this.getAdjacentWalkableCells(item).length > 0;
  }

  // BFS shortest path between two walkable cells
  findPath(start, goal) {
    if (!start || !goal) return null;
    if (start.gx === goal.gx && start.gz === goal.gz) return [start];

    const queue = [start];
    const parent = new Map();
    const startKey = `${start.gx},${start.gz}`;
    const goalKey = `${goal.gx},${goal.gz}`;
    parent.set(startKey, null);

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const curKey = `${cur.gx},${cur.gz}`;
      if (curKey === goalKey) break;

      for (const { dx, dz } of DIRS) {
        const nx = cur.gx + dx;
        const nz = cur.gz + dz;
        if (!inBounds(nx, nz, 1, 1)) continue;
        const nKey = `${nx},${nz}`;
        if (parent.has(nKey)) continue;
        if (!this.isWalkableCell(nx, nz)) continue;
        parent.set(nKey, cur);
        queue.push({ gx: nx, gz: nz });
      }
    }

    if (!parent.has(goalKey)) return null;

    const path = [];
    let node = goal;
    while (node) {
      path.push(node);
      node = parent.get(`${node.gx},${node.gz}`);
    }
    path.reverse();
    return path;
  }

  // Get all walkable cells reachable from a starting cell
  getReachableWalkableCells(start) {
    if (!start || !this.isWalkableCell(start.gx, start.gz)) return [];
    const visited = new Set([`${start.gx},${start.gz}`]);
    const list = [start];
    let head = 0;
    while (head < list.length) {
      const cur = list[head++];
      for (const { dx, dz } of DIRS) {
        const nx = cur.gx + dx;
        const nz = cur.gz + dz;
        if (!inBounds(nx, nz, 1, 1)) continue;
        const k = `${nx},${nz}`;
        if (visited.has(k) || !this.isWalkableCell(nx, nz)) continue;
        visited.add(k);
        list.push({ gx: nx, gz: nz });
      }
    }
    return list;
  }

  getAllByRole(role) {
    const out = [];
    for (const item of this.items.values()) {
      if (ITEM_DEFS[item.type].role === role) out.push(item);
    }
    return out;
  }

  serialize() {
    return JSON.stringify({
      nextId: this.nextId,
      items: Array.from(this.items.values()),
    });
  }

  deserialize(jsonStr) {
    const data = JSON.parse(jsonStr);
    this.items.clear();
    for (let z = 0; z < GRID_SIZE; z++) {
      this.cells[z].fill(null);
    }
    this.nextId = data.nextId || 1;
    for (const raw of data.items || []) {
      const def = ITEM_DEFS[raw.type];
      if (!def || !inBounds(raw.gx, raw.gz, def.w, def.d)) continue;
      const item = {
        id: raw.id,
        type: raw.type,
        gx: raw.gx,
        gz: raw.gz,
        rot: raw.rot || 0,
        variant: raw.variant ?? 0,
      };
      this.items.set(item.id, item);
      for (let z = item.gz; z < item.gz + def.d; z++) {
        for (let x = item.gx; x < item.gx + def.w; x++) {
          this.cells[z][x] = item.id;
        }
      }
      if (item.id >= this.nextId) this.nextId = item.id + 1;
    }
  }

  saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, this.serialize());
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      this.deserialize(raw);
      return this.items.size > 0;
    } catch {
      return false;
    }
  }

  // Opening example from spec: a short stone road + 1 inhabited timber house + 1 street tree
  loadStarterLayout() {
    this.items.clear();
    for (let z = 0; z < GRID_SIZE; z++) this.cells[z].fill(null);
    this.nextId = 1;
    this.undoStack = [];

    // Short stone alley across center (gx = 9..14, gz = 12)
    for (let gx = 9; gx <= 14; gx++) {
      this.placeItem('road', gx, 12, 0, { recordUndo: false });
    }
    // One inhabited wooden house facing the road (+Z)
    this.placeItem('house', 10, 10, 0, { recordUndo: false, variant: 0 });
    // One warm street tree beside the house
    this.placeItem('tree', 12, 11, 0, { recordUndo: false, variant: 0 });

    this.version++;
  }
}
