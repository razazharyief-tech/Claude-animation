// Props + VFX for "12 jam demi sebuah impian": a phone whose screen is redrawn per state (all UI is original — no real
// app or game branding), a bed, a door, traffic, money, bread, a hologram hero, god rays, flares, sparks and pain auras.
import * as THREE from 'three';
import { V, clamp, easeOut } from './anim.js';
import { rng } from './textures.js';
import { line, blob, rrect, INK } from './chars2d.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const popScale = (k) => k <= 0 ? 0.0001 : k >= 1 ? 1 : easeOut(k) * (1 + 0.25 * Math.sin(k * Math.PI));
const F = (w, s) => `${w} ${s}px Cap, sans-serif`;
function txt(g, s, x, y, size, col = '#fff', { w = 900, align = 'center', stroke = 0, sc = INK } = {}) {
  g.font = F(w, size); g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = stroke; g.strokeStyle = sc; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
function diamond(g, x, y, r, col = '#5fd8ff') { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y - r * 0.2); g.lineTo(x, y + r); g.lineTo(x - r * 0.8, y - r * 0.2); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }

// ---------------- the hero of the phone game (original design: a golden knight with a cape and a blade) ----------------
export function drawHero(g, cx, cy, s = 1, glow = 1, t = 0) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  if (glow > 0) { const gr = g.createRadialGradient(0, -40, 10, 0, -40, 260); gr.addColorStop(0, `rgba(255,220,120,${0.55 * glow})`); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = gr; g.fillRect(-300, -320, 600, 560); }
  // cape
  g.beginPath(); g.moveTo(-70, -120); g.quadraticCurveTo(-160 + Math.sin(t * 3) * 14, 60, -120, 200); g.lineTo(120, 200); g.quadraticCurveTo(160 + Math.sin(t * 3 + 1) * 14, 60, 70, -120); g.closePath();
  g.fillStyle = '#b8202a'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  // legs + body armour
  for (const sx of [-1, 1]) rrect(g, sx * 38 - 22, 60, 44, 140, 16, '#d8a02a', 7);
  g.beginPath(); g.moveTo(-80, -110); g.lineTo(80, -110); g.lineTo(60, 70); g.lineTo(-60, 70); g.closePath(); g.fillStyle = '#e8b83a'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#fff3c0'; g.beginPath(); g.moveTo(0, -95); g.lineTo(26, -40); g.lineTo(0, 10); g.lineTo(-26, -40); g.closePath(); g.fill();   // chest gem
  g.fillStyle = '#5fd8ff'; g.beginPath(); g.arc(0, -40, 12, 0, 7); g.fill();
  for (const sx of [-1, 1]) { blob(g, sx * 92, -108, 40, 30, '#f2c84a', 7); }      // pauldrons
  // arms + blade
  line(g, [[-92, -100], [-120, -20], [-100, 40]], 26, '#d8a02a'); line(g, [[92, -100], [130, -40], [160, -90]], 26, '#d8a02a');
  g.save(); g.translate(165, -95); g.rotate(-0.5); g.shadowColor = '#7ff3ff'; g.shadowBlur = 30 * glow;
  g.fillStyle = '#e8fbff'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(6, -260); g.lineTo(0, -290); g.lineTo(-6, -260); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  g.shadowBlur = 0; rrect(g, -34, -8, 68, 16, 6, '#e8b83a', 5); g.restore();
  // helmet with a visor slit and a crest
  blob(g, 0, -170, 62, 66, '#e8b83a', 8);
  g.fillStyle = '#1a1220'; g.fillRect(-38, -176, 76, 14); g.fillStyle = '#7ff3ff'; g.fillRect(-30, -173, 60, 8);
  g.beginPath(); g.moveTo(-10, -236); g.quadraticCurveTo(0, -310, 40, -300); g.quadraticCurveTo(10, -270, 10, -236); g.closePath(); g.fillStyle = '#d8382c'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.restore();
}

// ---------------- phone screens (540 x 1080) ----------------
const SCREENS = {
  alarm(g, w, h, s) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2a4a'); gr.addColorStop(1, '#3a2a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    txt(g, s.time || '6:00', w / 2, 330, 190, '#fff'); txt(g, 'PAGI', w / 2, 470, 60, '#c8d4ff');
    const ring = (s.ring ?? 0); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,210,90,${0.6 - i * 0.18})`; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, 680, 70 + i * 30 + ring * 20, 0, 7); g.stroke(); }
    blob(g, w / 2, 680, 60, 60, '#ffd23a', 0);
    rrect(g, 70, 880, 180, 90, 45, '#2a3a5a', 0); txt(g, 'TUNDA', 160, 925, 36); rrect(g, 290, 880, 180, 90, 45, '#e8742a', 0); txt(g, 'BANGUN', 380, 925, 36);
  },
  order(g, w, h, s) {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8742a'; g.fillRect(0, 0, w, 150); txt(g, 'HANTAR.KU', w / 2, 80, 56);
    // map with a route
    g.fillStyle = '#dfe8d8'; g.fillRect(30, 180, w - 60, 420); g.strokeStyle = '#fff'; g.lineWidth = 18; for (const [a, b, c, d] of [[30, 300, 510, 260], [200, 180, 240, 600], [30, 500, 510, 520]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    g.strokeStyle = '#e8742a'; g.lineWidth = 10; g.setLineDash([22, 12]); g.beginPath(); g.moveTo(90, 540); g.lineTo(220, 500); g.lineTo(230, 280); g.lineTo(440, 250); g.stroke(); g.setLineDash([]);
    blob(g, 90, 540, 20, 20, '#2f7fe0', 5); blob(g, 440, 250, 22, 22, '#d8382c', 5);
    const k = s.pop ?? 1;
    g.save(); g.translate(w / 2, 800); g.scale(k, k);
    rrect(g, -230, -170, 460, 340, 30, '#ffffff', 6);
    txt(g, s.title || 'PESANAN BARU!', 0, -115, 46, '#d8382c'); txt(g, s.line1 || 'Nasi Lemak Ayam x2', 0, -45, 34, '#2b2026', { w: 700 }); txt(g, s.line2 || '3.2 km  •  RM 5.40', 0, 5, 32, '#6b6460', { w: 700 });
    rrect(g, -180, 60, 360, 80, 40, s.tap ? '#2fb36a' : '#e8742a', 0); txt(g, s.tap ? 'DITERIMA!' : 'TERIMA', 0, 100, 40);
    g.restore();
  },
  chat(g, w, h, s) {
    g.fillStyle = '#ece5dd'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3f4a'; g.fillRect(0, 0, w, 140); txt(g, 'Pelanggan', w / 2, 75, 44);
    const msgs = s.msgs || ['Mana order saya??', 'Dah 40 minit!!', 'LAMBAT GILA', '>:(']; const n = s.n ?? msgs.length;
    msgs.slice(0, n).forEach((m, i) => { const y = 230 + i * 150; rrect(g, 30, y - 55, 420, 110, 24, '#ffffff', 4); txt(g, m, 240, y, 40, i >= 2 ? '#d8382c' : '#2b2026', { w: 800 }); });
  },
  rating(g, w, h, s) {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); txt(g, 'PENILAIAN', w / 2, 140, 52, '#2b2026');
    for (let i = 0; i < 5; i++) { const x = 80 + i * 95, on = i < (s.stars ?? 1); g.save(); g.translate(x, 330); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 18 : 42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = on ? '#ffc21a' : '#d8d2c8'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore(); }
    txt(g, '1.0', w / 2, 470, 120, '#d8382c');
    rrect(g, 40, 600, 460, 200, 24, '#ffffff', 4); txt(g, '"Penghantar tak guna."', w / 2, 700, 36, '#2b2026', { w: 700 });
  },
  earn(g, w, h, s) {
    g.fillStyle = '#1e2430'; g.fillRect(0, 0, w, h); txt(g, 'PENDAPATAN HARI INI', w / 2, 150, 40, '#c8d4ff');
    txt(g, 'RM ' + (s.amount ?? 92.4).toFixed(2), w / 2, 330, 96, '#ffffff');
    const p = s.p ?? 0.92; rrect(g, 50, 470, w - 100, 60, 30, '#3a4250', 0); rrect(g, 50, 470, Math.max(60, (w - 100) * p), 60, 30, p >= 1 ? '#2fb36a' : '#ffc21a', 0);
    txt(g, `SASARAN RM 100  (${Math.round(p * 100)}%)`, w / 2, 590, 32, '#c8d4ff', { w: 700 });
    txt(g, s.note || '', w / 2, 800, 44, '#ffd23a');
  },
  shop(g, w, h, s) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0f3a'); gr.addColorStop(1, '#4a1a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(255,210,120,${0.12 + 0.08 * Math.sin((s.t || 0) * 2 + i)})`; g.lineWidth = 18; g.beginPath(); g.moveTo(w / 2, 470); const a = i / 16 * 6.283 + (s.t || 0) * 0.2; g.lineTo(w / 2 + Math.cos(a) * 700, 470 + Math.sin(a) * 700); g.stroke(); }
    txt(g, 'SKIN', w / 2, 90, 54, '#ffd23a', { stroke: 10 }); txt(g, 'LEGENDARY', w / 2, 160, 72, '#ffffff', { stroke: 12, sc: '#8a3a00' });
    drawHero(g, w / 2, 620, 1.05, 1, s.t || 0);
    rrect(g, 60, 880, w - 120, 130, 30, s.bought ? '#2fb36a' : '#e8b83a', 6);
    if (s.bought) txt(g, 'BERJAYA!', w / 2, 945, 52, '#fff'); else { diamond(g, 150, 945, 36); txt(g, '5,000', 300, 945, 58, '#2b2026'); }
  },
  match(g, w, h, s) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1a3a'); gr.addColorStop(1, '#1a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    txt(g, 'RANKED', w / 2, 110, 50, '#7ff3ff'); txt(g, 'MATCH FOUND', w / 2, 190, 64, '#ffffff', { stroke: 10 });
    drawHero(g, w / 2, 560, 0.85, 0.7, s.t || 0);
    if (s.chat) { rrect(g, 30, 800, w - 60, 140, 24, 'rgba(0,0,0,.65)', 4); txt(g, 'Teammate:', 120, 840, 30, '#7ff3ff', { align: 'left', w: 700 }); txt(g, 'Bro, jangan feed!', w / 2, 895, 48, '#ff6a5a'); }
  },
  newskin(g, w, h, s) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a0a1a'); gr.addColorStop(1, '#8a1a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    txt(g, 'BARU!', w / 2, 120, 90, '#ffd23a', { stroke: 12 }); txt(g, 'SKIN LEGENDARY 2', w / 2, 220, 48, '#fff');
    g.save(); g.filter = 'hue-rotate(160deg)'; drawHero(g, w / 2, 640, 1.0, 1, s.t || 0); g.restore();
    rrect(g, 60, 900, w - 120, 120, 30, '#e8b83a', 6); diamond(g, 150, 960, 34); txt(g, '8,000', 300, 960, 56, '#2b2026');
  },
};
export function makePhone({ w = 0.16, h = 0.32 } = {}) {
  const G = new THREE.Group();
  const body = sh(new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, h + 0.012, 0.012), std({ color: 0x1a1c22, metalness: 0.6, roughness: 0.3 }))); G.add(body);
  const c = document.createElement('canvas'); c.width = 540; c.height = 1080; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.0065; G.add(scr);
  const glow = new THREE.PointLight(0x9fc8ff, 0, 1.5, 2); glow.position.z = 0.15; G.add(glow);
  let key = '';
  return {
    group: G, glow, screen: scr,
    set(kind, state = {}) { const k = kind + JSON.stringify(state); if (k === key) return; key = k; g.clearRect(0, 0, 540, 1080); SCREENS[kind](g, 540, 1080, state); tex.needsUpdate = true; },
  };
}

// ---------------- room + street props ----------------
export function makeBed() {
  const G = new THREE.Group();
  const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 1.0), std({ color: 0x6a4a32, roughness: 0.8 }))); frame.position.y = 0.14; G.add(frame);
  const mat = sh(new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.18, 0.95), std({ color: 0xe8e4da, roughness: 0.95 }))); mat.position.y = 0.37; G.add(mat);
  const pillow = sh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.7), std({ color: 0xf6f2ea }))); pillow.position.set(-0.72, 0.52, 0); G.add(pillow);
  const blanket = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.98), std({ color: 0x3a5a8a, roughness: 0.95 }))); blanket.position.set(0.4, 0.49, 0); blanket.rotation.z = -0.03; G.add(blanket);
  return G;
}
export function makeDoor(color = 0x8a5a32) {
  const G = new THREE.Group();
  const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.12), std({ color: 0xd8d2c8 }))); frame.position.y = 1.1; G.add(frame);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.05), new THREE.MeshBasicMaterial({ color: 0x0c0a08 })); dark.position.set(0, 1.03, 0.07); G.add(dark);
  const piv = new THREE.Group(); piv.position.set(-0.46, 0, 0.09); G.add(piv);
  const leaf = sh(new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.05, 0.05), std({ color, roughness: 0.7 }))); leaf.position.set(0.46, 1.03, 0); piv.add(leaf);
  const knob = sh(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), std({ color: 0xd8c070, metalness: 0.9, roughness: 0.3 }))); knob.position.set(0.82, 1.0, 0.05); piv.add(knob);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.05), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0, toneMapped: false })); light.position.set(0, 1.03, 0.075); G.add(light);
  return { group: G, open(k) { piv.rotation.y = -k * 1.5; light.material.opacity = k * 0.9; } };
}
export function makeCar(color = 0x2f6fd0) {
  const G = new THREE.Group(), paint = std({ color, metalness: 0.5, roughness: 0.35 }), glass = std({ color: 0x1a2a3a, metalness: 0.2, roughness: 0.1 }), tyre = std({ color: 0x18181a, roughness: 0.9 });
  const body = sh(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, 1.75), paint)); body.position.y = 0.6; G.add(body);
  const cab = sh(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 1.6), glass)); cab.position.set(-0.2, 1.22, 0); G.add(cab);
  const roof = sh(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.58), paint)); roof.position.set(-0.25, 1.55, 0); G.add(roof);
  for (const [x, z] of [[1.3, 0.85], [1.3, -0.85], [-1.3, 0.85], [-1.3, -0.85]]) { const w = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), tyre)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); G.add(w); }
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff6d0, toneMapped: false }), tl = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
  for (const z of [0.6, -0.6]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.32), hl); a.position.set(2.01, 0.7, z); G.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.32), tl); b.position.set(-2.01, 0.7, z); G.add(b); }
  return G;
}
export function makeTrafficLight() {
  const G = new THREE.Group(), metal = std({ color: 0x3a3f46, metalness: 0.6, roughness: 0.4 });
  const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 4.2, 12), metal)); pole.position.y = 2.1; G.add(pole);
  const box = sh(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.35), metal)); box.position.set(0, 4.2, 0.1); G.add(box);
  const cols = [0xff2a1a, 0xffb21a, 0x2aff6a], lamps = cols.map((c, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(0, 4.55 - i * 0.35, 0.28); G.add(m); return m; });
  return { group: G, set(i) { lamps.forEach((m, j) => { m.material.color.set(j === i ? cols[j] : 0x202020); }); } };
}
export function makeBread() {
  const G = new THREE.Group();
  const loaf = sh(new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 10), std({ color: 0xd89a52, roughness: 0.8 }))); loaf.scale.set(1.4, 0.55, 0.9); G.add(loaf);
  const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 10, 0, Math.PI), std({ color: 0xf0f4f8, transparent: true, opacity: 0.6, roughness: 0.2, side: THREE.DoubleSide })); wrap.scale.set(1.4, 0.6, 0.95); G.add(wrap);
  return G;
}
export function makeNote(value = 10) {
  const t = canvasTex(256, 128, (g) => { g.fillStyle = value >= 10 ? '#d85a4a' : '#4a7ad8'; g.fillRect(0, 0, 256, 128); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6; g.strokeRect(12, 12, 232, 104); txt(g, 'RM' + value, 128, 66, 54); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 })); m.castShadow = true; return m;
}

// ---------------- VFX ----------------
export function glowTex(inner = 'rgba(255,250,220,1)', outer = 'rgba(255,200,120,0)') {
  return canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/,1\)$/, ',.6)')); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}
export function glow(scene, col = 'rgba(255,240,200,1)', size = 1, { add = true } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(col, col.replace(/,[\d.]+\)$/, ',0)')), transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
  s.scale.setScalar(size); scene.add(s); return s;
}
// god rays: a fan of soft additive planes from a point
export function godRays(scene, n = 9, col = 0xfff0c0) {
  const t = canvasTex(64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 64, 512); });
  const G = new THREE.Group(); scene.add(G); const R = rng(3);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + R() * 0.6, 6).translate(0, -3, 0), new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.4 })); m.rotation.z = (i / (n - 1) - 0.5) * 1.6; m.userData.ph = R() * 6; G.add(m); }
  return { group: G, update(t, op = 1) { G.children.forEach((m, i) => { m.material.opacity = op * (0.18 + 0.12 * Math.sin(t * 1.5 + m.userData.ph)); }); } };
}
export function sparks(scene, n = 30, color = 0xffd23a) {
  const t = glowTex('rgba(255,255,255,1)', 'rgba(255,200,80,0)');
  const R = rng(9), sp = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(s); return { s, a: R() * 6.28, b: R() * 2 - 1, v: 0.4 + R() * 1.0, ph: R() }; });
  return {
    sprites: sp.map(o => o.s),
    burst(at, age, { spread = 1, size = 0.06, life = 1.2, grav = -0.3 } = {}) {
      for (const o of sp) { const k = age / life; o.s.visible = age >= 0 && k < 1; if (!o.s.visible) continue; const v = o.v * spread; o.s.position.set(at.x + Math.cos(o.a) * v * k, at.y + o.b * v * k * 0.8 - grav * k * k, at.z + Math.sin(o.a) * v * k * 0.6); o.s.scale.setScalar(size * (1 - k * 0.5)); o.s.material.opacity = 1 - k; }
    },
    swirl(at, t, { r = 0.6, h = 1.6, size = 0.05, op = 1 } = {}) {
      for (const o of sp) { o.s.visible = op > 0.01; const a = o.a + t * (0.8 + o.v), y = ((o.ph + t * 0.25 * o.v) % 1) * h; o.s.position.set(at.x + Math.cos(a) * r * (0.6 + o.v * 0.4), at.y + y, at.z + Math.sin(a) * r * (0.6 + o.v * 0.4)); o.s.scale.setScalar(size * (0.6 + Math.sin(t * 6 + o.ph * 9) * 0.4)); o.s.material.opacity = op; }
    },
  };
}
// a 2D card that is a hologram of the game hero (additive, scanlines)
export function heroHolo() {
  const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  let last = -1;
  return { mesh: m, set(t) { const q = Math.floor(t * 15); if (q === last) return; last = q; g.clearRect(0, 0, 600, 800); drawHero(g, 300, 520, 1.2, 1.2, t); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = (q * 3) % 8; y < 800; y += 8) g.fillRect(0, y, 600, 3); g.globalCompositeOperation = 'source-over'; tex.needsUpdate = true; } };
}
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK } = {}) {
  const tex = canvasTex(1024, 256, (g) => { txt(g, text, 512, 134, 150, color, { stroke: 34, sc: stroke }); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}
// a thought bubble with an icon (house / family / ?)
export function thought(kind) {
  const tex = canvasTex(512, 512, (g) => {
    blob(g, 256, 230, 210, 170, '#ffffff', 10); blob(g, 120, 440, 36, 30, '#ffffff', 8); blob(g, 70, 490, 20, 18, '#ffffff', 6);
    if (kind === 'house') { g.fillStyle = '#d8382c'; g.beginPath(); g.moveTo(140, 230); g.lineTo(256, 120); g.lineTo(372, 230); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); rrect(g, 170, 230, 172, 120, 6, '#f2c84a', 8); rrect(g, 236, 280, 40, 70, 4, '#6a4a32', 6); txt(g, 'RUMAH?', 256, 390, 46, '#2b2026'); }
    else if (kind === 'family') { for (const [x, s, c] of [[180, 1, '#5a7ab0'], [256, 0.8, '#e8742a'], [330, 1, '#c86ad8']]) { blob(g, x, 200, 34 * s, 34 * s, '#f8f4ee', 7); rrect(g, x - 30 * s, 240, 60 * s, 90 * s, 20, c, 7); } txt(g, 'KELUARGA?', 256, 390, 42, '#2b2026'); }
    else txt(g, '?', 256, 240, 200, '#2b2026');
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.scale.setScalar(0.9); return s;
}
