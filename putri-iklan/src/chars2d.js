// Flat 2D characters drawn on canvas cards that stand inside the 3D world (same card system as "Redline").
// A card faces the camera (yaw only), takes the scene's light tint and casts one soft contact shadow.
// New for this short: wind (hair streams, open shirt flaps), kain pelikat, plastic bags, light bulbs, money eyes.
import * as THREE from 'three';

export const INK = '#2b2026';
const HEAD = '#f8f4ee';
export const W = 1000, H = 1100, PX = 500;           // canvas px, px per metre (card = 2.0 m x 2.2 m)
export const FOOT = 1080;                             // canvas y of the feet

// ---------- low-level drawing ----------
export function line(g, pts, w = 22, c = INK) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke();
}
export function blob(g, x, y, rx, ry, fill, ow = 10, rot = 0) {
  g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.stroke(); }
}
export function rrect(g, x, y, w, h, r, fill, ow = 10) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.stroke(); }
}
const pol = (x, y, len, a) => [x + Math.sin(a) * len, y + Math.cos(a) * len];   // angle 0 = straight down, + = towards screen right
const mix = (a, b, k) => a + (b - a) * k;
function poly(g, pts, fill, ow = 10) {
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
}
// ribbon along a centre line (list of [x,y]) with width w(s) — hair strands, empty bags, shirt flaps
function ribbon(g, ctr, wf, fill, ow = 9) {
  const L = [], R = [];
  for (let i = 0; i < ctr.length; i++) {
    const a = ctr[Math.max(0, i - 1)], b = ctr[Math.min(ctr.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
    const w = wf(i / (ctr.length - 1)) / 2; L.push([ctr[i][0] + nx * w, ctr[i][1] + ny * w]); R.push([ctr[i][0] - nx * w, ctr[i][1] - ny * w]);
  }
  poly(g, [...L, ...R.reverse()], fill, ow);
}

// patterns (cached)
const _pat = {};
function pattern(g, kind, a, b) {
  const key = kind + a + b; if (_pat[key]) return g.createPattern(_pat[key], 'repeat');
  const c = document.createElement('canvas'); c.width = c.height = 96; const p = c.getContext('2d');
  if (kind === 'plaid') {                                // kain pelikat: checks + thin pinstripes
    p.fillStyle = a; p.fillRect(0, 0, 96, 96);
    p.fillStyle = b; p.globalAlpha = 0.55; p.fillRect(0, 30, 96, 34); p.fillRect(30, 0, 34, 96); p.globalAlpha = 1;
    p.fillStyle = 'rgba(255,255,255,.35)'; p.fillRect(0, 46, 96, 3); p.fillRect(46, 0, 3, 96);
    p.fillStyle = 'rgba(0,0,0,.18)'; p.fillRect(0, 12, 96, 4); p.fillRect(12, 0, 4, 96);
  } else if (kind === 'batik') {                         // loose batik flowers
    p.fillStyle = a; p.fillRect(0, 0, 96, 96);
    for (const [x, y, r] of [[24, 24, 15], [72, 70, 15], [72, 18, 7], [20, 74, 7]]) {
      p.fillStyle = b; for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; p.beginPath(); p.ellipse(x + Math.cos(an) * r * 0.75, y + Math.sin(an) * r * 0.75, r * 0.5, r * 0.32, an, 0, 7); p.fill(); }
      p.fillStyle = '#ffd34d'; p.beginPath(); p.arc(x, y, r * 0.32, 0, 7); p.fill();
    }
    p.strokeStyle = b; p.lineWidth = 3; p.beginPath(); p.moveTo(40, 40); p.quadraticCurveTo(60, 30, 66, 54); p.stroke();
  } else if (kind === 'dots') { p.fillStyle = a; p.fillRect(0, 0, 96, 96); p.fillStyle = b; for (const [x, y] of [[20, 20], [68, 44], [36, 76]]) { p.beginPath(); p.arc(x, y, 8, 0, 7); p.fill(); } }
  _pat[key] = c; return g.createPattern(c, 'repeat');
}

// ---------- faces ----------
// expr: neutral | happy | bliss | smug | shock | worried | sad | angry | determined | blink | squint | blast | money | idea
function face(g, cx, cy, r, o) {
  const fx = (o.facing || 0) * r * 0.28;
  const ex = r * 0.3, ey = -r * 0.02, ew = r * 0.105, eh = r * 0.17;
  const e = o.expr || 'neutral';
  const L = cx + fx - ex, R = cx + fx + ex, Y = cy + ey;
  // eyes
  if (e === 'love') {
    for (const x of [L, R]) { const s2 = r * 0.2 * (1 + 0.15 * Math.sin((o.ph || 0) * 20)); g.save(); g.translate(x, Y); g.beginPath(); g.moveTo(0, s2 * 0.9); g.bezierCurveTo(-s2 * 1.6, -s2 * 0.2, -s2 * 0.6, -s2 * 1.3, 0, -s2 * 0.45); g.bezierCurveTo(s2 * 0.6, -s2 * 1.3, s2 * 1.6, -s2 * 0.2, 0, s2 * 0.9); g.fillStyle = '#ff3a5a'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.restore(); }
  } else if (e === 'shock' || e === 'idea') {
    const big = e === 'idea' ? 0.24 : 0.2;
    for (const x of [L, R]) { blob(g, x, Y, r * big, r * big, '#fff', 7); blob(g, x + (o.look || 0) * r * 0.05, Y, r * 0.065, r * 0.065, INK, 0); if (e === 'idea') blob(g, x + r * 0.05, Y - r * 0.06, r * 0.035, r * 0.035, '#fff', 0); }
  } else if (e === 'money') {
    for (const x of [L, R]) { blob(g, x, Y, r * 0.22, r * 0.22, '#ffe066', 7); g.fillStyle = '#2f8a3a'; g.font = `900 ${Math.round(r * 0.22)}px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RM', x, Y + 2); }
  } else if (e === 'blink' || e === 'bliss' || e === 'happy-closed') {
    for (const x of [L, R]) line(g, [[x - ew, Y + 4], [x, Y - 8], [x + ew, Y + 4]], 9);
  } else if (e === 'blast') {
    for (const [x, s] of [[L, 1], [R, -1]]) line(g, [[x - s * ew * 1.2, Y - 12], [x + s * ew * 0.8, Y], [x - s * ew * 1.2, Y + 12]], 9);
  } else {
    const lidded = e === 'smug' || e === 'squint' || e === 'sad' || e === 'angry' || e === 'determined';
    const lid = e === 'squint' ? 0.15 : e === 'sad' ? 0.0 : e === 'angry' || e === 'determined' ? -0.05 : -0.15;
    for (const x of [L, R]) {
      if (lidded) { g.save(); g.beginPath(); g.rect(x - ew - 10, Y + lid * eh * 2, ew * 2 + 20, eh * 2); g.clip(); }
      blob(g, x + (o.look || 0) * r * 0.05, Y + (e === 'sad' ? 6 : 0), ew, eh, INK, 0);
      if (lidded) { g.restore(); line(g, [[x - ew - 6, Y + lid * eh * 2], [x + ew + 6, Y + lid * eh * 2]], 8); }
    }
  }
  // brows
  const by = Y - r * 0.34;
  {
    const bc = o.browColor || INK, bw = o.bushyBrows ? 16 : 11;
    const ang = { love: -0.3, neutral: 0, happy: -0.1, bliss: -0.15, smug: 0.2, shock: -0.3, idea: -0.35, worried: -0.45, sad: -0.5, angry: 0.5, determined: 0.38, money: -0.2, blast: 0.1, squint: 0.35 }[e] ?? 0;
    for (const [x, s] of [[L, -1], [R, 1]]) {
      const a = ang * s;
      const lift = e === 'shock' || e === 'idea' ? -r * 0.12 : 0;
      const dx = Math.cos(a) * r * 0.16, dy = Math.sin(a) * r * 0.16;
      line(g, [[x - dx, by + lift + dy], [x + dx, by + lift - dy]], bw, bc);
    }
  }
  // mouth
  const mx = cx + fx, my = cy + r * 0.42;
  if (o.moustache) {                                  // neat pak-cik moustache
    g.beginPath(); g.moveTo(mx - r * 0.3, my - r * 0.02); g.quadraticCurveTo(mx - r * 0.15, my - r * 0.2, mx, my - r * 0.1); g.quadraticCurveTo(mx + r * 0.15, my - r * 0.2, mx + r * 0.3, my - r * 0.02);
    g.quadraticCurveTo(mx + r * 0.12, my - r * 0.04, mx, my - r * 0.02); g.quadraticCurveTo(mx - r * 0.12, my - r * 0.04, mx - r * 0.3, my - r * 0.02);
    g.fillStyle = o.moustacheColor || '#2a201c'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  const mo = o.mouth ?? 0;                            // 0 closed .. 1 wide open (talking / shock)
  const yb = my + (o.moustache ? r * 0.06 : 0);
  if (e === 'blast') { blob(g, mx, yb, r * (0.3 + 0.05 * Math.sin((o.ph || 0) * 40)), r * 0.2, '#3a1418', 7); rrect(g, mx - r * 0.2, yb - r * 0.18, r * 0.4, r * 0.08, 6, '#fff', 0); }
  else if (e === 'shock' || e === 'idea' || mo > 0.15) blob(g, mx, yb + r * 0.05, r * (0.1 + 0.05 * mo), r * (0.06 + 0.12 * Math.max(mo, e === 'shock' ? 0.8 : e === 'idea' ? 0.5 : 0)), '#3a1418', 6);
  else if (e === 'happy' || e === 'bliss' || e === 'money' || e === 'proud' || e === 'love') {
    g.beginPath(); g.arc(mx, yb - r * 0.08, r * 0.24, 0.12 * Math.PI, 0.88 * Math.PI); g.closePath();
    g.fillStyle = '#3a1418'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(mx - r * 0.25, yb - r * 0.08, r * 0.5, r * 0.07); g.restore();
  }
  else if (e === 'sad' || e === 'angry') { g.beginPath(); g.arc(mx, yb + r * 0.16, r * 0.18, 1.2 * Math.PI, 1.8 * Math.PI); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
  else if (e === 'worried') line(g, [[mx - r * 0.18, yb + 6], [mx - r * 0.06, yb - 2], [mx + r * 0.06, yb + 6], [mx + r * 0.18, yb - 2]], 8);
  else if (e === 'smug' || e === 'determined') line(g, [[mx - r * 0.15, yb + 2], [mx + r * 0.14, yb - 8]], 9);
  else line(g, [[mx - r * 0.13, yb], [mx + r * 0.13, yb]], 8);
  if (o.sweat) {
    const sx = cx + r * 0.78, sy = cy - r * 0.35 + (o.sweat - 1) * r * 0.25;
    g.beginPath(); g.moveTo(sx, sy - 26); g.quadraticCurveTo(sx + 17, sy + 6, sx, sy + 12); g.quadraticCurveTo(sx - 17, sy + 6, sx, sy - 26);
    g.fillStyle = '#8fd3ff'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  if (o.blush) { g.globalAlpha = 0.35 * o.blush; blob(g, L - r * 0.08, Y + r * 0.28, r * 0.13, r * 0.07, '#ff6b6b', 0); blob(g, R + r * 0.08, Y + r * 0.28, r * 0.13, r * 0.07, '#ff6b6b', 0); g.globalAlpha = 1; }
}

// ---------- hair ----------
// wind w (0..1) blowing towards windDir (+1 = screen right), ph = time for the flutter
function hairBack(g, cx, cy, r, spec, o) {
  if (spec.hair !== 'long') return;
  const w = o.wind || 0, d = o.windDir || 1, ph = o.ph || 0, col = spec.hairColor || '#3a2418';
  const n = 6;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1), ctr = [];
    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      const HL = spec.hairLen || 1;
      const rest = [cx + (f - 0.5) * r * 1.7 + (f - 0.5) * s * r * 0.4 + Math.sin(ph * 4 - s * 3 + f * 2) * r * 0.05 * s * (HL - 1), cy - r * 0.45 + s * r * 1.75 * HL];
      const blown = [cx - d * r * 0.3 + d * s * r * (2.2 + 0.4 * f) * HL, cy - r * 0.75 + f * r * 1.15 + Math.sin(ph * 15 - s * 7 + f * 3) * r * 0.16 * s * HL];
      ctr.push([mix(rest[0], blown[0], w), mix(rest[1], blown[1], w)]);
    }
    ribbon(g, ctr, s => r * 0.42 * (1 - 0.65 * s), col, 9);
    if (spec.gloss) { g.save(); g.globalAlpha = 0.55; g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); ctr.slice(2, 8).forEach((p, i) => i ? g.lineTo(p[0] + r * 0.05, p[1]) : g.moveTo(p[0] + r * 0.05, p[1])); g.stroke(); g.restore(); }
  }
}
function hairFront(g, cx, cy, r, spec, o) {
  const w = o.wind || 0, d = o.windDir || 1, ph = o.ph || 0, col = spec.hairColor || '#2e2420';
  const top = () => { g.beginPath(); g.arc(cx, cy, r * 1.02, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(cx + r * 0.3, cy - r * 0.62, cx - r * 0.2, cy - r * 0.56); g.closePath(); };
  if (spec.hair === 'combover' || spec.hair === 'long' || spec.hair === 'short') {
    top(); g.fillStyle = col; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
    if (spec.hair === 'combover') {                   // the long comb-over strand: lies flat, lifts and streams in the wind
      const ctr = [];
      for (let i = 0; i <= 12; i++) {
        const s = i / 12, a = Math.PI * (1.08 + 0.78 * s);
        const rest = [cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 1.04];
        const root = [cx - d * r * 0.35, cy - r * 0.95];
        const blown = [root[0] + d * s * r * 2.1, root[1] - r * 0.35 * Math.sin(s * 2.2) + Math.sin(ph * 18 - s * 8) * r * 0.2 * s];
        ctr.push([mix(rest[0], blown[0], w), mix(rest[1], blown[1], w)]);
      }
      ribbon(g, ctr, s => r * (0.2 - 0.12 * s), col, 8);
    }
  }
  if (spec.hat === 'cap') { g.beginPath(); g.arc(cx, cy - r * 0.15, r * 1.0, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fillStyle = spec.capColor || '#2f6fd0'; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); blob(g, cx + (o.facing || 0) * r * 0.6 + r * 0.4, cy - r * 0.55, r * 0.6, r * 0.12, spec.capColor || '#2f6fd0', 9); }
  if (spec.hat === 'helmet' && !o.noHelmet) {                    // open-face helmet, visor flipped up (face stays readable)
    const col = spec.helmetColor || '#d9322b', fx = (o.facing || 0) * r * 0.22;
    g.save(); g.beginPath(); g.arc(cx, cy - r * 0.04, r * 1.13, 0, 7); g.ellipse(cx + fx, cy + r * 0.2, r * 0.74, r * 0.7, 0, 0, 7);
    g.fillStyle = col; g.fill('evenodd'); g.clip('evenodd');
    g.fillStyle = 'rgba(30,10,40,.22)'; g.beginPath(); g.arc(cx + r * 0.5, cy + r * 0.3, r * 1.05, 0, 7); g.fill();             // shadow side
    g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.16; g.beginPath(); g.arc(cx, cy - r * 0.04, r * 1.0, Math.PI * 1.12, Math.PI * 1.62); g.stroke();   // racing stripe
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy - r * 0.04, r * 0.96, Math.PI * 1.25, Math.PI * 1.45); g.stroke();
    g.restore();
    g.lineWidth = 14; g.strokeStyle = INK; g.beginPath(); g.arc(cx, cy - r * 0.04, r * 1.13, 0, 7); g.stroke();
    g.lineWidth = 10; g.beginPath(); g.ellipse(cx + fx, cy + r * 0.2, r * 0.74, r * 0.7, 0, 0, 7); g.stroke();
    if (o.visorDown) {                                // tinted visor down over the eyes
      g.save(); g.beginPath(); g.ellipse(cx + fx, cy + r * 0.2, r * 0.74, r * 0.7, 0, 0, 7); g.clip();
      rrect(g, cx + fx - r * 0.8, cy - r * 0.55, r * 1.6, r * 0.75, 20, 'rgba(25,30,45,.9)', 0);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(cx + fx - r * 0.3, cy - r * 0.35, r * 0.25, r * 0.06, -0.2, 0, 7); g.fill();
      g.restore();
    } else rrect(g, cx + fx - r * 0.78, cy - r * 0.72, r * 1.56, r * 0.26, 16, 'rgba(40,48,70,.85)', 9);   // visor up
  }
  if (spec.hat === 'tiara') {
    const ty0 = cy - r * 0.92; g.beginPath(); g.moveTo(cx - r * 0.55, ty0 + r * 0.08); for (let k = 0; k <= 4; k++) { const x = cx - r * 0.55 + k * r * 0.275; g.lineTo(x, ty0 - (k % 2 ? r * 0.12 : r * 0.3)); g.lineTo(x + r * 0.137, ty0); } g.lineTo(cx + r * 0.55, ty0 + r * 0.08); g.closePath();
    g.fillStyle = '#ffd24a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); for (const [dx, c] of [[-0.27, '#ff5a8a'], [0, '#5fd8ff'], [0.27, '#ff5a8a']]) blob(g, cx + dx * r, ty0 - r * 0.06, r * 0.06, r * 0.06, c, 4);
  }
  if (spec.hat === 'safari') {
    const hc = spec.hatColor || '#c9a86a', by = cy - r * 0.62;
    blob(g, cx, by, r * 1.42, r * 0.26, hc, 12);
    g.beginPath(); g.moveTo(cx - r * 0.82, by); g.bezierCurveTo(cx - r * 0.8, cy - r * 1.55, cx + r * 0.8, cy - r * 1.55, cx + r * 0.82, by); g.closePath(); g.fillStyle = hc; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip(); g.fillStyle = '#6b4a2a'; g.fillRect(cx - r, by - r * 0.26, r * 2, r * 0.2); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(cx + r * 0.15, by - r, r, r); g.restore();
    g.beginPath(); g.moveTo(cx - r * 0.82, by); g.bezierCurveTo(cx - r * 0.8, cy - r * 1.55, cx + r * 0.8, cy - r * 1.55, cx + r * 0.82, by); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  }
  if (spec.hat === 'songkok') { rrect(g, cx - r * 0.8, cy - r * 1.2, r * 1.6, r * 0.62, [14, 14, 4, 4], '#1d1a20', 10); line(g, [[cx - r * 0.66, cy - r * 1.06], [cx + r * 0.66, cy - r * 1.06]], 4, 'rgba(255,255,255,.18)'); }
}

// ---------- props ----------
// plastic bag held by its handles at (x, y). fill 0 = empty flag trailing in the wind, 1 = puffed with air.
export function drawBag(g, x, y, o = {}) {
  const fill = o.fill ?? 0, ph = o.ph || 0, d = o.windDir || 1, sc = o.size || 1, col = o.color || 'rgba(238,244,250,.93)';
  g.save(); g.translate(x, y); g.scale(sc, sc);
  if (fill < 0.5) {                                   // empty: a flapping flag of plastic from the hand
    const w = o.wind ?? 1, ctr = [];
    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      const hang = [s * 10, s * 190], fly = [d * s * 200, -10 + Math.sin(ph * 22 - s * 7) * 26 * s];
      ctr.push([mix(hang[0], fly[0], w), mix(hang[1], fly[1], w) + Math.sin(ph * 9 - s * 4) * 10 * s * (1 - w)]);
    }
    ribbon(g, ctr, s => 30 + 120 * Math.sin(s * 2.2) * (1 - 0.3 * s), col, 8);
    g.globalAlpha = 0.5; for (let k = 1; k < 4; k++) { const c = ctr[k * 2 + 2]; line(g, [[c[0] - 20, c[1] - 30], [c[0] + 14, c[1] + 26]], 4, '#9fb2c4'); } g.globalAlpha = 1;
    line(g, [[-8, 8], [0, -10], [10, 8]], 9);         // handles in the fist
  } else {                                            // puffed: round body, knotted ears on top
    const k = (fill - 0.5) * 2, wob = Math.sin(ph * 12) * 0.03 * (o.wobble || 0);
    const rx = mix(60, 96, k) * (1 + wob), ry = mix(70, 88, k) * (1 - wob), by = 30 + ry;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, 18); g.quadraticCurveTo(s * 40, -24, s * 34, 26); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = col; g.stroke(); }
    g.beginPath(); g.moveTo(-26, 30); g.bezierCurveTo(-rx * 1.1, by - ry * 0.9, -rx * 1.05, by + ry, 0, by + ry); g.bezierCurveTo(rx * 1.05, by + ry, rx * 1.1, by - ry * 0.9, 26, 30); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.save(); g.clip();
    g.fillStyle = 'rgba(120,160,200,.22)'; g.beginPath(); g.ellipse(rx * 0.4, by + ry * 0.35, rx * 0.8, ry * 0.75, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-rx * 0.4, by - ry * 0.35, rx * 0.22, ry * 0.14, -0.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(140,165,190,.55)'; g.lineWidth = 4; for (const s of [-0.5, 0.1, 0.55]) { g.beginPath(); g.moveTo(rx * s, by - ry * 0.6); g.quadraticCurveTo(rx * (s + 0.15), by, rx * s, by + ry * 0.7); g.stroke(); }
    if (o.label) { g.fillStyle = '#d63a2f'; g.beginPath(); g.arc(0, by + ry * 0.15, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 22px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.label, 0, by + ry * 0.17); }
    g.restore();
    blob(g, 0, 26, 14, 10, col, 7);                     // knot
  }
  g.restore();
}
function prop(g, kind, h, o, side) {
  const [x, y] = h, ph = o.ph || 0;
  if (kind === 'cup') {                               // teh tarik mug with steam
    rrect(g, x - 26, y - 46, 52, 58, [4, 4, 14, 14], '#f4f1ea', 8); g.beginPath(); g.arc(x + 30, y - 18, 16, -1.3, 1.3); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    blob(g, x, y - 44, 22, 6, '#c98a4b', 5);
    if (!o.noSteam) for (const dx of [-10, 10]) line(g, [[x + dx, y - 60], [x + dx + 8 * Math.sin(ph * 4 + dx), y - 80], [x + dx, y - 100]], 5, 'rgba(255,255,255,.8)');
  } else if (kind === 'bag') drawBag(g, x, y, { ph, windDir: o.windDir, ...(o.bag || {}) });
  else if (kind === 'bagL') drawBag(g, x, y, { ph, windDir: o.windDir, ...(o.bagL || {}) });
  else if (kind === 'hammer') {
    const a = o.hammerA ?? -0.6; g.save(); g.translate(x, y); g.rotate(a);
    line(g, [[0, 30], [0, -150]], 20, INK); line(g, [[0, 30], [0, -150]], 11, '#b07a42');
    rrect(g, -50, -190, 100, 46, 8, '#7d848e', 9); g.restore();
  } else if (kind === 'money') {                     // red RM10 note
    g.save(); g.translate(x, y - 10); g.rotate(o.moneyA ?? -0.3); rrect(g, -58, -32, 116, 64, 6, '#e05a5a', 7); rrect(g, -46, -22, 92, 44, 4, null, 4);
    g.fillStyle = '#fff'; g.font = '900 34px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 0, 2); g.restore();
  } else if (kind === 'coin') { blob(g, x, y - 18, 22, 22, '#ffd34d', 7); line(g, [[x - 8, y - 18], [x + 8, y - 18]], 4, '#b8860b'); }
  else if (kind === 'thumb') { blob(g, x, y - 8, 26, 22, INK, 0); line(g, [[x + 4, y - 20], [x + 6, y - 62]], 18); }
  else if (kind === 'fist') blob(g, x, y, 30, 30, INK, 0);
  else if (kind === 'bottle') { rrect(g, x - 34, y - 150, 68, 150, 24, '#ff7ab0', 7); rrect(g, x - 16, y - 186, 32, 40, 8, '#ffd24a', 6); rrect(g, x - 26, y - 110, 52, 56, 10, '#ffffff', 0); g.fillStyle = '#d8327a'; g.font = '900 22px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KILAU', x, y - 82); g.save(); g.globalAlpha = 0.6; line(g, [[x - 20, y - 140], [x - 20, y - 20]], 8, '#fff'); g.restore(); }
  else if (kind === 'heart') { const s2 = 46; g.save(); g.translate(x, y - 30); g.beginPath(); g.moveTo(0, s2 * 0.9); g.bezierCurveTo(-s2 * 1.6, -s2 * 0.2, -s2 * 0.6, -s2 * 1.3, 0, -s2 * 0.45); g.bezierCurveTo(s2 * 0.6, -s2 * 1.3, s2 * 1.6, -s2 * 0.2, 0, s2 * 0.9); g.fillStyle = '#ff3a5a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore(); }
  else if (kind === 'finger') line(g, [[x, y - 10], [x + 6, y - 62]], 13);
  else if (kind === 'torch') {                       // flashlight with an optional beam along torchA
    const a = o.torchA ?? -1.4; g.save(); g.translate(x, y); g.rotate(a);
    if (o.beam) { const gr = g.createLinearGradient(40, 0, 520, 0); gr.addColorStop(0, 'rgba(255,245,190,.75)'); gr.addColorStop(1, 'rgba(255,245,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(44, -16); g.lineTo(520, -120); g.lineTo(520, 120); g.lineTo(44, 16); g.closePath(); g.fill(); }
    rrect(g, -30, -16, 70, 32, 8, '#3a3f46', 7); rrect(g, 36, -22, 16, 44, 5, '#c9ced6', 6); blob(g, 50, 0, 5, 16, '#fff6c0', 0); g.restore();
  } else if (kind === 'oar') {
    const a = o.oarA ?? 0.6; g.save(); g.translate(x, y); g.rotate(a);
    line(g, [[0, -160], [0, 300]], 22, INK); line(g, [[0, -160], [0, 300]], 12, '#a8763e'); rrect(g, -30, 280, 60, 150, 26, '#a8763e', 9); g.restore();
  } else if (kind === 'map') {                       // parchment sheet held open in front of the chest
    const ow = o.mapW ?? 1; g.save(); g.translate(x - 120 * ow, y - 120); g.rotate(o.mapA || 0);
    rrect(g, -110 * ow, -10, 240 * ow, 170, 6, '#e8d8a8', 9);
    g.strokeStyle = 'rgba(120,80,30,.6)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-110 * ow + 60 * ow + i * 45 * ow, 60 + (i % 2) * 30, 30 * ow, 18, i, 0, 7); g.stroke(); }
    if (o.mapDot) { blob(g, 30 * ow, 90, 12, 12, '#e0302a', 4); }
    blob(g, -110 * ow, 75, 14, 88, '#d9c48c', 8); blob(g, 130 * ow, 75, 14, 88, '#d9c48c', 8); g.restore();
  }
  else if (kind === 'wrench') { g.save(); g.translate(x, y); g.rotate(o.hammerA ?? -0.4); line(g, [[0, 20], [0, -120]], 18, '#8d949e'); blob(g, 0, -130, 30, 26, '#8d949e', 8); blob(g, 0, -146, 12, 14, '#fff0', 0); g.restore(); }
}
function bulb(g, x, y, s, ph = 0) {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.globalAlpha = 0.35 + 0.15 * Math.sin(ph * 20); blob(g, 0, -10, 120, 120, '#fff6a0', 0); g.globalAlpha = 1;
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.3; line(g, [[Math.cos(a) * 95, -10 + Math.sin(a) * 95], [Math.cos(a) * 130, -10 + Math.sin(a) * 130]], 10, '#ffd23a'); }
  blob(g, 0, -10, 66, 66, '#ffe866', 10);
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(-24, -34, 14, 22, -0.5, 0, 7); g.fill();
  line(g, [[-14, 10], [-6, -14], [6, 10], [14, -14]], 6, '#c99a1a');
  rrect(g, -30, 52, 60, 44, 8, '#9aa1ab', 8); line(g, [[-30, 66], [30, 66]], 5); line(g, [[-30, 80], [30, 80]], 5);
  g.restore();
}

// ---------- humans ----------
// spec: { shirt, shirtPat, singlet, sarong:[a,b] | skirt | pants, hair, hairColor, hat, moustache, slippers }
export function drawHuman(g, spec, p = {}) {
  const o = { facing: 0, lean: 0, bob: 0, armL: [-0.2, 0.22], armR: [0.2, -0.22], legL: [-0.06, 0], legR: [0.06, 0], scale: 1, ...p };
  g.save();
  g.translate(W / 2 + (o.dx || 0), FOOT + (o.dy || 0)); g.rotate(o.lean); g.scale(o.scale * (o.squashX || 1), o.scale * (o.squashY || 1)); g.translate(-W / 2, -FOOT);
  const cx = W / 2, hipY = FOOT - 300 + o.bob + (o.sit || 0);
  const w = o.wind || 0, wd = o.windDir || 1, ph = o.ph || 0;
  // legs (+ feet)
  const legPts = [];
  for (const [s, L] of [[-1, o.legL], [1, o.legR]]) {
    const hx = cx + s * 38, k = pol(hx, hipY, 150, L[0]), e = pol(k[0], k[1], 150, L[0] + L[1]);
    line(g, [[hx, hipY], k, e], 27);
    const ff = (o.facing || 0) >= 0 ? 1 : -1;
    blob(g, e[0] + ff * 16, e[1] - 2, 32, 12, spec.slippers || '#2a2a2e', 7);
    const fr = spec.pants ? 0.86 : spec.sarong || spec.skirt ? 0.62 : 0;
    legPts.push([[hx, hipY], k, [mix(k[0], e[0], fr), mix(k[1], e[1], fr)]]);
  }
  // kain pelikat / long skirt: union of a hip block and a thick stroke along each leg
  const lower = spec.sarong ? pattern(g, 'plaid', spec.sarong[0], spec.sarong[1]) : spec.skirt || spec.shorts || spec.pants;
  if (lower) {
    const pass = (col, wid, ow) => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const pts of legPts) { g.beginPath(); g.moveTo(...pts[0]); g.lineTo(...pts[1]); if (!spec.shorts) g.lineTo(...pts[2]); g.lineWidth = wid + ow; g.strokeStyle = col; g.stroke(); }
      g.beginPath(); g.roundRect(cx - 100 - ow / 2, hipY - 70 - ow / 2, 200 + ow, 110 + ow, 40); g.fillStyle = col; g.fill();
    };
    const lw = spec.shorts ? 96 : spec.pants ? 74 : 118; pass(INK, lw, 18); pass(lower, lw, 0);
    if (spec.pants) for (const pts of legPts) { g.save(); g.globalAlpha = 0.18; line(g, [pts[1], pts[2]], 30, '#000'); g.restore(); }
    if (spec.sarong) { g.save(); g.globalAlpha = 0.25; line(g, [[cx - 60, hipY - 50], [cx + 40, hipY - 46]], 10, '#000'); g.restore(); }   // the rolled waist knot
  }
  // torso (bean) + open shirt that flaps in the wind
  const tw = 200, th = 270, tx = cx - tw / 2, ty = hipY - th + 30;
  const shirtFill = spec.shirtPat ? pattern(g, spec.shirtPat, spec.shirt, spec.shirt2 || '#ffffff') : spec.shirt;
  if (spec.singlet && w > 0.02) {                     // shirt tail streaming out behind on the downwind side
    const ctrA = [], ctrB = [];
    for (let i = 0; i <= 10; i++) {
      const s = i / 10, y0 = ty + 70 + s * (th - 80);
      const out = wd * (40 + 150 * w * (0.4 + 0.6 * s)) + wd * Math.sin(ph * 20 - s * 5) * 26 * w;
      ctrA.push([cx + wd * 40, y0]); ctrB.push([cx + wd * 60 + out, y0 + Math.sin(ph * 16 + s * 3) * 12 * w - 30 * w * s]);
    }
    poly(g, [...ctrA, ...ctrB.reverse()], shirtFill, 11);
  }
  if (o.wings) {                                      // angel wings (bidadari): a feathered silhouette each side
    const wk = o.wings, fl = Math.sin((o.ph || 0) * 6) * 0.1;
    for (const sx of [-1, 1]) { g.save(); g.translate(cx + sx * 70, ty + 70); g.rotate(sx * (-0.15 + fl)); g.scale(sx * wk, wk);
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(90, -150, 230, -190, 330, -150); g.bezierCurveTo(300, -110, 310, -90, 280, -60);
      g.bezierCurveTo(300, -30, 280, 0, 240, 10); g.bezierCurveTo(250, 40, 220, 70, 170, 70); g.bezierCurveTo(170, 100, 120, 120, 80, 100); g.bezierCurveTo(40, 90, 10, 50, 0, 0); g.closePath();
      g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
      g.lineWidth = 5; g.strokeStyle = 'rgba(43,32,38,.45)'; for (const [x0, y0, x1, y1] of [[60, -40, 280, -70], [50, 0, 230, 20], [40, 40, 160, 80]]) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 30, x1, y1); g.stroke(); }
      g.restore(); }
  }
  if (spec.box && !o.noBox) {                        // insulated delivery box on the back
    rrect(g, tx - 70, ty - 70, tw + 140, th + 10, 26, spec.box, 13);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(tx - 66, ty + 40, tw + 132, 22);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(cx + 40, ty - 64, tw * 0.6, th);
    rrect(g, tx - 70, ty - 70, tw + 140, th + 10, 26, null, 13);
  }
  if (spec.backpack) {                              // backpack peeking out on both sides + rolled mat on top
    rrect(g, tx - 34, ty + 30, tw + 68, th - 50, 40, spec.backpack, 12);
    rrect(g, tx - 20, ty - 26, tw + 40, 62, 31, spec.bedroll || '#4f6b3a', 11);
    line(g, [[tx + 30, ty - 20], [tx + 30, ty + 30]], 8, '#3a2a1c'); line(g, [[tx + tw - 30, ty - 20], [tx + tw - 30, ty + 30]], 8, '#3a2a1c');
  }
  const bean = () => { g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); };
  bean(); g.fillStyle = spec.singlet || shirtFill; g.fill();
  g.save(); bean(); g.clip();
  if (spec.singlet) {                                 // open shirt over a white singlet: two front panels
    const gap = 34 + 26 * w;
    g.fillStyle = shirtFill;
    g.beginPath(); g.moveTo(tx - 5, ty); g.lineTo(cx - gap + wd * 10 * w, ty); g.lineTo(cx - gap * 0.7, ty + th); g.lineTo(tx - 5, ty + th); g.fill();
    g.beginPath(); g.moveTo(tx + tw + 5, ty); g.lineTo(cx + gap + wd * 10 * w, ty); g.lineTo(cx + gap * 0.7, ty + th); g.lineTo(tx + tw + 5, ty + th); g.fill();
    line(g, [[cx - gap + wd * 10 * w, ty], [cx - gap * 0.7, ty + th]], 9); line(g, [[cx + gap + wd * 10 * w, ty], [cx + gap * 0.7, ty + th]], 9);
    line(g, [[cx - 46, ty + 6], [cx - gap, ty + 70]], 9); line(g, [[cx + 46, ty + 6], [cx + gap, ty + 70]], 9);    // collar
  }
  const lx = o.lightX ?? -0.6;
  g.fillStyle = 'rgba(35,22,55,0.22)';                // cel shadow + rim
  if (lx < 0) g.fillRect(cx + tw * 0.14, ty, tw, th); else g.fillRect(tx - tw * 0.6, ty, tw * 0.72, th);
  g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 9; g.lineCap = 'round';
  const ex = lx < 0 ? tx + 22 : tx + tw - 22; g.beginPath(); g.moveTo(ex, ty + 70); g.quadraticCurveTo(ex - Math.sign(lx) * 8, ty + th * 0.55, ex, ty + th - 50); g.stroke();
  if (spec.apron) { g.fillStyle = spec.apron; g.fillRect(cx - 70, ty + 110, 140, th); }
  g.restore(); bean(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  if (spec.backpack) for (const sx of [-1, 1]) line(g, [[cx + sx * 62, ty + 8], [cx + sx * 56, ty + 150]], 18, '#5a3e24');
  if (spec.stripe) { g.save(); bean(); g.clip(); g.fillStyle = spec.stripe; g.fillRect(tx, ty + 150, tw, 22); g.fillRect(tx, ty + 190, tw, 10); g.restore(); bean(); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); }
  if (spec.box && !o.noBox) for (const sx of [-1, 1]) line(g, [[cx + sx * 62, ty + 8], [cx + sx * 56, ty + 150]], 18, '#2b2026');
  if (spec.pockets) for (const sx of [-1, 1]) { rrect(g, cx + sx * 52 - 26, ty + 92, 52, 46, 6, 'rgba(0,0,0,.08)', 6); line(g, [[cx + sx * 52 - 26, ty + 106], [cx + sx * 52 + 26, ty + 106]], 6); }
  if (spec.tie) { g.beginPath(); g.moveTo(cx - 16, ty + 22); g.lineTo(cx + 16, ty + 22); g.lineTo(cx + 22, ty + 150); g.lineTo(cx, ty + 178); g.lineTo(cx - 22, ty + 150); g.closePath(); g.fillStyle = spec.tie; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  // arms (from shoulders) + short sleeves
  const shY = ty + 58, hands = [];
  for (const [s, Am] of [[-1, o.armL], [1, o.armR]]) {
    if (s < 0 && o.noFarArm) { hands.push([cx, shY + 120]); continue; }
    const sx = cx + s * 86, k = pol(sx, shY, 125, Am[0]), e = pol(k[0], k[1], 120, Am[0] + Am[1]);
    line(g, [[sx, shY], k, e], 25);
    if (spec.sleeves !== false) { const sl = pol(sx, shY, 62, Am[0]); line(g, [[sx, shY], sl], 64, INK); line(g, [[sx, shY], sl], 46, spec.singlet ? shirtFill : spec.shirt); }
    hands.push(e);
  }
  if (o.prop === 'map') prop(g, 'map', [(hands[0][0] + hands[1][0]) / 2 + 120, (hands[0][1] + hands[1][1]) / 2], o, 1);
  else if (o.prop) prop(g, o.prop, hands[1], o, 1);
  if (o.propL) prop(g, o.propL, hands[0], o, -1);
  for (const hnd of o.noFarArm ? hands.slice(1) : hands) blob(g, hnd[0], hnd[1], 20, 20, INK, 0);
  // head
  const r = 150, hy = ty - r + 34 + (o.headDy || 0);
  g.save(); g.translate(cx, hy); g.rotate(o.tilt || 0); g.translate(-cx, -hy);
  hairBack(g, cx, hy, r, spec, o);
  const sq = o.blastSquash || 0;                      // the wind blast squashes the face sideways
  g.save(); g.translate(cx, hy); g.scale(1 + sq * 0.12, 1 - sq * 0.08); g.translate(-cx, -hy);
  blob(g, cx, hy, r, r, HEAD, 15);
  g.save(); g.beginPath(); g.arc(cx, hy, r - 1, 0, 7); g.clip();
  g.fillStyle = 'rgba(105,95,165,0.17)'; g.beginPath(); g.arc(cx - lx * r * 1.32, hy + r * 0.28, r * 1.06, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 8; g.lineCap = 'round';
  const a0 = lx < 0 ? Math.PI * 0.95 : -Math.PI * 0.05; g.beginPath(); g.arc(cx, hy, r - 14, a0, a0 + Math.PI * 0.35); g.stroke();
  g.restore(); blob(g, cx, hy, r, r, null, 15);
  face(g, cx, hy, r, { ...o, moustache: spec.moustache, bushyBrows: spec.bushyBrows, browColor: spec.browColor });
  if (o.shades) { const lx2 = (o.facing || 0) * r * 0.18, Y2 = hy - r * 0.08; for (const x of [cx - r * 0.33 + lx2, cx + r * 0.33 + lx2]) rrect(g, x - r * 0.26, Y2 - r * 0.15, r * 0.52, r * 0.3, r * 0.1, '#14161c', 7); line(g, [[cx - r * 0.07 + lx2, Y2 - r * 0.05], [cx + r * 0.07 + lx2, Y2 - r * 0.05]], 9); g.save(); g.globalAlpha = 0.7; line(g, [[cx - r * 0.5 + lx2, Y2 - r * 0.06], [cx - r * 0.38 + lx2, Y2 - r * 0.1]], 7, '#fff'); line(g, [[cx + r * 0.16 + lx2, Y2 - r * 0.06], [cx + r * 0.28 + lx2, Y2 - r * 0.1]], 7, '#fff'); g.restore(); }
  g.restore();
  hairFront(g, cx, hy, r, spec, o);
  g.restore();
  if (o.halo) { g.save(); g.globalAlpha = o.halo; g.lineWidth = 20; g.strokeStyle = '#ffe066'; g.shadowColor = '#fff3a0'; g.shadowBlur = 30; g.beginPath(); g.ellipse(cx, hy - r - 60, r * 0.7, r * 0.18, 0, 0, 7); g.stroke(); g.restore(); }
  if (o.bulb) bulb(g, cx + (o.bulbDx || 0), hy - r - 150, o.bulb, ph);
  if (o.bulb2) bulb(g, cx + 190, hy - r - 90, o.bulb2 * 0.8, ph + 1);
  g.restore();
}

// ---------- the card ----------
let _shadowTex = null;
function shadowTex() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); _shadowTex = new THREE.CanvasTexture(c); return _shadowTex;
}
export function makeCard(draw, { shadowW = 0.55, size = 1, res = 1.5, every = false } = {}) {
  const c = document.createElement('canvas'); c.width = W * res; c.height = H * res;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = window.QUALITY?.aniso ?? 4;
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(W / PX, H / PX); geo.translate(0, H / PX / 2 - (H - FOOT) / PX, 0);
  const mesh = new THREE.Mesh(geo, mat); mesh.scale.setScalar(size);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(shadowW * size, shadowW * 0.5 * size, 1);
  const group = new THREE.Group(); group.add(mesh, shadow);
  const card = {
    group, mesh, shadow,
    set(state) { const key = JSON.stringify(state), f = window.__frame | 0, fresh = f - (card._f ?? -9) !== 1; card._f = f; if (key === card._k) return card; if (card._k && !every && !fresh && f % 2) return card; card._k = key; g.setTransform(res, 0, 0, res, 0, 0); g.clearRect(0, 0, W, H); draw(g, JSON.parse(key)); tex.needsUpdate = true; return card; },
    face(camera) { const p = group.getWorldPosition(new THREE.Vector3()); mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - group.rotation.y; return card; },
    tint(rgb) { mat.color.setRGB(...rgb); return card; },
    lift(y) { mesh.position.y = y; shadow.material.opacity = Math.max(0, 1 - y * 2); return card; },
  };
  return card;
}

// ---------- cast (continuity: never change these between shots) ----------
// the man: batik shirt open over a white singlet, kain pelikat, comb-over, moustache, blue slippers
export const ABU = { shirt: '#1f8a8a', shirt2: '#f2a93b', shirtPat: 'batik', singlet: '#fbfbf6', sarong: ['#6b1f2e', '#1f4a7a'], hair: 'combover', hairColor: '#1e1a1c', moustache: true, slippers: '#2f6fd0' };
// the customer: long hair, pink blouse, long denim skirt
export const CUST = { shirt: '#f06fa0', skirt: '#3c5a8c', hair: 'long', hairColor: '#4a2a1a', slippers: '#f4f1ea' };
export const UNCLE = { shirt: '#f3f1ea', shorts: '#6b5a44', hair: 'short', hairColor: '#cfcac2', hat: 'songkok', moustache: true, moustacheColor: '#cfcac2', slippers: '#7a4a24' };
export const KID = { shirt: '#f2c230', shorts: '#2f6fd0', hair: 'short', hat: 'cap', capColor: '#e0452f', slippers: '#e0452f' };
export const AUNTY = { shirt: '#7a5cc8', skirt: '#7a5cc8', hair: 'long', hairColor: '#1e1a1c', slippers: '#2a2a2e' };
export const human = (spec, opts) => makeCard((g, s) => drawHuman(g, spec, s), opts);
export const bagCard = (opts) => makeCard((g, s) => drawBag(g, W / 2, FOOT - 220, { fill: 1, ...s }), { shadowW: 0.4, res: 1, ...opts });

// walk / run cycle helper (side view): phase in cycles
export function walk(ph, facing = 1, k = 1) {
  const s = Math.sin(ph * Math.PI * 2);
  return { facing, legL: [0.42 * s * facing * k, -0.25 * Math.max(0, s) * facing * k], legR: [-0.42 * s * facing * k, -0.25 * Math.max(0, -s) * facing * k],
    armL: [-0.35 * s * facing * k, -0.25 * facing], armR: [0.35 * s * facing * k, -0.25 * facing], bob: -10 * k * Math.abs(Math.cos(ph * Math.PI * 2)) };
}
export function run(ph, facing = 1) {
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return { facing, lean: 0.18 * facing, legL: [0.8 * s * facing, -0.9 * Math.max(0, s) * facing - 0.2 * facing], legR: [-0.8 * s * facing, -0.9 * Math.max(0, -s) * facing - 0.2 * facing],
    armL: [-0.8 * s * facing, -1.2 * facing], armR: [0.8 * s * facing, -1.2 * facing], bob: -26 * Math.abs(c) };
}

// the explorer: safari hat, khaki shirt with pockets, cargo pants, boots, backpack with a bedroll
export const EXPLORER = { shirt: '#c8b07a', pockets: true, pants: '#6b5640', hair: 'short', hairColor: '#2a1e16', hat: 'safari', hatColor: '#b8955a', backpack: '#8a5a32', bedroll: '#4f6b3a', slippers: '#3a2a1c', sleeves: true };

// ---------- motorcycle (from Redline), with a delivery box on the rack ----------
// ---------- motorcycle (side view, facing +x) ----------
export const BIKE = { body: '#d8382c', body2: '#f2f0ea', frame: '#2b2f36', seat: '#22252b' };
function wheel(g, x, y, R, rot, blur, rim = '#c9ced6', disc = true) {
  blob(g, x, y, R, R, '#26272b', 12);                                   // tyre
  blob(g, x, y, R * 0.76, R * 0.76, '#3a3c42', 6);
  if (disc) blob(g, x, y, R * 0.42, R * 0.42, '#b9bec6', 6);
  if (blur > 0.5) { g.globalAlpha = 0.55; blob(g, x, y, R * 0.7, R * 0.7, rim, 0); g.globalAlpha = 1; }
  else for (let i = 0; i < 5; i++) { const a = rot + i * Math.PI * 2 / 5; line(g, [[x + Math.cos(a) * R * 0.18, y + Math.sin(a) * R * 0.18], [x + Math.cos(a + 0.25) * R * 0.74, y + Math.sin(a + 0.25) * R * 0.74]], 12, rim); }
  blob(g, x, y, R * 0.16, R * 0.16, '#5a5f68', 6);
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x, y, R * 0.88, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
}
export function drawBike(g, p = {}) {
  const o = { wheel: 0, blur: 0, shake: 0, bow: 0, smokeHide: 0, ...p }, B = { ...BIKE, ...(o.colors || {}) };
  const R = 150, ry = FOOT - R, rx = 185, fx = 815;
  wheel(g, rx, ry, R, o.lockRear ? 0.4 : o.wheel, o.lockRear ? 0 : o.blur);
  wheel(g, fx, ry, R, o.wheel, o.blur);
  g.save(); g.translate(0, o.shake);
  line(g, [[rx, ry], [410, 875]], 30, B.frame); line(g, [[rx, ry], [410, 875]], 14, '#4a505a');                     // swingarm
  line(g, [[rx + 20, ry - 20], [455, 905]], 8, '#6b5a4a');                                                             // chain
  // exhaust
  line(g, [[520, 900], [470, 960], [300, 950]], 26, '#8a8f98'); line(g, [[520, 900], [470, 960], [300, 950]], 10, '#c4c9d1');
  rrect(g, 130, 880, 230, 70, 30, '#3b3e45', 10); rrect(g, 140, 892, 120, 16, 8, 'rgba(255,255,255,.25)', 0); blob(g, 132, 915, 14, 26, '#16171a', 6);
  // engine block (air-cooled single, cylinder tilted forward)
  g.save(); g.translate(560, 800); g.rotate(0.38); rrect(g, -70, -150, 140, 160, 16, '#9aa1ab', 10);
  for (let i = 0; i < 6; i++) line(g, [[-82, -130 + i * 24], [82, -130 + i * 24]], 9, '#7d848e');
  rrect(g, -70, -150, 140, 160, 16, null, 10); g.restore();
  rrect(g, 380, 800, 230, 140, 40, '#7f868f', 11); blob(g, 470, 880, 40, 40, '#a7aeb8', 8);
  // frame + fork + tank + seat + tail
  line(g, [[690, 610], [430, 870]], 26, B.frame); line(g, [[690, 610], [300, 690]], 22, B.frame);
  line(g, [[700, 560], [fx, ry]], 30, '#b7bdc6'); line(g, [[700, 560], [fx, ry]], 12, '#e8ecf1');
  g.beginPath(); g.moveTo(450, 690); g.quadraticCurveTo(470, 590, 600, 580); g.quadraticCurveTo(700, 580, 715, 630); g.lineTo(690, 720); g.quadraticCurveTo(560, 735, 450, 690); g.closePath();
  g.fillStyle = B.body; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(560, 605, 90, 18, -0.08, 0, 7); g.fill();
  g.fillStyle = B.body2; g.fillRect(440, 655, 300, 22); g.fillStyle = 'rgba(20,10,40,.25)'; g.fillRect(440, 690, 300, 60); g.restore();
  g.beginPath(); g.moveTo(450, 690); g.quadraticCurveTo(470, 590, 600, 580); g.quadraticCurveTo(700, 580, 715, 630); g.lineTo(690, 720); g.quadraticCurveTo(560, 735, 450, 690); g.closePath(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(300, 640); g.lineTo(140, 610); g.lineTo(130, 650); g.lineTo(300, 700); g.closePath(); g.fillStyle = B.body; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();   // tail
  blob(g, 140, 632, 16, 14, '#ff4a3a', 6);                                                                             // tail light
  rrect(g, 270, 640, 200, 52, [26, 30, 10, 10], B.seat, 11);
  // front: fender, headlight, bars, mirror
  g.beginPath(); g.arc(fx, ry, R + 18, Math.PI * 1.15, Math.PI * 1.62); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = B.body; g.stroke();
  blob(g, 760, 600, 44, 48, '#f7f3d8', 10); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(752, 588, 14, 18, 0, 0, 7); g.fill();
  line(g, [[690, 560], [655, 540]], 18, '#2b2f36'); rrect(g, 630, 527, 44, 28, 10, '#1a1b1f', 7);
  line(g, [[680, 548], [655, 470]], 7, '#2b2f36'); blob(g, 652, 462, 24, 14, '#2b2f36', 6);
  if (o.bow) {                                          // dealer's ribbon on the tank
    const bx = 585, by = 585; line(g, [[450, 640], [700, 600]], 18, '#e23b3b');
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + s * 70, by - 70, bx + s * 80, by - 10); g.closePath(); g.fillStyle = '#e23b3b'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); }
    blob(g, bx, by - 4, 18, 16, '#c42b2b', 7);
  }
  if (o.glowEngine) { g.globalAlpha = o.glowEngine; blob(g, 520, 830, 120, 90, '#ff5a1e', 0); g.globalAlpha = 1; }
  g.restore();
}
// bike + seated rider in one card. rider: human spec; o.rider = pose overrides; o.lurch shifts the rider forward
export function drawRider(g, spec, p = {}) {
  const o = { ...p };
  drawBike(g, o);
  if (o.rackBox !== false) { g.save(); g.translate(0, o.shake || 0); rrect(g, 120, 420, 230, 220, 22, o.boxColor || '#f2a93b', 12); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(124, 500, 222, 18); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(250, 424, 96, 212); rrect(g, 120, 420, 230, 220, 22, null, 12); line(g, [[160, 640], [180, 660], [300, 660], [320, 640]], 10); g.restore(); }
  if (!spec) return;
  g.save(); g.translate(o.lurch ? o.lurch * 40 : 0, o.shake || 0);
  const hip = [420, 650]; g.translate(hip[0], hip[1]); g.rotate((o.lurch || 0) * 0.35 + (o.tuck || 0) * 0.25); g.translate(-hip[0], -hip[1]);
  g.translate(hip[0] - W / 2, hip[1] - (FOOT - 300));
  drawHuman(g, spec, { facing: 1, legL: [1.17, -1.8], legR: [1.17, -1.8], armR: [1.25, -0.25], noFarArm: true, lightX: 0.6, noBox: true, ...(o.rider || {}) });
  g.restore();
}

// the rider: orange jacket with a reflective stripe, red open-face helmet, delivery box
export const RIDER = { shirt: '#e8742a', stripe: '#f4f1d0', pants: '#2f3440', hat: 'helmet', helmetColor: '#d9322b', hair: 'short', hairColor: '#1e1a1c', slippers: '#1a1a1e', box: '#f2a93b', sleeves: true };
export const RIDER_HOME = { shirt: '#5a7ab0', pants: '#3a3f4a', hair: 'short', hairColor: '#1e1a1c', slippers: '#e8e4da', sleeves: true };
export const ANGRY = { shirt: '#7a3fa0', pants: '#2a2a2e', hair: 'short', hairColor: '#3a2418', moustache: true, slippers: '#e8e4da' };
export const CUST2 = { shirt: '#3a8a6a', skirt: '#2a3a5a', hair: 'long', hairColor: '#1e1a1c', slippers: '#e8e4da' };
export const rider = (spec, opts) => makeCard((g, s) => drawRider(g, s.noRider ? null : spec, s), { shadowW: 1.1, ...opts });

// ---------- cast for "Putri Iklan" ----------
// the dreamer: blue polka-dot pyjamas, messy hair
export const ABANG = { shirt: '#4a6ab0', shirt2: '#ffffff', shirtPat: 'dots', pants: '#4a6ab0', hair: 'short', hairColor: '#1e1a1c', slippers: '#e8e4da', sleeves: true };
// the dream girl: an elegant white-and-gold gown, a tiara, very long glossy hair (a shampoo-ad parody)
export const PUTRI = { shirt: '#fbf6ee', skirt: '#f6eedc', hair: 'long', hairLen: 1.7, gloss: true, hairColor: '#1a1418', hat: 'tiara', slippers: '#e8c860', sleeves: false };
// the bolster pillow (bantal peluk); face/wig for the final gag
export function drawBolster(g, o = {}) {
  const cx = W / 2, top = FOOT - 760, h = 740, w = 230, ph = o.ph || 0;
  if (o.wig) { for (let k = 0; k < 6; k++) { const f = k / 5, ctr = []; for (let i = 0; i <= 10; i++) { const s = i / 10; ctr.push([cx + (f - 0.5) * 300 + Math.sin(ph * 3 + s * 3 + k) * 10 * s, top + 40 + s * 520]); } ribbon(g, ctr, s => 70 * (1 - 0.6 * s), '#1a1418', 8); } }
  g.save(); g.translate(cx, FOOT); g.rotate(o.tilt || 0); g.translate(-cx, -FOOT);
  rrect(g, cx - w / 2, top, w, h, w / 2, '#f4f1ea', 13);
  g.fillStyle = 'rgba(80,90,140,.12)'; g.fillRect(cx + w * 0.12, top + 40, w * 0.3, h - 80);
  for (const y of [top + 60, top + h - 60]) { line(g, [[cx - w / 2 + 14, y], [cx + w / 2 - 14, y]], 8, '#c8c0b0'); }
  if (o.face) { const fy = top + 160; blob(g, cx - 40, fy, 12, 18, INK, 0); if (o.wink) { g.beginPath(); g.arc(cx + 40, fy + 6, 16, 1.1 * Math.PI, 1.9 * Math.PI); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); } else blob(g, cx + 40, fy, 12, 18, INK, 0); g.beginPath(); g.arc(cx, fy + 40, 30, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 0.4; blob(g, cx - 70, fy + 30, 22, 12, '#ff6b8a', 0); blob(g, cx + 70, fy + 30, 22, 12, '#ff6b8a', 0); g.globalAlpha = 1; }
  if (o.wig) { g.beginPath(); g.arc(cx, top + 70, w * 0.62, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fillStyle = '#1a1418'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
  if (o.label) { rrect(g, cx - 150, top + h * 0.45, 300, 120, 18, '#d8382c', 8); g.fillStyle = '#fff'; g.font = '900 52px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.label, cx, top + h * 0.45 + 62); }
  g.restore();
}
export const bolster = (opts) => makeCard((g, s) => drawBolster(g, s), { shadowW: 0.4, ...opts });
