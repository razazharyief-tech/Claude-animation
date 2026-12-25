// Props + VFX for the "Putri Iklan" backdrop. Every brand, label and screen here is invented ("KILAU" is a made-up
// shampoo): no real logos, products, channels or people.
import * as THREE from 'three';
import { V, clamp, easeOut } from './anim.js';
import { rng } from './textures.js';
import { line, blob, rrect, INK, drawHuman, makeCard, PUTRI, W as CW, H as CH } from './chars2d.js';
import { puffTexture } from './world.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export const popScale = (k) => k <= 0 ? 0.0001 : k >= 1 ? 1 : easeOut(k) * (1 + 0.25 * Math.sin(k * Math.PI));
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function txt(g, s, x, y, size, col = '#fff', { w = 900, align = 'center', stroke = 0, sc = INK } = {}) {
  g.font = `${w} ${size}px Cap, sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = stroke; g.strokeStyle = sc; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
function heartPath(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.45); g.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); }
function star4(g, x, y, r, col = '#fff') { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.22 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); }

// ---------------- sprites ----------------
const spriteMat = (tex, o = {}) => new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, ...o });
let _heart = null;
export const heartTex = () => _heart || (_heart = canvasTex(256, 256, (g) => { heartPath(g, 128, 150, 70); g.fillStyle = '#ff3a62'; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 0.7; blob(g, 92, 104, 18, 12, '#fff', 0); }));
let _twinkle = null;
const twinkleTex = () => _twinkle || (_twinkle = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 40); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); star4(g, 64, 64, 60); }));
export function glowTex(inner = 'rgba(255,250,220,1)') {
  return canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/,1\)$/, ',.6)')); gr.addColorStop(1, inner.replace(/,[\d.]+\)$/, ',0)')); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
}
export function glow(scene, col = 'rgba(255,240,200,1)', size = 1) { const s = new THREE.Sprite(spriteMat(glowTex(col), { blending: THREE.AdditiveBlending })); s.scale.setScalar(size); scene.add(s); return s; }
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK } = {}) {
  const s = new THREE.Sprite(spriteMat(canvasTex(1024, 256, (g) => txt(g, text, 512, 134, 150, color, { stroke: 34, sc: stroke }))));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}
// a particle pool of hearts or twinkles: burst / float up / swirl / rocket
export function particles(scene, n = 30, kind = 'heart', color = 0xffffff) {
  const tex = kind === 'heart' ? heartTex() : twinkleTex(), R = rng(kind === 'heart' ? 5 : 11);
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(spriteMat(tex, { color, blending: kind === 'heart' ? THREE.NormalBlending : THREE.AdditiveBlending })); scene.add(s); s.visible = false; return { s, a: R() * 6.283, b: R(), v: 0.5 + R(), ph: R(), sz: 0.6 + R() * 0.8 }; });
  const api = {
    sprites: P.map(o => o.s),
    hide() { P.forEach(o => (o.s.visible = false)); },
    burst(at, age, { spread = 1, size = 0.12, life = 1.2, grav = 0.4 } = {}) {
      for (const o of P) { const k = age / life; o.s.visible = age >= 0 && k < 1; if (!o.s.visible) continue; const v = o.v * spread * easeOut(k);
        o.s.position.set(at.x + Math.cos(o.a) * v, at.y + Math.sin(o.a) * v * 0.8 + (o.b - 0.3) * v - grav * k * k, at.z + Math.sin(o.a * 1.7) * v * 0.4);
        o.s.scale.setScalar(size * o.sz * (k < 0.15 ? k / 0.15 : 1 - Math.max(0, k - 0.7) / 0.3)); o.s.material.rotation = Math.sin(age * 6 + o.ph * 9) * 0.3; }
    },
    float(at, t, { w = 2, h = 2.5, d = 1, size = 0.1, speed = 0.3, op = 1 } = {}) {
      for (const o of P) { const k = ((o.ph + t * speed * (0.6 + o.v * 0.4)) % 1); o.s.visible = op > 0.01;
        o.s.position.set(at.x + (o.b - 0.5) * w + Math.sin(t * 1.5 + o.a) * 0.15, at.y + k * h, at.z + (Math.cos(o.a) * 0.5) * d);
        o.s.scale.setScalar(size * o.sz * Math.sin(Math.PI * k) * (0.7 + 0.3 * Math.sin(t * 8 + o.a))); o.s.material.opacity = op; o.s.material.rotation = Math.sin(t * 2 + o.a) * 0.3; }
    },
    swirl(at, t, { r = 0.7, h = 1.8, size = 0.08, op = 1, speed = 1 } = {}) {
      for (const o of P) { const a = o.a + t * (0.8 + o.v) * speed, y = ((o.ph + t * 0.25 * o.v) % 1) * h; o.s.visible = op > 0.01;
        o.s.position.set(at.x + Math.cos(a) * r * (0.6 + o.v * 0.3), at.y + y, at.z + Math.sin(a) * r * (0.6 + o.v * 0.3));
        o.s.scale.setScalar(size * o.sz * (0.6 + 0.4 * Math.sin(t * 9 + o.a))); o.s.material.opacity = op; }
    },
    // sparkle along a set of points (eg. the hair), twinkling
    along(pts, t, { size = 0.08, op = 1 } = {}) {
      P.forEach((o, i) => { const p = pts[i % pts.length]; const tw = Math.max(0, Math.sin(t * 5 + o.a * 3)); o.s.visible = op > 0.01 && tw > 0.05; if (!o.s.visible) return;
        o.s.position.set(p.x + (o.b - 0.5) * 0.3, p.y + (o.ph - 0.5) * 0.3, p.z + 0.05); o.s.scale.setScalar(size * o.sz * tw); o.s.material.opacity = op; o.s.material.rotation = t + o.a; });
    },
  };
  return api;
}
// soft clouds (a cluster of puffs) for the dream sky
export function cloud(scene, { size = 1, color = 0xffffff, n = 7, seed = 1, op = 0.95 } = {}) {
  const G = new THREE.Group(), R = rng(seed);
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), color, transparent: true, depthWrite: false, opacity: op, fog: false })); s.position.set((R() - 0.5) * 2.4 * size, (R() - 0.3) * 0.6 * size, (R() - 0.5) * 0.6 * size); s.scale.setScalar(size * (1.2 + R() * 1.0)); s.material.rotation = R() * 6; G.add(s); }
  scene.add(G); return G;
}
// cartoon moon + sleepy face, and the sunglasses sun (sprites redrawn when the pose changes)
function faceSprite(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(spriteMat(tex)); s.scale.setScalar(size); let key = '';
  s.userData.set = (st) => { const k = JSON.stringify(st); if (k === key) return; key = k; g.clearRect(0, 0, 512, 512); draw(g, st); tex.needsUpdate = true; };
  return s;
}
export function moon(scene, size = 3) {
  const s = faceSprite(size, (g, st) => {
    const gr = g.createRadialGradient(256, 256, 100, 256, 256, 256); gr.addColorStop(0, 'rgba(255,250,210,.55)'); gr.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    blob(g, 256, 256, 150, 150, '#fff6c8', 12); g.globalAlpha = 0.25; blob(g, 210, 200, 30, 26, '#d8c890', 0); blob(g, 310, 320, 22, 20, '#d8c890', 0); blob(g, 300, 180, 14, 14, '#d8c890', 0); g.globalAlpha = 1;
    // sleepy face: closed eyes, small smile, nightcap
    for (const x of [205, 305]) { g.beginPath(); g.arc(x, 250, 22, 0.1 * Math.PI, 0.9 * Math.PI); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); }
    g.beginPath(); g.arc(256, 300, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.lineWidth = 9; g.stroke();
    g.globalAlpha = 0.45; blob(g, 175, 295, 24, 13, '#ff8aa0', 0); blob(g, 337, 295, 24, 13, '#ff8aa0', 0); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(140, 170); g.quadraticCurveTo(260, 40, 380, 150); g.quadraticCurveTo(420, 230, 440, 260); g.quadraticCurveTo(300, 140, 140, 170); g.fillStyle = '#4a6ab0'; g.fill(); g.lineWidth = 9; g.stroke(); blob(g, 440, 268, 22, 22, '#ffffff', 8);
  });
  scene.add(s); s.userData.set({}); return s;
}
export function sunFace(scene, size = 4) {
  const s = faceSprite(size, (g, st) => {
    const ph = st.ph || 0, wink = st.wink || 0;
    g.save(); g.translate(256, 256); g.rotate(ph * 0.6);
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-26, -150); g.lineTo(0, -238 - (i % 2) * 14); g.lineTo(26, -150); g.closePath(); g.fillStyle = i % 2 ? '#ffb21a' : '#ffd23a'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); }
    g.restore();
    blob(g, 256, 256, 150, 150, '#ffd84a', 12);
    g.globalAlpha = 0.5; blob(g, 180, 320, 30, 16, '#ff8a5a', 0); blob(g, 332, 320, 30, 16, '#ff8a5a', 0); g.globalAlpha = 1;
    // sunglasses (one lens tips down for the wink)
    rrect(g, 150, 210, 95, 62, 20, '#14161c', 8); line(g, [[245, 228], [267, 228]], 10);
    if (wink > 0.5) { rrect(g, 267, 240, 95, 40, 16, '#14161c', 8); g.beginPath(); g.arc(314, 222, 18, 1.1 * Math.PI, 1.9 * Math.PI); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
    else rrect(g, 267, 210, 95, 62, 20, '#14161c', 8);
    g.globalAlpha = 0.7; line(g, [[170, 225], [195, 215]], 8, '#fff'); g.globalAlpha = 1;
    g.beginPath(); g.arc(256, 315, 52, 0.12 * Math.PI, 0.88 * Math.PI); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
  });
  scene.add(s); s.userData.set({}); return s;
}
// a bubble (snot bubble / dream bubble)
export function bubble(scene) {
  const s = new THREE.Sprite(spriteMat(canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 80, 128, 128, 124); gr.addColorStop(0, 'rgba(200,235,255,.08)'); gr.addColorStop(0.85, 'rgba(200,235,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(43,32,38,.6)'; g.stroke(); g.globalAlpha = 0.9; blob(g, 88, 80, 26, 16, '#fff', 0); blob(g, 70, 108, 8, 8, '#fff', 0); })));
  scene.add(s); return s;
}

// ---------------- 2D cards ----------------
// rooster (side view, faces +x)
export function drawRooster(g, o = {}) {
  const cx = CW / 2, fy = 1080, ph = o.ph || 0, crow = o.crow || 0, f = o.facing ?? 1;
  g.save(); g.translate(cx, fy); g.scale(f * 0.55, 0.55); g.translate(-cx, -fy);
  const by = fy - 330 + (o.bob || 0);
  for (const dx of [-30, 30]) { line(g, [[cx + dx, by + 120], [cx + dx + 10, fy - 20]], 16, '#e8a020'); line(g, [[cx + dx - 30, fy - 10], [cx + dx + 50, fy - 10]], 14, '#e8a020'); }
  // tail feathers
  for (const [a, c] of [[-2.4, '#2a6a4a'], [-2.0, '#d8382c'], [-1.6, '#1a4a8a'], [-2.8, '#e8a020']]) { const aa = a + Math.sin(ph * 6 + a) * 0.05; g.save(); g.translate(cx - 120, by - 20); g.rotate(aa); g.beginPath(); g.ellipse(110, 0, 130, 34, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.restore(); }
  blob(g, cx, by + 20, 170, 130, '#fbf6ee', 12);
  g.save(); g.beginPath(); g.ellipse(cx - 20, by + 40, 90, 60, -0.3, 0, 7); g.fillStyle = '#e8dcc8'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.restore();
  const hx = cx + 130, hy = by - 120 - crow * 30;
  line(g, [[cx + 90, by - 30], [hx, hy]], 70, INK); line(g, [[cx + 90, by - 30], [hx, hy]], 54, '#fbf6ee');
  blob(g, hx, hy, 70, 66, '#fbf6ee', 11);
  for (let i = 0; i < 3; i++) blob(g, hx - 40 + i * 30, hy - 62 - (i % 2) * 10, 24, 30, '#e0302a', 8);
  blob(g, hx + 20, hy + 70, 18, 30, '#e0302a', 7);
  // beak opens when crowing
  g.save(); g.translate(hx + 60, hy + 4); g.rotate(-0.25 * crow); g.beginPath(); g.moveTo(0, -18); g.lineTo(60, 0); g.lineTo(0, 4); g.closePath(); g.fillStyle = '#ffb21a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore();
  g.save(); g.translate(hx + 60, hy + 10); g.rotate(0.35 * crow); g.beginPath(); g.moveTo(0, -4); g.lineTo(48, 4); g.lineTo(0, 18); g.closePath(); g.fillStyle = '#ffb21a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore();
  if (o.shades) { rrect(g, hx - 10, hy - 26, 76, 36, 12, '#14161c', 6); } else { blob(g, hx + 22, hy - 12, 13, 15, INK, 0); blob(g, hx + 26, hy - 16, 4, 4, '#fff', 0); }
  // wing flaps while crowing
  g.save(); g.translate(cx + 10, by); g.rotate(-0.6 * crow * Math.abs(Math.sin(ph * 20))); g.beginPath(); g.ellipse(-40, 10, 100, 55, -0.2, 0, 7); g.fillStyle = '#f0e6d4'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.restore();
  g.restore();
}
export const rooster = (opts) => makeCard((g, s) => drawRooster(g, s), { shadowW: 0.35, ...opts });

// ---------------- 3D props ----------------
// a TV whose screen shows a parody shampoo ad (Putri + flowing hair + sparkles) or the KILAU packshot or static
const _personCanvas = document.createElement('canvas'); _personCanvas.width = CW / 2; _personCanvas.height = CH / 2;
function drawPersonInto(g, spec, pose, x, y, s) {
  const pc = _personCanvas, pg = pc.getContext('2d'); pg.setTransform(0.5, 0, 0, 0.5, 0, 0); pg.clearRect(0, 0, CW, CH); drawHuman(pg, spec, pose);
  g.drawImage(pc, x - pc.width * s / 2, y - pc.height * s, pc.width * s, pc.height * s);
}
export function drawBottle(g, x, y, s = 1, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  rrect(g, -70, -320, 140, 320, 50, '#ff7ab0', 10); rrect(g, -34, -400, 68, 90, 14, '#ffd24a', 9);
  rrect(g, -56, -240, 112, 130, 16, '#ffffff', 0);
  txt(g, 'KILAU', 0, -200, 42, '#d8327a'); txt(g, 'SYAMPU', 0, -150, 22, '#7a3a5a');
  g.globalAlpha = 0.55; line(g, [[-44, -300], [-44, -40]], 14, '#fff'); g.globalAlpha = 1;
  g.restore();
}
const SCREENS = {
  ad(g, w, h, s) {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff9ac8'); gr.addColorStop(0.5, '#c58cff'); gr.addColorStop(1, '#7ad8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const t = s.t || 0;
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.beginPath(); g.arc((i * 173 + t * 60) % w, 80 + (i * 97) % (h - 160), 40 + (i % 3) * 20, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    drawPersonInto(g, PUTRI, { facing: -0.3, expr: 'happy', wind: 1, windDir: 1, ph: t, armR: [-2.6, 0.4], tilt: -0.1 + 0.08 * Math.sin(t * 3) }, w * 0.42, h * 1.18, 0.95);
    for (let i = 0; i < 7; i++) { const tw = Math.max(0, Math.sin(t * 6 + i * 1.7)); star4(g, w * 0.5 + Math.cos(i * 2.1) * w * 0.25, h * 0.35 + Math.sin(i * 1.3) * h * 0.2, 40 * tw); }
    drawBottle(g, w * 0.82, h * 0.92, 0.55 + 0.03 * Math.sin(t * 4));
    rrect(g, 30, h - 90, 360, 64, 18, '#ffffff', 0); txt(g, 'BERKILAT 100%', 210, h - 58, 34, '#d8327a');
  },
  pack(g, w, h, s) {
    const t = s.t || 0, gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.6); gr.addColorStop(0, '#ffe0f0'); gr.addColorStop(1, '#d8327a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h * 0.55); g.rotate(t * 0.5); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -w); g.lineTo(90, -w); g.fill(); } g.restore();
    drawBottle(g, w / 2, h * 0.9, 1.0 + 0.04 * Math.sin(t * 5));
    txt(g, 'KILAU', w / 2, 90, 110, '#ffffff', { stroke: 16, sc: '#7a1a4a' });
    for (let i = 0; i < 6; i++) { const tw = Math.max(0, Math.sin(t * 7 + i * 2)); star4(g, w / 2 + Math.cos(i) * 240, h * 0.5 + Math.sin(i * 2) * 160, 46 * tw); }
  },
  static(g, w, h, s) { const R = rng(1 + Math.floor((s.t || 0) * 30)); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const v = Math.floor(R() * 255); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 8, 8); } },
  off(g, w, h) { g.fillStyle = '#0c0e12'; g.fillRect(0, 0, w, h); },
};
export function makeTV({ w = 1.3, h = 0.75, stand = true, frame = 0x18191d } = {}) {
  const G = new THREE.Group();
  const body = sh(new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.07), std({ color: frame, metalness: 0.5, roughness: 0.35 }))); G.add(body);
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.036; G.add(scr);
  if (stand) { const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.05), std({ color: frame }))); leg.position.y = -h / 2 - 0.15; G.add(leg); const ft = sh(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.25), std({ color: frame }))); ft.position.y = -h / 2 - 0.3; G.add(ft); }
  const light = new THREE.PointLight(0xffb0e0, 0, 4, 2); light.position.z = 0.6; G.add(light);
  let key = '', lf = -9;
  return { group: G, screen: scr, light, set(kind, st = {}) { const k = kind + JSON.stringify(st), f = window.__frame | 0, fresh = f - lf !== 1; lf = f; if (k === key) return; if (key && !fresh && f % 2 && k.slice(0, 3) === key.slice(0, 3)) return; key = k; SCREENS[kind](g, c.width, c.height, st); tex.needsUpdate = true; } };
}
// a 3D bottle for the packshot (lathe body + label)
export function makeBottle() {
  const G = new THREE.Group();
  const prof = [[0, 0], [0.09, 0], [0.11, 0.02], [0.115, 0.06], [0.115, 0.3], [0.1, 0.36], [0.06, 0.4], [0.045, 0.42], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
  const label = canvasTex(1024, 512, (g) => { g.fillStyle = '#ff7ab0'; g.fillRect(0, 0, 1024, 512); rrect(g, 300, 90, 424, 330, 40, '#ffffff', 0); txt(g, 'KILAU', 512, 210, 120, '#d8327a'); txt(g, 'SYAMPU BERKILAT', 512, 320, 44, '#7a3a5a'); star4(g, 690, 140, 50, '#ffd24a'); });
  const body = sh(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }))); G.add(body);
  const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.09, 32), new THREE.MeshPhysicalMaterial({ color: 0xffd24a, metalness: 0.6, roughness: 0.2, clearcoat: 1 }))); cap.position.y = 0.46; G.add(cap);
  return G;
}
export function makePedestal(color = 0xfdf6ff) {
  const G = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 });
  const a = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.18, 64), m)); a.position.y = 0.09; G.add(a);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.015, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.18; G.add(ring);
  return G;
}
export function makeLamppost() {
  const G = new THREE.Group(), metal = std({ color: 0x3a4048, metalness: 0.6, roughness: 0.4 });
  const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4, 14), metal)); pole.position.y = 2; G.add(pole);
  const arm = sh(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), metal)); arm.position.set(0.32, 3.95, 0); G.add(arm);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.16), new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false })); lamp.position.set(0.6, 3.9, 0); G.add(lamp);
  return G;
}
// billboard: a framed screen on two posts (uses the TV screens)
export function makeBillboard() {
  const tv = makeTV({ w: 4.2, h: 2.36, stand: false, frame: 0xe8e4da });
  const metal = std({ color: 0x5a6068, metalness: 0.6, roughness: 0.4 });
  for (const x of [-1.3, 1.3]) { const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 12), metal)); p.position.set(x, -2.8, -0.1); tv.group.add(p); }
  return tv;
}
// mirror (disco) ball + coloured light beams
export function discoBall(scene) {
  const G = new THREE.Group(); scene.add(G);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15, flatShading: true })); G.add(ball);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3, 4), std({ color: 0x222222 })); str.position.y = 1.85; G.add(str);
  const beams = [0xff3a8a, 0x3ad8ff, 0xffd23a, 0x8a5aff, 0x3aff8a, 0xff7a3a].map((c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.6, 6, 24, 1, true).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); scene.add(m); return m; });
  return { group: G, ball, beams, update(t, at, beat = 0, op = 1) { G.position.copy(at); ball.rotation.y = t * 0.8; beams.forEach((m, i) => { m.position.copy(at).add(V(0, 0.3 + (i % 2) * 0.1, 0)); m.rotation.set(0.5 + 0.35 * Math.sin(t * 1.3 + i), i * 1.047 + t * 0.6, 0.4 * Math.cos(t * 1.1 + i * 2), 'YXZ'); m.material.opacity = op * (0.1 + 0.12 * beat); m.visible = op > 0.01; }); } };
}
export function makeSofa(color = 0xd8382c) {
  const G = new THREE.Group(), m = std({ color, roughness: 0.9 });
  const seat = sh(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 0.8), m)); seat.position.y = 0.25; G.add(seat);
  const back = sh(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.2), m)); back.position.set(0, 0.7, -0.32); G.add(back);
  for (const x of [-0.95, 0.95]) { const a = sh(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.8), m)); a.position.set(x, 0.42, 0); G.add(a); }
  return G;
}
export function makeTable() {
  const G = new THREE.Group(), m = std({ color: 0xe8e4da, roughness: 0.4, metalness: 0.2 });
  const top = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 40), m)); top.position.y = 0.75; G.add(top);
  const leg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 12), std({ color: 0x2a2a2e }))); leg.position.y = 0.375; G.add(leg);
  const cup = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 20), new THREE.MeshPhysicalMaterial({ color: 0xc8905a, transmission: 0.3, roughness: 0.2 }))); cup.position.set(0.15, 0.83, 0.1); G.add(cup);
  G.userData.cup = cup; return G;
}
