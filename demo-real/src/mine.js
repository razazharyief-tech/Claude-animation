// Props for the landmine short: field, rusty mine, cut-away soil section, boot, dirt blast, warning signs.
import * as THREE from 'three';
import { materials } from './materials.js';
import { glowTexture, rng } from './textures.js';
import { glowSprite } from './props.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rep = [1, 1]) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
};
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- textures ----------
let _soil = null;
function soilCanvas(seed = 4) {
  const r = rng(seed);
  const [c, g] = canvas(512);
  g.fillStyle = '#8b6f4a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 512, y = r() * 512, s = 1 + r() * 5, k = r();
    g.fillStyle = k < 0.45 ? `rgba(70,50,30,${0.15 + r() * 0.3})` : k < 0.8 ? `rgba(170,140,100,${0.12 + r() * 0.25})` : `rgba(110,120,60,${0.15 + r() * 0.2})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3, 0, 7); g.fill();
  }
  return c;
}
function soilTexture(rep) { _soil = _soil || soilCanvas(); return tex(_soil, rep); }

function rustCanvas(amount, seed) {
  const r = rng(seed);
  const [c, g] = canvas(256);
  g.fillStyle = '#5a6236'; g.fillRect(0, 0, 256, 256);          // faded olive paint
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,96,52,${r() * 0.4})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 8, 2 + r() * 8); }
  const n = Math.round(60 + amount * 420);
  for (let i = 0; i < n; i++) {
    const x = r() * 256, y = r() * 256, s = 2 + r() * (6 + amount * 18);
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    const col = r() < 0.5 ? '150,72,30' : r() < 0.5 ? '110,50,24' : '180,100,45';
    gr.addColorStop(0, `rgba(${col},${0.6 + r() * 0.4})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  return c;
}
function rustMat(amount = 0.6, seed = 3) {
  return new THREE.MeshStandardMaterial({ map: tex(rustCanvas(amount, seed)), roughness: 0.85, metalness: 0.35 });
}

// ---------- the field ----------
// hides the stage's shadow-catcher and lays a soil disc with grass tufts on y=0
export function field(scene, { radius = 30, tufts = 1400, area = 7, seed = 2, clear = [] } = {}) {
  scene.traverse(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), new THREE.MeshStandardMaterial({ map: soilTexture([radius / 1.2, radius / 1.2]), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // grass: thin cones, instanced
  const r = rng(seed);
  const geo = new THREE.ConeGeometry(0.012, 0.12, 4); geo.translate(0, 0.06, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const im = new THREE.InstancedMesh(geo, mat, tufts * 5);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  let n = 0;
  for (let i = 0; i < tufts; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * area;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear.some(([cx, cz, cr]) => (x - cx) ** 2 + (z - cz) ** 2 < cr * cr)) continue;
    const hue = r();
    for (let k = 0; k < 5; k++) {
      e.set((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7); q.setFromEuler(e);
      const s = 0.6 + r() * 0.9;
      m.compose(new THREE.Vector3(x + (r() - 0.5) * 0.05, 0, z + (r() - 0.5) * 0.05), q, new THREE.Vector3(s, s * (0.7 + r()), s));
      im.setMatrixAt(n, m);
      im.setColorAt(n, col.setHSL(0.17 + hue * 0.08, 0.45, 0.3 + r() * 0.15));
      n++;
    }
  }
  im.count = n; im.castShadow = true; im.receiveShadow = true;
  g.add(im);
  scene.add(g);
  return g;
}

// ---------- an old pressure mine ----------
// body centre at origin, top of the pressure plate at y = 0.037. .plate moves down to "press".
export function landmine({ rust = 0.6, seed = 3 } = {}) {
  const g = new THREE.Group();
  const body = rustMat(rust, seed), dark = rustMat(Math.min(1, rust + 0.25), seed + 7);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.05, 48), body); g.add(b);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 10, 48), dark); lip.rotation.x = Math.PI / 2; lip.position.y = 0.025; g.add(lip);
  const plate = new THREE.Group(); plate.position.y = 0.025; g.add(plate);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.012, 40), dark); p.position.y = 0.006; plate.add(p);
  for (let i = 0; i < 6; i++) { // ribs on the plate
    const rb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.003, 0.004), dark);
    rb.position.y = 0.013; rb.rotation.y = i * Math.PI / 6; plate.add(rb);
  }
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 20), dark);
  plug.rotation.z = Math.PI / 2; plug.position.set(0.08, 0.0, 0); g.add(plug);
  g.plate = plate; g.plateMesh = p;
  return shadow(g);
}
// a low ring of loose dirt around a half-buried thing
export function dirtMound(r = 0.1, seed = 5) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: soilTexture([1, 1]), roughness: 1 });
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.32, 10, 40), mat);
  t.rotation.x = Math.PI / 2; t.scale.z = 0.45; g.add(t);
  const rr = rng(seed);
  for (let i = 0; i < 14; i++) {
    const a = rr() * Math.PI * 2, d = r * (0.9 + rr() * 0.8);
    const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.008 + rr() * 0.014, 0), mat);
    c.position.set(Math.cos(a) * d, 0.004, Math.sin(a) * d); c.rotation.set(rr() * 3, rr() * 3, 0); g.add(c);
  }
  return shadow(g);
}

// ---------- a lower leg in a hiking boot (sole at y=0, toe along +z) ----------
export function bootLeg() {
  const M = materials();
  const g = new THREE.Group();
  const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.42, 8, 20), M.denim); shin.position.set(0, 0.33, -0.01); g.add(shin);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.068, 0.07, 24), M.denim); cuff.position.set(0, 0.13, -0.01); g.add(cuff);
  const ank = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.11, 24), M.boot); ank.position.set(0, 0.075, -0.01); g.add(ank);
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 20), M.boot); foot.scale.set(1.0, 0.7, 2.3); foot.position.set(0, 0.035, 0.05); g.add(foot);
  const sole = new THREE.Mesh(new THREE.SphereGeometry(0.054, 32, 16), M.sole); sole.scale.set(1.02, 0.3, 2.4); sole.position.set(0, 0.012, 0.05); g.add(sole);
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.006), M.leather); l.position.set(0, 0.07 + i * 0.012, 0.06 - i * 0.012); l.rotation.x = -0.6; g.add(l); }
  return shadow(g);
}

// ---------- cut-away block of soil with the mine sliced in half ----------
// front (cut) face at z=0, top surface y=0. Mine sits `depth` below the surface. .plate / .charge / .fuse / .striker for animation.
export function soilSection({ w = 1.0, h = 0.5, d = 0.6, depth = 0.03, rust = 0.5 } = {}) {
  const g = new THREE.Group();
  // front face texture: layered soil with pebbles and roots
  const r = rng(12);
  const [c, x] = canvas(1024, 512);
  const grd = x.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#5b3f26'); grd.addColorStop(0.35, '#6e4e30'); grd.addColorStop(0.36, '#86643f'); grd.addColorStop(1, '#9a7a52');
  x.fillStyle = grd; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 2500; i++) { x.fillStyle = r() < 0.5 ? `rgba(50,32,18,${r() * 0.35})` : `rgba(190,160,120,${r() * 0.25})`; x.fillRect(r() * 1024, r() * 512, 1 + r() * 4, 1 + r() * 3); }
  for (let i = 0; i < 70; i++) { // pebbles
    const px = r() * 1024, py = 60 + r() * 440, s = 4 + r() * 14;
    x.fillStyle = `rgb(${140 + r() * 40},${130 + r() * 30},${115 + r() * 30})`;
    x.beginPath(); x.ellipse(px, py, s, s * 0.7, r() * 3, 0, 7); x.fill();
    x.strokeStyle = 'rgba(60,45,30,0.6)'; x.lineWidth = 2; x.stroke();
  }
  x.strokeStyle = 'rgba(60,40,22,0.7)'; x.lineWidth = 3;
  for (let i = 0; i < 14; i++) { // roots
    let px = r() * 1024, py = 0; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 40; py += 10 + r() * 22; x.lineTo(px, py); } x.stroke();
  }
  const front = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 1 });
  const side = new THREE.MeshStandardMaterial({ color: 0x6e4e30, roughness: 1 });
  const top = new THREE.MeshStandardMaterial({ map: soilTexture([w * 2, d * 2]), roughness: 1 });
  const blk = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, front, side]);
  blk.position.set(0, -h / 2, -d / 2); blk.receiveShadow = true; blk.castShadow = true; g.add(blk);
  // grass strip along the cut edge
  const gm = new THREE.MeshStandardMaterial({ color: 0x6f7d3a, roughness: 0.9 });
  const rr = rng(3);
  for (let i = 0; i < 160; i++) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.05 + rr() * 0.05, 4), gm);
    const px = (rr() - 0.5) * w; if (Math.abs(px) < 0.12) continue;
    b.position.set(px, 0.03, -rr() * d * 0.9); b.rotation.set((rr() - 0.5) * 0.6, 0, (rr() - 0.5) * 0.6); g.add(b);
  }
  // the sliced mine, drawn on the cut plane (diagram scale is real: 16 cm wide)
  const M = materials();
  const mine = new THREE.Group(); mine.position.y = -depth - 0.05; g.add(mine);  // casing bottom at y = -depth-0.05
  const flat = (wd, ht, mat, px, py, z = 0.004) => { const m = new THREE.Mesh(new THREE.BoxGeometry(wd, ht, z * 2), mat); m.position.set(px, py, 0); return m; };
  const casingM = rustMat(rust, 8);
  const cavityM = new THREE.MeshStandardMaterial({ color: 0x2b2418, roughness: 1 });
  const chargeM = new THREE.MeshStandardMaterial({ color: 0xe0a83a, roughness: 0.6, emissive: 0xff5a10, emissiveIntensity: 0 });
  const fuseM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.35 });
  const detM = new THREE.MeshStandardMaterial({ color: 0xb33a2a, roughness: 0.5, emissive: 0xff3010, emissiveIntensity: 0 });
  mine.add(flat(0.16, 0.05, casingM, 0, 0.025, 0.004));          // casing
  mine.add(flat(0.14, 0.038, cavityM, 0, 0.025, 0.0055));        // hollow
  const charge = flat(0.13, 0.022, chargeM, 0, 0.0175, 0.0065); mine.add(charge);
  const det = flat(0.022, 0.012, detM, 0, 0.032, 0.007); mine.add(det);
  const striker = new THREE.Group(); mine.add(striker);
  striker.add(flat(0.006, 0.014, fuseM, 0, 0.045, 0.0075));
  for (let i = 0; i < 4; i++) striker.add(flat(0.026, 0.002, fuseM, 0, 0.040 + i * 0.003, 0.0072)); // spring coils
  const plate = new THREE.Group(); mine.add(plate);
  plate.add(flat(0.08, 0.01, rustMat(Math.min(1, rust + 0.2), 9), 0, 0.055, 0.0075));
  plate.add(flat(0.006, 0.006, fuseM, 0, 0.0505, 0.0075));
  // faint 3D half behind the cut so the edge reads as an object
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 40, 1, false, Math.PI / 2, Math.PI), casingM);
  back.position.set(0, 0.025, 0); mine.add(back);
  g.mine = mine; g.plate = plate; g.charge = charge; g.chargeM = chargeM; g.det = det; g.detM = detM; g.striker = striker;
  return g;
}

// ---------- dirt + fire blast (everything is a function of t, t<0 = nothing) ----------
const _puff = { t: null };
export function blast({ scale = 1, seed = 7, debris = 90, up = 1 } = {}) {
  const g = new THREE.Group();
  const r = rng(seed);
  const M = materials();
  const flash = glowSprite(0xfff0c0, 0.5 * scale), fire = glowSprite(0xff7a20, 0.8 * scale);
  g.add(fire, flash);
  const light = new THREE.PointLight(0xff8a40, 0, 6 * scale); light.position.y = 0.2 * scale; g.add(light);
  _puff.t = _puff.t || glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const puffs = [];
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _puff.t, color: new THREE.Color().setHSL(0.08, 0.3, 0.32 + r() * 0.15), transparent: true, depthWrite: false, opacity: 0 }));
    const a = r() * Math.PI * 2, sp = r();
    puffs.push({ s, v: new THREE.Vector3(Math.cos(a) * (0.3 + sp * 0.9), (1.2 + r() * 2.6) * up, Math.sin(a) * (0.3 + sp * 0.9)).multiplyScalar(scale), size: (0.4 + r() * 0.6) * scale, delay: r() * 0.12 });
    g.add(s);
  }
  const dmat = new THREE.MeshStandardMaterial({ map: soilTexture([1, 1]), roughness: 1 });
  const rocks = [];
  for (let i = 0; i < debris; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry((0.01 + r() * 0.03) * scale, 0), r() < 0.2 ? M.woodDark : dmat);
    m.castShadow = true;
    const a = r() * Math.PI * 2, spread = Math.pow(r(), 1.5);
    rocks.push({ m, v: new THREE.Vector3(Math.cos(a) * spread * 2.2, (2.5 + r() * 4) * up, Math.sin(a) * spread * 2.2).multiplyScalar(scale), w: [r() * 12, r() * 12] });
    g.add(m);
  }
  g.update = (t) => {
    const on = t >= 0;
    const f = on ? Math.exp(-t * 7) : 0;
    flash.material.opacity = f; flash.scale.setScalar((0.3 + 1.4 * Math.min(1, t * 12)) * scale * (on ? 1 : 0.001));
    flash.position.y = 0.15 * scale;
    const fr = on ? Math.exp(-t * 2.5) : 0;
    fire.material.opacity = fr * 0.9; fire.scale.setScalar((0.4 + 1.8 * Math.min(1, t * 4)) * scale * (on ? 1 : 0.001));
    fire.position.y = (0.2 + t * 0.6) * scale;
    light.intensity = on ? 40 * scale * scale * Math.exp(-t * 4) : 0;
    for (const p of puffs) {
      const tt = t - p.delay;
      if (tt < 0) { p.s.material.opacity = 0; continue; }
      const drag = (1 - Math.exp(-tt * 2.2)) / 2.2;
      p.s.position.set(p.v.x * drag, p.v.y * drag, p.v.z * drag);
      p.s.scale.setScalar(p.size * (0.4 + tt * 1.6));
      p.s.material.opacity = 0.95 * Math.min(1, tt * 10) * Math.exp(-tt * 0.5);
    }
    for (const k of rocks) {
      const tt = Math.max(0, t);
      k.m.visible = on;
      k.m.position.set(k.v.x * tt, Math.max(-0.02, k.v.y * tt - 4.9 * tt * tt * scale), k.v.z * tt);
      k.m.rotation.set(k.w[0] * tt, k.w[1] * tt, 0);
    }
  };
  g.update(-1);
  return g;
}

// ---------- warning sign and marker flag ----------
let _signTex = null;
function signTexture() {
  if (_signTex) return _signTex;
  const [c, g] = canvas(512);
  g.fillStyle = '#c8201c'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 56px Cap, sans-serif'; g.fillText('DANGER', 256, 62);
  g.font = '700 96px Cap, sans-serif'; g.fillText('MINES', 256, 150);
  // skull
  const S = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  S(256, 262, 46, 43); g.fillRect(231, 292, 50, 30);
  g.fillStyle = '#c8201c'; S(240, 260, 12, 14); S(272, 260, 12, 14);
  g.beginPath(); g.moveTo(256, 276); g.lineTo(249, 288); g.lineTo(263, 288); g.fill();
  for (let i = 0; i < 3; i++) g.fillRect(240 + i * 13, 306, 4, 16);
  _signTex = new THREE.CanvasTexture(c); _signTex.colorSpace = THREE.SRGBColorSpace; _signTex.anisotropy = 8;
  return _signTex;
}
export function warningSign() {
  const M = materials();
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 12), M.wood); post.position.y = 0.55; g.add(post);
  // triangle pointing down, like the real minefield markers
  const s = 0.42;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-s, s * 0.5, 0, s, s * 0.5, 0, 0, -s * 0.85, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, -0.05], 2));
  geo.setIndex([0, 2, 1]); geo.computeVertexNormals();
  const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6, side: THREE.DoubleSide }));
  face.position.set(0, 0.92, 0.03); g.add(face);
  const rim = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: 0xffffff })); rim.position.copy(face.position); rim.position.z += 0.001; g.add(rim);
  return shadow(g);
}
export function markerFlag(seed = 1) {
  const M = materials();
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 8), M.wood); stick.position.y = 0.21; g.add(stick);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.42, 0, 0, 0.32, 0, 0.14, 0.37, 0], 3));
  geo.computeVertexNormals();
  const fl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe0281e, roughness: 0.6, side: THREE.DoubleSide }));
  fl.rotation.y = seed * 1.3; g.add(fl);
  return shadow(g);
}

// rust flakes falling off something (positions relative to the group)
export function flakes(n = 40, seed = 4) {
  const r = rng(seed);
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a4420, roughness: 0.9, side: THREE.DoubleSide });
  const items = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.006 + r() * 0.008, 0.004 + r() * 0.006), mat);
    const a = r() * Math.PI * 2, d = 0.04 + r() * 0.04;
    items.push({ m, p: [Math.cos(a) * d, 0.03 + r() * 0.01, Math.sin(a) * d], v: [Math.cos(a) * (0.02 + r() * 0.05), 0.04 + r() * 0.05], t0: r() * 3, w: r() * 10 });
    g.add(m);
  }
  g.update = (t) => {
    for (const k of items) {
      const tt = Math.max(0, t - k.t0);
      k.m.visible = t > k.t0 && tt < 2.2;
      const y = Math.max(0.002, k.p[1] + k.v[1] * tt - 0.25 * tt * tt);
      k.m.position.set(k.p[0] + k.v[0] * tt * Math.cos(k.w), y, k.p[2] + k.v[0] * tt * Math.sin(k.w));
      k.m.rotation.set(tt * k.w, tt * 3, 0);
    }
  };
  return g;
}

export { smoothstep };
