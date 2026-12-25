// 3D props: giant fan, funnel, flexible duct, the wind-catching machine, the market stall and its signs.
import * as THREE from 'three';
import { A, model } from './world.js';
import { V, clamp, easeOut } from './anim.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const INK = '#2b2026';

// pop-in with a bounce: k in 0..1 -> scale
export const popScale = (k) => k <= 0 ? 0.0001 : k >= 1 ? 1 : easeOut(k) * (1 + 0.25 * Math.sin(k * Math.PI));

// ---------------- fan ----------------
// faces +z (blows towards +z). stand: 'pedestal' | 'floor' | 'none'
export function makeFan({ radius = 0.8, color = 0x2f7fe0, bladeColor = 0xcfe6ff, standH = 1.3, stand = 'floor' } = {}) {
  const G = new THREE.Group(), head = new THREE.Group(); head.position.y = standH; G.add(head);
  const metal = std({ color: 0xc8ccd2, metalness: 0.85, roughness: 0.3 }), body = std({ color, roughness: 0.45, metalness: 0.1 });
  for (const z of [0.12, -0.12]) {                    // front + back cage rings and spokes
    const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 10, 64), metal)); ring.position.z = z; head.add(ring);
    for (let i = 0; i < 16; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, radius, 4), metal); s.position.set(Math.cos(i / 16 * 6.283) * radius / 2, Math.sin(i / 16 * 6.283) * radius / 2, z); s.rotation.z = i / 16 * 6.283 - Math.PI / 2; head.add(s); }
    for (const rr of [0.35, 0.7]) { const r2 = new THREE.Mesh(new THREE.TorusGeometry(radius * rr, 0.008, 6, 48), metal); r2.position.z = z; head.add(r2); }
  }
  const band = sh(new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.01, radius + 0.01, 0.24, 64, 1, true), body)); band.rotation.x = Math.PI / 2; head.add(band);
  const motor = sh(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.3, radius * 0.45, 32), body)); motor.rotation.x = Math.PI / 2; motor.position.z = -0.12 - radius * 0.22; head.add(motor);
  const blades = new THREE.Group(); blades.position.z = 0.02; head.add(blades);
  const bm = std({ color: bladeColor, roughness: 0.3, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 4; i++) {
    const b = sh(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), bm)); b.scale.set(radius * 0.26, radius * 0.44, 0.02);
    const piv = new THREE.Group(); piv.rotation.z = i * Math.PI / 2; b.position.y = radius * 0.5; b.rotation.y = 0.45; piv.add(b); blades.add(piv);
  }
  const hub = sh(new THREE.Mesh(new THREE.SphereGeometry(radius * 0.13, 24, 12), body)); hub.scale.z = 0.7; hub.position.z = 0.06; blades.add(hub);
  const blur = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.92, 48), new THREE.MeshBasicMaterial({ color: bladeColor, transparent: true, opacity: 0, depthWrite: false })); blur.position.z = 0.03; head.add(blur);
  if (stand === 'pedestal') {
    const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, standH, 16), metal)); pole.position.y = standH / 2; G.add(pole);
    const base = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 40), body)); base.position.y = 0.03; G.add(base);
  } else if (stand === 'floor') {
    for (const s of [-1, 1]) { const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.06, standH + 0.1, 0.06), body)); leg.position.set(s * (radius + 0.06), standH / 2, 0); G.add(leg); const ft = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.7), body)); ft.position.set(s * (radius + 0.06), 0.025, 0); G.add(ft); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, radius * 2 + 0.2, 8), metal); axle.rotation.z = Math.PI / 2; axle.position.y = standH; G.add(axle);
  }
  return {
    group: G, head, blades,
    spin(angle, speed = 0) { blades.rotation.z = angle; blur.material.opacity = clamp(speed / 30) * 0.55; bm.opacity = 0.92 - clamp(speed / 30) * 0.6; },
  };
}

// ---------------- funnel (axis +y, mouth at y=0) ----------------
export function makeFunnel({ r1 = 0.7, r2 = 0.1, len = 1.0, spout = 0.35, color = 0xb8bec6 } = {}) {
  const pts = [V(r1 + 0.03, -0.04, 0), V(r1, 0, 0), V(r2, len, 0), V(r2, len + spout, 0)].map(p => new THREE.Vector2(p.x, p.y));
  const m = sh(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), std({ color, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide })));
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(r1 + 0.02, 0.03, 10, 48), std({ color: 0xe0b23a, metalness: 0.6, roughness: 0.3 }))); rim.rotation.x = Math.PI / 2;
  const G = new THREE.Group(); G.add(m, rim); return G;
}
// flexible ribbed duct along points
export function makeDuct(points, { r = 0.09, color = 0xd9dde2 } = {}) {
  const t = canvasTex(64, 16, (g) => { g.fillStyle = '#e8ebef'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#8f969e'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 3, 16); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const curve = new THREE.CatmullRomCurve3(points), L = curve.getLength(); t.repeat.set(1, 1); t.rotation = Math.PI / 2;
  const tex = t.clone(); tex.repeat.set(L * 22 / 8, 1); tex.needsUpdate = true;
  const geo = new THREE.TubeGeometry(curve, 64, r, 16, false);
  // u runs along the tube in TubeGeometry: stripes along u = ribs
  const mt = std({ color, map: tex, metalness: 0.5, roughness: 0.4 }); tex.rotation = 0; tex.repeat.set(L * 3, 1);
  return sh(new THREE.Mesh(geo, mt));
}

// ---------------- the machine ----------------
// local frame: faces +z, ~2.6 m wide. parts appear by name with set({ show: {fan: k, ...}, shake, spin, smoke })
export function makeMachine() {
  const G = new THREE.Group(), parts = {};
  const add = (name, obj, pos, rot = [0, 0, 0]) => { const p = new THREE.Group(); p.add(obj); p.position.set(...pos); p.rotation.set(...rot); p.userData.home = p.position.clone(); G.add(p); parts[name] = p; return p; };
  add('crate', model('wooden_crate_01', { h: 0.55 }), [0.05, 0, 0]);
  add('toolbox', model('metal_toolbox', { h: 0.22 }), [-0.6, 0, 0.55], [0, 0.4, 0]);
  const fan = makeFan({ radius: 0.75, standH: 1.25, color: 0xe2452f, stand: 'floor' });
  add('fan', fan.group, [-1.15, 0, -0.1], [0, Math.PI / 2 - 0.35, 0]);
  const funnel = makeFunnel({ r1: 0.62, r2: 0.11, len: 0.95, spout: 0.3 });
  funnel.rotation.z = -Math.PI / 2;                   // axis along +x: mouth faces the fan
  add('funnel', funnel, [-0.4, 1.25, -0.1]);
  add('generator', model('portable_generator', { h: 0.55 }), [-0.45, 0, 0.0], [0, 0.3, 0]);
  add('compressor', model('old_military_compressor', { h: 0.6 }), [0.95, 0, -0.35], [0, -0.5, 0]);
  add('barrel', model('Barrel_01', { h: 0.9 }), [1.55, 0, -0.75]);
  add('plunger', model('plunger', { h: 0.5 }), [0.05, 0.55, 0.05], [0.25, 0, -0.2]);
  add('can', model('watering_can_metal_01', { h: 0.32 }), [1.55, 0.9, -0.75], [0, -0.8, 0]);
  add('pump', model('tire_pump', { h: 0.55 }), [0.55, 0, 0.45], [0, -0.3, 0.12]);
  const duct = makeDuct([V(0.85, 1.25, -0.1), V(1.15, 1.2, -0.1), V(1.35, 0.95, 0.05), V(1.3, 0.75, 0.3), V(1.15, 0.72, 0.45)], { r: 0.085 });
  add('duct', duct, [0, 0, 0]);
  // a little gauge on the crate (needle shakes when running)
  const gauge = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#e0452f'; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 50, -0.6, -0.1); g.fill(); }), toneMapped: false }));
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 32), std({ color: 0x777d86, metalness: 0.8, roughness: 0.3 })));
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.004).translate(0, 0.035, 0), new THREE.MeshBasicMaterial({ color: 0x111111 })); needle.position.z = 0.005;
  gauge.add(face, rim, needle); add('gauge', gauge, [0.12, 0.38, 0.3]);
  return {
    group: G, parts, fan,
    // show: map of part -> 0..1 (drop-in progress); missing = fully shown
    set({ show = {}, shake = 0, t = 0, spin = 0, speed = 0, gauge: gv = 0 } = {}) {
      for (const [n, p] of Object.entries(parts)) {
        const k = show[n] ?? 1; p.visible = k > 0;
        const s = popScale(k); p.scale.setScalar(s);
        p.position.copy(p.userData.home); p.position.y += (1 - clamp(k * 1.6)) * 1.2;
        if (shake && k >= 1) { p.position.x += Math.sin(t * 61 + n.length) * 0.012 * shake; p.position.y += Math.abs(Math.sin(t * 47 + n.length * 2)) * 0.015 * shake; }
      }
      fan.spin(spin, speed);
      needle.rotation.z = 1.2 - gv * 2.0 + Math.sin(t * 40) * 0.08 * shake;
    },
  };
}

// ---------------- the stall ----------------
export function signTexture(lines, { w = 1024, h = 300, bg = '#f6ecd2', border = '#7a4a24' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.lineWidth = 22; g.strokeStyle = border; g.strokeRect(11, 11, w - 22, h - 22);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const L of lines) {
      g.font = `900 ${L.size}px Cap, sans-serif`;
      if (L.stroke) { g.lineWidth = L.stroke; g.strokeStyle = INK; g.strokeText(L.text, w / 2, L.y); }
      g.fillStyle = L.color; g.fillText(L.text, w / 2, L.y);
    }
  });
}
export function makeStall() {
  const G = new THREE.Group();
  const table = model('WoodenTable_01', { h: 0.82 }); G.add(table);
  const ts = table.userData.size, hw = Math.max(ts.x, 1.6) / 2, hd = ts.z / 2;
  table.scale.x *= Math.max(1, 1.6 / ts.x);
  const wood = std({ color: 0x8a5a32, roughness: 0.8 });
  for (const [x, z, hgt] of [[-hw, -hd, 2.25], [hw, -hd, 2.25], [-hw, hd, 2.05], [hw, hd, 2.05]]) { const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, hgt, 10), wood)); p.position.set(x, hgt / 2, z); G.add(p); }
  // striped awning with a scalloped front edge
  const aw = canvasTex(1024, 512, (g) => {
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#f6f1e6' : '#d8382c'; g.fillRect(i * 102.4, 0, 102.4, 430); }
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#f6f1e6' : '#d8382c'; g.beginPath(); g.arc(i * 102.4 + 51.2, 430, 51.2, 0, Math.PI); g.fill(); }
  });
  const awning = sh(new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 + 0.4, 1.0), new THREE.MeshStandardMaterial({ map: aw, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 })));
  awning.material.map.wrapS = THREE.ClampToEdgeWrapping;
  awning.position.set(0, 2.18, 0.05); awning.rotation.x = -Math.PI / 2 + 0.32; G.add(awning);
  // main sign on a board above the awning
  const signT = signTexture([
    { text: 'ANGIN ASLI', size: 150, y: 120, color: '#d8382c', stroke: 26 },
    { text: '— PREMIUM —', size: 78, y: 236, color: '#e0a020', stroke: 16 },
  ]);
  const sign = new THREE.Group();
  const board = sh(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 0.05), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: signT, roughness: 0.7 }), wood]));
  sign.add(board);
  for (const s of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), std({ color: 0x5a4632 })); rope.position.set(s * 0.7, 0.43, 0); sign.add(rope); }
  sign.position.set(0, 2.62, 0.45); G.add(sign);
  // small price board leaning on the table front
  const price = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshStandardMaterial({ map: signTexture([{ text: 'RM 9.90', size: 190, y: 140, color: '#2b2026' }, { text: 'SEBEG', size: 110, y: 300, color: '#d8382c' }], { w: 768, h: 420, bg: '#1f3a2a', border: '#7a4a24' }), roughness: 0.9 }));
  price.material.map.needsUpdate = true;
  price.position.set(0.45, 0.5, hd + 0.06); price.rotation.x = -0.12; G.add(price);
  return { group: G, sign, price, top: 0.82, hw, hd };
}
// chalk price sign for the final gag
export function fanSign() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: signTexture([{ text: 'ANGIN TERUS!', size: 120, y: 120, color: '#ffffff', stroke: 18 }, { text: 'RM1 / MINIT', size: 120, y: 280, color: '#ffd23a', stroke: 18 }], { w: 1024, h: 400, bg: '#1f3a2a', border: '#7a4a24' }), roughness: 0.9, side: THREE.DoubleSide }));
  const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8), std({ color: 0x8a5a32 }))); pole.position.y = -0.55;
  const G = new THREE.Group(); G.add(m, pole); m.castShadow = true; return G;
}
// comic sound-word sprite
export function comicText(text, { color = '#ffffff', size = 1, stroke = INK } = {}) {
  const tex = canvasTex(1024, 256, (g) => {
    g.font = `900 150px Cap, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 34; g.strokeStyle = stroke; g.strokeText(text, 512, 134);
    g.fillStyle = color; g.fillText(text, 512, 134);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(size * 4, size, 1); s.userData.base = size; return s;
}
// spark burst sprites (hammering, sparkle on the sign)
export function sparks(scene, n = 14, color = 0xffd23a) {
  const t = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,240,180,.9)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const sp = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.userData.a = i * 2.399; s.userData.v = 0.8 + (i * 0.37) % 0.6; scene.add(s); return s; });
  return {
    sprites: sp,
    burst(at, age, { spread = 0.6, size = 0.06, life = 0.35 } = {}) {
      for (const s of sp) {
        const k = age / life; s.visible = age >= 0 && k < 1; if (!s.visible) continue;
        const a = s.userData.a, v = s.userData.v * spread;
        s.position.set(at.x + Math.cos(a) * v * k, at.y + Math.sin(a) * v * k * 0.8 + 0.3 * k - 0.6 * k * k, at.z + Math.sin(a * 1.7) * v * k * 0.5);
        s.scale.setScalar(size * (1 - k * 0.6)); s.material.opacity = 1 - k;
      }
    },
  };
}
// confetti for the finale
export function confetti(scene, n = 60) {
  const cols = [0xd8382c, 0xffd23a, 0x2f7fe0, 0x3fae5a, 0xf06fa0];
  const items = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshBasicMaterial({ color: cols[i % 5], side: THREE.DoubleSide, toneMapped: false })); scene.add(m); return { m, x: ((i * 0.618) % 1 - 0.5), z: ((i * 0.377) % 1 - 0.5), ph: i * 1.3, v: 0.5 + (i * 0.29) % 0.5 }; });
  return {
    meshes: items.map(i => i.m),
    update(age, at, { w = 3, h = 2.6 } = {}) {
      for (const it of items) {
        it.m.visible = age > 0;
        const y = at.y + h - ((age * it.v * 0.9 + it.ph * 0.13) % 1) * h;
        it.m.position.set(at.x + it.x * w + Math.sin(age * 2 + it.ph) * 0.15, y, at.z + it.z * w * 0.6);
        it.m.rotation.set(age * 5 + it.ph, age * 3 + it.ph, it.ph);
      }
    },
  };
}
