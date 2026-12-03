// The 3D world for the landmine short: Otto's farm, props, vehicles and lighting states.
import * as THREE from 'three';
import { rng } from './textures.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const std = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...p); m.rotation.set(...r); return m; };
const cyl = (rt, rb, h, mat, p = [0, 0, 0], r = [0, 0, 0], seg = 24) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(...p); m.rotation.set(...r); return m; };

function canvasTex(draw, size = 512, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
}
let _grassTex = null, _dirtTex = null;
const grassTex = () => _grassTex || (_grassTex = (() => { const r = rng(5); return (rep) => canvasTex((g, s) => {
  g.fillStyle = '#6fa443'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) { const k = r(); g.fillStyle = k < 0.5 ? `rgba(60,110,40,${0.2 + r() * 0.3})` : k < 0.85 ? `rgba(150,190,80,${0.2 + r() * 0.3})` : `rgba(120,100,60,${0.2 + r() * 0.2})`; g.fillRect(r() * s, r() * s, 2 + r() * 5, 2 + r() * 5); }
}, 512, rep); })());
const dirtTex = () => _dirtTex || (_dirtTex = (() => { const r = rng(9); return (rep) => canvasTex((g, s) => {
  g.fillStyle = '#a07a4c'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? `rgba(80,55,30,${0.15 + r() * 0.3})` : `rgba(200,170,120,${0.15 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * s, r() * s, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
}, 512, rep); })());

// ---------- meadow: grass ground, a dirt path along x at z = pathZ, grass tufts and flowers ----------
export function meadow(scene, { pathZ = 0, pathW = 0.9, radius = 60, tufts = 2600, area = 12, seed = 3, clear = [], flowers = 0, spring = 0, behind = false, front = false } = {}) {
  scene.traverse(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const g = new THREE.Group();
  // behind = true: only the half behind a cut-away face (z < 0), so nothing hides the section
  const gg = behind ? new THREE.PlaneGeometry(radius * 2, radius).translate(0, radius / 2, 0) : front ? new THREE.PlaneGeometry(radius * 2, radius).translate(0, -radius / 2, 0) : new THREE.CircleGeometry(radius, 96);
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: grassTex()([radius / 1.5, radius / 1.5]), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.004; ground.receiveShadow = true; g.add(ground);
  if (pathW > 0 && !front) {
    const path = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, pathW, 200, 4), new THREE.MeshStandardMaterial({ map: dirtTex()([radius, 1]), roughness: 1, transparent: true }));
    // ragged edges
    const pa = path.geometry.attributes.position; const r0 = rng(seed + 4);
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (Math.abs(y) > pathW * 0.45) pa.setY(i, y + (r0() - 0.5) * 0.18); }
    path.rotation.x = -Math.PI / 2; path.position.set(0, 0.002, pathZ); path.receiveShadow = true; g.add(path);
  }
  const r = rng(seed);
  const geo = new THREE.ConeGeometry(0.018, 0.2, 4); geo.translate(0, 0.1, 0);
  const im = new THREE.InstancedMesh(geo, std(0xffffff, 0.9), tufts * 4);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  let n = 0;
  for (let i = 0; i < tufts; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * area, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (pathW > 0 && Math.abs(z - pathZ) < pathW * 0.55) continue;
    if (behind && z > -0.06) continue;
    if (front && z < 0.06) continue;
    if (clear.some(([cx, cz, cr]) => (x - cx) ** 2 + (z - cz) ** 2 < cr * cr)) continue;
    for (let k = 0; k < 4; k++) {
      e.set((r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.6); q.setFromEuler(e); const s = 0.6 + r() * 0.9;
      m.compose(new THREE.Vector3(x + (r() - 0.5) * 0.08, 0, z + (r() - 0.5) * 0.08), q, new THREE.Vector3(s, s * (0.7 + r()), s));
      im.setMatrixAt(n, m); im.setColorAt(n, col.setHSL(0.24 + r() * 0.06, 0.5, 0.28 + r() * 0.14)); n++;
    }
  }
  im.count = n; im.castShadow = true; im.receiveShadow = true; g.add(im);
  if (flowers) {
    const fg = new THREE.SphereGeometry(0.035, 8, 6); const fm = new THREE.InstancedMesh(fg, std(0xffffff, 0.6), flowers);
    for (let i = 0; i < flowers; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * area * 0.7; const x = Math.cos(a) * d, z = behind ? -Math.abs(Math.sin(a) * d) - 0.06 : Math.sin(a) * d;
      m.compose(new THREE.Vector3(x, 0.16 + r() * 0.06, z), q.identity(), new THREE.Vector3(1, 1, 1)); fm.setMatrixAt(i, m);
      fm.setColorAt(i, col.set([0xffe04a, 0xffffff, 0xff7ab0, 0xb08cff][Math.floor(r() * 4)]));
    }
    g.add(fm);
  }
  scene.add(g);
  return g;
}

// ---------- farm buildings and landscape ----------
export function barn({ color = 0xb13a2e } = {}) {
  const g = new THREE.Group();
  const wall = std(color, 0.85), trim = std(0xf3efe6, 0.7), roofM = std(0x55585e, 0.6);
  g.add(box(4, 3, 5, wall, [0, 1.5, 0]));
  const tri = new THREE.Shape([new THREE.Vector2(-2.15, 0), new THREE.Vector2(2.15, 0), new THREE.Vector2(0, 1.7)]);
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 5, bevelEnabled: false }), wall); gable.position.set(0, 3, -2.5); g.add(gable);
  // roof planes (the right-hand one is where the wheel lands: centre at roofSpot)
  const slope = Math.atan2(1.7, 2.15), len = Math.hypot(2.15, 1.7) + 0.35;
  for (const s of [-1, 1]) { const r = box(len, 0.12, 5.4, roofM, [s * 1.08, 3.92, 0], [0, 0, -s * slope]); g.add(r); }
  g.add(box(2.0, 2.2, 0.08, trim, [0, 1.1, 2.52])); g.add(box(1.8, 2.0, 0.1, std(0x8a2a22), [0, 1.05, 2.55]));
  for (const a of [-1, 1]) g.add(box(0.12, 2.6, 0.12, trim, [a * 0.95, 1.05, 2.6], [0, 0, a * 0.65]));
  g.add(box(0.9, 0.7, 0.1, trim, [0, 3.7, 2.55])); g.add(box(0.75, 0.55, 0.12, std(0x2b2b30), [0, 3.7, 2.56]));
  g.roofSpot = new THREE.Vector3(1.05, 3.95, 0.3); g.roofSlope = slope;
  return shadow(g);
}
export function farmhouse() {
  const g = new THREE.Group();
  g.add(box(4.5, 2.8, 3.5, std(0xf1ebdc, 0.8), [0, 1.4, 0]));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), std(0x6b3a2e, 0.7)); roof.position.y = 3.7; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8); g.add(roof);
  for (const x of [-1.3, 1.3]) { g.add(box(0.8, 0.8, 0.06, std(0xffe6a8, 0.4, { emissive: 0x332200 }), [x, 1.6, 1.76])); g.add(box(0.95, 0.12, 0.08, std(0x3d6b8f), [x, 2.05, 1.78])); }
  g.add(box(0.8, 1.6, 0.06, std(0x3d6b8f), [0, 0.8, 1.76]));
  g.add(box(0.3, 1.2, 0.3, std(0x8a5a40), [1.4, 4.0, 0]));
  return shadow(g);
}
export function tree(seed = 1, s = 1) {
  const r = rng(seed); const g = new THREE.Group();
  g.add(cyl(0.12 * s, 0.18 * s, 2.2 * s, std(0x6b4a2e, 0.9), [0, 1.1 * s, 0], [0, 0, 0], 10));
  const leaf = std(new THREE.Color().setHSL(0.26 + r() * 0.05, 0.45, 0.32), 0.85, { flatShading: true });
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.5) * s, 1), leaf); b.position.set((r() - 0.5) * 1.2 * s, (2.4 + r() * 0.9) * s, (r() - 0.5) * 1.2 * s); g.add(b); }
  return shadow(g);
}
export function fence(len = 8, { posts = 0 } = {}) {
  const g = new THREE.Group(); const w = std(0x8b6a48, 0.9);
  const n = posts || Math.round(len / 1.6) + 1;
  for (let i = 0; i < n; i++) g.add(box(0.12, 1.1, 0.12, w, [-len / 2 + (i * len) / (n - 1), 0.55, 0]));
  for (const y of [0.45, 0.85]) g.add(box(len, 0.08, 0.05, w, [0, y, 0.04]));
  return shadow(g);
}
export function hills(scene, { seed = 2, z = -45 } = {}) {
  const r = rng(seed); const g = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std(new THREE.Color().setHSL(0.27 + r() * 0.05, 0.35, 0.36 + r() * 0.08), 1));
    h.scale.set(10 + r() * 12, 4 + r() * 5, 8); h.position.set(-50 + i * 12 + r() * 4, -1.5, z - r() * 10); g.add(h);
  }
  for (let i = 0; i < 14; i++) { const t = tree(40 + i, 0.8 + r() * 0.6); t.position.set(-30 + r() * 60, 0, -22 - r() * 12); g.add(t); }
  scene.add(g); return g;
}
// the whole farm backdrop, placed so the path runs along x at z = 0
export function farm(scene, { barnAt = [-7, -9], house = [7, -14], spring = 0, flowers = 0, pathW = 0.9, clear = [] } = {}) {
  const m = meadow(scene, { pathW, flowers, clear });
  const b = barn(); b.position.set(barnAt[0], 0, barnAt[1]); b.rotation.y = 0.35; scene.add(b);
  const h = farmhouse(); h.position.set(house[0], 0, house[1]); h.rotation.y = -0.3; scene.add(h);
  const f = fence(14); f.position.set(0, 0, -3.2); scene.add(f);
  for (const [x, z, s] of [[-12, -6, 1.2], [11, -7, 1.1], [3, -18, 1.4], [-4, -20, 1.2]]) { const t = tree(Math.abs(x * 7 + z), s); t.position.set(x, 0, z); scene.add(t); }
  hills(scene);
  return { meadow: m, barn: b, house: h, fence: f };
}

// ---------- vehicles ----------
function wheel(r, w, hub = 0xf2c230) {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.26, 14, 32), std(0x1d1d20, 0.9)); g.add(tyre);
  const tread = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28, 1, true), std(0x222226, 0.95)); tread.rotation.x = Math.PI / 2; g.add(tread);
  const disc = cyl(r * 0.55, r * 0.55, w * 0.9, std(hub, 0.5), [0, 0, 0], [Math.PI / 2, 0, 0]); g.add(disc);
  for (let i = 0; i < 12; i++) { const lug = box(0.08 * r, r * 0.12, w * 1.02, std(0x1a1a1c), [Math.cos(i / 12 * 6.283) * r * 0.98, Math.sin(i / 12 * 6.283) * r * 0.98, 0], [0, 0, i / 12 * 6.283]); g.add(lug); }
  return shadow(g);
}
// tractor facing +x; .frontL/.frontR front wheels (detachable), .rearL/.rearR
export function tractor({ color = 0xc8302a } = {}) {
  const g = new THREE.Group(); const red = std(color, 0.45, { metalness: 0.2 }), dark = std(0x2a2a2e, 0.6);
  g.add(box(1.9, 0.75, 0.95, red, [0.45, 1.05, 0]));            // hood
  g.add(box(0.12, 0.6, 0.85, dark, [1.42, 1.05, 0]));             // grille
  g.add(box(1.0, 0.5, 1.2, red, [-0.6, 0.95, 0]));                // body under cab
  g.add(box(0.9, 0.12, 1.35, std(0x3a3a40), [-0.6, 2.35, 0]));    // roof
  for (const [x, z] of [[-1.0, 0.6], [-1.0, -0.6], [-0.2, 0.6], [-0.2, -0.6]]) g.add(box(0.07, 1.2, 0.07, dark, [x, 1.75, z]));
  g.add(box(0.45, 0.12, 0.5, dark, [-0.65, 1.32, 0]));             // seat
  g.add(cyl(0.05, 0.05, 0.9, dark, [1.05, 1.8, 0.3]));             // exhaust
  g.add(cyl(0.035, 0.035, 0.4, dark, [-0.35, 1.5, 0], [0, 0, -0.8])); // steering
  const mk = (r, w, x, z) => { const wh = wheel(r, w); wh.position.set(x, r, z); g.add(wh); return wh; };
  g.rearL = mk(0.78, 0.42, -0.65, 0.78); g.rearR = mk(0.78, 0.42, -0.65, -0.78);
  g.frontL = mk(0.42, 0.24, 1.05, 0.6); g.frontR = mk(0.42, 0.24, 1.05, -0.6);
  // bow for the "brand new" reveal
  const bow = new THREE.Group(); bow.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 10, 24), std(0x3a7bd5, 0.4)));
  const bow2 = bow.children[0].clone(); bow2.rotation.y = Math.PI / 2; bow.add(bow2); bow.position.set(0.5, 1.55, 0); g.add(bow); g.bow = bow;
  return shadow(g);
}
export function tank() {
  const g = new THREE.Group(); const o = std(0x5d6b3a, 0.7), dk = std(0x3a4226, 0.8);
  g.add(box(3.4, 0.7, 2.0, o, [0, 0.85, 0]));
  for (const z of [-1.05, 1.05]) { g.add(box(3.6, 0.65, 0.5, dk, [0, 0.42, z])); for (let i = 0; i < 6; i++) g.add(cyl(0.22, 0.22, 0.52, std(0x2a2e1c), [-1.4 + i * 0.56, 0.32, z], [Math.PI / 2, 0, 0], 14)); }
  g.add(cyl(0.7, 0.8, 0.55, o, [-0.1, 1.45, 0], [0, 0, 0], 20));
  g.add(cyl(0.09, 0.11, 2.2, dk, [1.15, 1.5, 0], [0, 0, Math.PI / 2], 12));
  g.add(box(0.3, 0.3, 0.3, o, [-0.1, 1.85, 0]));
  return shadow(g);
}
export function smokePuffs(n = 10, color = 0x6b6560, seed = 2) {
  const r = rng(seed); const g = new THREE.Group(); const items = [];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity: 0 })); items.push({ s, d: r() * 1.5, vx: (r() - 0.5) * 0.15, sz: 0.08 + r() * 0.08 }); g.add(s); }
  g.update = (t, life = 1.5) => { for (const k of items) { const tt = ((t + k.d) % life); k.s.position.set(k.vx * tt, tt * 0.25, 0); k.s.scale.setScalar(k.sz * (1 + tt * 2)); k.s.material.opacity = t < 0 ? 0 : 0.6 * Math.sin(Math.PI * tt / life); } };
  return g;
}
// floating comic text (diegetic "CLICK!")
export function comicText(text, { color = '#ffe14a', size = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.font = '900 120px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 22; g.strokeStyle = '#1c1a22'; g.strokeText(text, 256, 128); g.fillStyle = color; g.fillText(text, 256, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1 * size, 0.5 * size, 1);
  return s;
}

// ---------- lighting states (palette arc) ----------
// returns { tint } for 2D cards and grade defaults; also sets sky, key, hemi
export const LIGHT = {
  DAWN:   { key: 0xffc890, ki: 2.4, kp: [-8, 3.5, 6], hemi: [0xffd9b8, 0x5d6b4a, 0.7], sky: [0x5b8fd0, 0xf4c08f, 0xffd8a8, 0xbfa080], tint: [1.04, 0.95, 0.86], exp: 1.0 },
  DAY:    { key: 0xfff3e6, ki: 2.4, kp: [-4, 7, 5], hemi: [0xcfe4ff, 0x7f93ad, 0.75], sky: [0x2b78d6, 0x5b9fea, 0x92c3f2, 0xa9cdf1], tint: [1, 1, 1], exp: 1.0 },
  SPRING: { key: 0xfff8e8, ki: 2.8, kp: [-3, 8, 5], hemi: [0xe0f0ff, 0x8aa070, 0.85], sky: [0x2f86e8, 0x6fb2f5, 0xb5dcff, 0xc4e2ff], tint: [1.02, 1.02, 1.0], exp: 1.05 },
  SEPIA:  { key: 0xffd6a0, ki: 2.2, kp: [-6, 4, 5], hemi: [0xe8d2b0, 0x6a5a40, 0.7], sky: [0x8a8a8a, 0xb0a08a, 0xd8c4a0, 0xb0a080], tint: [1, 1, 1], exp: 1.0, grade: { sat: 0.22, tint: [1.12, 0.98, 0.78], flick: 0.5 } },
  DUSK:   { key: 0xff9a68, ki: 1.9, kp: [-8, 2.2, -2], hemi: [0xb08aa8, 0x3a3048, 0.6], sky: [0x2e3a78, 0xc46a78, 0xffa86a, 0x6a5068], tint: [1.0, 0.84, 0.82], exp: 1.0 },
  COOL:   { key: 0xeaf2ff, ki: 2.1, kp: [-5, 6, 6], hemi: [0xdbe8ff, 0x7a8a9a, 0.8], sky: [0x4a86d0, 0x8ab8ea, 0xc8e0f6, 0xb8d0e8], tint: [0.96, 0.99, 1.04], exp: 1.0 },
  SUNSET: { key: 0xff8a4a, ki: 2.2, kp: [8, 2.0, -4], hemi: [0xffb08a, 0x3a3050, 0.6], sky: [0x3a3a80, 0xe0708a, 0xffb060, 0x7a5060], tint: [1.04, 0.86, 0.78], exp: 1.0 },
  SECTION:{ key: 0xfff0dc, ki: 2.3, kp: [-2, 6, 6], hemi: [0xd8e6ff, 0x806a50, 0.8], sky: [0x2b78d6, 0x5b9fea, 0x92c3f2, 0xa9cdf1], tint: [1, 1, 1], exp: 1.0 },
};
export function light(scene, name) {
  const L = LIGHT[name];
  const key = scene.userData.key; key.color.set(L.key); key.intensity = L.ki; key.position.set(...L.kp);
  scene.traverse(o => { if (o.isHemisphereLight) { o.color.set(L.hemi[0]); o.groundColor.set(L.hemi[1]); o.intensity = L.hemi[2]; } });
  const u = scene.userData.sky.material.uniforms; u.top.value.set(L.sky[0]); u.mid.value.set(L.sky[1]); u.horizon.value.set(L.sky[2]); u.floorC.value.set(L.sky[3]);
  return L;
}

// ---------- cartoon sky dressing ----------
export function clouds(scene, { n = 9, seed = 4, y = [14, 26], spread = 60, z = [-70, -30] } = {}) {
  const r = rng(seed); const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    const lobes = []; for (let k = 0; k < 6; k++) lobes.push([90 + k * 66 + (r() - .5) * 30, 150 - Math.sin((k + .5) / 6 * Math.PI) * (40 + r() * 40), 50 + r() * 40]);
    x.fillStyle = '#ffffff'; for (const [a, b, rr] of lobes) { x.beginPath(); x.arc(a, b, rr, 0, 7); x.fill(); } x.fillRect(70, 150, 380, 50);
    x.globalCompositeOperation = 'source-atop'; const gr = x.createLinearGradient(0, 90, 0, 210); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(165,185,225,.75)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); const sc = 10 + r() * 9; s.scale.set(sc, sc / 2, 1);
    s.position.set((r() - .5) * spread, y[0] + r() * (y[1] - y[0]), z[0] + r() * (z[1] - z[0])); g.add(s);
  }
  scene.add(g); return g;
}
export function sunGlow(scene, pos, color = 0xffd9a0, size = 30) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.12, 'rgba(255,240,200,.95)'); gr.addColorStop(0.35, 'rgba(255,200,140,.35)'); gr.addColorStop(1, 'rgba(255,180,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(size); s.position.set(...pos); scene.add(s); return s;
}
