// "12 jam demi sebuah impian": a delivery rider's day — 2D cards in real 3D sets (Poly Haven HDRIs) + screen-space VFX.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { human, rider, walk, run, RIDER, RIDER_HOME, ANGRY, CUST2 } from './chars2d.js';
import { A, SUN_RAW, groundedWorld, followSun, smokeTrail } from './world.js';
import * as P from './props_rider.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [[DUR - 0.8, DUR - 0.1, DUR + 1, DUR + 2]];
Object.assign(SUN_RAW, {
  small_empty_room_4: V(0.809, 0.3, 0.587), sunset_jhbcentral: V(0.720, 0.172, 0.672), wide_street_01: V(0.486, 0.799, 0.353), comfy_cafe: V(0.685, 0.545, 0.484),
  old_apartments_walkway: V(0.713, 0.25, 0.687), urban_street_03: V(0.460, 0.875, 0.153), piazza_martin_lutero: V(0.739, 0.412, 0.533), vignaioli_night: V(0.485, 0.4, -0.855), rooftop_night: V(0.683, 0.3, -0.719),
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
const DK = 1.4;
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
const hit = (t, t0, d = 0.35) => P.popScale(range(t, t0, t0 + d));
const PH = (t) => Math.floor(t * 15) / 15;
const big = (t, t0, t1, text, o = {}) => (t >= t0 && t < t1) ? { text, op: Math.min(1, range(t, t0, t0 + 0.12) * 1) * (1 - range(t, t1 - 0.2, t1)), scale: 0.85 + 0.15 * easeOut(range(t, t0, t0 + 0.25)), ...o } : null;
// whip transition: flash + blur at the very start of a shot
const whip = (lt, d = 0.18) => (lt < d ? 1 - lt / d : 0);

const WORLD = (name, rot, opts = {}) => ({ makeStage }) => {
  const scene = makeStage({ shadowSize: 6 });
  groundedWorld(scene, name, { rot, height: 1.6, radius: 40, extent: 7, ...opts });
  return scene;
};
function baseSet(name, rot, opts, extra) {
  return memo(({ makeStage }) => {
    const scene = WORLD(name, rot, opts)({ makeStage });
    const tint = opts.cardTint || [1, 1, 1];
    const ex = human(RIDER, { shadowW: 0.6 }); ex.tint(tint); scene.add(ex.group);
    const bike = rider(RIDER, { shadowW: 1.1 }); bike.tint(tint); scene.add(bike.group);
    const smoke = smokeTrail(scene, { n: 18, size: 0.35, life: 1.0, color: 0xb8b8b8 });
    const sp = P.sparks(scene, 30);
    const S = { scene, ex, bike, smoke, sp, T: {}, all: [ex.group, bike.group, ...smoke.sprites, ...sp.sprites] };
    if (extra) extra(S, scene, tint);
    for (const v of Object.values(S.T)) { scene.add(v); S.all.push(v); }
    return S;
  });
}
function shot(SET, fn, fov = 32) { return ({ makeStage }) => { const S = SET({ makeStage }); const c = cam(fov); return { scene: S.scene, camera: c, update(lt, t) { c.fov = fov; S.ex.lift(0); S.bike.mesh.rotation.z = 0; return fn(S, c, lt, t); } }; }; }
const exhaust = (S) => S.bike.group.position.clone().add(V(-0.75, 0.3, 0.05));
const bikeSet = (S, t, o = {}) => S.bike.set({ wheel: o.v ? PH(t) * o.v * 4 : 0, blur: (o.v || 0) > 3 ? 1 : 0, shake: Math.round(Math.sin(t * 60) * (o.rev || 0.6)), rider: { expr: 'determined', facing: 1, ph: PH(t), ...(o.rider || {}) }, ...(o.extra || {}) });

// ================= SETS =================
const ROOM = baseSet('small_empty_room_4', Math.PI, { envI: 0.7, sunI: 1.2, tint: [0.8, 0.82, 0.9], cardTint: [0.96, 0.96, 1.0] }, (S, scene) => {
  S.bed = P.makeBed(); S.bed.position.set(-0.6, 0, -0.4); scene.add(S.bed);
  S.home = human(RIDER_HOME, { shadowW: 0.6 }); scene.add(S.home.group); S.all.push(S.home.group);
  S.phone = P.makePhone(); scene.add(S.phone.group); S.all.push(S.phone.group);
  S.door = P.makeDoor(0x7a5a3a); S.door.group.position.set(1.6, 0, -1.6); scene.add(S.door.group);
  S.lamp = new THREE.PointLight(0xffc890, 0, 5, 2); S.lamp.position.set(-1.4, 1.6, 0.2); scene.add(S.lamp);
  S.holo = P.heroHolo(); scene.add(S.holo.mesh); S.all.push(S.holo.mesh);
  S.rays = P.godRays(scene, 11); S.all.push(S.rays.group);
  S.flare = P.glow(scene, 'rgba(255,230,170,1)', 2); S.all.push(S.flare);
  S.thoughts = { house: P.thought('house'), family: P.thought('family') }; for (const v of Object.values(S.thoughts)) { scene.add(v); S.all.push(v); }
  Object.assign(S.T, { q: P.comicText('???', { size: 0.4 }), rm: P.comicText('RM 5...', { color: '#ffd23a', size: 0.3 }), ugh: P.comicText('ADUHAI...', { size: 0.34 }), wow: P.comicText('LEGENDARY!', { color: '#ffd23a', size: 0.4 }) });
});
const DAWN = baseSet('sunset_jhbcentral', -Math.PI / 2, { envI: 0.8, sunI: 1.6, sunCol: 0xffc890 }, (S, scene) => {
  S.sun = P.glow(scene, 'rgba(255,200,120,1)', 7); S.all.push(S.sun);
  S.T.go = P.comicText('JOM!', { color: '#ffd23a', size: 0.4 });
});
const STREET = baseSet('wide_street_01', -Math.PI / 2, { envI: 1.0, sunI: 2.6, extent: 9 }, (S, scene) => {
  S.cars = [0xd8382c, 0x2f6fd0, 0xe8e4da, 0x3a3f46, 0x2fb36a].map((c, i) => { const m = P.makeCar(c); scene.add(m); S.all.push(m); return m; });
  S.tl = P.makeTrafficLight(); S.tl.group.position.set(6, 0, -2.2); scene.add(S.tl.group);
  S.sun = P.glow(scene, 'rgba(255,240,200,1)', 9); S.all.push(S.sun);
  S.dream = P.glow(scene, 'rgba(255,215,110,1)', 2); S.all.push(S.dream);
  S.dreamRays = P.godRays(scene, 9, 0xffd890); S.all.push(S.dreamRays.group);
  S.aura = P.glow(scene, 'rgba(255,40,30,1)', 0.6); S.all.push(S.aura);
  Object.assign(S.T, { vroom: P.comicText('VRRMM!', { color: '#ffd23a', size: 0.36 }), hot: P.comicText('PANAS!!', { color: '#ff6a3a', size: 0.4 }), q: P.comicText('?', { size: 0.5 }) });
});
const CAFE = baseSet('comfy_cafe', 0, { envI: 0.9, sunI: 1.2, sunCol: 0xffe0b8 }, (S, scene) => {
  S.clock = new THREE.Group(); scene.add(S.clock); S.all.push(S.clock);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), new THREE.MeshBasicMaterial({ map: P.canvasTex(256, 256, (g) => { g.fillStyle = '#f8f4ee'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2b2026'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = '#2b2026'; g.fillRect(128 + Math.cos(a) * 100 - 4, 128 + Math.sin(a) * 100 - 4, 8, 8); } }) }));
  S.clock.add(face); S.hands = [0.2, 0.28].map((l, i) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.02 - i * 0.006, l, 0.01).translate(0, l / 2, 0), new THREE.MeshBasicMaterial({ color: i ? 0xd8382c : 0x2b2026 })); h.position.z = 0.01; S.clock.add(h); return h; });
  S.clock.position.set(0.6, 2.2, -1.9);
  S.bag = P.makeBread(); S.bag.visible = false;
  Object.assign(S.T, { zzz: P.comicText('TUNGGU...', { size: 0.3 }), done: P.comicText('SIAP!', { color: '#2fb36a', size: 0.3 }) });
});
const CORR = baseSet('old_apartments_walkway', Math.PI, { envI: 0.9, sunI: 1.6 }, (S, scene) => {
  S.door = P.makeDoor(0x4a8a8a); S.door.group.position.set(0.3, 0, -1.6); scene.add(S.door.group);
  S.cust = human(ANGRY, { shadowW: 0.55 }); scene.add(S.cust.group); S.all.push(S.cust.group);
  Object.assign(S.T, { knock: P.comicText('TOK! TOK!', { size: 0.26 }), late: P.comicText('LAMBAT!!', { color: '#ff4a3a', size: 0.36 }), bam: P.comicText('BAM!', { color: '#ffd23a', size: 0.5 }), sigh: P.comicText('...', { size: 0.3 }) });
});
const RAIN = baseSet('urban_street_03', -Math.PI / 2, { envI: 0.45, sunI: 0.5, sunCol: 0xa8b8d8, tint: [0.45, 0.5, 0.6], extent: 9, cardTint: [0.72, 0.78, 0.9] }, (S, scene) => {
  scene.fog = new THREE.FogExp2(0x3a4450, 0.03);
  S.car = P.makeCar(0x2a2a2e); scene.add(S.car); S.all.push(S.car);
  S.hl = new THREE.SpotLight(0xfff0d0, 0, 25, 0.5, 0.5, 1); scene.add(S.hl, S.hl.target);
  S.splash = smokeTrail(scene, { n: 16, size: 0.4, life: 0.5, color: 0xc8d4e0 }); S.all.push(...S.splash.sprites);
  Object.assign(S.T, { skreet: P.comicText('SKREEEET!', { color: '#ffd23a', size: 0.4 }), ok: P.comicText('FUH... SELAMAT', { size: 0.24 }) });
});
const PARK = baseSet('piazza_martin_lutero', -Math.PI / 2, { envI: 1.0, sunI: 2.4, extent: 7 }, (S, scene) => {
  S.bread = P.makeBread(); scene.add(S.bread); S.all.push(S.bread);
  S.bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 16), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.55, roughness: 0.05 })); scene.add(S.bottle); S.all.push(S.bottle);
  S.phone = P.makePhone(); scene.add(S.phone.group); S.all.push(S.phone.group);
  Object.assign(S.T, { ding: P.comicText('TING!', { color: '#ffd23a', size: 0.3 }) });
});
const NIGHT = baseSet('vignaioli_night', -Math.PI / 2, { envI: 0.8, sunI: 0.6, sunCol: 0xffc890, cardTint: [0.85, 0.82, 0.9] }, (S, scene) => {
  S.cust = human(CUST2, { shadowW: 0.55 }); S.cust.tint([0.85, 0.82, 0.9]); scene.add(S.cust.group); S.all.push(S.cust.group);
  S.streaks = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.04), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff5a3a : 0xffe0a0, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); scene.add(m); S.all.push(m); m.userData = { y: 0.4 + (i % 5) * 0.35, z: -1.5 - (i % 3), o: i * 0.37 }; return m; });
  Object.assign(S.T, { thanks: P.comicText('...', { size: 0.3 }) });
});
const ROOF = baseSet('rooftop_night', Math.PI / 2, { envI: 0.7, sunI: 0.8, sunCol: 0xffb890, cardTint: [0.9, 0.86, 0.92] }, (S, scene) => {
  S.notes = Array.from({ length: 9 }, (_, i) => { const n = P.makeNote(i % 3 === 2 ? 1 : 10); scene.add(n); S.all.push(n); return n; });
  S.stars = Array.from({ length: 40 }, (_, i) => { const s = P.glow(scene, 'rgba(255,255,255,1)', 0.25); s.position.set(-12 + (i * 37) % 24, 7 + (i * 13) % 6, -14 - (i % 5)); S.all.push(s); return s; });
  S.meteor = P.glow(scene, 'rgba(200,230,255,1)', 0.8); S.all.push(S.meteor);
  Object.assign(S.T, { fuel: P.comicText('MINYAK', { color: '#ff6a3a', size: 0.16 }), food: P.comicText('MAKAN', { color: '#ffd23a', size: 0.16 }), save: P.comicText('SIMPANAN', { color: '#2fb36a', size: 0.16 }), left: P.comicText('BAKI: RM 12', { color: '#ffffff', size: 0.2 }) });
});
// the phone stage: a dark room of out-of-focus city lights
const PHONE = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 2 });
  scene.userData.sky.visible = false; scene.background = new THREE.Color(0x0a0c14); scene.environment = A.vignaioli_nightEnv; scene.environmentIntensity = 0.7;
  scene.traverse(o => { if (o.material?.isShadowMaterial) o.visible = false; });
  const phone = P.makePhone(); scene.add(phone.group);
  const bokeh = Array.from({ length: 40 }, (_, i) => { const cols = ['rgba(255,170,80,1)', 'rgba(255,90,70,1)', 'rgba(120,180,255,1)', 'rgba(255,230,150,1)']; const s = P.glow(scene, cols[i % 4], 0.3 + (i % 5) * 0.12); s.position.set(-2 + (i * 0.37 % 4), -1.5 + (i * 0.61 % 3), -2.5 - (i % 4) * 0.6); s.material.opacity = 0.55; return s; });
  const rays = P.godRays(scene, 13, 0xffd890); rays.group.position.set(0, 0.5, -0.4); rays.group.scale.setScalar(0.4);
  const sp = P.sparks(scene, 40);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.23, 64), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, toneMapped: false, depthWrite: false })); scene.add(ring);
  const T = { stars: P.comicText('★☆☆☆☆', { color: '#ffc21a', size: 0.06 }), ok: P.comicText('BERJAYA!', { color: '#2fb36a', size: 0.06 }), feed: P.comicText('...', { size: 0.05 }) };
  Object.values(T).forEach(s => scene.add(s));
  return { scene, phone, bokeh, rays, sp, ring, T, all: [rays.group, ring, ...sp.sprites, ...Object.values(T)] };
});
function phoneShot(fn) {
  return ({ makeStage }) => { const S = PHONE({ makeStage }); const c = cam(34); return { scene: S.scene, camera: c, update(lt, t) { show(S, []); S.bokeh.forEach((b, i) => { b.position.x += 0; b.material.opacity = 0.45 + 0.2 * Math.sin(t + i); }); S.phone.group.rotation.set(0, 0, 0); S.phone.group.position.set(0, 0, 0); return fn(S, c, lt, t); } }; };
}
const phoneCam = (c, t, d = 0.62, { yaw = 0, roll = 0, dy = 0 } = {}) => { const s = shake(t, 0.6); place(c, [Math.sin(yaw * deg) * d + s[0] * 0.2, dy + s[1] * 0.2, Math.cos(yaw * deg) * d], [0, dy * 0.6, 0], roll); return d; };

// ================= SHOTS =================
// 1. dawn over the city (0 - 4.3)
const sDawn = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun]);
  const k = easeInOut(range(t, 0, 4.3));
  S.sun.position.set(-4 + k * 1, -0.5 + k * 2.6, -26); S.sun.scale.setScalar(6 + 2 * k);
  place(c, [lerp(1.5, 0.5, k), lerp(2.2, 2.6, k), 4], [lerp(-1, -0.4, k), lerp(1.8, 2.6, k), -10]);
  return { dof: DOF(10, 0.001), bloom: 0.7, exposure: lerp(0.55, 1.0, k), grade: { sat: 1.1, tint: [1.08, 0.94, 0.9] }, fx: { vig: 0.45 }, big: big(t, 0.8, 3.9, '6:00 PAGI', { size: 120, top: 30, color: '#ffd8a0' }) };
});
// 2. the alarm (4.3 - 6.1)
const sAlarm = phoneShot((S, c, lt, t) => {
  S.phone.set('alarm', { time: '6:00', ring: +(Math.abs(Math.sin(t * 10))).toFixed(1) });
  S.phone.group.rotation.z = Math.sin(t * 60) * 0.04; S.phone.group.position.x = Math.sin(t * 47) * 0.005;
  phoneCam(c, t, lerp(0.75, 0.5, range(t, 4.3, 6.1)), { roll: 0.08 });
  return { dof: DOF(0.6, 0.02), bloom: 0.6, fx: { ca: 0.004 + 0.004 * Math.abs(Math.sin(t * 10)), flash: whip(lt) * 0.6 } };
});
// 3. he wakes up (6.1 - 8.5)
const sWake = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.home.group]); S.door.open(0); S.lamp.intensity = 0;
  const up = easeInOut(range(t, 6.4, 7.6));
  S.home.group.position.set(-0.3, 0.18, 0.1); S.home.mesh.rotation.z = 0;
  S.home.set({ ph: PH(t), facing: 0.1, expr: t < 7.2 ? 'blink' : 'squint', tilt: (1 - up) * 0.35, headDy: Math.round((1 - up) * 30), sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: t > 7.4 ? [-0.8, -2.4] : [0.3, -0.3], prop: t > 7.4 ? 'fist' : null, mouth: t > 7.6 && t < 8.1 ? 0.6 : 0 });
  const k = easeInOut(range(t, 6.1, 8.5));
  const d = orbit(c, V(-0.5, 0.7, -0.2), lerp(10, 20, k), lerp(3.2, 2.6, k), 1.3, { s: shake(t, 0.4) });
  S.home.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.4, exposure: 0.85, grade: { sat: 0.85, tint: [0.92, 0.95, 1.05] }, fx: { flash: whip(lt) * 0.5 } };
});
// 4. nameless, faceless (8.5 - 12.6): "Namanya tidak dikenali" / "Wajahnya jarang dipandang"
const sNameless = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.q]); S.door.open(0);
  S.ex.group.position.set(0.2, 0, 0.3);
  S.ex.set({ ph: PH(t), facing: 0, expr: 'neutral', noHelmet: true, armL: [-0.3, 0.3], armR: [0.3, -0.3] });
  pop(S.T.q, t, 8.7, V(0.2, 2.05, 0.3), { dur: 3.6, size: 0.3 });
  const k = easeInOut(range(t, 8.5, 12.6));
  const d = orbit(c, V(0.2, 1.3, 0.3), lerp(-25, 25, k), lerp(3.2, 2.6, k), 1.4, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  const gl = t > 10.2 && t < 11.0 ? 0.6 : (t > 8.5 && t < 8.9 ? 0.4 : 0);
  return { dof: DOF(d, 0.006), bloom: 0.4, exposure: 0.9, grade: { sat: 0.55 + 0.2 * k, tint: [0.92, 0.95, 1.05] }, fx: { glitch: gl, ca: 0.003, vig: 0.5 } };
});
// 5. gear on, the wallet with RM5 (12.6 - 17.3)
const sGear = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.rm]); S.door.open(0);
  S.ex.group.position.set(0.2, 0, 0.3);
  const helm = t > 13.3;
  S.ex.set({ ph: PH(t), facing: 0.1, expr: t < 15.0 ? 'determined' : 'worried', noHelmet: !helm, armR: t < 13.3 ? [-2.6, 0.3] : t > 14.6 ? [-0.9, -1.0] : [-0.3, -0.3], prop: t > 14.6 ? 'money' : null, armL: [-0.3, 0.3], look: t > 14.6 ? 0.6 : 0 });
  pop(S.T.rm, t, 15.2, V(0.45, 1.85, 0.5), { dur: 2.0, size: 0.26 });
  S.sp.burst(V(0.2, 2.0, 0.3), t - 13.3, { spread: 0.6, size: 0.06, life: 0.6 });
  const k = easeInOut(range(t, 12.6, 17.3));
  const d = orbit(c, V(0.25, lerp(1.6, 1.3, k), 0.3), lerp(20, -10, k), lerp(1.9, 2.3, k), lerp(1.7, 1.4, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.45, exposure: 0.95, grade: { sat: 0.85, tint: [0.95, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.4 } };
});
// 6. out of the door, into the light (17.3 - 19.65): "mengubah kehidupannya" 18.3
const sDoor = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.ex.group, S.rays.group, S.flare]);
  const op = easeInOut(range(t, 17.4, 18.3)); S.door.open(op);
  const wk = range(t, 18.2, 19.65);
  S.ex.group.position.set(lerp(0.8, 1.6, wk), 0, lerp(0.2, -1.3, wk));
  S.ex.set({ ph: PH(t), ...walk(t * 1.3, 0.5, 0.7), expr: 'determined' });
  S.rays.group.position.set(1.6, 2.4, -1.55); S.rays.update(t, op); S.flare.position.set(1.6, 1.2, -1.4); S.flare.scale.setScalar(1.5 + op * 1.5); S.flare.material.opacity = op;
  const d = orbit(c, V(1.0, 1.2, -0.6), -25, 3.6, 1.3, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(1, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.5 + op * 0.8, exposure: 0.9 + op * 0.3, grade: { sat: 1.0, tint: [1.05, 1.0, 0.94] }, fx: { flash: pulse(t, 18.25, 0.4) * 0.6, flashCol: [1, 0.95, 0.85] } };
});
// 7. the engine starts (19.65 - 22.3)
const sStart = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group, ...S.smoke.sprites, S.T.vroom]); S.cars.forEach(m => (m.visible = false)); S.tl.group.visible = false;
  S.bike.group.position.set(0, 0, 1.6);
  const rev = t > 20.4 ? 1 : 0.2;
  bikeSet(S, t, { rev: 1 + rev * 3, rider: { expr: t > 20.4 ? 'smug' : 'determined' } });
  S.smoke.update(t, () => exhaust(S), { on: 1, opacity: 0.3 + rev * 0.3, drift: [-0.5, 0, 0.2], rise: 0.3 });
  pop(S.T.vroom, t, 20.5, V(0.2, 2.2, 1.7), { dur: 1.2, size: 0.3 });
  const k = easeInOut(range(t, 19.65, 22.3));
  const d = orbit(c, V(0.2, 0.9, 1.6), lerp(30, 10, k), lerp(4.6, 3.8, k), 1.0, { s: shake(t * 2, 1 + rev * 2) });
  S.bike.face(c); followSun(S.scene, V(0, 0, 1.6));
  return { dof: DOF(d, 0.004), bloom: 0.4, grade: { sat: 1.1, tint: [1.04, 1.0, 0.95] }, fx: { flash: whip(lt) * 0.6 } };
});
// 8. the first order (22.3 - 25.85)
const sOrder = phoneShot((S, c, lt, t) => {
  show(S, [S.ring, ...S.sp.sprites]);
  S.phone.set('order', { pop: +hit(t, 22.5, 0.4).toFixed(2), tap: t > 24.8 });
  S.ring.position.set(0.04, -0.075, 0.01); S.ring.scale.setScalar(t > 24.7 ? 0.2 + range(t, 24.7, 25.2) * 0.6 : 0.0001); S.ring.material.opacity = 1 - range(t, 24.7, 25.2);
  S.sp.burst(V(0, 0, 0.05), t - 24.8, { spread: 0.25, size: 0.02, life: 0.8 });
  S.phone.group.rotation.y = Math.sin(t * 0.8) * 0.15;
  phoneCam(c, t, lerp(0.7, 0.52, range(t, 22.3, 25.85)), { yaw: -10 });
  return { dof: DOF(0.55, 0.02), bloom: 0.6, fx: { flash: whip(lt) * 0.5, ca: 0.002 } };
});
// riding helper: the rider moves along +x at speed v, camera tracks
function rideCam(S, c, t, x, z, { yaw = 15, d = 5.5, h = 1.3, lead = 0.6 } = {}) {
  return orbit(c, V(x + lead, 0.9, z), yaw, d, h, { s: shake(t * 2, 1.6) });
}
// 9. into the traffic (25.85 - 32.35): lights turn green at 27.4
const sRide1 = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group, ...S.cars, S.tl.group]);
  const go = t < 27.4 ? 0 : 1, x = -6 + (t < 27.4 ? 0 : (t - 27.4) * 6.5);
  S.tl.set(t < 26.8 ? 0 : t < 27.4 ? 1 : 2); S.tl.group.position.set(-3.5, 0, -0.4);
  S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: go * 8, rev: go ? 2 : 0.6, rider: { expr: 'determined', lean: go * 0.12 } });
  S.cars.forEach((m, i) => { m.position.set(-8 + i * 7 + (t - 25.85) * (i % 2 ? 9 : 4), 0, i % 2 ? -1.6 : -4.6); m.rotation.y = 0; });
  const d = rideCam(S, c, t, x, 1.6, { yaw: lerp(25, 8, range(t, 25.85, 32.35)), d: 6.2 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.004), bloom: 0.4, grade: { sat: 1.1, tint: [1.05, 1.0, 0.94] }, fx: { speed: go * 0.6, flash: whip(lt) * 0.5, heat: 0.4 } };
});
// 10. waiting at the restaurant, the clock spins (32.35 - 35.6)
const sWait = shot(CAFE, (S, c, lt, t) => {
  show(S, [S.ex.group, S.clock, S.T.zzz]);
  S.ex.group.position.set(0.0, 0, -0.6);
  S.ex.set({ ph: PH(t), facing: 0.3, expr: 'worried', look: 0.7, armL: [-0.2, 0.4], armR: [0.6, -1.4], bob: Math.round(-6 * Math.abs(Math.sin(t * 8))) });
  const spin = (t - 32.35) * 9; S.hands[0].rotation.z = -spin / 12; S.hands[1].rotation.z = -spin;
  pop(S.T.zzz, t, 33.2, V(0.0, 2.1, -0.6), { dur: 2.2, size: 0.26 });
  const k = easeInOut(range(t, 32.35, 35.6));
  const d = orbit(c, V(0.3, 1.5, -0.9), lerp(-20, 5, k), lerp(4.0, 3.4, k), 1.5, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -0.5));
  return { dof: DOF(d, 0.005), bloom: 0.45, grade: { sat: 1.0, tint: [1.04, 0.98, 0.92] }, fx: { flash: whip(lt) * 0.5, ca: 0.002 } };
});
// 11. the customer is impatient (35.6 - 38.3)
const sImpatient = phoneShot((S, c, lt, t) => {
  const n = 1 + Math.floor(range(t, 35.8, 37.9) * 4);
  S.phone.set('chat', { n: Math.min(4, n) });
  S.phone.group.rotation.z = (n >= 3 ? Math.sin(t * 50) * 0.02 : 0);
  phoneCam(c, t, 0.58, { yaw: 8, roll: -0.05 });
  return { dof: DOF(0.58, 0.02), bloom: 0.5, fx: { flash: whip(lt) * 0.5, flashCol: [1, 0.4, 0.3], ca: n >= 3 ? 0.006 : 0.002 } };
});
// 12. the condo corridor, a knock (38.3 - 42.55)
const sCorridor = shot(CORR, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.knock]); S.door.open(0);
  const wk = range(t, 38.3, 40.6);
  S.ex.group.position.set(lerp(-2.2, 0.0, wk), 0, -0.6);
  const knock = t > 40.9 && t < 42.3;
  S.ex.set({ ph: PH(t), ...(wk < 1 ? walk(t * 1.3, 1, 0.8) : { facing: 0.4 }), expr: 'neutral', armR: knock ? [-2.2 + Math.abs(Math.sin(t * 14)) * 0.4, 0.4] : [-0.6, -0.8], prop: knock ? 'fist' : 'bag', bag: { fill: 1, size: 0.6 } });
  pop(S.T.knock, t, 41.0, V(0.5, 1.7, -1.4), { dur: 1.2, size: 0.22 });
  const k = easeInOut(range(t, 38.3, 42.55));
  const d = orbit(c, V(lerp(-1.4, 0.2, k), 1.2, -0.9), lerp(30, 20, k), 4.4, 1.5, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -1));
  return { dof: DOF(d, 0.004), bloom: 0.4, grade: { sat: 1.0, tint: [1.0, 1.0, 1.0] }, fx: { flash: whip(lt) * 0.5 } };
});
// 13. the angry customer (42.55 - 48.6)
const sAngry = shot(CORR, (S, c, lt, t) => {
  show(S, [S.ex.group, S.cust.group, S.T.late]); S.door.open(easeOut(range(t, 42.6, 43.0)));
  S.ex.group.position.set(-0.4, 0, -0.5); S.cust.group.position.set(0.55, 0, -1.35);
  const yell = Math.abs(Math.sin(t * 9));
  S.cust.set({ ph: PH(t), facing: -0.5, expr: 'angry', mouth: 0.3 + 0.7 * yell, armR: t < 45 ? [-1.5, -0.2] : [-1.6, 0.3], prop: t < 45 ? 'bag' : 'finger', bag: { fill: 0.7, size: 0.6 }, bob: Math.round(yell * 6) });
  S.ex.set({ ph: PH(t), facing: 0.5, expr: t < 45 ? 'shock' : 'worried', sweat: 1.2, armL: [-0.3, 0.4], armR: t > 46.5 ? [-1.4, -0.4] : [0.3, -0.3], prop: t > 46.5 ? 'finger' : null });
  pop(S.T.late, t, 43.2, V(0.55, 2.3, -1.3), { dur: 2.6, size: 0.3 });
  const k = easeInOut(range(t, 42.55, 48.6));
  const d = orbit(c, V(0.05, 1.3, -0.9), lerp(-10, 15, k), lerp(4.0, 3.2, k), 1.4, { s: shake(t * 2, 0.6 + yell) });
  S.ex.face(c); S.cust.face(c); followSun(S.scene, V(0, 0, -1));
  return { dof: DOF(d, 0.005), bloom: 0.4, grade: { sat: 1.05, tint: [1.06, 0.95, 0.94] }, fx: { ca: 0.002 + yell * 0.003, flash: (pulse(t, 43.2, 0.25) + pulse(t, 45.1, 0.25)) * 0.35, flashCol: [1, 0.3, 0.2] } };
});
// 14. the door slams (48.6 - 51.7)
const sSlam = shot(CORR, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.bam, S.T.sigh]); S.door.open(1 - easeIn(range(t, 48.7, 48.95)));
  S.ex.group.position.set(-0.2, 0, -0.5);
  S.ex.set({ ph: PH(t), facing: 0.2, expr: t < 49 ? 'shock' : 'sad', armL: [-0.2, 0.3], armR: [0.2, -0.3], headDy: t > 49.5 ? 10 : 0 });
  pop(S.T.bam, t, 48.95, V(0.3, 1.6, -1.4), { dur: 0.6, size: 0.4 }); pop(S.T.sigh, t, 50.2, V(-0.2, 2.05, -0.5), { dur: 1.4, size: 0.26 });
  const k = easeInOut(range(t, 48.9, 51.7));
  const d = orbit(c, V(-0.2, 1.65, -0.5), lerp(10, -5, k), lerp(2.6, 1.8, k), 1.6, { s: shake(t * 2, t > 48.95 && t < 49.3 ? 6 : 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -1));
  return { dof: DOF(d, 0.008), bloom: 0.35, exposure: 0.9, grade: { sat: 0.6, tint: [0.92, 0.95, 1.05] }, fx: { flash: pulse(t, 48.95, 0.12) * 0.6, ca: pulse(t, 48.95, 0.4) * 0.01, vig: 0.55 } };
});
// 15. one star (51.7 - 55.3): "tidak berguna" 54.3-54.9
const sRating = phoneShot((S, c, lt, t) => {
  S.phone.set('rating', { stars: 1 });
  phoneCam(c, t, lerp(0.7, 0.48, range(t, 51.7, 55.3)), { yaw: -6 });
  return { dof: DOF(0.55, 0.02), bloom: 0.45, grade: { sat: 0.7 }, fx: { glitch: t > 54.2 && t < 55.0 ? 0.8 : 0, flash: whip(lt) * 0.4, vig: 0.5 } };
});
// 16. the sky turns (55.3 - 59.0)
const sStorm = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group]); S.cars.forEach(m => (m.visible = false)); S.tl.group.visible = false;
  const x = -2 + (t - 55.3) * 4; S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: 5, rev: 1.5 });
  const k = range(t, 55.3, 59.0);
  const d = rideCam(S, c, t, x, 1.6, { yaw: 30, d: 7, h: 1.0 });
  c.lookAt(x + 1, 1.2 + k * 1.6, 0);
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.003), bloom: 0.4, exposure: lerp(1.0, 0.55, k), grade: { sat: lerp(1.0, 0.6, k), tint: [lerp(1, 0.8, k), lerp(1, 0.86, k), lerp(1, 1.0, k)] }, fx: { flash: whip(lt) * 0.5 } };
});
// 17. scorching heat (59.0 - 60.05)
const sHeat = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group, S.sun, S.T.hot]); S.cars.forEach(m => (m.visible = false)); S.tl.group.visible = false;
  const x = 0 + (t - 59) * 3; S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: 4, rider: { expr: 'squint', sweat: 1 + (t % 0.5) } });
  S.sun.position.set(x + 2, 9, -16); S.sun.scale.setScalar(10);
  pop(S.T.hot, t, 59.12, V(x + 0.3, 2.3, 1.6), { dur: 0.9, size: 0.34 });
  const d = orbit(c, V(x + 0.3, 1.2, 1.6), 20, 3.6, 0.7, { lookDy: 0.4 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.004), bloom: 0.9, exposure: 1.25, grade: { sat: 1.2, tint: [1.15, 0.98, 0.82] }, fx: { heat: 1.6, flash: whip(lt) * 0.8, flashCol: [1, 0.9, 0.6] } };
});
// 18. heavy rain, slick road (60.05 - 64.6): lightning at 60.1, 62.7
const sRain = shot(RAIN, (S, c, lt, t) => {
  show(S, [S.bike.group, ...S.splash.sprites]); S.car.visible = false; S.hl.intensity = 0;
  const x = -4 + (t - 60.05) * 4.5; S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: 6, rider: { expr: 'squint', lean: 0.1 } });
  S.splash.update(t, () => V(S.bike.group.position.x - 0.6, 0.05, 1.6), { on: 1, opacity: 0.5, rise: 0.6, drift: [-1.5, 0, 0.3], grow: 2 });
  const d = rideCam(S, c, t, x, 1.6, { yaw: lerp(-20, 15, range(t, 60.05, 64.6)), d: 5.8, h: 1.2 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  const lightning = pulse(t, 60.1, 0.15) + pulse(t, 60.35, 0.1) * 0.6 + pulse(t, 62.7, 0.15);
  return { dof: DOF(d, 0.004), bloom: 0.4 + lightning, exposure: 0.8 + lightning * 1.2, grade: { sat: 0.6, tint: [0.85, 0.92, 1.08] }, fx: { rain: 1, flash: lightning * 0.5, flashCol: [0.85, 0.9, 1], vig: 0.5 } };
});
// 19. a car cuts in — near miss, hands shaking (64.6 - 68.55)
const sNearMiss = shot(RAIN, (S, c, lt, t) => {
  show(S, [S.bike.group, S.car, S.T.skreet]);
  const brake = easeOut(range(t, 65.0, 65.5)), x = 0 + Math.min(t - 64.6, 0.4) * 5 + brake * 0.8;
  S.bike.group.position.set(x, 0, 1.6); S.bike.mesh.rotation.z = brake * 0.12 * (t < 66 ? 1 : 0);
  const shakeHands = t > 65.6 ? 1 : 0;
  bikeSet(S, t, { v: t < 65.0 ? 6 : 0, rev: 0.5, rider: { expr: t < 65 ? 'squint' : 'shock', sweat: t > 65.3 ? 1.3 : 0, armR: [1.25 + Math.sin(t * 50) * 0.05 * shakeHands, -0.25] } });
  const cx = lerp(-6, 7, range(t, 64.6, 65.9)); S.car.position.set(cx, 0, lerp(-1.6, 0.4, pulse(t, 64.6, 1.3))); S.car.rotation.y = -0.15 * pulse(t, 64.6, 1.3);
  S.hl.intensity = 30; S.hl.position.copy(S.car.position).add(V(2, 0.8, 0)); S.hl.target.position.copy(S.car.position).add(V(8, 0, 0.5));
  pop(S.T.skreet, t, 65.0, V(x + 0.6, 2.4, 1.6), { dur: 1.2, size: 0.34 });
  const slow = t > 64.9 && t < 65.6;
  const d = orbit(c, V(x + 0.6, 0.9, 1.4), lerp(40, 20, range(t, 64.6, 68.55)), lerp(5.5, 3.0, range(t, 65.5, 68.0)), lerp(1.3, 1.6, range(t, 65.5, 68.0)), { s: shake(t * 3, slow ? 5 : 1.5) });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 0.85, grade: { sat: 0.6, tint: [0.88, 0.92, 1.08] }, fx: { rain: 0.9, flash: pulse(t, 65.0, 0.2) * 0.5, flashCol: [1, 0.3, 0.2], ca: slow ? 0.01 : 0.002, vig: 0.55 } };
});
// 20. checks the food, rides on (68.55 - 72.4)
const sBag = shot(RAIN, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.ok]); S.car.visible = false;
  S.ex.group.position.set(1, 0, 1.4);
  const look = t < 70.6;
  S.ex.set({ ph: PH(t), facing: look ? -0.3 : 0.3, expr: look ? 'worried' : 'determined', armR: look ? [-0.9, -0.9] : [0.3, -0.3], prop: look ? 'bag' : null, bag: { fill: 1, size: 0.6 } });
  pop(S.T.ok, t, 69.9, V(1, 2.1, 1.4), { dur: 1.5, size: 0.2 });
  const d = orbit(c, V(1, 1.3, 1.4), lerp(-20, 0, range(t, 68.55, 72.4)), 3.0, 1.5, { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(1, 0, 1.4));
  return { dof: DOF(d, 0.006), bloom: 0.4, exposure: 0.85, grade: { sat: 0.6, tint: [0.88, 0.92, 1.08] }, fx: { rain: 0.8, vig: 0.5, flash: pulse(t, 71.0, 0.15) * 0.3 } };
});
// 21. lunch: squashed bread under a tree (72.4 - 79.7)
const sLunch = shot(PARK, (S, c, lt, t) => {
  show(S, [S.ex.group, S.bread]);
  S.ex.group.position.set(0, 0, 0);
  const bite = t > 77.6 ? Math.abs(Math.sin(t * 5)) : 0;
  S.ex.set({ ph: PH(t), facing: 0.2, expr: bite > 0.5 ? 'blink' : 'neutral', sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: t > 75.0 ? [-0.6, -2.3 + bite * 0.3] : [-0.3, -0.6], mouth: bite * 0.4 });
  S.bread.visible = t > 74.6; S.bread.position.set(0.18, lerp(0.75, 1.25, range(t, 75.0, 75.6)), 0.12); S.bread.scale.setScalar(t > 78.6 ? 0.7 : 1);
  const k = easeInOut(range(t, 72.4, 79.7));
  const d = orbit(c, V(0, 0.8, 0), lerp(-30, 10, k), lerp(4.8, 2.8, k), lerp(1.5, 1.2, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.45, grade: { sat: 1.05, tint: [1.05, 1.0, 0.92] }, fx: { flash: whip(lt) * 0.5, heat: 0.3 }, big: big(t, 72.5, 75.2, '1:30 PTG', { size: 120, top: 25, color: '#ffe8a0' }) };
});
// 22. plain water (79.7 - 82.7)
const sWater = shot(PARK, (S, c, lt, t) => {
  show(S, [S.ex.group, S.bottle]);
  S.ex.group.position.set(0, 0, 0);
  const drink = range(t, 80.4, 81.2);
  S.ex.set({ ph: PH(t), facing: 0.2, expr: drink > 0.3 ? 'blink' : 'neutral', sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: [-0.6 - drink * 0.5, -2.3 + drink * 0.2], tilt: -drink * 0.15 });
  S.bottle.position.set(0.25, 1.15 + drink * 0.2, 0.15); S.bottle.rotation.z = drink * 1.2;
  const d = orbit(c, V(0.05, 1.1, 0), 15, 2.2, 1.3, { s: shake(t, 0.3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.45, grade: { sat: 1.0, tint: [1.05, 1.0, 0.92] } };
});
// 23. a new order — no rest (82.7 - 88.0)
const sNoRest = shot(PARK, (S, c, lt, t) => {
  show(S, [S.ex.group, S.bread, S.phone.group, S.T.ding]);
  S.ex.group.position.set(0, 0, 0);
  const ding = t > 83.3, up = easeInOut(range(t, 84.6, 85.4)), leave = range(t, 85.8, 88.0);
  S.ex.group.position.x = leave * 3.5;
  S.ex.set({ ph: PH(t), ...(leave > 0 ? walk(t * 1.6, 1, 0.9) : { facing: 0.2 }), expr: ding ? 'shock' : 'neutral', sit: Math.round(135 * (1 - up)), legL: leave > 0 ? undefined : [lerp(1.42, -0.06, up), lerp(-1.42, 0, up)], legR: leave > 0 ? undefined : [lerp(1.52, 0.06, up), lerp(-1.52, 0, up)], armR: [-0.6, -1.4], mouth: ding && t < 84.5 ? 0.5 : 0 });
  S.bread.position.set(0.55, 0.02, 0.35); S.bread.scale.setScalar(0.6); S.bread.visible = t > 84.8;
  S.phone.group.position.set(-0.05, 1.0, 0.5); S.phone.group.rotation.set(-0.2, 0.3, 0); S.phone.group.visible = t > 83.2 && t < 85.6; S.phone.set('order', { pop: 1, title: 'PESANAN BARU!' });
  pop(S.T.ding, t, 83.35, V(0.1, 2.1, 0), { dur: 1.0, size: 0.26 });
  const k = easeInOut(range(t, 82.7, 88.0));
  const d = orbit(c, V(lerp(0.2, 1.0, k), 0.6, 0.2), lerp(-10, 25, k), lerp(3.2, 3.8, k), lerp(1.3, 0.6, k), { lookDy: -0.2, s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.45, grade: { sat: 1.0, tint: [1.05, 1.0, 0.92] }, fx: { flash: pulse(t, 83.35, 0.2) * 0.4 } };
});
// 24. six hours, eight, ten (88.0 - 93.8): time-lapse
const sHours = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group, ...S.cars]); S.tl.group.visible = false;
  const x = -8 + (t - 88) * 7; S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: 9, rev: 2, rider: { expr: 'determined', lean: 0.15 } });
  S.cars.forEach((m, i) => { m.position.set(x - 12 + ((i * 9 + (t - 88) * (i % 2 ? 22 : -10)) % 30 + 30) % 30, 0, i % 2 ? -1.6 : -4.6); m.rotation.y = i % 2 ? 0 : Math.PI; });
  const k = range(t, 88, 93.8);
  S.scene.userData.sunDir = SUN_RAW.wide_street_01.clone().applyAxisAngle(V(0, 1, 0), -Math.PI / 2 + k * 1.6).setY(0.8 - k * 0.6).normalize();
  const d = rideCam(S, c, t, x, 1.6, { yaw: 12, d: 6.5, h: 1.4 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  const ov = big(t, 88.0, 90.5, '6 JAM') || big(t, 90.55, 92.4, '8 JAM') || big(t, 92.45, 93.8, '10 JAM');
  return { dof: DOF(d, 0.003), bloom: 0.5, exposure: 1.0 - k * 0.2, grade: { sat: 1.05, tint: [1.0 + k * 0.12, 1.0 - k * 0.05, 0.95 - k * 0.15] }, fx: { speed: 0.8, flash: (pulse(t, 88.0, 0.15) + pulse(t, 90.6, 0.15) + pulse(t, 92.45, 0.15)) * 0.4, ca: 0.003 }, big: ov && { ...ov, size: 170, color: '#ffd23a' } };
});
// 25. legs, back, eyes (93.8 - 99.3)
const sPain = shot(STREET, (S, c, lt, t) => {
  show(S, [S.ex.group, S.aura]); S.cars.forEach(m => (m.visible = false)); S.tl.group.visible = false;
  S.ex.group.position.set(0, 0, 1.6);
  const part = t < 95.5 ? 0 : t < 97.4 ? 1 : 2;
  S.ex.set({ ph: PH(t), facing: 0.2, expr: part === 2 ? 'blink' : 'worried', sweat: 1.2, lean: part === 1 ? -0.12 : 0, armR: part === 1 ? [1.2, 1.4] : part === 0 ? [0.4, 0.6] : [-0.6, -2.6], armL: part === 1 ? [-1.2, -1.4] : [-0.3, 0.3], legL: part === 0 ? [-0.1, 0.25] : [-0.06, 0], headDy: part === 2 ? 14 : 0 });
  const auraY = [0.35, 0.85, 1.6][part]; S.aura.position.set(0, auraY, 1.65); S.aura.scale.setScalar(0.7 + 0.25 * Math.sin(t * 9)); S.aura.material.opacity = 0.8;
  const d = orbit(c, V(0, kf(t, [[93.8, 0.6], [95.5, 1.0], [97.4, 1.6], [99.3, 1.6]]), 1.6), lerp(20, -10, range(t, 93.8, 99.3)), 2.4, kf(t, [[93.8, 0.7], [95.5, 1.0], [97.4, 1.7]]), { s: shake(t, 0.6) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 1.6));
  return { dof: DOF(d, 0.008), bloom: 0.6, exposure: 0.9, grade: { sat: 0.85, tint: [1.08, 0.92, 0.86] }, fx: { ca: 0.004 + 0.004 * Math.sin(t * 9), vig: 0.55, flash: (pulse(t, 93.9, 0.2) + pulse(t, 95.5, 0.2) + pulse(t, 97.4, 0.2)) * 0.25, flashCol: [1, 0.3, 0.2] } };
});
// 26. he keeps going towards a glowing dream (99.3 - 108.0): "impian" 106.0
const sDream = shot(STREET, (S, c, lt, t) => {
  show(S, [S.bike.group, S.dream, S.dreamRays.group, S.T.q]); S.cars.forEach(m => (m.visible = false)); S.tl.group.visible = false;
  const x = -4 + (t - 99.3) * 4.2; S.bike.group.position.set(x, 0, 1.6);
  bikeSet(S, t, { v: 6, rev: 1.5, rider: { expr: t < 102 ? 'blink' : 'determined', lean: 0.12 } });
  const dk = range(t, 102.2, 106.2);
  S.dream.position.set(x + 2.6, 1.7, 1.0); S.dream.scale.setScalar(0.5 + dk * 2.6); S.dream.material.opacity = dk;
  S.dreamRays.group.position.set(x + 2.6, 1.7, 0.9); S.dreamRays.group.scale.setScalar(0.3 + dk * 0.6); S.dreamRays.update(t, dk);
  pop(S.T.q, t, 106.0, V(x + 2.6, 2.5, 1.0), { dur: 2.0, size: 0.4 });
  const d = rideCam(S, c, t, x, 1.6, { yaw: lerp(-15, 25, range(t, 99.3, 108)), d: 6.4, h: 1.3, lead: 1.2 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.003), bloom: 0.5 + dk * 0.8, exposure: 0.85, grade: { sat: 0.95, tint: [1.12, 0.96, 0.84] }, fx: { speed: 0.3 + dk * 0.4 } };
});
// 27. 6:45 pm, almost at the target (108.0 - 112.2)
const sEarn = phoneShot((S, c, lt, t) => {
  const p = lerp(0.6, 0.92, easeOut(range(t, 108.3, 111.0)));
  S.phone.set('earn', { amount: +(p * 100).toFixed(1), p: +p.toFixed(3), note: 'HAMPIR!' });
  phoneCam(c, t, lerp(0.7, 0.52, range(t, 108, 112.2)), { yaw: 8 });
  return { dof: DOF(0.55, 0.02), bloom: 0.6, fx: { flash: whip(lt) * 0.5 }, big: big(t, 108.1, 110.2, '6:45 PTG', { size: 110, top: 6, color: '#ffd8a0' }) };
});
// 28. one more order (112.2 - 116.3)
const sOneMore = phoneShot((S, c, lt, t) => {
  show(S, [S.ring]);
  S.phone.set('order', { pop: +hit(t, 112.4, 0.4).toFixed(2), title: '1 PESANAN LAGI!', line1: 'Mee Goreng Mamak x1', line2: '5.8 km  •  RM 7.80', tap: t > 115.0 });
  S.ring.position.set(0.04, -0.075, 0.01); S.ring.scale.setScalar(t > 114.9 ? 0.2 + range(t, 114.9, 115.4) * 0.6 : 0.0001); S.ring.material.opacity = 1 - range(t, 114.9, 115.4);
  phoneCam(c, t, 0.56, { yaw: -8, roll: 0.03 });
  return { dof: DOF(0.56, 0.02), bloom: 0.6, fx: { flash: whip(lt) * 0.5 } };
});
// 29. through the night drizzle (116.3 - 120.85)
const sNightRide = shot(NIGHT, (S, c, lt, t) => {
  show(S, [S.bike.group, ...S.streaks]); S.cust.group.visible = false;
  const x = -5 + (t - 116.3) * 3.8; S.bike.group.position.set(x, 0, 1.4);
  bikeSet(S, t, { v: 6, rev: 1.4, rider: { expr: 'blink', lean: 0.1 }, extra: {} });
  S.streaks.forEach((m) => { const u = m.userData, k = ((t * 0.9 + u.o) % 1); m.position.set(x + 6 - k * 14, u.y, u.z); m.material.opacity = 0.6 * Math.sin(Math.PI * k); });
  const d = rideCam(S, c, t, x, 1.4, { yaw: lerp(20, -10, range(t, 116.3, 120.85)), d: 5.6, h: 1.2 });
  S.bike.face(c); followSun(S.scene, V(x, 0, 1.4));
  return { dof: DOF(d, 0.006), bloom: 0.7, exposure: 0.9, grade: { sat: 1.1, tint: [1.0, 0.95, 1.05] }, fx: { rain: 0.35, speed: 0.25, flash: whip(lt) * 0.5 } };
});
// 30. delivered — no thank you, a thin smile (120.85 - 126.4)
const sDeliver = shot(NIGHT, (S, c, lt, t) => {
  show(S, [S.ex.group, S.cust.group, S.T.thanks]);
  S.ex.group.position.set(-0.45, 0, 0.6); S.cust.group.position.set(0.55, 0, 0.3);
  const give = t > 121.4 && t < 122.6, gone = range(t, 122.8, 124.2);
  S.cust.group.position.x = 0.55 + gone * 2.5;
  S.cust.set({ ph: PH(t), ...(gone > 0 ? walk(t * 1.4, 1, 0.8) : { facing: -0.4 }), expr: 'neutral', armR: gone > 0 ? undefined : [-1.2, -0.3], prop: t > 122.3 ? 'bag' : null, bag: { fill: 1, size: 0.6 } });
  S.ex.set({ ph: PH(t), facing: 0.4, expr: t > 124.6 ? 'smug' : 'neutral', armR: give ? [-1.4, -0.3] : [0.3, -0.3], prop: give ? 'bag' : null, bag: { fill: 1, size: 0.6 } });
  pop(S.T.thanks, t, 123.2, V(0.55 + gone * 2.5, 2.05, 0.3), { dur: 1.2, size: 0.26 });
  const k = easeInOut(range(t, 120.85, 126.4));
  const d = orbit(c, V(lerp(0.15, -0.3, k), lerp(1.2, 1.6, k), 0.5), lerp(0, -10, k), lerp(4.2, 2.4, k), lerp(1.4, 1.6, k), { s: shake(t, 0.4) });
  S.ex.face(c); S.cust.face(c); followSun(S.scene, V(0, 0, 0.5));
  return { dof: DOF(d, 0.006), bloom: 0.6, exposure: 0.9, grade: { sat: 1.0, tint: [1.0, 0.95, 1.05] }, fx: { rain: 0.25, flash: whip(lt) * 0.5 } };
});
// 31. 7:00 pm — done (126.4 - 132.4): helmet off, a long sigh
const sDone = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.ex.group, S.bike.group, ...S.stars, ...S.smoke.sprites]); S.bike.group.position.set(0.9, 0, -0.4);
  bikeSet(S, t, { rev: 0, extra: { noRider: true } });
  S.bike.set({ wheel: 0, shake: 0, rider: null }); S.bike.group.visible = true;
  S.ex.group.position.set(-0.5, 0, 0.3);
  const off = t > 128.6;
  S.ex.set({ ph: PH(t), facing: 0.3, expr: t > 129.8 ? 'blink' : 'neutral', noHelmet: off, armR: t > 128.0 && t < 129.0 ? [-2.6, 0.3] : [0.3, -0.3], mouth: t > 130.2 && t < 131.4 ? 0.5 : 0 });
  S.smoke.update(t, () => V(-0.45, 1.75, 0.5), { on: t > 130.2 && t < 131.6 ? 1 : 0, opacity: 0.35, rise: 0.25, drift: [0.2, 0, 0.3], grow: 2, sizeMul: 0.4 });
  S.stars.forEach((s, i) => { s.material.opacity = 0.5 + 0.5 * Math.sin(t * 3 + i); });
  const k = easeInOut(range(t, 126.4, 132.4));
  const d = orbit(c, V(0, lerp(1.0, 1.5, k), 0.0), lerp(20, 0, k), lerp(6.0, 3.0, k), lerp(2.0, 1.6, k), { s: shake(t, 0.3) });
  S.ex.face(c); S.bike.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.5, grade: { sat: 1.0, tint: [1.0, 0.94, 1.02] }, fx: { flash: whip(lt) * 0.5 }, big: big(t, 126.5, 129.6, '7:00 MLM', { size: 110, top: 18, color: '#ffd8a0' }) };
});
// 32. counting the money (132.4 - 140.2): minyak 136.16, makan 136.72, simpanan 137.52, baki 138.64
const sCount = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.ex.group, ...S.notes, S.T.fuel, S.T.food, S.T.save, S.T.left]); S.bike.group.visible = false;
  S.ex.group.position.set(-0.5, 0, 0.3);
  S.ex.set({ ph: PH(t), facing: 0.2, expr: t < 138.6 ? 'neutral' : 'worried', noHelmet: true, armR: [-0.9, -1.0], armL: [0.9, 1.0] });
  const piles = [V(-1.4, 1.0, 0.6), V(-0.5, 1.6, 0.9), V(0.4, 1.0, 0.6)], t0 = [136.1, 136.7, 137.5];
  S.notes.forEach((n, i) => { const pile = i % 3, k = easeInOut(range(t, t0[pile] + Math.floor(i / 3) * 0.08, t0[pile] + 0.5 + Math.floor(i / 3) * 0.08));
    const from = V(-0.5, 1.15 + i * 0.01, 0.55), to = piles[pile].clone().add(V(0, Math.floor(i / 3) * 0.02, 0));
    n.position.lerpVectors(from, to, k); n.position.y += Math.sin(k * Math.PI) * 0.4; n.rotation.set(-0.3 + k * 0.3, t * (1 - k) * 2, (i - 4) * 0.1 * (1 - k)); n.visible = i < 8 || t > 138.6; });
  pop(S.T.fuel, t, 136.15, piles[0].clone().add(V(0, 0.25, 0)), { dur: 4, size: 0.14 }); pop(S.T.food, t, 136.7, piles[1].clone().add(V(0, 0.25, 0)), { dur: 3.5, size: 0.14 }); pop(S.T.save, t, 137.5, piles[2].clone().add(V(0, 0.25, 0)), { dur: 2.7, size: 0.14 });
  pop(S.T.left, t, 138.65, V(-0.5, 2.15, 0.4), { dur: 1.6, size: 0.18 });
  const d = orbit(c, V(-0.5, 1.3, 0.5), lerp(-10, 10, range(t, 132.4, 140.2)), 3.2, 1.6, { s: shake(t, 0.3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.5, grade: { sat: 1.0, tint: [1.0, 0.94, 1.02] } };
});
// 33. not disappointed — one step closer (140.2 - 146.4): a shooting star
const sHope = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.ex.group, ...S.stars, S.meteor]); S.bike.group.visible = false;
  S.ex.group.position.set(-0.5, 0, 0.3);
  S.ex.set({ ph: PH(t), facing: 0, expr: t > 142.3 ? 'happy' : 'neutral', noHelmet: true, look: 0, headDy: -10, armL: [-0.3, 0.3], armR: [0.3, -0.3] });
  S.stars.forEach((s, i) => { s.material.opacity = 0.5 + 0.5 * Math.sin(t * 3 + i); });
  const mk = range(t, 143.6, 144.6); S.meteor.position.set(lerp(-6, 4, mk), lerp(11, 8, mk), -13); S.meteor.material.opacity = Math.sin(mk * Math.PI);
  const k = easeInOut(range(t, 140.2, 146.4));
  const d = orbit(c, V(-0.5, lerp(1.5, 1.9, k), 0.3), lerp(8, 14, k), lerp(2.6, 3.0, k), lerp(0.7, 0.5, k), { lookDy: 0.3 });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(6, 0.002), bloom: 0.7 + mk * 0.5, grade: { sat: 1.05, tint: [0.98, 0.95, 1.06] } };
});
// 34. home, in bed, phone glow (146.4 - 151.6)
const sBed = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.home.group, S.phone.group]); S.door.open(0); S.lamp.intensity = 2.5;
  S.home.group.position.set(-0.3, 0.18, 0.1); S.home.mesh.rotation.z = 0;
  S.home.set({ ph: PH(t), facing: 0.2, expr: 'neutral', sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: [-0.7, -1.6], look: -0.6 });
  S.phone.group.position.set(-0.05, 1.0, 0.35); S.phone.group.rotation.set(-0.5, 0.4, 0); S.phone.set('earn', { amount: 100, p: 1, note: 'SASARAN TERCAPAI' }); S.phone.glow.intensity = 1.5;
  const k = easeInOut(range(t, 146.4, 151.6));
  const d = orbit(c, V(-0.2, 1.0, 0.1), lerp(35, 15, k), lerp(3.2, 2.4, k), lerp(1.8, 1.5, k), { s: shake(t, 0.3) });
  S.home.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 0.55, grade: { sat: 0.9, tint: [1.02, 0.95, 1.08] }, fx: { flash: whip(lt) * 0.5, vig: 0.5 } };
});
// 35. house? family? (151.6 - 157.2)
const sThoughts = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.home.group, S.thoughts.house, S.thoughts.family]); S.door.open(0); S.lamp.intensity = 2.5;
  S.home.group.position.set(-0.3, 0.18, 0.1); S.home.mesh.rotation.z = 0;
  S.home.set({ ph: PH(t), facing: 0.2, expr: 'neutral', look: 0.6, tilt: 0.1, sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armL: [-0.3, 0.3], armR: [0.3, -0.3] });
  const h = hit(t, 152.0, 0.4) * (1 - range(t, 154.2, 154.5)), f = hit(t, 154.6, 0.4);
  S.thoughts.house.position.set(0.25, 1.85, 0.0); S.thoughts.house.scale.setScalar(0.9 * h); S.thoughts.house.visible = h > 0.01;
  S.thoughts.family.position.set(0.3, 1.9, 0.0); S.thoughts.family.scale.setScalar(0.9 * f); S.thoughts.family.visible = f > 0.01;
  const d = orbit(c, V(0.0, 1.35, 0.1), 10, 2.8, 1.6, { s: shake(t, 0.3) });
  S.home.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.5, exposure: 0.6, grade: { sat: 0.9, tint: [1.02, 0.95, 1.08] }, fx: { vig: 0.5 } };
});
// 36. "but actually..." — dramatic push into the phone (157.2 - 158.85)
const sReveal = phoneShot((S, c, lt, t) => {
  S.phone.set('shop', { t: 0 });
  const k = easeIn(range(t, 157.2, 158.85));
  phoneCam(c, t, lerp(1.4, 0.35, k), { roll: 0.0 });
  return { dof: DOF(lerp(1.4, 0.35, k), 0.02), bloom: 0.4, exposure: lerp(0.3, 0.9, k), fx: { glitch: t > 158.4 ? 1 : 0.2, ca: 0.004 + k * 0.01, vig: 0.7 } };
});
// 37. the LEGENDARY skin — bought (158.85 - 162.45)
const sSkin = phoneShot((S, c, lt, t) => {
  show(S, [S.rays.group, ...S.sp.sprites, S.T.ok]);
  S.phone.set('shop', { t: PH(t), bought: t > 161.5 });
  S.rays.update(t, 1); S.rays.group.rotation.z = t * 0.3;
  S.sp.swirl(V(0, -0.2, 0.05), t, { r: 0.25, h: 0.5, size: 0.025 });
  pop(S.T.ok, t, 161.5, V(0, 0.22, 0.1), { dur: 1.0, size: 0.05 });
  phoneCam(c, t, lerp(0.42, 0.5, range(t, 158.85, 162.45)), { yaw: Math.sin(t) * 6 });
  return { dof: DOF(0.5, 0.02), bloom: 0.9, exposure: 1.1, fx: { flash: pulse(t, 158.88, 0.3) * 0.8 + pulse(t, 161.5, 0.25) * 0.6, flashCol: [1, 0.9, 0.6], ca: 0.003 } };
});
// 38. sitting up, a hologram of the hero fills the room (162.45 - 171.2)
const sHolo = shot(ROOM, (S, c, lt, t) => {
  show(S, [S.home.group, S.holo.mesh, S.phone.group, ...S.sp.sprites, S.T.wow]); S.door.open(0); S.lamp.intensity = 1.5;
  S.home.group.position.set(-0.55, 0, 0.0); S.home.mesh.rotation.z = 0;
  S.home.set({ ph: PH(t), facing: 0.3, expr: t < 163.5 ? 'shock' : 'happy', sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: [-1.0, -1.0], blush: 1, mouth: t < 164 ? 0.7 : 0 });
  S.phone.group.position.set(-0.15, 1.1, 0.35); S.phone.group.rotation.set(-0.6, 0, 0); S.phone.set('shop', { t: PH(t), bought: true }); S.phone.glow.intensity = 2;
  const hk = easeOut(range(t, 163.0, 164.2));
  S.holo.set(t); S.holo.mesh.position.set(0.35, 1.25, 0.25); S.holo.mesh.scale.setScalar(0.2 + hk * 1.6); S.holo.mesh.rotation.y = Math.sin(t * 0.8) * 0.4; S.holo.mesh.material.opacity = hk * (0.85 + 0.15 * Math.sin(t * 20));
  S.sp.swirl(V(0.35, 0.3, 0.25), t, { r: 0.7, h: 2.0, size: 0.05, op: hk });
  pop(S.T.wow, t, 164.2, V(0.55, 2.55, 0.1), { dur: 2.4, size: 0.34 });
  const k = easeInOut(range(t, 162.45, 171.2));
  const d = orbit(c, V(0.0, 1.3, 0.1), lerp(-20, 20, k), lerp(3.0, 3.4, k), lerp(1.3, 1.6, k), { s: shake(t, 0.4) });
  S.home.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.9, exposure: 0.75, grade: { sat: 1.15, tint: [1.05, 0.98, 1.0] }, fx: { flash: pulse(t, 163.0, 0.3) * 0.7, flashCol: [1, 0.9, 0.6], ca: 0.003 } };
});
// 39. ranked match — "Bro, jangan feed!" (171.2 - 175.75)
const sRanked = phoneShot((S, c, lt, t) => {
  S.phone.set('match', { t: PH(t), chat: t > 173.0 });
  phoneCam(c, t, lerp(0.62, 0.5, range(t, 171.2, 175.75)), { yaw: -6 });
  return { dof: DOF(0.55, 0.02), bloom: 0.7, fx: { flash: whip(lt) * 0.6, flashCol: [0.5, 0.8, 1], glitch: t > 173.0 && t < 173.3 ? 0.6 : 0, ca: 0.003 } };
});
// 40. tomorrow: the alarm again — and a NEW skin (175.75 - 180.9): "skin seterusnya" 178.56, "keluar" 180.32
const sTomorrow = phoneShot((S, c, lt, t) => {
  const nw = t > 178.3;
  if (nw) S.phone.set('newskin', { t: PH(t) }); else S.phone.set('alarm', { time: '6:00', ring: +(Math.abs(Math.sin(t * 10))).toFixed(1) });
  S.phone.group.rotation.z = nw ? 0 : Math.sin(t * 60) * 0.04;
  phoneCam(c, t, nw ? lerp(0.62, 0.48, range(t, 178.3, 180.9)) : 0.6, { roll: nw ? 0 : 0.08 });
  return { dof: DOF(0.55, 0.02), bloom: nw ? 0.9 : 0.6, fx: { flash: pulse(t, 178.3, 0.3) * 0.8 + whip(lt) * 0.5, flashCol: [1, 0.5, 0.4], glitch: t > 178.2 && t < 178.45 ? 1 : 0 }, big: big(t, 175.85, 178.2, 'ESOK?', { size: 160, top: 8, color: '#ffffff' }) };
});
// 41. never stop chasing your dream (180.9 - end): rides off into the sunrise
const sEnd = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.ex.group, S.sun]);
  S.ex.group.position.set(0, 0, 0);
  S.ex.set({ ph: PH(t), facing: 0.2, expr: 'determined', armR: [2.0, 1.0], prop: 'fist' });
  const k = easeInOut(range(t, 180.9, DUR));
  S.sun.position.set(-3, 3.5, -26); S.sun.scale.setScalar(9);
  const d = orbit(c, V(0, lerp(1.2, 2.2, k), 0), lerp(10, 20, k), lerp(3.2, 9.0, k), lerp(1.0, 4.0, k), { s: shake(t, 0.3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.8, exposure: 1.05, grade: { sat: 1.1, tint: [1.08, 0.96, 0.9] }, fx: { flash: whip(lt) * 0.7, vig: 0.45 } };
});

const T = [0, 4.3, 6.1, 8.5, 12.6, 17.3, 19.65, 22.3, 25.85, 32.35, 35.6, 38.3, 42.55, 48.6, 51.7, 55.3, 59.0, 60.05, 64.6, 68.55, 72.4, 79.7, 82.7, 88.0,
  93.8, 99.3, 108.0, 112.2, 116.3, 120.85, 126.4, 132.4, 140.2, 146.4, 151.6, 157.2, 158.85, 162.45, 171.2, 175.75, 180.9, DUR + 1];
const ORDER = [sDawn, sAlarm, sWake, sNameless, sGear, sDoor, sStart, sOrder, sRide1, sWait, sImpatient, sCorridor, sAngry, sSlam, sRating, sStorm, sHeat, sRain, sNearMiss, sBag,
  sLunch, sWater, sNoRest, sHours, sPain, sDream, sEarn, sOneMore, sNightRide, sDeliver, sDone, sCount, sHope, sBed, sThoughts, sReveal, sSkin, sHolo, sRanked, sTomorrow, sEnd];
if (ORDER.length !== T.length - 1) console.error('shot table mismatch', ORDER.length, T.length);
export const SHOTS = ORDER.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
