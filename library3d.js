/* Cyber private-library backdrop for the asset-engine visual ad.
   Deterministic: window.__library.update(t) is driven by an external clock. */
import * as THREE from './vendor/three.module.min.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';

const W = 1920, H = 1080;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function imgUrl(name) {
  return new URL('assets/library/' + name, import.meta.url).href;
}
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('image load failed: ' + url));
    im.src = url;
  });
}

/* ---------- camera keys ---------- */
const CAM_KEYS = [
  { t: 0,    pos: [0, 1.66, 11],     look: [0, 2.02, -28],    fov: 48, roll: 0 },
  { t: 7.5,  pos: [0, 1.70, 1],      look: [0, 1.95, -31],    fov: 51, roll: 0 },
  { t: 10.8, pos: [0.5, 1.85, -4],   look: [-0.8, 2.0, -30],  fov: 57, roll: 0.025 },
  { t: 18.3, pos: [0, 1.72, -10],    look: [0, 1.9, -37],     fov: 50, roll: 0 },
  { t: 25,   pos: [0, 1.78, -16],    look: [0, 1.92, -43],    fov: 51, roll: 0 },
  { t: 29.2, pos: [0, 1.72, -21],    look: [0, 1.9, -48],     fov: 52, roll: 0 },
  { t: 33.3, pos: [-0.8, 1.85, -23], look: [0.9, 1.8, -36],   fov: 52, roll: -0.012 },
  { t: 40,   pos: [0, 1.74, -28],    look: [0, 1.94, -50],    fov: 52, roll: 0 },
  { t: 46.7, pos: [0.8, 1.82, -33],  look: [-0.7, 2.0, -48],  fov: 53, roll: 0.01 },
  { t: 53.3, pos: [0, 1.78, -38],    look: [0, 2.0, -56],     fov: 54, roll: 0 },
  { t: 60,   pos: [-0.9, 1.9, -42],  look: [0.8, 2.1, -58],   fov: 53, roll: -0.012 },
  { t: 65,   pos: [0, 1.76, -46],    look: [0, 2.0, -64],     fov: 54, roll: 0 },
  { t: 70.8, pos: [-1.5, 1.92, -48.5], look: [-4.1, 2.25, -56.3], fov: 54, roll: 0.015 },
  { t: 76.7, pos: [0, 1.86, -53],    look: [0, 2.0, -72],     fov: 52, roll: 0 },
  { t: 86.7, pos: [0, 2.0, -58],     look: [0, 2.15, -78],    fov: 52, roll: 0 },
  { t: 95,   pos: [0, 2.85, -64],    look: [0, 2.05, -86],    fov: 55, roll: 0 },
  { t: 100,  pos: [0, 3.35, -70],    look: [0, 2.2, -100],    fov: 52, roll: 0 },
];

function sampleCam(t) {
  const K = CAM_KEYS;
  let i = 0;
  while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(K.length - 1, i + 2)];
  const dt = Math.max(1e-5, k2.t - k1.t);
  const u = clamp((t - k1.t) / dt);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  function herm(a, b, c, d) {
    const m0 = (b - a) / Math.max(1e-5, k1.t - (i > 0 ? k0.t : k1.t - 1));
    const m1 = (d - c) / Math.max(1e-5, (i + 2 < K.length ? k3.t : k2.t + 1) - k2.t);
    return h00 * b + h10 * dt * m0 + h01 * c + h11 * dt * m1;
  }
  const pos = [0, 1, 2].map(j => herm(i > 0 ? k0.pos[j] : k1.pos[j], k1.pos[j], k2.pos[j], i + 2 < K.length ? k3.pos[j] : k2.pos[j]));
  const look = [0, 1, 2].map(j => herm(i > 0 ? k0.look[j] : k1.look[j], k1.look[j], k2.look[j], i + 2 < K.length ? k3.look[j] : k2.look[j]));
  const e = u * u * (3 - 2 * u);
  return { pos, look, fov: lerp(k1.fov, k2.fov, e), roll: lerp(k1.roll, k2.roll, e) };
}

/* ---------- procedural textures ---------- */
function makeDotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,.65)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeCardTexture(img, label, sub) {
  const cw = 1024, ch = 680;
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = '#03101a'; g.fillRect(0, 0, cw, ch);
  // faint grid
  g.strokeStyle = 'rgba(80,200,240,.10)'; g.lineWidth = 1;
  for (let x = 32; x < cw; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); }
  for (let y = 32; y < ch; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke(); }
  // image area
  const ix = 34, iy = 32, iw = cw - 68, ih = ch - 122;
  g.fillStyle = '#020810'; g.fillRect(ix, iy, iw, ih);
  const ar = img.width / img.height, target = iw / ih;
  let dw, dh, dx, dy;
  if (ar > target) { dh = ih; dw = ih * ar; dx = ix; dy = iy; if (dw > iw) { dw = iw; dh = iw / ar; dx = ix; dy = iy + (ih - dh) / 2; } }
  else { dw = iw; dh = iw / ar; dx = ix; dy = iy; if (dh > ih) { dh = ih; dw = ih * ar; dy = iy; dx = ix + (iw - dw) / 2; } }
  g.save();
  g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
  g.drawImage(img, dx, dy, dw, dh);
  // scanline veil & gradient
  const grad = g.createLinearGradient(0, iy, 0, iy + ih);
  grad.addColorStop(0, 'rgba(4,20,32,.05)'); grad.addColorStop(0.7, 'rgba(4,20,32,.10)'); grad.addColorStop(1, 'rgba(2,10,18,.55)');
  g.fillStyle = grad; g.fillRect(ix, iy, iw, ih);
  g.fillStyle = 'rgba(80,230,255,.06)';
  for (let y = iy; y < iy + ih; y += 4) g.fillRect(ix, y, iw, 1);
  g.restore();
  // neon border
  g.strokeStyle = 'rgba(126,247,255,.95)'; g.lineWidth = 4; g.strokeRect(14, 14, cw - 28, ch - 28);
  g.strokeStyle = 'rgba(126,247,255,.35)'; g.lineWidth = 1; g.strokeRect(28, 28, cw - 56, ch - 56);
  // corner ticks
  g.strokeStyle = '#ffffff'; g.lineWidth = 5;
  const tk = 28;
  [[14, 14, 1, 1], [cw - 14, 14, -1, 1], [14, ch - 14, 1, -1], [cw - 14, ch - 14, -1, -1]].forEach(([x, y, sx, sy]) => {
    g.beginPath(); g.moveTo(x + sx * tk, y); g.lineTo(x, y); g.lineTo(x, y + sy * tk); g.stroke();
  });
  // caption
  g.fillStyle = '#dffbff';
  g.font = '700 30px "JetBrains Mono", monospace';
  g.textBaseline = 'middle';
  g.fillText(label, 40, ch - 58);
  if (sub) {
    g.fillStyle = 'rgba(255,184,92,.95)';
    g.font = '600 21px "JetBrains Mono", monospace';
    g.textAlign = 'right';
    g.fillText(sub, cw - 42, ch - 58);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export async function createLibrary(canvasEl) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02060c);
  scene.fog = new THREE.FogExp2(0x02060c, 0.0135);

  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 240);

  const dotTex = makeDotTexture();

  /* ---------- materials ---------- */
  const bodyMat = new THREE.MeshBasicMaterial();
  const spineMat = new THREE.MeshBasicMaterial();
  const edgeMat = new THREE.MeshBasicMaterial();
  const frameMat = new THREE.MeshBasicMaterial({ color: 0x06131f });
  const wallMat = new THREE.MeshBasicMaterial({ color: 0x020b13 });

  /* ---------- corridor geometry ---------- */
  const Z_START = 10.0, BAY = 3.4, NBAYS = 36;
  const SHELF_Y = [0.08, 1.00, 1.92, 2.84, 3.76, 4.70];
  const EMPTY_BAY = { side: -1, i: 19 }; // left gallery gap used in the honesty beat
  const rnd = mulberry32(20261226);

  const bodyM = [], bodyC = [], spineM = [], spineC = [];
  const plankM = [], plankC = [], edgeM = [], edgeC = [], uprightM = [], uprightC = [], vEdgeM = [], vEdgeC = [];

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const C = (r, g, b) => new THREE.Color(r, g, b);

  function pushInst(M, Cc, x, y, z, sx, sy, sz, col) {
    M.compose(v3.set(x, y, z), q.identity(), s3.set(sx, sy, sz));
    Cc.push(col);
    return M.clone();
  }

  const spinePalette = [
    [0.035, 0.15, 0.21], [0.028, 0.11, 0.16], [0.045, 0.18, 0.25],
    [0.30, 0.72, 0.88], [0.16, 0.42, 0.56], [0.82, 0.46, 0.17],
    [0.78, 0.24, 0.45], [0.44, 0.56, 0.65], [0.07, 0.27, 0.25],
  ];

  for (let bi = 0; bi < NBAYS; bi++) {
    const zc = Z_START - (bi + 0.5) * BAY;
    const z0 = zc - BAY / 2, z1 = zc + BAY / 2;
    for (const side of [-1, 1]) {
      const empty = (side === EMPTY_BAY.side && bi === EMPTY_BAY.i);
      // shelf planks + neon front edge
      for (let k = 0; k < SHELF_Y.length; k++) {
        plankM.push(pushInst(m4, plankC, side * 4.62, SHELF_Y[k] - 0.03, zc, 0.66, 0.06, BAY - 0.04, C(0.035, 0.06, 0.085)));
        const warm = (bi % 7 === 3) || (bi === EMPTY_BAY.i);
        const ec = empty ? C(0.85, 0.45, 0.14) : (warm ? C(0.52, 0.30, 0.10) : C(0.06, 0.29, 0.39));
        edgeM.push(pushInst(m4, edgeC, side * 4.292, SHELF_Y[k] - 0.012, zc, 0.016, 0.022, BAY * 0.96, ec));
      }
      // vertical upright at start boundary of each bay
      const zu = z1;
      uprightM.push(pushInst(m4, uprightC, side * 4.62, 2.35, zu, 0.66, 4.7, 0.06, C(0.03, 0.05, 0.075)));
      vEdgeM.push(pushInst(m4, vEdgeC, side * 4.292, 2.35, zu, 0.016, 4.64, 0.02, empty ? C(0.55, 0.30, 0.12) : C(0.06, 0.30, 0.40)));
      // final upright at corridor end
      if (bi === NBAYS - 1) {
        uprightM.push(pushInst(m4, uprightC, side * 4.62, 2.35, z0, 0.66, 4.7, 0.06, C(0.03, 0.05, 0.075)));
        vEdgeM.push(pushInst(m4, vEdgeC, side * 4.292, 2.35, z0, 0.016, 4.64, 0.02, C(0.06, 0.30, 0.40)));
      }
      if (empty) continue;

      // books
      for (let k = 0; k < 5; k++) {
        const yb = SHELF_Y[k] + 0.022;
        let z = z0 + 0.10 + rnd() * 0.05;
        while (z < z1 - 0.14) {
          const th = 0.045 + rnd() * 0.078;
          if (z + th > z1 - 0.08) break;
          const gap = 0.008 + rnd() * 0.032;
          const h = 0.50 + rnd() * 0.30;
          const dep = 0.34 + rnd() * 0.08;
          const zc2 = z + th / 2;
          const dark = 0.035 + rnd() * 0.055;
          bodyM.push(pushInst(m4, bodyC, side * (4.30 + dep / 2), yb + h / 2, zc2, dep, h, th * 0.96, C(dark * 0.55, dark * 1.15, dark * 1.65)));
          let pc;
          const roll = rnd();
          if (roll < 0.68) pc = spinePalette[Math.floor(rnd() * 3)];
          else if (roll < 0.86) pc = spinePalette[4];
          else if (roll < 0.93) pc = spinePalette[3];
          else if (roll < 0.965) pc = spinePalette[5];
          else if (roll < 0.985) pc = spinePalette[6];
          else pc = spinePalette[7];
          const bright = 0.55 + rnd() * 0.6;
          spineM.push(pushInst(m4, spineC, side * 4.286, yb + h / 2, zc2, 0.020, h * 0.92, th * 0.74, C(pc[0] * bright, pc[1] * bright, pc[2] * bright)));
          z += th + gap;
        }
      }
    }
  }

  function instanced(mats, cols, outerMat, geo = new THREE.BoxGeometry(1, 1, 1)) {
    const im = new THREE.InstancedMesh(geo, outerMat, mats.length);
    for (let i = 0; i < mats.length; i++) {
      im.setMatrixAt(i, mats[i]);
      if (cols) im.setColorAt(i, cols[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    scene.add(im);
    return im;
  }
  const bodyMesh = instanced(bodyM, bodyC, bodyMat);
  const spineMesh = instanced(spineM, spineC, spineMat);
  instanced(plankM, plankC, frameMat);
  instanced(uprightM, uprightC, frameMat);
  const edgeMesh = instanced(edgeM, edgeC, edgeMat);
  instanced(vEdgeM, vEdgeC, edgeMat);

  // back walls
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(150, 7.5), wallMat);
    wall.position.set(side * 4.94, 2.5, -52);
    wall.rotation.y = side * Math.PI / 2;
    wall.material.side = THREE.DoubleSide;
    scene.add(wall);
  }

  /* floor (glowing grid + center path) */
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uReveal: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform vec3 uCam; uniform float uReveal; varying vec3 vW;
      void main(){
        vec2 q = vec2(vW.x * 0.50, vW.z * 0.42);
        vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
        float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);
        float dist = length(vW.xz - uCam.xz);
        float fade = smoothstep(78.0, 4.0, dist);
        float center = exp(-pow(vW.x * 0.62, 2.0));
        float sideG = exp(-pow((4.35 - abs(vW.x)) * 1.6, 2.0));
        vec3 col = vec3(0.003, 0.008, 0.014);
        col += vec3(0.07, 0.58, 0.78) * line * fade * (0.30 + 0.38 * uReveal);
        col += vec3(0.025, 0.22, 0.32) * center * fade * (0.22 + 0.25 * uReveal);
        col += vec3(0.70, 0.38, 0.10) * sideG * fade * 0.10;
        col *= (0.22 + 0.78 * uReveal);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15, 155), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -52);
  scene.add(floor);

  /* ceiling beams + light bars */
  const ceilM = [], ceilC = [], barM = [], barC = [];
  for (let z = 8; z > -114; z -= 6.8) {
    ceilM.push(pushInst(m4, ceilC, 0, 5.48, z, 10.4, 0.12, 0.20, C(0.03, 0.055, 0.08)));
    barM.push(pushInst(m4, barC, 0, 5.34, z, 2.4, 0.035, 0.07, C(0.55, 1.55, 1.85)));
  }
  instanced(ceilM, ceilC, frameMat);
  const barMesh = instanced(barM, barC, new THREE.MeshBasicMaterial({ toneMapped: false }));

  // soft halos under ceiling bars
  const haloMat = new THREE.SpriteMaterial({ map: dotTex, color: 0x7eeeff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let z = 8; z > -114; z -= 6.8) {
    const s = new THREE.Sprite(haloMat);
    s.position.set(0, 5.05, z); s.scale.set(3.0, 1.8, 1);
    scene.add(s);
  }

  /* particles */
  const dustGeo = new THREE.BufferGeometry();
  const DUST_N = 1600;
  const dustPos = new Float32Array(DUST_N * 3);
  const rd = mulberry32(909);
  for (let i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = (rd() - 0.5) * 9.0;
    dustPos[i * 3 + 1] = 0.2 + rd() * 4.9;
    dustPos[i * 3 + 2] = 12 - rd() * 128;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.048, map: dotTex, color: 0x8ef4ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  const dustGeo2 = new THREE.BufferGeometry();
  const DUST2_N = 520;
  const dustPos2 = new Float32Array(DUST2_N * 3);
  for (let i = 0; i < DUST2_N; i++) {
    dustPos2[i * 3] = (rd() - 0.5) * 8.4;
    dustPos2[i * 3 + 1] = 0.2 + rd() * 4.6;
    dustPos2[i * 3 + 2] = 12 - rd() * 128;
  }
  dustGeo2.setAttribute('position', new THREE.BufferAttribute(dustPos2, 3));
  const dustMat2 = new THREE.PointsMaterial({ size: 0.045, map: dotTex, color: 0xffc27a, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const dust2 = new THREE.Points(dustGeo2, dustMat2);
  scene.add(dust2);

  /* end-of-aisle seal */
  const sealIm = await loadImage(imgUrl('seal_universitas.png'));
  const sealTex = new THREE.CanvasTexture(sealIm);
  sealTex.colorSpace = THREE.SRGBColorSpace;
  const sealGroup = new THREE.Group();
  sealGroup.position.set(0, 2.52, -106.5);
  const sealHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0x3fd8ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
  sealHalo.scale.set(25, 25, 1); sealHalo.position.z = -0.5; sealGroup.add(sealHalo);
  const sealMat = new THREE.MeshBasicMaterial({ map: sealTex, transparent: true, color: 0x9ff4ff, opacity: 0.92, depthWrite: false, toneMapped: false });
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), sealMat);
  sealGroup.add(seal);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.5, 1.8), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(5.75, 0.035, 8, 128), ringMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.018, 8, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.72, 0.28), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sealGroup.add(ring1, ring2);
  scene.add(sealGroup);

  /* floating image cards */
  const cardDefs = [
    { file: 'caxton.jpg',           label: '#93 · CAXTON · PD',         sub: '1489 / PRINT', x: -2.50, y: 2.46, z: -4.2,  w: 2.15, ry: 0.34, rz: -0.025 },
    { file: 'seal_universitas.png', label: 'UNIVERSITAS · 1292',         sub: 'SEAL / PD',    x: 2.50,  y: 2.20, z: -10.5, w: 1.65, ry: -0.34, rz: 0.02 },
    { file: 'book_hours.jpg',       label: 'BOOK OF HOURS',             sub: 'CC0',          x: -2.45, y: 2.78, z: -17.2, w: 1.50, ry: 0.32, rz: 0.03 },
    { file: 'paris_doctors.jpg',    label: '#54 · PARIS DOCTORS · PD',  sub: 'UNIVERSITY',   x: 2.52,  y: 2.48, z: -23.5, w: 1.58, ry: -0.32, rz: -0.025 },
    { file: 'lecture.jpg',          label: 'LECTURE · BOLOGNA',         sub: 'PD',           x: -2.52, y: 2.32, z: -30.0, w: 2.00, ry: 0.34, rz: -0.02 },
    { file: 'bulla.jpg',            label: '#62 · PAPAL BULLA',         sub: 'CC BY 2.0',    x: 2.50,  y: 2.86, z: -37.2, w: 1.82, ry: -0.34, rz: 0.02 },
    { file: 'decretum.jpg',         label: 'DECRETUM · PD',             sub: 'MANUSCRIPT',   x: -2.48, y: 2.52, z: -44.0, w: 1.48, ry: 0.31, rz: 0.025 },
    { file: 'rose_window.jpg',      label: 'ROSE WINDOW · PD',          sub: 'GOTHIC',       x: 2.48,  y: 2.68, z: -50.8, w: 1.46, ry: -0.31, rz: -0.02 },
  ];
  const cards = [];
  for (let ci = 0; ci < cardDefs.length; ci++) {
    const d = cardDefs[ci];
    const im = await loadImage(imgUrl(d.file));
    const tex = makeCardTexture(im, d.label, d.sub);
    const h = d.w * 680 / 1024;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.w, h), mat);
    mesh.position.set(d.x, d.y, d.z);
    mesh.rotation.set(0, d.ry, d.rz);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: ci % 3 === 1 ? 0xffc27a : 0x66ebff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.set(d.w * 2.5, h * 2.6, 1);
    glow.position.set(0, 0, -0.25);
    mesh.add(glow);
    scene.add(mesh);
    cards.push({ mesh, base: { x: d.x, y: d.y, z: d.z, ry: d.ry, rz: d.rz }, phase: ci * 1.31, mat });
  }

  /* post-processing */
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  const renderPass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.62, 0.52, 0.80);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(outputPass);

  const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();

  function update(t) {
    const K = sampleCam(t);
    const reveal = smooth(0, 5.2, t);
    // chaos camera shake
    let shakeEnv = 0;
    if (t > 7.5 && t < 18.5) {
      shakeEnv = smooth(7.5, 8.8, t) * (1 - smooth(17.4, 18.5, t));
    }
    const sx = Math.sin(t * 21.7) * 0.055 + Math.sin(t * 37.1) * 0.028;
    const sy = Math.cos(t * 17.3) * 0.040 + Math.sin(t * 29.9) * 0.018;
    const pos = K.pos.slice(), look = K.look.slice();
    pos[0] += Math.sin(t * 0.17) * 0.05 + sx * shakeEnv;
    pos[1] += Math.sin(t * 0.21) * 0.025 + sy * shakeEnv;
    look[0] += Math.sin(t * 0.12) * 0.08 + sx * shakeEnv * 0.8;
    look[1] += Math.sin(t * 0.16) * 0.04 + sy * shakeEnv * 0.8;
    let roll = K.roll + Math.sin(t * 0.13) * 0.002 + Math.sin(t * 13.7) * 0.012 * shakeEnv;
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(look[0], look[1], look[2]);
    camera.rotateZ(roll);
    camera.fov = K.fov;
    camera.updateProjectionMatrix();

    // reveal ramp
    const glow = 0.18 + 0.82 * reveal;
    bodyMat.color.setScalar(0.35 + 0.65 * reveal);
    spineMat.color.setScalar(glow);
    edgeMat.color.setScalar(glow);
    barMesh.material.color.setScalar(glow);
    floorMat.uniforms.uReveal.value = reveal;
    floorMat.uniforms.uCam.value.set(pos[0], pos[1], pos[2]);
    dustMat.opacity = 0.55 * reveal;
    dustMat2.opacity = 0.36 * reveal;
    haloMat.opacity = 0.22 * reveal;
    sealHalo.material.opacity = 0.32 * reveal;
    sealMat.opacity = 0.92 * reveal;
    ringMat.opacity = 0.85 * reveal;
    sealGroup.rotation.z = Math.sin(t * 0.11) * 0.04;
    seal.rotation.z = t * 0.028;
    ring1.rotation.z = -t * 0.045;
    ring2.rotation.z = t * 0.032;
    ring1.scale.setScalar(1 + Math.sin(t * 0.7) * 0.015);
    bloom.strength = 0.12 + 0.52 * smooth(0, 5.5, t);
    // slight bloom lift in the finale
    bloom.strength += 0.08 * smooth(92, 98.5, t);

    // cards bob
    for (const c of cards) {
      const b = c.base;
      c.mesh.position.set(b.x, b.y + Math.sin(t * 0.55 + c.phase) * 0.075, b.z);
      c.mesh.rotation.y = b.ry + Math.sin(t * 0.33 + c.phase) * 0.055;
      c.mesh.rotation.z = b.rz + Math.sin(t * 0.42 + c.phase * 1.4) * 0.018;
      c.mat.color.setScalar(0.55 + 0.45 * reveal);
    }

    dust.rotation.y = Math.sin(t * 0.035) * 0.012;
    dust.position.y = Math.sin(t * 0.16) * 0.06;
    dust2.rotation.y = -Math.sin(t * 0.028) * 0.01;

    composer.render();
  }

  window.__library = { update, renderer, scene, camera, bloom };
  return { update, renderer, scene, camera, bloom };
}
