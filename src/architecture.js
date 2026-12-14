import * as THREE from 'three';
import { CELL_SIZE } from './constants.js';

// Helper to add a positioned box with shadows enabled
function addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

// Helper to create a sloped Japanese kawara roof section with deep overhanging eaves
function addGableRoof(parent, width, depth, baseY, peakHeight, mats, overhangX = 0.24, overhangZ = 0.28) {
  const rw = width + overhangX * 2;
  const rd = depth + overhangZ * 2;
  const halfD = rd * 0.5;
  const slopeLen = Math.hypot(halfD, peakHeight);
  const slopeAngle = Math.atan2(peakHeight, halfD);

  // Two roof slopes (front +Z and back -Z)
  for (const dir of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.11, slopeLen + 0.08), mats.kawara);
    slope.position.set(0, baseY + peakHeight * 0.5, dir * (halfD * 0.5));
    slope.rotation.x = dir * slopeAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    parent.add(slope);

    // Eave fascia trim
    addBox(parent, rw + 0.04, 0.07, 0.08, 0, baseY - 0.02, dir * (halfD + 0.01), mats.cedarDark);

    // Subtle rafters (垂木) under the eaves
    const rafterCount = Math.max(4, Math.round(rw / 0.42));
    for (let i = 0; i < rafterCount; i++) {
      const rx = -rw * 0.46 + (i / (rafterCount - 1)) * (rw * 0.92);
      addBox(parent, 0.055, 0.055, 0.26, rx, baseY - 0.04, dir * (halfD - 0.1), mats.cedarMid, false, true);
    }
  }

  // Main ridge beam (棟) with decorative end caps (鬼瓦)
  addBox(parent, rw + 0.08, 0.14, 0.16, 0, baseY + peakHeight + 0.04, 0, mats.kawaraRidge);
  addBox(parent, 0.08, 0.18, 0.2, -rw * 0.5 - 0.02, baseY + peakHeight + 0.06, 0, mats.kawaraRidge);
  addBox(parent, 0.08, 0.18, 0.2, rw * 0.5 + 0.02, baseY + peakHeight + 0.06, 0, mats.kawaraRidge);

  // Triangular gable infill walls (left -X and right +X)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-depth * 0.5, 0);
  gableShape.lineTo(depth * 0.5, 0);
  gableShape.lineTo(0, peakHeight);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.08, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);

  for (const sx of [-width * 0.5, width * 0.5 - 0.08]) {
    const g = new THREE.Mesh(gableGeo, mats.plaster);
    g.position.set(sx, baseY, 0);
    g.castShadow = true;
    g.receiveShadow = true;
    parent.add(g);
  }
}

// Recessed Japanese wooden lattice window (木格窗) with glowing shoji backing
function addLatticeWindow(parent, w, h, x, y, z, rotY, mats, isShop = false, slats = 5) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  // Outer timber surround frame
  const t = 0.055;
  addBox(g, w + t * 2, t, 0.1, 0, h * 0.5 + t * 0.5, 0.02, mats.cedarDark, false, true);
  addBox(g, w + t * 2, t * 1.2, 0.13, 0, -h * 0.5 - t * 0.5, 0.03, mats.cedarDark, false, true);
  addBox(g, t, h, 0.1, -w * 0.5 - t * 0.5, 0, 0.02, mats.cedarDark, false, true);
  addBox(g, t, h, 0.1, w * 0.5 + t * 0.5, 0, 0.02, mats.cedarDark, false, true);

  // Recessed glowing shoji / glass pane
  addBox(g, w, h, 0.03, 0, 0, -0.02, isShop ? mats.windowShop : mats.windowHome, false, false);

  // Fine wooden vertical mullions (格子)
  if (slats > 0) {
    for (let i = 1; i <= slats; i++) {
      const sx = -w * 0.5 + (i / (slats + 1)) * w;
      addBox(g, 0.024, h, 0.04, sx, 0, 0.02, mats.cedarMid, false, false);
    }
    // Horizontal transom bar
    addBox(g, w, 0.026, 0.04, 0, 0, 0.02, mats.cedarMid, false, false);
  }

  parent.add(g);
}

// Traditional hanging noren curtain (暖帘) with 3-4 split panels
function addNoren(parent, width, height, x, y, z, rotY, mat, panels = 4) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const gap = 0.03;
  const pw = (width - gap * (panels - 1)) / panels;
  for (let i = 0; i < panels; i++) {
    const px = -width * 0.5 + pw * 0.5 + i * (pw + gap);
    addBox(g, pw, height, 0.022, px, -height * 0.5, 0, mat, true, false);
  }
  // Bamboo rod
  addBox(g, width + 0.1, 0.03, 0.03, 0, 0.01, 0, mat, false, false);
  parent.add(g);
}

// Subtle warm hanging eave lantern (only glows softly at dusk)
function addEaveLantern(parent, x, y, z, mats) {
  addBox(parent, 0.02, 0.14, 0.02, x, y + 0.13, z, mats.ironDark, false, false);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.2, 8), mats.lanternPaper);
  body.position.set(x, y, z);
  parent.add(body);
  addBox(parent, 0.12, 0.025, 0.12, x, y + 0.1, z, mats.ironDark, false, false);
  addBox(parent, 0.1, 0.025, 0.1, x, y - 0.1, z, mats.ironDark, false, false);
}

// 1. 临街木屋 (Traditional 2-story timber machiya house, 2x2)
export function buildHouseMesh(mats, variant = 0) {
  const root = new THREE.Group();
  const s = CELL_SIZE * 2; // 3.2m
  const bw = 2.66;
  const bd = 2.38;

  // Stone foundation plinth + front stepping stone (踏み石)
  addBox(root, bw + 0.16, 0.16, bd + 0.16, 0, 0.08, -0.06, mats.stoneBase);
  addBox(root, 0.72, 0.07, 0.34, -0.35, 0.035, bd * 0.5 + 0.16, mats.stoneCurb);

  // Ground floor walls (dark cedar wainscot + warm plaster)
  const gH = 1.38;
  addBox(root, bw, gH, bd, 0, 0.16 + gH * 0.5, -0.06, mats.plaster);
  addBox(root, bw + 0.04, 0.56, bd + 0.04, 0, 0.16 + 0.28, -0.06, mats.cedarDark);

  // Corner & bay structural timber posts
  for (const px of [-bw * 0.5, 0.15, bw * 0.5]) {
    addBox(root, 0.09, gH, 0.09, px, 0.16 + gH * 0.5, bd * 0.5 - 0.06, mats.cedarDark);
    addBox(root, 0.09, gH, 0.09, px, 0.16 + gH * 0.5, -bd * 0.5 - 0.06, mats.cedarDark);
  }

  // Front sliding wooden door (引き戸) + lattice window (出格子)
  addLatticeWindow(root, 0.76, 1.06, -0.58, 0.72, bd * 0.5 - 0.04, 0, mats, false, 4);
  addLatticeWindow(root, 0.96, 0.84, 0.68, 0.94, bd * 0.5 - 0.04, 0, mats, false, 7);

  // Deep lower overhanging eave (庇) sheltering the front footpath
  const eaveSlope = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.34, 0.08, 0.66), mats.kawara);
  eaveSlope.position.set(0, 1.56, bd * 0.5 + 0.2);
  eaveSlope.rotation.x = 0.28;
  eaveSlope.castShadow = true;
  eaveSlope.receiveShadow = true;
  root.add(eaveSlope);
  // Support brackets under lower eave
  for (const bx of [-1.05, 0.0, 1.05]) {
    addBox(root, 0.06, 0.07, 0.45, bx, 1.46, bd * 0.5 + 0.12, mats.cedarDark);
  }

  // Second floor (slightly recessed for authentic machiya silhouette)
  const uW = bw - 0.08;
  const uD = bd - 0.24;
  const uH = 1.12;
  const uY = 0.16 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.14, variant % 2 === 0 ? mats.plaster : mats.plasterWarm);
  // Horizontal timber stringcourse
  addBox(root, uW + 0.08, 0.08, uD + 0.08, 0, uY + 0.04, -0.14, mats.cedarDark);

  // Upper floor recessed lattice windows + wooden railing
  addLatticeWindow(root, 1.38, 0.68, 0, uY + 0.56, uD * 0.5 - 0.12, 0, mats, false, 8);
  addLatticeWindow(root, 0.72, 0.62, 0, uY + 0.56, -uD * 0.5 - 0.16, Math.PI, mats, false, 4);

  // Side subtle windows
  addLatticeWindow(root, 0.62, 0.56, uW * 0.5 + 0.01, uY + 0.56, -0.14, Math.PI * 0.5, mats, false, 3);
  addLatticeWindow(root, 0.62, 0.56, -uW * 0.5 - 0.01, uY + 0.56, -0.14, -Math.PI * 0.5, mats, false, 3);

  // Main kawara gable roof
  addGableRoof(root, uW, uD, uY + uH, 0.84, mats, 0.24, 0.34);

  // Subtle side wooden courtyard fence / potted shrub accent
  addBox(root, 0.34, 0.26, 0.28, 1.05, 0.13, bd * 0.5 + 0.14, mats.cedarMid);
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mats.foliageMain);
  bush.position.set(1.05, 0.34, bd * 0.5 + 0.14);
  bush.castShadow = true;
  root.add(bush);

  // Eave lantern near door
  addEaveLantern(root, -0.05, 1.24, bd * 0.5 + 0.12, mats);

  // Ensure visual footprint sits neatly within s x s
  void s;
  return root;
}

// 2. 转角住宅 (Corner Japanese machiya with L-shaped wraparound eaves, 2x2)
export function buildCornerHouseMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.52;
  const bd = 2.52;

  // Stone plinth
  addBox(root, bw + 0.16, 0.16, bd + 0.16, 0, 0.08, 0, mats.stoneBase);

  // Ground floor body
  const gH = 1.4;
  addBox(root, bw, gH, bd, 0, 0.16 + gH * 0.5, 0, mats.plasterWarm);
  addBox(root, bw + 0.04, 0.58, bd + 0.04, 0, 0.16 + 0.29, 0, mats.cedarDark);

  // Wraparound corner posts
  for (const px of [-bw * 0.5, bw * 0.5]) {
    for (const pz of [-bd * 0.5, bd * 0.5]) {
      addBox(root, 0.1, gH + 1.1, 0.1, px, 0.16 + (gH + 1.1) * 0.5, pz, mats.cedarDark);
    }
  }

  // Front (+Z) entrance & lattice
  addLatticeWindow(root, 0.8, 1.04, -0.45, 0.72, bd * 0.5 + 0.01, 0, mats, false, 4);
  addLatticeWindow(root, 0.74, 0.8, 0.62, 0.92, bd * 0.5 + 0.01, 0, mats, false, 5);
  // Right (+X) street-facing lattice screen (出格子)
  addLatticeWindow(root, 1.28, 0.86, bw * 0.5 + 0.01, 0.9, 0.05, Math.PI * 0.5, mats, false, 8);

  // L-shaped lower eaves wrapping +Z and +X fronts
  const eaveZ = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.44, 0.08, 0.62), mats.kawara);
  eaveZ.position.set(0.14, 1.56, bd * 0.5 + 0.22);
  eaveZ.rotation.x = 0.28;
  eaveZ.castShadow = true;
  eaveZ.receiveShadow = true;
  root.add(eaveZ);

  const eaveX = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, bd + 0.44), mats.kawara);
  eaveX.position.set(bw * 0.5 + 0.22, 1.56, 0.14);
  eaveX.rotation.z = -0.28;
  eaveX.castShadow = true;
  eaveX.receiveShadow = true;
  root.add(eaveX);

  // Second floor slightly L-stepped
  const uW = bw - 0.12;
  const uD = bd - 0.12;
  const uH = 1.12;
  const uY = 0.16 + gH;
  addBox(root, uW, uH, uD, -0.04, uY + uH * 0.5, -0.04, mats.plaster);
  addLatticeWindow(root, 1.24, 0.66, 0, uY + 0.56, uD * 0.5 - 0.03, 0, mats, false, 7);
  addLatticeWindow(root, 1.24, 0.66, uW * 0.5 - 0.03, uY + 0.56, 0, Math.PI * 0.5, mats, false, 7);

  // Hip-style / pitched kawara roof for corner silhouette
  const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 0.95, 4), mats.kawara);
  hipRoof.position.set(-0.04, uY + uH + 0.46, -0.04);
  hipRoof.rotation.y = Math.PI * 0.25;
  hipRoof.castShadow = true;
  hipRoof.receiveShadow = true;
  root.add(hipRoof);
  // Roof finial cap
  addBox(root, 0.46, 0.12, 0.46, -0.04, uY + uH + 0.9, -0.04, mats.kawaraRidge);

  // Corner noren & lantern
  addNoren(root, 0.78, 0.36, -0.45, 1.36, bd * 0.5 + 0.08, 0, mats.norenIndigo, 3);
  addEaveLantern(root, bw * 0.5 + 0.16, 1.24, bd * 0.5 + 0.16, mats);

  return root;
}

// 3. 面包铺 (Ground-floor bakery + 2nd-floor residence, 2x2)
export function buildBakeryMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.74;
  const bd = 2.34;

  // Stone plinth + welcoming timber threshold
  addBox(root, bw + 0.16, 0.14, bd + 0.16, 0, 0.07, -0.1, mats.stoneBase);
  addBox(root, bw + 0.12, 0.05, 0.44, 0, 0.025, bd * 0.5 + 0.14, mats.plazaStone);

  // Ground floor shopfront
  const gH = 1.48;
  addBox(root, bw, gH, bd, 0, 0.14 + gH * 0.5, -0.1, mats.plasterWarm);
  addBox(root, bw + 0.04, 0.46, bd + 0.04, 0, 0.14 + 0.23, -0.1, mats.cedarMid);

  // Large warm bakery display window + shop sliding entrance
  addLatticeWindow(root, 1.26, 0.92, -0.52, 0.92, bd * 0.5 - 0.08, 0, mats, true, 3);
  addLatticeWindow(root, 0.84, 1.18, 0.72, 0.78, bd * 0.5 - 0.08, 0, mats, true, 2);

  // Wooden counter ledge outside display window with miniature bread loaves!
  addBox(root, 1.34, 0.07, 0.24, -0.52, 0.5, bd * 0.5 + 0.04, mats.hinoki);
  for (let i = 0; i < 4; i++) {
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mats.breadCrust);
    loaf.scale.set(1.25, 0.75, 0.9);
    loaf.position.set(-0.92 + i * 0.26, 0.58, bd * 0.5 + 0.04);
    root.add(loaf);
  }

  // Deep shopfront overhanging eave (店前檐下留给路人通行)
  const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.09, 0.82), mats.kawara);
  eave.position.set(0, 1.66, bd * 0.5 + 0.24);
  eave.rotation.x = 0.26;
  eave.castShadow = true;
  eave.receiveShadow = true;
  root.add(eave);
  // Cedar eave posts framing the covered front strip
  addBox(root, 0.09, 1.54, 0.09, -bw * 0.5 - 0.04, 0.77, bd * 0.5 + 0.42, mats.cedarDark);
  addBox(root, 0.09, 1.54, 0.09, bw * 0.5 + 0.04, 0.77, bd * 0.5 + 0.42, mats.cedarDark);

  // Warm ochre linen noren & horizontal wooden signboard
  addNoren(root, 0.96, 0.36, 0.72, 1.46, bd * 0.5 + 0.04, 0, mats.norenBakery, 4);
  addBox(root, 0.92, 0.42, 0.07, -0.52, 1.88, bd * 0.5 + 0.14, mats.signBakery);

  // Small A-frame chalkboard easel beside entrance
  const easel = new THREE.Group();
  easel.position.set(1.18, 0.28, bd * 0.5 + 0.38);
  easel.rotation.y = -0.25;
  addBox(easel, 0.28, 0.46, 0.04, 0, 0, 0, mats.cedarDark);
  addBox(easel, 0.22, 0.34, 0.05, 0, 0.02, 0.005, mats.ironDark);
  root.add(easel);

  // Second floor residence above the bakery
  const uW = bw - 0.12;
  const uD = bd - 0.2;
  const uH = 1.08;
  const uY = 0.14 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.16, mats.plaster);
  addLatticeWindow(root, 1.46, 0.64, 0, uY + 0.56, uD * 0.5 - 0.14, 0, mats, false, 8);

  // Main gable roof + small brick/copper bakery chimney
  addGableRoof(root, uW, uD, uY + uH, 0.86, mats, 0.24, 0.32);
  addBox(root, 0.28, 0.72, 0.28, -0.85, uY + uH + 0.62, -0.5, mats.stoneBase);
  addBox(root, 0.34, 0.07, 0.34, -0.85, uY + uH + 0.98, -0.5, mats.copperTrim);

  // Warm lantern under shopfront eave
  addEaveLantern(root, 0.16, 1.38, bd * 0.5 + 0.28, mats);

  return root;
}

// 4. 文具店 (Ground-floor stationery shop + 2nd-floor residence, 2x2)
export function buildStationeryMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.68;
  const bd = 2.34;

  // Stone plinth
  addBox(root, bw + 0.16, 0.14, bd + 0.16, 0, 0.07, -0.1, mats.stoneBase);
  addBox(root, bw + 0.12, 0.05, 0.42, 0, 0.025, bd * 0.5 + 0.14, mats.plazaStone);

  // Ground floor
  const gH = 1.46;
  addBox(root, bw, gH, bd, 0, 0.14 + gH * 0.5, -0.1, mats.plaster);
  addBox(root, bw + 0.04, 0.44, bd + 0.04, 0, 0.14 + 0.22, -0.1, mats.cedarDark);

  // Shopfront glass showcase + sliding wood-and-glass door
  addLatticeWindow(root, 0.86, 1.18, -0.68, 0.78, bd * 0.5 - 0.08, 0, mats, true, 2);
  addLatticeWindow(root, 1.24, 0.92, 0.52, 0.9, bd * 0.5 - 0.08, 0, mats, true, 5);

  // Display shelf of notebooks/washi paper rolls outside window
  addBox(root, 1.24, 0.07, 0.24, 0.52, 0.48, bd * 0.5 + 0.04, mats.hinoki);
  for (let i = 0; i < 3; i++) {
    addBox(root, 0.22, 0.08 + (i % 2) * 0.04, 0.16, 0.18 + i * 0.32, 0.56, bd * 0.5 + 0.04, mats.paperStack, false, false);
  }

  // Deep shopfront eave
  const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.09, 0.8), mats.kawara);
  eave.position.set(0, 1.64, bd * 0.5 + 0.24);
  eave.rotation.x = 0.26;
  eave.castShadow = true;
  eave.receiveShadow = true;
  root.add(eave);
  addBox(root, 0.09, 1.52, 0.09, -bw * 0.5 - 0.04, 0.76, bd * 0.5 + 0.4, mats.cedarDark);
  addBox(root, 0.09, 1.52, 0.09, bw * 0.5 + 0.04, 0.76, bd * 0.5 + 0.4, mats.cedarDark);

  // Low-saturation sage-slate noren & hanging vertical signboard
  addNoren(root, 0.92, 0.36, -0.68, 1.44, bd * 0.5 + 0.04, 0, mats.norenStationery, 3);
  addBox(root, 0.9, 0.42, 0.07, 0.52, 1.86, bd * 0.5 + 0.14, mats.signStationery);

  // Second floor residence with dark cedar lattice bay
  const uW = bw - 0.1;
  const uD = bd - 0.18;
  const uH = 1.12;
  const uY = 0.14 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.15, mats.plasterWarm);
  addLatticeWindow(root, 0.92, 0.64, -0.58, uY + 0.56, uD * 0.5 - 0.13, 0, mats, false, 5);
  addLatticeWindow(root, 0.92, 0.64, 0.58, uY + 0.56, uD * 0.5 - 0.13, 0, mats, false, 5);

  addGableRoof(root, uW, uD, uY + uH, 0.82, mats, 0.24, 0.32);
  addEaveLantern(root, -0.1, 1.36, bd * 0.5 + 0.28, mats);

  return root;
}

// 5. 长檐连廊 (Covered Japanese timber arcade/walkway, 1x1 walkable)
export function buildEngawaMesh(mats) {
  const root = new THREE.Group();
  const s = CELL_SIZE; // 1.6m

  // Warm stone & timber deck floor
  addBox(root, s, 0.07, s, 0, 0.035, 0, mats.plazaStone, false, true);
  addBox(root, s - 0.14, 0.04, s - 0.24, 0, 0.08, 0, mats.hinoki, false, true);

  // Timber posts on front & back edges (aligned along X by default, rotatable)
  const postH = 1.48;
  for (const px of [-s * 0.42, s * 0.42]) {
    for (const pz of [-s * 0.42, s * 0.42]) {
      addBox(root, 0.085, postH, 0.085, px, 0.08 + postH * 0.5, pz, mats.cedarDark);
    }
  }

  // Crossbeams & longitudinal tie-beams
  addBox(root, s, 0.09, 0.09, 0, postH + 0.04, -s * 0.42, mats.cedarDark);
  addBox(root, s, 0.09, 0.09, 0, postH + 0.04, s * 0.42, mats.cedarDark);
  addBox(root, 0.08, 0.08, s * 0.84, -s * 0.42, postH + 0.04, 0, mats.cedarMid);
  addBox(root, 0.08, 0.08, s * 0.84, s * 0.42, postH + 0.04, 0, mats.cedarMid);

  // Subtle decorative lattice transom along one eave edge
  for (let i = -2; i <= 2; i++) {
    addBox(root, 0.03, 0.22, 0.03, i * 0.28, postH - 0.08, -s * 0.42, mats.cedarMid, false, false);
  }

  // Deep pitched kawara roof running continuously along X
  const roofW = s + 0.06;
  const slopeLen = s * 0.64;
  for (const dir of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.08, slopeLen), mats.kawara);
    slope.position.set(0, postH + 0.24, dir * (s * 0.28));
    slope.rotation.x = dir * 0.34;
    slope.castShadow = true;
    slope.receiveShadow = true;
    root.add(slope);
  }
  addBox(root, roofW + 0.02, 0.1, 0.12, 0, postH + 0.42, 0, mats.kawaraRidge);

  // Small warm hanging lantern under center beam
  addEaveLantern(root, 0, postH - 0.18, 0, mats);

  return root;
}

// 6. 石板路 (Warm-grey Japanese stone road with auto-connecting curbs, 1x1)
export function buildRoadMesh(mats, mask = 0) {
  // mask bit flags: 1=N(-z), 2=E(+x), 4=S(+z), 8=W(-x)
  const root = new THREE.Group();
  const s = CELL_SIZE;

  // Main warm-grey stone paving slab
  addBox(root, s + 0.01, 0.06, s + 0.01, 0, 0.03, 0, mats.stoneRoad, false, true);

  // Subtle raised stone curb along edges NOT connected to road/plaza/engawa
  const curbT = 0.11;
  const curbH = 0.095;
  if (!(mask & 1)) addBox(root, s, curbH, curbT, 0, curbH * 0.5, -s * 0.5 + curbT * 0.5, mats.stoneCurb, false, true);
  if (!(mask & 4)) addBox(root, s, curbH, curbT, 0, curbH * 0.5, s * 0.5 - curbT * 0.5, mats.stoneCurb, false, true);
  if (!(mask & 8)) addBox(root, curbT, curbH, s, -s * 0.5 + curbT * 0.5, curbH * 0.5, 0, mats.stoneCurb, false, true);
  if (!(mask & 2)) addBox(root, curbT, curbH, s, s * 0.5 - curbT * 0.5, curbH * 0.5, 0, mats.stoneCurb, false, true);

  return root;
}

// 7. 广场铺面 (Warm buff-grey stone plaza paving, 1x1)
export function buildPlazaMesh(mats) {
  const root = new THREE.Group();
  const s = CELL_SIZE;
  addBox(root, s + 0.01, 0.065, s + 0.01, 0, 0.0325, 0, mats.plazaStone, false, true);
  // Subtle recessed center inlay stone
  addBox(root, s * 0.42, 0.072, s * 0.42, 0, 0.036, 0, mats.stoneCurb, false, true);
  return root;
}

// 8. 街角树 (Sculpted low-saturation Japanese street/courtyard tree, 1x1)
export function buildTreeMesh(mats, variant = 0) {
  const root = new THREE.Group();

  // Stone tree pit border
  addBox(root, 0.92, 0.1, 0.92, 0, 0.05, 0, mats.stoneCurb, false, true);
  addBox(root, 0.72, 0.07, 0.72, 0, 0.06, 0, mats.ground, false, true);

  // Gently curving trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.35, 7), mats.bark);
  trunk.position.set(0, 0.72, 0);
  trunk.rotation.z = variant % 2 === 0 ? 0.06 : -0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  root.add(trunk);

  // Branch
  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.55, 6), mats.bark);
  branch.position.set(0.18, 1.18, 0.08);
  branch.rotation.z = -0.62;
  branch.castShadow = true;
  root.add(branch);

  // Layered organic canopy clusters (zelkova / autumn-hint olive green)
  const canopyMat = variant % 3 === 2 ? mats.foliageWarm : mats.foliageMain;
  const puffSpecs = [
    [0.0, 1.66, 0.0, 0.58, canopyMat],
    [0.36, 1.48, 0.16, 0.42, mats.foliageLight],
    [-0.34, 1.44, -0.14, 0.44, canopyMat],
    [0.1, 1.46, -0.34, 0.38, mats.foliageLight],
    [-0.14, 1.88, 0.12, 0.36, mats.foliageLight],
  ];
  for (const [x, y, z, r, m] of puffSpecs) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
    puff.scale.set(1.1, 0.78, 1.05);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    puff.receiveShadow = true;
    root.add(puff);
  }

  return root;
}

// 9. 木长椅 (Cedar & dark-iron neighborhood bench, 1x1)
export function buildBenchMesh(mats) {
  const root = new THREE.Group();

  // Subtle stone pad underneath
  addBox(root, 1.18, 0.04, 0.78, 0, 0.02, 0, mats.plazaStone, false, true);

  // Dark iron legs
  for (const lx of [-0.42, 0.42]) {
    addBox(root, 0.06, 0.28, 0.34, lx, 0.16, 0, mats.ironDark);
    addBox(root, 0.05, 0.34, 0.05, lx, 0.42, -0.16, mats.ironDark);
  }
  // Cedar seat slats
  addBox(root, 1.06, 0.055, 0.14, 0, 0.31, 0.08, mats.hinoki);
  addBox(root, 1.06, 0.055, 0.14, 0, 0.31, -0.08, mats.hinoki);
  // Cedar backrest slat
  addBox(root, 1.06, 0.13, 0.045, 0, 0.52, -0.17, mats.cedarMid);

  return root;
}

// Factory for any item ID
export function createItemMesh(type, mats, options = {}) {
  const { mask = 0, variant = 0 } = options;
  switch (type) {
    case 'house': return buildHouseMesh(mats, variant);
    case 'corner_house': return buildCornerHouseMesh(mats);
    case 'bakery': return buildBakeryMesh(mats);
    case 'stationery': return buildStationeryMesh(mats);
    case 'engawa': return buildEngawaMesh(mats);
    case 'road': return buildRoadMesh(mats, mask);
    case 'plaza': return buildPlazaMesh(mats);
    case 'tree': return buildTreeMesh(mats, variant);
    case 'bench': return buildBenchMesh(mats);
    default: return buildHouseMesh(mats, 0);
  }
}

// Stylized miniature Japanese resident (human-scaled to 1.4m doorway => ~0.78m height)
export function createResidentMesh(mats, colorIdx = 0) {
  const root = new THREE.Group();
  const coatMat = mats.clothes[colorIdx % mats.clothes.length];

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Legs (pivoted at hip for synchronized stride animation)
  const legGeo = new THREE.BoxGeometry(0.085, 0.26, 0.09);
  legGeo.translate(0, -0.13, 0);
  const leftLeg = new THREE.Mesh(legGeo, mats.trousers);
  leftLeg.position.set(-0.065, 0.27, 0);
  leftLeg.castShadow = true;
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, mats.trousers);
  rightLeg.position.set(0.065, 0.27, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(rightLeg);

  // Coat / kimono-jacket torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.32, 8), coatMat);
  torso.position.set(0, 0.42, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.065, 0.22, 0.065);
  armGeo.translate(0, -0.1, 0);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.14, 0.54, 0);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.set(0.14, 0.54, 0);
  bodyGroup.add(rightArm);

  // Head + hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mats.skin);
  head.position.set(0, 0.69, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.hairDark
  );
  hair.position.set(0, 0.705, -0.01);
  bodyGroup.add(hair);

  // Optional tiny bakery/stationery paper bag (toggled when returning from shop)
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.06), mats.paperBag);
  bag.position.set(0.17, 0.34, 0.04);
  bag.visible = false;
  bodyGroup.add(bag);

  root.userData = { bodyGroup, leftLeg, rightLeg, leftArm, rightArm, bag };
  return root;
}

// Convert any item mesh clone into a semi-transparent ghost preview
export function applyGhostMaterial(group, valid, mats) {
  const targetMat = valid ? mats.ghostValid : mats.ghostInvalid;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.material = targetMat;
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
}
