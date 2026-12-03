// Flat 2D stick-figure characters drawn on canvas cards that stand inside the 3D world.
// A card faces the camera (yaw only), takes the scene's light tint, casts one soft contact shadow and obeys depth of field.
import * as THREE from 'three';

const INK = '#2b2026';
const HEAD = '#f8f4ee';
export const W = 1000, H = 1100, PX = 500;           // canvas px, px per metre (card = 2.0 m x 2.2 m)
const FOOT = 1080;                                    // canvas y of the feet

// ---------- low-level drawing ----------
function line(g, pts, w = 22, c = INK) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke();
}
function blob(g, x, y, rx, ry, fill, ow = 10, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.stroke(); }
}
function rrect(g, x, y, w, h, r, fill, ow = 10) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.lineWidth = ow; g.strokeStyle = INK; g.stroke(); }
}
const pol = (x, y, len, a) => [x + Math.sin(a) * len, y + Math.cos(a) * len];   // angle 0 = straight down, + = towards screen right

// limb with one bend: a = upper angle, b = bend (added to a for the lower part)
function limb(g, x, y, a, b, l1, l2, w = 26) {
  const k = pol(x, y, l1, a), e = pol(k[0], k[1], l2, a + b);
  line(g, [[x, y], k, e], w); return e;
}

// ---------- faces ----------
// expr: neutral | happy | smug | shock | worried | deadpan | confused | proud | blink | squint
function face(g, cx, cy, r, f, o) {
  const fx = (o.facing || 0) * r * 0.28;
  const ex = r * 0.3, ey = -r * 0.02, ew = r * 0.105, eh = r * 0.17;
  const e = o.expr || 'neutral';
  const L = cx + fx - ex, R = cx + fx + ex, Y = cy + ey;
  // eyes
  if (e === 'shock') {
    for (const x of [L, R]) { blob(g, x, Y, r * 0.2, r * 0.2, '#fff', 7); blob(g, x + (o.look || 0) * r * 0.05, Y, r * 0.06, r * 0.06, INK, 0); }
  } else if (e === 'blink' || e === 'happy-closed') {
    for (const x of [L, R]) line(g, [[x - ew, Y + 4], [x, Y + 10], [x + ew, Y + 4]], 9);
  } else {
    const lidded = e === 'smug' || e === 'deadpan' || e === 'squint';
    const lid = e === 'squint' ? 0.15 : e === 'deadpan' ? 0.05 : -0.15;
    for (const x of [L, R]) {
      if (lidded) { g.save(); g.beginPath(); g.rect(x - ew - 10, Y + lid * eh * 2, ew * 2 + 20, eh * 2); g.clip(); }
      blob(g, x + (o.look || 0) * r * 0.05, Y, ew, eh, INK, 0);
      if (lidded) { g.restore(); line(g, [[x - ew - 6, Y + lid * eh * 2], [x + ew + 6, Y + lid * eh * 2]], 8); }
    }
  }
  // brows
  const by = Y - r * 0.34;
  if (!o.noBrows) {
    const bc = o.browColor || INK, bw = o.bushyBrows ? 16 : 10;
    const ang = { neutral: 0, happy: -0.1, smug: 0.2, shock: -0.3, worried: -0.45, deadpan: 0.05, confused: 0, proud: -0.15, blink: 0, squint: 0.35 }[e] ?? 0;
    for (const [x, s] of [[L, -1], [R, 1]]) {
      let a = ang * s; if (e === 'confused') a = s < 0 ? -0.35 : 0.1;
      const lift = e === 'shock' ? -r * 0.1 : (e === 'confused' && s < 0 ? -r * 0.08 : 0);
      const dx = Math.cos(a) * r * 0.16, dy = Math.sin(a) * r * 0.16;
      line(g, [[x - dx, by + lift + dy], [x + dx, by + lift - dy]], bw, bc);
    }
  }
  // mouth
  const mx = cx + fx, my = cy + r * 0.42;
  if (o.moustache) {                                  // bushy walrus moustache: union of lobes, outlined
    const lobes = [[-0.3, 0.02, 0.15], [-0.14, -0.03, 0.16], [0.0, -0.02, 0.15], [0.14, -0.03, 0.16], [0.3, 0.02, 0.15]].map(([x, y, rr]) => [mx + x * r, my + y * r, rr * r]);
    g.fillStyle = INK; for (const [x, y, rr] of lobes) { g.beginPath(); g.arc(x, y, rr + 7, 0, 7); g.fill(); }
    g.fillStyle = o.soot ? '#bdb5aa' : '#ffffff'; for (const [x, y, rr] of lobes) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(170,170,190,.45)'; g.lineWidth = 4; g.lineCap = 'round';
    for (const [x, y, rr] of lobes) { g.beginPath(); g.arc(x - rr * 0.15, y + rr * 0.15, rr * 0.55, 1.15 * Math.PI, 1.6 * Math.PI); g.stroke(); }
  }
  const mo = o.mouth ?? 0;                            // 0 closed .. 1 wide open (talking / shock)
  const yb = o.moustache ? my + r * 0.2 : my;
  if (e === 'shock' || mo > 0.15) blob(g, mx, yb + r * 0.05, r * (0.1 + 0.05 * mo), r * (0.06 + 0.12 * Math.max(mo, e === 'shock' ? 0.8 : 0)), '#3a1418', 6);
  else if (e === 'happy' || e === 'proud') { g.beginPath(); g.arc(mx, yb - r * 0.06, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
  else if (e === 'worried') line(g, [[mx - r * 0.18, yb + 6], [mx - r * 0.06, yb - 2], [mx + r * 0.06, yb + 6], [mx + r * 0.18, yb - 2]], 8);
  else if (e === 'confused') line(g, [[mx - r * 0.14, yb + 8], [mx + r * 0.16, yb - 4]], 8);
  else if (e === 'smug') line(g, [[mx - r * 0.15, yb], [mx + r * 0.12, yb - 8]], 8);
  else if (!o.moustache) line(g, [[mx - r * 0.13, yb], [mx + r * 0.13, yb]], 8);
  // sweat drop
  if (o.sweat) {
    const sx = cx + r * 0.78, sy = cy - r * 0.35 + (o.sweat - 1) * r * 0.25;
    g.beginPath(); g.moveTo(sx, sy - 26); g.quadraticCurveTo(sx + 17, sy + 6, sx, sy + 12); g.quadraticCurveTo(sx - 17, sy + 6, sx, sy - 26);
    g.fillStyle = '#8fd3ff'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
}

// ---------- hats ----------
function hat(g, cx, cy, r, kind, o) {
  const top = cy - r;
  if (kind === 'straw') {
    const by = top + r * 0.22;
    g.save(); g.beginPath(); g.ellipse(cx, by, r * 1.3, r * 0.24, 0, 0, 7); g.fillStyle = '#e2bd66'; g.fill(); g.clip();
    g.fillStyle = '#b98f3e'; g.beginPath(); g.ellipse(cx, by + r * 0.13, r * 1.3, r * 0.16, 0, 0, 7); g.fill();          // underside
    g.fillStyle = 'rgba(120,80,30,.35)'; g.beginPath(); g.ellipse(cx + r * 0.25, by - r * 0.02, r * 0.75, r * 0.13, 0, 0, 7); g.fill();   // crown shadow
    g.strokeStyle = 'rgba(140,100,40,.35)'; g.lineWidth = 3; for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(cx + i * r * 0.11, by - r * 0.3); g.lineTo(cx + i * r * 0.11 + r * 0.06, by + r * 0.3); g.stroke(); }
    g.restore(); g.beginPath(); g.ellipse(cx, by, r * 1.3, r * 0.24, 0, 0, 7); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
    g.save(); g.beginPath(); g.roundRect(cx - r * 0.62, top - r * 0.44, r * 1.24, r * 0.68, [r * 0.42, r * 0.42, 8, 8]); g.fillStyle = '#e9c978'; g.fill(); g.clip();
    g.strokeStyle = 'rgba(150,108,42,.45)'; g.lineWidth = 4; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(cx + i * r * 0.1, top - r * 0.5); g.lineTo(cx + i * r * 0.1, top + r * 0.25); g.stroke(); }
    for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(cx - r * 0.7, top - r * 0.36 + j * r * 0.1); g.lineTo(cx + r * 0.7, top - r * 0.36 + j * r * 0.1); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - r * 0.5, top - r * 0.38, r * 0.18, r * 0.5);
    g.fillStyle = 'rgba(80,50,20,.25)'; g.fillRect(cx + r * 0.22, top - r * 0.44, r * 0.4, r * 0.7);
    g.fillStyle = '#b8322a'; g.fillRect(cx - r * 0.62, top + r * 0.02, r * 1.24, r * 0.15);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(cx - r * 0.62, top + r * 0.03, r * 1.24, r * 0.04);
    g.restore(); rrect(g, cx - r * 0.62, top - r * 0.44, r * 1.24, r * 0.68, [r * 0.42, r * 0.42, 8, 8], null, 12);
  } else if (kind === 'army') {
    g.beginPath(); g.arc(cx, top + r * 0.42, r * 0.98, Math.PI, 0); g.closePath(); g.fillStyle = '#5d6b3a'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    blob(g, cx, top + r * 0.42, r * 1.15, r * 0.12, '#4c5830', 8);
  } else if (kind === 'helmet') {                    // open-face helmet, visor flipped up (face stays readable)
    const col = o.helmetColor || '#d9322b', fx = (o.facing || 0) * r * 0.22;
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
  } else if (kind === 'hair') {
    g.beginPath(); g.arc(cx, cy, r * 1.02, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(cx + r * 0.3, cy - r * 0.7, cx - r * 0.2, cy - r * 0.62); g.closePath();
    g.fillStyle = o.hairColor || '#2e2420'; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  } else if (kind === 'demining') {
    g.beginPath(); g.arc(cx, top + r * 0.5, r * 1.02, Math.PI, 0); g.closePath(); g.fillStyle = '#2f6fd0'; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    rrect(g, cx - r * 0.9, top - r * 0.05, r * 1.8, r * 0.3, 14, 'rgba(190,225,255,.55)', 7);   // visor flipped up
  }
}

// ---------- humans ----------
// spec: { shirt, shirt2, pants?, hat, moustache, boots, vest, prop } ; pose: see defaults below
export function drawHuman(g, spec, p = {}) {
  const o = { facing: 0, lean: 0, bob: 0, armL: [-0.2, 0.22], armR: [0.2, -0.22], legL: [-0.06, 0], legR: [0.06, 0], scale: 1, ...p };
  g.save();
  g.translate(W / 2, FOOT); g.rotate(o.lean); g.scale(o.scale * (o.squashX || 1), o.scale * (o.squashY || 1)); g.translate(-W / 2, -FOOT);
  const cx = W / 2 + (o.dx || 0), hipY = FOOT - 300 + o.bob + (o.sit ? 120 : 0);
  // legs
  for (const [s, L] of [[-1, o.legL], [1, o.legR]]) {
    const hx = cx + s * 38;
    const f = limb(g, hx, hipY, L[0], L[1], 150, 150, 27);
    if (spec.boots) blob(g, f[0] + (o.facing || 0) * 16, f[1] - 4, 34, 18, spec.boots, 8);
  }
  // torso (bean)
  const tw = 200, th = 270, tx = cx - tw / 2, ty = hipY - th + 30;
  rrect(g, tx, ty, tw, th, [90, 90, 70, 70], spec.shirt, 14);
  if (spec.suspenders) { g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); g.clip(); for (const s of [-1, 1]) line(g, [[cx + s * 52, ty - 4], [cx + s * 44, ty + th]], 16, spec.suspenders); g.restore(); rrect(g, tx, ty, tw, th, [90, 90, 70, 70], null, 11); }
  {
    const lx = o.lightX ?? -0.6;
    g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); g.clip();
    g.fillStyle = 'rgba(35,22,55,0.24)';                                   // shadow side (hard cel edge)
    if (lx < 0) g.fillRect(cx + tw * 0.14, ty, tw, th); else g.fillRect(tx - tw * 0.6, ty, tw * 0.72, th);
    g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 9; g.lineCap = 'round';          // rim highlight on the lit edge
    const ex = lx < 0 ? tx + 22 : tx + tw - 22; g.beginPath(); g.moveTo(ex, ty + 70); g.quadraticCurveTo(ex - Math.sign(lx) * 8, ty + th * 0.55, ex, ty + th - 50); g.stroke();
    g.setLineDash([16, 13]); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 5;      // stitches
    g.beginPath(); g.moveTo(cx - 6, ty + 30); g.lineTo(cx - 6, ty + th - 30); g.stroke(); g.setLineDash([]);
    if (spec.pocket) { g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(cx + 18, ty + 62, 48, 44); g.beginPath(); g.moveTo(cx + 18, ty + 76); g.lineTo(cx + 66, ty + 76); g.stroke(); }
    g.restore(); rrect(g, tx, ty, tw, th, [90, 90, 70, 70], null, 14);
  }
  if (spec.tie) { g.beginPath(); g.moveTo(cx - 16, ty + 22); g.lineTo(cx + 16, ty + 22); g.lineTo(cx + 22, ty + 150); g.lineTo(cx, ty + 178); g.lineTo(cx - 22, ty + 150); g.closePath(); g.fillStyle = spec.tie; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  if (spec.vest) { g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); g.clip(); g.fillStyle = spec.vest; g.fillRect(tx, ty + 60, tw, th); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(tx + 20, ty + 90 + i * 55, tw - 40, 26); } g.restore(); rrect(g, tx, ty, tw, th, [90, 90, 70, 70], null, 11); }
  if (spec.belt) { g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); g.clip(); g.fillStyle = spec.belt; g.fillRect(tx, hipY - 22, tw, 26); g.restore(); }
  if (o.soot) { g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, [90, 90, 70, 70]); g.clip(); g.fillStyle = 'rgba(40,36,34,.55)'; for (let i = 0; i < 9; i++) blob(g, tx + 20 + (i * 53) % 180, ty + 30 + (i * 71) % 230, 40, 28, 'rgba(40,36,34,.5)', 0); g.restore(); }
  // arms (from shoulders)
  const shY = ty + 58;
  const hands = [];
  for (const [s, A] of [[-1, o.armL], [1, o.armR]]) {
    if (s < 0 && o.noFarArm) { hands.push([cx, shY + 120]); continue; }
    const sx = cx + s * 86;
    const hnd = limb(g, sx, shY, A[0], A[1], 125, 120, 25);
    hands.push(hnd);
  }
  // props in hands
  if (spec.prop === 'stick' || o.prop === 'stick') { const h = hands[1]; line(g, [[h[0], h[1] - 30], [h[0] + 30 * (o.facing || 0) + 10, FOOT - 4]], 14, '#7a4a24'); }
  if (o.prop === 'shovel') { const h = hands[1]; line(g, [[h[0] - 40, h[1] - 110], [h[0] + 40, h[1] + 160]], 13, '#7a4a24'); g.save(); g.translate(h[0] + 48, h[1] + 175); g.rotate(-0.28); rrect(g, -26, 0, 52, 70, [6, 6, 26, 26], '#8b8f95', 8); g.restore(); }
  if (o.prop === 'detector') { const h = hands[1]; const tip = [h[0] + 230 * (o.detDir || 1), FOOT - 20]; line(g, [h, tip], 12, '#3b3f46'); blob(g, tip[0], tip[1], 62, 16, '#f2c230', 8); }
  if (o.prop === 'mine') { const h = hands[1]; blob(g, h[0], h[1] - 10, 70, 30, '#8a5a2e', 8); blob(g, h[0], h[1] - 24, 34, 12, '#6b4424', 6); }
  if (o.prop === 'keys') { const h = hands[1]; blob(g, h[0], h[1] - 18, 14, 14, null, 6); line(g, [[h[0], h[1] - 4], [h[0] + 8, h[1] + 34]], 8, '#d8b33a'); }
  if (o.prop === 'helmet') { const h = hands[1]; g.save(); g.translate(h[0], h[1] + 40); blob(g, 0, 0, 78, 72, '#d9322b', 11); g.lineWidth = 18; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 60, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); blob(g, 22, 10, 40, 36, 'rgba(40,48,70,.9)', 8); g.restore(); }
  if (o.prop === 'thumb') { const h = hands[1]; blob(g, h[0], h[1] - 8, 26, 22, INK, 0); line(g, [[h[0] + 4, h[1] - 20], [h[0] + 6, h[1] - 62]], 18); }
  if (o.prop === 'finger') { const h = hands[1]; line(g, [[h[0], h[1] - 10], [h[0] + 6, h[1] - 62]], 13); }
  for (const hnd of o.noFarArm ? hands.slice(1) : hands) blob(g, hnd[0], hnd[1], 20, 20, INK, 0);
  // head
  const r = 150, hy = ty - r + 34 + (o.headDy || 0);
  g.save(); g.translate(cx, hy); g.rotate(o.tilt || 0); g.translate(-cx, -hy);
  const grd = g.createRadialGradient(cx - 40, hy - 60, 20, cx, hy, r);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, o.soot ? '#b7aea4' : HEAD);
  blob(g, cx, hy, r, r, HEAD, 15);
  {
    const lx = o.lightX ?? -0.6;
    g.save(); g.beginPath(); g.arc(cx, hy, r - 1, 0, 7); g.clip();
    g.fillStyle = 'rgba(105,95,165,0.17)'; g.beginPath(); g.arc(cx - lx * r * 1.32, hy + r * 0.28, r * 1.06, 0, 7); g.fill();   // terminator crescent
    if (spec.hat) { g.fillStyle = 'rgba(110,125,200,0.30)'; g.beginPath(); g.ellipse(cx + lx * -r * 0.15, hy - r * 0.78, r * 1.25, r * 0.5, 0, 0, 7); g.fill(); }   // hat shadow band (hard edge)
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 8; g.lineCap = 'round';
    const a0 = lx < 0 ? Math.PI * 0.95 : -Math.PI * 0.05; g.beginPath(); g.arc(cx, hy, r - 14, a0, a0 + Math.PI * 0.35); g.stroke();   // rim light
    g.restore(); blob(g, cx, hy, r, r, null, 15);
  }
  if (o.soot) { g.save(); g.beginPath(); g.arc(cx, hy, r - 6, 0, 7); g.clip(); for (let i = 0; i < 5; i++) blob(g, cx - 80 + (i * 67) % 170, hy - 60 + (i * 53) % 140, 40, 26, 'rgba(45,40,38,.28)', 0); g.restore(); }
  face(g, cx, hy, r, null, { ...o, moustache: spec.moustache, bushyBrows: spec.bushyBrows, browColor: spec.browColor });
  if (spec.hat) hat(g, cx, hy, r, spec.hat, o);
  g.restore();
  g.restore();
}

// ---------- goat (side view) ----------
export function drawGoat(g, p = {}) {
  const o = { facing: 1, step: 0, graze: 0, hop: 0, expr: 'neutral', ...p };
  g.save(); g.translate(W / 2, FOOT); g.scale(o.facing, 1); g.translate(-W / 2, -FOOT - o.hop);
  const cx = W / 2, by = FOOT - 230;
  for (const [i, x] of [[0, -95], [1, -60], [2, 60], [3, 95]].map(([i, x]) => [i, x])) {
    const a = Math.sin(o.step * Math.PI * 2 + i * Math.PI) * 0.3;
    const f = limb(g, cx + x, by + 40, a, 0, 175, 0, 20);
    blob(g, f[0], f[1] - 6, 14, 9, INK, 0);
  }
  blob(g, cx, by, 165, 92, '#fbfaf6', 11);                       // body
  line(g, [[cx - 160, by - 40], [cx - 200, by - 70]], 16);       // tail
  const hx = cx + 175, hy = by - 95 + o.graze * 150;
  line(g, [[cx + 120, by - 30], [hx - 20, hy + 20]], 60, INK); line(g, [[cx + 120, by - 30], [hx - 20, hy + 20]], 42, '#fbfaf6');
  blob(g, hx, hy, 82, 74, '#fbfaf6', 10);
  line(g, [[hx - 30, hy - 60], [hx - 80, hy - 120], [hx - 120, hy - 115]], 16, '#a98c60');   // horns
  line(g, [[hx + 5, hy - 64], [hx - 25, hy - 130], [hx - 60, hy - 135]], 16, '#a98c60');
  blob(g, hx - 70, hy - 10, 38, 16, '#fbfaf6', 8, -0.5);         // ear
  g.beginPath(); g.moveTo(hx + 30, hy + 60); g.lineTo(hx + 52, hy + 120); g.lineTo(hx + 66, hy + 60); g.fillStyle = '#ddd8cc'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();   // beard
  if (o.expr === 'shock') { blob(g, hx + 28, hy - 10, 22, 22, '#fff', 6); blob(g, hx + 32, hy - 10, 8, 8, INK, 0); }
  else if (o.expr === 'happy-closed') line(g, [[hx + 14, hy - 8], [hx + 28, hy], [hx + 42, hy - 8]], 8);
  else blob(g, hx + 30, hy - 10, 11, 17, INK, 0);
  line(g, [[hx + 55, hy + 30], [hx + 72, hy + 30]], 7);
  if (o.chew) line(g, [[hx + 70, hy + 34], [hx + 110, hy + 20 + Math.sin(o.chew * 20) * 8]], 7, '#5f9a3a');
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
export function makeCard(draw, { shadowW = 0.55, size = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(W / PX, H / PX); geo.translate(0, H / PX / 2 - (H - FOOT) / PX, 0);
  const mesh = new THREE.Mesh(geo, mat); mesh.scale.setScalar(size);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(shadowW * size, shadowW * 0.5 * size, 1);
  const group = new THREE.Group(); group.add(mesh, shadow);
  const card = {
    group, mesh, shadow,
    set(state) { const key = JSON.stringify(state); if (key === card._k) return card; card._k = key; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); draw(g, state); tex.needsUpdate = true; return card; },
    face(camera) { const p = group.getWorldPosition(new THREE.Vector3()); mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - group.rotation.y; return card; },
    tint(rgb) { mat.color.setRGB(...rgb); return card; },
    lift(y) { mesh.position.y = y; shadow.material.opacity = Math.max(0, 1 - y * 2); return card; },
  };
  return card;
}

// ---------- cast (continuity: never change these between shots) ----------
export const OTTO = { pocket: true, shirt: '#3f8f5c', suspenders: '#7a4a24', hat: 'straw', moustache: true, bushyBrows: true, browColor: '#9b9488', boots: '#5a3a22', belt: null };
export const SOLDIER = { shirt: '#6b7a44', hat: 'army', boots: '#3a3020', belt: '#3f3324' };
export const DEMINER = { shirt: '#3a3f4a', vest: '#2f5fa8', hat: 'demining', boots: '#2a2a2e' };
export const human = (spec, opts) => makeCard((g, s) => drawHuman(g, spec, s), opts);
export const goat = (opts) => makeCard((g, s) => drawGoat(g, s), { shadowW: 0.75, ...opts });

// walk cycle helper (side view): phase in cycles
export function walk(ph, facing = 1) {
  const s = Math.sin(ph * Math.PI * 2);
  return { facing, legL: [0.42 * s * facing, -0.25 * Math.max(0, s) * facing], legR: [-0.42 * s * facing, -0.25 * Math.max(0, -s) * facing],
    armL: [-0.35 * s * facing, -0.25 * facing], armR: [0.35 * s * facing, -0.25 * facing], bob: -10 * Math.abs(Math.cos(ph * Math.PI * 2)) };
}

// ---------- cow (side view) ----------
export function drawCow(g, p = {}) {
  const o = { facing: 1, chew: 0, look: 0, expr: 'deadpan', headDy: 0, ...p };
  g.save(); g.translate(W / 2, FOOT); g.scale(o.facing, 1); g.translate(-W / 2, -FOOT);
  const cx = W / 2 - 40, by = FOOT - 300;
  for (const x of [-150, -105, 95, 140]) { line(g, [[cx + x, by + 60], [cx + x + 4, FOOT - 6]], 30); blob(g, cx + x + 4, FOOT - 10, 20, 12, INK, 0); }
  // body with patches
  g.save(); g.beginPath(); g.roundRect(cx - 210, by - 120, 420, 230, 110); g.fillStyle = '#fbf8f2'; g.fill(); g.clip();
  g.fillStyle = '#2f2a2e'; for (const [x, y, rx, ry] of [[-120, -60, 70, 55], [40, 10, 85, 60], [150, -80, 50, 40], [-30, 90, 60, 35]]) { g.beginPath(); g.ellipse(cx + x, by + y, rx, ry, 0.4, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(35,22,55,0.2)'; g.fillRect(cx - 210, by + 40, 420, 100);
  g.restore(); rrect(g, cx - 210, by - 120, 420, 230, 110, null, 14);
  blob(g, cx - 40, by + 118, 40, 22, '#f2b6c0', 10);                             // udder
  line(g, [[cx - 205, by - 70], [cx - 250, by + 40]], 12); blob(g, cx - 252, by + 52, 14, 22, INK, 0);   // tail
  // head
  const hx = cx + 245, hy = by - 120 + o.headDy;
  line(g, [[cx + 150, by - 70], [hx - 40, hy + 20]], 70, INK); line(g, [[cx + 150, by - 70], [hx - 40, hy + 20]], 50, '#fbf8f2');
  blob(g, hx - 70, hy - 70, 40, 18, '#fbf8f2', 10, -0.6);                          // ear
  line(g, [[hx - 15, hy - 85], [hx - 5, hy - 130]], 16, '#e8dcc0'); line(g, [[hx + 35, hy - 85], [hx + 50, hy - 128]], 16, '#e8dcc0');
  blob(g, hx, hy, 105, 95, '#fbf8f2', 14);
  const jaw = Math.sin(o.chew * 9) * 6;
  blob(g, hx + 45, hy + 55 + jaw * 0.3, 78, 52, '#f2b6c0', 12);                    // muzzle
  blob(g, hx + 30, hy + 50, 9, 12, INK, 0); blob(g, hx + 70, hy + 50, 9, 12, INK, 0);
  line(g, [[hx + 20, hy + 88 + jaw], [hx + 75, hy + 86 + jaw]], 8);
  const ey = hy - 25;
  for (const ex of [hx - 20, hx + 35]) {
    if (o.expr === 'deadpan') { g.save(); g.beginPath(); g.rect(ex - 30, ey - 4, 60, 40); g.clip(); blob(g, ex + o.look * 6, ey, 13, 22, INK, 0); g.restore(); line(g, [[ex - 18, ey - 4], [ex + 18, ey - 4]], 8); }
    else blob(g, ex + o.look * 6, ey, 13, 22, INK, 0);
  }
  if (o.chew > 0) line(g, [[hx + 95, hy + 80 + jaw], [hx + 150, hy + 70 + jaw * 1.5]], 7, '#6aa83e');
  g.restore();
}

// ---------- crow (perched) ----------
export function drawCrow(g, p = {}) {
  const o = { facing: 1, look: 0, caw: 0, flap: 0, ...p };
  g.save(); g.translate(W / 2, FOOT); g.scale(o.facing * 0.9, 0.9); g.translate(-W / 2, -FOOT);
  const cx = W / 2, by = FOOT - 120;
  line(g, [[cx - 20, by + 60], [cx - 25, FOOT]], 10, '#d9a230'); line(g, [[cx + 20, by + 60], [cx + 25, FOOT]], 10, '#d9a230');
  g.beginPath(); g.moveTo(cx - 70, by); g.lineTo(cx - 150, by + 60); g.lineTo(cx - 60, by + 40); g.fillStyle = '#2a2433'; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();   // tail
  blob(g, cx, by, 95, 72, '#2f2838', 12);
  g.save(); g.translate(cx - 10, by - 10); g.rotate(-0.4 - o.flap * 0.9); blob(g, 0, 20, 70, 34, '#3d3548', 10); g.restore();   // wing
  const hx = cx + 70, hy = by - 85 + Math.abs(o.look) * -6;
  blob(g, hx, hy, 58, 54, '#2f2838', 12);
  const bd = o.caw ? 18 : 4;
  g.beginPath(); g.moveTo(hx + 40, hy - 8); g.lineTo(hx + 110, hy + 8); g.lineTo(hx + 40, hy + 8); g.closePath(); g.fillStyle = '#f2b33a'; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(hx + 40, hy + 12); g.lineTo(hx + 100, hy + 14 + bd); g.lineTo(hx + 40, hy + 24 + bd * 0.4); g.closePath(); g.fillStyle = '#e09a25'; g.fill(); g.stroke();
  blob(g, hx + 12, hy - 12, 17, 17, '#fff', 6); blob(g, hx + 15 + o.look * 6, hy - 12, 8, 8, INK, 0);
  line(g, [[hx - 8, hy - 36], [hx + 30, hy - 30 + (o.caw ? -6 : 4)]], 9);
  g.restore();
}
export const cow = (opts) => makeCard((g, s) => drawCow(g, s), { shadowW: 1.0, ...opts });
export const crow = (opts) => makeCard((g, s) => drawCrow(g, s), { shadowW: 0.0001, ...opts });


// ---------- motorcycle (side view, facing +x) ----------
export const BIKE = { body: '#1f63d8', body2: '#e9eef5', frame: '#2b2f36', seat: '#22252b' };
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
  if (!spec) return;
  g.save(); g.translate(o.lurch ? o.lurch * 40 : 0, o.shake || 0);
  const hip = [420, 650]; g.translate(hip[0], hip[1]); g.rotate((o.lurch || 0) * 0.35 + (o.tuck || 0) * 0.25); g.translate(-hip[0], -hip[1]);
  g.translate(hip[0] - W / 2, hip[1] - (FOOT - 300));
  drawHuman(g, spec, { facing: 1, legL: [1.17, -1.8], legR: [1.17, -1.8], armR: [1.25, -0.25], noFarArm: true, lightX: 0.6, ...(o.rider || {}) });
  g.restore();
}
// kid on a bicycle (for the "lose power" gag)
export function drawCyclist(g, spec, p = {}) {
  const o = { ph: 0, ...p }, R = 120, ry = FOOT - R;
  for (const x of [240, 700]) { blob(g, x, ry, R, R, null, 14); blob(g, x, ry, R - 14, R - 14, null, 4); for (let i = 0; i < 8; i++) { const a = o.ph * 3 + i * Math.PI / 4; line(g, [[x, ry], [x + Math.cos(a) * (R - 10), ry + Math.sin(a) * (R - 10)]], 3, '#555'); } }
  line(g, [[240, ry], [460, ry], [380, 760], [240, ry]], 16, '#2fb36a'); line(g, [[460, ry], [640, 760], [380, 760]], 16, '#2fb36a'); line(g, [[640, 700], [700, ry]], 14, '#2fb36a');
  line(g, [[380, 760], [370, 735]], 12, INK); rrect(g, 320, 718, 100, 22, 10, INK, 0);                  // saddle
  line(g, [[640, 700], [620, 650], [670, 640]], 12, INK);                                               // bars
  const pa = o.ph * Math.PI * 2, pd = [460 + Math.cos(pa) * 50, ry + Math.sin(pa) * 50], pd2 = [460 - Math.cos(pa) * 50, ry - Math.sin(pa) * 50];
  line(g, [pd, pd2], 9, '#444');
  g.save(); g.translate(-35, -150);
  drawHuman(g, spec, { scale: 0.7, facing: 1, legL: [0.9 + Math.sin(pa) * 0.3, -1.3 + Math.cos(pa) * 0.4], legR: [0.9 - Math.sin(pa) * 0.3, -1.3 - Math.cos(pa) * 0.4], armR: [1.15, -0.2], noFarArm: true, lightX: 0.6, ...(o.pose || {}) });
  g.restore();
}
export const AMIR = { shirt: '#e0452f', hat: 'helmet', boots: '#2a2a2e', belt: '#2a2a2e', pocket: false };
export const AMIR_BARE = { shirt: '#e0452f', hat: 'hair', boots: '#2a2a2e', belt: '#2a2a2e' };
export const DEALER = { shirt: '#f3f1ea', tie: '#2f5fa8', hat: 'hair', boots: '#2a2a2e', belt: '#3a3f4a' };
export const KID = { shirt: '#f2c230', hat: 'hair', boots: '#2a2a2e' };
export const rider = (spec, opts) => makeCard((g, s) => drawRider(g, spec, s), { shadowW: 1.1, ...opts });
export const cyclist = (spec, opts) => makeCard((g, s) => drawCyclist(g, spec, s), { shadowW: 0.9, ...opts });
