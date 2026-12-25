// Chibi animal + object cards for "Putri Iklan v2": Oyen the orange cat, the rooster, a counting sheep, the bolster
// (bantal peluk) with a face, and the giant glossy hair wave Abang surfs on. Same card system / outline style as chibi.js.
import { makeCard, W, FOOT } from './chars2d.js';
import { INK, stroke, fill, ln, ell, heartPath, starPath, sparkle, ribbon, shadeCol, lightCol } from './chibi.js';
const TAU = Math.PI * 2;
function cel(g, shape, base, lx = -0.6, off = 22, ow = 11) {
  shape(); fill(g, shadeCol(base)); g.save(); shape(); g.clip(); g.translate(lx * off, -off * 0.45); shape(); fill(g, base); g.restore(); if (ow) { shape(); stroke(g, ow); }
}
function smoothPts(pts, n = 8) {                    // Catmull-Rom through the control points
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
  out.push(pts[pts.length - 1]); return out;
}
function eyes(g, x, y, r, sp, e, ph, look = 0) {
  for (const s of [-1, 1]) {
    const ex = x + s * sp;
    if (e === 'closed' || e === 'sleep') { g.beginPath(); g.moveTo(ex - r, y); g.quadraticCurveTo(ex, y + r * 0.8, ex + r, y); stroke(g, 8); }
    else if (e === 'happy' || e === 'laugh') { g.beginPath(); g.moveTo(ex - r, y + r * 0.3); g.quadraticCurveTo(ex, y - r * 0.9, ex + r, y + r * 0.3); stroke(g, 8); }
    else if (e === 'love') { heartPath(g, ex, y, r * 1.1 * (1 + 0.12 * Math.sin(ph * 22))); fill(g, '#ff3b6b'); stroke(g, 6); }
    else if (e === 'dead') { ln(g, [[ex - r * 0.7, y - r * 0.7], [ex + r * 0.7, y + r * 0.7]], 8); ln(g, [[ex + r * 0.7, y - r * 0.7], [ex - r * 0.7, y + r * 0.7]], 8); }
    else if (e === 'dizzy') { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2 + ph * 10 * s, rr = r * i / 40; g.lineTo(ex + Math.cos(a) * rr, y + Math.sin(a) * rr); } stroke(g, 6); }
    else if (e === 'angry' || e === 'smug') { ell(g, ex, y, r * 0.8, r * 0.9, INK); g.fillStyle = 'rgba(0,0,0,0)'; ln(g, [[ex - r, y - r * (e === 'angry' ? 0.2 + s * 0.4 : 0.2)], [ex + r, y - r * (e === 'angry' ? 0.2 - s * 0.4 : 0.2)]], 9); ell(g, ex - r * 0.25, y - r * 0.05, r * 0.22, r * 0.2, '#fff'); }
    else { const big = e === 'shock' ? 1.25 : 1; ell(g, ex, y, r * big, r * 1.15 * big, e === 'shock' ? '#fff' : INK, e === 'shock' ? 6 : 0); if (e === 'shock') ell(g, ex + look * r * 0.3, y, r * 0.25, r * 0.25, INK); else { ell(g, ex - r * 0.3 + look * r * 0.2, y - r * 0.4, r * 0.35, r * 0.3, '#fff'); ell(g, ex + r * 0.35, y + r * 0.45, r * 0.14, r * 0.12, '#fff'); } }
  }
}

// ---------------- Oyen the cat ----------------
// pose: sit | loaf | stand | pounce | laugh | puff ; expr: open | closed | happy | love | shock | angry | smug | laugh
export function drawCat(g, o = {}) {
  const cx = W / 2 + (o.dx || 0), ph = o.ph || 0, f = o.facing ?? 1, pose = o.pose || 'sit', e = o.expr || 'open';
  const OR = '#ff9a3a', ST = '#d86a1a', CR = '#fff1dc';
  g.save(); g.translate(cx, FOOT + (o.dy || 0)); g.rotate(o.lean || 0); g.scale(f * (o.squashX || 1) * 0.9, (o.squashY || 1) * 0.9); g.translate(-W / 2, -FOOT);
  const X = W / 2, puff = pose === 'puff' ? 1 : 0;
  let hx = X, hy = FOOT - 330, body = null, tail = null;
  const tailWave = Math.sin(ph * (o.tailSpeed || 4)) * 0.5;
  if (pose === 'sit' || pose === 'puff') {
    body = () => { g.beginPath(); g.ellipse(X - 10, FOOT - 120, 130 + puff * 30, 125 + puff * 25, 0, 0, TAU); };
    tail = [[X - 120, FOOT - 40], [X - 230, FOOT - 80 - tailWave * 40], [X - 250 + tailWave * 30, FOOT - 220], [X - 200 + tailWave * 60, FOOT - 300]];
    hy = FOOT - 300 + (o.bob || 0);
  } else if (pose === 'loaf') {
    body = () => { g.beginPath(); g.roundRect(X - 220, FOOT - 170, 400, 170, 85); };
    tail = [[X - 200, FOOT - 40], [X - 290, FOOT - 30], [X - 320, FOOT - 70 - tailWave * 20]];
    hx = X + 150; hy = FOOT - 170 + (o.bob || 0);
  } else if (pose === 'stand') {                                    // on the hind legs (dancing, waving, throwing petals)
    body = () => { g.beginPath(); g.ellipse(X, FOOT - 190, 100, 140, 0, 0, TAU); };
    tail = [[X - 80, FOOT - 100], [X - 200, FOOT - 120 - tailWave * 50], [X - 230 + tailWave * 40, FOOT - 260]];
    hy = FOOT - 400 + (o.bob || 0);
  } else if (pose === 'pounce') {
    body = () => { g.beginPath(); g.ellipse(X, FOOT - 200, 210, 90, -0.25, 0, TAU); };
    tail = [[X - 180, FOOT - 160], [X - 320, FOOT - 200], [X - 400, FOOT - 300]];
    hx = X + 200; hy = FOOT - 320;
  } else if (pose === 'laugh') {                                     // rolling on the back, holding the belly
    body = () => { g.beginPath(); g.ellipse(X, FOOT - 110, 190, 105, Math.sin(ph * 14) * 0.08, 0, TAU); };
    tail = [[X - 170, FOOT - 80], [X - 280, FOOT - 120], [X - 300, FOOT - 220 - tailWave * 40]];
    hx = X + 170; hy = FOOT - 170;
  }
  // tail
  const tl = smoothPts(tail); ribbon(g, tl, s => 58 - 22 * s + puff * 30, OR, 10);
  g.save(); g.globalAlpha = 0.9; for (let i = 3; i < tl.length - 2; i += 6) ell(g, tl[i][0], tl[i][1], 12, 22, ST, 0, Math.atan2(tl[i + 1][1] - tl[i][1], tl[i + 1][0] - tl[i][0])); g.restore();
  // legs behind
  if (pose === 'stand') for (const s of [-1, 1]) ell(g, X + s * 55, FOOT - 30, 52, 34, OR, 10);
  if (pose === 'laugh') for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.4 + Math.sin(ph * 16 + i) * 0.25; ln(g, [[X - 60 + i * 40, FOOT - 170], [X - 60 + i * 40 + Math.cos(a) * 90, FOOT - 170 + Math.sin(a) * 90]], 46 + 20, INK); ln(g, [[X - 60 + i * 40, FOOT - 170], [X - 60 + i * 40 + Math.cos(a) * 90, FOOT - 170 + Math.sin(a) * 90]], 46, OR); }
  cel(g, body, OR);
  g.save(); body(); g.clip(); g.globalAlpha = 0.8; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(X - 120 + i * 70, FOOT - 210, 16, 70, 0.3, 0, TAU); fill(g, ST); } g.globalAlpha = 1;
  if (pose !== 'loaf') { ell(g, X + 20, FOOT - 110, 70, 80, CR); } g.restore(); body(); stroke(g, 11);
  if (puff) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ln(g, [[X - 10 + Math.cos(a) * 150, FOOT - 120 + Math.sin(a) * 140], [X - 10 + Math.cos(a) * 190, FOOT - 120 + Math.sin(a) * 175]], 9); }
  // front paws
  const paw = (x, y) => { ell(g, x, y, 36, 28, CR, 9); for (const d of [-12, 0, 12]) ln(g, [[x + d, y + 6], [x + d, y + 22]], 4); };
  if (pose === 'sit' || pose === 'puff') { paw(X - 50, FOOT - 22); paw(X + 50, FOOT - 22); }
  if (pose === 'loaf') { paw(X + 110, FOOT - 18); paw(X + 190, FOOT - 18); }
  if (pose === 'pounce') { paw(X + 260, FOOT - 150); paw(X + 300, FOOT - 120); }
  const arms = o.arms || [0.4, -0.4];
  const hands = [];
  if (pose === 'stand' || pose === 'laugh') for (const [s, a] of [[-1, arms[0]], [1, arms[1]]]) {
    const sx = pose === 'laugh' ? X + 80 + s * 40 : X + s * 70, sy = pose === 'laugh' ? FOOT - 140 : FOOT - 270;
    const ex = sx + Math.sin(a) * 110, ey = sy + Math.cos(a) * 110;
    ln(g, [[sx, sy], [ex, ey]], 60, INK); ln(g, [[sx, sy], [ex, ey]], 40, OR); hands.push([ex, ey]);
  }
  if (o.prop === 'basket' && hands[1]) { const [x, y] = hands[1]; g.beginPath(); g.moveTo(x - 70, y - 40); g.lineTo(x + 70, y - 40); g.lineTo(x + 50, y + 30); g.lineTo(x - 50, y + 30); g.closePath(); fill(g, '#d8a060'); stroke(g, 7); for (let i = 0; i < 5; i++) ell(g, x - 50 + i * 25, y - 46, 14, 10, i % 2 ? '#ff8ac0' : '#ffd0e6', 4); }
  if (o.prop === 'lightstick' && hands[1]) { const [x, y] = hands[1]; g.save(); g.translate(x, y); g.rotate(o.stickA ?? -0.3); const gr = g.createRadialGradient(0, -110, 8, 0, -110, 90); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.3, 'rgba(90,200,255,.65)'); gr.addColorStop(1, 'rgba(90,200,255,0)'); g.fillStyle = gr; g.fillRect(-90, -210, 180, 200); g.beginPath(); g.roundRect(-14, -180, 28, 170, 14); fill(g, '#bfeaff'); stroke(g, 6); g.restore(); }
  for (const h of hands) ell(g, h[0], h[1], 30, 26, CR, 8);
  // head
  g.save(); g.translate(hx, hy); g.rotate(o.tilt || 0); g.translate(-hx, -hy);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * 60, hy - 90); g.lineTo(hx + s * 140, hy - 200 - (o.earUp || 0) * 20); g.lineTo(hx + s * 150, hy - 50); g.closePath(); fill(g, OR); stroke(g, 10); g.beginPath(); g.moveTo(hx + s * 84, hy - 100); g.lineTo(hx + s * 132, hy - 168); g.lineTo(hx + s * 136, hy - 84); g.closePath(); fill(g, '#ffb0c0'); }
  const head = () => { g.beginPath(); g.ellipse(hx, hy, 165, 135, 0, 0, TAU); };
  cel(g, head, OR, -0.6, 18);
  g.save(); head(); g.clip(); for (const d of [-36, 0, 36]) { g.beginPath(); g.moveTo(hx + d - 10, hy - 140); g.lineTo(hx + d, hy - 80); g.lineTo(hx + d + 10, hy - 140); fill(g, ST); } ell(g, hx, hy + 70, 105, 60, CR); g.restore(); head(); stroke(g, 11);
  eyes(g, hx + 10, hy + 5, 26, 62, e === 'laugh' ? 'happy' : e, ph, o.look || 0);
  // muzzle + mouth
  ell(g, hx + 10, hy + 48, 12, 9, '#ff7a96', 5);
  if (e === 'laugh' || e === 'shock' || o.mouth) { g.beginPath(); g.ellipse(hx + 10, hy + 85, 28, e === 'shock' ? 30 : 24, 0, 0, TAU); fill(g, '#5a1a2a'); stroke(g, 6); ell(g, hx + 10, hy + 98, 16, 9, '#ff7a8e'); }
  else { g.beginPath(); g.moveTo(hx - 18, hy + 62); g.quadraticCurveTo(hx - 4, hy + 80, hx + 10, hy + 60); g.quadraticCurveTo(hx + 24, hy + 80, hx + 38, hy + 62); stroke(g, 6); }
  for (const s of [-1, 1]) for (const d of [-12, 8]) ln(g, [[hx + 10 + s * 70, hy + 50 + d * 0.5], [hx + 10 + s * 150, hy + 40 + d * 1.6]], 4);
  g.globalAlpha = 0.5; ell(g, hx - 70, hy + 50, 26, 14, '#ff7f9a'); ell(g, hx + 90, hy + 50, 26, 14, '#ff7f9a'); g.globalAlpha = 1;
  if (o.vein) { const x = hx - 90, y = hy - 70; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(7, 7); g.quadraticCurveTo(28, 7, 30, 26); stroke(g, 10, '#e8304a'); g.restore(); } }
  if (o.tears) for (const s of [-1, 1]) { ell(g, hx + 10 + s * 62, hy + 50 + ((ph * 3) % 1) * 60, 9, 13, '#9fdcff', 4); }
  g.restore();
  if (o.claw) { const k = o.claw; g.save(); g.globalAlpha = Math.min(1, k * 2); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X + 250 - i * 30, FOOT - 560 + i * 10); g.quadraticCurveTo(X + 150 - i * 30, FOOT - 420, X + 60 - i * 30, FOOT - 260 + i * 10); stroke(g, 14, '#ffffff'); stroke(g, 6, '#ff9ab8'); } g.restore(); }
  g.restore();
}
export const cat = (opts) => makeCard((g, s) => drawCat(g, s), { shadowW: 0.4, res: 1.6, ...opts });

// ---------------- the rooster ----------------
// pose: stand | crow | flap | faint ; expr: open | love | shock | closed | dead ; hat: beret ; prop: megaphone | lightstick
export function drawRooster(g, o = {}) {
  const ph = o.ph || 0, f = o.facing ?? 1, crow = o.crow || 0, e = o.expr || 'open';
  g.save(); g.translate(W / 2 + (o.dx || 0), FOOT + (o.dy || 0)); g.rotate(o.lean || 0); g.scale(f * 0.75 * (o.squashX || 1), 0.75 * (o.squashY || 1)); g.translate(-W / 2, -FOOT);
  const X = W / 2, by = FOOT - 260 + (o.bob || 0);
  if (o.pose === 'faint') { g.translate(X, FOOT - 90); g.rotate(-Math.PI / 2 * 0.95); g.translate(-X, -(FOOT - 90)); }
  // legs
  for (const d of [-36, 36]) { ln(g, [[X + d, by + 120], [X + d + 6, FOOT - 18]], 18, '#f0a020'); ln(g, [[X + d - 34, FOOT - 10], [X + d + 46, FOOT - 10]], 15, '#f0a020'); ln(g, [[X + d - 34, FOOT - 10], [X + d + 46, FOOT - 10]], 4, INK); }
  // tail
  for (const [a, c] of [[-2.5, '#2a7a5a'], [-2.1, '#e0302a'], [-1.75, '#2a5aa8'], [-2.85, '#f0a020']]) { const aa = a + Math.sin(ph * 6 + a) * 0.08; g.save(); g.translate(X - 120, by - 10); g.rotate(aa); g.beginPath(); g.ellipse(100, 0, 120, 34, 0, 0, TAU); fill(g, c); stroke(g, 9); g.restore(); }
  const body = () => { g.beginPath(); g.ellipse(X, by + 20, 165, 150, 0, 0, TAU); };
  cel(g, body, '#fffaf2', -0.6, 26);
  // head (one round blob with the body; comb, wattle, beak)
  const hx = X + 70, hy = by - 120 - crow * 26;
  for (let i = 0; i < 3; i++) ell(g, hx - 50 + i * 40, hy - 104 - (i === 1 ? 16 : 0), 32, 38, '#ff3a3a', 8);
  const hd = () => { g.beginPath(); g.ellipse(hx, hy, 115, 105, 0, 0, TAU); };
  cel(g, hd, '#fffaf2', -0.6, 18);
  ell(g, hx + 70, hy + 90, 20, 32, '#ff3a3a', 7);
  if (o.hat === 'beret') { ell(g, hx - 20, hy - 100, 110, 36, '#2a2a3a', 9, -0.2); ln(g, [[hx - 20, hy - 136], [hx - 14, hy - 156]], 9); }
  // eyes
  if (o.shades) { g.beginPath(); g.roundRect(hx - 30, hy - 40, 140, 50, 18); fill(g, '#14161c'); stroke(g, 6); g.save(); g.globalAlpha = 0.7; ln(g, [[hx - 10, hy - 28], [hx + 10, hy - 34]], 7, '#fff'); g.restore(); }
  else eyes(g, hx + 40, hy - 14, 18, 34, e, ph, o.look || 0);
  g.globalAlpha = 0.5; ell(g, hx - 10, hy + 30, 22, 12, '#ff7f9a'); ell(g, hx + 95, hy + 28, 16, 10, '#ff7f9a'); g.globalAlpha = 1;
  // beak opens with the crow
  g.save(); g.translate(hx + 95, hy + 12); g.rotate(-0.3 * crow); g.beginPath(); g.moveTo(0, -20); g.lineTo(60, 2); g.lineTo(0, 6); g.closePath(); fill(g, '#ffb21a'); stroke(g, 7); g.restore();
  g.save(); g.translate(hx + 95, hy + 18); g.rotate(0.4 * crow); g.beginPath(); g.moveTo(0, -2); g.lineTo(48, 6); g.lineTo(0, 20); g.closePath(); fill(g, '#ffb21a'); stroke(g, 7); g.restore();
  if (crow > 0.5) { g.globalAlpha = 0.9; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(hx + 150, hy + 10, 40 + i * 30 + ((ph * 4) % 1) * 30, -0.6, 0.6); stroke(g, 8); } g.globalAlpha = 1; }
  // wing (flaps fast when flapping/crowing)
  const flap = o.pose === 'flap' ? Math.sin(ph * 50) * 1.1 - 0.6 : -0.5 * crow * Math.abs(Math.sin(ph * 20));
  g.save(); g.translate(X - 20, by + 10); g.rotate(flap); const wg = () => { g.beginPath(); g.ellipse(-30, 20, 105, 62, -0.2, 0, TAU); }; cel(g, wg, '#f6ecdc', -0.6, 14); g.restore();
  if (o.prop === 'megaphone') { g.save(); g.translate(hx + 30, hy + 120); g.rotate(-0.5); g.beginPath(); g.moveTo(0, -18); g.lineTo(100, -50); g.lineTo(100, 50); g.lineTo(0, 18); g.closePath(); fill(g, '#ff5a3a'); stroke(g, 8); ell(g, 100, 0, 15, 50, '#ffd0c0', 7); g.restore(); }
  if (o.prop === 'lightstick') { g.save(); g.translate(X + 40, by - 40); g.rotate(o.stickA ?? 0.3); const gr = g.createRadialGradient(0, -110, 8, 0, -110, 90); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.3, 'rgba(255,220,60,.65)'); gr.addColorStop(1, 'rgba(255,220,60,0)'); g.fillStyle = gr; g.fillRect(-90, -210, 180, 200); g.beginPath(); g.roundRect(-14, -180, 28, 170, 14); fill(g, '#fff6b0'); stroke(g, 6); g.restore(); }
  if (o.hearts) for (let i = 0; i < 4; i++) { const k = ((ph * 0.8 + i / 4) % 1); g.globalAlpha = Math.sin(Math.PI * k); heartPath(g, hx + Math.sin(i * 2 + ph * 2) * 120, hy - 120 - k * 160, 22); fill(g, '#ff4f7b'); stroke(g, 5); g.globalAlpha = 1; }
  if (o.blushAll) { g.globalAlpha = 0.45; ell(g, hx + 10, hy + 20, 70, 30, '#ff5a7a'); g.globalAlpha = 1; for (let i = -1; i <= 1; i++) ln(g, [[hx + i * 20 - 6, hy + 34], [hx + i * 20 + 6, hy + 14]], 4, '#e0506e'); }
  g.restore();
}
export const rooster = (opts) => makeCard((g, s) => drawRooster(g, s), { shadowW: 0.38, res: 1.6, ...opts });

// ---------------- counting sheep ----------------
export function drawSheep(g, o = {}) {
  const ph = o.ph || 0, f = o.facing ?? 1, X = W / 2, by = FOOT - 220 + (o.bob || 0), jump = o.jump || 0;
  g.save(); g.translate(X, FOOT); g.scale(f * 0.8, 0.8); g.rotate(o.spin || 0); g.translate(-X, -FOOT);
  for (const d of [-70, -30, 30, 70]) { const a = jump ? (d < 0 ? -0.6 : 0.6) : Math.sin(ph * 10 + d) * 0.2; ln(g, [[X + d, by + 60], [X + d + Math.sin(a) * 110, by + 60 + Math.cos(a) * 110]], 22, INK); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; ell(g, X + Math.cos(a) * 130, by + Math.sin(a) * 80, 70, 64, '#ffffff', 10); }
  ell(g, X, by, 150, 95, '#ffffff'); g.globalAlpha = 0.18; ell(g, X + 40, by + 30, 120, 60, '#7a6aa8'); g.globalAlpha = 1;
  const hx = X + 160, hy = by - 40;
  for (const s of [-1, 1]) ell(g, hx + s * 70, hy - 10, 40, 18, '#3a3038', 7, s * 0.4);
  ell(g, hx, hy, 75, 82, '#3a3038', 10);
  for (let i = 0; i < 5; i++) ell(g, hx - 40 + i * 20, hy - 76, 28, 24, '#ffffff', 8);
  eyes(g, hx + 6, hy + 4, 14, 26, o.expr || 'open', ph, 0.5);
  g.globalAlpha = 0.6; ell(g, hx - 32, hy + 32, 14, 8, '#ff7f9a'); ell(g, hx + 44, hy + 32, 14, 8, '#ff7f9a'); g.globalAlpha = 1;
  g.beginPath(); g.moveTo(hx - 10, hy + 44); g.quadraticCurveTo(hx + 6, hy + 58, hx + 22, hy + 44); stroke(g, 5, '#fff');
  g.restore();
}
export const sheep = (opts) => makeCard((g, s) => drawSheep(g, s), { shadowW: 0.4, res: 1.2, ...opts });

// ---------------- the bolster (bantal peluk) ----------------
export function drawBolster(g, o = {}) {
  const cx = W / 2, top = FOOT - 700, h = 680, w = 230, ph = o.ph || 0;
  g.save(); g.translate(cx, FOOT); g.rotate(o.tilt || 0); g.scale(o.squashX || 1, o.squashY || 1); g.translate(-cx, -FOOT);
  if (o.wig) for (let k = 0; k < 7; k++) { const f = k / 6, ctr = []; for (let i = 0; i <= 10; i++) { const s = i / 10; ctr.push([cx + (f - 0.5) * 300 + Math.sin(ph * 3 + s * 3 + k) * 12 * s, top + 40 + s * 520]); } ribbon(g, ctr, s => 74 * (1 - 0.55 * s), '#2a1824', 8); }
  const bp = () => { g.beginPath(); g.roundRect(cx - w / 2, top, w, h, w / 2); };
  cel(g, bp, '#fbf6ee', -0.6, 30, 13);
  g.save(); bp(); g.clip(); g.globalAlpha = 0.5; for (let y = top + 20; y < top + h; y += 70) { ell(g, cx - 40, y, 14, 10, '#ffb8d0'); ell(g, cx + 50, y + 35, 14, 10, '#b8d8ff'); } g.restore();
  for (const y of [top + 60, top + h - 60]) ln(g, [[cx - w / 2 + 14, y], [cx + w / 2 - 14, y]], 8, '#d8ccc0');
  if (o.face) {
    const fy = top + 170, e = o.expr || 'happy';
    for (const s of [-1, 1]) {
      const x = cx + s * 42;
      if ((o.wink && s > 0) || e === 'closed') { g.beginPath(); g.arc(x, fy + 8, 18, 1.1 * Math.PI, 1.9 * Math.PI); stroke(g, 8); }
      else if (e === 'love') { heartPath(g, x, fy, 22); fill(g, '#ff3b6b'); stroke(g, 6); }
      else { ell(g, x, fy, 16, 22, INK); ell(g, x - 5, fy - 8, 6, 6, '#fff'); }
    }
    if (o.kiss) { ell(g, cx, fy + 52, 20, 16, '#ff6b8a', 6); } else { g.beginPath(); g.arc(cx, fy + 40, 26, 0.15 * Math.PI, 0.85 * Math.PI); stroke(g, 8); }
    g.globalAlpha = 0.5; ell(g, cx - 75, fy + 34, 24, 13, '#ff6b8a'); ell(g, cx + 75, fy + 34, 24, 13, '#ff6b8a'); g.globalAlpha = 1;
    if (o.lashes) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) ln(g, [[cx + s * (52 + i * 6), fy - 14 + i * 8], [cx + s * (72 + i * 6), fy - 26 + i * 8]], 5);
  }
  if (o.wig) { g.beginPath(); g.arc(cx, top + 80, w * 0.64, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(cx + 20, top + 60, cx - w * 0.64, top + 90); g.closePath(); fill(g, '#2a1824'); stroke(g, 9); g.save(); g.globalAlpha = 0.5; g.lineWidth = 12; g.strokeStyle = '#fff'; g.beginPath(); g.arc(cx, top + 80, w * 0.5, Math.PI * 1.2, Math.PI * 1.5); g.stroke(); g.restore(); }
  if (o.tiara) { const ty0 = top - 10; g.beginPath(); g.moveTo(cx - 70, ty0 + 14); for (let k = 0; k <= 4; k++) { const x = cx - 70 + k * 35; g.lineTo(x, ty0 - (k % 2 ? 16 : 40)); g.lineTo(x + 17, ty0); } g.lineTo(cx + 70, ty0 + 14); g.closePath(); fill(g, '#ffd24a'); stroke(g, 6); }
  g.restore();
}
export const bolster = (opts) => makeCard((g, s) => drawBolster(g, s), { shadowW: 0.35, res: 1.6, ...opts });

// ---------------- the hair wave (for surfing) ----------------
export function drawHairWave(g, o = {}) {
  const ph = o.ph || 0, n = 9;
  for (let s = 0; s < n; s++) {
    const f = s / (n - 1), ctr = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, x = -40 + t * 1080;
      const crest = Math.exp(-Math.pow((t - 0.55) / 0.22, 2));
      ctr.push([x, FOOT - 60 - f * 110 - crest * (420 - f * 60) + Math.sin(ph * 5 - t * 9 + f * 2) * 26 + (t > 0.62 ? -Math.sin((t - 0.62) * 9) * 140 * crest * (1 - f) : 0)]);
    }
    ribbon(g, ctr, t => 70 + 40 * Math.sin(t * Math.PI), s % 2 ? '#2a1824' : '#3a2434', 7);
    g.save(); g.globalAlpha = 0.4; ribbon(g, ctr.slice(6, 16).map(p => [p[0], p[1] - 16]), () => 10, '#ffffff', 0); g.restore();
  }
  for (let i = 0; i < 9; i++) { const tw = Math.max(0, Math.sin(ph * 6 + i * 1.7)); sparkle(g, 120 + i * 100, FOOT - 300 - Math.sin(i * 1.3) * 160, 36 * tw); }
}
export const hairWave = (opts) => makeCard((g, s) => drawHairWave(g, s), { shadowW: 0.01, res: 1.5, every: true, ...opts });
