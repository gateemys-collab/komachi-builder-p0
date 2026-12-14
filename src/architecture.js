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

// 10. 飞石小径 (Japanese courtyard stepping stones in raked gravel, 1x1 walkable)
export function buildSteppingStoneMesh(mats, variant = 0) {
  const root = new THREE.Group();
  const s = CELL_SIZE;
  addBox(root, s * 0.96, 0.035, s * 0.96, 0, 0.0175, 0, mats.gravelSand, false, true);

  const stones = variant % 2 === 0
    ? [[-0.36, -0.34, 0.24], [0.06, -0.02, 0.28], [0.38, 0.34, 0.23]]
    : [[-0.34, 0.32, 0.23], [0.0, 0.0, 0.28], [0.36, -0.32, 0.24]];

  for (const [sx, sz, r] of stones) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 0.075, 7), mats.stoneCurb);
    st.position.set(sx, 0.04, sz);
    st.rotation.y = sx * 2.1;
    st.receiveShadow = true;
    root.add(st);
  }
  return root;
}

// 11. 庭院町家 (L-shaped traditional Japanese courtyard residence with gravel garden & bamboo fence, 2x2)
export function buildCourtyardHouseMesh(mats) {
  const root = new THREE.Group();
  const s = CELL_SIZE * 2; // 3.2m

  // Courtyard pale raked gravel base + bamboo fence along front-left
  addBox(root, s - 0.16, 0.06, s - 0.16, 0, 0.03, 0, mats.gravelSand, false, true);
  // Stepping stones to front veranda
  for (let i = 0; i < 3; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.07, 7), mats.stoneCurb);
    st.position.set(0.76 - i * 0.2, 0.05, 1.15 - i * 0.42);
    root.add(st);
  }

  // Main rear timber wing (along -Z)
  const mw = 2.74;
  const md = 1.48;
  addBox(root, mw + 0.12, 0.14, md + 0.12, 0, 0.07, -0.64, mats.stoneBase);
  addBox(root, mw, 1.32, md, 0, 0.8, -0.64, mats.plaster);
  addBox(root, mw + 0.04, 0.48, md + 0.04, 0, 0.38, -0.64, mats.cedarDark);
  // Timber veranda (縁側) facing the inner garden
  addBox(root, mw - 0.2, 0.12, 0.42, 0, 0.18, 0.26, mats.hinoki);
  addLatticeWindow(root, 1.64, 0.94, 0.1, 0.78, 0.11, 0, mats, false, 9);
  addGableRoof(root, mw, md, 1.46, 0.76, mats, 0.24, 0.36);

  // Side tea-room wing (left -X, forming cozy L-shaped courtyard)
  const sw = 1.18;
  const sd = 1.24;
  addBox(root, sw + 0.1, 0.14, sd + 0.1, -0.82, 0.07, 0.66, mats.stoneBase);
  addBox(root, sw, 1.16, sd, -0.82, 0.72, 0.66, mats.plasterWarm);
  addLatticeWindow(root, 0.74, 0.76, -0.22, 0.72, 0.66, Math.PI * 0.5, mats, false, 4);
  const sideRoof = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.34, 0.09, sd + 0.34), mats.kawara);
  sideRoof.position.set(-0.82, 1.36, 0.66);
  sideRoof.rotation.z = -0.18;
  sideRoof.castShadow = true;
  sideRoof.receiveShadow = true;
  root.add(sideRoof);

  // Bamboo courtyard fence & little maple shrub in courtyard corner
  addBox(root, 1.26, 0.64, 0.07, 0.74, 0.35, 1.44, mats.bambooStem);
  addBox(root, 0.07, 0.64, 1.06, 1.38, 0.35, 0.92, mats.bambooStem);
  const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), mats.foliageLight);
  shrub.position.set(1.06, 0.34, 0.96);
  shrub.castShadow = true;
  root.add(shrub);

  addEaveLantern(root, 0.05, 1.18, 0.32, mats);
  return root;
}

// 12. 甘味茶屋 (Traditional Japanese matcha & wagashi teahouse with red-cloth outdoor bench, 2x2)
export function buildTeahouseMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.66;
  const bd = 2.18;

  addBox(root, bw + 0.16, 0.14, bd + 0.16, 0, 0.07, -0.2, mats.stoneBase);
  addBox(root, bw + 0.14, 0.05, 0.76, 0, 0.025, bd * 0.5 + 0.18, mats.plazaStone, false, true);

  // Ground floor timber teahouse
  const gH = 1.42;
  addBox(root, bw, gH, bd, 0, 0.14 + gH * 0.5, -0.2, mats.plasterWarm);
  addBox(root, bw + 0.04, 0.5, bd + 0.04, 0, 0.14 + 0.25, -0.2, mats.cedarDark);

  // Warm shoji windows + sliding entrance
  addLatticeWindow(root, 0.92, 1.1, -0.58, 0.74, bd * 0.5 - 0.18, 0, mats, true, 3);
  addLatticeWindow(root, 1.14, 0.86, 0.58, 0.88, bd * 0.5 - 0.18, 0, mats, true, 6);

  // Deep eave shelter
  const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.42, 0.09, 0.84), mats.kawara);
  eave.position.set(0, 1.62, bd * 0.5 + 0.16);
  eave.rotation.x = 0.25;
  eave.castShadow = true;
  root.add(eave);

  // Iconic outdoor Japanese tea bench draped in red cloth (緋毛氈 縁台) + tiny tea cup
  addBox(root, 1.08, 0.26, 0.46, 0.56, 0.16, bd * 0.5 + 0.26, mats.cedarDark);
  addBox(root, 1.12, 0.06, 0.5, 0.56, 0.31, bd * 0.5 + 0.26, mats.teaRedCloth);
  // Matcha-green noren & signboard
  addNoren(root, 0.94, 0.38, -0.58, 1.42, bd * 0.5 - 0.06, 0, mats.norenTea, 4);
  addBox(root, 0.86, 0.4, 0.07, 0.58, 1.84, bd * 0.5 + 0.04, mats.signTea);

  // Second floor tatami room + hipped kawara roof
  const uW = bw - 0.14;
  const uD = bd - 0.18;
  const uH = 1.02;
  const uY = 0.14 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.24, mats.plaster);
  addLatticeWindow(root, 1.38, 0.62, 0, uY + 0.52, uD * 0.5 - 0.22, 0, mats, false, 8);
  addGableRoof(root, uW, uD, uY + uH, 0.84, mats, 0.28, 0.34);

  // Pair of warm hanging paper lanterns
  addEaveLantern(root, -1.16, 1.34, bd * 0.5 + 0.26, mats);
  addEaveLantern(root, 1.16, 1.34, bd * 0.5 + 0.26, mats);
  return root;
}

// 13. 古书店 (Cozy Japanese secondhand bookstore with outdoor bookstands, 2x2)
export function buildBookstoreMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.7;
  const bd = 2.28;

  addBox(root, bw + 0.16, 0.14, bd + 0.16, 0, 0.07, -0.14, mats.stoneBase);
  addBox(root, bw + 0.14, 0.05, 0.56, 0, 0.025, bd * 0.5 + 0.14, mats.plazaStone, false, true);

  const gH = 1.46;
  addBox(root, bw, gH, bd, 0, 0.14 + gH * 0.5, -0.14, mats.cedarMid);
  addBox(root, bw + 0.04, 0.42, bd + 0.04, 0, 0.14 + 0.21, -0.14, mats.cedarDark);

  addLatticeWindow(root, 0.84, 1.16, 0.66, 0.76, bd * 0.5 - 0.12, 0, mats, true, 2);
  addLatticeWindow(root, 1.24, 0.9, -0.52, 0.92, bd * 0.5 - 0.12, 0, mats, true, 4);

  // Outdoor stepped wooden bookstand filled with miniature colorful book spines!
  addBox(root, 1.26, 0.42, 0.34, -0.52, 0.24, bd * 0.5 + 0.08, mats.cedarDark);
  for (let i = 0; i < 8; i++) {
    const bMat = mats.bookPalette[i % mats.bookPalette.length];
    addBox(root, 0.11, 0.19 + (i % 3) * 0.03, 0.18, -1.0 + i * 0.135, 0.54, bd * 0.5 + 0.08, bMat, false, false);
  }

  // Deep eave + indigo noren + 古書 sign
  const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.42, 0.09, 0.82), mats.kawara);
  eave.position.set(0, 1.64, bd * 0.5 + 0.22);
  eave.rotation.x = 0.26;
  eave.castShadow = true;
  root.add(eave);
  addNoren(root, 0.9, 0.36, 0.66, 1.44, bd * 0.5, 0, mats.norenBook, 3);
  addBox(root, 0.92, 0.4, 0.07, -0.52, 1.86, bd * 0.5 + 0.1, mats.signBook);

  // Second floor timber study + gable roof
  const uW = bw - 0.1;
  const uD = bd - 0.2;
  const uH = 1.14;
  const uY = 0.14 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.18, mats.plaster);
  addLatticeWindow(root, 1.56, 0.68, 0, uY + 0.56, uD * 0.5 - 0.16, 0, mats, false, 9);
  addGableRoof(root, uW, uD, uY + uH, 0.86, mats, 0.24, 0.32);

  addEaveLantern(root, 0.08, 1.36, bd * 0.5 + 0.24, mats);
  return root;
}

// 14. 小邮局 (Retro Japanese neighborhood post office with vermilion postbox, 2x2)
export function buildPostOfficeMesh(mats) {
  const root = new THREE.Group();
  const bw = 2.68;
  const bd = 2.3;

  addBox(root, bw + 0.16, 0.16, bd + 0.16, 0, 0.08, -0.12, mats.stoneBase);
  addBox(root, bw + 0.14, 0.05, 0.5, 0, 0.025, bd * 0.5 + 0.14, mats.plazaStone, false, true);

  const gH = 1.5;
  addBox(root, bw, gH, bd, 0, 0.16 + gH * 0.5, -0.12, mats.plaster);
  addBox(root, bw + 0.04, 0.48, bd + 0.04, 0, 0.16 + 0.24, -0.12, mats.cedarMid);

  // Wide counter window + double timber entrance
  addLatticeWindow(root, 1.18, 0.88, -0.52, 0.94, bd * 0.5 - 0.1, 0, mats, true, 4);
  addLatticeWindow(root, 0.86, 1.18, 0.68, 0.78, bd * 0.5 - 0.1, 0, mats, true, 2);

  // Overhanging eave with copper trim accent & 〒 signboard
  const eave = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.38, 0.09, 0.76), mats.copperTrim);
  eave.position.set(0, 1.7, bd * 0.5 + 0.2);
  eave.rotation.x = 0.24;
  eave.castShadow = true;
  root.add(eave);
  addBox(root, 0.96, 0.42, 0.08, 0, 1.96, bd * 0.5 + 0.08, mats.signPost);

  // Iconic round Japanese red postbox right outside the entrance!
  const postPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.36, 8), mats.stoneBase);
  postPedestal.position.set(-1.14, 0.2, bd * 0.5 + 0.28);
  root.add(postPedestal);
  const postBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 10), mats.vermilionSoft);
  postBody.position.set(-1.14, 0.58, bd * 0.5 + 0.28);
  postBody.castShadow = true;
  root.add(postBody);
  const postCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.08, 10), mats.vermilionSoft);
  postCap.position.set(-1.14, 0.83, bd * 0.5 + 0.28);
  root.add(postCap);

  // Second floor office + hipped/gable roof
  const uW = bw - 0.12;
  const uD = bd - 0.16;
  const uH = 1.06;
  const uY = 0.16 + gH;
  addBox(root, uW, uH, uD, 0, uY + uH * 0.5, -0.16, mats.plasterWarm);
  addLatticeWindow(root, 0.68, 0.64, -0.62, uY + 0.54, uD * 0.5 - 0.14, 0, mats, false, 3);
  addLatticeWindow(root, 0.68, 0.64, 0.62, uY + 0.54, uD * 0.5 - 0.14, 0, mats, false, 3);
  addGableRoof(root, uW, uD, uY + uH, 0.82, mats, 0.24, 0.32);

  addEaveLantern(root, 0.14, 1.4, bd * 0.5 + 0.24, mats);
  return root;
}

// 15. 红叶枫树 (Japanese autumn momiji maple tree, 1x1)
export function buildMapleMesh(mats, variant = 0) {
  const root = new THREE.Group();
  addBox(root, 0.9, 0.09, 0.9, 0, 0.045, 0, mats.stoneCurb, false, true);
  addBox(root, 0.72, 0.06, 0.72, 0, 0.055, 0, mats.gravelSand, false, true);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 1.28, 7), mats.bark);
  trunk.position.set(0, 0.68, 0);
  trunk.rotation.z = variant % 2 === 0 ? 0.12 : -0.12;
  trunk.castShadow = true;
  root.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.58, 6), mats.bark);
  branch.position.set(-0.2, 1.12, 0.06);
  branch.rotation.z = 0.68;
  root.add(branch);

  const puffs = [
    [0.0, 1.62, 0.0, 0.54, mats.mapleRed],
    [0.36, 1.44, 0.14, 0.4, mats.mapleAmber],
    [-0.36, 1.4, -0.1, 0.42, mats.mapleRed],
    [0.12, 1.46, -0.32, 0.36, mats.mapleAmber],
    [-0.1, 1.84, 0.08, 0.34, mats.mapleAmber],
  ];
  for (const [x, y, z, r, m] of puffs) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
    p.scale.set(1.18, 0.7, 1.1);
    p.position.set(x, y, z);
    p.castShadow = true;
    p.receiveShadow = true;
    root.add(p);
  }
  return root;
}

// 16. 翠竹丛 (Japanese bamboo grove cluster, 1x1)
export function buildBambooMesh(mats) {
  const root = new THREE.Group();
  addBox(root, 0.96, 0.08, 0.96, 0, 0.04, 0, mats.stoneCurb, false, true);
  addBox(root, 0.78, 0.06, 0.78, 0, 0.055, 0, mats.gravelSand, false, true);

  const stalks = [
    [-0.22, -0.18, 1.95, 0.05],
    [0.18, -0.16, 2.25, -0.04],
    [-0.04, 0.16, 2.05, 0.03],
    [0.24, 0.18, 1.75, -0.06],
    [-0.24, 0.12, 1.65, 0.07],
  ];
  for (const [sx, sz, h, lean] of stalks) {
    const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, h, 6), mats.bambooStem);
    culm.position.set(sx, h * 0.5 + 0.04, sz);
    culm.rotation.z = lean;
    culm.castShadow = true;
    root.add(culm);

    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.bambooLeaf);
    tuft.scale.set(1.25, 0.55, 1.15);
    tuft.position.set(sx - lean * 0.8, h + 0.02, sz);
    tuft.castShadow = true;
    root.add(tuft);
  }
  return root;
}

// 17. 石灯笼 (Traditional carved Japanese granite toro lantern glowing warmly at dusk, 1x1)
export function buildLanternMesh(mats) {
  const root = new THREE.Group();
  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 6), mats.stoneBase);
  base.position.y = 0.07;
  base.receiveShadow = true;
  root.add(base);

  // Pillar
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.58, 6), mats.stoneCurb);
  post.position.y = 0.42;
  post.castShadow = true;
  root.add(post);

  // Middle platform
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 6), mats.stoneBase);
  mid.position.y = 0.74;
  root.add(mid);

  // Glowing firebox (火袋)
  const fire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 6), mats.lanternPaper);
  fire.position.y = 0.91;
  root.add(fire);

  // Curved umbrella roof (笠) + jewel finial (宝珠)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.22, 6), mats.stoneBase);
  cap.position.y = 1.12;
  cap.castShadow = true;
  root.add(cap);
  const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.stoneCurb);
  jewel.position.y = 1.25;
  root.add(jewel);
  return root;
}

// 18. 小鸟居 (Walkable miniature neighborhood wooden torii gate over stone path, 1x1)
export function buildShrineGateMesh(mats) {
  const root = new THREE.Group();
  const s = CELL_SIZE;

  // Stone paving underneath so it integrates seamlessly with roads
  addBox(root, s, 0.06, s, 0, 0.03, 0, mats.stoneRoad, false, true);

  // Stone column bases (亀腹)
  for (const px of [-0.52, 0.52]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), mats.ironDark);
    base.position.set(px, 0.12, 0);
    root.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.56, 8), mats.vermilionSoft);
    pillar.position.set(px, 0.94, 0);
    pillar.castShadow = true;
    root.add(pillar);
  }

  // Lower tie beam (貫)
  addBox(root, 1.42, 0.09, 0.08, 0, 1.38, 0, mats.vermilionSoft);
  // Center tablet (額束)
  addBox(root, 0.18, 0.24, 0.09, 0, 1.54, 0, mats.ironDark);
  // Upper lintel (笠木) with dark cap
  addBox(root, 1.66, 0.11, 0.13, 0, 1.72, 0, mats.vermilionSoft);
  addBox(root, 1.72, 0.055, 0.15, 0, 1.79, 0, mats.ironDark);

  return root;
}

// 19. 复古邮筒 (Showa-era round red Japanese postbox + wooden neighborhood noticeboard, 1x1)
export function buildPostboxMesh(mats) {
  const root = new THREE.Group();
  addBox(root, 1.06, 0.04, 0.72, 0, 0.02, 0, mats.plazaStone, false, true);

  // Round red postbox on left
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 8), mats.stoneBase);
  ped.position.set(-0.28, 0.19, 0.04);
  root.add(ped);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 12), mats.vermilionSoft);
  body.position.set(-0.28, 0.62, 0.04);
  body.castShadow = true;
  root.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.08, 12), mats.vermilionSoft);
  cap.position.set(-0.28, 0.9, 0.04);
  root.add(cap);

  // Small covered wooden neighborhood noticeboard (町内掲示板) on right
  addBox(root, 0.06, 0.96, 0.06, 0.12, 0.5, -0.06, mats.cedarDark);
  addBox(root, 0.06, 0.96, 0.06, 0.48, 0.5, -0.06, mats.cedarDark);
  addBox(root, 0.42, 0.38, 0.05, 0.3, 0.72, -0.06, mats.hinoki);
  addBox(root, 0.32, 0.24, 0.06, 0.3, 0.72, -0.05, mats.paperStack, false, false);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.26), mats.kawara);
  roof.position.set(0.3, 0.98, -0.04);
  roof.rotation.x = 0.2;
  roof.castShadow = true;
  root.add(roof);

  return root;
}

// 20. 庭院水井 (Traditional Japanese stone water basin / well with wooden roof & bamboo spout, 1x1)
export function buildWellMesh(mats) {
  const root = new THREE.Group();
  addBox(root, 1.12, 0.05, 1.12, 0, 0.025, 0, mats.gravelSand, false, true);

  // Circular stone well rim + cool water inside
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.46, 10), mats.stoneBase);
  rim.position.y = 0.25;
  rim.castShadow = true;
  rim.receiveShadow = true;
  root.add(rim);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10), mats.canalWater);
  water.position.y = 0.47;
  root.add(water);

  // Bamboo spout / wooden ladle bar across rim
  addBox(root, 0.84, 0.045, 0.05, 0, 0.51, 0, mats.bambooStem);

  // Two cedar posts + miniature gable roof over well
  addBox(root, 0.07, 1.08, 0.07, -0.4, 0.56, 0, mats.cedarDark);
  addBox(root, 0.07, 1.08, 0.07, 0.4, 0.56, 0, mats.cedarDark);
  for (const dir of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 0.48), mats.kawara);
    slope.position.set(0, 1.2, dir * 0.2);
    slope.rotation.x = dir * 0.42;
    slope.castShadow = true;
    root.add(slope);
  }
  addBox(root, 1.04, 0.07, 0.09, 0, 1.32, 0, mats.kawaraRidge);
  return root;
}

// Factory for any item ID
export function createItemMesh(type, mats, options = {}) {
  const { mask = 0, variant = 0 } = options;
  switch (type) {
    case 'house': return buildHouseMesh(mats, variant);
    case 'corner_house': return buildCornerHouseMesh(mats);
    case 'courtyard_house': return buildCourtyardHouseMesh(mats);
    case 'bakery': return buildBakeryMesh(mats);
    case 'stationery': return buildStationeryMesh(mats);
    case 'teahouse': return buildTeahouseMesh(mats);
    case 'bookstore': return buildBookstoreMesh(mats);
    case 'post_office': return buildPostOfficeMesh(mats);
    case 'engawa': return buildEngawaMesh(mats);
    case 'road': return buildRoadMesh(mats, mask);
    case 'plaza': return buildPlazaMesh(mats);
    case 'stepping_stone': return buildSteppingStoneMesh(mats, variant);
    case 'tree': return buildTreeMesh(mats, variant);
    case 'maple': return buildMapleMesh(mats, variant);
    case 'bamboo': return buildBambooMesh(mats);
    case 'bench': return buildBenchMesh(mats);
    case 'lantern': return buildLanternMesh(mats);
    case 'shrine_gate': return buildShrineGateMesh(mats);
    case 'postbox': return buildPostboxMesh(mats);
    case 'well': return buildWellMesh(mats);
    default: return buildHouseMesh(mats, 0);
  }
}

// Traditional Japanese Kimono / Yukata miniature resident (和服造型)
export function createResidentMesh(mats, colorIdx = 0) {
  const root = new THREE.Group();
  const palette = mats.kimonoFabrics[colorIdx % mats.kimonoFabrics.length];
  const isBunStyle = colorIdx % 2 === 0;
  const hasParasol = colorIdx % 5 === 2;

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Subtle wooden geta feet (下駄) peeking beneath the kimono hem
  const footGeo = new THREE.BoxGeometry(0.075, 0.09, 0.11);
  footGeo.translate(0, -0.045, 0);
  const leftLeg = new THREE.Mesh(footGeo, mats.getaWood);
  leftLeg.position.set(-0.06, 0.1, 0);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(footGeo, mats.getaWood);
  rightLeg.position.set(0.06, 0.1, 0);
  bodyGroup.add(rightLeg);

  // Flared kimono skirt (裾)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.155, 0.34, 10), palette.body);
  skirt.position.set(0, 0.25, 0);
  skirt.castShadow = true;
  bodyGroup.add(skirt);

  // Upper kimono bodice + white under-collar (半襟)
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 10), palette.body);
  upper.position.set(0, 0.51, 0);
  upper.castShadow = true;
  bodyGroup.add(upper);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.06, 8), mats.kimonoCollar);
  collar.position.set(0, 0.615, 0.015);
  bodyGroup.add(collar);

  // Wide contrasting Obi sash (帯) + sculpted back Taiko-musubi bow (太鼓結)
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.132, 0.13, 10), palette.obi);
  obi.position.set(0, 0.41, 0);
  obi.castShadow = true;
  bodyGroup.add(obi);

  const obiBow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.08), palette.obi);
  obiBow.position.set(0, 0.42, -0.145);
  obiBow.castShadow = true;
  bodyGroup.add(obiBow);

  // Wide drooping Japanese kimono sleeves (振袖 / 和服袖)
  const sleeveGeo = new THREE.BoxGeometry(0.085, 0.24, 0.13);
  sleeveGeo.translate(0, -0.1, 0);
  const leftArm = new THREE.Mesh(sleeveGeo, palette.body);
  leftArm.position.set(-0.155, 0.56, 0);
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(sleeveGeo, palette.body);
  rightArm.position.set(0.155, 0.56, 0);
  rightArm.castShadow = true;
  bodyGroup.add(rightArm);

  // Head + traditional Japanese hairstyle (bun + kanzashi pin for female, neat dark hair for male)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 10, 8), mats.skin);
  head.position.set(0, 0.73, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
    mats.hairDark
  );
  hair.position.set(0, 0.745, -0.012);
  bodyGroup.add(hair);

  if (isBunStyle) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), mats.hairDark);
    bun.position.set(0, 0.79, -0.11);
    bodyGroup.add(bun);

    // Tiny crimson kanzashi hairpin accent (簪)
    const kanzashi = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mats.kanzashiRed);
    kanzashi.position.set(0.052, 0.81, -0.09);
    bodyGroup.add(kanzashi);
  }

  // Occasional miniature traditional Japanese oil-paper parasol (和傘)
  if (hasParasol) {
    const parasol = new THREE.Group();
    parasol.position.set(0.16, 0.56, 0.04);
    parasol.rotation.z = -0.18;
    parasol.rotation.x = -0.12;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6), mats.bambooStem);
    handle.position.y = 0.24;
    parasol.add(handle);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.11, 10),
      colorIdx % 2 === 0 ? mats.wagasaRed : mats.wagasaIndigo
    );
    canopy.position.y = 0.52;
    canopy.castShadow = true;
    parasol.add(canopy);
    bodyGroup.add(parasol);
  }

  // Optional tiny bakery / bookstore paper parcel (shown when returning from a shop)
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.06), mats.paperBag);
  bag.position.set(0.19, 0.34, 0.05);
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
