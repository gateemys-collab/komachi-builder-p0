import * as THREE from 'three';

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function createPlasterTexture(baseHex, grainHex) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    // Subtle mineral trowel texture
    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % w;
      const y = (i * 137 + Math.floor(i / 3) * 19) % h;
      ctx.fillStyle = i % 2 === 0 ? grainHex : 'rgba(255,252,245,0.22)';
      ctx.fillRect(x, y, 2, 1);
    }
    // Very faint lower wainscot darkening
    const grad = ctx.createLinearGradient(0, h * 0.7, 0, h);
    grad.addColorStop(0, 'rgba(70,58,44,0)');
    grad.addColorStop(1, 'rgba(70,58,44,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function createWoodTexture(baseHex, streakHex, plankCount = 8) {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const pw = w / plankCount;
    for (let p = 0; p < plankCount; p++) {
      ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(255,245,230,0.03)';
      ctx.fillRect(p * pw, 0, pw, h);
      ctx.fillStyle = 'rgba(22,14,8,0.22)';
      ctx.fillRect(p * pw, 0, 1.5, h);
    }
    ctx.strokeStyle = streakHex;
    ctx.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const x = (i * 29) % w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + ((i % 3) - 1) * 3, h);
      ctx.stroke();
    }
  });
}

function createKawaraTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3f444b';
    ctx.fillRect(0, 0, w, h);
    const cols = 12;
    const rows = 8;
    const cw = w / cols;
    const rh = h / rows;
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, '#2c3036');
      g.addColorStop(0.35, '#4b5058');
      g.addColorStop(0.7, '#3d4249');
      g.addColorStop(1, '#26292e');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, cw, h);
    }
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = 'rgba(15,17,20,0.42)';
      ctx.fillRect(0, y, w, 2.5);
      ctx.fillStyle = 'rgba(210,218,228,0.09)';
      ctx.fillRect(0, y + 2.5, w, 1.5);
    }
  }, 2, 1.5);
}

function createStoneRoadTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    // Mortar base
    ctx.fillStyle = '#8b857b';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#a9a399', '#9f998f', '#b2aba0', '#969087', '#aca59a'];
    const rows = 4;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32;
      const cols = 4;
      const cw = w / cols;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        ctx.fillStyle = tones[(r * 5 + c + 10) % tones.length];
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        ctx.fillStyle = 'rgba(255,250,242,0.12)';
        ctx.fillRect(x + 3, y + 3, cw - 6, 3);
      }
    }
    // Subtle mineral grit
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(50,46,40,0.08)' : 'rgba(255,250,240,0.08)';
      ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
    }
  });
}

function createPlazaStoneTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9c9589';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#c8c0b2', '#bfb7a9', '#cfc7b9', '#b8b0a1'];
    const n = 3;
    const s = w / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = tones[(r * 3 + c) % tones.length];
        ctx.fillRect(c * s + 3, r * s + 3, s - 6, s - 6);
        ctx.strokeStyle = 'rgba(255,252,245,0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * s + 4, r * s + 4, s - 8, s - 8);
      }
    }
  });
}

function createGroundTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    // Serene sunlit Japanese moss-meadow green (low-saturation, warm olive)
    ctx.fillStyle = '#9aa86c';
    ctx.fillRect(0, 0, w, h);
    const patches = [
      { color: 'rgba(136,154,94,0.30)', count: 110, rMin: 18, rMax: 58 },
      { color: 'rgba(170,178,118,0.28)', count: 95, rMin: 16, rMax: 52 },
      { color: 'rgba(116,134,80,0.16)', count: 140, rMin: 8, rMax: 26 },
    ];
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (const p of patches) {
      ctx.fillStyle = p.color;
      for (let i = 0; i < p.count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = p.rMin + rand() * (p.rMax - p.rMin);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 6, 6);
}

function createSignTexture(bgHex, textHex, lines, borderHex) {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = textHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lines.length === 1) {
      ctx.font = 'bold 48px "Hiragino Sans", "PingFang SC", serif';
      ctx.fillText(lines[0], w / 2, h / 2 + 2);
    } else {
      ctx.font = 'bold 38px "Hiragino Sans", "PingFang SC", serif';
      ctx.fillText(lines[0], w / 2, h * 0.4);
      ctx.font = '24px "Hiragino Sans", "PingFang SC", sans-serif';
      ctx.fillText(lines[1], w / 2, h * 0.74);
    }
  });
}

export function createEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  // Warm-sky / muted-earth studio dome for crisp Japanese miniature PBR response
  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0xcbdced) },
      horizonColor: { value: new THREE.Color(0xf2ece0) },
      bottomColor: { value: new THREE.Color(0x8e8372) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vPos;
      void main() {
        float h = vPos.y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(h, 0.7))
          : mix(horizonColor, bottomColor, pow(-h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff4df })
  );
  sunDisc.position.set(10, 12, 8);
  envScene.add(sunDisc);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  skyGeo.dispose();
  skyMat.dispose();
  return rt.texture;
}

export function createMaterialLibrary() {
  const plasterTex = createPlasterTexture('#ebe4d6', 'rgba(130,118,100,0.16)');
  const plasterWarmTex = createPlasterTexture('#e2d8c5', 'rgba(120,104,84,0.18)');
  const cedarDarkTex = createWoodTexture('#4c382a', 'rgba(30,19,12,0.22)', 8);
  const cedarMidTex = createWoodTexture('#72543d', 'rgba(48,32,20,0.2)', 6);
  const hinokiTex = createWoodTexture('#b8946a', 'rgba(120,88,54,0.18)', 6);
  const kawaraTex = createKawaraTexture();
  const stoneRoadTex = createStoneRoadTexture();
  const plazaTex = createPlazaStoneTexture();
  const groundTex = createGroundTexture();

  const bakerySignTex = createSignTexture('#f0e7d6', '#5a3d28', ['パン', '小町堂'], '#8c6848');
  const stationerySignTex = createSignTexture('#e6ecea', '#354b54', ['文具', '紙と筆'], '#58717a');

  const mats = {
    ground: new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    boardTrim: new THREE.MeshStandardMaterial({
      color: 0x7b7162,
      roughness: 0.88,
      metalness: 0.02,
    }),
    stoneRoad: new THREE.MeshStandardMaterial({
      map: stoneRoadTex,
      roughness: 0.86,
      metalness: 0.02,
    }),
    stoneCurb: new THREE.MeshStandardMaterial({
      color: 0x878177,
      roughness: 0.85,
      metalness: 0.03,
    }),
    plazaStone: new THREE.MeshStandardMaterial({
      map: plazaTex,
      roughness: 0.84,
      metalness: 0.02,
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.9,
      metalness: 0.0,
    }),
    plasterWarm: new THREE.MeshStandardMaterial({
      map: plasterWarmTex,
      roughness: 0.9,
      metalness: 0.0,
    }),
    cedarDark: new THREE.MeshStandardMaterial({
      map: cedarDarkTex,
      roughness: 0.78,
      metalness: 0.03,
    }),
    cedarMid: new THREE.MeshStandardMaterial({
      map: cedarMidTex,
      roughness: 0.76,
      metalness: 0.03,
    }),
    hinoki: new THREE.MeshStandardMaterial({
      map: hinokiTex,
      roughness: 0.72,
      metalness: 0.02,
    }),
    kawara: new THREE.MeshStandardMaterial({
      map: kawaraTex,
      roughness: 0.62,
      metalness: 0.14,
    }),
    kawaraRidge: new THREE.MeshStandardMaterial({
      color: 0x343940,
      roughness: 0.56,
      metalness: 0.16,
    }),
    copperTrim: new THREE.MeshStandardMaterial({
      color: 0x5c6960,
      roughness: 0.45,
      metalness: 0.42,
    }),
    ironDark: new THREE.MeshStandardMaterial({
      color: 0x2e3136,
      roughness: 0.52,
      metalness: 0.55,
    }),
    stoneBase: new THREE.MeshStandardMaterial({
      color: 0x7c7871,
      roughness: 0.88,
      metalness: 0.04,
    }),
    // Glowing shoji/interior windows (animated between day & dusk)
    windowHome: new THREE.MeshStandardMaterial({
      color: 0xf4ead4,
      emissive: new THREE.Color(0xffbe6b),
      emissiveIntensity: 0.06,
      roughness: 0.42,
      metalness: 0.05,
    }),
    windowShop: new THREE.MeshStandardMaterial({
      color: 0xf7ecd7,
      emissive: new THREE.Color(0xffb85c),
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.1,
    }),
    lanternPaper: new THREE.MeshStandardMaterial({
      color: 0xf7efe0,
      emissive: new THREE.Color(0xffad4f),
      emissiveIntensity: 0.1,
      roughness: 0.6,
      metalness: 0.0,
    }),
    // Low-saturation Japanese fabrics & signs
    norenIndigo: new THREE.MeshStandardMaterial({
      color: 0x415669,
      roughness: 0.92,
      metalness: 0.0,
    }),
    norenBakery: new THREE.MeshStandardMaterial({
      color: 0xa6744c,
      roughness: 0.92,
      metalness: 0.0,
    }),
    norenStationery: new THREE.MeshStandardMaterial({
      color: 0x58716b,
      roughness: 0.92,
      metalness: 0.0,
    }),
    signBakery: new THREE.MeshStandardMaterial({
      map: bakerySignTex,
      roughness: 0.72,
      metalness: 0.02,
    }),
    signStationery: new THREE.MeshStandardMaterial({
      map: stationerySignTex,
      roughness: 0.72,
      metalness: 0.02,
    }),
    breadCrust: new THREE.MeshStandardMaterial({
      color: 0xc28748,
      roughness: 0.82,
      metalness: 0.0,
    }),
    paperStack: new THREE.MeshStandardMaterial({
      color: 0xe9e2d2,
      roughness: 0.85,
      metalness: 0.0,
    }),
    // Trees (low-saturation zelkova / maple moss-olive tones)
    bark: new THREE.MeshStandardMaterial({
      color: 0x5c4c3f,
      roughness: 0.92,
      metalness: 0.0,
    }),
    foliageMain: new THREE.MeshStandardMaterial({
      color: 0x6f8259,
      roughness: 0.88,
      metalness: 0.0,
    }),
    foliageLight: new THREE.MeshStandardMaterial({
      color: 0x869668,
      roughness: 0.86,
      metalness: 0.0,
    }),
    foliageWarm: new THREE.MeshStandardMaterial({
      color: 0x9c7c56,
      roughness: 0.88,
      metalness: 0.0,
    }),
    // Ghost & road-drag ribbon overlays (celadon-teal valid, muted coral invalid)
    ghostValid: new THREE.MeshStandardMaterial({
      color: 0x5fb8aa,
      transparent: true,
      opacity: 0.56,
      roughness: 0.45,
      depthWrite: false,
    }),
    ghostInvalid: new THREE.MeshStandardMaterial({
      color: 0xc95e4e,
      transparent: true,
      opacity: 0.58,
      roughness: 0.45,
      depthWrite: false,
    }),
    roadRibbonValid: new THREE.MeshBasicMaterial({
      color: 0x62bfb0,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
    roadRibbonInvalid: new THREE.MeshBasicMaterial({
      color: 0xd16454,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    handleRingOuter: new THREE.MeshBasicMaterial({
      color: 0xf6f0dc,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    }),
    handleRingInner: new THREE.MeshBasicMaterial({
      color: 0x8f7c4f,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
    outerMeadow: new THREE.MeshStandardMaterial({
      color: 0x82915c,
      roughness: 0.96,
      metalness: 0.0,
    }),
    canalWater: new THREE.MeshStandardMaterial({
      color: 0x88b3ba,
      roughness: 0.22,
      metalness: 0.08,
    }),
    canalBank: new THREE.MeshStandardMaterial({
      color: 0xb7b09d,
      roughness: 0.88,
      metalness: 0.02,
    }),
    // New P1 architectural & courtyard prop materials
    vermilionSoft: new THREE.MeshStandardMaterial({
      color: 0xb04638, // muted Japanese vermilion (朱色) for torii, shrine & Showa postbox
      roughness: 0.66,
      metalness: 0.06,
    }),
    // Distinct district roof & facade materials (eliminates same-y look!)
    brickWarm: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#c5b8a4';
        ctx.fillRect(0, 0, w, h);
        const tones = ['#9e5b46', '#a8644d', '#8e513e', '#b26d54'];
        const rows = 8;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * 24;
          for (let c = -1; c < 6; c++) {
            ctx.fillStyle = tones[(r * 3 + c + 8) % tones.length];
            ctx.fillRect(c * 48 + off + 2, r * rh + 2, 44, rh - 4);
          }
        }
      }, 1.5, 1.5),
      roughness: 0.88,
      metalness: 0.02,
    }),
    clapboardSage: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#8fa394', 'rgba(42,60,48,0.22)', 10), // Taisho-retro sage wood siding (post office)
      roughness: 0.82,
      metalness: 0.02,
    }),
    clapboardBlue: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#738896', 'rgba(30,44,54,0.22)', 10), // Showa pale slate-blue kanban facade
      roughness: 0.82,
      metalness: 0.04,
    }),
    charredCedar: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#332924', 'rgba(12,8,6,0.34)', 10), // Yakisugi dark charred cedar (bookstore)
      roughness: 0.84,
      metalness: 0.04,
    }),
    roofTerracotta: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8f4b3b';
        ctx.fillRect(0, 0, w, h);
        for (let c = 0; c < 12; c++) {
          ctx.fillStyle = c % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,190,0.08)';
          ctx.fillRect((c * w) / 12, 0, w / 12, h);
        }
        for (let r = 0; r < 8; r++) {
          ctx.fillStyle = 'rgba(30,12,8,0.28)';
          ctx.fillRect(0, (r * h) / 8, w, 2.5);
        }
      }, 2, 1.5),
      roughness: 0.64,
      metalness: 0.08,
    }),
    roofCopperPatina: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#5c8577';
        ctx.fillRect(0, 0, w, h);
        for (let c = 0; c < 10; c++) {
          ctx.fillStyle = c % 2 === 0 ? 'rgba(25,45,38,0.16)' : 'rgba(210,240,228,0.12)';
          ctx.fillRect((c * w) / 10, 0, w / 10, h);
        }
      }, 2, 1.5),
      roughness: 0.48,
      metalness: 0.34,
    }),
    roofThatchWarm: new THREE.MeshStandardMaterial({
      map: createWoodTexture('#7d7058', 'rgba(48,40,28,0.28)', 14), // Teahouse rustic hinoki-bark / moss thatch roof
      roughness: 0.92,
      metalness: 0.0,
    }),
    roofSlateBlue: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#47596b';
        ctx.fillRect(0, 0, w, h);
        for (let c = 0; c < 12; c++) {
          ctx.fillStyle = c % 2 === 0 ? 'rgba(15,24,34,0.2)' : 'rgba(200,220,240,0.08)';
          ctx.fillRect((c * w) / 12, 0, w / 12, h);
        }
      }, 2, 1.5),
      roughness: 0.58,
      metalness: 0.2,
    }),
    awningBakery: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(128, 128, (ctx, w, h) => {
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#b86c43' : '#f2eadb';
          ctx.fillRect((i * w) / 8, 0, w / 8, h);
        }
      }),
      roughness: 0.88,
    }),
    awningBook: new THREE.MeshStandardMaterial({
      color: 0x3b4d63,
      roughness: 0.9,
    }),
    tileBlue: new THREE.MeshStandardMaterial({
      color: 0x6f94a6, // Sento bathhouse sky-blue ceramic tile trim
      roughness: 0.35,
      metalness: 0.08,
    }),
    goldAccent: new THREE.MeshStandardMaterial({
      color: 0xcfa455, // Shrine finials & clock trim
      roughness: 0.38,
      metalness: 0.55,
    }),
    clockFace: new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#f5f0e4';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3d362e';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2, 26);
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + 24, h / 2 + 10);
        ctx.stroke();
      }),
      roughness: 0.5,
    }),
    lanternRed: new THREE.MeshStandardMaterial({
      color: 0xd94c3d,
      emissive: new THREE.Color(0xff5a36),
      emissiveIntensity: 0.25,
      roughness: 0.55,
    }),
    norenSento: new THREE.MeshStandardMaterial({
      map: createSignTexture('#385370', '#f4efe2', ['ゆ'], '#385370'),
      roughness: 0.9,
    }),
    norenIzakaya: new THREE.MeshStandardMaterial({
      map: createSignTexture('#9c3b32', '#f7efe0', ['麺・酒'], '#9c3b32'),
      roughness: 0.9,
    }),
    // Soft painted contact-shadow & dusk ground-glow materials
    contactShadow: new THREE.MeshBasicMaterial({
      map: makeCanvasTexture(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 62);
        g.addColorStop(0, 'rgba(32, 36, 22, 0.34)');
        g.addColorStop(0.65, 'rgba(32, 36, 22, 0.16)');
        g.addColorStop(1, 'rgba(32, 36, 22, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
      transparent: true,
      depthWrite: false,
    }),
    duskGlowPool: new THREE.MeshBasicMaterial({
      map: makeCanvasTexture(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, 62);
        g.addColorStop(0, 'rgba(255, 190, 96, 0.62)');
        g.addColorStop(0.5, 'rgba(255, 165, 72, 0.22)');
        g.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    steamPuff: new THREE.MeshStandardMaterial({
      color: 0xf4f0e8,
      transparent: true,
      opacity: 0.55,
      roughness: 1.0,
      depthWrite: false,
    }),
    teaRedCloth: new THREE.MeshStandardMaterial({
      color: 0x9c3d38, // traditional red tea-bench cloth (緋毛氈)
      roughness: 0.92,
      metalness: 0.0,
    }),
    norenTea: new THREE.MeshStandardMaterial({
      color: 0x5d7856, // matcha green noren
      roughness: 0.92,
      metalness: 0.0,
    }),
    norenBook: new THREE.MeshStandardMaterial({
      color: 0x3b495c, // deep kon-iro indigo noren
      roughness: 0.92,
      metalness: 0.0,
    }),
    signTea: new THREE.MeshStandardMaterial({
      map: createSignTexture('#eef0e4', '#3d5438', ['甘味', '茶屋'], '#6b8262'),
      roughness: 0.72,
      metalness: 0.02,
    }),
    signBook: new THREE.MeshStandardMaterial({
      map: createSignTexture('#ebe5d8', '#333b47', ['古書', '文林堂'], '#526173'),
      roughness: 0.72,
      metalness: 0.02,
    }),
    signPost: new THREE.MeshStandardMaterial({
      map: createSignTexture('#f3ece0', '#a83c30', ['〒', '小町郵便'], '#b04638'),
      roughness: 0.72,
      metalness: 0.02,
    }),
    gravelSand: new THREE.MeshStandardMaterial({
      color: 0xd8d2c5, // karesansui pale raked gravel
      roughness: 0.95,
      metalness: 0.0,
    }),
    mapleRed: new THREE.MeshStandardMaterial({
      color: 0xb8523b,
      roughness: 0.86,
      metalness: 0.0,
    }),
    mapleAmber: new THREE.MeshStandardMaterial({
      color: 0xcf7844,
      roughness: 0.86,
      metalness: 0.0,
    }),
    bambooStem: new THREE.MeshStandardMaterial({
      color: 0x6f8c54,
      roughness: 0.65,
      metalness: 0.02,
    }),
    bambooLeaf: new THREE.MeshStandardMaterial({
      color: 0x5c7c49,
      roughness: 0.85,
      metalness: 0.0,
    }),
    bookPalette: [
      new THREE.MeshStandardMaterial({ color: 0x4c6278, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xa6634b, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x6c7c5a, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xc29e63, roughness: 0.85 }),
    ],
    // Traditional Japanese Kimono / Yukata resident palette (和色)
    skin: new THREE.MeshStandardMaterial({ color: 0xf0d6be, roughness: 0.78 }),
    hairDark: new THREE.MeshStandardMaterial({ color: 0x24201e, roughness: 0.84 }),
    kimonoCollar: new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.85 }),
    kanzashiRed: new THREE.MeshStandardMaterial({ color: 0xc45349, roughness: 0.55 }),
    getaWood: new THREE.MeshStandardMaterial({ color: 0xb89266, roughness: 0.78 }),
    kimonoFabrics: [
      { body: new THREE.MeshStandardMaterial({ color: 0x4c748a, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0xc8934b, roughness: 0.82 }) }, // 浅葱 + 金茶
      { body: new THREE.MeshStandardMaterial({ color: 0xbd7378, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.82 }) }, // 樱茜 + 绀青
      { body: new THREE.MeshStandardMaterial({ color: 0x5f7d64, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0xc2654c, roughness: 0.82 }) }, // 若竹 + 柿红
      { body: new THREE.MeshStandardMaterial({ color: 0x35465e, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0xd4be94, roughness: 0.82 }) }, // 绀青 + 生成白
      { body: new THREE.MeshStandardMaterial({ color: 0x806c91, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0xc99c58, roughness: 0.82 }) }, // 藤紫 + 山吹
      { body: new THREE.MeshStandardMaterial({ color: 0xc98a5b, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0x475c4e, roughness: 0.82 }) }, // 朽叶 + 苔绿
      { body: new THREE.MeshStandardMaterial({ color: 0xe2dac8, roughness: 0.86 }), obi: new THREE.MeshStandardMaterial({ color: 0xa6463d, roughness: 0.82 }) }, // 象牙白 + 茜红
    ],
    wagasaRed: new THREE.MeshStandardMaterial({ color: 0xb54b42, roughness: 0.72 }),
    wagasaIndigo: new THREE.MeshStandardMaterial({ color: 0x3f5870, roughness: 0.72 }),
    paperBag: new THREE.MeshStandardMaterial({ color: 0xd4b589, roughness: 0.85 }),
  };

  return mats;
}
