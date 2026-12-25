// "Putri Iklan" — a visual-only stage backdrop (16:9) for the song by Fajar Noor x Eka Gustiwana.
// No lyrics on screen: the cuts follow the song's lines (timed from the karaoke video) and its beat.
// Story: Abang dreams of a shampoo-ad princess, wakes up hugging his bolster. 2D cards in real 3D sets (Poly Haven HDRIs).
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { human, walk, run, ABANG, PUTRI, UNCLE, bolster } from './chars2d.js';
import { A, SUN_RAW, groundedWorld, followSun, smokeTrail } from './world.js';
import * as P from './props_putri.js';
import { makeFan } from './props_angin.js';
import { godRays } from './props_rider.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';
import { DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = [];
export const FADES = [[-2, -1, 0, 1.2], [DUR - 1.8, DUR - 0.2, DUR + 1, DUR + 2]];
Object.assign(SUN_RAW, {
  small_empty_room_4: V(0.809, 0.3, 0.587), sunset_jhbcentral: V(0.720, 0.172, 0.672), wide_street_01: V(0.486, 0.799, 0.353), comfy_cafe: V(0.685, 0.545, 0.484),
  vignaioli_night: V(0.485, 0.4, -0.855), rooftop_night: V(0.683, 0.3, -0.719), kiara_1_dawn: V(0.714, 0.25, 0.693),
});
const HDRIS = Object.keys(SUN_RAW);
export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), rl = new RGBELoader(), tl = new THREE.TextureLoader();
  for (const n of HDRIS) {
    const h = await rl.loadAsync(`assets/hdri/${n}_2k.hdr`); h.mapping = THREE.EquirectangularReflectionMapping; A[n + 'Env'] = pm.fromEquirectangular(h).texture;
    const t = await tl.loadAsync(`assets/hdri/${n}_tonemapped.jpg`); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = window.QUALITY.aniso; A[n + 'Bg'] = t;
  }
}

// ---------- helpers ----------
const memo = (f) => { let v; return (o) => v || (v = f(o)); };
const show = (S, list) => { for (const o of S.all) o.visible = list.includes(o); };
const DOF = (focus, ap = 0.005, mb = 0.014) => ({ focus, aperture: ap, maxblur: mb });
const deg = Math.PI / 180;
const DK = 1.25;
function orbit(c, tgt, yawDeg, dist, h, { lookDy = 0, roll = 0, s } = {}) {
  const y = yawDeg * deg; s = s || [0, 0, 0]; dist *= DK;
  place(c, [tgt.x + Math.sin(y) * dist + s[0], h + s[1], tgt.z + Math.cos(y) * dist + s[2]], [tgt.x, tgt.y + lookDy, tgt.z], roll);
  return c.position.distanceTo(tgt);
}
const pop = (sprite, t, t0, at, { dur = 1.2, size } = {}) => {
  const on = t >= t0 && t < t0 + dur; sprite.visible = on; if (!on) return;
  const k = easeOut(range(t, t0, t0 + 0.14)) * (1 + 0.12 * Math.sin(range(t, t0, t0 + 0.3) * Math.PI)) * (1 - easeIn(range(t, t0 + dur - 0.15, t0 + dur)));
  const b = size ?? sprite.userData.base; sprite.scale.set(b * 4 * k, b * k, 1); sprite.position.copy(at); sprite.material.rotation = 0.05 * Math.sin(t * 3);
};
const pulse = (t, t0, d = 0.3) => Math.sin(range(t, t0, t0 + d) * Math.PI);
const PH = (t) => Math.floor(t * 15) / 15;
const whip = (lt, d = 0.18) => (lt < d ? 1 - lt / d : 0);
// the beat: 124.6 bpm, first downbeat measured at 25.894 s
const BEAT = 0.4818, B0 = 25.894;
const bph = (t) => (((t - B0) / BEAT) % 1 + 1) % 1;                 // 0..1 within a beat
const bpulse = (t, k = 7) => Math.exp(-bph(t) * k);                   // spike on every beat
const bn = (t) => Math.floor((t - B0) / BEAT);                         // beat number
const bounce = (t, amp = 1) => -Math.round(28 * amp * Math.abs(Math.sin(Math.PI * bph(t))));
// lying in bed: rotate a card in its own plane (head towards -x)
const lie = (card, x, y, z) => { card.group.position.set(x, y, z); card.mesh.rotation.z = Math.PI / 2; };
const stand = (card) => { card.mesh.rotation.z = 0; card.mesh.rotation.y = 0; card.lift(0); };

const base = (S, scene) => {
  S.abang = human(ABANG, { shadowW: 0.6 }); S.putri = human(PUTRI, { shadowW: 0.6 }); S.bol = bolster({ shadowW: 0.35 });
  for (const c of [S.abang, S.putri, S.bol]) { scene.add(c.group); S.all.push(c.group); }
  S.hearts = P.particles(scene, 26, 'heart'); S.tw = P.particles(scene, 40, 'twinkle', 0xfff4c0); S.pink = P.particles(scene, 40, 'twinkle', 0xff9ad0);
  S.all.push(...S.hearts.sprites, ...S.tw.sprites, ...S.pink.sprites);
};
function baseSet(name, rot, opts, extra) {
  return memo(({ makeStage }) => {
    const scene = makeStage({ shadowSize: 6 });
    groundedWorld(scene, name, { rot, height: 1.6, radius: 40, extent: 7, ...opts });
    const S = { scene, T: {}, all: [] }; base(S, scene);
    const tint = opts.cardTint; if (tint) for (const c of [S.abang, S.putri, S.bol]) c.tint(tint);
    if (extra) extra(S, scene);
    for (const v of Object.values(S.T)) { scene.add(v); S.all.push(v); }
    return S;
  });
}
function customSet(build) {
  return memo(({ makeStage }) => {
    const scene = makeStage({ shadowSize: 6 }); scene.userData.sky.visible = false;
    scene.traverse(o => { if (o.material?.isShadowMaterial) o.visible = false; if (o.isHemisphereLight) o.intensity = 0.3; });
    scene.userData.sunDir = V(-0.45, 0.8, 0.55).normalize();
    const S = { scene, T: {}, all: [] }; base(S, scene); build(S, scene);
    for (const v of Object.values(S.T)) { scene.add(v); S.all.push(v); }
    return S;
  });
}
function shot(SET, fn, fov = 32) {
  return ({ makeStage }) => {
    const S = SET({ makeStage }); const c = cam(fov);
    return { scene: S.scene, camera: c, update(lt, t) { c.fov = fov; for (const k of ['abang', 'putri', 'bol']) { stand(S[k]); S[k].group.rotation.set(0, 0, 0); S[k].group.scale.setScalar(1); } return fn(S, c, lt, t); } };
  };
}
const face = (S, c, ...ks) => ks.forEach(k => S[k].face(c));
const head = (card, dy = 1.42) => card.group.position.clone().add(V(0, dy, 0));

// ================= SETS =================
// night outside: sleepy moon over the vineyard houses
const NIGHT = baseSet('vignaioli_night', -Math.PI / 2, { envI: 0.7, sunI: 0.5, sunCol: 0xb8c8ff, cardTint: [0.8, 0.82, 0.95] }, (S, scene) => {
  S.moon = P.moon(scene, 6); S.all.push(S.moon);
  S.stars = Array.from({ length: 50 }, (_, i) => { const s = P.glow(scene, 'rgba(255,255,255,1)', 0.25); s.position.set(-16 + (i * 37) % 32, 13 + (i * 13) % 10, -20 - (i % 5)); S.all.push(s); return s; });
  S.meteor = P.glow(scene, 'rgba(200,230,255,1)', 1.0); S.all.push(S.meteor);
  S.clouds = [0, 1, 2].map(i => { const c = P.cloud(scene, { size: 1.6, color: 0x8a90b8, seed: i + 2, op: 0.55 }); S.all.push(c); return c; });
});
// the bedroom, at night and in the morning
const roomExtra = (morning) => (S, scene) => {
  S.bed = makeBed(); S.bed.position.set(0, 0, -0.3); scene.add(S.bed);
  S.lamp = new THREE.PointLight(0xffb070, morning ? 0 : 3, 5, 2); S.lamp.position.set(-1.6, 1.3, 0.3); scene.add(S.lamp);
  S.moonlight = new THREE.PointLight(0x7a9aff, morning ? 0 : 4, 6, 2); S.moonlight.position.set(1.5, 2.0, 1.2); scene.add(S.moonlight);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.7 })); cab.position.set(1.7, 0.45, -1.4); cab.castShadow = cab.receiveShadow = true; scene.add(cab);
  S.bubble = P.bubble(scene); S.all.push(S.bubble);
  S.zz = [0, 1, 2].map(() => { const z = P.comicText('Z', { size: 0.28, color: '#dfe8ff' }); scene.add(z); S.all.push(z); return z; });
  S.rooster = P.rooster(); scene.add(S.rooster.group); S.all.push(S.rooster.group);
  S.rays = godRays(scene, 11, 0xffe0a0); S.all.push(S.rays.group);
  S.T.kuku = P.comicText('KUKURUYUUUK!', { color: '#ffd23a', size: 0.3 });
  S.T.pop = P.comicText('POP!', { color: '#ffffff', size: 0.4 });
};
function makeBed() {
  const G = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o), sh = (m) => { m.castShadow = m.receiveShadow = true; return m; };
  const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 1.1), std({ color: 0x6a4a32, roughness: 0.8 }))); frame.position.y = 0.14; G.add(frame);
  const head = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 1.1), std({ color: 0x5a3a26, roughness: 0.8 }))); head.position.set(-1.05, 0.45, 0); G.add(head);
  const mat = sh(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.05), std({ color: 0xe8e4da, roughness: 0.95 }))); mat.position.y = 0.37; G.add(mat);
  const pillow = sh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.75), std({ color: 0xf6f2ea }))); pillow.position.set(-0.75, 0.52, 0); G.add(pillow);
  const blanket = sh(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 1.08), std({ color: 0xd85a8a, roughness: 0.95 }))); blanket.position.set(0.5, 0.49, 0); G.add(blanket);
  return G;
}
const ROOMN = baseSet('small_empty_room_4', Math.PI, { envI: 0.35, sunI: 0.4, sunCol: 0x8aa0ff, tint: [0.32, 0.38, 0.6], cardTint: [0.72, 0.76, 0.95] }, roomExtra(false));
const ROOMD = baseSet('small_empty_room_4', Math.PI, { envI: 0.9, sunI: 2.2, sunCol: 0xffd8a0, tint: [1.0, 0.95, 0.88] }, roomExtra(true));
// dreamland: a pink dawn with clouds, a giant fan (the ad crew), the floating bed
const DREAM = baseSet('kiara_1_dawn', 0, { envI: 1.0, sunI: 2.0, sunCol: 0xffc8d8, tint: [1.08, 0.9, 1.1], extent: 9 }, (S, scene) => {
  S.bed = makeBed(); scene.add(S.bed); S.all.push(S.bed);
  S.clouds = Array.from({ length: 10 }, (_, i) => { const c = P.cloud(scene, { size: 0.9 + (i % 3) * 0.4, color: i % 2 ? 0xffe6f4 : 0xffffff, seed: i + 1 }); S.all.push(c); return c; });
  S.fan = makeFan({ radius: 0.7, color: 0x2a2a30, bladeColor: 0x9aa0aa, standH: 1.2, stand: 'pedestal' }); scene.add(S.fan.group); S.all.push(S.fan.group);
  S.rays = godRays(scene, 13, 0xffe6f0); S.all.push(S.rays.group);
  S.halo = P.glow(scene, 'rgba(255,235,245,1)', 3); S.all.push(S.halo);
  S.eyes = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.heartTex(), transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); S.all.push(s); return s; });
  S.trails = [0, 1].map(() => { const tr = smokeTrail(scene, { n: 16, size: 0.08, life: 0.6, color: 0xff9ac8 }); S.all.push(...tr.sprites); return tr; });
  S.boom = P.particles(scene, 40, 'heart'); S.all.push(...S.boom.sprites);
  S.T.poof = P.comicText('POOF!', { color: '#ffffff', size: 0.4 });
});
// the TV-ad studio: pink gradient cyclorama, glossy floor, pedestal, spotlights, bokeh
const STUDIO = customSet((S, scene) => {
  scene.background = P.canvasTex(1024, 576, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a2a8a'); gr.addColorStop(0.55, '#e06ab0'); gr.addColorStop(1, '#ffc0dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.globalAlpha = 0.18; g.fillStyle = i % 3 ? '#fff' : '#ffe08a'; g.beginPath(); g.arc((i * 211) % w, (i * 97) % (h * 0.7), 10 + (i % 5) * 9, 0, 7); g.fill(); } });
  scene.environment = A.comfy_cafeEnv; scene.environmentIntensity = 0.8;
  scene.fog = new THREE.Fog(0xf0a0cc, 7, 22);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshPhysicalMaterial({ color: 0xf6d0ec, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  S.ped = P.makePedestal(); scene.add(S.ped); S.all.push(S.ped);
  S.bottle = P.makeBottle(); S.bottle.scale.setScalar(2.2); scene.add(S.bottle); S.all.push(S.bottle);
  S.fan = makeFan({ radius: 0.6, color: 0x2a2a30, bladeColor: 0x9aa0aa, standH: 1.1, stand: 'pedestal' }); scene.add(S.fan.group); S.all.push(S.fan.group);
  S.rays = godRays(scene, 15, 0xfff0f8); S.all.push(S.rays.group);
  S.spots = [0xff6ab0, 0x9a7aff, 0xffe08a].map((c, i) => { const l = new THREE.SpotLight(c, 30, 14, 0.45, 0.6, 1.2); l.position.set(-3 + i * 3, 5, 2.5); scene.add(l, l.target); return l; });
  S.key = scene.userData.key; S.key.intensity = 1.6; S.key.position.set(-2, 6, 4);
  S.flare = P.glow(scene, 'rgba(255,250,240,1)', 2); S.all.push(S.flare);
  S.rooster = P.rooster(); scene.add(S.rooster.group); S.all.push(S.rooster.group);
  S.T.ting = P.comicText('TING!', { color: '#ffffff', size: 0.3, stroke: '#d8327a' });
  S.T.whap = P.comicText('PAP!', { color: '#ffd23a', size: 0.45 });
});
// the mamak / cafe with the TV
const MAMAK = baseSet('comfy_cafe', 0, { envI: 0.9, sunI: 1.2, sunCol: 0xffe0b8 }, (S, scene) => {
  S.tv = P.makeTV({ w: 1.5, h: 0.85, stand: true }); S.tv.group.position.set(-1.6, 1.35, -0.2); S.tv.group.rotation.y = Math.PI / 2; scene.add(S.tv.group);
  const tvTable = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.62, 1.6), new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.7 })); tvTable.position.set(-1.65, 0.31, -0.2); tvTable.castShadow = tvTable.receiveShadow = true; scene.add(tvTable);
  S.sofa = P.makeSofa(0xc8404a); S.sofa.position.set(1.0, 0, -0.2); S.sofa.rotation.y = -Math.PI / 2; scene.add(S.sofa);
  S.uncle = human(UNCLE, { shadowW: 0.55 }); scene.add(S.uncle.group); S.all.push(S.uncle.group);
  S.table = P.makeTable(); S.table.position.set(-0.7, 0, 1.3); scene.add(S.table);
  S.cup = S.table.userData.cup;
  S.T.ehh = P.comicText('EHH?!', { color: '#ffd23a', size: 0.36 });
});
// the street with the giant billboard ad and a lamppost
const STREET = baseSet('wide_street_01', -Math.PI / 2, { envI: 1.0, sunI: 2.6, extent: 9 }, (S, scene) => {
  S.bb = P.makeBillboard(); S.bb.group.position.set(0.5, 4.4, -4.5); scene.add(S.bb.group);
  S.post = P.makeLamppost(); S.post.position.set(1.4, 0, 0.2); scene.add(S.post);
  S.dust = smokeTrail(scene, { n: 14, size: 0.3, life: 0.6, color: 0xd8d0c0 }); S.all.push(...S.dust.sprites);
  S.T.bonk = P.comicText('BONK!', { color: '#ffd23a', size: 0.45 });
});
// rooftop disco
const ROOF = baseSet('rooftop_night', Math.PI / 2, { envI: 0.6, sunI: 0.7, sunCol: 0xffb0d8, cardTint: [0.95, 0.88, 1.0] }, (S, scene) => {
  S.disco = P.discoBall(scene); S.all.push(S.disco.group, ...S.disco.beams);
  S.conf = (function () { const cols = [0xff3a8a, 0xffd23a, 0x3ad8ff, 0x8a5aff, 0x3aff8a]; const items = Array.from({ length: 90 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshBasicMaterial({ color: cols[i % 5], side: THREE.DoubleSide, toneMapped: false })); scene.add(m); S.all.push(m); return { m, x: ((i * 0.618) % 1 - 0.5), z: ((i * 0.377) % 1 - 0.5), ph: i * 0.73, v: 0.6 + (i * 0.29) % 0.6 }; });
    return { update(age, at, { w = 5, h = 3.5, op = 1 } = {}) { for (const it of items) { it.m.visible = op > 0 && age > 0; const y = at.y + h - ((age * it.v * 0.5 + it.ph * 0.13) % 1) * h; it.m.position.set(at.x + it.x * w + Math.sin(age * 2 + it.ph) * 0.15, y, at.z + it.z * w * 0.6); it.m.rotation.set(age * 5 + it.ph, age * 3 + it.ph, it.ph); } } }; })();
  S.rooster = P.rooster(); S.rooster.tint([0.95, 0.88, 1.0]); scene.add(S.rooster.group); S.all.push(S.rooster.group);
  S.party = [0xff3a8a, 0x3ad8ff, 0xffd23a].map((c, i) => { const l = new THREE.PointLight(c, 0, 8, 2); scene.add(l); return l; });
  S.spot = new THREE.SpotLight(0xfff4e0, 0, 12, 0.3, 0.5, 1); S.spot.position.set(0, 6, 1); scene.add(S.spot, S.spot.target);
});
// outer space: stars, the sleepy moon
const SPACE = customSet((S, scene) => {
  scene.background = new THREE.Color(0x05040c); scene.environment = A.rooftop_nightEnv; scene.environmentIntensity = 0.6;
  const n = 1500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 40; pos.set([Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, sizeAttenuation: true, toneMapped: false })));
  for (const [c, x, y] of [['rgba(255,90,200,1)', -10, 4], ['rgba(90,140,255,1)', 12, -3], ['rgba(160,90,255,1)', 2, 10]]) { const s = P.glow(scene, c, 18); s.position.set(x, y, -30); s.material.opacity = 0.35; }
  S.moon = P.moon(scene, 6); S.all.push(S.moon);
  S.eyes = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.heartTex(), transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); S.all.push(s); return s; });
  S.trails = [0, 1].map(() => { const tr = smokeTrail(scene, { n: 20, size: 0.25, life: 0.9, color: 0xff9ac8 }); S.all.push(...tr.sprites); return tr; });
});
// sunrise over the city (the sun wears sunglasses)
const DAWN = baseSet('sunset_jhbcentral', -Math.PI / 2, { envI: 0.85, sunI: 1.8, sunCol: 0xffc890 }, (S, scene) => {
  S.sun = P.sunFace(scene, 7.5); S.all.push(S.sun);
  S.sunGlow = P.glow(scene, 'rgba(255,200,120,1)', 9); S.all.push(S.sunGlow);
  S.rooster = P.rooster(); scene.add(S.rooster.group); S.all.push(S.rooster.group);
  S.T.kuku = P.comicText('KUKURUYUUUK!', { color: '#ffd23a', size: 0.3 });
});

// ================= SHOTS =================
// --- INTRO 0 - 18: the sleepy moon, then Abang snoring ---
const sMoon = shot(NIGHT, (S, c, lt, t) => {
  show(S, [S.moon, S.meteor, ...S.stars, ...S.clouds]);
  const k = easeInOut(range(t, 0, 8.7));
  S.moon.position.set(2, 17, -22); S.moon.material.rotation = 0.06 * Math.sin(t * 0.8);
  S.stars.forEach((s, i) => { s.material.opacity = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); });
  S.clouds.forEach((cl, i) => cl.position.set(-12 + i * 9 + t * 0.4, 15 + i * 1.3, -20 - i * 2));
  const mk = range(t, 5.0, 6.4); S.meteor.visible = mk > 0 && mk < 1; S.meteor.position.set(lerp(-10, 6, mk), lerp(22, 17, mk), -22); S.meteor.scale.setScalar(1.5 * Math.sin(Math.PI * mk));
  place(c, [0, lerp(1.6, 2.2, k), 4], [lerp(1.8, 0.5, k), lerp(16.5, 5.0, k), -20]);
  return { dof: DOF(25, 0.0008), bloom: 0.9, exposure: 0.9, grade: { sat: 1.05, tint: [0.92, 0.95, 1.1] }, fx: { vig: 0.5 } };
});
const sleepPose = (t, o = {}) => ({ ph: PH(t), facing: 0, expr: 'blink', armR: [1.25, -1.2], armL: [1.1, -0.9], legL: [0.05, 0.1], legR: [-0.05, 0.05], ...o });
const sSleep = shot(ROOMN, (S, c, lt, t) => {
  show(S, [S.abang.group, S.bol.group, ...S.zz]);
  lie(S.abang, 0.8, 0.68, -0.3); lie(S.bol, 0.45, 0.9, -0.42);
  const snore = 0.5 + 0.5 * Math.sin((t - B0) / (BEAT * 4) * Math.PI * 2);
  S.abang.set(sleepPose(t, { mouth: 0.3 + snore * 0.5 })); S.bol.set({ ph: PH(t) });
  S.zz.forEach((z, i) => { const a = ((t * 0.35 + i / 3) % 1); z.visible = true; z.position.set(-0.6 + a * 0.5, 1.0 + a * 1.1, -0.2); z.scale.set(1.12 * (0.5 + a), 0.28 * (0.5 + a), 1); z.material.opacity = Math.sin(Math.PI * a); z.material.rotation = 0.3 * Math.sin(t * 2 + i); });
  const k = easeInOut(range(t, 8.7, 18.0));
  const d = orbit(c, V(0, 0.75, -0.3), lerp(-25, 12, k), lerp(3.6, 2.2, k), lerp(2.0, 1.3, k), { s: shake(t, 0.25) });
  followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 0.9, grade: { sat: 0.95, tint: [0.88, 0.92, 1.12] }, fx: { flash: whip(lt) * 0.4, flashCol: [0.6, 0.7, 1], vig: 0.5 } };
});
// close-up: the snot bubble grows and shrinks with each snore, then balloons — POP (18 - 30.4)
const sSnore = shot(ROOMN, (S, c, lt, t) => {
  show(S, [S.abang.group, S.bol.group, S.bubble, S.T.pop, ...S.hearts.sprites]);
  lie(S.abang, 0.8, 0.68, -0.3); lie(S.bol, 0.45, 0.9, -0.42);
  const per = BEAT * 4, sn = 0.5 + 0.5 * Math.sin((t - B0) / per * Math.PI * 2);
  const grow = t > 26.4 ? easeIn(range(t, 26.4, 30.0)) : 0, popped = t >= 30.0;
  S.abang.set(sleepPose(t, { expr: t > 22.8 ? 'bliss' : 'blink', mouth: t > 22.8 ? 0 : 0.2 + sn * 0.4 }));
  S.bol.set({ ph: PH(t) });
  const nose = V(-0.8 + 0.42, 0.68 + 0.08, -0.12);
  S.bubble.visible = !popped; S.bubble.position.copy(nose).add(V(0.05 + grow * 0.3, 0.05 + grow * 0.45, 0.1));
  S.bubble.scale.setScalar(0.06 + sn * 0.1 + grow * 1.1);
  if (t > 22.8) S.hearts.float(V(-0.3, 0.9, -0.2), t, { w: 0.6, h: 1.2, d: 0.3, size: 0.09, speed: 0.35, op: popped ? 0 : 1 }); else S.hearts.hide();
  pop(S.T.pop, t, 30.0, nose.clone().add(V(0.4, 0.6, 0.3)), { dur: 0.4, size: 0.3 });
  const k = easeInOut(range(t, 18.0, 30.4));
  const d = orbit(c, V(-0.25, 0.85 + grow * 0.3, -0.2), lerp(8, -6, k), lerp(1.2, 1.0, k) + grow * 0.6, 0.95 + grow * 0.3, { s: shake(t, 0.2) });
  followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.012), bloom: 0.5 + grow * 0.4, exposure: 0.95, grade: { sat: 1.0, tint: [0.9, 0.93, 1.1] }, fx: { flash: pulse(t, 30.0, 0.4) * 0.9, flashCol: [1, 0.85, 0.95], ca: grow * 0.004, vig: 0.5 } };
});
// --- VERSE: the bed flies up into dreamland (30.4 - 38.2) ---
const sFly = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.bed, S.abang.group, S.bol.group, ...S.clouds, ...S.pink.sprites]);
  const k = range(t, 30.4, 38.2), y = 3 + Math.sin(t * 1.2) * 0.25;
  S.bed.position.set(0, y, 0); S.bed.rotation.set(0.04 * Math.sin(t * 1.5), 0, 0.05 * Math.sin(t * 1.1));
  lie(S.abang, 0.8, y + 0.68, 0); lie(S.bol, 0.45, y + 0.9, -0.12);
  S.abang.mesh.rotation.z = Math.PI / 2 + S.bed.rotation.z; S.bol.mesh.rotation.z = Math.PI / 2 + S.bed.rotation.z;
  S.abang.set(sleepPose(t, { expr: 'bliss' })); S.bol.set({ ph: PH(t) });
  S.clouds.forEach((cl, i) => cl.position.set(((i * 2.3 - t * 1.4) % 16 + 16) % 16 - 8, i % 2 ? 0.6 + (i % 3) * 0.4 : 4.6 + (i % 3) * 0.6, -4.5 - (i % 3) * 2.0));
  S.pink.float(V(0, y - 0.5, 0), t, { w: 5, h: 3, d: 3, size: 0.07, speed: 0.2 });
  const d = orbit(c, V(0, y + 0.6, 0), lerp(-20, 20, easeInOut(k)), lerp(3.2, 2.6, k), y + lerp(0.3, 1.3, k), { s: shake(t, 0.3) });
  followSun(S.scene, V(0, y, 0));
  return { dof: DOF(d, 0.003), bloom: 0.8, exposure: 1.05, grade: { sat: 1.15, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt, 0.5) * 0.9, flashCol: [1, 0.85, 0.95], vig: 0.35 } };
});
// he wakes in the dream, sees a glow... the princess appears (38.2 - 45.8)
const sSee = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.bed, S.abang.group, S.putri.group, S.rays.group, S.halo, ...S.clouds, ...S.hearts.sprites, ...S.pink.sprites]);
  S.bed.position.set(0, 0, 0); S.bed.rotation.set(0, 0, 0);
  const up = easeInOut(range(t, 38.4, 39.6)), love = t > 42.4;
  S.abang.group.position.set(0.2, 0.2, 0.1);
  S.abang.set({ ph: PH(t), facing: -0.5, expr: love ? 'love' : t < 39.6 ? 'blink' : t < 41.6 ? 'squint' : 'shock', tilt: (1 - up) * 0.3, sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: t > 39.8 && t < 41.2 ? [-2.6, -0.4] : [0.3, -0.3], armL: [-0.3, 0.3] });
  const ap = easeOut(range(t, 41.6, 43.2));
  S.putri.group.position.set(-3.6, 0, -3.2); S.putri.group.scale.setScalar(0.0001 + ap);
  S.putri.set({ ph: PH(t), facing: 0.3, expr: 'happy', wind: 0.6, windDir: 1, armR: [0.6, -0.4] });
  S.rays.group.position.set(-3.6, 4.5, -3.4); S.rays.update(t, ap); S.halo.position.set(-3.6, 1.1, -3.5); S.halo.scale.setScalar(3 * ap + 0.001); S.halo.material.opacity = ap;
  if (love) S.hearts.burst(head(S.abang, 1.1), t - 42.4, { spread: 1.1, size: 0.12, life: 1.6 }); else S.hearts.hide();
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.8, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(-2, 0, -2), t, { w: 6, h: 3, d: 3, size: 0.06, speed: 0.2 });
  const k = easeInOut(range(t, 38.2, 45.8));
  const d = orbit(c, V(lerp(0.2, -0.8, k), 1.0, lerp(0.1, -0.7, k)), lerp(35, 55, k), lerp(2.4, 3.4, k), 1.2, { s: shake(t, 0.25) });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.7 + ap * 0.4, exposure: 1.05, grade: { sat: 1.15, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt) * 0.5, vig: 0.35 } };
});
// she walks towards him in slow motion, hair flowing — the crew's giant fan in shot (45.8 - 50.8)
const sWalk = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.putri.group, S.fan.group, S.rays.group, ...S.clouds, ...S.pink.sprites, ...S.tw.sprites]);
  const k = range(t, 45.8, 50.8);
  S.putri.group.position.set(0, 0, lerp(-1.2, 0.6, k));
  S.putri.set({ ph: PH(t), ...walk(t * 0.45, 0.25, 0.6), expr: 'happy', wind: 1, windDir: 1, look: 0 });
  S.fan.group.position.set(-1.6, 0, S.putri.group.position.z + 0.3); S.fan.group.rotation.y = Math.PI / 2 - 0.2; S.fan.spin(t * 40, 40);
  S.rays.group.position.set(0.5, 5, -4); S.rays.update(t, 1);
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.8, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.07, speed: 0.25 });
  S.tw.along([0, 1, 2, 3, 4, 5].map(i => head(S.putri, 1.4).add(V(0.25 + i * 0.12, -0.05 - i * 0.05, 0.05))), t, { size: 0.12 });
  const d = orbit(c, V(0.1, 1.15, S.putri.group.position.z), lerp(12, -8, easeInOut(k)), lerp(3.2, 2.4, k), 0.7, { lookDy: 0.15 });
  face(S, c, 'putri'); followSun(S.scene, S.putri.group.position);
  return { dof: DOF(d, 0.006), bloom: 0.9, exposure: 1.1, grade: { sat: 1.2, tint: [1.08, 0.95, 1.06] }, fx: { flash: whip(lt) * 0.6, flashCol: [1, 0.9, 0.95], vig: 0.3 } };
});
// two-shot: she reaches out, he puckers up... (50.8 - 58.4) then glitch: it was a dream
const sReach = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.abang.group, S.putri.group, S.halo, ...S.clouds, ...S.hearts.sprites, ...S.pink.sprites]);
  const lean = easeInOut(range(t, 53.4, 56.4));
  S.abang.group.position.set(-0.55 + lean * 0.12, 0, 0); S.putri.group.position.set(0.55, 0, 0);
  S.abang.set({ ph: PH(t), facing: 0.8, expr: t > 54 ? 'blink' : 'love', lean: 0.12 * lean, mouth: t > 53.4 ? 0.35 : 0, armL: [-0.6, -0.3], armR: [-1.0 - lean, -0.4] });
  S.putri.set({ ph: PH(t), facing: -0.8, expr: 'happy', wind: 0.5, windDir: -1, armL: [0.3, -0.2], armR: [-1.2 * easeOut(range(t, 50.9, 52.0)), -0.2] });
  S.halo.position.set(0.55, 1.6, -0.6); S.halo.scale.setScalar(2.2); S.halo.material.opacity = 0.6;
  S.hearts.float(V(0, 0.8, 0), t, { w: 1.6, h: 1.6, d: 0.6, size: 0.08, speed: 0.3 });
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.8, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  const k = easeInOut(range(t, 50.8, 58.4));
  const d = orbit(c, V(0, 1.4, 0), lerp(-4, 4, k), lerp(2.6, 1.3, k), 1.45, { s: shake(t, 0.2) });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  const gl = t > 56.6 ? range(t, 56.6, 57.6) : 0;
  return { dof: DOF(d, 0.006), bloom: 0.8 + gl, exposure: 1.05 + gl * 0.6, grade: { sat: 1.15 - gl * 0.6, tint: [1.06, 0.94, 1.06] }, fx: { glitch: gl * 1.2 + (t > 56.6 && t < 56.8 ? 0.8 : 0), ca: gl * 0.01, flash: easeIn(range(t, 57.6, 58.4)), flashCol: [1, 1, 1], vig: 0.3 } };
});
// morning: he is kissing the bolster. The rooster crows. (58.4 - 62.2)
const sWake = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.abang.group, S.bol.group, S.rooster.group, S.rays.group, S.T.kuku, ...S.hearts.sprites]);
  const shock = t > 59.6;
  lie(S.abang, 0.8, 0.68, -0.3); lie(S.bol, 0.45, 0.9, -0.42);
  S.abang.set(sleepPose(t, { expr: shock ? 'shock' : 'blink', mouth: shock ? 0.8 : 0.35, headDy: shock ? -14 : 0 }));
  S.bol.set({ ph: PH(t), face: true });
  const crow = t > 58.7 && t < 59.9 ? 1 : 0;
  S.rooster.group.position.set(1.7, 0.9, -1.4); S.rooster.set({ ph: PH(t), crow, facing: -1, bob: crow ? Math.round(Math.sin(t * 30) * 6) : 0 });
  pop(S.T.kuku, t, 58.75, V(1.5, 2.15, -1.2), { dur: 1.3, size: 0.26 });
  S.rays.group.position.set(2.2, 3.4, -1.6); S.rays.group.rotation.z = 0.5; S.rays.update(t, 1);
  if (shock) S.hearts.burst(V(-0.3, 1.0, -0.2), t - 59.6, { spread: 0.8, size: 0.08, life: 1.2, grav: 1.4 }); else S.hearts.hide();
  const k = easeInOut(range(t, 58.4, 62.2));
  const d = orbit(c, V(0.1, 0.9, -0.4), lerp(-10, 8, k), lerp(2.9, 2.5, k), 1.4, { s: shake(t, shock ? 0.8 : 0.3) });
  S.rooster.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.6, exposure: 1.05, grade: { sat: 1.05, tint: [1.06, 1.0, 0.92] }, fx: { flash: whip(lt, 0.4) * 0.9, flashCol: [1, 1, 1], ca: shock ? 0.003 : 0 } };
});
// the sun rises — with sunglasses — and winks; Abang stretches (62.2 - 66.4)
const sSun = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.abang.group]);
  const k = easeOut(range(t, 62.2, 64.6));
  S.sun.position.set(-2.5, lerp(-1.5, 4.0, k), -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: t > 64.7 && t < 65.5 ? 1 : 0 });
  const st = easeInOut(range(t, 63.2, 64.4));
  S.abang.group.position.set(0.8, 0, 0);
  S.abang.set({ ph: PH(t), facing: -0.2, expr: t > 64.4 ? 'happy' : 'blink', mouth: t > 63.4 && t < 64.4 ? 0.9 : 0, armL: [-0.3 - 2.6 * st, 0.2], armR: [0.3 + 2.6 * st, -0.2], headDy: -8 * st });
  const kk = easeInOut(range(t, 62.2, 66.4));
  const d = orbit(c, V(0.2, lerp(2.2, 1.3, kk), 0), 10, lerp(5.0, 3.6, kk), lerp(1.0, 1.2, kk), { s: shake(t, 0.2) });
  S.abang.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: lerp(0.8, 1.05, k), grade: { sat: 1.15, tint: [1.1, 0.96, 0.88] }, fx: { flash: whip(lt) * 0.6, vig: 0.4 } };
});

// --- CHORUS 1 (66.4 - 95.4): the parody shampoo ad ---
const studioReset = (S, t) => {
  S.ped.visible = false; S.bottle.visible = false;
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8); l.intensity = 30; });
};
// one touch and he vibrates like a phone (66.4 - 70.2)
const sTouch = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t);
  show(S, [S.abang.group, S.putri.group, ...S.hearts.sprites, ...S.tw.sprites]);
  const touched = t > 67.0, vib = touched ? 1 : 0;
  S.abang.group.position.set(-0.45, 0, 0); S.putri.group.position.set(0.5, 0, 0);
  S.abang.set({ ph: PH(t), facing: 0.6, expr: touched ? 'love' : 'shock', dx: vib * Math.round(Math.sin(t * 90) * 14), dy: vib * Math.round(Math.cos(t * 77) * 6), armL: [-0.5 - vib * 0.6, 0.6], armR: [0.5 + vib * 0.6, -0.6], tilt: vib * 0.04 * Math.sin(t * 60) }, true);
  S.putri.set({ ph: PH(t), facing: -0.6, expr: 'happy', wind: 0.4, windDir: -1, armR: [-1.4 * easeOut(range(t, 66.5, 67.0)), -0.3], prop: t > 66.9 ? 'finger' : null });
  if (touched) S.hearts.burst(head(S.abang, 1.0), t - 67.05, { spread: 1.4, size: 0.12, life: 1.8 }); else S.hearts.hide();
  S.tw.swirl(V(-0.45, 0, 0), t, { r: 0.6, h: 1.8, size: 0.08, op: vib });
  const k = easeInOut(range(t, 66.4, 70.2));
  const d = orbit(c, V(0, 1.2, 0), lerp(-12, 10, k), lerp(2.8, 2.2, k), 1.3, { s: shake(t, 0.3 + vib * 1.5) });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.7 + pulse(t, 67.0, 0.2) * 0.4, flashCol: [1, 0.8, 0.9], ca: vib * 0.006 } };
});
// his heart-eyes pop out and rocket into the sky (70.2 - 73.8)
const sEyes = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.abang.group, ...S.eyes, ...S.trails.flatMap(x => x.sprites), ...S.clouds, ...S.boom.sprites, ...S.tw.sprites]);
  S.abang.group.position.set(0, 0, 0);
  const go = range(t, 70.6, 73.0), out = t > 70.6;
  S.abang.set({ ph: PH(t), facing: 0, expr: out ? 'blink' : 'love', mouth: out ? 0.9 : 0.2, armL: [-0.6, 0.5], armR: [0.6, -0.5] });
  const eyeAt = (i, tt) => { const g = clamp((tt - 70.6) / 2.4), e = g * g; return V((i ? 0.13 : -0.13) + (i ? 1 : -1) * 0.25 * g + Math.sin(tt * 9 + i * 3) * 0.08 * g, 1.42 + e * 8.2, 0.1); };
  S.eyes.forEach((s, i) => { s.visible = out && go < 1; const p = eyeAt(i, t); s.position.copy(p); s.scale.setScalar(0.3 + go * 0.5); s.material.rotation = Math.sin(t * 12 + i) * 0.3; });
  S.trails.forEach((tr, i) => tr.update(t, (tt) => eyeAt(i, tt), { on: out && go < 1 ? 1 : 0, opacity: 0.45, rise: 0, drift: [0, -0.3, 0], grow: 2 }));
  S.clouds.forEach((cl, i) => cl.position.set(-7 + i * 1.6, 3 + (i % 3) * 2.5, -8 - (i % 2) * 2));
  if (t > 73.0) { S.boom.burst(V(0, 9.6, 0.1), t - 73.0, { spread: 2.5, size: 0.35, life: 1.0, grav: 0.5 }); S.tw.burst(V(0, 9.6, 0.1), t - 73.0, { spread: 3, size: 0.3, life: 0.9 }); } else { S.boom.hide(); S.tw.hide(); }
  const ey = out ? eyeAt(0, Math.min(t, 72.95)).y : 1.42, camY = Math.max(1.3, ey - 1.2);
  place(c, [0.3, camY + shake(t, 0.3)[1], 3.0], [0, Math.max(1.35, ey - 0.2), 0]);
  S.abang.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(3.0, 0.002), bloom: 0.7 + (t > 73 ? 0.5 : 0), exposure: 1.0, grade: { sat: 1.2, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 73.0, 0.3) * 0.4, flashCol: [1, 0.8, 0.9], speed: go > 0.1 && go < 1 ? 0.3 : 0 } };
}, 32);
// glam: she poses on the rotating pedestal, he gawps in the foreground (73.8 - 77.6)
const sGlam = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t); S.ped.visible = true;
  show(S, [S.ped, S.abang.group, S.putri.group, S.rays.group, ...S.tw.sprites]);
  S.ped.position.set(0, 0, -1.2); S.ped.rotation.y = t * 0.8;
  S.putri.group.position.set(0, 0.18, -1.2);
  S.putri.set({ ph: PH(t), facing: Math.sin(t * 0.8) * 0.6, expr: 'happy', wind: 0.7, windDir: 1, armR: [-0.7, -2.2], armL: [-0.6, 1.4], tilt: 0.08 });
  S.abang.group.position.set(-0.9, 0, 0.9);
  S.abang.set({ ph: PH(t), facing: 0.5, expr: 'shock', mouth: 1, headDy: 0, armL: [-0.2, 0.2], armR: [0.2, -0.2], look: 1 });
  S.rays.group.position.set(0, 5.5, -2.0); S.rays.update(t, 1);
  S.tw.swirl(V(0, 0.2, -1.2), t, { r: 0.8, h: 2.2, size: 0.08, op: 1 });
  const k = easeInOut(range(t, 73.8, 77.6)), rack = smooth(range(t, 74.6, 75.6));
  const d = orbit(c, V(lerp(-0.6, 0, rack), 1.25, lerp(0.6, -1.0, rack)), lerp(15, 5, k), lerp(2.0, 2.2, k), 1.25);
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(lerp(d - 0.2, d + 1.4, rack), 0.01), bloom: 0.9, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.6 } };
});
// the skincare-ad glow: TING! — he needs sunglasses (77.6 - 81.4)
const sGlow = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t);
  show(S, [S.putri.group, S.abang.group, S.flare, S.T.ting, S.rays.group, ...S.tw.sprites]);
  S.putri.group.position.set(0.5, 0, 0); S.abang.group.position.set(-1.3, 0, 0.6);
  const glowK = easeIn(range(t, 77.8, 79.4)), shades = t > 79.9;
  S.putri.set({ ph: PH(t), facing: -0.2, expr: 'bliss', wind: 0.3, windDir: 1, armR: [-2.4, -1.6], tilt: -0.1 });
  S.abang.set({ ph: PH(t), facing: 0.5, expr: shades ? 'smug' : 'squint', shades, armR: shades ? [-0.6, -0.3] : [-2.2, -1.6], prop: shades ? 'thumb' : null });
  S.flare.position.copy(head(S.putri, 1.4)).add(V(0.15, 0, 0.25)); S.flare.scale.setScalar(0.4 + glowK * 1.2 + pulse(t, 78.3, 0.4) * 1.0);
  pop(S.T.ting, t, 78.3, head(S.putri, 1.9).add(V(0.4, 0, 0.3)), { dur: 1.0, size: 0.24 });
  S.rays.group.position.copy(head(S.putri, 1.4)).add(V(0, 0, -0.2)); S.rays.group.scale.setScalar(0.5); S.rays.update(t, glowK);
  S.tw.float(V(0.5, 0.4, 0), t, { w: 1.2, h: 1.8, d: 0.4, size: 0.08, speed: 0.35 });
  const pan = easeInOut(range(t, 79.4, 80.0));
  const d = orbit(c, V(lerp(0.5, -1.1, pan), 1.4, lerp(0, 0.5, pan)), lerp(-6, 6, range(t, 77.6, 81.4)), lerp(1.5, 1.3, pan), 1.4, { s: shake(t, 0.3) });
  face(S, c, 'abang', 'putri'); S.rays.group.scale.setScalar(1); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.7 + glowK * 0.5 * (1 - pan), exposure: 1.0 + glowK * 0.15 * (1 - pan), grade: { sat: 1.15, tint: [1.08, 0.98, 1.0] }, fx: { flash: whip(lt) * 0.6 + pulse(t, 79.7, 0.25) * 0.5 } };
});
// an angel: wings, halo, god rays, floating up (81.4 - 85.4)
const sAngel = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.putri.group, S.rays.group, S.halo, ...S.clouds, ...S.tw.sprites, ...S.pink.sprites]);
  const up = easeInOut(range(t, 81.6, 84.4)), wk = easeOut(range(t, 81.5, 82.3));
  S.putri.group.position.set(0, 0, 0); S.putri.lift(up * 1.2 + Math.sin(t * 2) * 0.05);
  S.putri.set({ ph: PH(t), facing: 0, expr: 'bliss', wings: +(wk * (1 + 0.04 * Math.sin(t * 6))).toFixed(2), halo: +wk.toFixed(2), wind: 0.25, windDir: 1, armL: [-1.0, -0.4], armR: [1.0, 0.4], legL: [0.1, 0.3], legR: [-0.05, 0.2] });
  S.rays.group.position.set(0, 6, -1.0); S.rays.update(t, 0.5 + wk * 0.6); S.halo.position.set(0, 1.4 + up * 1.2, -0.6); S.halo.scale.setScalar(3); S.halo.material.opacity = 0.35 * wk;
  S.clouds.forEach((cl, i) => cl.position.set(-6 + i * 1.4, 0.3 + (i % 3) * 0.4 - up * 0.5, -2.5 - (i % 3) * 1.5));
  S.tw.float(V(0, 0.2 + up, 0), t, { w: 1.6, h: 2.6, d: 0.6, size: 0.09, speed: 0.4 });
  S.pink.float(V(0, -0.2, 0), t, { w: 5, h: 4, d: 3, size: 0.06, speed: 0.3 });
  const k = easeInOut(range(t, 81.4, 85.4));
  const d = orbit(c, V(0, 1.2 + up * 1.2, 0), lerp(20, -15, k), lerp(3.2, 2.8, k), lerp(0.5, 1.4 + up, k), { lookDy: 0.2 });
  S.putri.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.8, exposure: 1.02, grade: { sat: 1.15, tint: [1.08, 0.98, 1.04] }, fx: { flash: whip(lt) * 0.7, vig: 0.3 } };
});
// slow-motion run for the hug... she poofs away and he hugs the bolster in a wig (85.4 - 89.2)
const sHug = shot(DREAM, (S, c, lt, t) => {
  const swap = t > 87.55;
  show(S, [S.abang.group, swap ? S.bol.group : S.putri.group, S.T.poof, ...S.hearts.sprites, ...S.pink.sprites, ...S.tw.sprites, ...S.clouds]);
  const k = range(t, 85.4, 87.6);
  S.abang.group.position.set(lerp(-2.4, 0.05, easeOut(k)), 0, 0);
  if (!swap) S.abang.set({ ph: PH(t), ...run(t * 0.6, 1), expr: 'love', armL: [-1.6, -0.2], armR: [-1.7, -0.2], mouth: 0.3 });
  else S.abang.set({ ph: PH(t), facing: 0.8, expr: 'bliss', armL: [-1.3, -1.5], armR: [-1.35, -1.6], mouth: 0.4, tilt: 0.12 });
  S.putri.group.position.set(0.55, 0, 0); S.putri.set({ ph: PH(t), facing: -0.6, expr: 'happy', wind: 0.4, windDir: -1, armL: [0.8, -0.2], armR: [-0.8, 0.2] });
  S.bol.group.position.set(0.5, 0, 0); S.bol.set({ ph: PH(t), wig: true, face: true, tilt: -0.05 });
  pop(S.T.poof, t, 87.55, V(0.8, 2.1, 0.3), { dur: 1.0, size: 0.3 });
  if (swap) { S.tw.burst(V(0.55, 1.2, 0), t - 87.55, { spread: 1.0, size: 0.14, life: 0.7 }); S.hearts.float(V(0.25, 0.8, 0), t, { w: 1.2, h: 1.5, d: 0.4, size: 0.09, speed: 0.4 }); } else { S.tw.hide(); S.hearts.hide(); }
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.8, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  const kk = easeInOut(range(t, 85.4, 89.2));
  const d = orbit(c, V(lerp(-1.2, 0.3, kk), 1.1, 0), lerp(-15, 8, kk), swap ? 2.0 : 2.8, 1.2, { s: shake(t, swap ? 0.8 : 0.3) });
  face(S, c, 'abang', 'putri', 'bol'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05, grade: { sat: 1.15, tint: [1.06, 0.94, 1.06] }, fx: { flash: whip(lt) * 0.6 + pulse(t, 87.55, 0.3) * 0.8, flashCol: [1, 1, 1], speed: swap ? 0 : 0.25 } };
});
// THE hair flip: slow motion, the fan, sparkles along the hair; then the bottle (89.2 - 93.0)
const hairPts = (S, n = 8) => Array.from({ length: n }, (_, i) => head(S.putri, 1.42).add(V(0.25 + i * 0.13, -0.1 - i * 0.03 + Math.sin(i) * 0.05, 0.02)));
const sHair = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t);
  show(S, [S.putri.group, S.fan.group, ...S.tw.sprites, S.rays.group]);
  S.putri.group.position.set(0, 0, 0);
  const flip = Math.sin(range(t, 89.4, 91.2) * Math.PI), bottle = t > 91.7;
  S.putri.set({ ph: PH(t), facing: -0.3 + flip * 0.3, expr: bottle ? 'happy' : 'bliss', wind: 1, windDir: 1, tilt: -0.25 * flip, armR: bottle ? [-2.2, -0.6] : [-2.6, 0.5], prop: bottle ? 'bottle' : null, armL: [-0.4, 0.4] });
  S.fan.group.position.set(-1.5, 0, 0.3); S.fan.group.rotation.y = Math.PI / 2 - 0.25; S.fan.spin(t * 40, 40);
  S.tw.along(hairPts(S), t, { size: 0.13 });
  S.rays.group.position.set(0.8, 4.5, -1.5); S.rays.update(t, 1);
  const k = easeInOut(range(t, 89.2, 93.0));
  const d = orbit(c, V(0.2, 1.5, 0), lerp(40, -10, k), lerp(1.8, 2.3, k), 1.45);
  S.putri.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 1.0, exposure: 1.08, grade: { sat: 1.2, tint: [1.08, 0.97, 1.02] }, fx: { flash: whip(lt) * 0.7 + pulse(t, 91.7, 0.25) * 0.4 } };
});
// ...it was an ad on the TV at the mamak (93.0 - 95.4)
const sTV = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.abang.group, S.uncle.group]);
  S.tv.set('ad', { t: PH(t) }); S.tv.light.intensity = 2;
  S.abang.group.position.set(1.0, 0.05, -0.55); S.uncle.group.position.set(1.0, 0.05, 0.2);
  const sitP = { sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52] };
  S.abang.set({ ph: PH(t), facing: -0.7, expr: 'love', mouth: 0.6, ...sitP, armL: [-0.2, 0.3], armR: [0.2, -0.3] });
  S.uncle.set({ ph: PH(t), facing: -0.7, expr: 'shock', ...sitP, prop: 'cup', armR: [-0.9, -0.8] });
  const k = easeInOut(range(t, 93.0, 95.4));
  place(c, [lerp(-0.75, -1.0, k), lerp(1.35, 1.5, k), lerp(0.1, 2.9, k)], [lerp(-1.6, 0.7, k), lerp(1.3, 1.05, k), -0.2]);
  c.fov = 36; face(S, c, 'abang', 'uncle'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(c.position.distanceTo(V(1, 1, -0.2)), 0.003), bloom: 0.6, exposure: 1.0, grade: { sat: 1.1, tint: [1.04, 1.0, 0.95] }, fx: { flash: whip(lt) * 0.8 } };
}, 36);

// --- INTERLUDE (95.4 - 127.8): everybody dances ---
const sit = { sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52] };
const dance = (t, i = 0, o = {}) => { const b = bn(t) + i, p = bph(t), up = Math.sin(Math.PI * p); const m = ((b % 4) + 4) % 4;
  const arms = [[[-2.6, 0.3], [0.4, -0.4]], [[-0.4, 0.4], [2.6, -0.3]], [[-2.4, -0.6], [2.4, 0.6]], [[-0.9, -1.6], [0.9, 1.6]]][m];
  return { bob: bounce(t, 0.8), armL: arms[0], armR: arms[1], legL: [m % 2 ? -0.25 : -0.06, m % 2 ? 0.3 : 0], legR: [m % 2 ? 0.06 : 0.25, m % 2 ? 0 : -0.3], lean: (m === 0 ? -0.08 : m === 1 ? 0.08 : 0) * up, tilt: (m < 2 ? 0.1 : -0.1) * up, facing: [-0.4, 0.4, 0, 0.2][m], ...o };
};
const sMamakDance = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.abang.group, S.uncle.group, ...S.hearts.sprites]);
  S.tv.set(t < 99.2 ? 'pack' : 'ad', { t: PH(t) }); S.tv.light.intensity = 2 + bpulse(t) * 2;
  const up = t > 99.2;
  S.abang.group.position.set(up ? 0.3 : 1.0, up ? 0 : 0.05, -0.55); S.uncle.group.position.set(up ? 0.3 : 1.0, up ? 0 : 0.05, 0.35);
  if (!up) { S.abang.set({ ph: PH(t), ...sit, facing: -0.5, expr: 'happy', bob: bounce(t, 0.5), armL: [-0.5 - bpulse(t), 0.4], armR: [0.5 + bpulse(t), -0.4] }); S.uncle.set({ ph: PH(t), ...sit, facing: -0.5, expr: 'happy', bob: bounce(t, 0.5), prop: 'cup', armR: [-0.9, -0.8] }); }
  else { S.abang.set({ ph: PH(t), ...dance(t), expr: 'happy' }); S.uncle.set({ ph: PH(t), ...dance(t, 2), expr: 'happy', prop: 'cup' }); }
  S.hearts.float(V(0.3, 0.6, -0.1), t, { w: 2, h: 2, d: 1, size: 0.08, speed: 0.3, op: up ? 1 : 0 });
  const k = easeInOut(range(t, 95.4, 103.1));
  const d = orbit(c, V(0.4, 1.0, -0.1), lerp(-55, -25, k), lerp(3.4, 2.8, k), 1.2, { s: shake(t, 0.3) });
  c.position.y += bpulse(t) * 0.03;
  face(S, c, 'abang', 'uncle'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.6, exposure: 1.0, grade: { sat: 1.15, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.6 + (up ? bpulse(t, 12) * 0.08 : 0) + pulse(t, 99.2, 0.25) * 0.6, flashCol: [1, 0.85, 0.95] } };
});
const roofParty = (S, t, op = 1) => {
  S.disco.update(t, V(0, 3.6, -0.5), bpulse(t), op);
  S.party.forEach((l, i) => { l.intensity = 6 + 10 * bpulse(t); l.position.set(Math.sin(t * 1.3 + i * 2.1) * 2.5, 2.2, Math.cos(t * 1.1 + i * 2.1) * 2.5); });
};
const sDisco1 = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.abang.group, S.putri.group, S.disco.group, ...S.disco.beams]);
  roofParty(S, t);
  S.abang.group.position.set(-0.6, 0, 0); S.putri.group.position.set(0.6, 0, 0);
  S.abang.set({ ph: PH(t), ...dance(t), expr: 'happy' }); S.putri.set({ ph: PH(t), ...dance(t, 1), expr: 'happy', wind: 0.5 + 0.5 * bpulse(t), windDir: 1 });
  const k = easeInOut(range(t, 103.1, 110.8));
  const d = orbit(c, V(0, 1.2, 0), lerp(-35, 35, k), lerp(3.6, 3.0, k), lerp(0.7, 1.6, k), { s: shake(t, 0.3) });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0 + bpulse(t) * 0.5, exposure: 1.0, grade: { sat: 1.25, tint: [1.04, 0.95, 1.08] }, fx: { flash: whip(lt) * 0.8 + bpulse(t, 10) * 0.12, flashCol: [1, 0.6, 0.9], ca: bpulse(t) * 0.003 } };
});
const sDisco2 = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.abang.group, S.putri.group, S.bol.group, S.rooster.group, S.disco.group, ...S.disco.beams, ...S.conf.update ? [] : []]);
  roofParty(S, t);
  S.rooster.group.position.set(-1.8, 0, 0.3); S.abang.group.position.set(-0.7, 0, 0); S.putri.group.position.set(0.5, 0, -0.2); S.bol.group.position.set(1.6, 0, 0.2);
  S.abang.set({ ph: PH(t), ...dance(t, 0), expr: 'happy' }); S.putri.set({ ph: PH(t), ...dance(t, 0), expr: 'happy', wind: 0.5, windDir: 1 });
  S.bol.set({ ph: PH(t), wig: true, face: true, tilt: 0.12 * Math.sin(Math.PI * 2 * bph(t) / 2 + bn(t) * Math.PI) });
  S.bol.group.position.y = Math.abs(Math.sin(Math.PI * bph(t))) * 0.08;
  S.rooster.set({ ph: PH(t), shades: true, crow: bn(t) % 4 === 0 ? 1 : 0, bob: bounce(t, 0.6), facing: 1 });
  const k = easeInOut(range(t, 110.8, 118.5));
  const d = orbit(c, V(0, 1.0, 0), lerp(-60, 60, k), lerp(4.2, 3.6, k), 1.1, { s: shake(t, 0.3) });
  face(S, c, 'abang', 'putri', 'bol', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0 + bpulse(t) * 0.5, exposure: 1.0, grade: { sat: 1.25, tint: [1.04, 0.95, 1.08] }, fx: { flash: whip(lt) * 0.8 + bpulse(t, 10) * 0.12, flashCol: [0.6, 0.8, 1], ca: bpulse(t) * 0.003 } };
});
const sDisco3 = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.abang.group, S.putri.group, S.disco.group, ...S.disco.beams]);
  roofParty(S, t);
  for (const it of S.all) if (it.isMesh && it.geometry?.type === 'PlaneGeometry' && it.material?.side === THREE.DoubleSide && !it.material.map) it.visible = true;
  S.conf.update(t - 118.5 + 2, V(0, 0, 0), { w: 6, h: 4 });
  const spin = range(t, 118.7, 119.9), point = t > 120.2;
  S.abang.group.position.set(0, 0, 0.2); S.putri.group.position.set(0.9, 0, -0.4);
  S.abang.set({ ph: PH(t), facing: point ? 0.3 : Math.cos(spin * Math.PI * 4), expr: point ? 'proud' : 'happy', armR: point ? [-2.8, -0.1] : [0.4, -0.4], armL: point ? [-0.3, 0.9] : [-0.4, 0.4], prop: point ? 'finger' : null, legL: point ? [-0.3, 0] : [-0.06, 0], legR: point ? [0.1, 0] : [0.06, 0] });
  S.putri.set({ ph: PH(t), facing: -0.4, expr: 'love', wind: 0.4, windDir: 1, armL: [-0.6, 1.6], armR: [0.6, -1.6] });
  S.spot.intensity = point ? 60 : 0; S.spot.target.position.set(0, 0, 0.2);
  const k = easeInOut(range(t, 118.5, 123.4));
  const d = orbit(c, V(0.2, lerp(1.2, 1.6, k), 0), lerp(10, -5, k), lerp(3.2, 2.4, k), lerp(0.6, 0.5, k), { lookDy: 0.1 });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.0015), bloom: 1.0, exposure: 1.0, grade: { sat: 1.25, tint: [1.04, 0.95, 1.08] }, fx: { flash: whip(lt) * 0.6 + pulse(t, 120.2, 0.3) * 0.5, flashCol: [1, 0.95, 0.8] } };
});
// heart fireworks in the dream sky, into chorus 2 (123.4 - 127.8)
const sBoom = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.abang.group, S.putri.group, ...S.clouds, ...S.boom.sprites, ...S.hearts.sprites, ...S.tw.sprites, S.halo]);
  const y = 2.5 + Math.sin(t) * 0.1;
  S.abang.group.position.set(-0.4, y, 0); S.putri.group.position.set(0.4, y, 0);
  S.abang.set({ ph: PH(t), facing: 0.4, expr: 'love', armL: [-0.5, 0.4], armR: [-1.4, -0.6], legL: [0.3, 0.4], legR: [0.1, 0.5] });
  S.putri.set({ ph: PH(t), facing: -0.4, expr: 'happy', wind: 0.5, windDir: 1, armL: [1.4, 0.6], armR: [0.5, -0.4], legL: [-0.1, 0.4], legR: [-0.3, 0.3] });
  const bt = [123.9, 124.9, 125.8, 126.8].filter(x => t >= x).pop();
  if (bt) { const i = [123.9, 124.9, 125.8, 126.8].indexOf(bt); const at = V([-2.5, 2.2, -1.5, 1.5][i], y + [2.5, 2.8, 3.2, 2.2][i], -3); S.boom.burst(at, t - bt, { spread: 2.2, size: 0.5, life: 1.1, grav: 0.6 }); S.tw.burst(at, t - bt, { spread: 2.6, size: 0.25, life: 1.0 }); } else { S.boom.hide(); S.tw.hide(); }
  S.hearts.float(V(0, y - 0.5, 0), t, { w: 3, h: 3, d: 1, size: 0.08, speed: 0.3 });
  S.halo.position.set(0, y + 1.0, -0.6); S.halo.scale.setScalar(3); S.halo.material.opacity = 0.5;
  S.clouds.forEach((cl, i) => cl.position.set(-7 + i * 1.5, y - 1.2 + (i % 3) * 0.5, -3 - (i % 3) * 1.6));
  const k = easeInOut(range(t, 123.4, 127.8));
  const d = orbit(c, V(0, y + 1.3, 0), lerp(-20, 20, k), lerp(4.5, 3.0, k), y + lerp(0.5, 1.5, k), { lookDy: 0.4 });
  face(S, c, 'abang', 'putri'); followSun(S.scene, V(0, y, 0));
  return { dof: DOF(d, 0.003), bloom: 1.2, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt) * 0.6 + easeIn(range(t, 127.3, 127.8)) * 0.9, flashCol: [1, 0.85, 0.95] } };
});

// --- CHORUS 2 (127.8 - 158) ---
// the billboard: he vibrates so hard he hops along the pavement (127.8 - 132.0)
const sQuake = shot(STREET, (S, c, lt, t) => {
  show(S, [S.abang.group, ...S.dust.sprites, ...S.hearts.sprites]);
  S.bb.set('ad', { t: PH(t) });
  const vib = t > 128.6 ? 1 : 0, hop = vib ? Math.abs(Math.sin(t * 22)) * 0.06 : 0;
  S.abang.group.position.set(-0.4 + vib * (t - 128.6) * 0.25, 0, 1.0); S.abang.lift(hop);
  S.abang.set({ ph: PH(t), facing: -0.2, expr: vib ? 'love' : 'shock', headDy: -20, dx: vib * Math.round(Math.sin(t * 90) * 12), armL: [-0.4 - vib * 0.8, 0.6], armR: [0.4 + vib * 0.8, -0.6], mouth: 0.6 }, true);
  S.dust.update(t, () => S.abang.group.position.clone().add(V(0, 0.05, 0)), { on: vib, opacity: 0.4, rise: 0.2, drift: [0, 0, 0.2], grow: 2 });
  if (vib) S.hearts.float(head(S.abang, 1.2), t, { w: 0.8, h: 1.6, d: 0.3, size: 0.09, speed: 0.5 }); else S.hearts.hide();
  const k = easeInOut(range(t, 127.8, 132.0));
  const d = orbit(c, V(0.2, lerp(3.4, 1.4, k), lerp(-3.5, 0.5, k)), lerp(-8, 15, k), lerp(5.0, 3.0, k), lerp(0.9, 1.0, k), { s: shake(t, 0.3 + vib * 1.2) });
  S.abang.face(c); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.002), bloom: 0.6, exposure: 1.0, grade: { sat: 1.15, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt, 0.4) * 0.9, flashCol: [1, 0.85, 0.95], ca: vib * 0.004 } };
});
// his eyes fly all the way to the moon (132.0 - 136.0)
const sSpace = shot(SPACE, (S, c, lt, t) => {
  show(S, [S.moon, ...S.eyes, ...S.trails.flatMap(x => x.sprites)]);
  S.moon.position.set(0, 0, -6); S.moon.material.rotation = 0.05 * Math.sin(t);
  const eyeAt = (i, tt) => { const k = clamp((tt - 132.0) / 2.2), a = k * Math.PI * 3 + i * Math.PI, r = lerp(9, 3.6, easeOut(k)); return V(Math.cos(a) * r * (k < 1 ? 1 : 1), Math.sin(a) * r * 0.45 + lerp(-4, 0, k), -6 + Math.sin(a) * r * 0.8); };
  S.eyes.forEach((s, i) => { const k = clamp((t - 132.0) / 2.2); const p = k < 1 ? eyeAt(i, t) : (() => { const a = (t - 134.2) * 2.4 + i * Math.PI; return V(Math.cos(a) * 3.6, Math.sin(a) * 1.0, -6 + Math.sin(a) * 2.6); })(); s.position.copy(p); s.scale.setScalar(1.0); s.visible = true; s.material.rotation = Math.sin(t * 9 + i) * 0.3; });
  S.trails.forEach((tr, i) => tr.update(t, (tt) => S.eyes[i].position.clone(), { on: 1, opacity: 0.6, rise: 0, drift: [0, 0, 0], grow: 1.5 }));
  const k = easeInOut(range(t, 132.0, 136.0));
  place(c, [lerp(2, -1.5, k), lerp(-1, 0.6, k), lerp(8, 5, k)], [0, 0, -6]);
  return { dof: DOF(11, 0), bloom: 1.0, exposure: 1.0, grade: { sat: 1.2, tint: [1.0, 0.96, 1.08] }, fx: { flash: whip(lt) * 0.7, flashCol: [1, 0.8, 0.95], speed: (1 - range(t, 132.0, 133.6)) * 0.8, vig: 0.5 } };
}, 40);
// staring at the billboard, he walks into the lamppost — BONK (136.0 - 139.8)
const sBonk = shot(STREET, (S, c, lt, t) => {
  show(S, [S.abang.group, S.T.bonk, ...S.tw.sprites]);
  S.bb.set('ad', { t: PH(t) });
  const hitT = 137.9, hit = t > hitT, wk = range(t, 136.0, hitT);
  S.abang.group.position.set(hit ? 1.12 - easeOut(range(t, hitT, hitT + 0.4)) * 0.2 : lerp(-1.4, 1.12, wk), 0, 0.2);
  if (!hit) S.abang.set({ ph: PH(t), ...walk(t * 1.6, 1, 0.8), expr: 'love', headDy: -16, tilt: -0.25, look: -1 });
  else S.abang.set({ ph: PH(t), facing: 0.2, expr: 'blast', squashX: t < hitT + 0.25 ? 0.85 : 1, tilt: 0.15 * Math.sin((t - hitT) * 6), lean: -0.08 * Math.sin((t - hitT) * 5), armL: [-0.5, 0.6], armR: [0.5, -0.6] }, true);
  pop(S.T.bonk, t, hitT, V(1.15, 1.95, 0.4), { dur: 1.1, size: 0.34 });
  if (hit) S.tw.swirl(head(S.abang, 1.75), t, { r: 0.28, h: 0.05, size: 0.09, op: 1, speed: 2 }); else S.tw.hide();
  const k = easeInOut(range(t, 136.0, 139.8));
  const d = orbit(c, V(lerp(-0.6, 0.9, k), 1.2, 0.2), lerp(-30, -5, k), lerp(3.6, 2.6, k), 1.2, { s: shake(t, hit && t < hitT + 0.5 ? 2.5 : 0.3) });
  S.abang.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.5, exposure: 1.0, grade: { sat: 1.1, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.6 + pulse(t, hitT, 0.2) * 0.6, ca: hit ? 0.004 * (1 - range(t, hitT, hitT + 0.6)) : 0 } };
});
// she glows like the sun — Abang and the rooster in sunglasses nod along (139.8 - 143.6)
const sShades = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t);
  show(S, [S.putri.group, S.abang.group, S.rooster.group, S.flare, S.rays.group, ...S.tw.sprites]);
  S.putri.group.position.set(0, 0, -0.9); S.abang.group.position.set(-1.0, 0, 0.6); S.rooster.group.position.set(1.0, 0, 0.6);
  const g2 = 0.6 + 0.4 * Math.sin(t * 2);
  S.putri.set({ ph: PH(t), facing: 0, expr: 'bliss', wind: 0.6, windDir: 1, armL: [-2.6, -0.2], armR: [2.6, 0.2] });
  S.abang.set({ ph: PH(t), facing: 0.4, expr: 'smug', shades: true, headDy: bph(t) < 0.3 ? 8 : 0, prop: 'thumb', armR: [-0.8, -0.4] });
  S.rooster.set({ ph: PH(t), shades: true, facing: -1, bob: bph(t) < 0.3 ? 8 : 0 });
  S.flare.position.copy(head(S.putri, 1.0)).add(V(0, 0.3, -0.4)); S.flare.scale.setScalar(1.2 + g2 * 0.8);
  S.rays.group.position.copy(head(S.putri, 1.0)).add(V(0, 0, -0.3)); S.rays.update(t, 1);
  S.tw.float(V(0, 0.2, -0.9), t, { w: 2, h: 2.4, d: 0.6, size: 0.1, speed: 0.4 });
  const k = easeInOut(range(t, 139.8, 143.6));
  const d = orbit(c, V(0, 1.1, 0), lerp(-8, 8, k), lerp(3.2, 2.8, k), 0.9, { lookDy: 0.15 });
  face(S, c, 'putri', 'abang', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.9, exposure: 1.05, grade: { sat: 1.1, tint: [1.08, 1.0, 0.95] }, fx: { flash: whip(lt) * 0.6 } };
});
// she flies like an angel; he flaps tiny wings, hovers... and drops (143.6 - 147.8)
const sFlyAfter = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.putri.group, S.abang.group, ...S.clouds, ...S.tw.sprites, ...S.pink.sprites, S.halo]);
  const k = range(t, 143.6, 147.8), drop = t > 146.6;
  S.putri.group.position.set(lerp(-1.5, 2.0, k), 2.4 + Math.sin(t * 2) * 0.1, -0.6);
  S.putri.set({ ph: PH(t), facing: 0.6, expr: 'bliss', wings: +(1 + 0.08 * Math.sin(t * 8)).toFixed(2), halo: 1, wind: 0.6, windDir: -1, armL: [-1.2, -0.3], armR: [-1.6, -0.3] });
  const ay = drop ? 1.6 - easeIn(range(t, 146.6, 147.5)) * 3 : 1.6 + Math.abs(Math.sin(t * 14)) * 0.12;
  S.abang.group.position.set(lerp(-2.4, 0.2, k), ay, 0.4);
  S.abang.set({ ph: PH(t), facing: 0.6, expr: drop ? 'shock' : 'determined', wings: 0.5, armL: [-1.6 - Math.abs(Math.sin(t * 20)) * 0.8, 0.2], armR: [1.6 + Math.abs(Math.sin(t * 20)) * 0.8, -0.2], legL: [0.3, 0.3], legR: [-0.2, 0.3], mouth: drop ? 1 : 0.2 }, true);
  S.halo.position.copy(S.putri.group.position).add(V(0, 1.2, -0.3)); S.halo.scale.setScalar(2.5); S.halo.material.opacity = 0.6;
  S.tw.float(S.putri.group.position.clone().add(V(-0.5, 0.3, 0)), t, { w: 1.2, h: 1.5, d: 0.4, size: 0.08, speed: 0.5 });
  S.clouds.forEach((cl, i) => cl.position.set(((i * 2.3 - t * 0.8) % 14 + 14) % 14 - 7, 0.3 + (i % 4) * 0.9, -3 + (i % 3) * 1.5 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 6, h: 4, d: 3, size: 0.06, speed: 0.2 });
  const d = orbit(c, V(lerp(-0.6, 0.8, k), 2.6, 0), lerp(-5, 10, k), 3.6, 2.4, { lookDy: 0.2 });
  face(S, c, 'putri', 'abang'); followSun(S.scene, V(0, 2, 0));
  return { dof: DOF(d, 0.003), bloom: 0.9, exposure: 1.08, grade: { sat: 1.15, tint: [1.06, 0.95, 1.06] }, fx: { flash: whip(lt) * 0.7 } };
});
// he leaps to hug her at the mamak — she poofs — he hugs the uncle (147.8 - 151.2)
const sHugUncle = shot(MAMAK, (S, c, lt, t) => {
  const swap = t > 149.55;
  show(S, [S.abang.group, S.uncle.group, ...(swap ? [] : [S.putri.group]), S.T.ehh, ...S.tw.sprites, ...S.hearts.sprites]);
  S.tv.set('ad', { t: PH(t) }); S.tv.light.intensity = 2;
  const k = range(t, 147.8, 149.6);
  S.abang.group.position.set(lerp(-1.4, 0.2, easeOut(k)), 0, 1.9); S.abang.lift(Math.sin(Math.PI * clamp((t - 148.8) / 0.8)) * 0.25);
  S.abang.set({ ph: PH(t), facing: 0.8, expr: swap ? 'bliss' : 'love', mouth: 0.4, armL: [-1.4, -1.4], armR: [-1.45, -1.5], legL: [0.4, 0.4], legR: [-0.3, 0.5], tilt: 0.1 });
  S.putri.group.position.set(0.62, 0, 1.9); S.putri.set({ ph: PH(t), facing: -0.6, expr: 'happy', wind: 0.3, windDir: -1 });
  S.uncle.group.position.set(0.62, 0, 1.75); S.uncle.set({ ph: PH(t), facing: -0.6, expr: swap ? 'shock' : 'neutral', prop: 'cup', armR: [-0.4 - (swap ? 2 : 0), -0.4], armL: [-0.2, 0.3] });
  pop(S.T.ehh, t, 149.7, V(0.8, 1.95, 2.0), { dur: 1.4, size: 0.3 });
  if (swap) { S.tw.burst(V(0.62, 1.3, 1.9), t - 149.55, { spread: 1, size: 0.13, life: 0.6 }); S.hearts.float(V(0.4, 0.8, 1.9), t, { w: 1, h: 1.4, d: 0.3, size: 0.08, speed: 0.4 }); } else { S.tw.hide(); S.hearts.hide(); }
  const kk = easeInOut(range(t, 147.8, 151.2));
  const d = orbit(c, V(lerp(-0.4, 0.4, kk), 1.2, 1.9), lerp(-35, -15, kk), 2.6, 1.3, { s: shake(t, swap ? 0.9 : 0.3) });
  face(S, c, 'abang', 'putri', 'uncle'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.6, exposure: 1.0, grade: { sat: 1.1, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.7 + pulse(t, 149.55, 0.3) * 0.7 } };
});
// the hair flip slaps him across the studio (151.2 - 154.2)
const sSlap = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t);
  show(S, [S.putri.group, S.abang.group, S.T.whap, ...S.tw.sprites, ...S.hearts.sprites]);
  const hitT = 152.4, hit = t > hitT, fl = range(t, 151.9, 152.6);
  S.putri.group.position.set(-0.3, 0, 0);
  S.putri.set({ ph: PH(t), facing: lerp(-0.6, 0.6, fl), expr: 'bliss', wind: 1, windDir: fl < 0.5 ? -1 : 1, tilt: 0.3 * Math.sin(fl * Math.PI) });
  const fly = easeOut(range(t, hitT, hitT + 1.2));
  S.abang.group.position.set(0.55 + fly * 3.5, 0, 0.1 - fly * 1.5); S.abang.lift(Math.sin(Math.PI * fly) * 1.2); S.abang.mesh.rotation.z = -fly * Math.PI * 3;
  S.abang.set({ ph: PH(t), facing: -0.6, expr: hit ? 'blast' : 'love', mouth: 0.4, armL: [-0.6, 0.4], armR: [0.6, -0.4] }, true);
  pop(S.T.whap, t, hitT, V(0.6, 1.9, 0.3), { dur: 1.0, size: 0.36 });
  S.tw.along(hairPts(S, 8).map(p => p.add(V(-0.1, 0, 0))), t, { size: 0.1 });
  if (hit) S.hearts.burst(V(0.6, 1.5, 0.1), t - hitT, { spread: 1.2, size: 0.1, life: 1.2 }); else S.hearts.hide();
  const k = easeInOut(range(t, 151.2, 154.2));
  const d = orbit(c, V(0.2 + fly * 0.8, 1.3, 0), lerp(10, -10, k), lerp(2.4, 3.0, k), 1.3, { s: shake(t, hit && t < hitT + 0.4 ? 2 : 0.3) });
  face(S, c, 'putri', 'abang'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.9, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.6 + pulse(t, hitT, 0.2) * 0.5, speed: hit && t < hitT + 1.0 ? 0.6 : 0 } };
});
// the packshot: the (made-up) KILAU bottle spins on the pedestal; Abang peeks in with a thumbs up (154.2 - 158.0)
const sPack = shot(STUDIO, (S, c, lt, t) => {
  studioReset(S, t); S.ped.visible = S.bottle.visible = true;
  show(S, [S.ped, S.bottle, S.putri.group, S.abang.group, S.rays.group, S.flare, ...S.tw.sprites]);
  S.ped.position.set(0, 0, 0); S.ped.rotation.y = t * 0.5;
  S.bottle.position.set(0, 0.18, 0); S.bottle.rotation.y = t * 1.6 + Math.PI; S.bottle.scale.setScalar(2.2 * (0.0001 + P.popScale(range(t, 154.3, 154.9))));
  S.putri.group.position.set(-0.95, 0, -0.2); S.putri.set({ ph: PH(t), facing: 0.5, expr: 'happy', wind: 0.6, windDir: 1, armR: [-1.6, -0.3], armL: [-0.4, 0.4] });
  const peek = easeOut(range(t, 155.8, 156.4));
  S.abang.group.position.set(lerp(2.4, 1.0, peek), 0, 0.1); S.abang.set({ ph: PH(t), facing: -0.6, expr: 'happy', prop: 'thumb', armR: [-1.0, -0.6], armL: [-0.3, 0.3], tilt: -0.15 });
  S.rays.group.position.set(0, 5, -0.8); S.rays.update(t, 1);
  S.flare.position.set(0.05, 1.3, 0.25); S.flare.scale.setScalar(0.3 + pulse(t, 155.0, 0.4) * 1.4);
  S.tw.swirl(V(0, 0.2, 0), t, { r: 0.55, h: 1.3, size: 0.07, op: 1, speed: 1.5 });
  const k = easeInOut(range(t, 154.2, 158.0));
  const d = orbit(c, V(0, 0.9, 0), lerp(-20, 15, k), lerp(2.0, 2.6, k), lerp(0.7, 1.1, k));
  face(S, c, 'putri', 'abang'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 1.0, exposure: 1.08, grade: { sat: 1.2, tint: [1.06, 0.97, 1.02] }, fx: { flash: whip(lt) * 0.7 } };
});
const sClap = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.abang.group, S.uncle.group, ...S.hearts.sprites]);
  S.tv.set('pack', { t: PH(t) }); S.tv.light.intensity = 2;
  S.abang.group.position.set(0.3, 0, -0.45); S.uncle.group.position.set(0.3, 0, 0.35);
  const cl = Math.abs(Math.sin(t * 9));
  S.abang.set({ ph: PH(t), facing: -0.4, expr: 'happy', armL: [-0.9 - cl * 0.4, -0.9], armR: [0.9 + cl * 0.4, 0.9], headDy: 0 });
  S.uncle.set({ ph: PH(t), facing: -0.4, expr: 'happy', armL: [-0.9 - cl * 0.4, -0.9], armR: [0.9 + cl * 0.4, 0.9] });
  S.hearts.float(V(0.3, 0.8, 0), t, { w: 1.6, h: 1.6, d: 1, size: 0.08, speed: 0.4 });
  const k = easeInOut(range(t, 158.0, 160.0));
  const d = orbit(c, V(0.2, 1.1, -0.1), lerp(-50, -35, k), 3.0, 1.25);
  face(S, c, 'abang', 'uncle'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.6, exposure: 1.0, grade: { sat: 1.1, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.6 } };
});

// --- OUTRO (160 - end) ---
// she drifts away into the light, waving; he reaches out (160.0 - 164.2)
const sGoodbye = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.putri.group, S.abang.group, S.halo, S.rays.group, ...S.clouds, ...S.pink.sprites]);
  const k = range(t, 160.0, 164.2), dr = easeInOut(k);
  S.putri.group.position.set(0.8 + dr * 1.5, 0, -0.5 - dr * 3); S.putri.lift(dr * 1.6);
  S.putri.set({ ph: PH(t), facing: -0.3, expr: 'happy', wings: 1, halo: 1, wind: 0.4, windDir: 1, armR: [-2.6 + 0.4 * Math.sin(t * 6), 0.4], armL: [-0.3, 0.3] });
  S.abang.group.position.set(-0.6, 0, 0.6);
  S.abang.set({ ph: PH(t), facing: 0.6, expr: 'sad', armR: [-1.6, -0.2], armL: [-0.3, 0.3], lean: 0.08 });
  S.halo.position.copy(S.putri.group.position).add(V(0, 1.2 + dr * 1.6, -0.3)); S.halo.scale.setScalar(3 + dr * 2); S.halo.material.opacity = 0.8;
  S.rays.group.position.copy(S.putri.group.position).add(V(0, 5, -0.5)); S.rays.update(t, 1);
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.8, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 6, h: 3.5, d: 3, size: 0.06, speed: 0.2 });
  const d = orbit(c, V(lerp(-0.2, 0.6, dr), 1.3 + dr * 0.6, 0), lerp(-30, -20, dr), lerp(2.6, 3.4, dr), 1.1, { lookDy: 0.2 });
  face(S, c, 'putri', 'abang'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 1.0, exposure: 1.05, grade: { sat: 1.0, tint: [1.12, 0.98, 0.9] }, fx: { flash: whip(lt) * 0.5, vig: 0.45 } };
});
// the dream wobbles... he pokes it... POP (164.2 - 167.3)
const sWobble = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.abang.group, ...S.clouds, ...S.pink.sprites, ...S.tw.sprites]);
  S.abang.group.position.set(0, 0, 0);
  const poke = t > 165.8;
  S.abang.set({ ph: PH(t), facing: 0.2, expr: poke ? 'worried' : 'sad', armR: poke ? [-1.5, -0.1] : [0.3, -0.3], prop: poke ? 'finger' : null });
  S.clouds.forEach((cl, i) => cl.position.set(-6 + i * 1.4, 2.5 + (i % 3) * 0.8, -4 - (i % 2) * 2));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  if (t > 166.9) S.tw.burst(V(0.5, 1.3, 0.5), t - 166.9, { spread: 2.5, size: 0.2, life: 0.5 }); else S.tw.hide();
  const k = easeInOut(range(t, 164.2, 167.3)), wob = range(t, 164.4, 167.0);
  const d = orbit(c, V(0.1, 1.3, 0), lerp(-8, 8, k), lerp(2.6, 1.8, k), 1.35, { s: shake(t, 0.3 + wob * 1.5) });
  S.abang.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05 + easeIn(range(t, 166.8, 167.3)) * 1.5, grade: { sat: 1.0 - wob * 0.4, tint: [1.08, 0.96, 1.0] }, fx: { heat: wob * 3, glitch: t > 166.6 ? 0.6 : 0, ca: wob * 0.006, flash: easeIn(range(t, 166.9, 167.3)), flashCol: [1, 1, 1] } };
});
// awake again, hugging the bolster; he looks at us. Deadpan. (167.3 - 171.0)
const sWake2 = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.abang.group, S.bol.group, S.rays.group]);
  lie(S.abang, 0.8, 0.68, -0.3); lie(S.bol, 0.45, 0.9, -0.42);
  const look = t > 168.8;
  S.abang.set(sleepPose(t, { expr: t < 168.0 ? 'blink' : look ? 'squint' : 'neutral', mouth: t > 169.6 && t < 170.3 ? 0.4 : 0, look: look ? 1 : 0 }));
  S.bol.set({ ph: PH(t), face: true });
  S.rays.group.position.set(2.2, 3.4, -1.6); S.rays.group.rotation.z = 0.5; S.rays.update(t, 1);
  const k = easeInOut(range(t, 167.3, 171.0));
  const d = orbit(c, V(-0.2, 0.85, -0.3), lerp(-5, 5, k), lerp(2.4, 1.8, k), 1.2);
  followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.6, exposure: 1.05, grade: { sat: 1.05, tint: [1.06, 1.0, 0.92] }, fx: { flash: whip(lt, 0.6) * 1.0, flashCol: [1, 1, 1] } };
});
// sunrise together: Abang + his bolster on the rooftop, the sun winks, the rooster crows (171.0 - 179.0)
const sSunrise = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.abang.group, S.bol.group, S.rooster.group, S.T.kuku]);
  const k = easeOut(range(t, 171.0, 175.0));
  S.sun.position.set(-2.5, lerp(0.5, 4.5, k), -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: t > 176.0 && t < 176.8 ? 1 : 0 });
  S.abang.group.position.set(-0.25, 0, 0); S.bol.group.position.set(0.25, 0, -0.05); S.rooster.group.position.set(0.95, 0, 0.7);
  const arm = easeInOut(range(t, 172.5, 173.5));
  S.abang.set({ ph: PH(t), facing: -0.1, expr: t > 173.5 ? 'happy' : 'neutral', armR: [lerp(0.3, -2.2, arm), lerp(-0.3, -1.4, arm)], armL: [-0.3, 0.3], tilt: 0.1 * arm });
  S.bol.set({ ph: PH(t), wig: true, face: true, tilt: -0.08 * arm });
  const crow = t > 177.0 && t < 178.4 ? 1 : 0; S.rooster.set({ ph: PH(t), crow, facing: -1, bob: crow ? Math.round(Math.sin(t * 30) * 6) : 0 });
  pop(S.T.kuku, t, 177.05, V(1.2, 1.15, 0.9), { dur: 1.4, size: 0.24 });
  const kk = easeInOut(range(t, 171.0, 179.0));
  const d = orbit(c, V(0.2, lerp(1.0, 1.5, kk), 0), lerp(25, 5, kk), lerp(3.4, 4.0, kk), lerp(0.8, 1.2, kk), { lookDy: 0.2 });
  face(S, c, 'abang', 'bol', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: 1.0, grade: { sat: 1.15, tint: [1.12, 0.96, 0.86] }, fx: { flash: whip(lt) * 0.5, vig: 0.4 } };
});
// final: front view, they turn to us — the bolster winks. Crane up into the sky. (179.0 - end)
const sEnd = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.abang.group, S.bol.group, ...S.hearts.sprites]);
  S.sun.position.set(-2.5, 4.5, -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: 0 });
  S.abang.group.position.set(-0.25, 0, 0); S.bol.group.position.set(0.25, 0, -0.05);
  S.abang.set({ ph: PH(t), facing: 0.1, expr: 'happy', armR: [-2.2, -1.4], armL: t > 181.5 ? [-2.0, -0.8] : [-0.3, 0.3], prop: null, propL: t > 181.5 ? 'thumb' : null, tilt: 0.1 });
  S.bol.set({ ph: PH(t), wig: true, face: true, wink: t > 182.6 && t < 183.6, tilt: -0.08 });
  S.hearts.float(V(0, 1.2, 0), t, { w: 1.4, h: 1.6, d: 0.4, size: 0.07, speed: 0.3 });
  const k = easeInOut(range(t, 179.0, DUR)), up = easeInOut(range(t, 184.0, DUR));
  const d = orbit(c, V(0, lerp(1.2, 2.6, up), 0), lerp(-8, 8, k), lerp(2.6, 6.0, up), lerp(1.2, 4.5, up), { lookDy: up * 2 });
  face(S, c, 'abang', 'bol'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: 1.02, grade: { sat: 1.15, tint: [1.1, 0.97, 0.9] }, fx: { flash: whip(lt) * 0.6, vig: 0.4 } };
});

const T = [0, 8.7, 18.0, 30.4, 38.2, 45.8, 50.8, 58.4, 62.2, 66.4, 70.2, 73.8, 77.6, 81.4, 85.4, 89.2, 93.0, 95.4, 103.1, 110.8, 118.5, 123.4,
  127.8, 132.0, 136.0, 139.8, 143.6, 147.8, 151.2, 154.2, 158.0, 160.0, 164.2, 167.3, 171.0, 179.0, DUR + 1];
const ORDER = [sMoon, sSleep, sSnore, sFly, sSee, sWalk, sReach, sWake, sSun, sTouch, sEyes, sGlam, sGlow, sAngel, sHug, sHair, sTV, sMamakDance, sDisco1, sDisco2, sDisco3, sBoom,
  sQuake, sSpace, sBonk, sShades, sFlyAfter, sHugUncle, sSlap, sPack, sClap, sGoodbye, sWobble, sWake2, sSunrise, sEnd];
if (ORDER.length !== T.length - 1) console.error('shot table mismatch', ORDER.length, T.length);
export const SHOTS = ORDER.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
