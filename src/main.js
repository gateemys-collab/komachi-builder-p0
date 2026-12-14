import * as THREE from 'three';
import {
  BOARD_EXTENT,
  CELL_SIZE,
  DOCK_CATEGORIES,
  GRID_SIZE,
  HALF_BOARD,
  ITEM_DEFS,
  TIME_PRESETS,
  getItemsByCategory,
  gridToWorld,
  inBounds,
  worldToGrid,
} from './constants.js';
import { createEnvironmentMap, createMaterialLibrary } from './materials.js';
import { applyGhostMaterial, createItemMesh } from './architecture.js';
import { TownGrid } from './grid.js';
import { ResidentSystem } from './residents.js';
import { IsometricCameraController } from './camera.js';
import { TactileAudio } from './audio.js';
import { RESIDENT_WISHES, STREET_COMBOS, TownJournal } from './combos.js';

// Crisp minimal architectural SVG emblems for all 20 Japanese items
const DOCK_ICONS = {
  road: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M5 21l11-7 11 7-11 7-11-7z" fill="currentColor" fill-opacity=".14"/><path d="M11 17.5l5 3 5-3M16 14v14"/></svg>`,
  plaza: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="6" y="8" width="20" height="16" rx="1.5" fill="currentColor" fill-opacity=".1"/><path d="M16 8v16M6 16h20"/></svg>`,
  engawa: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 13l13-5 13 5"/><path d="M6 13v12M16 10v15M26 13v12"/><path d="M4 25h24"/></svg>`,
  stepping_stone: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><ellipse cx="10" cy="21" rx="3.5" ry="2.2" fill="currentColor" fill-opacity=".16"/><ellipse cx="16" cy="15.5" rx="4" ry="2.5" fill="currentColor" fill-opacity=".16"/><ellipse cx="22" cy="10" rx="3.5" ry="2.2" fill="currentColor" fill-opacity=".16"/></svg>`,
  house: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 15l12-8 12 8"/><path d="M7 14v12h18V14"/><path d="M12 26v-6h4v6M19 17h3v3h-3z"/></svg>`,
  corner_house: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M5 13l11-6 11 6-11 5-11-5z"/><path d="M7 14v11l9 4 9-4V14"/><path d="M16 18v11"/></svg>`,
  courtyard_house: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 12l10-5 10 5"/><path d="M6 12v13h7v-6h11v6h2V12"/><circle cx="20" cy="22" r="2.2" fill="currentColor" fill-opacity=".2"/></svg>`,
  bakery: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 13l12-7 12 7"/><path d="M6 13v13h20V13"/><path d="M6 17h20"/><path d="M10 17v3M14 17v3M18 17v3M22 17v3"/><path d="M11 23c1-2 4-2 5 0"/></svg>`,
  stationery: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M5 13l11-7 11 7"/><path d="M7 13v13h18V13"/><path d="M11 18h10M11 22h6"/><path d="M20 7v4"/></svg>`,
  teahouse: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 13l12-6 12 6"/><path d="M7 13v12h18V13"/><path d="M12 20h8a3 3 0 01-8 0z" fill="currentColor" fill-opacity=".14"/><path d="M14 16v1.5M18 16v1.5"/></svg>`,
  bookstore: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M5 12l11-6 11 6"/><path d="M7 12v14h18V12"/><path d="M11 17v6M14.5 17v6M18 17v6M21.5 17v6"/></svg>`,
  post_office: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l11-6 11 6"/><path d="M7 13v13h18V13"/><path d="M12 17h8M12 20h8M16 20v4"/></svg>`,
  sento: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12V5h3v9"/><path d="M4 15c4-4 14-4 18 0"/><path d="M6 15v11h16V15"/><path d="M11 21c1-1.5 2-1.5 3 0s2 1.5 3 0"/></svg>`,
  izakaya: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l24-3"/><path d="M6 13v13h20V11"/><rect x="8.5" y="15" width="3.5" height="5" rx="1.5" fill="currentColor" fill-opacity=".2"/><path d="M15 16h8M15 20h8"/></svg>`,
  shrine: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14c4-5 20-5 24 0"/><path d="M12 9l-2-3M20 9l2-3"/><path d="M8 14v12M24 14v12M6 26h20M13 26v-6h6v6"/></svg>`,
  tree: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="16" cy="13" r="6.5" fill="currentColor" fill-opacity=".14"/><path d="M16 17v9M16 20l-3-2M12 26h8"/></svg>`,
  maple: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 6l2.5 5 5-1-3 4.5 3.5 3.5-5.5-.5-2.5 3-2.5-3-5.5.5 3.5-3.5-3-4.5 5 1L16 6z" fill="currentColor" fill-opacity=".18"/><path d="M16 20v7"/></svg>`,
  bamboo: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 26V8M18 26V6M23 26V11"/><path d="M12 13l-4-2M18 11l4-2M18 17l-3-1.5"/></svg>`,
  bench: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 14h20M6 19h20M9 14v10M23 14v10"/></svg>`,
  lantern: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10 12l6-4 6 4H10z"/><rect x="12.5" y="12" width="7" height="5" fill="currentColor" fill-opacity=".16"/><path d="M16 17v8M11 25h10"/></svg>`,
  shrine_gate: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 10h22M7 14h18M11 10v16M21 10v16M16 10v4"/></svg>`,
  postbox: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="11" y="9" width="10" height="11" rx="3" fill="currentColor" fill-opacity=".15"/><path d="M13 13h6M16 20v6M12 26h8"/></svg>`,
  well: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 12l9-5 9 5"/><path d="M10 11v7M22 11v7"/><ellipse cx="16" cy="20" rx="6" ry="2.5" fill="currentColor" fill-opacity=".14"/><path d="M10 20v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4"/></svg>`,
};

class KomachiApp {
  constructor() {
    this.canvas = document.getElementById('game');
    this.worldBadgesEl = document.getElementById('worldBadges');
    this.worldBubblesEl = document.getElementById('worldBubbles');
    this.statResidentsEl = document.getElementById('statResidents');
    this.statShopsEl = document.getElementById('statShops');
    this.statCombosEl = document.getElementById('statCombos');
    this.journalBtn = document.getElementById('journalBtn');
    this.journalPopover = document.getElementById('journalPopover');
    this.journalCloseBtn = document.getElementById('journalCloseBtn');
    this.journalBody = document.getElementById('journalBody');
    this.speedBtn = document.getElementById('speedBtn');
    this.speedLabel = document.getElementById('speedLabel');
    this.timeBtn = document.getElementById('timeBtn');
    this.timeIcon = document.getElementById('timeIcon');
    this.timeLabel = document.getElementById('timeLabel');
    this.zoomBtn = document.getElementById('zoomBtn');
    this.zoomLabel = document.getElementById('zoomLabel');
    this.undoBtn = document.getElementById('undoBtn');
    this.menuBtn = document.getElementById('menuBtn');
    this.menuPopover = document.getElementById('menuPopover');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.soundState = document.getElementById('soundState');
    this.resetTownBtn = document.getElementById('resetTownBtn');
    this.onboardHint = document.getElementById('onboardHint');
    this.toastEl = document.getElementById('toast');
    this.contextBar = document.getElementById('contextBar');
    this.contextTitle = document.getElementById('contextTitle');
    this.contextActions = document.getElementById('contextActions');
    this.dockCatsEl = document.getElementById('dockCats');
    this.dockItemsEl = document.getElementById('dockItems');

    this.audio = new TactileAudio();
    this.grid = new TownGrid();
    this.journal = new TownJournal();
    this.activeCategory = 'building';
    this.journalTab = 'wishes';
    this.simSpeed = 1;

    // Renderer setup (PBR ACESFilmic + soft shadows + DPR cap)
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PRESETS.day.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Scene & lighting
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(TIME_PRESETS.day.bg);
    this.scene.fog = new THREE.FogExp2(TIME_PRESETS.day.fog, 0.0085);
    this.scene.environment = createEnvironmentMap(this.renderer);

    this.mats = createMaterialLibrary();

    // Camera
    this.camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 160);
    this.camCtrl = new IsometricCameraController(this.camera, this.canvas);

    this.setupLights();
    this.setupBoard();

    // Scene groups
    this.itemMeshes = new Map(); // id -> THREE.Group
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.ghostGroup = new THREE.Group();
    this.scene.add(this.ghostGroup);

    this.paintPreviewGroup = new THREE.Group();
    this.scene.add(this.paintPreviewGroup);

    this.selectionRing = this.createFootprintRing(0x3d5a6c);
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.ghostFootprintRing = this.createFootprintRing(0x4a6b52);
    this.ghostFootprintRing.visible = false;
    this.scene.add(this.ghostFootprintRing);

    this.residents = new ResidentSystem(this.scene, this.grid, this.mats);

    // State
    this.timeMode = 'day'; // 'day' | 'dusk'
    this.timeBlend = 0; // 0 = day, 1 = dusk
    this.activeTool = null; // item type id when placing
    this.ghostState = null; // { type, gx, gz, rot, valid, movingId? }
    this.selectedId = null;
    this.hasPlacedOnce = false;
    this.toastTimer = null;

    // Input / gesture state
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointers = new Map();
    this.gesture = null; // { mode, startX, startY, lastX, lastY, moved, paintCells, lastCellKey, pinchDist, pinchMid }

    // Load saved town or starter neighborhood
    const loaded = this.grid.loadFromStorage();
    if (!loaded) {
      this.grid.loadStarterLayout();
    } else {
      this.hasPlacedOnce = true;
      this.onboardHint.classList.add('hidden');
    }

    this.rebuildAllMeshes();
    this.residents.syncWithGrid();
    this.buildDockUI();
    this.bindEvents();
    this.updateStatsAndBadges();
    this.updateUndoButton();
    this.updateZoomLabel();

    this.clock = new THREE.Clock();
    this.animate();
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(
      TIME_PRESETS.day.hemiSky,
      TIME_PRESETS.day.hemiGround,
      TIME_PRESETS.day.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(TIME_PRESETS.day.sunColor, TIME_PRESETS.day.sunIntensity);
    this.sunLight.position.set(...TIME_PRESETS.day.sunPos);
    this.sunLight.castShadow = true;
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    const mapSize = isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(mapSize, mapSize);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 90;
    const d = HALF_BOARD + 4;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(TIME_PRESETS.day.fillColor, TIME_PRESETS.day.fillIntensity);
    this.fillLight.position.set(-18, 16, -20);
    this.scene.add(this.fillLight);
  }

  setupBoard() {
    // Serene sunlit Japanese moss-meadow 24x24 buildable plot
    const groundGeo = new THREE.PlaneGeometry(BOARD_EXTENT, BOARD_EXTENT);
    groundGeo.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(groundGeo, this.mats.ground);
    ground.position.set(0, 0, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Subtle crisp pale-ivory boundary framing the buildable 24x24 town plot
    const borderPts = [
      new THREE.Vector3(-HALF_BOARD, 0.025, -HALF_BOARD),
      new THREE.Vector3(HALF_BOARD, 0.025, -HALF_BOARD),
      new THREE.Vector3(HALF_BOARD, 0.025, HALF_BOARD),
      new THREE.Vector3(-HALF_BOARD, 0.025, HALF_BOARD),
      new THREE.Vector3(-HALF_BOARD, 0.025, -HALF_BOARD),
    ];
    const borderLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(borderPts),
      new THREE.LineBasicMaterial({ color: 0xf4efe2, transparent: true, opacity: 0.72 })
    );
    this.scene.add(borderLine);

    // Surrounding outer countryside meadow
    const skirtGeo = new THREE.PlaneGeometry(180, 180);
    skirtGeo.rotateX(-Math.PI / 2);
    const skirt = new THREE.Mesh(skirtGeo, this.mats.outerMeadow);
    skirt.position.y = -0.04;
    skirt.receiveShadow = true;
    this.scene.add(skirt);

    // Tranquil stepped stone-banked Japanese canal along the far (-Z and -X) outer edge
    const canalSegments = [
      { x: -12, z: -HALF_BOARD - 3.6, w: 18, d: 3.0 },
      { x: 4, z: -HALF_BOARD - 5.0, w: 16, d: 3.0 },
      { x: 18, z: -HALF_BOARD - 3.6, w: 14, d: 3.0 },
      { x: -HALF_BOARD - 3.6, z: -12, w: 3.0, d: 18 },
      { x: -HALF_BOARD - 5.0, z: 4, w: 3.0, d: 16 },
    ];
    for (const seg of canalSegments) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.55, 0.14, seg.d + 0.55), this.mats.canalBank);
      bank.position.set(seg.x, -0.02, seg.z);
      bank.receiveShadow = true;
      this.scene.add(bank);

      const water = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.09, seg.d), this.mats.canalWater);
      water.position.set(seg.x, 0.015, seg.z);
      this.scene.add(water);
    }

    // Scattered natural trees outside the buildable boundary for depth & atmosphere
    const outerTrees = [
      [-HALF_BOARD - 2.4, -HALF_BOARD - 1.2, 0],
      [-HALF_BOARD + 5.5, -HALF_BOARD - 7.8, 1],
      [-HALF_BOARD + 17.0, -HALF_BOARD - 7.6, 2],
      [HALF_BOARD + 3.2, -HALF_BOARD + 4.0, 0],
      [HALF_BOARD + 5.4, -HALF_BOARD + 14.0, 1],
      [HALF_BOARD + 2.8, HALF_BOARD - 5.0, 2],
      [-HALF_BOARD - 7.6, 8.5, 0],
      [-HALF_BOARD - 2.6, HALF_BOARD + 3.0, 1],
      [8.0, HALF_BOARD + 3.4, 2],
      [-6.0, HALF_BOARD + 4.8, 0],
    ];
    for (const [tx, tz, v] of outerTrees) {
      const tMesh = createItemMesh('tree', this.mats, { variant: v });
      tMesh.position.set(tx, -0.02, tz);
      tMesh.scale.setScalar(0.95 + (v % 2) * 0.15);
      this.scene.add(tMesh);
    }

    // Airy pale-ivory corner crosshair ticks (+) at grid intersections — ONLY visible during build/road mode
    const tickVerts = [];
    const arm = 0.13;
    const y = 0.022;
    for (let i = 0; i <= GRID_SIZE; i++) {
      const gx = -HALF_BOARD + i * CELL_SIZE;
      for (let j = 0; j <= GRID_SIZE; j++) {
        const gz = -HALF_BOARD + j * CELL_SIZE;
        tickVerts.push(gx - arm, y, gz, gx + arm, y, gz);
        tickVerts.push(gx, y, gz - arm, gx, y, gz + arm);
      }
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickVerts, 3));
    this.subtleGrid = new THREE.LineSegments(
      tickGeo,
      new THREE.LineBasicMaterial({ color: 0xf7f4e8, transparent: true, opacity: 0.42 })
    );
    this.subtleGrid.visible = false;
    this.scene.add(this.subtleGrid);
  }

  createFootprintRing(colorHex) {
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.06, 1));
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
    const ring = new THREE.LineSegments(geo, mat);
    ring.position.y = 0.06;
    return ring;
  }

  // Rebuild all 3D meshes from grid (fast enough for P0 ~24x24 town)
  rebuildAllMeshes() {
    while (this.worldGroup.children.length) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.itemMeshes.clear();

    for (const item of this.grid.items.values()) {
      const def = ITEM_DEFS[item.type];
      const mask = item.type === 'road' ? this.grid.getRoadMask(item.gx, item.gz) : 0;
      const mesh = createItemMesh(item.type, this.mats, { mask, variant: item.variant });
      const wp = gridToWorld(item.gx, item.gz, def.w, def.d);
      mesh.position.set(wp.x, 0, wp.z);
      mesh.rotation.y = item.rot * (Math.PI * 0.5);
      mesh.userData.itemId = item.id;

      // If this item is currently being moved, hide its original mesh until placed/canceled
      if (this.ghostState && this.ghostState.movingId === item.id) {
        mesh.visible = false;
      }

      this.worldGroup.add(mesh);
      this.itemMeshes.set(item.id, mesh);
    }

    this.updateSelectionVisual();
    this.updateStatsAndBadges();
    this.updateUndoButton();
  }

  buildDockUI() {
    this.dockCatsEl.innerHTML = '';
    for (const cat of DOCK_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dock-cat ${cat.id === this.activeCategory ? 'active' : ''}`;
      btn.dataset.cat = cat.id;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.activeCategory = cat.id;
        this.renderDockItems();
      });
      this.dockCatsEl.appendChild(btn);
    }
    this.renderDockItems();
  }

  renderDockItems() {
    this.dockCatsEl.querySelectorAll('.dock-cat').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === this.activeCategory);
    });

    this.dockItemsEl.innerHTML = '';
    const items = getItemsByCategory(this.activeCategory);
    for (const def of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-item';
      btn.dataset.tool = def.id;
      btn.setAttribute('aria-label', def.name);
      btn.innerHTML = `${DOCK_ICONS[def.id] || ''}<span>${def.shortName}</span>`;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playClick();
        this.selectTool(def.id);
      });
      this.dockItemsEl.appendChild(btn);
    }
    this.syncDockActiveUI();
  }

  syncDockActiveUI() {
    const buttons = this.dockItemsEl.querySelectorAll('.dock-item');
    buttons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === this.activeTool);
    });
  }

  selectTool(toolId) {
    this.closeMenu();
    if (this.activeTool === toolId && !this.ghostState?.movingId) {
      this.cancelActiveMode();
      return;
    }

    this.clearSelection();
    this.clearGhost();
    this.clearPaintPreview();
    this.activeTool = toolId;
    this.syncDockActiveUI();

    const def = ITEM_DEFS[toolId];
    this.subtleGrid.visible = true;

    if (def.dragPaint) {
      this.showPaintContextBar(def, 0);
    } else {
      // Spawn semi-transparent ghost preview near camera center
      const center = worldToGrid(this.camCtrl.target.x, this.camCtrl.target.z);
      const gx = THREE.MathUtils.clamp(center.gx - Math.floor(def.w / 2), 0, GRID_SIZE - def.w);
      const gz = THREE.MathUtils.clamp(center.gz - Math.floor(def.d / 2), 0, GRID_SIZE - def.d);
      this.startGhost(toolId, gx, gz, 0, null);
    }
  }

  showPaintContextBar(def, count) {
    const title = count > 0
      ? `铺${def.name} · ${count} 格 · 松手铺设`
      : `铺${def.name} · 拖动连续铺设`;
    this.showContextBar(title, [
      { label: `结束铺${def.id === 'road' ? '路' : '设'}`, cls: 'primary', onClick: () => this.cancelActiveMode() },
    ]);
  }

  startGhost(type, gx, gz, rot = 0, movingId = null) {
    this.clearGhost();
    const def = ITEM_DEFS[type];
    const mesh = createItemMesh(type, this.mats, { mask: 0, variant: 0 });
    this.ghostGroup.add(mesh);

    this.ghostState = { type, gx, gz, rot, valid: false, movingId, mesh };
    if (movingId !== null) {
      const orig = this.itemMeshes.get(movingId);
      if (orig) orig.visible = false;
    }
    this.subtleGrid.visible = true;
    this.updateGhostTransform();
    this.renderGhostContextBar();
  }

  updateGhostTransform() {
    if (!this.ghostState) return;
    const { type, gx, gz, rot, movingId, mesh } = this.ghostState;
    const def = ITEM_DEFS[type];
    const valid = this.grid.canPlace(type, gx, gz, movingId);
    this.ghostState.valid = valid;

    const wp = gridToWorld(gx, gz, def.w, def.d);
    mesh.position.set(wp.x, 0.04, wp.z);
    mesh.rotation.y = rot * (Math.PI * 0.5);
    applyGhostMaterial(mesh, valid, this.mats);

    this.ghostFootprintRing.visible = true;
    this.ghostFootprintRing.scale.set(def.w * CELL_SIZE, 1, def.d * CELL_SIZE);
    this.ghostFootprintRing.position.set(wp.x, 0.06, wp.z);
    this.ghostFootprintRing.material.color.setHex(valid ? 0x4a6b52 : 0xb54c3e);

    const confirmBtn = this.contextActions.querySelector('[data-action="confirm"]');
    if (confirmBtn) confirmBtn.disabled = !valid;
  }

  renderGhostContextBar() {
    if (!this.ghostState) return;
    const def = ITEM_DEFS[this.ghostState.type];
    const actions = [];
    if (def.rotatable) {
      actions.push({
        label: '↻ 旋转',
        onClick: () => {
          this.audio.playClick();
          this.ghostState.rot = (this.ghostState.rot + 1) % 4;
          this.updateGhostTransform();
        },
      });
    }
    actions.push({
      label: this.ghostState.movingId ? '✓ 落位' : '✓ 确认',
      cls: 'primary',
      actionId: 'confirm',
      disabled: !this.ghostState.valid,
      onClick: () => this.confirmGhost(),
    });
    actions.push({
      label: '取消',
      onClick: () => this.cancelActiveMode(),
    });
    this.showContextBar(this.ghostState.movingId ? `搬移 · ${def.name}` : def.name, actions);
  }

  confirmGhost() {
    if (!this.ghostState || !this.ghostState.valid) return;
    const { type, gx, gz, rot, movingId } = this.ghostState;
    const def = ITEM_DEFS[type];

    if (movingId !== null) {
      this.grid.moveItem(movingId, gx, gz, rot);
      this.audio.playWoodPlace();
      this.grid.saveToStorage();
      this.clearGhost();
      this.activeTool = null;
      this.syncDockActiveUI();
      this.subtleGrid.visible = false;
      this.hideContextBar();
      this.rebuildAllMeshes();
      this.selectExisting(movingId);
      this.showToast(`已搬移${def.name}`);
      return;
    }

    const placed = this.grid.placeItem(type, gx, gz, rot);
    if (placed) {
      this.markFirstPlacement();
      this.audio.playWoodPlace();
      this.grid.saveToStorage();
      this.rebuildAllMeshes();

      // Non-blocking warning if building isn't adjacent to a road yet
      if (def.needsRoad && !this.grid.isConnectedToRoad(placed)) {
        this.showToast(`${def.name}尚未接通石板路，铺路即可迎来居民`);
      }

      // Keep tool ready for next placement by nudging ghost one slot aside if possible
      const nextGx = inBounds(gx + def.w, gz, def.w, def.d) ? gx + def.w : gx;
      this.ghostState.gx = nextGx;
      this.updateGhostTransform();
    }
  }

  clearGhost() {
    if (this.ghostState && this.ghostState.movingId !== null) {
      const orig = this.itemMeshes.get(this.ghostState.movingId);
      if (orig) orig.visible = true;
    }
    while (this.ghostGroup.children.length) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }
    this.ghostFootprintRing.visible = false;
    this.ghostState = null;
  }

  clearPaintPreview() {
    while (this.paintPreviewGroup.children.length) {
      this.paintPreviewGroup.remove(this.paintPreviewGroup.children[0]);
    }
  }

  updatePaintPreview(type, cells) {
    this.clearPaintPreview();
    let validCount = 0;

    for (let i = 0; i < cells.length; i++) {
      const { gx, gz } = cells[i];
      const valid = this.grid.canPlace(type, gx, gz);
      if (valid) validCount++;

      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(CELL_SIZE * 0.96, CELL_SIZE * 0.96),
        valid ? this.mats.roadRibbonValid : this.mats.roadRibbonInvalid
      );
      tile.rotation.x = -Math.PI / 2;
      const wp = gridToWorld(gx, gz, 1, 1);
      tile.position.set(wp.x, 0.055, wp.z);
      this.paintPreviewGroup.add(tile);
    }

    // Warm-ivory circular handle ring at the active drag endpoint (matching reference UX)
    if (cells.length > 0) {
      const last = cells[cells.length - 1];
      const wp = gridToWorld(last.gx, last.gz, 1, 1);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.44, 28),
        this.mats.handleRingOuter
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.set(wp.x, 0.075, wp.z);
      this.paintPreviewGroup.add(outerRing);

      const innerDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 24),
        this.mats.handleRingInner
      );
      innerDisc.rotation.x = -Math.PI / 2;
      innerDisc.position.set(wp.x, 0.07, wp.z);
      this.paintPreviewGroup.add(innerDisc);
    }

    const def = ITEM_DEFS[type];
    if (def) this.showPaintContextBar(def, validCount);
  }

  selectExisting(id) {
    this.cancelActiveMode();
    const item = this.grid.getItem(id);
    if (!item) return;
    this.selectedId = id;
    this.updateSelectionVisual();

    const def = ITEM_DEFS[item.type];
    const actions = [];
    if (def.rotatable) {
      actions.push({
        label: '↻ 旋转',
        onClick: () => {
          this.audio.playClick();
          this.grid.rotateItem(id, 1);
          this.grid.saveToStorage();
          this.rebuildAllMeshes();
        },
      });
    }
    actions.push({
      label: '搬移',
      onClick: () => {
        this.audio.playClick();
        const cur = this.grid.getItem(id);
        if (!cur) return;
        this.selectedId = null;
        this.selectionRing.visible = false;
        this.startGhost(cur.type, cur.gx, cur.gz, cur.rot, cur.id);
      },
    });
    actions.push({
      label: '拆除',
      cls: 'danger',
      onClick: () => {
        this.audio.playUndo();
        this.grid.removeItem(id);
        this.grid.saveToStorage();
        this.clearSelection();
        this.rebuildAllMeshes();
      },
    });
    this.showContextBar(def.name, actions);
  }

  clearSelection() {
    this.selectedId = null;
    this.selectionRing.visible = false;
    if (!this.activeTool && !this.ghostState) {
      this.hideContextBar();
    }
  }

  updateSelectionVisual() {
    if (this.selectedId === null) {
      this.selectionRing.visible = false;
      return;
    }
    const item = this.grid.getItem(this.selectedId);
    if (!item) {
      this.selectedId = null;
      this.selectionRing.visible = false;
      return;
    }
    const def = ITEM_DEFS[item.type];
    const wp = gridToWorld(item.gx, item.gz, def.w, def.d);
    this.selectionRing.visible = true;
    this.selectionRing.scale.set(def.w * CELL_SIZE + 0.08, 1, def.d * CELL_SIZE + 0.08);
    this.selectionRing.position.set(wp.x, 0.07, wp.z);
  }

  cancelActiveMode() {
    this.clearGhost();
    this.clearPaintPreview();
    this.activeTool = null;
    this.selectedId = null;
    this.selectionRing.visible = false;
    this.subtleGrid.visible = false;
    this.syncDockActiveUI();
    this.hideContextBar();
  }

  showContextBar(title, actions) {
    this.contextTitle.textContent = title;
    this.contextActions.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctx-btn ${act.cls || ''}`.trim();
      btn.textContent = act.label;
      if (act.actionId) btn.dataset.action = act.actionId;
      if (act.disabled) btn.disabled = true;
      if (act.onClick) btn.addEventListener('click', act.onClick);
      this.contextActions.appendChild(btn);
    }
    this.contextBar.hidden = false;
  }

  hideContextBar() {
    this.contextBar.hidden = true;
  }

  markFirstPlacement() {
    if (!this.hasPlacedOnce) {
      this.hasPlacedOnce = true;
      this.onboardHint.classList.add('hidden');
    }
  }

  showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 2600);
  }

  updateUndoButton() {
    this.undoBtn.disabled = !this.grid.canUndo();
  }

  updateZoomLabel() {
    this.zoomLabel.textContent = this.camCtrl.isNearZoom() ? '拉远' : '拉近';
  }

  closeMenu() {
    this.menuPopover.hidden = true;
    this.journalPopover.hidden = true;
  }

  renderJournal() {
    this.journalPopover.querySelectorAll('.j-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.jtab === this.journalTab);
    });
    this.journalBody.innerHTML = '';

    if (this.journalTab === 'wishes') {
      for (const w of RESIDENT_WISHES) {
        const done = this.journal.completedWishes.has(w.id);
        const card = document.createElement('div');
        card.className = `j-card ${done ? 'done' : ''}`;
        card.innerHTML = `
          <div class="j-card-top">
            <span class="j-card-title">${w.author}</span>
            <span class="j-badge">${done ? '已达成' : '心愿中'}</span>
          </div>
          <div class="j-card-desc">${w.text}</div>
        `;
        this.journalBody.appendChild(card);
      }
    } else {
      for (const c of STREET_COMBOS) {
        const found = this.journal.discoveredCombos.has(c.id);
        const card = document.createElement('div');
        card.className = `j-card ${found ? 'done' : ''}`;
        card.innerHTML = `
          <div class="j-card-top">
            <span class="j-card-title">${found ? c.name : '未发现街景'}</span>
            <span class="j-badge">${found ? '已收录' : '探索中'}</span>
          </div>
          <div class="j-card-desc">${c.hint}</div>
        `;
        this.journalBody.appendChild(card);
      }
    }
  }

  // Raycast pointer client coords onto y=0 ground plane
  screenToGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      return hit;
    }
    return null;
  }

  // Trace continuous orthogonal grid path between two cells (supports smooth turns & backtracking!)
  appendOrthogonalPath(list, seen, fromCell, toCell) {
    let { gx, gz } = fromCell;
    while (gx !== toCell.gx || gz !== toCell.gz) {
      if (Math.abs(toCell.gx - gx) >= Math.abs(toCell.gz - gz)) {
        gx += Math.sign(toCell.gx - gx);
      } else {
        gz += Math.sign(toCell.gz - gz);
      }
      if (!inBounds(gx, gz, 1, 1)) break;
      const key = `${gx},${gz}`;
      // If dragging directly back onto the previous cell, trim the tail cleanly
      if (list.length >= 2) {
        const prev = list[list.length - 2];
        if (prev.gx === gx && prev.gz === gz) {
          const popped = list.pop();
          seen.delete(`${popped.gx},${popped.gz}`);
          continue;
        }
      }
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ gx, gz });
      }
    }
  }

  bindEvents() {
    // Top bar controls
    this.journalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playClick();
      const willOpen = this.journalPopover.hidden;
      this.closeMenu();
      if (willOpen) {
        this.renderJournal();
        this.journalPopover.hidden = false;
      }
    });

    this.journalCloseBtn.addEventListener('click', () => {
      this.audio.playClick();
      this.journalPopover.hidden = true;
    });

    this.journalPopover.querySelectorAll('.j-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        this.audio.playClick();
        this.journalTab = tab.dataset.jtab;
        this.renderJournal();
      });
    });

    this.speedBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.simSpeed = this.simSpeed === 1 ? 2 : 1;
      this.speedLabel.textContent = `${this.simSpeed}×`;
    });

    this.timeBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.timeMode = this.timeMode === 'day' ? 'dusk' : 'day';
      document.body.dataset.time = this.timeMode;
      this.timeIcon.textContent = this.timeMode === 'day' ? '☀' : '🌆';
      this.timeLabel.textContent = this.timeMode === 'day' ? '晴昼' : '黄昏';
    });

    this.zoomBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playClick();
      this.camCtrl.toggleZoomPreset();
      this.updateZoomLabel();
    });

    this.undoBtn.addEventListener('click', () => {
      this.audio.unlock();
      if (this.grid.undo()) {
        this.audio.playUndo();
        this.grid.saveToStorage();
        this.clearSelection();
        this.rebuildAllMeshes();
        this.showToast('已撤销上一步');
      }
    });

    this.menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playClick();
      const willOpen = this.menuPopover.hidden;
      this.closeMenu();
      this.menuPopover.hidden = !willOpen;
    });

    this.soundToggleBtn.addEventListener('click', () => {
      const next = !this.audio.enabled;
      this.audio.setEnabled(next);
      this.soundState.textContent = next ? '开' : '关';
      if (next) {
        this.audio.unlock();
        this.audio.playClick();
      }
    });

    this.resetTownBtn.addEventListener('click', () => {
      this.cancelActiveMode();
      this.grid.loadStarterLayout();
      this.grid.saveToStorage();
      this.journal.reset();
      this.rebuildAllMeshes();
      this.residents.syncWithGrid();
      this.camCtrl.focusOn(-1.2, -0.4);
      this.closeMenu();
      this.showToast('已重置为初始小街');
    });

    // Pointer / Touch arbitration on canvas
    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));

    // Wheel zoom (desktop)
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 1.09 : 0.92;
        this.camCtrl.zoomByFactor(factor);
        this.updateZoomLabel();
      },
      { passive: false }
    );

    // Keyboard shortcuts (desktop)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (this.grid.undo()) {
          this.audio.playUndo();
          this.grid.saveToStorage();
          this.clearSelection();
          this.rebuildAllMeshes();
        }
        return;
      }
      if (e.key === 'Escape') {
        this.cancelActiveMode();
        this.closeMenu();
      } else if (e.key.toLowerCase() === 'r') {
        if (this.ghostState && ITEM_DEFS[this.ghostState.type].rotatable) {
          this.ghostState.rot = (this.ghostState.rot + 1) % 4;
          this.updateGhostTransform();
        } else if (this.selectedId !== null) {
          this.grid.rotateItem(this.selectedId, 1);
          this.grid.saveToStorage();
          this.rebuildAllMeshes();
        }
      } else if (e.key === 'Enter' && this.ghostState && this.ghostState.valid) {
        this.confirmGhost();
      }
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  onPointerDown(e) {
    if (e.button === 2) {
      this.cancelActiveMode();
      return;
    }
    this.audio.unlock();
    this.closeMenu();
    this.canvas.setPointerCapture?.(e.pointerId);

    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch ALWAYS takes priority and cleanly cancels single-finger drags
    if (this.pointers.size >= 2) {
      this.clearPaintPreview();
      const pts = Array.from(this.pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
      this.gesture = { mode: 'pinch', pinchDist: Math.max(10, dist), pinchMid: mid };
      return;
    }

    const hit = this.screenToGround(e.clientX, e.clientY);
    const cell = hit ? worldToGrid(hit.x, hit.z) : null;

    // 1. Road / Plaza continuous drag-paint mode
    if (this.activeTool && ITEM_DEFS[this.activeTool].dragPaint) {
      if (cell && inBounds(cell.gx, cell.gz, 1, 1)) {
        const list = [{ gx: cell.gx, gz: cell.gz }];
        const seen = new Set([`${cell.gx},${cell.gz}`]);
        this.gesture = {
          mode: 'paint',
          type: this.activeTool,
          cells: list,
          seen,
          lastCell: cell,
          startX: e.clientX,
          startY: e.clientY,
        };
        this.updatePaintPreview(this.activeTool, list);
      } else {
        this.gesture = { mode: 'pan', lastX: e.clientX, lastY: e.clientY, startX: e.clientX, startY: e.clientY, moved: false };
      }
      return;
    }

    // 2. Building / prop ghost placement or moving mode
    if (this.ghostState) {
      const def = ITEM_DEFS[this.ghostState.type];
      const onGhost =
        cell &&
        cell.gx >= this.ghostState.gx - 1 &&
        cell.gx <= this.ghostState.gx + def.w &&
        cell.gz >= this.ghostState.gz - 1 &&
        cell.gz <= this.ghostState.gz + def.d;

      this.gesture = {
        mode: onGhost ? 'dragGhost' : 'panOrTapGhost',
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false,
      };
      return;
    }

    // 3. Default map pan or tap-to-select existing object
    this.gesture = {
      mode: 'panOrSelect',
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  }

  onPointerMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (!this.gesture) return;

    if (this.gesture.mode === 'pinch' && this.pointers.size >= 2) {
      const pts = Array.from(this.pointers.values());
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };

      const ratio = this.gesture.pinchDist / dist;
      this.camCtrl.zoomByFactor(ratio);
      this.camCtrl.panByScreenDelta(mid.x - this.gesture.pinchMid.x, mid.y - this.gesture.pinchMid.y);

      this.gesture.pinchDist = dist;
      this.gesture.pinchMid = mid;
      this.updateZoomLabel();
      return;
    }

    if (this.gesture.mode === 'paint') {
      const hit = this.screenToGround(e.clientX, e.clientY);
      if (!hit) return;
      const cell = worldToGrid(hit.x, hit.z);
      if (!inBounds(cell.gx, cell.gz, 1, 1)) return;
      if (cell.gx !== this.gesture.lastCell.gx || cell.gz !== this.gesture.lastCell.gz) {
        this.appendOrthogonalPath(this.gesture.cells, this.gesture.seen, this.gesture.lastCell, cell);
        this.gesture.lastCell = cell;
        this.updatePaintPreview(this.gesture.type, this.gesture.cells);
      }
      return;
    }

    if (this.gesture.mode === 'dragGhost' && this.ghostState) {
      const hit = this.screenToGround(e.clientX, e.clientY);
      if (!hit) return;
      const def = ITEM_DEFS[this.ghostState.type];
      const gx = THREE.MathUtils.clamp(
        Math.floor((hit.x + HALF_BOARD) / CELL_SIZE - def.w * 0.5 + 0.5),
        0,
        GRID_SIZE - def.w
      );
      const gz = THREE.MathUtils.clamp(
        Math.floor((hit.z + HALF_BOARD) / CELL_SIZE - def.d * 0.5 + 0.5),
        0,
        GRID_SIZE - def.d
      );
      if (gx !== this.ghostState.gx || gz !== this.ghostState.gz) {
        this.ghostState.gx = gx;
        this.ghostState.gz = gz;
        this.updateGhostTransform();
      }
      return;
    }

    if (this.gesture.mode === 'pan' || this.gesture.mode === 'panOrSelect' || this.gesture.mode === 'panOrTapGhost') {
      const dx = e.clientX - this.gesture.lastX;
      const dy = e.clientY - this.gesture.lastY;
      if (Math.hypot(e.clientX - this.gesture.startX, e.clientY - this.gesture.startY) > 7) {
        this.gesture.moved = true;
      }
      if (this.gesture.moved) {
        this.camCtrl.panByScreenDelta(dx, dy);
      }
      this.gesture.lastX = e.clientX;
      this.gesture.lastY = e.clientY;
    }
  }

  onPointerUp(e) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);

    if (!this.gesture) return;

    if (this.gesture.mode === 'pinch') {
      if (this.pointers.size < 2) this.gesture = null;
      return;
    }

    if (this.gesture.mode === 'paint') {
      const placed = this.grid.paintPathCells(this.gesture.type, this.gesture.cells);
      this.clearPaintPreview();
      if (placed.length > 0) {
        this.markFirstPlacement();
        this.audio.playStoneLay();
        this.grid.saveToStorage();
        this.rebuildAllMeshes();
      }
      const def = ITEM_DEFS[this.gesture.type];
      if (def) this.showPaintContextBar(def, 0);
      this.gesture = null;
      return;
    }

    if (this.gesture.mode === 'panOrTapGhost' && !this.gesture.moved && this.ghostState) {
      const hit = this.screenToGround(e.clientX, e.clientY);
      if (hit) {
        const def = ITEM_DEFS[this.ghostState.type];
        const gx = THREE.MathUtils.clamp(
          Math.floor((hit.x + HALF_BOARD) / CELL_SIZE - def.w * 0.5 + 0.5),
          0,
          GRID_SIZE - def.w
        );
        const gz = THREE.MathUtils.clamp(
          Math.floor((hit.z + HALF_BOARD) / CELL_SIZE - def.d * 0.5 + 0.5),
          0,
          GRID_SIZE - def.d
        );
        this.ghostState.gx = gx;
        this.ghostState.gz = gz;
        this.updateGhostTransform();
      }
      this.gesture = null;
      return;
    }

    if (this.gesture.mode === 'panOrSelect' && !this.gesture.moved) {
      const hit = this.screenToGround(e.clientX, e.clientY);
      if (hit) {
        const { gx, gz } = worldToGrid(hit.x, hit.z);
        const item = this.grid.getItemAt(gx, gz);
        if (item) {
          this.audio.playClick();
          this.selectExisting(item.id);
        } else {
          this.clearSelection();
        }
      }
    }

    this.gesture = null;
  }

  updateLighting(dt) {
    const targetBlend = this.timeMode === 'dusk' ? 1 : 0;
    if (Math.abs(this.timeBlend - targetBlend) < 0.001) return;

    this.timeBlend = THREE.MathUtils.lerp(this.timeBlend, targetBlend, 1 - Math.exp(-dt * 4.5));
    const t = this.timeBlend;
    const d = TIME_PRESETS.day;
    const k = TIME_PRESETS.dusk;

    this.scene.background.setHex(d.bg).lerp(new THREE.Color(k.bg), t);
    this.scene.fog.color.setHex(d.fog).lerp(new THREE.Color(k.fog), t);

    this.sunLight.color.setHex(d.sunColor).lerp(new THREE.Color(k.sunColor), t);
    this.sunLight.intensity = THREE.MathUtils.lerp(d.sunIntensity, k.sunIntensity, t);
    this.sunLight.position.set(
      THREE.MathUtils.lerp(d.sunPos[0], k.sunPos[0], t),
      THREE.MathUtils.lerp(d.sunPos[1], k.sunPos[1], t),
      THREE.MathUtils.lerp(d.sunPos[2], k.sunPos[2], t)
    );

    this.hemiLight.color.setHex(d.hemiSky).lerp(new THREE.Color(k.hemiSky), t);
    this.hemiLight.groundColor.setHex(d.hemiGround).lerp(new THREE.Color(k.hemiGround), t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(d.hemiIntensity, k.hemiIntensity, t);

    this.fillLight.color.setHex(d.fillColor).lerp(new THREE.Color(k.fillColor), t);
    this.fillLight.intensity = THREE.MathUtils.lerp(d.fillIntensity, k.fillIntensity, t);

    this.scene.environmentIntensity = THREE.MathUtils.lerp(d.envIntensity, k.envIntensity, t);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(d.exposure, k.exposure, t);

    // Dusk warm glowing shoji windows, shopfronts, hanging lanterns & ground glow pools
    this.mats.windowHome.emissiveIntensity = THREE.MathUtils.lerp(d.windowEmissive, k.windowEmissive, t);
    this.mats.windowShop.emissiveIntensity = THREE.MathUtils.lerp(d.shopEmissive, k.shopEmissive, t);
    this.mats.lanternPaper.emissiveIntensity = THREE.MathUtils.lerp(0.08, k.lanternIntensity, t);
    this.mats.lanternRed.emissiveIntensity = THREE.MathUtils.lerp(0.22, 1.85, t);
    this.mats.duskGlowPool.opacity = THREE.MathUtils.lerp(0.0, 0.72, Math.pow(t, 1.3));
  }

  updateSteam(dt) {
    if (!this.steamGroup) {
      this.steamGroup = new THREE.Group();
      this.scene.add(this.steamGroup);
      this.steamPuffs = [];
      this.steamSpawnTimer = 0;
      this.steamGeo = new THREE.SphereGeometry(0.14, 7, 6);
    }

    this.steamSpawnTimer -= dt;
    if (this.steamSpawnTimer <= 0 && this.steamPuffs.length < 24) {
      this.steamSpawnTimer = 0.45;
      for (const mesh of this.itemMeshes.values()) {
        if (!mesh.visible || !mesh.userData.steamOrigin) continue;
        if (Math.random() > 0.55) continue;
        const worldOrigin = mesh.userData.steamOrigin.clone().applyMatrix4(mesh.matrixWorld);
        const puff = new THREE.Mesh(this.steamGeo, this.mats.steamPuff);
        puff.position.copy(worldOrigin);
        puff.scale.setScalar(0.55);
        this.steamGroup.add(puff);
        this.steamPuffs.push({
          mesh: puff,
          age: 0,
          life: 2.6 + Math.random() * 1.1,
          vx: 0.16 + Math.random() * 0.08,
          vz: -0.06 + (Math.random() - 0.5) * 0.08,
        });
      }
    }

    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const p = this.steamPuffs[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.steamGroup.remove(p.mesh);
        this.steamPuffs.splice(i, 1);
        continue;
      }
      const ratio = p.age / p.life;
      p.mesh.position.y += dt * 0.52;
      p.mesh.position.x += dt * p.vx;
      p.mesh.position.z += dt * p.vz;
      p.mesh.scale.setScalar(0.55 + ratio * 1.35);
    }
  }

  // Project non-blocking floating "未接通道路" badges & evaluate street combos / wishes
  updateStatsAndBadges() {
    const shops = this.grid.getAllByRole('shop').filter((s) => this.grid.isConnectedToRoad(s));
    this.statResidentsEl.textContent = String(this.residents.getCount());
    this.statShopsEl.textContent = String(shops.length);

    const { newCombos, newWishes } = this.journal.evaluate(this.grid);
    this.statCombosEl.textContent = `${this.journal.discoveredCombos.size}/${STREET_COMBOS.length}`;
    if (newCombos.length > 0) {
      this.audio.playChime();
      this.showToast(`✦ 发现街景「${newCombos[0].name}」`);
    } else if (newWishes.length > 0) {
      this.audio.playChime();
      this.showToast(`✦ 达成居民心愿 · ${newWishes[0].author.split('（')[0]}`);
    }
    if (!this.journalPopover.hidden) {
      this.renderJournal();
    }

    this.disconnectedItems = [];
    for (const item of this.grid.items.values()) {
      if (this.ghostState && this.ghostState.movingId === item.id) continue;
      if (ITEM_DEFS[item.type].needsRoad && !this.grid.isConnectedToRoad(item)) {
        this.disconnectedItems.push(item);
      }
    }

    this.worldBadgesEl.innerHTML = '';
    this.badgeEls = this.disconnectedItems.map((item) => {
      const el = document.createElement('div');
      el.className = 'world-badge';
      el.textContent = '未接通道路';
      this.worldBadgesEl.appendChild(el);
      return { item, el };
    });
  }

  projectBadges() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = new THREE.Vector3();

    if (this.badgeEls && this.badgeEls.length) {
      for (const { item, el } of this.badgeEls) {
        const def = ITEM_DEFS[item.type];
        const wp = gridToWorld(item.gx, item.gz, def.w, def.d);
        v.set(wp.x, 3.6, wp.z).project(this.camera);
        if (v.z > 1) {
          el.style.opacity = '0';
        } else {
          el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
          el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
          el.style.opacity = '1';
        }
      }
    }

    // Project gentle Japanese life bubbles above kimono residents
    const activeBubbles = this.residents.getActiveBubbles();
    if (activeBubbles.length === 0) {
      if (this.worldBubblesEl.childElementCount > 0) this.worldBubblesEl.innerHTML = '';
      return;
    }
    this.worldBubblesEl.innerHTML = '';
    for (const r of activeBubbles) {
      v.set(r.mesh.position.x, 1.35, r.mesh.position.z).project(this.camera);
      if (v.z > 1) continue;
      const el = document.createElement('div');
      el.className = 'life-bubble';
      el.textContent = r.bubbleText;
      el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
      el.style.opacity = String(Math.min(1, r.bubbleTimer));
      this.worldBubblesEl.appendChild(el);
    }
  }

  animate = () => {
    requestAnimationFrame(this.animate);
    const dt = this.clock.getDelta();

    this.camCtrl.update(dt);
    this.updateLighting(dt);
    this.updateSteam(dt * this.simSpeed);
    this.residents.update(dt * this.simSpeed);
    this.statResidentsEl.textContent = String(this.residents.getCount());
    this.projectBadges();

    this.renderer.render(this.scene, this.camera);
  };
}

// Expose instance on window for automated verification & inspection
window.__komachi = new KomachiApp();
