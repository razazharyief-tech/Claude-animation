// Shared helpers, the cast (one card per character, moved into whichever set is on screen) and the sets for "Putri Iklan v2".
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { chibi, ABANG, PUTRI, MAK, UNCLE } from './chibi.js';
import { cat, rooster, sheep, bolster, hairWave } from './critters.js';
import { A, SUN_RAW, groundedWorld, followSun, smokeTrail } from './world.js';
import * as P from './props_v2.js';
import { makeFan } from './props_angin.js';
import { godRays } from './props_rider.js';
import { lerp, easeOut, easeIn, range, clamp, V, cam, place, shake } from './anim.js';
export { followSun, smokeTrail, P, makeFan, godRays, A };

Object.assign(SUN_RAW, {
  small_empty_room_4: V(0.809, 0.3, 0.587), sunset_jhbcentral: V(0.720, 0.172, 0.672), wide_street_01: V(0.486, 0.799, 0.353), comfy_cafe: V(0.685, 0.545, 0.484),
  vignaioli_night: V(0.485, 0.4, -0.855), rooftop_night: V(0.683, 0.3, -0.719), kiara_1_dawn: V(0.714, 0.25, 0.693),
  modern_bathroom: V(0.79, 0.45, 0.61), meadow: V(0.669, 0.708, 0.226),
});
const HDRIS = Object.keys(SUN_RAW);
export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), rl = new RGBELoader(), tl = new THREE.TextureLoader();
  for (const n of HDRIS) {
    const h = await rl.loadAsync(`assets/hdri/${n}_2k.hdr`); h.mapping = THREE.EquirectangularReflectionMapping; A[n + 'Env'] = pm.fromEquirectangular(h).texture;
    const t = await tl.loadAsync(`assets/hdri/${n}_tonemapped.jpg`); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = window.QUALITY.aniso; A[n + 'Bg'] = t;
  }
}

// ---------- timing helpers ----------
export const BEAT = 0.4818, B0 = 25.894;                         // 124.6 bpm, first downbeat measured at 25.894 s
export const bph = (t) => (((t - B0) / BEAT) % 1 + 1) % 1;
export const bpulse = (t, k = 7) => Math.exp(-bph(t) * k);
export const bn = (t) => Math.floor((t - B0) / BEAT);
export const bounce = (t, amp = 1) => -Math.round(30 * amp * Math.abs(Math.sin(Math.PI * bph(t))));
export const PH = (t) => Math.floor(t * 15) / 15;                 // animate "on twos" (15 fps drawings)
export const pulse = (t, t0, d = 0.3) => Math.sin(range(t, t0, t0 + d) * Math.PI);
export const whip = (lt, d = 0.18) => (lt < d ? 1 - lt / d : 0);
export const flick = (t, t0, d = 0.08) => (t >= t0 && t < t0 + d ? 1 : 0);
export const DOF = (focus, ap = 0.005, mb = 0.014) => ({ focus, aperture: ap, maxblur: mb });
const deg = Math.PI / 180, DK = 1.3;
export function orbit(c, tgt, yawDeg, dist, h, { lookDy = 0, roll = 0, s } = {}) {
  const y = yawDeg * deg; s = s || [0, 0, 0]; dist *= DK;
  place(c, [tgt.x + Math.sin(y) * dist + s[0], h + s[1], tgt.z + Math.cos(y) * dist + s[2]], [tgt.x, tgt.y + lookDy, tgt.z], roll);
  return c.position.distanceTo(tgt);
}
export const pop = (sprite, t, t0, at, { dur = 1.2, size } = {}) => {
  const on = t >= t0 && t < t0 + dur; sprite.visible = on; if (!on) return;
  const k = easeOut(range(t, t0, t0 + 0.12)) * (1 + 0.18 * Math.sin(range(t, t0, t0 + 0.3) * Math.PI)) * (1 - easeIn(range(t, t0 + dur - 0.15, t0 + dur)));
  const b = size ?? sprite.userData.base; sprite.scale.set(b * 4 * k, b * k, 1); sprite.position.copy(at); sprite.material.rotation = 0.06 * Math.sin(t * 4) - 0.05;
};

// ---------- the cast: one card each, moved into the current scene on demand ----------
const CAST_DEF = {
  abang: () => chibi(ABANG, { shadowW: 0.5 }), putri: () => chibi(PUTRI, { shadowW: 0.55 }), mak: () => chibi(MAK, { shadowW: 0.55 }), uncle: () => chibi(UNCLE, { shadowW: 0.5 }),
  cat: () => cat(), rooster: () => rooster(), bol: () => bolster(), wave: () => hairWave({ size: 2.6 }),
  sheep0: () => sheep(), sheep1: () => sheep(), sheep2: () => sheep(),
};
export const CAST = {};
export const C = (k) => CAST[k] || (CAST[k] = CAST_DEF[k]());
export function on(S, ...ks) {                                   // attach + show + reset these cards for this frame
  for (const k of ks) { const c = C(k); if (c.group.parent !== S.scene) S.scene.add(c.group); c.group.visible = true; c.group.position.set(0, 0, 0); c.group.rotation.set(0, 0, 0); c.group.scale.setScalar(1); c.mesh.rotation.set(0, 0, 0); c.lift(0); c.tint(S.tint || [1, 1, 1]); c.shadow.visible = true; }
  return ks.map(C);
}
export function hideCast(S) { for (const c of Object.values(CAST)) if (c.group.parent === S.scene) c.group.visible = false; }
export const lie = (card, x, y, z, rz = Math.PI / 2) => { card.group.position.set(x, y, z); card.mesh.rotation.z = rz; card.shadow.visible = false; };
export const face = (c, ...ks) => ks.forEach(k => { const cd = C(k); if (Math.abs(cd.mesh.rotation.z - Math.PI / 2) > 0.01) cd.face(c); });   // lying cards keep facing +z
export const headAt = (k, dy = 0.9) => C(k).group.position.clone().add(V(0, dy * C(k).group.scale.y, 0));
export const show = (S, list) => { for (const o of S.all) o.visible = list.includes(o); };

const memo = (f) => { let v; return (o) => v || (v = f(o)); };
function common(S, scene) {
  S.hearts = P.particles(scene, 30, 'heart'); S.tw = P.particles(scene, 40, 'twinkle', 0xfff4c0); S.pink = P.particles(scene, 40, 'twinkle', 0xff9ad0);
  S.petals = P.particles(scene, 50, 'petal'); S.notes = P.particles(scene, 16, 'note'); S.stars = P.particles(scene, 24, 'star'); S.foam = P.particles(scene, 40, 'foam');
  S.puff = smokeTrail(scene, { n: 16, size: 0.08, life: 0.7, color: 0xffffff });
  for (const p of [S.hearts, S.tw, S.pink, S.petals, S.notes, S.stars, S.foam]) S.all.push(...p.sprites);
  S.all.push(...S.puff.sprites);
  S.T = {};
}
const finish = (S, scene) => { for (const v of Object.values(S.T)) { scene.add(v); S.all.push(v); } };
export function baseSet(name, rot, opts, extra) {
  return memo(({ makeStage }) => {
    const scene = makeStage({ shadowSize: 6 });
    groundedWorld(scene, name, { rot, height: 1.6, radius: 40, extent: 7, ...opts });
    const S = { scene, all: [], tint: opts.cardTint || [1, 1, 1] }; common(S, scene);
    if (extra) extra(S, scene);
    finish(S, scene); return S;
  });
}
export function customSet(build, tint = [1, 1, 1]) {
  return memo(({ makeStage }) => {
    const scene = makeStage({ shadowSize: 6 }); scene.userData.sky.visible = false;
    scene.traverse(o => { if (o.material?.isShadowMaterial) o.visible = false; if (o.isHemisphereLight) o.intensity = 0.3; });
    scene.userData.sunDir = V(-0.45, 0.8, 0.55).normalize();
    const S = { scene, all: [], tint }; common(S, scene); build(S, scene); finish(S, scene); return S;
  });
}
export function shot(SET, fn, fov = 32) {
  return ({ makeStage }) => {
    const S = SET({ makeStage }); const c = cam(fov);
    return { scene: S.scene, camera: c, update(lt, t) { c.fov = fov; hideCast(S); return fn(S, c, lt, t); } };
  };
}

// ================= SETS =================
const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (m) => { m.castShadow = m.receiveShadow = true; return m; };
export function makeBed() {
  const G = new THREE.Group();
  const frame = sh(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 1.1), std({ color: 0xf2e6d8, roughness: 0.7 }))); frame.position.y = 0.14; G.add(frame);
  const head = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 1.1), std({ color: 0xffb0cc, roughness: 0.7 }))); head.position.set(-1.0, 0.45, 0); G.add(head);
  const mat = sh(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.05), std({ color: 0xfbf8f2, roughness: 0.95 }))); mat.position.y = 0.37; G.add(mat);
  const pillow = sh(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.72), std({ color: 0xffffff }))); pillow.position.set(-0.72, 0.52, 0); G.add(pillow);
  const blanketTex = P.canvasTex(256, 256, (g) => { g.fillStyle = '#7aa6f0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i % 4) * 64 + 32 + (Math.floor(i / 4) % 2) * 20, Math.floor(i / 4) * 64 + 32, 10, 0, 7); g.fill(); } g.fillStyle = '#ffd24a'; for (let i = 0; i < 6; i++) { g.save(); g.translate((i * 97) % 256, (i * 53) % 256); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 6 : 14; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); } });
  blanketTex.wrapS = blanketTex.wrapT = THREE.RepeatWrapping; blanketTex.repeat.set(2, 2);
  const blanket = sh(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 1.1), std({ map: blanketTex, roughness: 0.95 }))); blanket.position.set(0.45, 0.49, 0); G.add(blanket);
  return G;
}
// night outside: the sleepy moon over the houses
export const NIGHT = baseSet('vignaioli_night', -Math.PI / 2, { envI: 0.7, sunI: 0.5, sunCol: 0xb8c8ff, cardTint: [0.8, 0.82, 0.95] }, (S, scene) => {
  S.moon = P.moon(scene, 6); S.all.push(S.moon);
  S.starsBg = Array.from({ length: 60 }, (_, i) => { const s = P.glow(scene, 'rgba(255,255,255,1)', 0.25); s.position.set(-18 + (i * 37) % 36, 13 + (i * 13) % 11, -20 - (i % 5)); S.all.push(s); return s; });
  S.meteor = P.glow(scene, 'rgba(200,230,255,1)', 1.0); S.all.push(S.meteor);
  S.clouds = [0, 1, 2].map(i => { const c = P.cloud(scene, { size: 1.6, color: 0x8a90b8, seed: i + 2, op: 0.55 }); S.all.push(c); return c; });
  S.T.zz = P.comicText('Z z z', { color: '#dfe8ff', size: 0.8, color2: '#9ab0ff' });
});
// the bedroom (night / morning): bed, poster of the princess, cabinet, rooster window, a ceiling for the ceiling gag
const roomExtra = (morning) => (S, scene) => {
  S.bed = makeBed(); S.bed.position.set(0, 0, -0.3); scene.add(S.bed);
  S.lamp = new THREE.PointLight(0xffb070, morning ? 0 : 3, 5, 2); S.lamp.position.set(-1.6, 1.3, 0.3); scene.add(S.lamp);
  S.moonlight = new THREE.PointLight(0x7a9aff, morning ? 0 : 4, 6, 2); S.moonlight.position.set(1.5, 2.0, 1.2); scene.add(S.moonlight);
  const cab = sh(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), std({ color: 0xc8a07a, roughness: 0.7 }))); cab.position.set(1.7, 0.45, -1.4); scene.add(cab);
  S.poster = P.makePoster(0.62, 0.88); S.poster.position.set(-0.2, 1.45, -1.05); scene.add(S.poster);
  const wall = sh(new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.8), std({ color: 0xf6e8f0, roughness: 0.9 }))); wall.position.set(0, 1.4, -1.1); scene.add(wall);
  S.ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), std({ color: 0xf4eee8, roughness: 0.9, side: THREE.DoubleSide })); S.ceil.rotation.x = Math.PI / 2; S.ceil.position.y = 2.6; scene.add(S.ceil); S.all.push(S.ceil);
  S.bubble = P.bubble(scene); S.all.push(S.bubble);
  S.rays = godRays(scene, 11, 0xffe0a0); S.all.push(S.rays.group);
  S.T.kuku = P.comicText('KUKURUYUUUK!', { color: '#ffd23a', size: 0.3, color2: '#ff8a1a' });
  S.T.pop = P.comicText('POP!', { color: '#ffffff', size: 0.4, burst: '#ff8ac0', color2: '#bfe8ff' });
  S.T.meow = P.comicText('MEOWW!!', { color: '#ff9a3a', size: 0.42, burst: '#fff36a', color2: '#e05a1a' });
  S.T.klang = P.comicText('KLANG! KLANG!', { color: '#d8e4f0', size: 0.4, burst: '#ff5a5a', color2: '#8a9aac' });
  S.T.aaa = P.comicText('AAAAAA!!', { color: '#ffffff', size: 0.45, burst: '#7ad0ff', color2: '#ff8ab8' });
  S.T.splat = P.comicText('PLEK!', { color: '#ffe36a', size: 0.4, burst: '#ff7ab0' });
};
export const ROOMN = baseSet('small_empty_room_4', Math.PI, { envI: 0.35, sunI: 0.4, sunCol: 0x8aa0ff, tint: [0.32, 0.38, 0.6], cardTint: [0.74, 0.78, 0.96] }, roomExtra(false));
export const ROOMD = baseSet('small_empty_room_4', Math.PI, { envI: 0.95, sunI: 2.2, sunCol: 0xffd8a0, tint: [1.0, 0.95, 0.88] }, roomExtra(true));
// dreamland: pink dawn, candy clouds, the flying bed, counting sheep, the crew's giant fan
export const DREAM = baseSet('kiara_1_dawn', 0, { envI: 1.0, sunI: 2.0, sunCol: 0xffc8d8, tint: [1.1, 0.88, 1.12], extent: 9 }, (S, scene) => {
  S.bed = makeBed(); scene.add(S.bed); S.all.push(S.bed);
  S.clouds = Array.from({ length: 12 }, (_, i) => { const c = P.cloud(scene, { size: 0.9 + (i % 3) * 0.4, color: i % 2 ? 0xffe0f2 : 0xffffff, seed: i + 1 }); S.all.push(c); return c; });
  S.fan = makeFan({ radius: 0.7, color: 0xff6ab0, bladeColor: 0xffffff, standH: 1.2, stand: 'pedestal' }); scene.add(S.fan.group); S.all.push(S.fan.group);
  S.rays = godRays(scene, 13, 0xffe6f0); S.all.push(S.rays.group);
  S.halo = P.glow(scene, 'rgba(255,235,245,1)', 3); S.all.push(S.halo);
  S.eyes = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.heartTex(), transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); S.all.push(s); return s; });
  S.trails = [0, 1].map(() => { const tr = smokeTrail(scene, { n: 16, size: 0.1, life: 0.6, color: 0xff9ac8 }); S.all.push(...tr.sprites); return tr; });
  S.boom = P.particles(scene, 40, 'heart'); S.all.push(...S.boom.sprites);
  S.seat = P.cloudSeat(scene, 0.8); S.all.push(S.seat);
  S.T.boing = P.comicText('BOING!', { color: '#ffffff', size: 0.36, burst: '#7ad0ff' });
  S.T.scratch = P.comicText('KRRZZT!', { color: '#ffffff', size: 0.4, burst: '#2a2030', color2: '#c0c0d0' });
  S.T.ehh = P.comicText('EHH?!', { color: '#ffd23a', size: 0.38, burst: '#ff6ab0' });
  S.T.pop = P.comicText('POP!', { color: '#ffffff', size: 0.5, burst: '#ff8ac0' });
});
// the bathroom: sink, the magic mirror, foam
export const BATH = baseSet('modern_bathroom', Math.PI * 0.5, { envI: 1.0, sunI: 1.6, sunCol: 0xfff0e0 }, (S, scene) => {
  S.sink = P.makeSink(); S.sink.position.set(0, 0, -0.75); scene.add(S.sink);
  S.mirror = P.makeTV({ w: 0.9, h: 1.1, stand: false, frame: 0xe8e4dc, res: 900 }); S.mirror.group.position.set(0, 1.62, -0.98); scene.add(S.mirror.group);
  S.T.shake = P.comicText('BRRRR!', { color: '#bfe8ff', size: 0.4, burst: '#ffffff', color2: '#5fb8ff' });
});
// the TV-ad studio: pink cyclorama, glossy floor, pedestal, spotlights, the bottle
export const STUDIO = customSet((S, scene) => {
  scene.background = P.canvasTex(1024, 576, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a2a8a'); gr.addColorStop(0.55, '#e06ab0'); gr.addColorStop(1, '#ffc0dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.globalAlpha = 0.18; g.fillStyle = i % 3 ? '#fff' : '#ffe08a'; g.beginPath(); g.arc((i * 211) % w, (i * 97) % (h * 0.7), 10 + (i % 5) * 9, 0, 7); g.fill(); } });
  scene.environment = A.comfy_cafeEnv; scene.environmentIntensity = 0.8;
  scene.fog = new THREE.Fog(0xf0a0cc, 7, 22);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshPhysicalMaterial({ color: 0xf6d0ec, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  S.ped = P.makePedestal(); scene.add(S.ped); S.all.push(S.ped);
  S.bottle = P.makeBottle(); S.bottle.scale.setScalar(2.2); scene.add(S.bottle); S.all.push(S.bottle);
  S.rays = godRays(scene, 15, 0xfff0f8); S.all.push(S.rays.group);
  S.spots = [0xff6ab0, 0x9a7aff, 0xffe08a].map((c, i) => { const l = new THREE.SpotLight(c, 30, 14, 0.45, 0.6, 1.2); l.position.set(-3 + i * 3, 5, 2.5); scene.add(l, l.target); return l; });
  S.key = scene.userData.key; S.key.intensity = 1.6; S.key.position.set(-2, 6, 4);
  S.flare = P.glow(scene, 'rgba(255,250,240,1)', 2); S.all.push(S.flare);
  S.T.ting = P.comicText('TING!', { color: '#ffffff', size: 0.3, stroke: '#d8327a', color2: '#ffe6f4' });
  S.T.pap = P.comicText('PAP!!', { color: '#ffd23a', size: 0.5, burst: '#ff5a8a', color2: '#ff8a1a' });
  S.T.fwoosh = P.comicText('FWOOSH!', { color: '#ffffff', size: 0.4, burst: '#ffb03a', color2: '#ffd8a0' });
  S.T.swish = P.comicText('SWISH~', { color: '#ffffff', size: 0.36, stroke: '#7a1a4a', color2: '#ffc0e0' });
}, [1.02, 0.98, 1.02]);
// the flower meadow for the slow-motion run
export const MEADOW = baseSet('meadow', 0, { envI: 1.0, sunI: 2.4, sunCol: 0xfff0d8, extent: 9 }, (S, scene) => {
  const tex = P.canvasTex(128, 128, (g) => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.ellipse(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 22, 15, a, 0, 7); g.fillStyle = '#ffffff'; g.fill(); } g.beginPath(); g.arc(64, 64, 16, 0, 7); g.fillStyle = '#ffd23a'; g.fill(); });
  const tex2 = P.canvasTex(128, 128, (g) => { for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; g.beginPath(); g.ellipse(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 24, 16, a, 0, 7); g.fillStyle = '#ff8ac0'; g.fill(); } g.beginPath(); g.arc(64, 64, 14, 0, 7); g.fillStyle = '#fff0a0'; g.fill(); });
  for (let i = 0; i < 500; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 ? tex : tex2, transparent: true, depthWrite: false })); const a = i * 2.39996, r = 0.6 + Math.sqrt(i) * 0.42; s.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r * 0.8 - 1); s.scale.setScalar(0.09 + (i % 5) * 0.015); scene.add(s); }
  S.T.ehh = P.comicText('EHH?!', { color: '#ffd23a', size: 0.38, burst: '#ff6ab0' });
});
// the mamak shop: TV, table with teh tarik, plastic stools
export const MAMAK = baseSet('comfy_cafe', 0, { envI: 0.95, sunI: 1.2, sunCol: 0xffe0b8 }, (S, scene) => {
  S.tv = P.makeTV({ w: 1.5, h: 0.85, stand: true }); S.tv.group.position.set(-1.6, 1.35, -0.2); S.tv.group.rotation.y = Math.PI / 2; scene.add(S.tv.group);
  const tvTable = sh(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.62, 1.6), std({ color: 0x5a3a26, roughness: 0.7 }))); tvTable.position.set(-1.65, 0.31, -0.2); scene.add(tvTable);
  S.table = P.makeTable(); S.table.position.set(0.2, 0, 0.0); scene.add(S.table); S.cup = S.table.userData.cup;
  S.stools = [0, 1].map(i => { const s = P.makeStool(i ? 0x3a8ad8 : 0xd8382c); s.position.set(0.2 + (i ? 0.75 : -0.75), 0, 0.15); scene.add(s); return s; });
  S.party = [0xff3a8a, 0x3ad8ff, 0xffd23a].map((c) => { const l = new THREE.PointLight(c, 0, 7, 2); scene.add(l); return l; });
  S.spill = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshPhysicalMaterial({ color: 0xc8804a, roughness: 0.1, clearcoat: 1 })); S.spill.rotation.x = -Math.PI / 2; S.spill.position.set(0.2, 0.775, 0.0); scene.add(S.spill); S.all.push(S.spill);
  S.conf = confetti(scene, S);
  S.T.ehh = P.comicText('EHH?!', { color: '#ffd23a', size: 0.38, burst: '#ff6ab0' });
  S.T.yay = P.comicText('YEAYYY!', { color: '#ffffff', size: 0.45, burst: '#ff5aa8', color2: '#ffe36a' });
});
function confetti(scene, S, n = 110) {
  const cols = [0xff3a8a, 0xffd23a, 0x3ad8ff, 0x8a5aff, 0x3aff8a, 0xffffff];
  const items = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide, toneMapped: false })); scene.add(m); S.all.push(m); return { m, x: ((i * 0.618) % 1 - 0.5), z: ((i * 0.377) % 1 - 0.5), ph: i * 0.73, v: 0.6 + (i * 0.29) % 0.6 }; });
  return { items: items.map(i => i.m), update(age, at, { w = 5, h = 3.5, op = 1 } = {}) { for (const it of items) { it.m.visible = op > 0 && age > 0; const y = at.y + h - ((age * it.v * 0.5 + it.ph * 0.13) % 1) * h; it.m.position.set(at.x + it.x * w + Math.sin(age * 2 + it.ph) * 0.15, y, at.z + it.z * w * 0.6); it.m.rotation.set(age * 5 + it.ph, age * 3 + it.ph, it.ph); } } };
}
// rooftop disco at night: mirror ball, lasers, confetti, heart fireworks
export const ROOF = baseSet('rooftop_night', Math.PI / 2, { envI: 0.6, sunI: 0.7, sunCol: 0xffb0d8, cardTint: [0.96, 0.9, 1.0] }, (S, scene) => {
  S.disco = P.discoBall(scene); S.all.push(S.disco.group, ...S.disco.beams);
  S.conf = confetti(scene, S);
  S.party = [0xff3a8a, 0x3ad8ff, 0xffd23a].map((c) => { const l = new THREE.PointLight(c, 0, 8, 2); scene.add(l); return l; });
  S.spot = new THREE.SpotLight(0xfff4e0, 0, 12, 0.3, 0.5, 1); S.spot.position.set(0, 6, 1); scene.add(S.spot, S.spot.target);
  S.lasers = [0xff3a8a, 0x3ad8ff, 0x7aff5a, 0xffd23a, 0xaa6aff, 0xff7a3a].map(c => { const l = P.laser(scene, c); S.all.push(l); return l; });
  S.fw = [0xff6ab0, 0xffd23a, 0x6ad8ff, 0xff5a5a].map(c => { const f = P.heartFirework(scene, 70, c); S.all.push(...f.sprites); return f; });
  S.sky = P.glow(scene, 'rgba(255,170,220,1)', 1); S.all.push(S.sky);
  S.T.krak = P.comicText('KRAKK!', { color: '#ffffff', size: 0.45, burst: '#ff4a6a', color2: '#ffd0d8' });
  S.T.gasp = P.comicText('HAA?!', { color: '#ffd23a', size: 0.36, burst: '#6a4aff' });
});
// the street with the giant billboard ad and the lamppost
export const STREET = baseSet('wide_street_01', -Math.PI / 2, { envI: 1.0, sunI: 2.6, extent: 9 }, (S, scene) => {
  S.bb = P.makeBillboard(); S.bb.group.position.set(0.5, 4.4, -4.5); scene.add(S.bb.group);
  S.post = P.makeLamppost(); S.post.position.set(1.4, 0, 0.2); scene.add(S.post);
  S.dust = smokeTrail(scene, { n: 18, size: 0.3, life: 0.6, color: 0xd8d0c0 }); S.all.push(...S.dust.sprites);
  S.hole = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: 0x1a1410 })); S.hole.rotation.x = -Math.PI / 2; S.hole.position.y = 0.01; scene.add(S.hole); S.all.push(S.hole);
  S.T.bonk = P.comicText('BONK!', { color: '#ffd23a', size: 0.45, burst: '#ff5a5a' });
  S.T.drill = P.comicText('BRRRRRT!', { color: '#ffffff', size: 0.4, burst: '#8a6a4a', color2: '#d8c0a0' });
  S.T.plek = P.comicText('PLEKK!', { color: '#ffffff', size: 0.45, burst: '#7ad0ff' });
  S.T.hahaha = P.comicText('HAHAHA!', { color: '#ffd23a', size: 0.34, color2: '#ff8a1a' });
});
// outer space with the sleepy moon
export const SPACE = customSet((S, scene) => {
  scene.background = new THREE.Color(0x07051a); scene.environment = A.rooftop_nightEnv; scene.environmentIntensity = 0.6;
  const n = 1800, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 40; pos.set([Math.sqrt(1 - u * u) * Math.cos(a) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(a) * r], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, sizeAttenuation: true, toneMapped: false })));
  for (const [c, x, y] of [['rgba(255,90,200,1)', -10, 4], ['rgba(90,140,255,1)', 12, -3], ['rgba(160,90,255,1)', 2, 10]]) { const s = P.glow(scene, c, 18); s.position.set(x, y, -30); s.material.opacity = 0.4; }
  S.moon = P.moon(scene, 6); S.all.push(S.moon);
  S.eyes = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.heartTex(), transparent: true, depthWrite: false, toneMapped: false })); scene.add(s); S.all.push(s); return s; });
  S.trails = [0, 1].map(() => { const tr = smokeTrail(scene, { n: 20, size: 0.25, life: 0.9, color: 0xff9ac8 }); S.all.push(...tr.sprites); return tr; });
  S.T.swat = P.comicText('PAKK!', { color: '#ffffff', size: 1.2, burst: '#ffd23a' });
});
// sunrise over the city: the sun wears sunglasses
export const DAWN = baseSet('sunset_jhbcentral', -Math.PI / 2, { envI: 0.85, sunI: 1.8, sunCol: 0xffc890 }, (S, scene) => {
  S.sun = P.sunFace(scene, 7.5); S.all.push(S.sun);
  S.sunGlow = P.glow(scene, 'rgba(255,200,120,1)', 9); S.all.push(S.sunGlow);
  S.seat = P.cloudSeat(scene, 0.9); S.all.push(S.seat);
  S.T.kuku = P.comicText('KUKURUYUUUK!', { color: '#ffd23a', size: 0.3, color2: '#ff8a1a' });
  S.T.ting = P.comicText('TING!', { color: '#ffffff', size: 0.5, stroke: '#d8327a' });
  S.T.muah = P.comicText('MUAHH~', { color: '#ff6a9a', size: 0.36, stroke: '#7a1a3a', color2: '#ffd0e0' });
  S.T.ting2 = P.comicText('TING!', { color: '#ffffff', size: 0.3, stroke: '#d8327a' });
});
