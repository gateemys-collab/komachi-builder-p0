import * as THREE from 'three';
import { ITEM_DEFS, gridToWorld } from './constants.js';
import { createResidentMesh } from './architecture.js';

const MAX_RESIDENTS = 18;

export class ResidentSystem {
  constructor(scene, grid, mats) {
    this.scene = scene;
    this.grid = grid;
    this.mats = mats;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.residents = [];
    this.lastGridVersion = -1;
    this.colorCounter = 0;
  }

  syncWithGrid() {
    const homes = this.grid.getAllByRole('home').filter((h) => this.grid.isConnectedToRoad(h));
    const desiredPerHome = 2;
    const targetCount = Math.min(MAX_RESIDENTS, homes.length * desiredPerHome);

    // Remove residents whose home no longer exists or is disconnected
    const validHomeIds = new Set(homes.map((h) => h.id));
    for (let i = this.residents.length - 1; i >= 0; i--) {
      const r = this.residents[i];
      if (!validHomeIds.has(r.homeId)) {
        this.group.remove(r.mesh);
        this.residents.splice(i, 1);
      }
    }

    // Spawn new residents for homes that have fewer than desiredPerHome
    for (const home of homes) {
      if (this.residents.length >= targetCount) break;
      const existing = this.residents.filter((r) => r.homeId === home.id).length;
      for (let k = existing; k < desiredPerHome && this.residents.length < targetCount; k++) {
        this.spawnResident(home);
      }
    }

    // Revalidate paths when town layout changes (moving a shop or building a shortcut reroutes residents!)
    for (const r of this.residents) {
      if (r.state === 'walking') {
        const curCell = r.path[r.pathIndex];
        if (!curCell || !this.grid.isWalkableCell(curCell.gx, curCell.gz)) {
          this.resetResidentToHome(r);
        } else {
          // Force fresh destination choice on next waypoint so moved shops take effect quickly
          r.needsReplan = true;
        }
      }
    }

    this.lastGridVersion = this.grid.version;
  }

  spawnResident(home) {
    const entries = this.grid.getAdjacentWalkableCells(home);
    if (!entries.length) return;
    const entry = entries[0];
    const pos = gridToWorld(entry.gx, entry.gz, 1, 1);

    const mesh = createResidentMesh(this.mats, this.colorCounter++);
    const laneOffset = (Math.random() - 0.5) * 0.42;
    mesh.position.set(pos.x + laneOffset, 0.06, pos.z + laneOffset);
    this.group.add(mesh);

    const resident = {
      homeId: home.id,
      mesh,
      cell: { gx: entry.gx, gz: entry.gz },
      path: [],
      pathIndex: 0,
      speed: 1.05 + Math.random() * 0.25, // ~1.1 m/s calm Japanese neighborhood stroll
      laneX: (Math.random() - 0.5) * 0.36,
      laneZ: (Math.random() - 0.5) * 0.36,
      state: 'idle', // idle | walking | visiting | resting
      timer: 0.4 + Math.random() * 1.4,
      walkPhase: Math.random() * Math.PI * 2,
      targetRole: null,
      carryingBag: false,
      needsReplan: false,
    };
    this.residents.push(resident);
  }

  resetResidentToHome(r) {
    const home = this.grid.getItem(r.homeId);
    if (!home) return;
    const entries = this.grid.getAdjacentWalkableCells(home);
    if (!entries.length) return;
    const e = entries[0];
    const wp = gridToWorld(e.gx, e.gz, 1, 1);
    r.cell = { gx: e.gx, gz: e.gz };
    r.mesh.position.set(wp.x + r.laneX, 0.06, wp.z + r.laneZ);
    r.path = [];
    r.pathIndex = 0;
    r.state = 'idle';
    r.timer = 0.8 + Math.random() * 1.5;
  }

  chooseNextTrip(r) {
    const home = this.grid.getItem(r.homeId);
    if (!home) return;
    const homeEntries = this.grid.getAdjacentWalkableCells(home);
    if (!homeEntries.length) return;

    const currentCell = this.grid.isWalkableCell(r.cell.gx, r.cell.gz)
      ? r.cell
      : homeEntries[0];

    // If carrying bag from a shop, prefer returning home!
    if (r.carryingBag) {
      const pathHome = this.grid.findPath(currentCell, homeEntries[0]);
      if (pathHome && pathHome.length > 1) {
        r.path = pathHome;
        r.pathIndex = 1;
        r.state = 'walking';
        r.targetRole = 'home';
        return;
      }
      r.carryingBag = false;
      r.mesh.userData.bag.visible = false;
    }

    // Gather reachable shops, benches, and plazas
    const shops = this.grid.getAllByRole('shop').filter((s) => this.grid.isConnectedToRoad(s));
    const benches = this.grid.getAllByRole('rest');
    const plazas = this.grid.getAllByRole('plaza');

    const candidates = [];

    // High affinity for visiting connected shops (bakery / stationery / teahouse / bookstore / post_office)
    for (const shop of shops) {
      const entries = this.grid.getAdjacentWalkableCells(shop);
      if (!entries.length) continue;
      const p = this.grid.findPath(currentCell, entries[0]);
      if (p && p.length > 1) {
        candidates.push({ weight: 5.0, path: p, role: 'shop', targetType: shop.type });
      }
    }

    // Affinity for benches (stopping to rest)
    for (const bench of benches) {
      const p = this.grid.findPath(currentCell, { gx: bench.gx, gz: bench.gz });
      if (p && p.length > 1) {
        candidates.push({ weight: 3.0, path: p, role: 'rest', targetType: 'bench' });
      }
    }

    // Affinity for plazas (lingering in town squares)
    if (plazas.length) {
      const samplePlaza = plazas[Math.floor(Math.random() * plazas.length)];
      const p = this.grid.findPath(currentCell, { gx: samplePlaza.gx, gz: samplePlaza.gz });
      if (p && p.length > 1) {
        candidates.push({ weight: 2.2, path: p, role: 'plaza', targetType: 'plaza' });
      }
    }

    // Fallback: stroll along reachable roads/engawa
    if (!candidates.length || Math.random() < 0.22) {
      const reachable = this.grid.getReachableWalkableCells(currentCell);
      if (reachable.length > 1) {
        const dest = reachable[Math.floor(Math.random() * reachable.length)];
        const p = this.grid.findPath(currentCell, dest);
        if (p && p.length > 1) {
          candidates.push({ weight: 1.5, path: p, role: 'stroll', targetType: null });
        }
      }
    }

    if (!candidates.length) {
      r.state = 'idle';
      r.timer = 1.5 + Math.random() * 2.0;
      return;
    }

    const totalW = candidates.reduce((acc, c) => acc + c.weight, 0);
    let pick = Math.random() * totalW;
    let chosen = candidates[0];
    for (const c of candidates) {
      pick -= c.weight;
      if (pick <= 0) {
        chosen = c;
        break;
      }
    }

    r.path = chosen.path;
    r.pathIndex = 1;
    r.state = 'walking';
    r.targetRole = chosen.role;
    r.targetType = chosen.targetType || null;
    r.needsReplan = false;
  }

  update(dt) {
    if (this.grid.version !== this.lastGridVersion) {
      this.syncWithGrid();
    }

    const stepDt = Math.min(dt, 0.08);

    for (const r of this.residents) {
      const { bodyGroup, leftLeg, rightLeg, leftArm, rightArm, bag } = r.mesh.userData;

      if (r.bubbleTimer > 0) {
        r.bubbleTimer -= stepDt;
        if (r.bubbleTimer <= 0) r.bubbleText = null;
      }

      if (r.state === 'walking') {
        const targetCell = r.path[r.pathIndex];
        if (!targetCell) {
          this.arriveAtDestination(r);
          continue;
        }
        const wp = gridToWorld(targetCell.gx, targetCell.gz, 1, 1);
        const tx = wp.x + r.laneX;
        const tz = wp.z + r.laneZ;
        const dx = tx - r.mesh.position.x;
        const dz = tz - r.mesh.position.z;
        const dist = Math.hypot(dx, dz);

        const moveDist = r.speed * stepDt;
        if (dist <= moveDist + 0.02) {
          r.mesh.position.x = tx;
          r.mesh.position.z = tz;
          r.cell = { gx: targetCell.gx, gz: targetCell.gz };
          r.pathIndex++;

          if (r.needsReplan && r.pathIndex < r.path.length) {
            r.needsReplan = false;
            this.chooseNextTrip(r);
          } else if (r.pathIndex >= r.path.length) {
            this.arriveAtDestination(r);
          }
        } else {
          const nx = dx / dist;
          const nz = dz / dist;
          r.mesh.position.x += nx * moveDist;
          r.mesh.position.z += nz * moveDist;

          // Smooth heading interpolation
          const targetRot = Math.atan2(nx, nz);
          let diff = targetRot - r.mesh.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          r.mesh.rotation.y += diff * Math.min(1, stepDt * 12);

          // Graceful kimono step stride physically matched to distance traveled
          r.walkPhase += (moveDist / 0.34) * Math.PI;
          const swing = Math.sin(r.walkPhase) * 0.42;
          leftLeg.rotation.x = swing;
          rightLeg.rotation.x = -swing;
          leftArm.rotation.x = -swing * 0.45;
          rightArm.rotation.x = r.carryingBag ? -0.15 : swing * 0.45;
          bodyGroup.position.y = Math.abs(Math.cos(r.walkPhase)) * 0.026;
        }
      } else {
        leftLeg.rotation.x *= 0.82;
        rightLeg.rotation.x *= 0.82;
        leftArm.rotation.x *= 0.82;
        rightArm.rotation.x *= 0.82;
        bodyGroup.position.y *= 0.82;
        bag.visible = r.carryingBag;

        r.timer -= stepDt;
        if (r.timer <= 0) {
          this.chooseNextTrip(r);
        }
      }
    }
  }

  maybeTriggerBubble(r, text) {
    if (!text) return;
    // Keep at most 2 quiet bubbles visible at once so the scene never gets noisy
    const activeCount = this.residents.filter((x) => x.bubbleTimer > 0).length;
    if (activeCount >= 2 || Math.random() > 0.55) return;
    r.bubbleText = text;
    r.bubbleTimer = 2.8;
  }

  arriveAtDestination(r) {
    const { bag } = r.mesh.userData;
    if (r.targetRole === 'shop') {
      r.state = 'visiting';
      r.carryingBag = true;
      bag.visible = true;
      r.timer = 2.0 + Math.random() * 2.0;
      const def = r.targetType ? ITEM_DEFS[r.targetType] : null;
      this.maybeTriggerBubble(r, def?.bubbleText || '逛逛街坊小店');
    } else if (r.targetRole === 'rest' || r.targetRole === 'plaza') {
      r.state = 'resting';
      r.timer = 2.5 + Math.random() * 3.0;
      this.maybeTriggerBubble(r, r.targetRole === 'rest' ? '坐下吹会儿风' : '小广场真清净');
    } else if (r.targetRole === 'home') {
      r.state = 'idle';
      r.carryingBag = false;
      bag.visible = false;
      r.timer = 1.6 + Math.random() * 2.2;
    } else {
      r.state = 'idle';
      r.timer = 1.0 + Math.random() * 1.6;
    }
  }

  getActiveBubbles() {
    return this.residents.filter((r) => r.bubbleTimer > 0 && r.bubbleText);
  }

  getCount() {
    return this.residents.length;
  }
}
