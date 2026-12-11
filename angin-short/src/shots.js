// "Lelaki yang menjual angin": 2D cards in real 3D sets (Poly Haven courtyard + garden), timed to the user's voiceover.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { human, bagCard, run, walk, ABU, CUST, UNCLE, KID, AUNTY } from './chars2d.js';
import { A, groundedWorld, followSun, smokeTrail, windStreaks, leaves, model } from './world.js';
import { makeMachine, makeStall, makeFan, fanSign, comicText, sparks, confetti, popScale } from './props3d.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [[DUR - 0.6, DUR - 0.05, DUR + 1, DUR + 2]];

const MODELS = ['plastic_monobloc_chair_01', 'portable_generator', 'old_military_compressor', 'Barrel_01', 'metal_toolbox', 'wooden_hammer_01',
  'wooden_crate_01', 'tire_pump', 'plunger', 'watering_can_metal_01', 'WoodenTable_01', 'potted_plant_01', 'shrub_02'];
export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), rl = new RGBELoader(), tl = new THREE.TextureLoader(), gl = new GLTFLoader();
  for (const n of ['courtyard', 'suburban_garden']) {
    const h = await rl.loadAsync(`assets/hdri/${n}_2k.hdr`); h.mapping = THREE.EquirectangularReflectionMapping; A[n + 'Env'] = pm.fromEquirectangular(h).texture;
    const t = await tl.loadAsync(`assets/hdri/${n}_tonemapped.jpg`); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = window.QUALITY.aniso; A[n + "Bg"] = t;
  }
  for (const m of MODELS) A[m] = (await gl.loadAsync(`assets/models/${m}/${m}.gltf`)).scene;
}

// ---------- helpers ----------
const memo = (f) => { let v; return (o) => v || (v = f(o)); };
const show = (set, list) => { for (const o of set.all) o.visible = list.includes(o); };
const DOF = (focus, ap = 0.006, mb = 0.014) => ({ focus, aperture: ap, maxblur: mb });
const deg = Math.PI / 180;
// camera on a circle around a target: yaw 0 = from +z
function orbit(c, tgt, yawDeg, dist, h, { lookDy = 0, roll = 0, s } = {}) {
  const y = yawDeg * deg; s = s || [0, 0, 0];
  place(c, [tgt.x + Math.sin(y) * dist + s[0], h + s[1], tgt.z + Math.cos(y) * dist + s[2]], [tgt.x, tgt.y + lookDy, tgt.z], roll);
  return c.position.distanceTo(tgt);
}
// which way a world direction points on screen (+1 right, -1 left)
const sdir = (c, v) => { const r = V(1, 0, 0).applyQuaternion(c.quaternion); return Math.sign(r.dot(v)) || 1; };
const pop = (sprite, t, t0, at, { dur = 1.2, size } = {}) => {
  const on = t >= t0 && t < t0 + dur; sprite.visible = on; if (!on) return;
  const k = easeOut(range(t, t0, t0 + 0.14)) * (1 + 0.12 * Math.sin(range(t, t0, t0 + 0.3) * Math.PI)) * (1 - easeIn(range(t, t0 + dur - 0.15, t0 + dur)));
  const b = size ?? sprite.userData.base; sprite.scale.set(b * 4 * k, b * k, 1); sprite.position.copy(at); sprite.material.rotation = 0.06 * Math.sin(t * 3);
};
const faceAll = (c, ...cards) => cards.forEach(k => k.face(c));
const pulse = (t, t0, d = 0.3) => Math.sin(range(t, t0, t0 + d) * Math.PI);   // 0 -> 1 -> 0 bump
const hit = (t, t0, d = 0.35) => popScale(range(t, t0, t0 + d));            // bouncy pop-in
const COURT_GRADE = { sat: 1.04, tint: [1.03, 1.0, 0.95] }, GARDEN_GRADE = { sat: 1.06, tint: [1.0, 1.0, 0.98] };

// ---------- the courtyard: chair, side crate, the machine ----------
const MPOS = V(1.6, 0, -1.9);
const COURT = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'courtyard', { rot: Math.PI / 4, height: 1.6, radius: 30, envI: 0.9, sunI: 2.0, extent: 6 });
  const chair = model('plastic_monobloc_chair_01', { h: 0.66 }); chair.rotation.y = 0.75; scene.add(chair);
  const side = model('wooden_crate_01', { h: 0.42 }); side.position.set(-0.75, 0, -0.1); side.rotation.y = 0.3; scene.add(side);
  const plant = model('potted_plant_01', { h: 0.9 }); plant.position.set(-1.5, 0, -0.9); scene.add(plant);
  const abu = human(ABU, { shadowW: 0.6 }); abu.tint([1.04, 1.0, 0.94]); scene.add(abu.group);
  const bag0 = bagCard({ size: 0.7 }); bag0.tint([1.04, 1.0, 0.94]); scene.add(bag0.group);
  const mc = makeMachine(); mc.group.position.copy(MPOS); mc.group.rotation.y = -Math.PI / 2; scene.add(mc.group);
  const nozBag = bagCard({ size: 0.6 }); scene.add(nozBag.group);
  const row = Array.from({ length: 6 }, () => { const b = bagCard({ size: 0.9 }); b.tint([1.04, 1.0, 0.94]); scene.add(b.group); return b; });
  const wind = windStreaks(scene, { n: 16 }), lv = leaves(scene, { n: 34 });
  const sp = sparks(scene, 14), smoke = smokeTrail(scene, { n: 18, size: 0.35, life: 1.2, color: 0x9a9da3 });
  const T = { whoosh: comicText('WHOOSH!', { color: '#bfe6ff', size: 0.5 }), ting: comicText('TING!', { color: '#ffd23a', size: 0.4 }), kaching: comicText('KA-CHING!', { color: '#7ee07e', size: 0.34 }),
    tuk: comicText('TUK! TUK!', { size: 0.3 }), q: comicText('?', { size: 0.45 }), win: comicText('BERJAYA!', { color: '#ffd23a', size: 0.42 }), rm: comicText('RM RM RM', { color: '#7ee07e', size: 0.22 }) };
  Object.values(T).forEach(s => scene.add(s));
  const all = [abu.group, bag0.group, nozBag.group, ...row.map(b => b.group), ...wind.sprites, ...lv.sprites, ...sp.sprites, ...smoke.sprites, ...Object.values(T)];
  return { scene, chair, side, plant, abu, bag0, mc, nozBag, row, wind, lv, sp, smoke, T, all };
});

// ---------- the garden: the stall, the big fan, the customers ----------
const GARDEN = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'suburban_garden', { rot: Math.PI, height: 1.6, radius: 40, envI: 1.0, sunI: 2.6, extent: 6, shadowOpacity: 0.45 });
  const tint = [1.02, 1.0, 0.97];
  const stall = makeStall(); scene.add(stall.group);
  const abu = human(ABU, { shadowW: 0.6 }), cust = human(CUST, { shadowW: 0.55 }), uncle = human(UNCLE, { shadowW: 0.55 }), aunty = human(AUNTY, { shadowW: 0.55 }), kid = human(KID, { shadowW: 0.45, size: 0.78 });
  [abu, cust, uncle, aunty, kid].forEach(c => { c.tint(tint); scene.add(c.group); });
  const bags = Array.from({ length: 5 }, (_, i) => { const b = bagCard({ size: 0.42 }); b.tint(tint); b.shadow.visible = false; scene.add(b.group); return b; });
  const fan = makeFan({ radius: 0.55, standH: 1.25, color: 0x2f7fe0, stand: 'pedestal' }); fan.group.scale.setScalar(1.0); scene.add(fan.group);
  const fsign = fanSign(); scene.add(fsign);
  const seat = model('wooden_crate_01', { h: 0.34 }); seat.position.set(-0.1, 0, 0.82); scene.add(seat);
  const wind = windStreaks(scene, { n: 16, seed: 9 }), lv = leaves(scene, { n: 30, seed: 4 });
  const sp = sparks(scene, 16), conf = confetti(scene, 70), dust = smokeTrail(scene, { n: 14, size: 0.5, life: 0.8, color: 0xe8e4dc });
  const T = { premium: comicText('PREMIUM!', { color: '#ffd23a', size: 0.36 }), kaching: comicText('KA-CHING!', { color: '#7ee07e', size: 0.32 }), fwoosh: comicText('FWOOOSH!', { color: '#bfe6ff', size: 0.5 }),
    buk: comicText('BUK!', { size: 0.42 }), ting: comicText('TING! TING!', { color: '#ffd23a', size: 0.36 }), tahniah: comicText('TAHNIAH!', { color: '#ffd23a', size: 0.55 }), kosong: comicText('KOSONG?', { size: 0.3 }),
    pulang: comicText('PULANGKAN!', { color: '#ff8a7a', size: 0.3 }), poof: comicText('TADAA!', { color: '#ffd23a', size: 0.34 }) };
  Object.values(T).forEach(s => scene.add(s));
  const all = [seat, stall.group, abu.group, cust.group, uncle.group, aunty.group, kid.group, ...bags.map(b => b.group), fan.group, fsign, ...wind.sprites, ...lv.sprites, ...sp.sprites, ...conf.meshes, ...dust.sprites, ...Object.values(T)];
  return { scene, seat, stall, abu, cust, uncle, aunty, kid, bags, fan, fsign, wind, lv, sp, conf, dust, T, all };
});

function courtShot(fn) { return ({ makeStage }) => { const S = COURT({ makeStage }); const c = cam(32); return { scene: S.scene, camera: c, update(lt, t) { c.fov = 32; S.scene.userData.sunDir = S.sun0 || (S.sun0 = S.scene.userData.sunDir.clone()); S.abu.lift(0); const r = fn(S, c, lt, t); const f = !S.mc.group.visible; S.chair.visible = S.side.visible = S.plant.visible = f; return r; } }; }; }
function gardenShot(fn) { return ({ makeStage }) => { const S = GARDEN({ makeStage }); const c = cam(32); return { scene: S.scene, camera: c, update(lt, t) { c.fov = 32; S.abu.lift(0); S.stall.sign.rotation.z = 0; return fn(S, c, lt, t); } }; }; }

// sitting in the chair (thighs to screen right, the chair is turned the same way)
const SIT = { sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], facing: 0.35 };
const sitAt = (S) => { S.abu.group.position.set(0.05, 0, 0.16); };
const W0 = V(0, 0, 0);

// ================= COURTYARD =================
// 0. resting outside the house, sipping tea (0 - 3.75)
const sRest = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites]); S.mc.group.visible = false;
  sitAt(S);
  const sip = pulse(t, 1.4, 1.6);
  S.abu.set({ ...SIT, expr: sip > 0.3 ? 'bliss' : 'happy', armR: [lerp(0.35, -0.55, sip), lerp(-1.6, -2.3, sip)], armL: [-0.15, 0.4], prop: 'cup', ph: +(t).toFixed(2), wind: 0.05, windDir: -1 });
  S.lv.update(t, { rest: 1, at: V(0.2, 0, 0.6), len: 4, box: [0, 2.2], size: 0.12 });
  const k = easeInOut(range(lt, 0, 3.75));
  const d = orbit(c, V(0, 0.75, 0), lerp(28, 14, k), lerp(7.2, 4.6, k), lerp(1.6, 1.2, k), { lookDy: lerp(0.15, 0.05, k), s: shake(t, 0.6) });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.004), bloom: 0.25, grade: COURT_GRADE };
});
// 1. the gust hits (3.75 - 7.3): "angin" 4.96
const sGust = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites, ...S.wind.sprites, S.T.whoosh]); S.mc.group.visible = false;
  sitAt(S);
  const g = easeOut(range(t, 4.85, 5.3)), ph = +(t).toFixed(2);
  S.abu.set({ ...SIT, expr: t < 4.9 ? 'bliss' : t < 5.9 ? 'shock' : 'squint', armR: g < 0.5 ? [-0.55, -2.3] : [0.9, -0.6], armL: g < 0.5 ? [-0.15, 0.4] : [-1.0, -0.3], prop: g < 0.5 ? 'cup' : 'cup', noSteam: true,
    lean: 0.1 * g + 0.03 * Math.sin(t * 9) * g, wind: g, windDir: -1, ph, mouth: t > 4.9 && t < 5.9 ? 0.8 : 0 });
  const wv = V(-1, 0, 0), dir = sdir(c, wv);
  S.wind.update(t, { on: g, at: V(0, 1.0, 0.3), dir, len: 7, box: [1.6, 2.5], period: 0.9, size: 0.8 });
  S.lv.update(t, { on: 1, at: V(0, 0.9, 0.3), dir, len: 7, box: [1.6, 2.5], period: 1.3, size: 0.13, rest: 1 - g });
  pop(S.T.whoosh, t, 5.3, V(0.05, 1.95, 0.3), { dur: 1.5, size: 0.36 });
  const s = shake(t * 2, 1 + g * 4);
  const d = orbit(c, V(0, 0.85, 0), -8, 4.6, 1.2, { lookDy: 0.05, s });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.004), bloom: 0.25, grade: COURT_GRADE };
});
// 2. hair streaming (7.3 - 8.85)
const sHair = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites, ...S.wind.sprites]); S.mc.group.visible = false;
  sitAt(S); const ph = +(t).toFixed(2);
  S.abu.set({ ...SIT, expr: lt < 0.7 ? 'shock' : 'squint', armR: [0.9, -0.6], armL: [-1.0, -0.3], prop: 'cup', noSteam: true, lean: 0.08, wind: 1, windDir: -1, ph, mouth: lt < 0.7 ? 0.6 : 0 });
  const dir = sdir(c, V(-1, 0, 0));
  S.wind.update(t, { at: V(0, 1.0, 0.5), dir, len: 4, box: [0.9, 1], period: 0.7, size: 0.5 });
  S.lv.update(t, { at: V(0, 1.0, 0.5), dir, len: 4, box: [0.9, 1.2], period: 1.0, size: 0.1 });
  const k = easeOut(range(lt, 0, 1.55));
  const d = orbit(c, V(-0.02, 1.2, 0.16), 4, lerp(2.9, 2.5, k), 1.25, { s: shake(t * 2, 3), roll: -0.04 });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.006), bloom: 0.25, grade: COURT_GRADE };
});
// 3. shirt flapping (8.85 - 10.2)
const sShirt = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites, ...S.wind.sprites]); S.mc.group.visible = false;
  sitAt(S); const ph = +(t).toFixed(2);
  S.abu.set({ ...SIT, expr: 'squint', armR: [0.9, -0.6], armL: [-1.0, -0.3], prop: 'cup', noSteam: true, lean: 0.08, wind: 1, windDir: -1, ph });
  const dir = sdir(c, V(-1, 0, 0));
  S.wind.update(t, { at: V(0, 0.8, 0.5), dir, len: 5, box: [1.2, 1.4], period: 0.8, size: 0.6 });
  S.lv.update(t, { at: V(0, 0.7, 0.5), dir, len: 5, box: [1.2, 1.5], period: 1.1, size: 0.12 });
  const k = easeInOut(range(lt, 0, 1.35));
  const d = orbit(c, V(-0.2, 0.85, 0.16), lerp(-20, -5, k), 3.8, lerp(0.9, 1.0, k), { s: shake(t * 2, 3) });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.006), bloom: 0.25, grade: COURT_GRADE };
});
// 4. the idea (10.2 - 14.45): "idea" 12.48
const sIdea = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.wind.sprites, S.T.ting]); S.mc.group.visible = false;
  sitAt(S); const ph = +(t).toFixed(2);
  const w = 1 - easeInOut(range(t, 10.2, 11.4));
  const think = t < 12.45, b = hit(t, 12.48, 0.4);
  S.abu.set({ ...SIT, expr: think ? (t < 11.2 ? 'squint' : 'neutral') : 'idea', look: think ? 0.6 : 0, armR: think ? [-0.4, -2.5] : [-0.6, -2.6], armL: [-0.15, 0.4], prop: think ? 'cup' : 'finger', noSteam: true,
    wind: w * 0.8, windDir: -1, ph, bulb: +b.toFixed(2), mouth: think ? 0 : 0.5, tilt: think ? -0.08 : 0 });
  S.wind.update(t, { on: w, at: V(0, 1.0, 0.5), dir: sdir(c, V(-1, 0, 0)), len: 5, box: [1.2, 1.4], period: 0.9, size: 0.6 });
  pop(S.T.ting, t, 12.5, V(0.05, 2.2, 0.2), { dur: 1.3, size: 0.24 });
  const k = easeInOut(range(t, 10.2, 12.4)), k2 = easeOut(range(t, 12.48, 13.2)), k3 = easeInOut(range(t, 13.2, 14.45));
  c.fov = 32 + k3 * 10;
  const d = orbit(c, V(0.05, 1.15 + 0.25 * k2, 0.16), lerp(10, 2, k), lerp(4.2, 3.0, k) + k2 * 0.5 - k3 * 1.2, 1.25 + 0.25 * k2, { roll: -0.05 * k3, s: shake(t, 0.6) });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.006), bloom: 0.3 + b * 0.3, grade: COURT_GRADE };
});
// 5. catch the wind and sell it (14.45 - 17.0): "menangkap" 15.12, "menjualnya" 16.08
const sSell = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, S.T.kaching, S.T.rm, ...S.wind.sprites]); S.mc.group.visible = false;
  S.abu.group.position.set(0.05, 0, 0.75);
  const ph = +(t).toFixed(2), grab = t >= 15.1 && t < 16.0, sell = t >= 16.05;
  const g = easeOut(range(t, 15.1, 15.35));
  const rub = Math.sin(t * 22) * 0.12;
  S.abu.set({ facing: 0, expr: sell ? 'money' : grab ? 'determined' : 'happy',
    armL: sell ? [0.7 + rub, -2.0] : grab ? [lerp(-0.4, -2.6, g), lerp(0.4, 0.6, g)] : [-0.5, 0.6], armR: sell ? [-0.7 + rub, 2.0] : grab ? [lerp(0.4, 2.6, g), lerp(-0.4, -0.6, g)] : [0.5, -0.6],
    prop: grab && t > 15.3 ? 'fist' : null, propL: grab && t > 15.3 ? 'fist' : null, bob: grab ? -40 * pulse(t, 15.1, 0.4) : 0, ph, blush: sell ? 1 : 0 });
  S.wind.update(t, { on: t > 15.0 && t < 16.0 ? 1 : 0, at: V(0, 1.6, 0.75), dir: -1, len: 3, box: [0.6, 0.6], period: 0.6, size: 0.4 });
  pop(S.T.kaching, t, 16.15, V(0.05, 2.15, 0.75), { dur: 0.9, size: 0.3 });
  pop(S.T.rm, t, 16.5, V(0.05, 1.95 + (t - 16.5) * 0.4, 0.75), { dur: 0.6, size: 0.2 });
  const k = easeInOut(range(lt, 0, 2.55));
  const d = orbit(c, V(0.05, 1.05, 0.75), lerp(-12, 8, k), lerp(5.0, 4.3, k), 1.2, { s: shake(t, 0.8) });
  faceAll(c, S.abu); followSun(S.scene, W0);
  return { dof: DOF(d, 0.005), bloom: 0.3, grade: sell ? { sat: 1.12, tint: [1.02, 1.04, 0.95] } : COURT_GRADE };
});
// 6. grabs a plastic bag (17.0 - 19.85): "mengambil" 18.64
const sGrab = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, S.bag0.group]); S.mc.group.visible = false;
  const got = t >= 18.7, ph = +(t).toFixed(2);
  const reach = easeInOut(range(t, 18.25, 18.7)), lift = easeOut(range(t, 18.7, 19.1)), go = easeIn(range(t, 19.35, 19.85));
  S.abu.group.position.set(lerp(0.0, -0.3, reach) - go * 2.5, 0, 0.55);
  S.bag0.group.position.set(-0.75, 0.42, -0.1); S.bag0.group.visible = !got; S.bag0.set({ fill: 0.5, ph: 0 });
  const runPose = go > 0 ? run(t * 2.6, -1) : {};
  S.abu.set({ facing: -0.5, expr: t < 17.6 ? 'money' : 'determined', armR: [0.4, -0.5], armL: got ? [lerp(-0.6, -2.7, lift), 0.2] : [lerp(-0.3, -1.1, reach), lerp(0.3, 0.2, reach)],
    propL: got ? 'bagL' : null, bagL: { fill: 0, wind: 0.2 + go * 0.8, windDir: 1 }, lean: -0.1 * reach * (1 - lift), ph, ...runPose });
  const k = easeInOut(range(lt, 0, 2.85));
  const d = orbit(c, V(-0.5, 0.9, 0.3), lerp(-10, -25, k), 5.2, 1.25, { s: shake(t, 0.8) });
  faceAll(c, S.abu, S.bag0); followSun(S.scene, W0);
  return { dof: DOF(d, 0.005), bloom: 0.25, grade: COURT_GRADE };
});
// the machine is turned so its long axis runs towards the camera (portrait frame): local x -> world +z
const ML = (x, y, z) => MPOS.clone().add(V(-z, y, x));          // machine-local -> world
const MCAM = (c, t, yaw, d, h, ty = 0.9, s) => orbit(c, MPOS.clone().add(V(0.55, ty, -0.15)), yaw, d, h, { s: s || shake(t, 0.7) });
// 10. building the machine (25.68 - 28.9): hammer hits with sparks
const HITS = [26.0, 26.33, 26.66, 27.0, 27.4, 27.73, 28.06, 28.4];
const sBuild = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.sp.sprites, S.T.tuk]); S.mc.group.visible = true;
  S.mc.set({ show: { fan: 0, funnel: 0, generator: 0, compressor: 0, barrel: 0, plunger: 0, can: 0, pump: 0, duct: 0, gauge: 0 } });
  S.abu.group.position.copy(MPOS.clone().add(V(0.95, 0, -0.2)));
  let last = -9; for (const h of HITS) if (t >= h) last = h;
  const a = t - last, swing = a < 0.12 ? 1 - a / 0.12 : clamp((a - 0.12) / 0.2);
  S.abu.set({ facing: -0.6, expr: 'determined', armL: [lerp(-1.3, -2.6, swing), lerp(-0.4, 0.3, swing)], hammerA: lerp(-2.0, -0.4, swing), propL: 'hammer', armR: [0.4, -0.4], sweat: 1 + (t % 0.6), ph: +(t).toFixed(2) });
  S.sp.burst(MPOS.clone().add(V(0.15, 0.58, 0.25)), a, { spread: 0.5, size: 0.08 });
  pop(S.T.tuk, t, 26.05, MPOS.clone().add(V(0.3, 1.75, 0.5)), { dur: 0.9, size: 0.24 }); if (t > 27.4) pop(S.T.tuk, t, 27.45, MPOS.clone().add(V(0.4, 1.95, 0.5)), { dur: 1.0, size: 0.24 });
  const k = easeInOut(range(lt, 0, 3.2));
  const d = orbit(c, MPOS.clone().add(V(0.5, 0.8, -0.05)), lerp(30, 42, k), lerp(5.0, 4.4, k), 1.2, { s: shake(t * 1.5, 1.2) });
  faceAll(c, S.abu); followSun(S.scene, MPOS);
  return { dof: DOF(d, 0.005), bloom: 0.3, grade: COURT_GRADE };
});
// 11. the parts arrive (28.9 - 35.0): fan 29.76, funnel 30.72, then the junk
const DROPS = { fan: 29.7, funnel: 30.66, generator: 31.75, compressor: 32.0, barrel: 32.25, plunger: 32.55, can: 32.85, pump: 33.15, duct: 33.5, gauge: 33.8 };
const sParts = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, S.T.q, ...S.smoke.sprites]); S.mc.group.visible = true;
  const sh = {}; for (const [n, t0] of Object.entries(DROPS)) sh[n] = range(t, t0, t0 + 0.4);
  S.mc.set({ show: sh, t });
  S.abu.group.position.copy(MPOS.clone().add(V(1.5, 0, -0.5)));
  const shrug = t >= 33.3;
  S.abu.set({ facing: -0.5, expr: shrug ? 'worried' : 'shock', look: -1, armL: shrug ? [-1.0, -1.4] : [-0.3, 0.3], armR: shrug ? [1.0, 1.4] : [0.3, -0.3], mouth: shrug ? 0 : 0.6, ph: +(t).toFixed(2) });
  pop(S.T.q, t, 33.4, MPOS.clone().add(V(1.5, 2.0, -0.5)), { dur: 1.5, size: 0.3 });
  let land = null; for (const [n, t0] of Object.entries(DROPS)) if (t >= t0 + 0.2 && t < t0 + 0.9) land = [n, t0];
  const pp = land ? S.mc.parts[land[0]].getWorldPosition(V(0, 0, 0)) : V(0, -5, 0);
  S.smoke.update(t, () => V(pp.x, 0.1, pp.z), { on: land ? 1 : 0, opacity: 0.4, rise: 0.3, drift: [0.5, 0, 0.2], col: 0xd9cbb8 });
  const k = easeInOut(range(t, 28.9, 33.3)), k2 = easeInOut(range(t, 33.3, 35.0));
  const d = MCAM(c, t, lerp(50, 60, k) + 6 * k2, lerp(6.0, 8.0, k) + 0.6 * k2, lerp(1.4, 1.9, k), 0.9 + 0.2 * k);
  faceAll(c, S.abu); followSun(S.scene, MPOS);
  return { dof: DOF(d, 0.004), bloom: 0.25, grade: COURT_GRADE };
});
// 12. hours of work, then it works (35.0 - 38.85): "berjam-jam" 35.68, "akhirnya" 37.04, "berjaya" 38.16
const sHours = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, S.nozBag.group, S.T.win, ...S.smoke.sprites, ...S.sp.sprites, ...S.wind.sprites]); S.mc.group.visible = true;
  const on = easeIn(range(t, 37.0, 37.5)), lapse = range(t, 35.0, 37.0);
  S.scene.userData.sunDir = S.sun0.clone().applyAxisAngle(V(0, 1, 0), -1.4 * Math.sin(lapse * Math.PI));
  const speed = on * 28 + (lapse > 0 && lapse < 1 ? 3 : 0);
  S.mc.set({ t, shake: on * 1.6, spin: t * speed, speed, gauge: on });
  const steps = [[1.2, -0.2, 'hammer'], [0.8, 1.6, 'wrench'], [1.5, -0.7, 'hammer'], [0.2, 1.3, 'wrench'], [1.6, 0.4, 'wrench'], [0.9, -0.9, 'hammer']];
  const i = Math.floor((t - 35.0) / 0.33), st = steps[((i % 6) + 6) % 6];
  const done = t >= 37.0, jump = Math.max(0, Math.sin(range(t, 38.1, 38.6) * Math.PI));
  S.abu.group.position.copy(MPOS.clone().add(done ? V(1.5, 0, -0.5) : V(st[0], 0, st[1])));
  S.abu.set(done ? { facing: -0.4, expr: t < 38.1 ? 'shock' : 'happy', armL: t < 38.1 ? [-0.3, 0.3] : [-2.7, 0.2], armR: t < 38.1 ? [0.3, -0.3] : [2.7, -0.2], mouth: t < 38.1 ? 0.6 : 0, legL: jump ? [-0.3, 0.5] : [-0.06, 0], legR: jump ? [0.3, -0.5] : [0.06, 0], sweat: 1, ph: +(t).toFixed(2) }
    : { facing: -0.6, expr: 'determined', armR: [1.2 + 0.6 * Math.sin(t * 25), 0.8], hammerA: 0.6 - 0.6 * Math.sin(t * 25), prop: st[2], armL: [-0.5, 0.4], sweat: 1 + (t % 0.5), ph: +(t).toFixed(2) });
  S.abu.lift(jump * 0.45);
  const fill = 0.5 + 0.5 * easeOut(range(t, 37.3, 38.1));
  const noz = ML(1.15, 0.72, 0.45), bs = 0.6 * (0.6 + 0.4 * fill);
  S.nozBag.group.position.set(noz.x, noz.y - 0.44 * bs, noz.z + 0.05); S.nozBag.mesh.scale.setScalar(bs);
  S.nozBag.set({ fill: t < 37.3 ? 0.5 : +fill.toFixed(2), wobble: on, ph: +(t).toFixed(2) });
  S.smoke.update(t, () => ML(-0.45, 0.55, 0.1), { on: on, opacity: 0.45, rise: 0.6, drift: [0.3, 0, 0.2] });
  S.wind.update(t, { on, at: ML(-0.75, 1.25, -0.1), dir: sdir(c, V(0, 0, 1)), len: 1.2, box: [0.6, 0.4], period: 0.35, size: 0.35 });
  S.sp.burst(noz.clone().add(V(0, 0.2, 0.1)), t - 38.1, { spread: 0.9, size: 0.1, life: 0.6 });
  pop(S.T.win, t, 38.15, MPOS.clone().add(V(1.1, 2.45, -0.4)), { dur: 0.7, size: 0.36 });
  const k = easeInOut(range(t, 35.0, 38.85));
  const d = MCAM(c, t, lerp(52, 62, k), lerp(8.4, 7.6, k), 1.8, 1.0, shake(t * 2, 0.6 + on * 3));
  S.abu.face(c); S.nozBag.face(c); followSun(S.scene, MPOS);
  const warm = Math.sin(lapse * Math.PI);
  return { dof: DOF(d, 0.004), bloom: 0.3, exposure: 1 - warm * 0.15, grade: { sat: 1.04 + warm * 0.1, tint: [1.03 + warm * 0.08, 1.0 - warm * 0.02, 0.95 - warm * 0.12] } };
});
// 13. a row of full bags (38.85 - 41.45)
const sBags = courtShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.row.map(b => b.group)]); S.mc.group.visible = true;
  S.mc.set({ t, spin: t * 20, speed: 20, shake: 0.4, gauge: 0.8 });
  const base = MPOS.clone().add(V(-0.4, 0, 2.3));
  S.row.forEach((b, i) => { const k = hit(t, 39.0 + i * 0.22, 0.35); b.group.position.copy(base).add(V(i * 0.5, 0, (i % 2) * 0.12)); b.mesh.scale.setScalar(0.9 * k); b.group.visible = k > 0.01; b.set({ fill: 1, ph: +(t + i).toFixed(2), wobble: 0.5, label: i === 2 ? 'RM' : null }); });
  S.abu.group.position.copy(base).add(V(3.2, 0, -0.2));
  S.abu.set({ facing: -0.6, expr: 'happy', armL: [-1.3, -0.4], armR: [0.4, -0.5], ph: +(t).toFixed(2) });
  const k = easeInOut(range(lt, 0, 2.6));
  const d = orbit(c, base.clone().add(V(lerp(0.5, 2.4, k), 0.45, 0)), lerp(22, 10, k), 3.4, 0.7);
  faceAll(c, S.abu, ...S.row); followSun(S.scene, MPOS);
  return { dof: DOF(d, 0.008), bloom: 0.25, grade: COURT_GRADE };
});

// ================= GARDEN =================
const BAGX = [-0.6, -0.3, 0.0, 0.3, 0.6];
function stallBags(S, t, { from = 0, take = 99 } = {}) {
  S.bags.forEach((b, i) => {
    const k = from ? hit(t, from + i * 0.1, 0.35) : 1;
    b.group.position.set(BAGX[i], S.stall.top, -0.05 + (i % 2) * 0.12); b.mesh.scale.setScalar(0.42 * k);
    b.group.visible = k > 0.01 && !(i === 2 && t >= take);
    b.set({ fill: 1, ph: i, wobble: 0, label: i === 2 ? 'RM' : null });
  });
}
const SELLER = V(-0.55, 0, -0.65);         // behind the table
// 7. the chase (19.85 - 21.6)
const sChase = gardenShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites, ...S.wind.sprites]); S.stall.group.visible = false; S.fan.group.visible = false; S.fsign.visible = false;
  const x = lerp(3.2, -3.0, range(t, 19.85, 21.6));
  S.abu.group.position.set(x, 0, 1.0);
  S.abu.set({ ...run(t * 2.8, -1), expr: 'determined', armR: [-1.5 + 0.3 * Math.sin(t * 17), -0.3], prop: 'bag', bag: { fill: 0, wind: 1, windDir: 1 }, wind: 0.5, windDir: 1, ph: +(t).toFixed(2) });
  S.lv.update(t, { at: V(x - 1.2, 0.9, 1.0), dir: -1, len: 2.4, box: [1.0, 1.0], period: 0.6, size: 0.14 });
  S.wind.update(t, { at: V(x - 1.4, 1.1, 1.0), dir: -1, len: 2.4, box: [1.0, 0.8], period: 0.45, size: 0.55 });
  place(c, [x - 0.2, 1.0, 6.8], [x - 0.35, 0.95, 1.0]);
  S.abu.face(c); followSun(S.scene, V(x, 0, 1));
  return { dof: DOF(5.8, 0.006), bloom: 0.2, grade: GARDEN_GRADE };
});
// 8. the bag stays empty (21.6 - 23.85): "gagal" 23.12
const sFail = gardenShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.lv.sprites, ...S.wind.sprites, S.T.kosong]); S.stall.group.visible = false; S.fan.group.visible = false; S.fsign.visible = false;
  S.abu.group.position.set(-0.5, 0, 0.8);
  const sw = Math.sin(range(t, 21.65, 22.85) * Math.PI * 4), peek = t >= 22.95;
  S.abu.set(peek ? { facing: 0.2, expr: 'worried', look: -0.5, tilt: 0.15, armR: [-0.9, -1.0], prop: 'bag', bag: { fill: 0, wind: 0 }, ph: +(t).toFixed(2) }
    : { facing: -0.6, expr: 'determined', lean: -0.1 * sw, armR: [lerp(-0.6, -2.6, (sw + 1) / 2), -0.2], prop: 'bag', bag: { fill: 0, wind: 1, windDir: -1 }, legL: [-0.4, 0.2], legR: [0.3, -0.1], wind: 0.4, windDir: -1, ph: +(t).toFixed(2) });
  S.lv.update(t, { at: V(-1.5, 1.2, 0.8), dir: sdir(c, V(-1, 0, 0)), len: 4, box: [1.2, 1.2], period: 0.9, size: 0.13 });
  S.wind.update(t, { on: peek ? 0.3 : 1, at: V(-1.3, 1.3, 0.8), dir: sdir(c, V(-1, 0, 0)), len: 4, box: [1.2, 1.0], period: 0.6, size: 0.5 });
  pop(S.T.kosong, t, 23.15, V(-0.25, 2.05, 0.8), { dur: 0.75, size: 0.28 });
  const k = easeInOut(range(lt, 0, 2.25));
  const d = orbit(c, V(-0.6, 1.0, 0.8), lerp(25, 10, k), lerp(5.2, 4.4, k), 1.25, { s: shake(t, 1) });
  S.abu.face(c); followSun(S.scene, V(-0.5, 0, 0.8));
  return { dof: DOF(d, 0.006), bloom: 0.2, grade: GARDEN_GRADE };
});
// 9. never give up (23.85 - 25.68): low hero angle
const sNever = gardenShot((S, c, lt, t) => {
  show(S, [S.abu.group, ...S.wind.sprites]); S.stall.group.visible = false; S.fan.group.visible = false; S.fsign.visible = false;
  S.abu.group.position.set(0, 0, 0.8);
  const f = easeOut(range(t, 24.3, 24.6));
  S.abu.set({ facing: 0.15, expr: 'determined', armR: [lerp(0.2, 2.0, f), lerp(-0.3, 1.0, f)], prop: f > 0.5 ? 'fist' : null, armL: [-0.2, 0.3], propL: 'bagL', bagL: { fill: 0, wind: 0.7, windDir: -1 }, wind: 0.35, windDir: -1, ph: +(t).toFixed(2) });
  S.wind.update(t, { on: 0.6, at: V(0, 1.6, 0.6), dir: -1, len: 3, box: [0.8, 0.5], period: 0.9, size: 0.45 });
  const k = easeOut(range(lt, 0, 1.8));
  const d = orbit(c, V(0.1, 1.3, 0.8), -8, lerp(3.8, 3.3, k), 0.35, { lookDy: 0.15, roll: 0.05 });
  S.abu.face(c); followSun(S.scene, V(0, 0, 0.8));
  return { dof: DOF(d, 0.006), bloom: 0.35, exposure: 1.05, grade: { sat: 1.1, tint: [1.04, 1.0, 0.94] } };
});
// 14. the stall opens + the sign (41.45 - 46.3): "gerai" 42.24, "papan tanda" 43.12, "Angin Asli" 44.56, "Premium" 45.6
const sStall = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, ...S.bags.map(b => b.group), ...S.sp.sprites, ...S.dust.sprites, S.T.poof]); S.fan.group.visible = false; S.fsign.visible = false;
  const k0 = hit(t, 42.2, 0.45); S.stall.group.scale.setScalar(k0); S.stall.group.visible = k0 > 0.01;
  const signY = 2.62 + 3 * (1 - easeOut(range(t, 43.2, 43.6))) - 0.08 * pulse(t, 43.6, 0.25);
  S.stall.sign.position.y = signY; S.stall.sign.rotation.z = 0.05 * Math.sin(t * 6) * (1 - range(t, 43.6, 44.4));
  S.stall.price.visible = t > 42.6;
  stallBags(S, t, { from: 42.5 });
  S.abu.group.position.copy(t < 42.2 ? V(-0.5, 0, 0.7) : SELLER);
  S.abu.set({ facing: t < 42.2 ? 0.3 : 0.4, expr: t < 44.5 ? 'happy' : 'smug', armL: t > 44.5 ? [-0.5, 1.4] : [-0.4, 0.4], armR: t > 44.5 ? [0.5, -1.4] : t > 42.2 && t < 43.1 ? [-2.4, -0.4] : [0.4, -0.5], ph: +(t).toFixed(2) });
  S.dust.update(t, () => V(0, 0.1, 0.4), { on: t > 42.2 && t < 43.0 ? 1 : 0, opacity: 0.5, rise: 0.4, drift: [0, 0, 0.6], grow: 3 });
  pop(S.T.poof, t, 42.3, V(0.9, 1.9, 0.6), { dur: 0.8, size: 0.28 });
  S.sp.burst(V(-0.7, 2.75, 0.5), t - 44.55, { spread: 0.6, size: 0.12, life: 0.6 }); if (t > 45.55) S.sp.burst(V(0.75, 2.5, 0.5), t - 45.6, { spread: 0.6, size: 0.14, life: 0.7 });
  const k = easeInOut(range(t, 41.45, 43.6)), k2 = easeInOut(range(t, 44.2, 46.3));
  const d = orbit(c, V(0, lerp(1.1, 1.5, k) + 0.5 * k2, 0.3), lerp(20, 8, k) - 6 * k2, lerp(7.6, 7.0, k) - 1.6 * k2, lerp(1.5, 1.6, k) + 0.6 * k2, { s: shake(t, 0.5) });
  faceAll(c, S.abu, ...S.bags); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.25 + 0.2 * pulse(t, 44.55, 0.5), grade: GARDEN_GRADE };
});
const CUSTP = V(0.85, 0, 1.0);
// 15. the first customer (46.3 - 50.0): "pelanggan" 48.08, "membeli" 48.88, "beg" 49.6
const sCust = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.cust.group, ...S.bags.map(b => b.group), S.T.kaching]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.sign.rotation.z = 0; S.stall.price.visible = true;
  stallBags(S, t, { take: 49.2 });
  const wk = range(t, 46.9, 48.7), ph = +(t).toFixed(2);
  S.cust.group.position.set(lerp(3.4, CUSTP.x, wk), 0, CUSTP.z);
  const pay = t >= 48.85 && t < 49.5, has = t >= 49.55;
  S.cust.set(wk > 0 && wk < 1 ? { ...walk(t * 1.6, -1), expr: 'happy' } : { facing: -0.5, expr: has ? 'happy' : 'neutral', armR: pay ? [-1.6, 0.2] : has ? [-0.5, -0.9] : [0.2, -0.2], prop: pay ? 'money' : has ? 'bag' : null, bag: { fill: 1 }, ph });
  S.abu.group.position.copy(SELLER);
  const give = t >= 49.2 && t < 49.6;
  S.abu.set({ facing: 0.5, expr: t > 48.9 ? 'money' : t > 47.6 ? 'happy' : 'smug', armR: give ? [-1.4, -0.3] : [0.4, -0.5], prop: give ? 'bag' : null, bag: { fill: 1 }, armL: [-0.4, 0.4], ph });
  pop(S.T.kaching, t, 49.0, V(0.1, 2.25, 0.4), { dur: 0.9, size: 0.3 });
  const k = easeInOut(range(lt, 0, 3.7));
  const d = orbit(c, V(lerp(0.6, 0.2, k), 1.15, 0.3), lerp(-2, -12, k), lerp(8.0, 7.2, k), 1.45, { s: shake(t, 0.5) });
  faceAll(c, S.abu, S.cust, ...S.bags); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.25, grade: GARDEN_GRADE };
});
// 16. she opens the bag (50.0 - 54.45): "dibuka" 52.44, "angin terus keluar" 53.2
const sOpen = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.cust.group, ...S.bags.map(b => b.group), ...S.wind.sprites, S.T.fwoosh]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.price.visible = true;
  stallBags(S, t, { take: 0 });
  S.cust.group.position.copy(CUSTP); S.abu.group.position.copy(SELLER);
  const ph = +(t).toFixed(2), open = t >= 52.4, blast = easeOut(range(t, 53.15, 53.4));
  const fill = open ? 1 - 0.5 * easeIn(range(t, 53.2, 53.6)) : 1;
  const untie = t > 51.1 && !open ? Math.sin(t * 30) * 0.08 : 0;
  // empty bag at the end flaps wildly from her hand like a released balloon
  S.cust.set({ facing: -0.4, expr: t < 51.1 ? 'happy' : !open ? 'neutral' : blast > 0 ? 'shock' : 'happy', look: -1, armR: [-1.2 + untie, -0.6], armL: open ? [-0.9, -0.4] : [-0.2 + untie, -1.6], prop: 'bag',
    bag: fill > 0.55 ? { fill: +fill.toFixed(2), wobble: open ? 2 : 0.3 } : { fill: 0, wind: 1, windDir: sdir(c, V(-1, 0, 0)) }, wind: blast, windDir: sdir(c, V(1, 0, 0)), lean: 0.1 * blast, mouth: blast > 0 ? 0.7 : 0, ph });
  S.abu.set({ facing: 0.5, expr: t > 52.4 ? 'shock' : 'money', armL: [-0.4, 0.4], armR: [0.4, -0.5], wind: blast * 0.5, windDir: sdir(c, V(-1, 0, 0)), ph });
  S.wind.update(t, { on: blast, at: V(0.0, 1.35, 0.4), dir: sdir(c, V(-1, 0, -0.6)), len: 1.6, box: [0.5, 0.4], period: 0.35, size: 0.5 });
  pop(S.T.fwoosh, t, 53.25, V(0.05, 2.2, 0.6), { dur: 1.2, size: 0.4 });
  const k = easeInOut(range(t, 50.0, 52.4)), k2 = easeOut(range(t, 53.2, 54.45));
  const d = orbit(c, V(lerp(0.75, 0.6, k) - 0.5 * k2, 1.3, lerp(1.0, 0.8, k)), lerp(-4, -14, k), lerp(4.2, 3.4, k) + 2.0 * k2, 1.45, { s: shake(t * 2, 0.5 + blast * 3) });
  faceAll(c, S.abu, S.cust, ...S.bags); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.25, grade: GARDEN_GRADE };
});
// 17. the blast hits his face and he falls (54.45 - 56.4): "muka" 55.04, falls ~55.6
const sBlast = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.cust.group, ...S.bags.map(b => b.group), ...S.wind.sprites, ...S.lv.sprites, S.T.buk]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.price.visible = true;
  stallBags(S, t, { take: 0 });
  S.cust.group.position.copy(CUSTP); S.abu.group.position.copy(SELLER);
  const ph = +(t).toFixed(2), fall = easeIn(range(t, 55.55, 55.95)), face = easeOut(range(t, 54.5, 54.8));
  const wd = sdir(c, V(-1, 0, 0));
  S.abu.set({ facing: 0.2, expr: 'blast', blastSquash: face, wind: 1, windDir: wd, armL: [lerp(-0.4, -2.4, face), -0.4], armR: [lerp(0.4, 2.4, face), 0.4], lean: wd * (0.15 * face + 1.45 * fall), dy: fall * 60, ph });
  S.cust.set({ facing: -0.4, expr: 'shock', armR: [-1.2, -0.6], armL: [-0.9, -0.4], prop: 'bag', bag: { fill: 0, wind: 1, windDir: wd }, wind: 1, windDir: -wd, mouth: 0.7, ph });
  const at = SELLER.clone().add(V(0.3, 1.5, 0.4));
  S.wind.update(t, { at, dir: wd, len: 2.0, box: [0.7, 0.5], period: 0.3, size: 0.5 });
  S.lv.update(t, { at, dir: wd, len: 2.0, box: [0.8, 0.6], period: 0.5, size: 0.1 });
  pop(S.T.buk, t, 55.9, V(-0.6, 1.2, -0.2), { dur: 0.5, size: 0.38 });
  const k = easeInOut(range(t, 55.3, 56.0));
  const d = orbit(c, V(lerp(-0.5, -0.1, k), lerp(1.45, 1.15, k), -0.6), lerp(6, -4, k), lerp(2.4, 5.4, k), lerp(1.55, 1.5, k), { s: shake(t * 2, 4 - 3 * k), roll: 0.06 * (1 - k) });
  faceAll(c, S.abu, S.cust, ...S.bags); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.25, grade: GARDEN_GRADE };
});
// 18. she wants her money back (56.4 - 58.6): he pops up from behind the table and pays her back
const sRefund = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.cust.group, ...S.bags.map(b => b.group), S.T.pulang]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.sign.rotation.z = 0.12; S.stall.price.visible = true;
  stallBags(S, t, { take: 0 });
  S.cust.group.position.copy(CUSTP); S.abu.group.position.copy(SELLER);
  const ph = +(t).toFixed(2), up = easeOut(range(t, 56.9, 57.4)), give = t >= 57.6, snatched = t >= 58.05;
  S.cust.set({ facing: -0.5, expr: 'angry', armR: snatched ? [0.3, -0.4] : [-1.4, -0.2], prop: snatched ? 'money' : 'bag', bag: { fill: 0, wind: 0 }, armL: [-0.5, 1.4], ph, bob: Math.round(6 * Math.abs(Math.sin(t * 9))) });
  S.abu.set({ facing: 0.5, expr: up < 0.5 ? 'blast' : 'worried', sit: Math.round(330 * (1 - up)), legL: [1.2 * (1 - up), -2.2 * (1 - up)], legR: [1.3 * (1 - up), -2.3 * (1 - up)], armL: [-0.3, 0.5],
    armR: give && !snatched ? [-1.5, -0.3] : [0.6, -0.5], prop: give && !snatched ? 'money' : null, moneyA: 0.3, tilt: 0.12 * (1 - up), ph, sweat: 1.2 });
  pop(S.T.pulang, t, 56.6, V(0.75, 2.2, 1.0), { dur: 1.4, size: 0.26 });
  const k = easeInOut(range(lt, 0, 2.2));
  const d = orbit(c, V(0.1, 1.15, 0.2), lerp(-6, -12, k), lerp(7.6, 7.0, k), 1.5, { s: shake(t, 0.5) });
  faceAll(c, S.abu, S.cust, ...S.bags); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.2, grade: GARDEN_GRADE };
});
// 19. disappointment (58.6 - 61.5) ; 20. not giving up (61.5 - 63.45)
const sSad = gardenShot((S, c, lt, t) => {
  show(S, [S.seat, S.stall.group, S.abu.group, ...S.bags.map(b => b.group), ...S.lv.sprites]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.sign.rotation.z = 0.12; S.stall.price.visible = true;
  stallBags(S, t, { take: 0 });
  S.abu.group.position.set(-0.1, 0, 1.0);
  S.abu.set({ ...SIT, facing: 0.1, expr: 'sad', armR: [-0.3, -0.7], prop: 'bag', bag: { fill: 0, wind: 0 }, armL: [0.3, 0.6], tilt: 0.08, headDy: 14, ph: +(t).toFixed(2) });
  S.lv.update(t, { at: V(0, 1.4, 1.0), dir: 1, len: 3, box: [1.4, 0.8], period: 6, size: 0.12 });
  const k = easeInOut(range(lt, 0, 2.9));
  const d = orbit(c, V(-0.1, 0.65, 1.0), lerp(-6, 4, k), lerp(4.6, 3.4, k), lerp(1.6, 1.3, k), { lookDy: 0.1 });
  faceAll(c, S.abu, ...S.bags); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.008), bloom: 0.15, exposure: 0.9, grade: { sat: 0.45, tint: [0.92, 0.97, 1.06] } };
});
const sNotGive = gardenShot((S, c, lt, t) => {
  show(S, [S.seat, S.stall.group, S.abu.group, ...S.bags.map(b => b.group), ...S.wind.sprites]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.sign.rotation.z = 0.12; S.stall.price.visible = true;
  stallBags(S, t, { take: 0 });
  S.abu.group.position.set(-0.1, 0, 1.0);
  const up = easeOut(range(t, 61.7, 62.2)), f = easeOut(range(t, 62.85, 63.1));
  S.abu.group.position.z = 1.0 + 0.25 * up;
  S.abu.set({ facing: 0.1, expr: up < 0.5 ? 'sad' : 'determined', sit: Math.round(135 * (1 - up)), legL: [lerp(1.42, -0.06, up), lerp(-1.42, 0, up)], legR: [lerp(1.52, 0.06, up), lerp(-1.52, 0, up)], armR: [lerp(-0.3, 2.0, f), lerp(-0.7, 1.0, f)], prop: f > 0.5 ? 'fist' : null, armL: [-0.2, 0.3], ph: +(t).toFixed(2), wind: 0.3, windDir: -1 });
  S.wind.update(t, { on: up, at: V(0, 1.7, 0.8), dir: -1, len: 3, box: [0.8, 0.5], period: 1.0, size: 0.4 });
  const sat = lerp(0.45, 1.08, up);
  const d = orbit(c, V(-0.1, 0.95, 1.0), 6, lerp(3.9, 3.4, up), lerp(0.9, 0.45, up), { lookDy: 0.2, roll: 0.04 * up });
  faceAll(c, S.abu, ...S.bags); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.006), bloom: 0.2 + 0.15 * up, exposure: lerp(0.9, 1.04, up), grade: { sat, tint: [lerp(0.92, 1.03, up), lerp(0.97, 1.0, up), lerp(1.06, 0.95, up)] } };
});
// 21. an even better idea (63.45 - 66.25): "idea" 64.96, "hebat" 65.81
const sIdea2 = gardenShot((S, c, lt, t) => {
  show(S, [S.seat, S.stall.group, S.abu.group, ...S.bags.map(b => b.group), S.T.ting]); S.fan.group.visible = false; S.fsign.visible = false;
  S.stall.group.scale.setScalar(1); S.stall.sign.rotation.z = 0.12; S.stall.price.visible = true; stallBags(S, t, { take: 0 });
  S.abu.group.position.set(-0.1, 0, 1.25);
  const b1 = hit(t, 64.95, 0.4), b2 = hit(t, 65.8, 0.4);
  S.abu.set({ facing: 0.1, expr: t < 64.9 ? 'squint' : 'idea', look: t < 64.9 ? 0.8 : 0, armR: t < 64.9 ? [-0.4, -2.5] : [2.4, 0.4], prop: t < 64.9 ? 'fist' : 'finger', armL: [-0.2, 0.3], bulb: +b1.toFixed(2), bulb2: +b2.toFixed(2), mouth: t < 64.9 ? 0 : 0.5, ph: +(t).toFixed(2) });
  pop(S.T.ting, t, 65.85, V(0.2, 2.45, 1.0), { dur: 0.4, size: 0.3 });
  const k = easeInOut(range(t, 63.45, 64.9)), k2 = easeOut(range(t, 64.95, 65.5)), k3 = easeInOut(range(t, 65.8, 66.25));
  c.fov = 32 + 8 * k3;
  const d = orbit(c, V(-0.05, 1.3 + 0.35 * k2, 1.0), lerp(-10, 0, k), lerp(4.2, 3.0, k) + 1.0 * k2 - 0.6 * k3, 1.35 + 0.35 * k2, { s: shake(t, 0.6) });
  faceAll(c, S.abu, ...S.bags); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.006), bloom: 0.3 + 0.3 * b1, grade: GARDEN_GRADE };
});
// the fan stands left of the stall front and blows towards +x; the queue waits beside the stall
const FANP = V(-0.55, 0, 1.35);
function fanCustomers(S, c, t, on) {
  const wd = sdir(c, V(1, 0, 0)), ph = +(t).toFixed(2);
  S.aunty.group.position.set(0.5, 0, 1.45); S.aunty.set({ facing: -0.3, expr: on > 0.3 ? 'bliss' : 'happy', wind: on, windDir: wd, armL: [-0.6 * on, 0.5], armR: [0.6 * on, -0.5], ph });
  S.uncle.group.position.set(1.2, 0, 0.8); S.uncle.set({ facing: -0.4, expr: 'happy', prop: 'coin', armR: [-0.6, -1.2], ph });
  S.kid.group.position.set(1.65, 0, 0.3); S.kid.set({ facing: -0.3, expr: 'happy', prop: 'coin', armR: [2.4, 0.3], ph, bob: Math.round(-12 * Math.abs(Math.sin(t * 6))) });
  S.cust.group.position.set(2.1, 0, -0.25); S.cust.set({ facing: -0.3, expr: 'happy', armR: [-0.4, -0.8], prop: 'coin', ph });
}
function fanSet(S, t) {
  S.stall.group.scale.setScalar(1); S.stall.sign.position.y = 2.62; S.stall.sign.rotation.z = 0; S.stall.price.visible = true; stallBags(S, t, { take: 0 });
  S.fan.group.rotation.y = Math.PI / 2; S.fsign.position.set(-0.15, 1.35, 0.72); S.fsign.rotation.y = 0;
}
// 22. the fan in front of the stall (66.25 - 71.0): "kipas" 67.12, "gerainya" 68.0, "mula menjual angin" 68.8-69.6
const sFan = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.uncle.group, S.aunty.group, S.kid.group, ...S.bags.map(b => b.group), S.fan.group, S.fsign, ...S.wind.sprites, ...S.lv.sprites, S.T.kaching]);
  fanSet(S, t);
  const roll = easeInOut(range(t, 66.3, 67.5)), on = easeIn(range(t, 68.75, 69.2));
  S.fan.group.position.set(lerp(-3.0, FANP.x, roll), 0, FANP.z);
  S.fan.spin(t * on * 26, on * 26);
  const fs = hit(t, 68.0, 0.4); S.fsign.scale.setScalar(fs); S.fsign.visible = fs > 0.01;
  const pushing = t < 67.5, flip = t >= 68.6 && t < 68.9;
  S.abu.group.position.copy(pushing ? V(S.fan.group.position.x - 0.75, 0, FANP.z + 0.2) : V(-1.3, 0, FANP.z + 0.2));
  S.abu.set(pushing ? { ...walk(t * 1.8, 1, 0.8), expr: 'determined', armR: [1.6, -0.2], armL: [1.5, -0.2], lean: 0.12, ph: +(t).toFixed(2) }
    : { facing: 0.4, expr: t > 69.6 ? 'money' : 'happy', armR: flip ? [1.5, -0.1] : t > 69.7 ? [1.2, 1.0] : [0.4, -0.5], prop: t > 69.8 ? 'coin' : null, armL: [-0.4, 0.4], ph: +(t).toFixed(2) });
  fanCustomers(S, c, t, on);
  const ak = range(t, 67.6, 68.9); S.aunty.group.position.x = lerp(2.8, 0.5, ak); if (ak > 0 && ak < 1) S.aunty.set({ ...walk(t * 1.6, -1), expr: 'happy' });
  S.wind.update(t, { on, at: V(0.6, 1.25, FANP.z), dir: sdir(c, V(1, 0, 0)), len: 2.0, box: [0.8, 0.4], period: 0.5, size: 0.42 });
  S.lv.update(t, { on, at: V(0.6, 1.2, FANP.z), dir: sdir(c, V(1, 0, 0)), len: 2.0, box: [0.8, 0.4], period: 0.7, size: 0.1 });
  pop(S.T.kaching, t, 69.85, V(-1.1, 2.15, 1.6), { dur: 0.9, size: 0.28 });
  const k = easeInOut(range(t, 66.25, 68.6)), k2 = easeInOut(range(t, 68.6, 71.0));
  const fx = S.fan.group.position.x, d = orbit(c, V(t < 67.5 ? fx - 0.2 : lerp(FANP.x - 0.2, -0.35, easeInOut(range(t, 67.5, 68.8))), 1.15, 1.1), lerp(8, 14, k) + 4 * k2, lerp(7.4, 8.0, k) - 0.6 * k2, 1.5, { s: shake(t, 0.5) });
  faceAll(c, S.abu, S.uncle, S.aunty, S.kid, ...S.bags); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.004), bloom: 0.25, grade: GARDEN_GRADE };
});
// 23. congratulations: crane out over the queue (71.0 - 76.5)
const sEnd = gardenShot((S, c, lt, t) => {
  show(S, [S.stall.group, S.abu.group, S.uncle.group, S.aunty.group, S.kid.group, S.cust.group, ...S.bags.map(b => b.group), S.fan.group, S.fsign, ...S.wind.sprites, ...S.conf.meshes, S.T.tahniah]);
  fanSet(S, t); S.fsign.scale.setScalar(1);
  S.fan.group.position.copy(FANP); S.fan.spin(t * 26, 26);
  S.abu.group.position.set(-1.3, 0, FANP.z + 0.2);
  S.abu.set({ facing: 0.4, expr: 'bliss', armR: [1.7, 1.2], prop: 'thumb', armL: [-0.4, 0.4], ph: +(t).toFixed(2), blush: 1 });
  fanCustomers(S, c, t, 1);
  S.wind.update(t, { at: V(0.6, 1.25, FANP.z), dir: sdir(c, V(1, 0, 0)), len: 2.0, box: [0.8, 0.5], period: 0.5, size: 0.42 });
  S.conf.update(t - 71.0, V(0.2, 0.5, 1.0), { w: 4, h: 3.2 });
  pop(S.T.tahniah, t, 71.1, V(0.0, 2.75, 1.2), { dur: 2.4, size: 0.42 });
  const k = easeInOut(range(t, 71.0, 76.5));
  const d = orbit(c, V(lerp(-0.4, 0.3, k), lerp(1.3, 1.0, k), lerp(1.3, 0.8, k)), lerp(12, 22, k), lerp(5.6, 13.0, k), lerp(1.6, 4.6, k), { s: shake(t, 0.4) });
  faceAll(c, S.abu, S.uncle, S.aunty, S.kid, S.cust, ...S.bags); followSun(S.scene, V(0, 0, 1));
  return { dof: DOF(d, 0.003), bloom: 0.3, grade: GARDEN_GRADE };
});

const T = [0, 3.75, 7.3, 8.85, 10.2, 14.45, 17.0, 19.85, 21.6, 23.85, 25.68, 28.9, 35.0, 38.85, 41.45, 46.3, 50.0, 54.45, 56.4, 58.6, 61.5, 63.45, 66.25, 71.0, DURATION + 1];
const ORDER = [sRest, sGust, sHair, sShirt, sIdea, sSell, sGrab, sChase, sFail, sNever, sBuild, sParts, sHours, sBags, sStall, sCust, sOpen, sBlast, sRefund, sSad, sNotGive, sIdea2, sFan, sEnd];
export const SHOTS = ORDER.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
