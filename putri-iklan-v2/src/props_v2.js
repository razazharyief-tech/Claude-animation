// Props + VFX for the "Putri Iklan" backdrop. Every brand, label and screen here is invented ("KILAU" is a made-up
// shampoo): no real logos, products, channels or people.
import * as THREE from 'three';
import { V, clamp, easeOut } from './anim.js';
import { rng } from './textures.js';
import { line, blob, rrect, makeCard, W as CW, H as CH } from './chars2d.js';
import { drawChibi, PUTRI, ABANG, INK, heartPath as hp2, starPath, sparkle as spk } from './chibi.js';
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
// comic SFX word: optional starburst behind, two-tone fill, thick outline, drop shadow
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK, burst = null, color2 = null } = {}) {
  const s = new THREE.Sprite(spriteMat(canvasTex(1024, 256, (g) => {
    if (burst) { g.save(); g.translate(512, 128); g.scale(4, 1); g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = i % 2 ? 78 : 124; g.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.98); } g.closePath(); g.restore(); g.fillStyle = burst; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); }
    g.save(); g.translate(10, 12); txt(g, text, 512, 134, 150, 'rgba(40,20,40,.55)', { stroke: 34, sc: 'rgba(40,20,40,.55)' }); g.restore();
    g.font = '900 150px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = stroke; g.strokeText(text, 512, 134);
    const gr = g.createLinearGradient(0, 60, 0, 200); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, color); gr.addColorStop(1, color2 || color); g.fillStyle = gr; g.fillText(text, 512, 134);
    g.globalAlpha = 0.6; g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.strokeText(text, 506, 126);
  })));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}
// extra particle textures
let _petal = null, _note = null, _star = null, _foam = null;
const petalTex = () => _petal || (_petal = canvasTex(128, 128, (g) => { g.translate(64, 64); g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(40, -30, 34, 30, 0, 50); g.bezierCurveTo(-34, 30, -40, -30, 0, -50); g.fillStyle = '#ff9ac6'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#d8608e'; g.stroke(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(-10, -14, 10, 22, 0.2, 0, 7); g.fillStyle = '#fff'; g.fill(); }));
const noteTex = () => _note || (_note = canvasTex(128, 128, (g) => { g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = '#ff4f9b'; g.beginPath(); g.ellipse(44, 92, 22, 16, -0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(96, 80, 22, 16, -0.4, 0, 7); g.fillStyle = '#4fb8ff'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(64, 88); g.lineTo(64, 20); g.lineTo(116, 10); g.lineTo(116, 76); g.stroke(); }));
const starTex = () => _star || (_star = canvasTex(128, 128, (g) => { starPath(g, 64, 66, 54, 5, 0.46); g.fillStyle = '#ffd23a'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 0.7; g.beginPath(); g.ellipse(48, 52, 10, 7, -0.5, 0, 7); g.fillStyle = '#fff'; g.fill(); }));
const foamTex = () => _foam || (_foam = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 30, 64, 64, 60); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(0.85, 'rgba(220,245,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(80,120,160,.6)'; g.stroke(); g.globalAlpha = 0.95; g.beginPath(); g.ellipse(44, 40, 14, 9, -0.6, 0, 7); g.fillStyle = '#fff'; g.fill(); }));
// a particle pool of hearts or twinkles: burst / float up / swirl / rocket
export function particles(scene, n = 30, kind = 'heart', color = 0xffffff) {
  const tex = { heart: heartTex, petal: petalTex, note: noteTex, star: starTex, foam: foamTex }[kind]?.() || twinkleTex(), R = rng(kind.length * 7 + n);
  const P = Array.from({ length: n }, () => { const s = new THREE.Sprite(spriteMat(tex, { color, blending: kind === 'twinkle' ? THREE.AdditiveBlending : THREE.NormalBlending })); scene.add(s); s.visible = false; return { s, a: R() * 6.283, b: R(), v: 0.5 + R(), ph: R(), sz: 0.6 + R() * 0.8 }; });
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
    const mood = st.mood || 'sleep';
    if (mood === 'grumpy') { for (const x of [205, 305]) { blob(g, x, 250, 22, 26, INK, 0); blob(g, x - 6, 240, 7, 7, '#fff', 0); } line(g, [[175, 205], [230, 222]], 10); line(g, [[335, 205], [280, 222]], 10); g.beginPath(); g.arc(256, 330, 30, 1.15 * Math.PI, 1.85 * Math.PI); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
      for (let i = 0; i < 4; i++) { g.save(); g.translate(360, 170); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(6, 6); g.quadraticCurveTo(26, 6, 28, 24); g.lineWidth = 9; g.strokeStyle = '#e8304a'; g.stroke(); g.restore(); } }
    else { for (const x of [205, 305]) { g.beginPath(); g.arc(x, 250, 22, 0.1 * Math.PI, 0.9 * Math.PI); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); }
      if (mood === 'yawn') { blob(g, 256, 320, 34, 40, '#5a1a2a', 9); } else { g.beginPath(); g.arc(256, 300, 30, 0.2 * Math.PI, 0.8 * Math.PI); g.lineWidth = 9; g.stroke(); }
      if (st.bubble) { const b = st.bubble; g.globalAlpha = 0.85; blob(g, 300, 290 + b * 40, 10 + b * 50, 10 + b * 50, 'rgba(200,235,255,.45)', 4); g.globalAlpha = 1; } }
    g.globalAlpha = 0.45; blob(g, 175, 295, 24, 13, '#ff8aa0', 0); blob(g, 337, 295, 24, 13, '#ff8aa0', 0); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(140, 170); g.quadraticCurveTo(260, 40, 380, 150); g.quadraticCurveTo(420, 230, 440, 260); g.quadraticCurveTo(300, 140, 140, 170); g.fillStyle = '#5b7fd6'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); blob(g, 440, 268, 22, 22, '#ffffff', 8);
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

// ---------------- 3D props ----------------
// a TV whose screen shows a parody shampoo ad (Putri + flowing hair + sparkles) or the KILAU packshot or static
const _personCanvas = document.createElement('canvas'); _personCanvas.width = CW; _personCanvas.height = CH;
function drawPersonInto(g, spec, pose, x, y, s) {
  const pc = _personCanvas, pg = pc.getContext('2d'); pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, CW, CH); drawChibi(pg, spec, pose);
  g.drawImage(pc, x - pc.width * s / 4, y - pc.height * s / 2, pc.width * s / 2, pc.height * s / 2);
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
    drawPersonInto(g, PUTRI, { facing: -0.3, expr: Math.sin(t * 2) > 0.7 ? 'bliss' : 'happy', wind: 1, windDir: 1, ph: t, armR: [2.7, -0.4], armL: [-0.4, 0.3], tilt: -0.1 + 0.08 * Math.sin(t * 3) }, w * 0.4, h * 1.3, 1.25);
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
  wink(g, w, h, s) {                              // close-up: she winks and blows a kiss at the viewer
    const t = s.t || 0, gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#ffe0f0'); gr.addColorStop(1, '#ff7ab8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { g.globalAlpha = 0.3; hp2(g, (i * 157 + t * 40) % w, h - ((i * 89 + t * 60) % h), 20 + (i % 3) * 10); g.fillStyle = '#fff'; g.fill(); } g.globalAlpha = 1;
    drawPersonInto(g, PUTRI, { facing: 0, expr: s.kiss ? 'kiss' : 'happy', kiss: s.kiss ? 0.4 : 0, wink: s.wink ? 1 : 0, ph: t, wind: 0.3, windDir: 1, armR: s.kiss ? [-0.4, -2.3] : [0.3, -0.3], armsFront: true }, w * 0.5, h * 1.5, 2.6);
  },
  mirrorA(g, w, h, s) { const t = s.t || 0; g.fillStyle = '#cfe6ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8f4f8'; for (let i = 0; i < 6; i++) g.fillRect(0, i * h / 6, w, 3);
    drawPersonInto(g, ABANG, { facing: 0, expr: 'neutral', prop: 'brush', brushA: -2.0 + 0.4 * Math.sin(t * 30), armR: [-2.2 + 0.2 * Math.sin(t * 30), -1.6], armsFront: true, ph: t, mouth: 0.2 }, w * 0.5, h * 0.98, 2.4);
    g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.25, 0); g.lineTo(w * 0.05, h); g.lineTo(-w * 0.1, h); g.fill(); g.globalAlpha = 1; },
  mirrorP(g, w, h, s) { const t = s.t || 0; const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.7); gr.addColorStop(0, '#fff0f8'); gr.addColorStop(1, '#ffa0d0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) { const tw = Math.max(0, Math.sin(t * 6 + i * 1.7)); spk(g, (i * 137) % w, (i * 71) % h, 40 * tw); }
    drawPersonInto(g, PUTRI, { facing: 0, expr: 'happy', wink: s.wink ? 1 : 0, ph: t, wind: 0.6, windDir: 1, armR: [2.6, -0.6] }, w * 0.5, h * 0.98, 2.4);
    g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.25, 0); g.lineTo(w * 0.05, h); g.lineTo(-w * 0.1, h); g.fill(); g.globalAlpha = 1; },
  static(g, w, h, s) { const R = rng(1 + Math.floor((s.t || 0) * 30)); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const v = Math.floor(R() * 255); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 8, 8); } },
  off(g, w, h) { g.fillStyle = '#0c0e12'; g.fillRect(0, 0, w, h); },
};
export function makeTV({ w = 1.3, h = 0.75, stand = true, frame = 0x18191d, res = 1024 } = {}) {
  const G = new THREE.Group();
  const body = sh(new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.07), std({ color: frame, metalness: 0.5, roughness: 0.35 }))); G.add(body);
  const c = document.createElement('canvas'); c.width = res; c.height = Math.round(res * h / w); const g = c.getContext('2d');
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

// ---------------- v2 extras ----------------
// a framed poster of the princess for the bedroom wall (fan merch)
export function makePoster(w = 0.6, h = 0.85) {
  const tex = canvasTex(600, 850, (g, W2, H2) => { const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#ff9ac8'); gr.addColorStop(1, '#a88aff'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 14; i++) { g.globalAlpha = 0.35; spk(g, (i * 97) % W2, (i * 173) % H2, 30); } g.globalAlpha = 1;
    drawPersonInto(g, PUTRI, { facing: -0.2, expr: 'happy', wink: 1, armR: [2.6, -0.5], armL: [-0.4, 0.3], wind: 0.5, windDir: 1, ph: 0.3 }, W2 * 0.5, H2 * 0.97, 1.35);
    g.lineWidth = 16; g.strokeStyle = '#fff'; g.strokeRect(8, 8, W2 - 16, H2 - 16); hp2(g, 90, 90, 40); g.fillStyle = '#ff3b6b'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); m.receiveShadow = true; return m;
}
// bathroom sink + counter
export function makeSink() {
  const G = new THREE.Group();
  const cab = sh(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.5), std({ color: 0xf2efe8, roughness: 0.4 }))); cab.position.y = 0.375; G.add(cab);
  const top = sh(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.55), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1 }))); top.position.y = 0.77; G.add(top);
  const tap = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 12), std({ color: 0xdddddd, metalness: 1, roughness: 0.15 }))); tap.position.set(0, 0.88, -0.18); G.add(tap);
  return G;
}
// heart-shaped firework burst: n sparks on a heart outline, expanding with gravity and twinkle
export function heartFirework(scene, n = 60, color = 0xff6ab0) {
  const tex = twinkleTex(), items = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(spriteMat(tex, { color, blending: THREE.AdditiveBlending })); scene.add(s); s.visible = false; return s; });
  return { sprites: items, hide() { items.forEach(s => (s.visible = false)); }, update(at, age, { size = 4, life = 2.2, spark = 0.35 } = {}) {
    const k = age / life; items.forEach((s, i) => { s.visible = age >= 0 && k < 1; if (!s.visible) return; const t = i / n * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3) / 16, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; const e = easeOut(Math.min(1, k * 2.2));
      s.position.set(at.x + x * size * e, at.y + y * size * e - k * k * 1.5, at.z); s.scale.setScalar(spark * (1 - k) * (0.6 + 0.4 * Math.sin(age * 30 + i))); }); } };
}
// rocket streak (a glow sprite that rises before the burst)
export function laser(scene, color) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 12, 6, 1, true).translate(0, 6, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scene.add(m); return m;
}
// a fluffy cloud platform (for the princess to float away on)
export function cloudSeat(scene, size = 1) { return cloud(scene, { size, color: 0xffffff, n: 9, seed: 21, op: 1 }); }
export function makeStool(color = 0xd8382c) {
  const G = new THREE.Group(), m = std({ color, roughness: 0.5 });
  const top = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), m)); top.position.y = 0.45; G.add(top);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, l = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 8), m)); l.position.set(Math.cos(a) * 0.15, 0.22, Math.sin(a) * 0.15); l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); G.add(l); }
  return G;
}
