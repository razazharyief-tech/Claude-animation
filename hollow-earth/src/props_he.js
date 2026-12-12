// 3D props + painted textures for "Hollow Earth": the hatch door, the stair tunnel, the fall shaft, water and splashes,
// the cave dome + inner sun, the Hollow Earth carving and globe, the ancient city, the library door, the Terra Infinita map,
// the sea creature, the boat and the monument.
import * as THREE from 'three';
import { A, model } from './world.js';
import { V, clamp, easeOut } from './anim.js';
import { rng } from './textures.js';

const INK = '#2b2026';
const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const tiled = (name, rx, ry) => {
  const o = {};
  for (const [k, src] of [['map', A[name]?.map], ['normalMap', A[name]?.normalMap]]) if (src) { const t = src.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; o[k] = t; }
  return o;
};
export const popScale = (k) => k <= 0 ? 0.0001 : k >= 1 ? 1 : easeOut(k) * (1 + 0.25 * Math.sin(k * Math.PI));

// ---------------- the door glyph (same symbol on the hatch, the map and the giant door) ----------------
export function drawGlyph(g, x, y, r, col = '#d8382c', lw = 0.09) {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = r * lw; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(-r * 0.36, r * 0.55); g.lineTo(-r * 0.36, -r * 0.1); g.arc(0, -r * 0.1, r * 0.36, Math.PI, 0); g.lineTo(r * 0.36, r * 0.55); g.closePath(); g.stroke();
  for (const a of [-0.6, 0, 0.6]) { g.beginPath(); g.arc(Math.sin(a) * r * 0.72, -Math.cos(a) * r * 0.72, r * 0.07, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(-r * 0.75, r * 0.55); g.lineTo(r * 0.75, r * 0.55); g.stroke();
  g.restore();
}

// ---------------- the half-buried hatch with stairs below ----------------
export function makeHatch() {
  const G = new THREE.Group();
  const metal = std({ ...tiled('rusty_metal_02', 1, 1), color: 0x9a8f86, metalness: 0.6, roughness: 0.6 });
  const frame = new THREE.Group();
  for (const [x, z, w, d] of [[0, -0.62, 1.4, 0.16], [0, 0.62, 1.4, 0.16], [-0.62, 0, 0.16, 1.4], [0.62, 0, 0.16, 1.4]]) { const b = sh(new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), metal)); b.position.set(x, 0.05, z); frame.add(b); }
  G.add(frame);
  // dark hole + first steps
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ color: 0x050403 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.012; G.add(hole);
  const stone = std({ ...tiled('rock_wall_08', 0.5, 0.2), color: 0x8a8278, roughness: 0.95 });
  for (let i = 0; i < 4; i++) { const s = sh(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.28), stone)); s.position.set(0, -0.12 - i * 0.2, 0.36 - i * 0.28); G.add(s); }
  // the lid, hinged at the back edge (z = -0.55)
  const lidTex = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#7d736a'; g.fillRect(0, 0, w, w);
    drawGlyph(g, 256, 210, 120, '#c8302a', 0.1);
    g.font = '900 52px Cap, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e8d35a'; g.fillText('DO NOT ENTER', 256, 410);
    g.globalAlpha = 0.35; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#5a3a22' : '#a0603a'; g.beginPath(); g.arc((i * 97) % 512, (i * 53) % 512, 4 + (i % 9), 0, 7); g.fill(); } g.globalAlpha = 1;
  });
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.12, -0.55); G.add(lidPivot);
  const lid = sh(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.12), [metal, metal, new THREE.MeshStandardMaterial({ map: lidTex, metalness: 0.5, roughness: 0.6, ...tiled('rusty_metal_02', 1, 1), color: 0xffffff }), metal, metal, metal]));
  lid.material[2].map = lidTex; lid.position.set(0, 0, 0.56); lidPivot.add(lid);
  const handle = sh(new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 24), std({ color: 0x5a5048, metalness: 0.8, roughness: 0.4 }))); handle.rotation.x = Math.PI / 2; handle.position.set(0, 0.04, 0.98); lidPivot.add(handle);
  // dirt mounds burying half of it
  const dirt = std({ ...tiled('rock_face_03', 1, 1), color: 0x7a6656, roughness: 1 });
  for (const [x, z, s] of [[-0.85, 0.3, 0.55], [0.9, -0.2, 0.7], [-0.4, -0.95, 0.6], [0.7, 0.8, 0.45]]) { const m = sh(new THREE.Mesh(new THREE.SphereGeometry(s, 20, 10), dirt)); m.scale.y = 0.22; m.position.set(x, -0.04, z); G.add(m); }
  return { group: G, lid: lidPivot, open(k) { lidPivot.rotation.x = -k * 1.9; } };
}

// ---------------- a curved rock tunnel with stairs going down (local: -z is "down the stairs") ----------------
export function makeStairTunnel(n = 26) {
  const G = new THREE.Group(), stone = std({ ...tiled('rock_wall_08', 2, 1), color: 0x7a7066, roughness: 0.95 });
  const steps = [];
  for (let i = 0; i < n; i++) { const s = sh(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.4), stone)); s.position.set(0, -i * 0.22, -i * 0.38); G.add(s); steps.push(s); }
  const wall = std({ ...tiled('rock_wall_08', 6, 4), color: 0x6a6058, roughness: 1, side: THREE.BackSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, n * 0.45, 24, 8, true), wall); tube.rotation.x = Math.PI / 2 - Math.atan2(0.22, 0.38); tube.position.set(0, -n * 0.11 + 1.0, -n * 0.19); tube.receiveShadow = true; G.add(tube);
  return { group: G, steps };
}
// vertical rock shaft for the fall (axis y, from y=0 down to -len)
export function makeShaft(len = 60) {
  const G = new THREE.Group();
  const wall = std({ ...tiled('rock_face_03', 5, 18), color: 0x6e645a, roughness: 1, side: THREE.BackSide });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, len, 28, 30, true), wall); tube.position.y = -len / 2; G.add(tube);
  // jagged ledges sticking out of the wall
  const R = rng(21), rock = std({ ...tiled('rock_face_03', 1, 1), color: 0x7a7066, roughness: 1 }), ledges = [];
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, y = -3 - i * (len / 17); const m = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + R() * 0.5, 0), rock)); m.scale.set(1.4, 0.5, 1); m.position.set(Math.cos(a) * 2.0, y, Math.sin(a) * 2.0); m.rotation.set(R(), R(), R()); G.add(m); ledges.push(m); }
  return { group: G, ledges };
}

// ---------------- water ----------------
let _waterN = null;
function waterNormals() {
  if (_waterN) return _waterN;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
  const h = (x, y) => Math.sin(x * 0.11 + Math.sin(y * 0.07) * 2) * 0.5 + Math.sin(y * 0.13 + x * 0.05) * 0.35 + Math.sin((x + y) * 0.21) * 0.15;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), i = (y * N + x) * 4;
    img.data[i] = 128 + dx * 90; img.data[i + 1] = 128 + dy * 90; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); _waterN = new THREE.CanvasTexture(c); _waterN.wrapS = _waterN.wrapT = THREE.RepeatWrapping; return _waterN;
}
export function makeWater({ size = 60, color = 0x1d4a50, opacity = 0.9, repeat = 14 } = {}) {
  const n = waterNormals().clone(); n.needsUpdate = true; n.repeat.set(repeat, repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, normalMap: n, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity, envMapIntensity: 1.2 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return { mesh: m, update(t, speed = 0.02) { n.offset.set(t * speed, t * speed * 0.6); } };
}
// splash: droplets thrown up + a ring
export function makeSplash(scene, n = 40) {
  const t = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(220,240,255,.8)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const R = rng(5);
  const drops = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); scene.add(s); return { s, a: R() * 6.28, v: 1.2 + R() * 2.4, up: 2.5 + R() * 3.5, sz: 0.05 + R() * 0.12 }; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  return {
    objs: [...drops.map(d => d.s), ring],
    update(at, age, { scale = 1 } = {}) {
      for (const d of drops) {
        const k = age; d.s.visible = age > 0 && age < 1.4;
        if (!d.s.visible) continue;
        d.s.position.set(at.x + Math.cos(d.a) * d.v * k * 0.6 * scale, at.y + Math.max(-0.1, d.up * k - 4.9 * k * k) * scale, at.z + Math.sin(d.a) * d.v * k * 0.6 * scale);
        d.s.scale.setScalar(d.sz * scale * (1 + k)); d.s.material.opacity = 1 - age / 1.4;
      }
      ring.visible = age > 0 && age < 2; ring.position.set(at.x, at.y + 0.02, at.z); ring.scale.setScalar(0.3 + age * 1.6 * scale); ring.material.opacity = Math.max(0, 0.8 - age * 0.45);
    },
  };
}

// ---------------- the inner world: rock dome ceiling + inner sun ----------------
export function makeDome(radius = 420, { color = 0x6a5a4a, start = 0.32, full = 0.7 } = {}) {
  const tex = A.rock_face_03.map.clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(24, 10); tex.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, color, roughness: 1, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEl = normalize(position).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEl;').replace('#include <dithering_fragment>', `#include <dithering_fragment>\n gl_FragColor.a *= smoothstep(${start.toFixed(2)}, ${full.toFixed(2)}, vEl);`);
  };
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat); m.renderOrder = -5; m.frustumCulled = false; return m;
}
export function glowTex(inner = 'rgba(255,250,220,1)', outer = 'rgba(255,200,120,0)') {
  return canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.18, inner); gr.addColorStop(0.35, 'rgba(255,230,170,.55)'); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}
export function makeInnerSun(size = 8) {
  // a hot white core with an orange corona: normal blending so it still reads against a bright sky
  const tex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,245,1)'); gr.addColorStop(0.16, 'rgba(255,248,220,1)'); gr.addColorStop(0.2, 'rgba(255,190,90,.9)'); gr.addColorStop(0.45, 'rgba(255,140,40,.35)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  s.scale.setScalar(size); s.renderOrder = 5; return s;
}

// ---------------- the carving wall (public-domain "Map of the Interior World", 1892) ----------------
export function makeCarvingWall() {
  const G = new THREE.Group();
  const stone = std({ ...tiled('rock_wall_08', 2, 1.4), color: 0x9a9080, roughness: 0.95 });
  const wall = sh(new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 0.6), stone)); wall.position.y = 1.5; G.add(wall);
  // the carving: the 1892 cross-section turned into an engraved relief (dark lines cut into pale stone)
  const img = A.interiorWorld;
  const tex = canvasTex(1024, 1024, (g, w) => {
    g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, w);
    g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'grayscale(1) contrast(1.6) brightness(1.15)';
    const s = 900 / Math.max(img.width, img.height); g.drawImage(img, (w - img.width * s) / 2, 40 + (900 - img.height * s) / 2, img.width * s, img.height * s); g.restore();
    g.font = '900 64px Cap, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(60,45,30,.85)'; g.fillText('HOLLOW EARTH', w / 2, 990);
    g.globalAlpha = 0.25; for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? '#6b604f' : '#e8dcc4'; g.fillRect((i * 131) % w, (i * 71) % w, 3 + i % 5, 2); } g.globalAlpha = 1;
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, normalMap: A.rock_wall_08.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) }));
  panel.position.set(0, 1.55, 0.305); panel.receiveShadow = true; G.add(panel);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: 0xffc070 }));
  glow.position.set(0, 1.55, 0.31); G.add(glow);
  return { group: G, setGlow(k) { glow.material.opacity = k * 0.35; } };
}
// ---------------- a cut-away globe: outer crust, hollow inside, a tiny inner sun ----------------
export function makeGlobe(r = 0.8) {
  const G = new THREE.Group();
  const surf = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#2f6fb0'; g.fillRect(0, 0, w, h); const R = rng(9);
    for (let i = 0; i < 9; i++) { const cx = R() * w, cy = h * (0.2 + R() * 0.6); g.fillStyle = i % 3 ? '#5f9a46' : '#c9b06a'; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, rr = (50 + R() * 70) * (0.7 + 0.3 * Math.sin(a * 3 + i)); g.lineTo(cx + Math.cos(a) * rr * 1.5, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); }
    g.fillStyle = '#f2f6fa'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 34, w, 34);
  });
  const outer = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ map: surf, roughness: 0.7, side: THREE.DoubleSide })));
  G.add(outer);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r * 0.82, 48, 24, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0x6a8a4a, roughness: 0.9, side: THREE.BackSide })); G.add(shell);
  // the two cut faces: rings of crust
  const cut = canvasTex(512, 512, (g) => { const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(0.805, '#b8743a'); gr.addColorStop(0.9, '#8a4a22'); gr.addColorStop(0.97, '#5a3a22'); gr.addColorStop(1, '#5a3a22'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); });
  for (const a of [0, Math.PI * 1.5]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: cut, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
    f.rotation.y = a === 0 ? 0 : -Math.PI / 2; G.add(f);
  }
  const sun = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 24, 12), new THREE.MeshBasicMaterial({ color: 0xfff1b0, toneMapped: false })); G.add(sun);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(r * 1.0); G.add(halo);
  return { group: G, spin(a) { outer.rotation.y = shell.rotation.y = 0; G.rotation.y = a; } };
}

// ---------------- the ancient city (procedural, textured with sandstone blocks) ----------------
export function glyphTex(seed = 1, { w = 512, h = 256, col = '#7ff3ff', bg = null } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    const R = rng(seed); g.strokeStyle = col; g.lineWidth = 7; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 14;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
      const x = 36 + i * 66, y = 50 + row * 76; g.beginPath();
      for (let k = 0; k < 3; k++) { const a = R() * 6.28, b = R() * 6.28; g.moveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); (R() < 0.5) ? g.lineTo(x + Math.cos(b) * 22, y + Math.sin(b) * 22) : g.arc(x, y, 8 + R() * 14, a, b); }
      g.stroke();
    }
  });
}
export function makeCity() {
  const G = new THREE.Group(), R = rng(31);
  const sand = (rx, ry) => std({ ...tiled('large_sandstone_blocks', rx, ry), color: 0xc8b49a, roughness: 0.95 });
  const glows = [];
  const tower = (x, z, h, r) => {
    const t = new THREE.Group(); t.position.set(x, 0, z);
    const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 10), sand(r * 2, h / 2))); body.position.y = h / 2; t.add(body);
    const dome = sh(new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 16, 8, 0, 6.29, 0, Math.PI / 2), std({ color: 0x5f8a7a, metalness: 0.4, roughness: 0.5 }))); dome.position.y = h; t.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0x7ff3ff, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = h * 0.82; t.add(ring); glows.push(ring);
    G.add(t);
  };
  const block = (x, z, w, h, d, ry = 0) => {
    const b = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sand(w / 2, h / 2))); b.position.set(x, h / 2, z); b.rotation.y = ry; G.add(b);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, h * 0.25), new THREE.MeshBasicMaterial({ map: glyphTex(Math.round(x * 7 + z)), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    gl.position.set(x + Math.sin(ry) * (d / 2 + 0.02), h * 0.62, z + Math.cos(ry) * (d / 2 + 0.02)); gl.rotation.y = ry; G.add(gl); glows.push(gl);
  };
  for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3, d = 26 + R() * 18; tower(Math.sin(a) * d, -Math.cos(a) * d, 12 + R() * 18, 1.6 + R() * 1.4); }
  for (let i = 0; i < 14; i++) { const a = -1.4 + i * 0.2, d = 12 + R() * 10; block(Math.sin(a) * d, -Math.cos(a) * d, 3 + R() * 4, 3 + R() * 6, 3 + R() * 3, -a); }
  // a long arched bridge across the back
  const bridge = new THREE.Group(); bridge.position.set(0, 0, -40);
  const deck = sh(new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 3), sand(20, 1))); deck.position.y = 9; bridge.add(deck);
  for (let i = -3; i <= 3; i++) { const p = sh(new THREE.Mesh(new THREE.BoxGeometry(1.6, 9, 2.6), sand(1, 3))); p.position.set(i * 9, 4.5, 0); bridge.add(p); const arch = sh(new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.5, 6, 18, Math.PI), sand(4, 1))); arch.position.set(i * 9 + 4.5, 5.0, 0); if (i < 3) bridge.add(arch); }
  G.add(bridge);
  return { group: G, glows, pulse(t) { glows.forEach((m, i) => { m.material.opacity = 0.55 + 0.35 * Math.sin(t * 2 + i); }); } };
}
// an abandoned strange vehicle: a rusty hover-sled with fins and a cracked glass bubble
export function makeVehicle() {
  const G = new THREE.Group(), rust = std({ ...tiled('rusty_metal_02', 2, 1), color: 0xb08a6a, metalness: 0.5, roughness: 0.6 });
  const body = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.8, 8, 16), rust)); body.rotation.z = Math.PI / 2; body.position.y = 0.75; G.add(body);
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, 6.29, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9fd8e8, roughness: 0.1, transmission: 0.0, transparent: true, opacity: 0.45 })); bub.position.set(0.3, 1.15, 0); G.add(bub);
  for (const s of [-1, 1]) { const fin = sh(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), rust)); fin.position.set(-0.9, 0.75, s * 0.6); fin.rotation.x = s * 0.4; G.add(fin); const pod = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16), rust)); pod.position.set(0.6 * s, 0.25, 0.55 * s); G.add(pod); }
  G.rotation.z = 0.12; return G;
}
// the giant stone door in the library, carved with the map and the glowing glyph
export function makeGiantDoor() {
  const G = new THREE.Group(), stone = std({ ...tiled('large_sandstone_blocks', 2, 3), color: 0xa89a86, roughness: 0.95 });
  const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.4, 0.8), stone)); frame.position.y = 3.2; G.add(frame);
  const tex = canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#8f8270'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,30,20,.65)'; g.lineWidth = 8; g.strokeRect(24, 24, w - 48, h - 48);
    g.beginPath(); g.ellipse(w / 2, h * 0.62, 190, 120, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(w / 2, h * 0.62, 150, 90, 0, 0, 7); g.stroke();
    const R = rng(4); for (let i = 0; i < 14; i++) { g.beginPath(); const cx = w / 2 + (R() - 0.5) * 300, cy = h * 0.62 + (R() - 0.5) * 180; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; g.lineTo(cx + Math.cos(a) * (16 + R() * 18), cy + Math.sin(a) * (10 + R() * 12)); } g.closePath(); g.stroke(); }
  });
  const leafMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, normalMap: A.large_sandstone_blocks.normalMap });
  const leaves = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 1.85, 0, 0.42); G.add(piv);
    const leaf = sh(new THREE.Mesh(new THREE.BoxGeometry(1.8, 5.0, 0.25), [stone, stone, stone, stone, leafMat, stone])); leaf.position.set(-s * 0.9, 2.5, 0); piv.add(leaf); leaves.push(piv);
  }
  const glyph = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g) => { g.shadowColor = '#ff3a2a'; g.shadowBlur = 30; drawGlyph(g, 256, 256, 180, '#ff4a3a', 0.08); }), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  glyph.position.set(0, 4.3, 0.56); G.add(glyph);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.0), new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); light.position.set(0, 2.5, 0.2); G.add(light);
  return { group: G, glyph, open(k) { leaves[0].rotation.y = -k * 1.25; leaves[1].rotation.y = k * 1.25; light.material.opacity = Math.min(1, k * 1.6); }, glow(k) { glyph.material.opacity = k; } };
}

// ---------------- the Terra Infinita map ----------------
function parchment(g, w, h, seed = 3) {
  g.fillStyle = '#e6d3a3'; g.fillRect(0, 0, w, h); const R = rng(seed);
  for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = 40 + R() * 260, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${120 + R() * 40},${80 + R() * 30},30,${0.05 + R() * 0.08})`); gr.addColorStop(1, 'rgba(120,80,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(90,50,20,0)'); v.addColorStop(1, 'rgba(90,50,20,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
function landmass(g, cx, cy, sx, sy, R, { fill = 'rgba(198,170,110,.9)', name, font = 46 } = {}) {
  const n = 40, pts = [];
  for (let k = 0; k < n; k++) { const a = k / n * 6.283, r = 1 + 0.25 * Math.sin(a * 3 + R() * 6) + 0.15 * Math.sin(a * 7 + R() * 6) + (R() - 0.5) * 0.12; pts.push([cx + Math.cos(a) * sx * r, cy + Math.sin(a) * sy * r]); }
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(80,50,20,.85)'; g.stroke();
  g.save(); g.clip(); g.strokeStyle = 'rgba(110,70,30,.25)'; g.lineWidth = 3; for (let x = cx - sx * 1.4; x < cx + sx * 1.4; x += 14) { g.beginPath(); g.moveTo(x, cy - sy * 1.4); g.lineTo(x + sx * 0.4, cy + sy * 1.4); g.stroke(); } g.restore();
  for (let k = 0; k < 4; k++) { const x = cx + (R() - 0.5) * sx, y = cy + (R() - 0.5) * sy * 0.8; g.beginPath(); g.moveTo(x - 18, y + 10); g.lineTo(x, y - 18); g.lineTo(x + 18, y + 10); g.strokeStyle = 'rgba(80,50,20,.7)'; g.lineWidth = 4; g.stroke(); }   // mountain marks
  if (name) { g.font = `italic 700 ${font}px Georgia, serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(70,40,15,.9)'; g.fillText(name, cx, cy + font * 0.35); }
}
const OUTER_NAMES = ['TERRA ULTRA', 'REGIO OBSCURA', 'AGHARTHA', 'MARE INTERIUS', 'TERRA NOVA ULTIMA', 'REGNUM PROFUNDUM', 'INSULAE PERDITAE', 'TERRA SINE FINE', 'REGIO GLACIALIS', 'ATLANTIS MAIOR', 'TERRA IGNOTA'];
// map canvas: the known world (Ortelius 1570, public domain) inside a ring of Antarctic ice, unknown lands beyond it
export function terraInfinitaCanvas({ w = 4096, h = 2560, layer = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  parchment(g, w, h);
  const R = rng(17), cx = w / 2, cy = h / 2 + 60;
  // the outer lands, beyond the ice
  const spots = [[0.12, 0.2, 300, 200], [0.86, 0.18, 330, 190], [0.1, 0.78, 280, 230], [0.88, 0.8, 320, 220], [0.5, 0.09, 520, 120], [0.5, 0.95, 560, 120], [0.04, 0.5, 160, 380], [0.96, 0.5, 170, 380], [0.3, 0.06, 220, 90], [0.7, 0.94, 240, 90], [0.27, 0.93, 200, 100]];
  spots.forEach(([fx, fy, sx, sy], i) => landmass(g, fx * w, fy * h, sx, sy, R, { name: OUTER_NAMES[i % OUTER_NAMES.length], font: 50 }));
  // the ice wall ring
  g.save(); g.lineWidth = 150; g.strokeStyle = '#eef6fb'; g.beginPath(); g.ellipse(cx, cy, 1420, 860, 0, 0, 7); g.stroke();
  g.lineWidth = 6; g.strokeStyle = 'rgba(90,130,160,.8)'; g.beginPath(); g.ellipse(cx, cy, 1495, 935, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(cx, cy, 1345, 785, 0, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(120,160,190,.5)'; g.lineWidth = 3; for (let a = 0; a < 6.283; a += 0.035) { g.beginPath(); g.moveTo(cx + Math.cos(a) * 1360, cy + Math.sin(a) * 800); g.lineTo(cx + Math.cos(a + 0.02) * 1480, cy + Math.sin(a + 0.02) * 920); g.stroke(); }
  g.restore();
  g.font = 'italic 700 58px Georgia, serif'; g.fillStyle = 'rgba(40,80,110,.95)'; g.textAlign = 'center';
  const label = 'ANTARCTICA  ·  MURUS GLACIEI  ·  ';
  for (let i = 0; i < label.length * 2; i++) { const a = Math.PI * 0.62 - i * 0.026; g.save(); g.translate(cx + Math.cos(a) * 1420, cy + Math.sin(a) * 860); g.rotate(a - Math.PI / 2); g.fillText(label[i % label.length], 0, 18); g.restore(); }
  // the known world: the Ortelius oval
  const img = A.ortelius, ox = 308 / 616 * img.width, oy = 205 / 424 * img.height, orx = 268 / 616 * img.width, ory = 146 / 424 * img.height, s = 1180 / orx;
  g.save(); g.beginPath(); g.ellipse(cx, cy, orx * s, ory * s, 0, 0, 7); g.clip(); g.filter = 'sepia(.55) contrast(1.05)'; g.drawImage(img, cx - ox * s, cy - oy * s, img.width * s, img.height * s); g.restore();
  g.lineWidth = 10; g.strokeStyle = 'rgba(70,40,15,.9)'; g.beginPath(); g.ellipse(cx, cy, orx * s, ory * s, 0, 0, 7); g.stroke();
  // the door glyph, far out in the unknown lands
  drawGlyph(g, 0.86 * w, 0.18 * h + 40, 70, '#c8302a', 0.12);
  // title cartouche
  g.save(); g.translate(cx, 150); g.fillStyle = '#efe0b6'; g.strokeStyle = 'rgba(70,40,15,.95)'; g.lineWidth = 10; g.beginPath(); g.roundRect(-760, -95, 1520, 190, 30); g.fill(); g.stroke();
  g.font = '900 150px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a2a12'; g.fillText('TERRA INFINITA', 0, 8); g.restore();
  // compass rose
  g.save(); g.translate(w - 330, h - 330); g.strokeStyle = 'rgba(70,40,15,.85)'; g.fillStyle = 'rgba(160,40,30,.85)'; g.lineWidth = 6;
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(i % 2 ? 50 : 30, -40); g.lineTo(0, i % 2 ? -200 : -120); g.closePath(); i % 2 ? g.fill() : g.stroke(); } g.restore();
  // grain + frayed edge
  g.globalAlpha = 0.07; for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(R() * w, R() * h, 2, 2); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(70,40,15,.8)'; g.lineWidth = 24; g.strokeRect(12, 12, w - 24, h - 24);
  return c;
}
// the hidden second layer: red route lines, more door glyphs, the blinking dot
export function hiddenLayerCanvas({ w = 4096, h = 2560 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = rng(44);
  g.strokeStyle = 'rgba(210,20,20,.95)'; g.lineWidth = 16; g.setLineDash([60, 36]);
  const pts = [[0.5, 0.55], [0.3, 0.3], [0.12, 0.2], [0.86, 0.22], [0.88, 0.8], [0.1, 0.78], [0.5, 0.95]];
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)); g.stroke(); g.setLineDash([]);
  for (const [x, y] of pts.slice(1)) drawGlyph(g, x * w, y * h, 90, 'rgba(210,20,20,1)', 0.14);
  g.strokeStyle = 'rgba(210,20,20,.35)'; g.lineWidth = 6; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, 0); g.lineTo(i * w / 12, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 12); g.lineTo(w, i * h / 12); g.stroke(); }
  return c;
}
export const YOU_ARE_HERE = [0.31, 0.42];      // map uv of the red dot (on the known-world part, near the surface door)

// ---------------- the sea creature (humps + head, rises from the water) ----------------
export function makeCreature() {
  const G = new THREE.Group();
  const skin = std({ color: 0x4f8a5a, roughness: 0.45, metalness: 0.1, ...tiled('rock_face_03', 2, 2) });
  const humps = [];
  for (let i = 0; i < 4; i++) { const h = sh(new THREE.Mesh(new THREE.TorusGeometry(1.6 - i * 0.2, 0.55 - i * 0.07, 12, 24, Math.PI), skin)); h.position.set(-4 - i * 3.6, 0, 0); G.add(h); humps.push(h); }
  const head = new THREE.Group(); G.add(head);
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 5, 16), skin)); neck.position.y = 2.2; neck.rotation.z = -0.25; head.add(neck);
  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), skin)); skull.scale.set(1.6, 0.9, 1.0); skull.position.set(0.8, 4.8, 0); head.add(skull);
  const jaw = sh(new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 12), skin)); jaw.scale.set(1.5, 0.45, 0.85); jaw.position.set(1.3, 4.25, 0); head.add(jaw);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), eyeM); e.position.set(1.4, 5.15, s * 0.72); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0x111111 })); p.position.set(1.52, 5.15, s * 0.82); head.add(p); }
  for (let i = 0; i < 6; i++) { const sp = sh(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 6), std({ color: 0x8a6a3a, roughness: 0.6 }))); sp.position.set(0.2 - i * 0.35, 5.6 - i * 0.6, 0); sp.rotation.z = 0.6; head.add(sp); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), new THREE.MeshBasicMaterial({ map: canvasTex(256, 64, (g) => { const gr = g.createRadialGradient(128, 32, 0, 128, 32, 128); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.save(); g.scale(1, 0.25); g.fillRect(0, 0, 256, 256); g.restore(); }), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  return {
    group: G, head, humps, shadow,
    set({ rise = 0, t = 0, open = 0 } = {}) {
      G.position.y = -6.5 + rise * 6.5; head.rotation.z = Math.sin(t * 1.3) * 0.08 - 0.15 * open; jaw.position.y = 4.25 - open * 0.4;
      humps.forEach((h, i) => { h.position.y = -0.3 + Math.sin(t * 2 - i) * 0.25; });
    },
  };
}

// ---------------- the monument ----------------
export function makeMonument() {
  const G = new THREE.Group(), stone = std({ ...tiled('rock_wall_08', 1.5, 4), color: 0x9a9286, roughness: 0.95 });
  const base = sh(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 3.2), stone)); base.position.y = 0.4; G.add(base);
  const ob = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.25, 7.5, 4, 1), stone)); ob.rotation.y = Math.PI / 4; ob.position.y = 4.55; G.add(ob);
  const tip = sh(new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.2, 4), stone)); tip.rotation.y = Math.PI / 4; tip.position.y = 8.9; G.add(tip);
  const tex = canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = '#8c8478'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,25,20,.75)'; g.lineWidth = 9;
    g.beginPath(); g.arc(w / 2, 520, 170, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, 520, 110, 0, 7); g.stroke();   // the earth, and the world inside it
    g.fillStyle = 'rgba(30,25,20,.75)'; g.beginPath(); g.arc(w / 2, 520, 16, 0, 7); g.fill();
    g.lineWidth = 12; const mx = w / 2, my = 350; g.beginPath(); g.arc(mx, my - 150, 34, 0, 7); g.moveTo(mx, my - 116); g.lineTo(mx, my - 40); g.moveTo(mx - 40, my - 90); g.lineTo(mx + 40, my - 90); g.moveTo(mx, my - 40); g.lineTo(mx - 28, my); g.moveTo(mx, my - 40); g.lineTo(mx + 28, my); g.stroke();   // a tiny man on top of the world
    g.font = '900 40px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(25,20,15,.85)';
    ['THE SURFACE', 'IS ONLY', 'THE BEGINNING'].forEach((s, i) => g.fillText(s, w / 2, 790 + i * 56));
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: true }));
  panel.position.set(0, 3.2, 0.99); panel.rotation.x = -0.06; G.add(panel);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.5), new THREE.MeshBasicMaterial({ map: tex, color: 0x7ff3ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.set(0, 3.2, 1.0); glow.rotation.x = -0.06; G.add(glow);
  return { group: G, panel, setGlow(k) { glow.material.opacity = k * 0.6; } };
}

// ---------------- odd things on the way to the city: glowing crystals and mushrooms ----------------
export function makeOddities() {
  const G = new THREE.Group(), R = rng(12), glows = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25 + R() * 0.35, 0), new THREE.MeshStandardMaterial({ color: 0x7ff3ff, emissive: 0x2fb8d8, emissiveIntensity: 1.6, roughness: 0.2 }));
    m.scale.y = 2.2; m.position.set((R() - 0.5) * 6, 0.4, -1 - R() * 5); m.rotation.set(R() * 0.4, R() * 3, R() * 0.4); G.add(m); glows.push(m);
  }
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Group(); s.position.set((R() - 0.5) * 7, 0, -0.5 - R() * 5);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8), std({ color: 0xe8e0d0 })); stem.position.y = 0.25; s.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 8, 0, 6.29, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc86ad8, emissive: 0x8a2ab0, emissiveIntensity: 1.2 })); cap.position.y = 0.48; s.add(cap); glows.push(cap);
    s.scale.setScalar(0.8 + R() * 1.5); G.add(s);
  }
  return { group: G, glows, pulse(t) { glows.forEach((m, i) => { m.material.emissiveIntensity = 1.0 + 0.7 * Math.sin(t * 2.5 + i); }); } };
}

// comic sound-word sprite
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK, font = '900 150px Cap, sans-serif' } = {}) {
  const tex = canvasTex(1024, 256, (g) => {
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 34; g.strokeStyle = stroke; g.strokeText(text, 512, 134);
    g.fillStyle = color; g.fillText(text, 512, 134);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}
export function sparks(scene, n = 14, color = 0xffd23a) {
  const t = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,240,180,.9)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const sp = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.userData.a = i * 2.399; s.userData.v = 0.8 + (i * 0.37) % 0.6; scene.add(s); return s; });
  return {
    sprites: sp,
    burst(at, age, { spread = 0.6, size = 0.06, life = 0.35, grav = 0.6 } = {}) {
      for (const s of sp) {
        const k = age / life; s.visible = age >= 0 && k < 1; if (!s.visible) continue;
        const a = s.userData.a, v = s.userData.v * spread;
        s.position.set(at.x + Math.cos(a) * v * k, at.y + Math.sin(a) * v * k * 0.8 + 0.3 * k - grav * k * k, at.z + Math.sin(a * 1.7) * v * k * 0.5);
        s.scale.setScalar(size * (1 - k * 0.6)); s.material.opacity = 1 - k;
      }
    },
  };
}
// falling debris chunks
export function debris(scene, n = 18) {
  const R = rng(8), rock = std({ ...tiled('rock_wall_08', 0.3, 0.3), color: 0x7a7066, roughness: 1 });
  const items = Array.from({ length: n }, () => { const m = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.06 + R() * 0.14, 0), rock)); scene.add(m); return { m, x: (R() - 0.5) * 1.6, z: (R() - 0.5) * 1.2, v: R() * 0.6, sp: (R() - 0.5) * 8, d: R() * 0.3 }; });
  return { meshes: items.map(i => i.m), update(at, age) { for (const it of items) { const a = age - it.d; it.m.visible = a > 0 && a < 3; if (!it.m.visible) continue; it.m.position.set(at.x + it.x, at.y - it.v * a - 4.9 * a * a, at.z + it.z); it.m.rotation.set(a * it.sp, a * it.sp * 0.7, 0); } } };
}

// a small wooden rowing boat (local: long axis x), with two oars resting in the locks
export function makeRowboat() {
  const G = new THREE.Group(), wood = std({ ...tiled('worn_planks', 2, 1), color: 0xa07850, roughness: 0.85, side: THREE.DoubleSide });
  const hull = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wood)); hull.scale.set(1.7, 0.5, 0.65); hull.position.y = 0.42; G.add(hull);
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), std({ color: 0x6a4a2a, roughness: 0.8 }))); rim.rotation.x = Math.PI / 2; rim.scale.set(1.7, 0.65, 1); rim.position.y = 0.42; G.add(rim);
  const seat = sh(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 1.2), wood)); seat.position.set(-0.1, 0.32, 0); G.add(seat);
  return G;
}
