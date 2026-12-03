// 3D props for the explanation: a cutaway single-cylinder engine, a macro view of the honed cylinder wall,
// the instrument cluster (tachometer + odometer), comic text and the oil drain pan.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowTexture, rng } from './textures.js';
import { V, clamp } from './anim.js';

const INK = '#2b2026';
const std = (o) => new THREE.MeshStandardMaterial(o);
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, { _c: c, _g: g }); };
const shadowed = (m) => { m.castShadow = m.receiveShadow = true; return m; };

// ---------------- honed bore textures ----------------
function boreTexture(scuff = false) {
  return canvasTex(1024, 512, (g, w, h) => {
    const r = rng(scuff ? 9 : 4);
    g.fillStyle = scuff ? '#7c7a78' : '#9aa0a8'; g.fillRect(0, 0, w, h);
    g.lineWidth = 1.2;
    for (let i = 0; i < 520; i++) {                       // crosshatch from the hone, two directions
      const s = i % 2 ? 1 : -1, x = r() * w * 1.6 - w * 0.3, a = s * 0.55;
      g.strokeStyle = `rgba(${scuff ? 60 : 70},${scuff ? 55 : 76},${scuff ? 50 : 86},${0.25 + r() * 0.35})`;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.tan(a) * h, h); g.stroke();
    }
    if (scuff) for (let i = 0; i < 140; i++) { const y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? '40,32,28' : '200,190,180'},${0.3 + r() * 0.4})`; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 6); g.stroke(); }
  });
}

// ---------------- cutaway engine ----------------
export function makeEngine() {
  const G = new THREE.Group();
  const rB = 0.1, rO = 0.125, rF = 0.165, y0 = 0.1, y1 = 0.32, rc = 0.045, L = 0.2;
  const alu = std({ color: 0xc3c8ce, metalness: 0.8, roughness: 0.4 });
  const cut = std({ color: 0xb5341f, roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide });
  const steel = std({ color: 0x80868e, metalness: 1, roughness: 0.28 });
  const dark = std({ color: 0x3c4046, metalness: 0.9, roughness: 0.35 });
  const lathe = (pts, mat) => shadowed(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64, Math.PI / 2, Math.PI), mat));
  const cap = (pts, mat) => { const sh = new THREE.Shape(pts.map(([r, y]) => new THREE.Vector2(r, y))); const a = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat), b = a.clone(); b.scale.x = -1; a.position.z = b.position.z = 0.0005; return [a, b]; };
  // block with cooling fins (closed profile -> lathe half + red cut faces)
  const prof = [[rB, y0], [rO, y0]];
  for (let i = 0; i < 7; i++) { const ya = y0 + 0.022 + i * 0.027; prof.push([rO, ya], [rF, ya], [rF, ya + 0.011], [rO, ya + 0.011]); }
  prof.push([rO, y1], [rB, y1]);
  G.add(lathe([...prof, prof[0]], alu), ...cap(prof, cut));
  // head + combustion chamber
  const hp = [[rB, y1], [rO + 0.012, y1], [rO + 0.012, y1 + 0.05], [0.06, y1 + 0.115], [0, y1 + 0.115], [0, y1 + 0.05], [0.06, y1 + 0.035], [rB, y1 + 0.004]];
  G.add(lathe([...hp, hp[0]], alu), ...cap(hp, cut));
  const plug = new THREE.Group(); plug.position.set(0, y1 + 0.115, -0.005);
  plug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 16), std({ color: 0xf2efe8, roughness: 0.3 })));
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 6), steel); hex.position.y = -0.012; plug.add(hex); G.add(plug);
  for (const s of [-1, 1]) {                         // valves
    const v = new THREE.Group(); v.position.set(s * 0.045, y1 + 0.04, -0.01); v.rotation.z = s * 0.35;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 8), steel); stem.position.y = 0.06;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.008, 24), steel);
    v.add(stem, head); G.add(v);
  }
  // bore wall: clean hone, with a scuffed layer faded in on top
  const boreMat = std({ map: boreTexture(false), metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide, emissive: 0xff3a10, emissiveIntensity: 0 });
  const bore = lathe([[rB, y0], [rB, y1]], boreMat); G.add(bore);
  const scuffMat = std({ map: boreTexture(true), metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0, emissive: 0xff3a10, emissiveIntensity: 0 });
  const scuffM = lathe([[rB - 0.0006, y0], [rB - 0.0006, y1]], scuffMat); G.add(scuffM);
  // crankcase (cut) + crank + rod + piston
  const caseMats = [alu, alu, alu, alu, cut, alu];
  const cc = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.14), caseMats)); cc.position.set(0, 0, -0.11); G.add(cc);
  const crank = new THREE.Group(); G.add(crank);
  const web = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.018, 40), dark)); web.rotation.x = Math.PI / 2; web.position.z = -0.025; crank.add(web);
  const cw = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 40, 1, false, Math.PI * 0.6, Math.PI * 0.8), steel)); cw.rotation.x = Math.PI / 2; cw.position.z = -0.02; crank.add(cw);
  const cpin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 16), steel); cpin.rotation.x = Math.PI / 2; cpin.position.set(0, rc, -0.005); crank.add(cpin);
  const rod = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.026, L, 0.016), steel)); G.add(rod);
  const piston = new THREE.Group(); G.add(piston);
  const pistonMat = std({ color: 0xd9dde2, metalness: 0.75, roughness: 0.3, emissive: 0xff3a10, emissiveIntensity: 0 });
  const pbody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rB - 0.0025, rB - 0.0025, 0.11, 56), pistonMat)); pbody.position.y = -0.055; piston.add(pbody);
  const ringMat = std({ color: 0x4d5259, metalness: 1, roughness: 0.22, emissive: 0x2a9dff, emissiveIntensity: 0 });
  const rings = [0.014, 0.027, 0.043].map(d => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rB - 0.0012, rB - 0.0012, 0.006, 64, 1, true), ringMat); m.position.y = -d; piston.add(m); return m; });
  // combustion flash + heat light
  const glowT = glowTexture('rgba(255,170,80,1)');
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); flash.scale.setScalar(0.15); G.add(flash);
  const fire = new THREE.PointLight(0xff8a3a, 0, 0.8, 2); G.add(fire);
  const heatL = new THREE.PointLight(0xff4a1a, 0, 0.9, 2); heatL.position.set(0, 0.2, 0.15); G.add(heatL);
  // particles: blow-by gas (down the clearance), oil (up the wall), smoke (in the chamber), sparks
  const sprite = (col, add) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,1)'), color: col, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 })); G.add(s); return s; };
  const gas = Array.from({ length: 36 }, () => sprite(0x9fd8ff, true));
  const oil = Array.from({ length: 24 }, () => sprite(0xe0a020, false));
  const smoke = Array.from({ length: 14 }, () => sprite(0x9aa6c0, false));
  const sparks = Array.from({ length: 30 }, () => sprite(0xffb050, true));
  const R = rng(21), seeds = Array.from({ length: 64 }, () => [R(), R(), R()]);
  let lastCrown = 0;
  return {
    group: G, piston, rings, ringMat, boreMat, scuffMat, pistonMat, dims: { rB, y0, y1 },
    crownAt(ang) { return rc * Math.cos(ang) + Math.sqrt(L * L - (rc * Math.sin(ang)) ** 2) + 0.04; },
    // s: { ang, heat, leak, burn, scuff, swell, fire, ringGlow, sparks, t }
    update(s) {
      const ang = s.ang, t = s.t || 0;
      crank.rotation.z = -ang;
      const pinY = rc * Math.cos(ang) + Math.sqrt(L * L - (rc * Math.sin(ang)) ** 2), cpx = rc * Math.sin(ang), cpy = rc * Math.cos(ang);
      cpin.position.set(0, rc, -0.005);
      rod.position.set(cpx / 2, (cpy + pinY) / 2, 0); rod.rotation.z = Math.atan2(cpx, pinY - cpy);
      const crown = pinY + 0.04; lastCrown = crown; piston.position.y = crown;
      const sw = 1 + 0.024 * (s.swell || 0); piston.scale.set(sw, 1, sw);
      const heat = s.heat || 0;
      for (const m of [boreMat, scuffMat]) m.emissiveIntensity = heat * 0.22;
      pistonMat.emissiveIntensity = heat * 0.38; ringMat.emissive.set(heat > 0.05 ? 0xff3a10 : 0x2a9dff);
      ringMat.emissiveIntensity = Math.max(heat * 0.5, s.ringGlow || 0);
      scuffMat.opacity = s.scuff || 0;
      heatL.intensity = heat * 0.22;
      // combustion flash near top dead centre while running
      const near = Math.cos(ang); const f = (s.fire ?? 1) * clamp((near - 0.75) / 0.25) ;
      flash.position.set(0, crown + 0.03, 0.02); flash.material.opacity = f * 0.55; fire.position.set(0, crown + 0.04, 0.05); fire.intensity = f * 0.22;
      // gas leaking down the clearance (both edges of the cut)
      gas.forEach((p, i) => { const sd = seeds[i], k = ((t * 1.1 + sd[0]) % 1), side = i % 2 ? 1 : -1;
        p.position.set(side * (rB - 0.0018), crown + 0.004 - k * 0.15, 0.003 + sd[1] * 0.004); p.scale.setScalar(0.02 + 0.012 * sd[2] + k * 0.025);
        p.material.opacity = (s.leak || 0) * Math.sin(Math.PI * k); });
      // oil creeping up the wall into the chamber, burning into smoke
      oil.forEach((p, i) => { const sd = seeds[i + 36], k = ((t * 0.7 + sd[0]) % 1), side = i % 2 ? 1 : -1;
        p.position.set(side * (rB - 0.002), crown - 0.05 + k * 0.08, 0.004 + sd[1] * 0.004); p.scale.setScalar(0.016 + 0.008 * sd[2]);
        p.material.opacity = (s.burn || 0) * (k < 0.62 ? 1 : 0) * 0.95; });
      smoke.forEach((p, i) => { const sd = seeds[i + 10], k = ((t * 0.5 + sd[0]) % 1);
        p.position.set((sd[1] - 0.5) * 0.15, crown + 0.02 + k * 0.06, 0.01 + sd[2] * 0.02); p.scale.setScalar(0.03 + k * 0.05);
        p.material.opacity = (s.burn || 0) * Math.sin(Math.PI * k) * 0.55; });
      sparks.forEach((p, i) => { const sd = seeds[i + 30], k = ((t * 2.2 + sd[0]) % 1), side = sd[1] < 0.5 ? 1 : -1;
        p.position.set(side * (rB + k * 0.06 * sd[2]), crown - 0.03 + k * 0.06 * (sd[2] - 0.3), 0.01 + k * 0.08);
        p.scale.setScalar(0.006 + 0.006 * (1 - k)); p.material.opacity = (s.sparks || 0) * (1 - k); });
    },
  };
}

// ---------------- macro: the honed wall, a piston ring sliding over it ----------------
export function makeMacro() {
  const G = new THREE.Group();
  const NX = 300, NZ = 190, SX = 4, SZ = 2.6;
  const geo = new THREE.PlaneGeometry(SX, SZ, NX, NZ); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, n = pos.count;
  const h0 = new Float32Array(n), scuff = new Float32Array(n), pit = new Float32Array(n);
  // honed plateau with crosshatch V-grooves, plus the sharp machining peaks of a brand-new bore on top
  const R = rng(5), spikes = Array.from({ length: 520 }, () => [(R() - 0.5) * SX, (R() - 0.5) * SZ, 0.025 + R() * 0.045, 0.02 + R() * 0.07]);
  const nz = (x, z) => Math.sin(x * 7.1 + Math.sin(z * 3.3)) * Math.sin(z * 6.3 + x * 1.7) * 0.5 + Math.sin(x * 23 + z * 19) * 0.25;
  const vg = (s, w) => { const f = Math.abs(((s % 1) + 1) % 1 - 0.5) * 2; return Math.max(0, 1 - (1 - f) / w) ** 1.5; };   // 1 in the groove centre
  const cell = new Map(); spikes.forEach((sp, i) => { const k = Math.floor(sp[0] / 0.1) + ',' + Math.floor(sp[1] / 0.1); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(sp); });
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const s1 = x * Math.sin(0.62) - z * Math.cos(0.62), s2 = x * Math.sin(-0.62) - z * Math.cos(-0.62);
    let h = 0.085 + 0.006 * nz(x * 4, z * 4) - 0.06 * Math.max(vg(s1 * 2.6 + nz(x, z) * 0.08, 0.28), vg(s2 * 2.6 + nz(z, x) * 0.08, 0.28));
    const cx = Math.floor(x / 0.1), cz = Math.floor(z / 0.1);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [sx, sz, r, amp] of cell.get((cx + a) + ',' + (cz + b)) || []) { const d = Math.hypot(x - sx, z - sz); if (d < r) h = Math.max(h, 0.085 + amp * (1 - d / r) ** 1.4); }
    h0[i] = h;
    scuff[i] = 0.035 * Math.abs(Math.sin(z * 37 + Math.sin(z * 5) * 2)) + 0.02 * Math.abs(Math.sin(z * 91));
    pit[i] = Math.max(0, nz(x * 6, z * 6) - 0.25) * 0.08;
  }
  const col = new Float32Array(n * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = std({ vertexColors: true, metalness: 0.85, roughness: 0.34, emissive: 0xff3a10, emissiveIntensity: 0 });
  const surf = new THREE.Mesh(geo, mat); surf.receiveShadow = surf.castShadow = true; G.add(surf);
  const oil = new THREE.Mesh(new THREE.PlaneGeometry(SX, SZ).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xb07a22, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0, depthWrite: false }));
  oil.position.y = 0.06; G.add(oil);
  const ringM = std({ color: 0x5a6068, metalness: 1, roughness: 0.18, emissive: 0xff3a10, emissiveIntensity: 0 });
  const ring = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.5, 1.3, 4, 0.08), ringM)); G.add(ring);
  const ghosts = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(ring.geometry, std({ color: 0x5a6068, metalness: 1, roughness: 0.2, transparent: true, opacity: 0, depthWrite: false, emissive: 0xff3a10, emissiveIntensity: 0 })); G.add(m); return m; });
  // flakes (torn-off peaks) + sparks
  const flakeGeo = new THREE.TetrahedronGeometry(0.03), flakeMat = std({ color: 0xc8ccd2, metalness: 1, roughness: 0.25, emissive: 0xff5a20, emissiveIntensity: 0 });
  const NF = 160, flakes = new THREE.InstancedMesh(flakeGeo, flakeMat, NF); flakes.frustumCulled = false; G.add(flakes);
  const FS = Array.from({ length: NF }, () => [(R() - 0.5) * 1.2, (R() - 0.5) * SZ, R(), R(), R()]);
  const glowT = glowTexture('rgba(255,190,110,1)');
  const sparks = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); G.add(s); return s; });
  const heatL = new THREE.PointLight(0xff5020, 0, 4, 2); heatL.position.set(0, 0.6, 0.6); G.add(heatL);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  let lastKey = '';
  return {
    group: G, ring, oil,
    // s: { cap (peak height limit), tear (0..1), heat, ringX, ringY?, ghost (blur spread), oilY, t, flakes (0..1 progress), sparks }
    update(s) {
      const capH = s.cap ?? 1, tear = s.tear || 0, heat = s.heat || 0;
      const key = capH.toFixed(4) + '|' + tear.toFixed(3);
      if (key !== lastKey) {
        lastKey = key;
        for (let i = 0; i < n; i++) {
          let h = Math.min(h0[i], capH);
          const polished = h0[i] > capH ? 1 : 0;
          h -= tear * (scuff[i] + pit[i]);
          pos.setY(i, h);
          const b = 0.3 + h0[i] * 1.6 + polished * 0.32 - tear * (scuff[i] * 5 + pit[i] * 3);
          col[i * 3] = b * (1 + tear * 0.05); col[i * 3 + 1] = b * (1 - tear * 0.05); col[i * 3 + 2] = b * (1.04 - tear * 0.12);
        }
        pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
      }
      mat.emissiveIntensity = heat * 0.16; ringM.emissiveIntensity = heat * 0.22; heatL.intensity = heat * 2.2;
      const ry = (s.ringY ?? capH + 0.01) + 0.25;
      ring.position.set(s.ringX ?? 0, ry, 0);
      ghosts.forEach((gm, i) => { const k = (i + 1) / 4; gm.position.set((s.ringX ?? 0) + (i % 2 ? -1 : 1) * k * (s.ghost || 0), ry, 0); gm.material.opacity = (s.ghost ? 0.22 : 0) * (1 - k * 0.5); gm.material.emissiveIntensity = heat * 0.22; });
      oil.position.y = s.oilY ?? 0.06; oil.material.opacity = s.oilOpacity ?? 0.3;
      const fp = s.flakes || 0, t = s.t || 0;
      flakeMat.emissiveIntensity = heat * 0.35;
      FS.forEach((f, i) => {
        const k = clamp(fp * 1.6 - f[2] * 0.6);
        const x0 = (s.ringX ?? 0) - 0.45 + f[0] * 0.3, y = 0.08 + k * (0.3 + f[3] * 0.9) - k * k * 0.5, x = x0 - k * (0.6 + f[4] * 1.4);
        E.set(t * (3 + f[3] * 9), t * (2 + f[4] * 7), f[2] * 6); Q.setFromEuler(E);
        const sc = k > 0 && k < 1 ? 0.5 + f[4] : 0.0001;
        M.compose(V(x, y, f[1]), Q, V(sc, sc * 0.4, sc)); flakes.setMatrixAt(i, M);
      });
      flakes.instanceMatrix.needsUpdate = true;
      sparks.forEach((p, i) => { const sd = FS[i], k = ((t * 2.6 + sd[2]) % 1);
        p.position.set((s.ringX ?? 0) - 0.4 - k * (0.8 + sd[3]), 0.1 + k * (0.5 + sd[4] * 0.5) - k * k * 0.4, sd[1] * 0.8);
        p.scale.setScalar(0.05 * (1 - k) + 0.02); p.material.opacity = (s.sparks || 0) * (1 - k); });
    },
  };
}

// ---------------- instrument cluster ----------------
export function makeCluster() {
  const G = new THREE.Group();
  let odo = '000012', rpm = 0, warn = 0;
  const face = canvasTex(1024, 1024, () => {});
  const draw = () => {
    const g = face._g, W = 1024, c = 512;
    const gr = g.createRadialGradient(c, c, 80, c, c, 512); gr.addColorStop(0, '#22262d'); gr.addColorStop(1, '#0c0d10'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    const ang = r => (225 - 270 * r / 12) * Math.PI / 180;
    g.lineCap = 'butt';
    g.strokeStyle = '#e8332a'; g.lineWidth = 46; g.beginPath(); g.arc(c, c, 400, -ang(9.5), -ang(12)); g.stroke();
    for (let i = 0; i <= 48; i++) {
      const r = i / 4, a = ang(r), big = i % 4 === 0, r0 = big ? 352 : 382;
      g.strokeStyle = r >= 9.5 ? '#ffd6d2' : '#f2f2f2'; g.lineWidth = big ? 12 : 5;
      g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c - Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * 422, c - Math.sin(a) * 422); g.stroke();
      if (big) { g.fillStyle = r >= 10 ? '#ff4a3a' : '#ffffff'; g.font = '900 84px Cap, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(r), c + Math.cos(a) * 280, c - Math.sin(a) * 280); }
    }
    g.fillStyle = '#9aa3ae'; g.font = '700 40px Cap, sans-serif'; g.textAlign = 'center'; g.fillText('x1000 r/min', c, c + 150);
    // LCD odometer
    g.fillStyle = '#9fb59a'; g.beginPath(); g.roundRect(c - 210, c + 205, 420, 120, 18); g.fill();
    g.fillStyle = 'rgba(20,30,20,.9)'; g.font = '900 76px monospace'; g.textAlign = 'right'; g.fillText(odo, c + 150, c + 268);
    g.font = '700 38px monospace'; g.fillText('km', c + 196, c + 274); g.textAlign = 'left'; g.font = '700 30px monospace'; g.fillText('ODO', c - 194, c + 236);
    face.needsUpdate = true;
  };
  draw();
  const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.06, 64), std({ color: 0x15171a, roughness: 0.55 }))); body.rotation.x = Math.PI / 2; G.add(body);
  const faceM = new THREE.Mesh(new THREE.CircleGeometry(0.074, 64), std({ map: face, roughness: 0.7, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.55 })); faceM.position.z = 0.031; G.add(faceM);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.077, 0.006, 16, 80), std({ color: 0xdfe3e8, metalness: 1, roughness: 0.15 })); bezel.position.z = 0.032; G.add(bezel);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.076, 64), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.03, metalness: 0, envMapIntensity: 1.6, depthWrite: false })); glass.position.z = 0.036; G.add(glass);
  const needle = new THREE.Group(); needle.position.z = 0.033; G.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.0045, 0.002).translate(0.024, 0, 0), std({ color: 0xff5a1e, emissive: 0xff4a10, emissiveIntensity: 1.4 })); needle.add(nm);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 24), std({ color: 0x222428, metalness: 0.6, roughness: 0.3 })); hub.rotation.x = Math.PI / 2; needle.add(hub);
  const shift = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), std({ color: 0x400000, emissive: 0xff1a10, emissiveIntensity: 0 })); shift.position.set(0, 0.098, 0.01); G.add(shift);
  const shiftGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,60,40,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); shiftGlow.position.copy(shift.position); shiftGlow.scale.setScalar(0.05); G.add(shiftGlow);
  // handlebars, top clamp, fork tops, a sliver of the blue tank (all blurred behind the gauge)
  const chrome = std({ color: 0xd5d9de, metalness: 1, roughness: 0.18 }), black = std({ color: 0x1b1c20, roughness: 0.6 });
  const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.75, 20), black)); bar.rotation.z = Math.PI / 2; bar.position.set(0, -0.04, -0.09); G.add(bar);
  for (const s of [-1, 1]) {
    const grip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 20), std({ color: 0x2a2b30, roughness: 0.9 }))); grip.rotation.z = Math.PI / 2; grip.position.set(s * 0.33, -0.04, -0.09); G.add(grip);
    const fork = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 24), chrome)); fork.position.set(s * 0.09, -0.2, -0.13); G.add(fork);
    const mir = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 8), black)); mir.position.set(s * 0.22, 0.06, -0.1); mir.rotation.z = -s * 0.4; G.add(mir);
  }
  const clamp_ = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.025, 0.08, 3, 0.01), std({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.3 }))); clamp_.position.set(0, -0.06, -0.13); G.add(clamp_);
  const tank = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.16, 0.42, 6, 0.07), std({ color: 0x1f63d8, metalness: 0.3, roughness: 0.25 }))); tank.position.set(0, -0.17, -0.42); G.add(tank);
  return {
    group: G,
    set({ rpm: r = rpm, odo: o = odo, shift: sh = 0 } = {}) {
      rpm = r; needle.rotation.z = (225 - 270 * clamp(r / 12, 0, 1.03)) * Math.PI / 180;
      if (o !== odo) { odo = o; draw(); }
      shift.material.emissiveIntensity = sh * 3; shiftGlow.material.opacity = sh * 0.9;
    },
  };
}

// ---------------- comic text card (3D sprite) ----------------
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK, font = 900 } = {}) {
  const tex = canvasTex(1024, 256, (g) => {
    g.font = `${font} 150px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 34; g.strokeStyle = stroke; g.strokeText(text, 512, 134);
    g.fillStyle = color; g.fillText(text, 512, 134);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}

// ---------------- oil drain pan with glittering metal in the oil ----------------
export function makeOilPan() {
  const G = new THREE.Group();
  const pan = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.09, 48, 1, true), std({ color: 0x2e3238, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }))); pan.position.y = 0.045; G.add(pan);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.21, 48).rotateX(-Math.PI / 2), std({ color: 0x2e3238, metalness: 0.6, roughness: 0.5 })); bottom.position.y = 0.002; G.add(bottom);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.008, 12, 64).rotateX(Math.PI / 2), std({ color: 0x3a3f46, metalness: 0.7, roughness: 0.4 })); rim.position.y = 0.09; G.add(rim);
  const oilMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1006, roughness: 0.08, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const oil = new THREE.Mesh(new THREE.CircleGeometry(0.245, 64).rotateX(-Math.PI / 2), oilMat); oil.position.y = 0.03; G.add(oil);
  const glowT = glowTexture('rgba(255,255,255,1)'), R = rng(8);
  const glits = Array.from({ length: 220 }, () => { const a = R() * 6.28, r = Math.sqrt(R()) * 0.22; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: R() < 0.5 ? 0xfff3d0 : 0xd8e8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.position.set(Math.cos(a) * r, 0.032, Math.sin(a) * r); s.userData.ph = R() * 6.28; s.userData.f = 3 + R() * 6; G.add(s); return s; });
  // the stream pouring from the drain bolt
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 1, 12, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x3a2408, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.95 })); G.add(stream);
  const sglits = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff3d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); G.add(s); return s; });
  return {
    group: G,
    update({ t, level = 0.03, glitter = 1, pour = 1, top = 0.9 }) {
      oil.position.y = level;
      glits.forEach(s => { const tw = Math.max(0, Math.sin(t * s.userData.f + s.userData.ph)); s.position.y = level + 0.002; s.scale.setScalar(0.002 + tw * 0.011); s.material.opacity = glitter * tw ** 4; });
      stream.visible = pour > 0.01; stream.scale.set(pour, top - level, pour); stream.position.set(0.02, (top + level) / 2, 0);
      sglits.forEach((s, i) => { const k = ((t * 1.3 + i / sglits.length) % 1); s.position.set(0.02, top - k * (top - level), 0.004); s.scale.setScalar(0.004 + 0.008 * Math.max(0, Math.sin(t * 9 + i))); s.material.opacity = pour * glitter * 0.9; });
    },
  };
}
