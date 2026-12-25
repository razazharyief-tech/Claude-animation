// Chibi 2D characters for "Putri Iklan v2": big heads, sparkly anime eyes, blush, cel shading with a warm plum outline.
// Same card system as before (a canvas card standing in the 3D set), same pose API (arm/leg angles, facing, lean, bob),
// plus a library of anime/cartoon reaction effects drawn on the card (heart eyes, spiral eyes, waterfall tears, jaw drop,
// the soul leaving the body, burnt afro, sweat drops, anger veins, steam, sparkles...).
import { makeCard, W, H, FOOT } from './chars2d.js';
export { W, H, FOOT };

export const INK = '#3a2233';
const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k;
const pol = (x, y, len, a) => [x + Math.sin(a) * len, y + Math.cos(a) * len];   // angle 0 = down, + = towards screen right

// ---------- colour helpers ----------
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const rgb = (a) => `rgb(${a.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;
const _sc = {};
export function shadeCol(c, k = 1) {               // cel shadow: darker, shifted towards plum
  const key = c + k; if (_sc[key]) return _sc[key];
  const [r, g, b] = hex(c); return (_sc[key] = rgb([mix(r, 92, 0.28 * k) * (1 - 0.16 * k), mix(g, 60, 0.28 * k) * (1 - 0.2 * k), mix(b, 130, 0.28 * k) * (1 - 0.08 * k)]));
}
export function lightCol(c, k = 0.35) { const [r, g, b] = hex(c); return rgb([mix(r, 255, k), mix(g, 255, k), mix(b, 255, k)]); }

// ---------- drawing primitives ----------
export function stroke(g, w = 10, c = INK) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
export function fill(g, c) { g.fillStyle = c; g.fill(); }
export function ln(g, pts, w = 10, c = INK) { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); stroke(g, w, c); }
export function ell(g, x, y, rx, ry, f, ow = 0, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); if (f) fill(g, f); if (ow) stroke(g, ow); }
export function heartPath(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.95); g.bezierCurveTo(x - s * 1.7, y - s * 0.15, x - s * 0.65, y - s * 1.35, x, y - s * 0.42); g.bezierCurveTo(x + s * 0.65, y - s * 1.35, x + s * 1.7, y - s * 0.15, x, y + s * 0.95); g.closePath(); }
export function starPath(g, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
export function sparkle(g, x, y, r, c = '#fff', ow = 0) { starPath(g, x, y, r, 4, 0.24, 0); fill(g, c); if (ow) stroke(g, ow); }
// shape with a cel shadow crescent away from the light (lx = -1 light from the left, +1 from the right) and a rim highlight
function cel(g, shape, base, { lx = -0.6, off = 26, ow = 12, rim = true, k = 1 } = {}) {
  shape(); fill(g, shadeCol(base, k));
  g.save(); shape(); g.clip(); g.translate(lx * off, -off * 0.45); shape(); fill(g, base);
  if (rim) { g.translate(-lx * off * 1.5, off * 0.3); g.globalAlpha = 0.28; shape(); g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke(); }
  g.restore();
  if (ow) { shape(); stroke(g, ow); }
}
function limb(g, pts, w, col, ow = 11) { ln(g, pts, w + ow * 2, INK); ln(g, pts, w, col); g.save(); g.globalAlpha = 0.22; g.translate(w * 0.18, 2); ln(g, pts, w * 0.35, shadeCol(col)); g.restore(); }
// ribbon along a centre line with width w(s)
export function ribbon(g, ctr, wf, f, ow = 8) {
  const L = [], R = [];
  for (let i = 0; i < ctr.length; i++) {
    const a = ctr[Math.max(0, i - 1)], b = ctr[Math.min(ctr.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    const w = wf(i / (ctr.length - 1)) / 2; L.push([ctr[i][0] + nx * w, ctr[i][1] + ny * w]); R.push([ctr[i][0] - nx * w, ctr[i][1] - ny * w]);
  }
  g.beginPath(); g.moveTo(...L[0]); for (const p of [...L.slice(1), ...R.reverse()]) g.lineTo(...p); g.closePath();
  if (f) fill(g, f); if (ow) stroke(g, ow);
}
// fabric patterns (cached tiles)
const _pat = {};
function pattern(g, kind, a, b) {
  const key = kind + a + b; if (!_pat[key]) {
    const c = document.createElement('canvas'); c.width = c.height = 120; const p = c.getContext('2d');
    p.fillStyle = a; p.fillRect(0, 0, 120, 120);
    if (kind === 'dots') { p.fillStyle = b; for (const [x, y] of [[20, 22], [80, 52], [44, 96], [104, 110], [110, 8]]) { p.beginPath(); p.arc(x, y, 9, 0, TAU); p.fill(); } }
    else if (kind === 'stars') { p.fillStyle = b; for (const [x, y] of [[26, 26], [86, 76]]) { starPath(p, x, y, 13, 5, 0.45); p.fill(); } p.globalAlpha = 0.6; for (const [x, y] of [[80, 20], [24, 90]]) { p.beginPath(); p.arc(x, y, 4, 0, TAU); p.fill(); } }
    else if (kind === 'plaid') { p.fillStyle = b; p.globalAlpha = 0.5; p.fillRect(0, 40, 120, 40); p.fillRect(40, 0, 40, 120); p.globalAlpha = 1; p.fillStyle = 'rgba(255,255,255,.3)'; p.fillRect(0, 58, 120, 4); p.fillRect(58, 0, 4, 120); p.fillStyle = 'rgba(0,0,0,.16)'; p.fillRect(0, 14, 120, 5); p.fillRect(14, 0, 5, 120); }
    else if (kind === 'flowers') { for (const [x, y, r] of [[30, 30, 16], [90, 86, 16], [92, 22, 8], [24, 96, 8]]) { p.fillStyle = b; for (let k = 0; k < 5; k++) { const an = k * TAU / 5; p.beginPath(); p.ellipse(x + Math.cos(an) * r * 0.7, y + Math.sin(an) * r * 0.7, r * 0.55, r * 0.4, an, 0, TAU); p.fill(); } p.fillStyle = '#ffd34d'; p.beginPath(); p.arc(x, y, r * 0.35, 0, TAU); p.fill(); } }
    else if (kind === 'stripes') { p.fillStyle = b; for (let y = 0; y < 120; y += 30) p.fillRect(0, y, 120, 12); }
    _pat[key] = c;
  }
  return g.createPattern(_pat[key], 'repeat');
}
const fabric = (g, spec, which) => { const c = spec[which]; const pat = spec[which + 'Pat']; return pat ? pattern(g, pat, c, spec[which + '2'] || '#ffffff') : c; };

// ================= FACE =================
function headPath(g, cx, cy, r) {
  g.beginPath(); g.moveTo(cx, cy - r * 0.98);
  g.bezierCurveTo(cx + r * 0.64, cy - r * 0.98, cx + r * 1.08, cy - r * 0.56, cx + r * 1.08, cy + r * 0.04);
  g.bezierCurveTo(cx + r * 1.08, cy + r * 0.6, cx + r * 0.66, cy + r * 0.9, cx, cy + r * 0.9);
  g.bezierCurveTo(cx - r * 0.66, cy + r * 0.9, cx - r * 1.08, cy + r * 0.6, cx - r * 1.08, cy + r * 0.04);
  g.bezierCurveTo(cx - r * 1.08, cy - r * 0.56, cx - r * 0.64, cy - r * 0.98, cx, cy - r * 0.98); g.closePath();
}
function closedEye(g, x, y, rx, up, w = 11) {   // up = true: happy ^ ; false: sleepy u
  g.beginPath(); if (up) { g.moveTo(x - rx, y + rx * 0.25); g.quadraticCurveTo(x, y - rx * 0.95, x + rx, y + rx * 0.25); } else { g.moveTo(x - rx, y - rx * 0.1); g.quadraticCurveTo(x, y + rx * 0.75, x + rx, y - rx * 0.1); }
  stroke(g, w);
}
function eye(g, x, y, rx, ry, side, o, spec) {
  const e = o.eyes || o.expr || 'neutral', ph = o.ph || 0;
  const iris = spec.iris || '#6a3a2a', lx = (o.look || 0) * rx * 0.35 + (o.facing || 0) * rx * 0.15, ly = (o.lookY || 0) * ry * 0.3;
  const wink = o.wink && ((o.wink > 0 && side > 0) || (o.wink < 0 && side < 0));
  if (e === 'blink' || e === 'sleep' || e === 'kiss' || wink) { closedEye(g, x, y + ry * 0.2, rx * 1.05, false); if (spec.lashes) ln(g, [[x + side * rx * 0.9, y + ry * 0.15], [x + side * rx * 1.25, y - ry * 0.05]], 7); return; }
  if (e === 'bliss' || e === 'joy' || e === 'laugh') { closedEye(g, x, y + ry * 0.1, rx * 1.05, true); return; }
  if (e === 'squint' || e === 'cry') { ln(g, [[x - side * rx * 1.0, y - ry * 0.45], [x + side * rx * 0.75, y + ry * 0.05], [x - side * rx * 1.0, y + ry * 0.5]], 11); return; }
  if (e === 'love') { const s = rx * 1.05 * (1 + 0.14 * Math.sin(ph * 22)); heartPath(g, x, y, s); fill(g, '#ff3b6b'); stroke(g, 8); ell(g, x - s * 0.55, y - s * 0.45, s * 0.28, s * 0.18, 'rgba(255,255,255,.85)', 0, -0.6); return; }
  if (e === 'stars') { starPath(g, x, y, rx * 1.25, 5, 0.48, -Math.PI / 2 + Math.sin(ph * 9) * 0.15); fill(g, '#ffd23a'); stroke(g, 8); ell(g, x - rx * 0.3, y - ry * 0.3, rx * 0.22, ry * 0.14, '#fff'); return; }
  if (e === 'dizzy') { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.2 + ph * 10 * side, rr = rx * 1.05 * i / 60; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } stroke(g, 8); return; }
  if (e === 'dead') { ln(g, [[x - rx * 0.8, y - rx * 0.8], [x + rx * 0.8, y + rx * 0.8]], 11); ln(g, [[x + rx * 0.8, y - rx * 0.8], [x - rx * 0.8, y + rx * 0.8]], 11); return; }
  if (e === 'blank') { ell(g, x, y, rx * 1.05, ry * 0.95, '#ffffff', 8); return; }
  // ----- open eye -----
  const shock = e === 'shock' || e === 'tiny', big = shock ? 1.12 : 1;
  const erx = rx * big, ery = ry * big;
  const lid = o.lid ?? (e === 'smug' ? 0.42 : e === 'deadpan' ? 0.5 : e === 'angry' || e === 'determined' ? 0.28 : 0);
  g.save(); g.beginPath(); g.ellipse(x, y, erx, ery, 0, 0, TAU); g.clip();
  fill(g, '#ffffff');
  if (shock) { ell(g, x + lx, y + ly, erx * 0.22, ery * 0.2, INK); }
  else {
    const ir = e === 'deadpan' ? 0.55 : 0.8;
    const gr = g.createLinearGradient(0, y - ery, 0, y + ery); gr.addColorStop(0, shadeCol(iris, 1.6)); gr.addColorStop(0.55, iris); gr.addColorStop(1, lightCol(iris, 0.45));
    ell(g, x + lx, y + ly + ery * 0.06, erx * ir, ery * (ir + 0.04), gr);
    ell(g, x + lx, y + ly + ery * 0.1, erx * ir * 0.48, ery * ir * 0.5, shadeCol(iris, 2.6));
    if (spec.sparkly) { g.globalAlpha = 0.85; sparkle(g, x + lx + erx * 0.28, y + ly + ery * 0.42, erx * 0.3, '#ffe6f6'); g.globalAlpha = 1; }
    ell(g, x + lx - erx * 0.3, y + ly - ery * 0.32, erx * 0.3, ery * 0.25, '#ffffff');
    ell(g, x + lx + erx * 0.32, y + ly + ery * 0.38, erx * 0.12, ery * 0.1, '#ffffff');
    if (e === 'sad' || e === 'worried') { g.globalAlpha = 0.7; ell(g, x, y + ery * 0.85, erx * 0.9, ery * 0.25, '#bfe8ff'); g.globalAlpha = 1; }
    g.globalAlpha = 0.16; g.fillStyle = INK; g.fillRect(x - erx, y - ery, erx * 2, ery * 0.5); g.globalAlpha = 1;
  }
  if (lid > 0) { g.fillStyle = o.skinNow || spec.skin || '#ffe0c8'; g.fillRect(x - erx - 2, y - ery - 2, erx * 2 + 4, ery * 2 * lid + 2); }
  g.restore();
  // lash line + lower lid
  const ty = y - ery + ery * 2 * lid;
  if (lid > 0) ln(g, [[x - erx * 1.12, ty + 2], [x + erx * 1.12, ty - side * 2]], 11);
  else { g.beginPath(); g.moveTo(x - erx * 1.12 * side, y - ery * 0.1); g.quadraticCurveTo(x - erx * 0.1 * side, y - ery * 1.32, x + erx * 1.2 * side, y - ery * 0.38); stroke(g, shock ? 8 : 12); }
  if (!shock) ln(g, [[x - erx * 0.45, y + ery * 1.0], [x + erx * 0.45, y + ery * 1.0]], 5);
  if (spec.lashes && !shock) for (let i = 0; i < 3; i++) { const bx = x + side * erx * (0.75 + i * 0.12), by = y - ery * (0.55 - i * 0.18); ln(g, [[bx, by], [bx + side * erx * 0.42, by - ery * 0.2 + i * 6]], 7); }
  if (shock) ell(g, x, y, erx, ery, null, 7);
}
function mouth(g, mx, my, r, o, spec) {
  const e = o.expr || 'neutral', mo = o.mouth ?? 0, ph = o.ph || 0, f = o.facing || 0;
  const dark = '#5a1a2a', tongue = '#ff7a8e';
  const open = (w, h, tng = true) => { g.beginPath(); g.ellipse(mx, my + h * 0.3, w, h, 0, 0, TAU); fill(g, dark); if (tng) { g.save(); g.clip(); ell(g, mx + w * 0.1, my + h * 1.05, w * 0.7, h * 0.55, tongue); g.restore(); } g.beginPath(); g.ellipse(mx, my + h * 0.3, w, h, 0, 0, TAU); stroke(g, 8); };
  if (o.jaw > 0) {                                        // the cartoon jaw drop: the mouth falls to the floor, tongue rolls out
    const j = o.jaw * 360, w = r * 0.36;
    g.beginPath(); g.moveTo(mx - w, my); g.quadraticCurveTo(mx - w * 1.15, my + j * 0.6, mx - w * 0.9, my + j); g.quadraticCurveTo(mx, my + j + w * 0.6, mx + w * 0.9, my + j); g.quadraticCurveTo(mx + w * 1.15, my + j * 0.6, mx + w, my); g.closePath();
    fill(g, dark); g.save(); g.clip(); ell(g, mx, my + j * 0.85, w * 0.75, j * 0.35 + 20, tongue); g.restore();
    g.beginPath(); g.moveTo(mx - w, my); g.quadraticCurveTo(mx - w * 1.15, my + j * 0.6, mx - w * 0.9, my + j); g.quadraticCurveTo(mx, my + j + w * 0.6, mx + w * 0.9, my + j); g.quadraticCurveTo(mx + w * 1.15, my + j * 0.6, mx + w, my); g.closePath(); stroke(g, 9);
    g.fillStyle = '#fff'; g.fillRect(mx - w * 0.7, my - 2, w * 1.4, 14); return;
  }
  if (o.kiss > 0 || e === 'kiss') {                       // puckered lips, stretching out towards the partner
    const k = o.kiss || 0.15, d = (f >= 0 ? 1 : -1), L = k * 150;
    g.beginPath(); g.moveTo(mx, my - 16); g.lineTo(mx + d * L, my - 22); g.quadraticCurveTo(mx + d * (L + 36), my, mx + d * L, my + 22); g.lineTo(mx, my + 16); g.closePath(); fill(g, '#ff6b8a'); stroke(g, 8);
    ell(g, mx + d * (L + 10), my, 24, 26, '#ff6b8a', 8); ln(g, [[mx + d * (L + 4), my - 8], [mx + d * (L + 16), my + 8]], 5, '#b8324a');
    g.globalAlpha = 0.6; ell(g, mx + d * (L + 4), my - 12, 8, 5, '#fff'); g.globalAlpha = 1; return;
  }
  if (e === 'shock' || e === 'tiny' || e === 'blank') return open(r * 0.13, r * 0.18 + mo * r * 0.1);
  if (e === 'laugh' || e === 'cry' || mo > 0.5) {         // wide open D
    const w = r * (0.24 + 0.06 * mo), h = r * (0.2 + 0.12 * Math.max(mo, e === 'cry' ? 0.8 : 0.6));
    g.beginPath(); g.moveTo(mx - w, my - h * 0.1); g.quadraticCurveTo(mx, my - h * 0.25, mx + w, my - h * 0.1); g.quadraticCurveTo(mx + w * 0.9, my + h * 1.3, mx, my + h * 1.3); g.quadraticCurveTo(mx - w * 0.9, my + h * 1.3, mx - w, my - h * 0.1); g.closePath();
    fill(g, dark); g.save(); g.clip(); ell(g, mx, my + h * 1.2, w * 0.65, h * 0.55, tongue); g.fillStyle = '#fff'; g.fillRect(mx - w, my - h * 0.3, w * 2, h * 0.32); g.restore();
    g.beginPath(); g.moveTo(mx - w, my - h * 0.1); g.quadraticCurveTo(mx, my - h * 0.25, mx + w, my - h * 0.1); g.quadraticCurveTo(mx + w * 0.9, my + h * 1.3, mx, my + h * 1.3); g.quadraticCurveTo(mx - w * 0.9, my + h * 1.3, mx - w, my - h * 0.1); g.closePath(); stroke(g, 8);
    return;
  }
  if (mo > 0.12) return open(r * (0.09 + mo * 0.06), r * (0.06 + mo * 0.14));
  if (e === 'happy' || e === 'love' || e === 'stars' || e === 'bliss' || e === 'joy') {   // little open smile
    const w = r * 0.17; g.beginPath(); g.moveTo(mx - w, my - 4); g.quadraticCurveTo(mx, my + w * 1.5, mx + w, my - 4); g.closePath(); fill(g, dark);
    g.save(); g.clip(); ell(g, mx, my + w * 1.0, w * 0.6, w * 0.5, tongue); g.restore(); g.beginPath(); g.moveTo(mx - w, my - 4); g.quadraticCurveTo(mx, my + w * 1.5, mx + w, my - 4); g.closePath(); stroke(g, 7); return;
  }
  if (e === 'sad' || e === 'angry') { g.beginPath(); g.arc(mx, my + r * 0.12, r * 0.13, 1.15 * Math.PI, 1.85 * Math.PI); stroke(g, 8); return; }
  if (e === 'grit') { g.beginPath(); g.roundRect(mx - r * 0.2, my - r * 0.06, r * 0.4, r * 0.14, 8); fill(g, '#fff'); stroke(g, 7); ln(g, [[mx - r * 0.2, my + r * 0.01], [mx + r * 0.2, my + r * 0.01]], 4); return; }
  if (e === 'worried') { ln(g, [[mx - r * 0.15, my + 4], [mx - r * 0.05, my - 4], [mx + r * 0.05, my + 4], [mx + r * 0.15, my - 4]], 7); return; }
  if (e === 'smug' || e === 'determined') { g.beginPath(); g.moveTo(mx - r * 0.12, my); g.quadraticCurveTo(mx + r * 0.02, my + r * 0.06, mx + r * 0.15, my - r * 0.07); stroke(g, 8); return; }
  if (e === 'deadpan' || e === 'neutral-flat') { ln(g, [[mx - r * 0.1, my], [mx + r * 0.1, my]], 7); return; }
  // default: the cat mouth  ω
  g.beginPath(); g.moveTo(mx - r * 0.13, my - 3); g.quadraticCurveTo(mx - r * 0.065, my + r * 0.09, mx, my - 1); g.quadraticCurveTo(mx + r * 0.065, my + r * 0.09, mx + r * 0.13, my - 3); stroke(g, 7);
}
function brows(g, L, R, by, r, o, spec) {
  const e = o.expr || 'neutral';
  const ang = { love: -0.25, happy: -0.12, bliss: -0.15, joy: -0.15, laugh: -0.2, smug: 0.18, shock: -0.3, tiny: -0.3, worried: -0.45, sad: -0.5, cry: -0.55, angry: 0.55, determined: 0.4, grit: 0.45, squint: 0.3, deadpan: 0.0, stars: -0.3, kiss: -0.1, dizzy: -0.2 }[e] ?? 0;
  const lift = e === 'shock' || e === 'tiny' || e === 'stars' ? -r * 0.12 : e === 'deadpan' ? r * 0.05 : 0;
  const w = spec.browW || 11, len = r * (spec.browLen || 0.15);
  for (const [x, s] of [[L, -1], [R, 1]]) { const a = ang * s, dx = Math.cos(a) * len, dy = Math.sin(a) * len; ln(g, [[x - dx, by + lift + dy], [x + dx, by + lift - dy]], w, spec.browCol || INK); }
}
export function drawFace(g, cx, cy, r, o, spec) {
  const f = o.facing || 0, fx = f * r * 0.3, e = o.expr || 'neutral';
  const ey = cy + r * 0.14, ex = r * 0.4, rx = r * 0.2, ry = r * 0.26;
  const L = cx + fx - ex * (1 - Math.max(0, f) * 0.18), R = cx + fx + ex * (1 - Math.max(0, -f) * 0.18);
  const sideK = (s) => 1 - Math.max(0, -s * f) * 0.3;         // the far eye narrows in 3/4 view
  // blush (always a little; full hatching when flustered)
  const bl = o.soot ? 0 : (o.blush ?? (spec.blush ?? 0.45)) + (e === 'love' || e === 'kiss' ? 0.4 : 0);
  if (bl > 0) { g.globalAlpha = Math.min(0.75, 0.55 * bl); ell(g, L - r * 0.12, ey + r * 0.33, r * 0.17, r * 0.09, '#ff7f9a'); ell(g, R + r * 0.12, ey + r * 0.33, r * 0.17, r * 0.09, '#ff7f9a'); g.globalAlpha = 1;
    if (bl > 0.65) for (const x of [L - r * 0.12, R + r * 0.12]) for (let i = -1; i <= 1; i++) ln(g, [[x + i * 18 - 6, ey + r * 0.38], [x + i * 18 + 6, ey + r * 0.28]], 4, '#e0506e'); }
  if (o.mask === true) { g.save(); g.globalAlpha = 0.92; ell(g, cx + fx * 0.5, cy + r * 0.12, r * 0.92, r * 0.72, '#8fd48a'); g.globalAlpha = 0.25; for (let i = 0; i < 14; i++) ell(g, cx + Math.cos(i * 2.4) * r * 0.6, cy + r * 0.1 + Math.sin(i * 1.7) * r * 0.45, 9, 7, '#5a9a54'); g.restore(); }
  for (const [x, s] of [[L, -1], [R, 1]]) {
    if (o.cucumber) { ell(g, x, ey, r * 0.25, r * 0.24, '#9ad86a', 7); ell(g, x, ey, r * 0.19, r * 0.18, '#e4f6c0'); for (let i = 0; i < 6; i++) ell(g, x + Math.cos(i) * r * 0.08, ey + Math.sin(i) * r * 0.08, 4, 6, '#b8d890', 0, i); continue; }
    g.save(); g.translate(x, ey); g.scale(sideK(s), 1); g.translate(-x, -ey); eye(g, x, ey, rx, ry, s, o, spec); g.restore();
  }
  brows(g, L, R, ey - r * 0.42, r, o, spec);
  // nose
  ell(g, cx + fx * 1.15, ey + r * 0.28, 5, 4, shadeCol(spec.skin || '#ffe0c8', 2.2));
  if (o.moustache || spec.moustache) {
    const mx = cx + fx, my = cy + r * 0.5, mc = spec.moustacheCol || '#2a201c';
    g.beginPath(); g.moveTo(mx - r * 0.34, my + r * 0.02); g.quadraticCurveTo(mx - r * 0.18, my - r * 0.16, mx, my - r * 0.06); g.quadraticCurveTo(mx + r * 0.18, my - r * 0.16, mx + r * 0.34, my + r * 0.02); g.quadraticCurveTo(mx + r * 0.14, my, mx, my + r * 0.01); g.quadraticCurveTo(mx - r * 0.14, my, mx - r * 0.34, my + r * 0.02); fill(g, mc); stroke(g, 5);
  }
  mouth(g, cx + fx * 0.95, cy + r * (spec.moustache ? 0.6 : 0.56), r, o, spec);
  if (o.drool) { const dx = cx + fx + r * 0.12, dy = cy + r * 0.62; g.beginPath(); g.moveTo(dx - 5, dy); g.quadraticCurveTo(dx + 4, dy + o.drool * 60, dx, dy + o.drool * 90); g.quadraticCurveTo(dx - 16, dy + o.drool * 70, dx - 5, dy); fill(g, 'rgba(190,230,255,.9)'); stroke(g, 5); }
  if (o.lipmark) { const x = cx + (f >= 0 ? -1 : 1) * r * 0.62, y = cy + r * 0.32; g.save(); g.translate(x, y); g.rotate(-0.3); ell(g, 0, -8, 28, 12, '#ff2a5a'); ell(g, 0, 10, 26, 13, '#ff2a5a'); ln(g, [[-26, 1], [26, 1]], 4, '#a8183a'); g.restore(); }
  if (o.scratch) { g.save(); g.globalAlpha = o.scratch; for (let i = 0; i < 3; i++) ln(g, [[cx - r * 0.55 + i * 30, cy - r * 0.2 + i * 14], [cx + r * 0.1 + i * 30, cy + r * 0.45 + i * 14]], 8, '#e0304a'); g.restore(); }
  if (o.bandage) { g.save(); g.translate(cx + r * 0.6, cy - r * 0.45); g.rotate(0.6); g.beginPath(); g.roundRect(-55, -18, 110, 36, 14); fill(g, '#ffd7a8'); stroke(g, 6); g.beginPath(); g.roundRect(-18, -18, 36, 36, 6); fill(g, '#fff0dc'); g.restore();
    g.save(); g.translate(cx - r * 0.5, cy + r * 0.35); g.rotate(-0.5); g.beginPath(); g.roundRect(-40, -13, 80, 26, 11); fill(g, '#ffd7a8'); stroke(g, 5); g.restore(); }
}

// ================= HAIR =================
function hairBack(g, cx, cy, r, spec, o) {
  const long = spec.hair === 'long' || (o.longHair || 0) > 0;
  if (!long) { if (spec.hair === 'bun') { ell(g, cx, cy - r * 0.95, r * 0.5, r * 0.4, spec.hairCol, 10); } return; }
  const k = spec.hair === 'long' ? 1 : o.longHair, w = o.wind || 0, d = o.windDir || 1, ph = o.ph || 0, col = o.longHair ? '#2a1e28' : spec.hairCol;
  const HL = (spec.hairLen || 1.6) * k, n = 7;
  for (let s = 0; s < n; s++) {
    const f = s / (n - 1), ctr = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const rest = [cx + (f - 0.5) * r * 1.9 + (f - 0.5) * t * r * 0.5 + Math.sin(ph * 3 - t * 3 + f * 2) * r * 0.04 * t, cy - r * 0.55 + t * r * 1.9 * HL];
      const blown = [cx - d * r * 0.3 + d * t * r * (2.4 + 0.5 * f) * HL, cy - r * 0.8 + f * r * 1.3 + Math.sin(ph * 14 - t * 7 + f * 3) * r * 0.18 * t * HL];
      rest[0] += (o.flip || 0) * d * t * t * r * 1.4 * HL; rest[1] -= (o.flip || 0) * t * t * r * 0.9 * HL;      // the hair flip
      ctr.push([mix(rest[0], blown[0], w), mix(rest[1], blown[1], w)]);
    }
    ribbon(g, ctr, t => r * 0.5 * (1 - 0.6 * t) + 8, col, 9);
    if (spec.gloss !== false) { g.save(); g.globalAlpha = 0.45; ribbon(g, ctr.slice(2, 8).map(p => [p[0] + r * 0.06, p[1]]), () => 10, '#ffffff', 0); g.restore(); }
  }
}
function afro(g, cx, cy, r, o) {                     // the burnt afro (after the blinding sparkle), drawn behind the face
  const R = r * (1.0 + 0.55 * o.afro), ay = cy - r * 0.55;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ell(g, cx + Math.cos(a) * R * 0.85, ay + Math.sin(a) * R * 0.66, R * 0.34, R * 0.3, '#1c1418', 9); }
  ell(g, cx, ay, R * 0.9, R * 0.7, '#1c1418'); g.globalAlpha = 0.35; for (let i = 0; i < 7; i++) ell(g, cx - R * 0.5 + i * R * 0.17, ay - R * 0.35 + (i % 2) * 30, 18, 11, '#6a5a60'); g.globalAlpha = 1;
  if (o.smoke) for (let i = 0; i < 4; i++) { const k = (((o.ph || 0) * 0.8 + i / 4) % 1); g.globalAlpha = 0.7 * (1 - k); ell(g, cx - R * 0.4 + i * R * 0.28 + Math.sin(k * 6 + i) * 20, ay - R * 0.7 - k * 200, 30 + k * 40, 26 + k * 30, '#9a929a', 6); g.globalAlpha = 1; }
}
function hairFront(g, cx, cy, r, spec, o) {
  const col = spec.hairCol || '#2a1e28', ph = o.ph || 0, f = o.facing || 0, fx = f * r * 0.22;
  if (o.afro > 0) { const R = r * (1.0 + 0.55 * o.afro); g.beginPath(); g.moveTo(cx - r * 1.05, cy - r * 0.05); g.quadraticCurveTo(cx - r * 0.4, cy - r * 0.5, cx, cy - r * 0.32); g.quadraticCurveTo(cx + r * 0.4, cy - r * 0.5, cx + r * 1.05, cy - r * 0.05); g.lineTo(cx + r, cy - r); g.lineTo(cx - r, cy - r); g.closePath(); fill(g, '#1c1418'); return; }
  if (spec.hair === 'spiky') {
    // back spikes peeking out around the crown
    g.beginPath(); const N = 9;
    for (let i = 0; i <= N; i++) { const a = Math.PI * (1.02 + 0.96 * i / N), rr = r * (i % 2 ? 1.0 : 1.2); g.lineTo(cx + Math.cos(a) * rr * 1.05, cy - r * 0.04 + Math.sin(a) * rr); }
    g.lineTo(cx + r * 0.95, cy - r * 0.1);
    // jagged fringe across the forehead
    const fy = cy - r * 0.28;
    for (let i = 0; i <= 6; i++) { const x = cx + r * 0.95 - i * r * 0.317 + fx * 0.5; g.lineTo(x, fy - (i % 2 ? r * 0.02 : -r * 0.16) + (i === 3 ? r * 0.08 : 0)); }
    g.lineTo(cx - r * 1.05, cy - r * 0.05); g.closePath();
    const hp = () => { g.beginPath(); const N2 = 9; for (let i = 0; i <= N2; i++) { const a = Math.PI * (1.02 + 0.96 * i / N2), rr = r * (i % 2 ? 1.0 : 1.2); g.lineTo(cx + Math.cos(a) * rr * 1.05, cy - r * 0.04 + Math.sin(a) * rr); } g.lineTo(cx + r * 0.95, cy - r * 0.1); for (let i = 0; i <= 6; i++) { const x = cx + r * 0.95 - i * r * 0.317 + fx * 0.5; g.lineTo(x, fy - (i % 2 ? r * 0.02 : -r * 0.16) + (i === 3 ? r * 0.08 : 0)); } g.lineTo(cx - r * 1.05, cy - r * 0.05); g.closePath(); };
    cel(g, hp, col, { lx: -0.6, off: 18, ow: 11 });
    g.save(); g.globalAlpha = 0.55; g.beginPath(); g.ellipse(cx - r * 0.25, cy - r * 0.72, r * 0.38, r * 0.08, -0.25, 0, TAU); fill(g, lightCol(col, 0.4)); g.restore();
    // ahoge: the antenna strand bounces; it turns into a heart when he is in love
    const bounce = Math.sin(ph * 9) * 0.25 * (o.ahoge ?? 1), base = [cx + r * 0.1, cy - r * 1.12];
    if (o.expr === 'love' || o.heartAhoge) { g.save(); g.translate(base[0] + 20, base[1] - 50); g.rotate(bounce * 0.5); heartPath(g, 0, 0, 34); fill(g, '#ff3b6b'); stroke(g, 8); g.restore(); ln(g, [base, [base[0] + 18, base[1] - 30]], 12, col); }
    else { const tip = [base[0] + Math.sin(bounce + 0.5) * 110, base[1] - Math.cos(bounce + 0.5) * 90]; g.beginPath(); g.moveTo(base[0] - 14, base[1] + 10); g.quadraticCurveTo(base[0] + 10, base[1] - 70, tip[0], tip[1]); g.quadraticCurveTo(base[0] + 30, base[1] - 40, base[0] + 16, base[1] + 10); g.closePath(); fill(g, col); stroke(g, 8); }
    return;
  }
  if (spec.hair === 'long') {
    // crown + side-swept fringe + the "angel ring" shine
    const hp = () => { g.beginPath(); g.arc(cx, cy - r * 0.05, r * 1.1, Math.PI * 1.0, Math.PI * 2.0); g.lineTo(cx + r * 1.12, cy + r * 0.35); g.quadraticCurveTo(cx + r * 0.85, cy - r * 0.1, cx + r * 0.5 + fx, cy - r * 0.3); g.quadraticCurveTo(cx + r * 0.05 + fx, cy - r * 0.12, cx - r * 0.25 + fx, cy - r * 0.25); g.quadraticCurveTo(cx - r * 0.7 + fx, cy - r * 0.05, cx - r * 1.12, cy + r * 0.35); g.closePath(); };
    cel(g, hp, col, { lx: -0.6, off: 16, ow: 11 });
    g.save(); hp(); g.clip(); g.globalAlpha = 0.5; g.lineWidth = r * 0.09; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy - r * 0.05, r * 0.86, Math.PI * 1.15, Math.PI * 1.55); g.stroke(); g.globalAlpha = 0.35; g.beginPath(); g.arc(cx, cy - r * 0.05, r * 0.86, Math.PI * 1.65, Math.PI * 1.8); g.stroke(); g.restore();
    return;
  }
  if (spec.hair === 'bun') {                                     // Mak: hair pulled back + pink rollers
    const hp = () => { g.beginPath(); g.arc(cx, cy - r * 0.05, r * 1.08, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(cx, cy - r * 0.55, cx - r * 1.06, cy - r * 0.15); g.closePath(); };
    cel(g, hp, col, { off: 14, ow: 11 });
    if (spec.rollers) for (let i = 0; i < 5; i++) { const a = Math.PI * (1.15 + i * 0.175); const x = cx + Math.cos(a) * r * 1.02, y = cy - r * 0.05 + Math.sin(a) * r * 1.02; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.roundRect(-34, -22, 68, 44, 18); fill(g, i % 2 ? '#ff8ac0' : '#8ad0ff'); stroke(g, 7); ln(g, [[-14, -22], [-14, 22]], 4, 'rgba(0,0,0,.25)'); ln(g, [[14, -22], [14, 22]], 4, 'rgba(0,0,0,.25)'); g.restore(); }
    return;
  }
  if (spec.hair === 'short') { const hp = () => { g.beginPath(); g.arc(cx, cy - r * 0.05, r * 1.08, Math.PI * 1.04, Math.PI * 1.96); g.quadraticCurveTo(cx, cy - r * 0.6, cx - r * 1.04, cy - r * 0.1); g.closePath(); }; cel(g, hp, col, { off: 14, ow: 11 }); }
}
function hat(g, cx, cy, r, spec, o) {
  const kind = o.hat ?? spec.hat;
  if (kind === 'tiara') {
    const ty0 = cy - r * 0.98; g.beginPath(); g.moveTo(cx - r * 0.5, ty0 + r * 0.1);
    for (let k = 0; k <= 4; k++) { const x = cx - r * 0.5 + k * r * 0.25; g.lineTo(x, ty0 - (k % 2 ? r * 0.12 : k === 2 ? r * 0.36 : r * 0.24)); g.lineTo(x + r * 0.125, ty0); }
    g.lineTo(cx + r * 0.5, ty0 + r * 0.1); g.closePath(); fill(g, '#ffd24a'); stroke(g, 7);
    for (const [dx, c] of [[-0.25, '#ff5a9a'], [0, '#5fd8ff'], [0.25, '#ff5a9a']]) ell(g, cx + dx * r, ty0 - r * 0.04, r * 0.055, r * 0.055, c, 4);
    g.globalAlpha = 0.9; sparkle(g, cx + r * 0.1, ty0 - r * 0.3, 22 + 8 * Math.sin((o.ph || 0) * 8)); g.globalAlpha = 1;
  } else if (kind === 'songkok') { g.beginPath(); g.roundRect(cx - r * 0.78, cy - r * 1.26, r * 1.56, r * 0.62, [16, 16, 4, 4]); fill(g, '#1d1a24'); stroke(g, 10); ln(g, [[cx - r * 0.64, cy - r * 1.12], [cx + r * 0.64, cy - r * 1.12]], 5, 'rgba(255,255,255,.18)'); }
  else if (kind === 'nightcap') { g.beginPath(); g.moveTo(cx - r * 1.0, cy - r * 0.55); g.quadraticCurveTo(cx - r * 0.2, cy - r * 1.8, cx + r * 1.3, cy - r * 1.0); g.quadraticCurveTo(cx + r * 0.6, cy - r * 0.9, cx + r * 1.0, cy - r * 0.55); g.closePath(); fill(g, '#5b7fd6'); stroke(g, 10); ell(g, cx + r * 1.32, cy - r * 0.98, 30, 30, '#fff', 8); g.beginPath(); g.roundRect(cx - r * 1.05, cy - r * 0.68, r * 2.1, r * 0.26, 18); fill(g, '#fff'); stroke(g, 9); }
  else if (kind === 'headband') { g.beginPath(); g.roundRect(cx - r * 1.08, cy - r * 0.62, r * 2.16, r * 0.24, 14); fill(g, '#ffffff'); stroke(g, 8); heartPath(g, cx, cy - r * 0.5, 26); fill(g, '#ff3b6b'); stroke(g, 5); }
  else if (kind === 'beret') { ell(g, cx - r * 0.15, cy - r * 0.95, r * 0.85, r * 0.32, '#2a2a3a', 10, -0.15); ln(g, [[cx - r * 0.1, cy - r * 1.25], [cx - r * 0.05, cy - r * 1.4]], 10); }
  if (o.mask === 'sleep') {                                    // sleep mask with eyes printed on it
    const y = cy + r * 0.12; g.beginPath(); g.roundRect(cx - r * 1.08, y - r * 0.32, r * 2.16, r * 0.6, r * 0.28); fill(g, '#ff9ac8'); stroke(g, 9);
    for (const s of [-1, 1]) { ell(g, cx + s * r * 0.42, y, r * 0.2, r * 0.17, '#fff', 6); ell(g, cx + s * r * 0.42 + 6, y + 3, r * 0.09, r * 0.1, INK); ell(g, cx + s * r * 0.42, y - 6, 7, 6, '#fff'); for (let i = 0; i < 3; i++) ln(g, [[cx + s * r * (0.3 + i * 0.12), y - r * 0.16], [cx + s * r * (0.26 + i * 0.14), y - r * 0.28]], 5); }
  }
}

// ================= FX on the card =================
function fx(g, cx, hy, r, o) {
  const list = o.fx || [], ph = o.ph || 0;
  const has = (k) => list.includes(k);
  if (has('sweat')) { const x = cx + r * 1.0, y = hy - r * 0.6 + Math.sin(ph * 6) * 6; g.beginPath(); g.moveTo(x, y - 46); g.quadraticCurveTo(x + 32, y + 8, x, y + 22); g.quadraticCurveTo(x - 32, y + 8, x, y - 46); fill(g, '#9fdcff'); stroke(g, 6); ell(g, x - 8, y + 2, 7, 10, '#fff'); }
  if (has('vein')) { const x = cx - r * 0.62, y = hy - r * 0.72, s = 1 + 0.15 * Math.sin(ph * 18); g.save(); g.translate(x, y); g.scale(s, s); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(8, 8); g.quadraticCurveTo(34, 8, 36, 30); stroke(g, 12, '#e8304a'); g.restore(); } g.restore(); }
  if (has('shock')) for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.1 - i * Math.PI * 0.1; ln(g, [[cx + Math.cos(a) * r * 1.3, hy - r * 0.1 + Math.sin(a) * r * 1.3], [cx + Math.cos(a) * r * 1.6, hy - r * 0.1 + Math.sin(a) * r * 1.6]], 10); }
  if (has('steam')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const k = ((ph * 1.6 + i / 3) % 1); g.globalAlpha = 1 - k; ell(g, cx + s * (r * 1.1 + k * 90), hy + r * 0.1 - k * 120, 24 + k * 30, 20 + k * 24, '#ffffff', 6); g.globalAlpha = 1; }
  if (has('gloom')) { g.save(); g.globalAlpha = 0.6; for (let i = 0; i < 7; i++) ln(g, [[cx - r * 0.7 + i * r * 0.23, hy - r * 0.85], [cx - r * 0.7 + i * r * 0.23, hy - r * 0.2]], 6, '#5a3a8a'); g.restore(); }
  if (has('question') || has('exclaim')) { const ch = has('question') ? '?' : '!'; g.save(); g.translate(cx + r * 0.85, hy - r * 1.25); g.rotate(0.15 * Math.sin(ph * 5)); g.font = `900 ${Math.round(r * 0.9)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(ch, 0, 0); g.fillStyle = has('question') ? '#7ad0ff' : '#ffd23a'; g.fillText(ch, 0, 0); g.restore(); }
  if (has('dizzy')) for (let i = 0; i < 4; i++) { const a = ph * 6 + i * TAU / 4; const x = cx + Math.cos(a) * r * 0.95, y = hy - r * 1.05 + Math.sin(a) * r * 0.25; starPath(g, x, y, 26, 5, 0.45); fill(g, '#ffd23a'); stroke(g, 6); }
  if (has('hearts')) for (let i = 0; i < 5; i++) { const k = ((ph * 0.7 + i / 5) % 1); const x = cx + Math.sin(i * 2.3 + ph * 2) * r * 1.1, y = hy - r * 0.4 - k * r * 1.2; g.globalAlpha = Math.sin(Math.PI * k); heartPath(g, x, y, 20 + i * 3); fill(g, '#ff4f7b'); stroke(g, 5); g.globalAlpha = 1; }
  if (has('notes')) for (let i = 0; i < 4; i++) { const k = ((ph * 0.9 + i / 4) % 1); const x = cx + (i % 2 ? 1 : -1) * (r * 1.0 + k * 60), y = hy - r * 0.3 - k * r * 1.1; g.globalAlpha = Math.sin(Math.PI * k); ell(g, x, y, 18, 14, ['#ff4f9b', '#4fb8ff', '#ffc23a', '#8a5aff'][i], 5, -0.4); ln(g, [[x + 15, y - 4], [x + 15, y - 60], [x + 38, y - 48]], 6); g.globalAlpha = 1; }
  if (has('zzz')) for (let i = 0; i < 3; i++) { const k = ((ph * 0.4 + i / 3) % 1); g.save(); g.globalAlpha = Math.sin(Math.PI * k); g.translate(cx + r * 0.9 + k * 80, hy - r * 0.6 - k * 160); g.rotate(-0.2); g.font = `900 ${Math.round(50 + k * 40)}px Cap, sans-serif`; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText('Z', 0, 0); g.fillStyle = '#cfe0ff'; g.fillText('Z', 0, 0); g.restore(); }
  if (has('sparkle')) for (let i = 0; i < 6; i++) { const tw = Math.max(0, Math.sin(ph * 7 + i * 1.9)); sparkle(g, cx + Math.cos(i * 1.05) * r * 1.35, hy - r * 0.1 + Math.sin(i * 1.05) * r * 1.2, 34 * tw, i % 2 ? '#fff6b0' : '#ffffff'); }
  if (o.soul > 0) {                                          // the soul floats out of the mouth
    const k = o.soul, x = cx + Math.sin(ph * 4) * 20, y = hy + r * 0.6 - k * 330;
    g.save(); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(cx, hy + r * 0.62); g.quadraticCurveTo(x + 40, y + 120, x - 30, y + 70); g.quadraticCurveTo(x - 80, y, x, y - 60); g.quadraticCurveTo(x + 80, y, x + 50, y + 60); g.quadraticCurveTo(x + 20, y + 120, cx + 20, hy + r * 0.62); g.closePath(); fill(g, '#f4fbff'); stroke(g, 7, '#7a90b0');
    ell(g, x - 16, y - 8, 7, 11, INK); ell(g, x + 16, y - 8, 7, 11, INK); g.beginPath(); g.arc(x, y + 18, 10, 0, Math.PI); stroke(g, 5); g.restore();
  }
  if (o.tears > 0) for (const s of [-1, 1]) {                // waterfall tears
    const x0 = cx + (o.facing || 0) * r * 0.3 + s * r * 0.4, y0 = hy + r * 0.32, len = 260 * o.tears;
    g.save(); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(x0 - 22, y0); g.quadraticCurveTo(x0 + s * 60, y0 + len * 0.3, x0 + s * 90, y0 + len); g.lineTo(x0 + s * 150, y0 + len); g.quadraticCurveTo(x0 + s * 70, y0 + len * 0.25, x0 + 22, y0); g.closePath(); fill(g, '#8fd6ff'); stroke(g, 6, '#3a8ac8');
    for (let i = 0; i < 3; i++) { const k = ((ph * 3 + i / 3) % 1); ln(g, [[x0 + s * (10 + k * 70), y0 + k * len * 0.9], [x0 + s * (18 + k * 80), y0 + k * len * 0.9 + 30]], 6, '#ffffff'); }
    for (let i = 0; i < 4; i++) ell(g, x0 + s * (120 + i * 16), y0 + len - 10 - Math.abs(Math.sin(ph * 12 + i)) * 30, 9, 9, '#bfeaff', 4);
    g.restore();
  }
}

// ================= BODY =================
// spec: skin, iris, hair ('spiky'|'long'|'bun'|'short'), hairCol, top, topPat, top2, bottom ('pants'|'gown'|'kaftan'|'sarong'), bottomCol, feet ('bunny'|'shoes'), shoeCol,
//       headR, legK, torsoK, lashes, sparkly, hat, moustache, sleeve ('short'|'long'|'puff'|'wide')
export function drawChibi(g, spec, p = {}) {
  const o = { facing: 0, lean: 0, bob: 0, armL: [-0.25, 0.2], armR: [0.25, -0.2], legL: [-0.05, 0], legR: [0.05, 0], scale: 1, ...p };
  const skin = spec.skin || '#ffe0c8', lx = o.lightX ?? -0.6, ph = o.ph || 0, cx = W / 2;
  const r = spec.headR || 168, legK = spec.legK || 1, torK = spec.torsoK || 1;
  g.save();
  g.translate(cx + (o.dx || 0), FOOT + (o.dy || 0)); g.rotate(o.lean); g.scale(o.scale * (o.squashX || 1), o.scale * (o.squashY || 1)); g.translate(-cx, -FOOT);
  const thigh = 80 * legK, shin = 72 * legK;
  const hipY = FOOT - (thigh + shin) - 8 + o.bob + (o.sit || 0);
  const tw = 196, th = 196 * torK, ty = hipY - th + 34;
  const shY = ty + 46, hy = ty - r * 0.74 + (o.headDy || 0);
  const top = fabric(g, spec, 'top');
  if (o.bgSparkle) { g.save(); g.globalAlpha = o.bgSparkle; for (let i = 0; i < 10; i++) { const a = i * 0.63 + ph * 0.4, rr = 300 + (i % 3) * 70; const x = cx + Math.cos(a) * rr, y = hy + 120 + Math.sin(a) * rr * 0.9; ell(g, x, y, 40 + (i % 4) * 14, 40 + (i % 4) * 14, i % 2 ? 'rgba(255,190,225,.55)' : 'rgba(255,255,255,.6)'); sparkle(g, x + 30, y - 30, 26 * Math.max(0, Math.sin(ph * 6 + i))); } g.restore(); }
  const headXf = () => { g.translate(cx, hy + r * 0.5); g.rotate(o.tilt || 0); g.translate(-cx, -(hy + r * 0.5)); };
  g.save(); headXf(); hairBack(g, cx, hy, r, spec, o); if (o.afro > 0) afro(g, cx, hy, r, o); g.restore();
  // wings
  if (o.wings) { const wk = o.wings, fl = Math.sin(ph * 7) * 0.12; for (const sx of [-1, 1]) { g.save(); g.translate(cx + sx * 60, ty + 60); g.rotate(sx * (-0.2 + fl)); g.scale(sx * wk, wk);
      const wp = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(80, -170, 230, -230, 340, -180); g.bezierCurveTo(310, -130, 330, -105, 295, -70); g.bezierCurveTo(320, -40, 295, -5, 250, 8); g.bezierCurveTo(262, 42, 228, 76, 176, 74); g.bezierCurveTo(176, 108, 124, 126, 82, 104); g.bezierCurveTo(40, 92, 10, 52, 0, 0); g.closePath(); };
      cel(g, wp, '#ffffff', { lx: -sx * 0.5, off: 20, ow: 10 }); for (const [x0, y0, x1, y1] of [[60, -50, 290, -86], [50, -4, 240, 16], [40, 40, 170, 80]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 30, x1, y1); stroke(g, 5, 'rgba(58,34,51,.4)'); } g.restore(); } }
  if (o.tinyWings) { const a = Math.sin(ph * 60) * 0.7; for (const sx of [-1, 1]) { g.save(); g.translate(cx + sx * 70, ty + 70); g.rotate(sx * (-0.5 + a)); g.scale(sx * o.tinyWings, o.tinyWings); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -70, 110, -80, 130, -50); g.bezierCurveTo(110, -30, 120, -10, 90, 0); g.bezierCurveTo(70, 20, 30, 20, 0, 0); g.closePath(); fill(g, '#ffffff'); stroke(g, 8); g.restore(); } }
  // legs + feet
  const legs = [];
  for (const [s, Lg] of [[-1, o.legL], [1, o.legR]]) { const hx = cx + s * 36, k = pol(hx, hipY, thigh, Lg[0]), e = pol(k[0], k[1], shin, Lg[0] + Lg[1]); legs.push([[hx, hipY], k, e]); }
  const pantsCol = spec.bottom === 'pants' ? fabric(g, spec, 'bottomCol') : skin;
  for (const L of legs) {
    limb(g, L, 46, spec.bottom === 'pants' ? (spec.bottomCol) : skin, 10);
    if (spec.bottom === 'pants') { ln(g, L, 46, pantsCol); }
    const e = L[2], ff = (o.facing || 0) >= -0.05 ? 1 : -1;
    if (spec.feet === 'bunny') {                                // bunny slippers
      for (const dx of [-14, 12]) { g.save(); g.translate(e[0] + ff * 10 + dx, e[1] - 26); g.rotate(dx * 0.02 - ff * 0.3); ell(g, 0, -26, 11, 30, '#ffffff', 6); ell(g, 0, -24, 5, 20, '#ffb0cc'); g.restore(); }
      ell(g, e[0] + ff * 18, e[1] - 10, 46, 24, '#ffffff', 8); ell(g, e[0] + ff * 44, e[1] - 12, 8, 6, '#ff7aa8'); ell(g, e[0] + ff * 28, e[1] - 18, 4, 5, INK); ell(g, e[0] + ff * 40, e[1] - 20, 4, 5, INK);
    } else ell(g, e[0] + ff * 14, e[1] - 6, 34, 16, spec.shoeCol || '#3a2a2e', 8);
  }
  // lower garment
  const sway = ((o.legL[0] + o.legR[0]) / 2) * 120;
  if (spec.bottom === 'gown' || spec.bottom === 'kaftan' || spec.bottom === 'sarong') {
    const col = fabric(g, spec, 'bottomCol'), wy = ty + th * 0.5, hem = FOOT - (spec.bottom === 'sarong' ? 30 : 22) + Math.min(0, o.bob) + (o.sit || 0) * 0.6;
    const wTop = spec.bottom === 'gown' ? 88 : 98, wBot = spec.bottom === 'gown' ? 205 : spec.bottom === 'kaftan' ? 170 : 128;
    const sp = () => { g.beginPath(); g.moveTo(cx - wTop, wy); g.quadraticCurveTo(cx - wBot * 0.9, mix(wy, hem, 0.6), cx - wBot + sway, hem); for (let i = 0; i <= 8; i++) { const x = cx - wBot + sway + i * (wBot * 2) / 8; g.quadraticCurveTo(x - wBot / 8, hem + (i % 2 ? 14 : -6), x, hem); } g.quadraticCurveTo(cx + wBot * 0.9, mix(wy, hem, 0.6), cx + wTop, wy); g.closePath(); };
    cel(g, sp, spec.bottomCol, { lx, off: 40, ow: 12 }); if (spec.bottomColPat) { g.save(); sp(); g.clip(); g.fillStyle = col; g.globalAlpha = 0.9; g.fill(); g.restore(); sp(); stroke(g, 12); }
    if (spec.bottom === 'gown') { g.save(); sp(); g.clip(); g.globalAlpha = 0.22; for (let i = 1; i < 6; i++) { const x = cx - wTop + i * wTop * 2 / 6; g.beginPath(); g.moveTo(x, wy + 30); g.quadraticCurveTo(mix(x, cx + (x - cx) * 2.3 + sway, 0.5), mix(wy, hem, 0.5), cx + (x - cx) * 2.3 + sway, hem); stroke(g, 6, shadeCol(spec.bottomCol, 2)); } g.globalAlpha = 1; g.fillStyle = '#f2c44a'; g.fillRect(cx - wBot - 40, hem - 22, wBot * 2 + 80 + sway, 16); g.restore(); sp(); stroke(g, 12); }
    if (spec.bottom === 'sarong') { g.save(); g.globalAlpha = 0.25; ln(g, [[cx - 70, wy + 16], [cx + 50, wy + 20]], 10, '#000'); g.restore(); }
  }
  // torso
  const tp = () => { g.beginPath(); g.moveTo(cx - tw * 0.36, ty); g.quadraticCurveTo(cx, ty - 14, cx + tw * 0.36, ty); g.bezierCurveTo(cx + tw * 0.55, ty + 20, cx + tw * 0.56, ty + th * 0.75, cx + tw * 0.5, ty + th); g.quadraticCurveTo(cx, ty + th + 20, cx - tw * 0.5, ty + th); g.bezierCurveTo(cx - tw * 0.56, ty + th * 0.75, cx - tw * 0.55, ty + 20, cx - tw * 0.36, ty); g.closePath(); };
  cel(g, tp, spec.top, { lx, off: 34, ow: 12 });
  if (spec.topPat) { g.save(); tp(); g.clip(); g.fillStyle = top; g.globalAlpha = 1; g.fill(); g.globalAlpha = 0.28; g.translate(lx * 34, -14); g.fillStyle = 'rgba(0,0,0,0)'; g.restore(); g.save(); tp(); g.clip(); g.fillStyle = 'rgba(60,30,110,.22)'; if (lx < 0) g.fillRect(cx + tw * 0.18, ty - 20, tw, th + 40); else g.fillRect(cx - tw * 1.18, ty - 20, tw, th + 40); g.restore(); tp(); stroke(g, 12); }
  if (spec.collar) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, ty + 30); g.lineTo(cx + s * 70, ty - 4); g.lineTo(cx + s * 46, ty + 44); g.closePath(); fill(g, spec.collar); stroke(g, 7); } for (let i = 0; i < 3; i++) ell(g, cx, ty + 70 + i * 42 * torK, 8, 8, spec.collar, 5); }
  if (spec.bodice) { g.save(); tp(); g.clip(); g.fillStyle = spec.bodice; g.fillRect(cx - tw, ty + th * 0.42, tw * 2, 26); g.restore(); heartPath(g, cx, ty + 30, 18); fill(g, '#ffd24a'); stroke(g, 5); }
  if (spec.sash) { const by = ty + th * 0.5; g.beginPath(); g.roundRect(cx - tw * 0.52, by - 14, tw * 1.04, 28, 10); fill(g, spec.sash); stroke(g, 7); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 70, by); g.quadraticCurveTo(cx + s * 140, by - 50, cx + s * 130, by + 20); g.closePath(); fill(g, spec.sash); stroke(g, 7); } ell(g, cx + 70, by, 16, 16, lightCol(spec.sash), 6); }
  if (o.rip) { g.save(); g.translate(cx, hipY + 6); heartPath(g, 0, 0, 30); fill(g, '#ff7aa8'); stroke(g, 6); g.restore(); for (let i = 0; i < 5; i++) ln(g, [[cx - 40 + i * 20, hipY - 10], [cx - 32 + i * 20, hipY + 26]], 5); }
  // arms
  const hands = [];
  const drawArms = () => {
    for (const [s, Am] of [[-1, o.armL], [1, o.armR]]) {
      const sx = cx + s * 78, k = pol(sx, shY, 78, Am[0]), e = pol(k[0], k[1], 70, Am[0] + Am[1]);
      const sl = spec.sleeve || 'short';
      limb(g, [[sx, shY], k, e], 38, skin, 10);
      if (sl === 'long' || sl === 'wide') { ln(g, [[sx, shY], k, e], 38, typeof top === 'string' ? top : spec.top); if (sl === 'wide') { const ang = Am[0] + Am[1]; g.save(); g.translate(e[0], e[1]); g.rotate(-ang); g.beginPath(); g.moveTo(-34, -40); g.lineTo(34, -40); g.lineTo(46, 4); g.lineTo(-46, 4); g.closePath(); fill(g, spec.top); stroke(g, 8); g.restore(); } }
      if (sl === 'short') { const p2 = pol(sx, shY, 50, Am[0]); ln(g, [[sx, shY], p2], 74, INK); ln(g, [[sx, shY], p2], 54, typeof top === 'string' ? top : spec.top); if (spec.topPat) ln(g, [[sx, shY], p2], 54, top); }
      if (sl === 'puff') { ell(g, sx + s * 6, shY + 6, 46, 40, spec.puff || '#ffd0e6', 9); }
      hands.push(e);
    }
  };
  if (!o.armsFront) drawArms();
  // head
  g.save(); headXf();
  if (spec.ears !== false && spec.hair !== 'long') for (const s of [-1, 1]) ell(g, cx + s * r * 1.04, hy + r * 0.18, r * 0.16, r * 0.2, skin, 9);
  const hp = () => headPath(g, cx, hy, r);
  let skinNow = skin;
  if (o.red > 0) skinNow = skin;
  cel(g, hp, skinNow, { lx, off: 22, ow: 13, k: 0.7 });
  if (o.red > 0) { g.save(); hp(); g.clip(); const top = hy + r * 0.9 - o.red * r * 2.0; g.fillStyle = '#ff4a5a'; g.globalAlpha = 0.85; g.fillRect(cx - r * 1.2, top, r * 2.4, r * 2.2); g.restore(); hp(); stroke(g, 13); }
  if (o.soot > 0) { g.save(); hp(); g.clip(); g.globalAlpha = o.soot; g.fillStyle = '#2a2226'; g.fillRect(cx - r * 1.2, hy - r * 1.1, r * 2.4, r * 2.2); g.restore(); hp(); stroke(g, 13); }
  drawFace(g, cx, hy, r, { ...o, skinNow: o.soot > 0.5 ? '#2a2226' : skinNow }, spec);
  hairFront(g, cx, hy, r, spec, o);
  hat(g, cx, hy, r, spec, o);
  if (o.shades) { const f2 = (o.facing || 0) * r * 0.25, Y2 = hy + r * 0.1; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(cx + f2 + s * r * 0.4 - r * 0.28, Y2 - r * 0.17, r * 0.56, r * 0.34, r * 0.12); fill(g, '#14161c'); stroke(g, 7); g.save(); g.globalAlpha = 0.7; ln(g, [[cx + f2 + s * r * 0.4 - r * 0.16, Y2 - r * 0.08], [cx + f2 + s * r * 0.4 - r * 0.04, Y2 - r * 0.12]], 8, '#fff'); g.restore(); } ln(g, [[cx + f2 - r * 0.12, Y2 - r * 0.07], [cx + f2 + r * 0.12, Y2 - r * 0.07]], 9); }
  g.restore();
  if (o.armsFront) drawArms();
  // props + hands
  if (o.teh) tehTarik(g, hands[0], hands[1], ph);
  if (o.prop) prop(g, o.prop, hands[1], o, 1);
  if (o.propL) prop(g, o.propL, hands[0], o, -1);
  for (const h of hands) { ell(g, h[0], h[1], 27, 27, skin, 9); }
  if (o.prop === 'thumb' || o.propL === 'thumb') for (const [k, h] of [[o.prop, hands[1]], [o.propL, hands[0]]]) if (k === 'thumb') { g.beginPath(); g.roundRect(h[0] - 9, h[1] - 64, 20, 48, 10); fill(g, skin); stroke(g, 7); }
  if (o.prop === 'finger') { const h = hands[1]; g.beginPath(); g.roundRect(h[0] - 8, h[1] - 60, 17, 44, 9); fill(g, skin); stroke(g, 6); }
  if (o.halo) { g.save(); g.globalAlpha = o.halo; ell(g, cx, hy - r * 1.35, r * 0.62, r * 0.16, null); g.lineWidth = 26; g.strokeStyle = '#ffe26a'; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#fff8c8'; g.stroke(); g.restore(); }
  fx(g, cx, hy, r, o);
  g.restore();
}
function tehTarik(g, a, b, ph) {                       // the teh tarik pull: a long arc of tea between the two mugs
  const top = a[1] < b[1] ? a : b, bot = a[1] < b[1] ? b : a;
  g.save(); g.globalAlpha = 0.95; const w = 10 + 3 * Math.sin(ph * 20);
  g.beginPath(); g.moveTo(top[0] + 14, top[1] - 30); g.quadraticCurveTo((top[0] + bot[0]) / 2 + 40, top[1] - 40, bot[0], bot[1] - 60); stroke(g, w + 10, INK); stroke(g, w, '#d8955a');
  g.restore();
  for (const h of [a, b]) { g.beginPath(); g.roundRect(h[0] - 24, h[1] - 54, 48, 56, [4, 4, 12, 12]); fill(g, '#f4f1ea'); stroke(g, 7); ell(g, h[0], h[1] - 52, 20, 6, '#d8955a', 4); }
}
function prop(g, kind, h, o, side) {
  const [x, y] = h, ph = o.ph || 0;
  if (kind === 'brush') { g.save(); g.translate(x, y); g.rotate(o.brushA ?? -2.2); g.beginPath(); g.roundRect(-8, -10, 16, 120, 8); fill(g, '#5fc8ff'); stroke(g, 6); g.beginPath(); g.roundRect(-14, 100, 28, 34, 6); fill(g, '#ffffff'); stroke(g, 6); g.restore(); }
  else if (kind === 'lightstick') { const col = o.stickCol || '#ff5aa8'; g.save(); g.translate(x, y); g.rotate(o.stickA ?? -0.3); const gr = g.createRadialGradient(0, -120, 10, 0, -120, 110); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.3, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(-110, -240, 220, 240); g.beginPath(); g.roundRect(-16, -200, 32, 190, 16); fill(g, lightCol(col, 0.6)); stroke(g, 7); heartPath(g, 0, -205, 34); fill(g, col); stroke(g, 6); g.beginPath(); g.roundRect(-12, -14, 24, 40, 6); fill(g, '#3a3a48'); g.restore(); }
  else if (kind === 'ladle') { g.save(); g.translate(x, y); g.rotate(o.ladleA ?? -2.9); g.beginPath(); g.roundRect(-8, -10, 16, 170, 8); fill(g, '#c0c6d0'); stroke(g, 6); ell(g, 0, 170, 46, 34, '#c0c6d0', 8); ell(g, -10, 160, 16, 8, '#fff'); g.restore(); }
  else if (kind === 'pot') { g.save(); g.translate(x, y); g.rotate(o.potA ?? 0.2); g.beginPath(); g.roundRect(-90, -40, 180, 120, [6, 6, 40, 40]); fill(g, '#8a929e'); stroke(g, 9); ell(g, 0, -40, 92, 18, '#a8b0bc', 8); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-70, -20, 24, 80); ln(g, [[-100, -30], [-120, -30]], 14); g.restore(); }
  else if (kind === 'bottle') { g.save(); g.translate(x, y + 30); g.rotate(o.bottleA ?? -0.2); g.beginPath(); g.roundRect(-36, -170, 72, 170, 26); fill(g, '#ff7ab0'); stroke(g, 7); g.beginPath(); g.roundRect(-16, -206, 32, 40, 8); fill(g, '#ffd24a'); stroke(g, 6); g.beginPath(); g.roundRect(-27, -125, 54, 56, 10); fill(g, '#fff'); g.fillStyle = '#d8327a'; g.font = '900 19px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KILAU', 0, -97); g.globalAlpha = 0.6; ln(g, [[-20, -155], [-20, -20]], 8, '#fff'); g.restore(); }
  else if (kind === 'heart') { heartPath(g, x, y - 40, 48); fill(g, '#ff3b6b'); stroke(g, 8); ell(g, x - 24, y - 64, 12, 8, '#fff'); }
  else if (kind === 'cup') { g.beginPath(); g.roundRect(x - 26, y - 50, 52, 60, [4, 4, 14, 14]); fill(g, '#f4f1ea'); stroke(g, 7); g.beginPath(); g.arc(x + 30, y - 20, 15, -1.3, 1.3); stroke(g, 7); ell(g, x, y - 48, 21, 6, '#d8955a', 4); for (const dx of [-9, 9]) ln(g, [[x + dx, y - 64], [x + dx + 7 * Math.sin(ph * 4 + dx), y - 84], [x + dx, y - 104]], 5, 'rgba(255,255,255,.85)'); }
  else if (kind === 'megaphone') { g.save(); g.translate(x, y); g.rotate(o.megaA ?? -0.3); g.beginPath(); g.moveTo(0, -20); g.lineTo(110, -55); g.lineTo(110, 55); g.lineTo(0, 20); g.closePath(); fill(g, '#ff5a3a'); stroke(g, 8); ell(g, 110, 0, 16, 55, '#ffd0c0', 7); g.restore(); }
  else if (kind === 'basket') { g.beginPath(); g.moveTo(x - 70, y - 50); g.lineTo(x + 70, y - 50); g.lineTo(x + 50, y + 20); g.lineTo(x - 50, y + 20); g.closePath(); fill(g, '#d8a060'); stroke(g, 7); for (let i = 0; i < 5; i++) ell(g, x - 50 + i * 25, y - 56, 14, 10, i % 2 ? '#ff8ac0' : '#ffd0e6', 4); g.beginPath(); g.arc(x, y - 50, 70, Math.PI, 0); stroke(g, 8); }
  else if (kind === 'rose') { ln(g, [[x, y], [x + side * 30, y - 90]], 8, '#3a8a3a'); ell(g, x + side * 34, y - 104, 26, 22, '#ff3a5a', 6); }
}

// ---------- card + cast ----------
export const chibi = (spec, opts) => makeCard((g, s) => drawChibi(g, spec, s), { res: 2, ...opts });
// the dreamer: blue polka-dot pyjamas, spiky hair with an ahoge, bunny slippers
export const ABANG = { skin: '#ffe0c8', iris: '#6b3e2a', hair: 'spiky', hairCol: '#2a1e2a', top: '#5b7fd6', topPat: 'dots', top2: '#ffffff', collar: '#ffffff', bottom: 'pants', bottomCol: '#5b7fd6', feet: 'bunny', sleeve: 'long', blush: 0.45 };
// the dream girl: pearl gown with gold trim, pink sash, puff sleeves, very long glossy hair, tiara, sparkly lashes
export const PUTRI = { skin: '#ffe6d6', iris: '#8a3a7a', hair: 'long', hairCol: '#2a1824', hairLen: 1.75, top: '#fff6ee', bottom: 'gown', bottomCol: '#fff2f6', sash: '#ff8ab8', sleeve: 'puff', puff: '#ffd6ea', bodice: '#f2c44a', lashes: true, sparkly: true, hat: 'tiara', feet: 'shoes', shoeCol: '#f2c44a', headR: 158, legK: 1.15, torsoK: 1.05, blush: 0.55, browW: 7, browLen: 0.13, ears: false };
// Mak: floral kaftan, rollers, face mask
export const MAK = { skin: '#f6d2b8', iris: '#4a2a1e', hair: 'bun', hairCol: '#2a2024', rollers: true, top: '#9a5ad8', topPat: 'flowers', top2: '#ffb0d8', bottom: 'kaftan', bottomCol: '#9a5ad8', bottomColPat: 'flowers', bottomCol2: '#ffb0d8', sleeve: 'wide', feet: 'shoes', shoeCol: '#e8e0d0', lashes: true, blush: 0.4 };
// the mamak uncle: songkok, moustache, white shirt, kain pelikat
export const UNCLE = { skin: '#e8b890', iris: '#3a2418', hair: 'short', hairCol: '#d0ccc4', hat: 'songkok', moustache: true, moustacheCol: '#e0dcd4', top: '#f6f3ec', bottom: 'sarong', bottomCol: '#3a5a8c', bottomColPat: 'plaid', bottomCol2: '#8a2a3a', sleeve: 'short', feet: 'shoes', shoeCol: '#7a4a24', blush: 0.3, browCol: '#d0ccc4', browW: 15 };
