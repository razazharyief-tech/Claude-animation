// "Redline on day one": 2D cards in real 3D sets (Poly Haven road + garage), a cutaway engine and a macro of the cylinder wall.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeCard, drawRider, drawCyclist, human, AMIR, AMIR_BARE, DEALER, KID } from './chars2d.js';
import { A, roadWorld, garageWorld, followSun, smokeTrail, SUN_ROAD, SUN_GARAGE, CHUNKS } from './world.js';
import { makeEngine, makeMacro, makeCluster, comicText, makeOilPan } from './engine.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [];

export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), rl = new RGBELoader(), tl = new THREE.TextureLoader();
  const hdr = async (n) => { const h = await rl.loadAsync(`assets/hdri/${n}_2k.hdr`); h.mapping = THREE.EquirectangularReflectionMapping; return pm.fromEquirectangular(h).texture; };
  const bg = async (n) => { const t = await tl.loadAsync(`assets/hdri/${n}_tonemapped.jpg`); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  A.roadEnv = await hdr('crosswalk'); A.roadBg = await bg('crosswalk');
  A.garageEnv = await hdr('garage'); A.garageBg = await bg('garage');
  const gl = new GLTFLoader();
  for (const m of ['grass_medium_01', 'shrub_01']) A[m] = (await gl.loadAsync(`assets/models/${m}/${m}.gltf`)).scene;
  const tex = async (f, srgb) => { const t = await tl.loadAsync(`assets/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  A.asphalt = { map: await tex('clean_asphalt_Diffuse.jpg', true), normalMap: await tex('clean_asphalt_nor_gl.jpg'), roughnessMap: await tex('clean_asphalt_Rough.jpg') };
  A.grass = { map: await tex('aerial_grass_rock_Diffuse.jpg', true), normalMap: await tex('aerial_grass_rock_nor_gl.jpg') };
}

// ---------- shared sets (built once, each shot shows its own pieces) ----------
const memo = (f) => { let v; return (o) => v || (v = f(o)); };
const LANE = 1.8, ROAD_TINT = [1.03, 1.0, 0.95], GAR_TINT = [1.0, 0.96, 0.9];
const show = (set, list) => { for (const o of set.all) o.visible = list.includes(o) && o.userData.on !== false; };

const ROAD = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 9 });
  const w = roadWorld(scene, { x0: -60, x1: 160, bgRot: 2.2 });
  const bike = makeCard((g, s) => drawRider(g, s.noRider ? null : AMIR, s), { shadowW: 1.1 });
  const amir = human(AMIR), amirB = human(AMIR_BARE), dealer = human(DEALER);
  const kid = makeCard((g, s) => drawCyclist(g, KID, s), { shadowW: 0.9 });
  [bike, amir, amirB, dealer, kid].forEach(c => { c.tint(ROAD_TINT); scene.add(c.group); });
  const cluster = makeCluster(); scene.add(cluster.group); cluster.group.rotation.y = -Math.PI / 2;
  const smoke = smokeTrail(scene, { n: 26, size: 0.55, life: 1.3 });
  const dust = smokeTrail(scene, { n: 20, size: 0.6, life: 0.9, color: 0xe8e4dc });
  const texts = { vroom: comicText('VRRRM!', { color: '#ffd23a', size: 0.42 }), easy: comicText('GO EASY!', { size: 0.36 }), km: comicText('FIRST 1,000 KM', { color: '#ffd23a', size: 0.3 }), q: comicText('?', { size: 0.6 }), ding: comicText('DING DING', { color: '#ffffff', size: 0.26 }), cough: comicText('COUGH!', { size: 0.3 }) };
  Object.values(texts).forEach(t => scene.add(t));
  const skid = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.16).translate(-0.5, 0, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: 0.75, depthWrite: false }));
  skid.position.y = 0.006; scene.add(skid);
  const all = [bike.group, amir.group, amirB.group, dealer.group, kid.group, cluster.group, skid, ...Object.values(texts), ...smoke.sprites, ...dust.sprites];
  return { scene, w, bike, amir, amirB, dealer, kid, cluster, smoke, dust, texts, skid, all };
});

const GARAGE = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 3 });
  garageWorld(scene, { rot: 0.9 });
  const fill = new THREE.DirectionalLight(0xfff2e0, 1.1); fill.position.set(0.6, 1.4, 2.5); scene.add(fill);
  const stand = new THREE.Group(); scene.add(stand);
  const metal = new THREE.MeshStandardMaterial({ color: 0x5b636c, metalness: 0.8, roughness: 0.45 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.5), metal); top.position.y = 0.62; top.castShadow = top.receiveShadow = true; stand.add(top);
  for (const [x, z] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.04), metal); l.position.set(x, 0.31, z); l.castShadow = true; stand.add(l); }
  const eng = makeEngine(); eng.group.position.set(0, 0.74, 0); eng.group.scale.setScalar(1.0); stand.add(eng.group);
  const oc = new THREE.Group(); scene.add(oc);
  const bike = makeCard((g, s) => drawRider(g, null, s), { shadowW: 1.1 }); bike.tint(GAR_TINT); oc.add(bike.group);
  const amir = human(AMIR_BARE); amir.tint(GAR_TINT); oc.add(amir.group);
  const pan = makeOilPan(); oc.add(pan.group);
  return { scene, stand, eng, oc, bike, amir, pan, all: [stand, oc] };
});

const MACRO = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 1.6, 1.2], sun: 3.2 });
  scene.userData.sky.visible = false; scene.background = new THREE.Color(0x0d0f12);
  scene.environment = A.garageEnv; scene.environmentIntensity = 0.9;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.15; if (o.material?.isShadowMaterial) o.visible = false; });
  const rim = new THREE.DirectionalLight(0x9cc6ff, 1.2); rim.position.set(3, 1.2, -2); scene.add(rim);
  const m = makeMacro(); scene.add(m.group);
  scene.fog = new THREE.Fog(0x0d0f12, 3, 7);
  return { scene, m };
});

// ---------- helpers ----------
const faceAll = (c, ...cards) => cards.forEach(k => k.face(c));
const pop = (sprite, lt, t0, at, { dur = 1.4, size } = {}) => {
  const on = lt >= t0 && lt < t0 + dur; sprite.visible = on; sprite.userData.on = on; if (!on) return;
  const k = easeOut(range(lt, t0, t0 + 0.14)) * (1 + 0.12 * Math.sin(range(lt, t0, t0 + 0.3) * Math.PI)); const b = size ?? sprite.userData.base;
  sprite.scale.set(b * 4 * k, b * k, 1); sprite.position.copy(at); sprite.material.rotation = 0.06 * Math.sin(lt * 3);
};
const bikeAt = (R, x, { z = LANE, pitch = 0 } = {}) => { R.bike.group.position.set(x, 0, z); R.bike.mesh.rotation.z = pitch; R.bike.mesh.position.y = Math.abs(pitch) * 0.63; };
const exhaust = (x, z = LANE) => V(x - 0.8, 0.33, z + 0.25);
const DOF = (focus, ap = 0.008, mb = 0.016) => ({ focus, aperture: ap, maxblur: mb });

function roadShot(fn) {
  return ({ makeStage }) => {
    const R = ROAD({ makeStage }); const c = cam(30);
    return { scene: R.scene, camera: c, update(lt, t) { R.w.setSmear(0); CHUNKS.forEach(m => (m.visible = true)); return fn(R, c, lt, t); } };
  };
}
function garageShot(fn) {
  return ({ makeStage }) => { const Gs = GARAGE({ makeStage }); const c = cam(32); return { scene: Gs.scene, camera: c, update(lt, t) { return fn(Gs, c, lt, t); } }; };
}
function macroShot(fn) {
  return ({ makeStage }) => { const M = MACRO({ makeStage }); const c = cam(34); return { scene: M.scene, camera: c, update(lt, t) { return fn(M, c, lt, t); } }; };
}
// rider pose presets
const RIDE = (o = {}) => ({ expr: 'happy', ...o });

// ---------- shots ----------
// 1. hook: revving on the roadside, push in (0 - 1.9)
const sHook = roadShot((R, c, lt, t) => {
  show(R, [R.bike.group, R.texts.vroom, ...R.smoke.sprites]);
  bikeAt(R, 0);
  const rev = lt > 0.75 ? 1 : 0.3;
  R.bike.set({ shake: Math.sin(lt * 70) * (2 + 3 * rev), wheel: 0, rider: RIDE({ expr: lt > 0.75 ? 'smug' : 'happy', facing: 1, mouth: 0 }) });
  R.smoke.update(t, () => exhaust(0), { opacity: 0.35 + 0.35 * rev, drift: [-0.35, 0, 0.3], rise: 0.35 });
  pop(R.texts.vroom, lt, 0.85, V(0.15, 2.0, LANE + 0.3), { dur: 1.1, size: 0.24 });
  const k = easeInOut(range(lt, 0, 1.9)), s = shake(t, 1 + rev * 2);
  place(c, [lerp(2.4, 1.7, k) + s[0], lerp(0.85, 0.95, k) + s[1], lerp(LANE + 5.4, LANE + 4.4, k)], [0.0, 1.0, LANE]);
  faceAll(c, R.bike); followSun(R.scene, V(0, 0, LANE), SUN_ROAD);
  return { dof: DOF(c.position.distanceTo(V(0, 0.8, LANE))), bloom: 0.3, grade: { sat: 1.05, tint: [1.02, 1, 0.97] } };
});

// cluster close-ups (rider's point of view, road ahead blurred)
function clusterShot(rpmFn, { odo = '000012', shakeAmp = 1, push = 0.04, red } = {}) {
  return roadShot((R, c, lt, t) => {
    show(R, [R.cluster.group]);
    const P = V(0.5, 1.0, LANE); R.cluster.group.position.copy(P);
    CHUNKS.forEach(m => (m.visible = m.boundingSphere.center.x < P.x + 18));   // road ahead: far grass is pure blur, skip it
    const rpm = rpmFn(lt, t); R.cluster.set({ rpm, odo, shift: rpm > 9.6 ? (Math.sin(t * 40) > 0 ? 1 : 0.25) : 0 });
    const s = shake(t * 3, shakeAmp * (rpm > 9 ? 2.2 : 0.6));
    place(c, [P.x - 0.5 + push * range(lt, 0, 2) + s[0] * 0.5, P.y + 0.13 + s[1] * 0.5, P.z + 0.05 + s[2] * 0.5], [P.x, P.y + 0.005, P.z]);
    c.fov = 34; followSun(R.scene, P, SUN_ROAD);
    const hot = red ? red(lt) : 0;
    return { dof: DOF(0.52, 0.03, 0.02), bloom: 0.55 + hot * 0.4, exposure: 1.0, grade: { sat: 1.06, tint: [1.02 + hot * 0.12, 1 - hot * 0.05, 0.98 - hot * 0.08] } };
  });
}
// 2. needle to the redline (1.9 - 3.76): "redline" @ 2.72
const sTach1 = clusterShot((lt) => kf(lt + 1.9, [[1.9, 1.4], [2.2, 2.2], [2.72, 11.4], [2.85, 11.9], [3.0, 11.3], [3.15, 11.8], [3.76, 11.6]]), { red: lt => range(lt, 0.7, 1.0) * 0.8 });

// 3. the dealer hands over the keys (3.76 - 7.76)
const sDealer = roadShot((R, c, lt, t) => {
  show(R, [R.bike.group, R.amirB.group, R.dealer.group]);
  bikeAt(R, 0, { z: LANE - 0.6 }); R.bike.set({ noRider: true, bow: 1, wheel: 0 });
  R.amirB.group.position.set(-0.55, 0, LANE + 0.7); R.dealer.group.position.set(0.62, 0, LANE + 0.7);
  const give = lt < 1.3, finger = lt > 2.88;
  R.amirB.set({ facing: 0.6, expr: 'happy', mouth: 0, armR: give ? [0.2, -0.22] : [-0.6, -1.2], prop: give ? 'helmet' : 'keys', armL: [-0.2, 0.22], bob: Math.sin(lt * 6) * 4 });
  R.dealer.set({ facing: -0.6, expr: finger ? 'smug' : 'happy', mouth: finger && lt < 3.9 ? Math.abs(Math.sin(lt * 12)) * 0.4 : 0, armR: finger ? [2.7 + Math.sin(lt * 9) * 0.12, 0.25] : give ? [-1.4, 0.1] : [0.2, -0.2], prop: finger ? 'finger' : give ? 'keys' : null });
  const k = easeInOut(range(lt, 0, 4)), s = shake(t, 0.8);
  place(c, [lerp(-0.1, 0.1, k) + s[0], lerp(1.15, 1.08, k) + s[1], lerp(LANE + 7.0, LANE + 6.0, k)], [0.05, 0.95, LANE + 0.5]);
  faceAll(c, R.bike, R.amirB, R.dealer); followSun(R.scene, V(0, 0, LANE), SUN_ROAD);
  return { dof: DOF(c.position.distanceTo(V(0, 0.9, LANE + 0.6)), 0.006), bloom: 0.3, grade: { sat: 1.05, tint: [1.02, 1, 0.97] } };
});

// 4. dealer close-up: GO EASY / FIRST 1,000 KM (7.76 - 10.08)
const sRule = roadShot((R, c, lt, t) => {
  show(R, [R.bike.group, R.amirB.group, R.dealer.group, R.texts.easy, R.texts.km]);
  bikeAt(R, 0, { z: LANE - 0.6 }); R.bike.set({ noRider: true, bow: 1 });
  R.amirB.group.position.set(-0.55, 0, LANE + 0.7); R.dealer.group.position.set(0.62, 0, LANE + 0.7);
  R.amirB.set({ facing: 0.6, expr: 'happy', armR: [-0.6, -1.2], prop: 'keys' });
  R.dealer.set({ facing: -0.7, expr: lt > 0.96 ? 'neutral' : 'smug', mouth: Math.abs(Math.sin(lt * 13)) * 0.45 * (lt < 2.2 ? 1 : 0), armR: [2.75 + Math.sin(lt * 10) * 0.16, 0.25], prop: 'finger', tilt: Math.sin(lt * 5) * 0.03 });
  pop(R.texts.easy, lt, 0.0, V(0.42, 2.12, LANE + 0.75), { dur: 2.4, size: 0.19 });
  pop(R.texts.km, lt, 0.96, V(0.42, 1.92, LANE + 0.75), { dur: 1.5, size: 0.15 });
  const k = easeInOut(range(lt, 0, 2.3)), s = shake(t, 0.8);
  place(c, [lerp(0.42, 0.5, k) + s[0], 1.55 + s[1], lerp(LANE + 3.6, LANE + 3.1, k)], [0.5, 1.6, LANE + 0.7]);
  faceAll(c, R.bike, R.amirB, R.dealer); followSun(R.scene, V(0.5, 0, LANE), SUN_ROAD);
  return { dof: DOF(c.position.distanceTo(V(0.62, 1.45, LANE + 0.7)), 0.012), bloom: 0.3, grade: { sat: 1.05, tint: [1.02, 1, 0.97] } };
});

// 5. "But Amir doesn't do easy" — visor down (10.08 - 11.52)
const sSmug = roadShot((R, c, lt, t) => {
  show(R, [R.bike.group]);
  bikeAt(R, 0);
  R.bike.set({ shake: Math.sin(lt * 70) * 2, rider: RIDE({ expr: 'smug', visorDown: lt > 0.9 ? 1 : 0, facing: 0.9, tilt: lt > 0.9 ? 0 : 0.05 }) });
  const s = shake(t, 0.8), k = easeOut(range(lt, 0.85, 1.05));
  place(c, [0.55 + s[0], 1.42 + s[1] - k * 0.03, lerp(3.7, 3.4, easeInOut(range(lt, 0, 1.44)))], [-0.12, 1.38, LANE]);
  faceAll(c, R.bike); followSun(R.scene, V(0, 0, LANE), SUN_ROAD);
  return { dof: DOF(c.position.distanceTo(V(-0.1, 1.35, LANE)), 0.012), bloom: 0.3, grade: { sat: 1.06, tint: [1.02, 1, 0.97] } };
});

// riding shot builder: x(lt) position, speed(lt) m/s
function rideShot(xf, vf, extra = () => ({}), cam_ = {}) {
  return roadShot((R, c, lt, t) => {
    const x = xf(lt), v = vf(lt), e = extra(R, lt, t, x, v) || {};
    show(R, [R.bike.group, ...R.smoke.sprites, ...R.dust.sprites, ...(e.show || [])]);
    bikeAt(R, x, { pitch: e.pitch || 0 });
    R.bike.set({ wheel: -x / 0.3, blur: v > 5 ? 1 : 0, shake: Math.sin(lt * 60) * (v > 5 ? 2 : 1), lockRear: e.lock, lurch: e.lurch, rider: RIDE(e.rider || {}) });
    R.smoke.update(t, (tt) => exhaust(xf(tt - (t - lt))), { opacity: e.smokeOp ?? 0.25, drift: [-0.5, 0, 0.2], rise: 0.25, col: e.smokeCol || 0xcfd2d6, sizeMul: e.smokeSize || 1 });
    R.dust.update(t, (tt) => V(xf(tt - (t - lt)) - 0.63, 0.05, LANE + 0.05), { on: e.dust ?? (v > 4 ? 0.6 : 0), opacity: e.dustOp ?? 0.5, drift: [-1.0, 0, 0.3], rise: 0.4, sizeMul: e.dustSize || 1 });
    R.w.setSmear(v / 60);
    const s = shake(t, 1 + v * 0.08), o = { dz: 7.0, dy: 0.9, lead: -0.05, ...cam_ };
    const cx = x + o.lead;
    place(c, [cx + s[0], o.dy + s[1], LANE + o.dz], [cx - 0.05, 0.95, LANE]);
    faceAll(c, R.bike, ...(e.face || [])); followSun(R.scene, V(x, 0, LANE), SUN_ROAD);
    return { dof: DOF(c.position.distanceTo(V(x, 0.8, LANE)), 0.008), bloom: 0.3, grade: { sat: 1.06, tint: [1.02, 1, 0.97], ...(e.grade || {}) } };
  });
}
// 6. launch (11.52 - 13.52)
const sLaunch = rideShot(lt => 3 * lt * lt, lt => 6 * lt, (R, lt) => ({ pitch: 0.13 * Math.sin(Math.PI * range(lt, 0.15, 1.3)), rider: { expr: 'smug', visorDown: 1, tuck: 1 }, smokeOp: 0.45 }), {});
// 7. needle slams into the red (13.52 - 15.2): "slams" @ 14.16
const sTach2 = clusterShot((lt) => kf(lt + 13.52, [[13.52, 6.8], [14.0, 7.6], [14.2, 12.2], [14.32, 11.5], [14.45, 12.0], [15.2, 11.8]], easeIn), { odo: '000013', shakeAmp: 1.6, red: lt => range(lt, 0.62, 0.7) });

// 8. inside the engine (15.2 - 18.3)
const sEngine = garageShot((Gs, c, lt, t) => {
  show(Gs, [Gs.stand]);
  Gs.eng.update({ ang: t * 2 * Math.PI * 1.1, t, ringGlow: 1.3 * Math.max(0, Math.sin(range(lt, 1.9, 3.1) * Math.PI)) });
  const k = easeInOut(range(lt, 0, 3.1)), s = shake(t, 0.6);
  place(c, [lerp(0.55, 0.16, k) + s[0], lerp(1.25, 1.02, k) + s[1], lerp(1.9, 0.72, k)], [0, lerp(0.92, 0.98, k), 0]);
  followSun(Gs.scene, V(0, 0.8, 0), SUN_GARAGE, 6);
  return { dof: DOF(c.position.distanceTo(V(0, 0.98, 0.02)), 0.02, 0.016), bloom: 0.45, grade: { sat: 1.04, tint: [1.02, 1, 0.97] } };
});

// 9. macro: tiny scratched peaks (18.3 - 21.2)
const sMacro1 = macroShot((M, c, lt, t) => {
  M.m.update({ cap: 1, ringX: 6, t });
  const k = easeInOut(range(lt, 0, 2.9));
  place(c, [lerp(0.3, -0.35, k), lerp(1.9, 0.32, k), lerp(2.4, 1.15, k)], [lerp(0, 0.15, k), 0.04, 0]);
  return { dof: DOF(c.position.distanceTo(V(0.15, 0.05, 0)), 0.03, 0.02), bloom: 0.4, grade: { sat: 1.0, tint: [1.0, 1.0, 1.02] } };
});
// 10. the ring wears the peaks down, seals like a glove (21.2 - 24.64)
const sMacro2 = macroShot((M, c, lt, t) => {
  const cap = lerp(0.19, 0.088, easeInOut(range(lt, 0.4, 2.6)));
  const rx = lt < 2.4 ? 3.4 * Math.cos(Math.PI * lt / 1.2) * (1 - 0.3 * range(lt, 0, 2.4)) : lerp(-2.4 * 0.7 * 0 + 2.38 * Math.cos(Math.PI * 2), 0, easeOut(range(lt, 2.4, 2.9)));
  M.m.update({ cap, ringX: rx, ringY: cap + 0.004, t, oilY: 0.06 });
  const s = shake(t, 0.5);
  place(c, [-0.35 + s[0], 0.62 + s[1], 1.95], [0.1, 0.1, 0.35]);
  return { dof: DOF(1.9, 0.03, 0.018), bloom: 0.4, grade: { sat: 1.0, tint: [1.0, 1.0, 1.02] } };
});
// 11a. gentle ride (24.64 - 25.44)
const sGentle = rideShot(lt => 20 + 5 * lt, () => 5, () => ({ rider: { expr: 'happy', facing: 1 }, dust: 0, smokeOp: 0.12 }), {});
// 11b. polished smooth (25.44 - 27.12)
const sMacro3 = macroShot((M, c, lt, t) => {
  M.m.update({ cap: 0.086, ringX: 2.6 * Math.cos(lt * 1.6), ringY: 0.09, t, oilY: 0.07, oilOpacity: 0.32 });
  place(c, [0.55, 0.8, 1.75], [0.0, 0.05, -0.1]);
  return { dof: DOF(1.6, 0.025, 0.016), bloom: 0.5, exposure: 1.08, grade: { sat: 1.0, tint: [0.96, 1.0, 1.06] } };
});
// 12a. held at the limit (27.12 - 28.08)
const sTach3 = clusterShot((lt, t) => 11.55 + Math.sin(t * 50) * 0.12, { odo: '000027', shakeAmp: 1.8, push: 0.06, red: () => 0.5 });
// 12b. hundreds of times a second (28.08 - 31.04)
const sMacro4 = macroShot((M, c, lt, t) => {
  M.m.update({ cap: 1, ringX: 0.9 * Math.sin(t * 2 * Math.PI * 6.7), ringY: 0.17, ghost: 0.9, t, oilY: lerp(0.045, 0.02, range(lt, 0, 2.5)), oilOpacity: lerp(0.38, 0.15, range(lt, 0, 2.5)), sparks: range(lt, 1.2, 2.8) * 0.5 });
  const s = shake(t * 2, 2.5);
  place(c, [-1.0 + s[0], 0.55 + s[1], 1.6], [-0.15, 0.12, 0.3]);
  return { dof: DOF(1.75, 0.03, 0.018), bloom: 0.5, grade: { sat: 1.0, tint: [1.02, 1.0, 1.0] } };
});
// 13. heat builds, the peaks tear off (31.04 - 34.4): "tears" @ 33.68
const sMacro5 = macroShot((M, c, lt, t) => {
  const heat = easeInOut(range(lt, 0, 1.6)), tear = easeOut(range(lt, 2.55, 3.1));
  M.m.update({ cap: 1, tear, heat, ringX: 0.9 * Math.sin(t * 2 * Math.PI * 6.7), ringY: 0.17, ghost: 0.9, t, oilY: 0.018, oilOpacity: 0.12, flakes: range(lt, 2.6, 3.36), sparks: 0.5 + 0.5 * range(lt, 2.5, 2.7) });
  const s = shake(t * 2, 2.5 + tear * 3), k = easeInOut(range(lt, 0, 3.36));
  place(c, [lerp(-1.2, -1.4, k) + s[0], lerp(0.6, 0.42, k) + s[1], lerp(1.8, 1.35, k)], [-0.45, 0.1, 0.25]);
  return { dof: DOF(c.position.distanceTo(V(-0.45, 0.1, 0)), 0.03, 0.018), bloom: 0.5 + heat * 0.15, grade: { sat: 1.05, tint: [1.02 + heat * 0.06, 1.0, 1.0 - heat * 0.05] } };
});
// 14. rev limiter bouncing (34.4 - 36.0)
const sTach4 = clusterShot((lt, t) => 11.25 + 0.7 * Math.abs(Math.sin(t * 2 * Math.PI * 4.5)), { odo: '000031', shakeAmp: 1.6 });
// 15. feels totally fine — thumbs up (36.0 - 37.68)
const sFine = rideShot(lt => 40 + 16 * lt, () => 16, (R, lt) => ({ rider: { expr: 'happy', facing: 1, ...(lt > 0.5 ? { armR: [2.5, 0.4], prop: 'thumb' } : {}) }, smokeOp: 0.2 }), { dz: 6.6 });
// 16. so what went wrong? (37.68 - 39.12)
const sWrong = roadShot((R, c, lt, t) => {
  show(R, [R.bike.group, R.amir.group, R.texts.q]);
  bikeAt(R, 69.9); R.bike.set({ noRider: true });
  R.amir.group.position.set(70.95, 0, LANE + 0.7);
  R.amir.set({ facing: 0.2, expr: 'confused', armR: [2.9, 0.9], armL: [-0.2, 0.2], tilt: 0.08 * Math.sin(lt * 2) });
  pop(R.texts.q, lt, 0.2, V(71.1, 2.0, LANE + 0.7), { dur: 1.3, size: 0.4 });
  const s = shake(t, 0.8), k = easeInOut(range(lt, 0, 1.44));
  place(c, [70.75 + s[0], 1.3 + s[1], lerp(LANE + 5.4, LANE + 4.8, k)], [70.75, 1.15, LANE + 0.4]);
  faceAll(c, R.bike, R.amir); followSun(R.scene, V(70.5, 0, LANE), SUN_ROAD);
  return { dof: DOF(c.position.distanceTo(V(71.2, 1.3, LANE + 0.7)), 0.01), bloom: 0.3, grade: { sat: 1.05, tint: [1.02, 1, 0.97] } };
});
// 17-19a. engine: rings never seal (39.12 - 41.12), blow-by (41.12 - 42.64), burning oil (42.64 - 43.52)
function engineClose(fn) {
  return garageShot((Gs, c, lt, t) => {
    show(Gs, [Gs.stand]);
    const e = fn(lt, t) || {};
    Gs.eng.update({ ang: t * 2 * Math.PI * (e.rps ?? 1.4), t, scuff: 1, ...e.state });
    const s = shake(t, 0.5);
    place(c, [e.cam[0] + s[0], e.cam[1] + s[1], e.cam[2]], e.look);
    followSun(Gs.scene, V(0, 0.8, 0), SUN_GARAGE, 6);
    return { dof: DOF(c.position.distanceTo(V(...e.look)), 0.03, 0.016), bloom: 0.5, grade: { sat: 1.04, tint: [1.02, 1, 0.97] } };
  });
}
const sSeal = engineClose((lt) => { const k = easeInOut(range(lt, 0, 2)); return { state: { leak: 0.25, ringGlow: 0.5 + 0.5 * Math.sin(lt * 8) }, cam: [lerp(0.32, 0.22, k), 1.03, lerp(0.8, 0.62, k)], look: [0.06, 0.97, 0] }; });
const sLeak = engineClose((lt) => ({ rps: 1.0, state: { leak: 1 }, cam: [0.22, 0.98, 0.5], look: [0.08, 0.95, 0] }));
const sBurn = engineClose((lt) => ({ rps: 1.0, state: { leak: 0.4, burn: 1 }, cam: [0.08, 1.08, 0.62], look: [0.02, 1.04, 0] }));
// 19b. blue smoke out of the exhaust, cough (43.52 - 44.4)
const sSmoke = rideShot(lt => 90 + 3 * lt, () => 3, (R, lt) => ({ rider: { expr: 'squint', mouth: 0.6 * Math.abs(Math.sin(lt * 9)), facing: 1 }, smokeOp: 1, smokeSize: 2.2, smokeCol: 0xb4c2f0, dust: 0, show: [R.texts.cough], extra: pop(R.texts.cough, lt, 0.25, V(90 + 3 * lt - 0.3, 2.0, LANE + 0.3), { dur: 0.7 }) }), { dz: 6.2, lead: -0.45, dy: 1.0 });
// 20. the kid on a bicycle overtakes (44.4 - 46.56)
const sKid = rideShot(lt => 100 + 2.6 * lt, () => 2.6, (R, lt, t, x) => {
  const kx = 98.6 + 4.0 * lt; R.kid.group.position.set(kx, 0, LANE + 1.2); R.kid.set({ ph: kx / 1.6, pose: { expr: 'smug', facing: 1 } });
  pop(R.texts.ding, lt, 1.0, V(kx, 1.75, LANE + 1.2), { dur: 0.9 });
  return { rider: { expr: 'worried', sweat: 1 + 0.3 * Math.sin(lt * 4), facing: 1 }, smokeOp: 1, smokeSize: 2.0, smokeCol: 0xb4c2f0, dust: 0, show: [R.kid.group, R.texts.ding], face: [R.kid] };
}, { dz: 7.2, lead: 0.3, dy: 0.95 });
// 21. piston swells and grabs (46.56 - 49.92): "swells" @ 48.08, "grabs" @ 48.72
const SEIZE = 48.72 - 46.56;
const sSeize = garageShot((Gs, c, lt, t) => {
  show(Gs, [Gs.stand]);
  const w = 2 * Math.PI * 2.2; const ang = lt < SEIZE ? w * lt : w * SEIZE + w * 0.06 * (1 - Math.exp(-(lt - SEIZE) * 30));
  const heat = easeInOut(range(lt, 0.2, 1.1)), swell = easeOut(range(lt, 1.45, 1.95));
  Gs.eng.update({ ang, t, heat, swell, scuff: 1, fire: lt < SEIZE ? 1 : 0, sparks: lt > SEIZE && lt < SEIZE + 0.7 ? 1 - range(lt, SEIZE, SEIZE + 0.7) : 0 });
  const jolt = lt > SEIZE ? Math.exp(-(lt - SEIZE) * 5) * 6 : 0, s = shake(t * 3, 0.6 + jolt);
  const k = easeInOut(range(lt, 0, 3.3));
  place(c, [lerp(0.35, 0.16, k) + s[0], lerp(1.12, 1.02, k) + s[1], lerp(1.05, 0.72, k)], [0.02, 0.97, 0]);
  followSun(Gs.scene, V(0, 0.8, 0), SUN_GARAGE, 6);
  return { dof: DOF(c.position.distanceTo(V(0.02, 0.97, 0)), 0.03, 0.016), bloom: 0.45 + heat * 0.2, grade: { sat: 1.05, tint: [1.02 + heat * 0.05, 1, 0.97 - heat * 0.04] } };
});
// 22. the rear wheel locks: skid (49.92 - 51.2)
const sSkid = rideShot(lt => 120 + 12 * lt - 5 * lt * lt, lt => Math.max(0, 12 - 10 * lt), (R, lt, t, x) => {
  R.skid.position.set(x - 0.63, 0.006, LANE); R.skid.scale.set(Math.min(x - 120, 6), 1, 1);
  return { lock: true, lurch: easeOut(range(lt, 0, 0.25)) * (1 - 0.4 * range(lt, 0.8, 1.2)), rider: { expr: 'shock', facing: 1, visorDown: 0 }, dust: 1, dustOp: 0.95, dustSize: 2.2, show: [R.skid], pitch: -0.05 * Math.sin(Math.PI * range(lt, 0, 0.5)) };
}, { dz: 7.0, lead: 0.1 });
// 23. the first oil change (51.2 - 53.6)
const sOil = garageShot((Gs, c, lt, t) => {
  show(Gs, [Gs.oc]);
  Gs.bike.group.position.set(-0.35, 0, 0); Gs.bike.set({ noRider: true });
  Gs.amir.group.position.set(0.45, 0, 0.6); Gs.amir.set({ facing: -0.5, expr: 'worried', armR: [0.3, -0.3], armL: [-0.3, 0.3], bob: Math.sin(lt * 2) * 3 });
  Gs.pan.group.position.set(-0.43, 0, 0.12); Gs.pan.update({ t, level: lerp(0.012, 0.03, range(lt, 0, 2.4)), pour: 1, top: 0.3 });
  const k = easeInOut(range(lt, 0, 2.4)), s = shake(t, 0.6);
  place(c, [lerp(0.0, 0.1, k) + s[0], lerp(1.15, 1.0, k) + s[1], lerp(7.0, 6.2, k)], [-0.05, 0.78, 0.2]);
  Gs.bike.face(c); Gs.amir.face(c); followSun(Gs.scene, V(0, 0, 0), SUN_GARAGE, 6);
  return { dof: DOF(c.position.distanceTo(V(0.0, 0.4, 0.3)), 0.012), bloom: 0.45, grade: { sat: 1.04, tint: [1.02, 1, 0.96] } };
});
// 24. full of glitter (53.6 - end)
const sGlitter = garageShot((Gs, c, lt, t) => {
  show(Gs, [Gs.oc]);
  Gs.bike.group.position.set(-0.35, 0, 0); Gs.bike.set({ noRider: true });
  Gs.amir.group.position.set(0.45, 0, 0.6); Gs.amir.set({ facing: -0.5, expr: 'shock', armR: [0.3, -0.3] });
  Gs.pan.group.position.set(-0.43, 0, 0.12); Gs.pan.update({ t, level: 0.03, pour: 0.6, top: 0.3, glitter: 1 });
  const k = easeOut(range(lt, 0, 2.1));
  place(c, [-0.36, lerp(0.7, 0.55, k), lerp(0.95, 0.62, k)], [-0.43, 0.03, 0.12]);
  Gs.bike.face(c); Gs.amir.face(c); followSun(Gs.scene, V(0, 0, 0), SUN_GARAGE, 6);
  return { dof: DOF(c.position.distanceTo(V(-0.43, 0.03, 0.12)), 0.03, 0.016), bloom: 0.8, grade: { sat: 1.06, tint: [1.03, 1, 0.95] } };
});

const T = [0, 1.9, 3.76, 7.76, 10.08, 11.52, 13.52, 15.2, 18.3, 21.2, 24.64, 25.44, 27.12, 28.08, 31.04, 34.4, 36.0, 37.68, 39.12, 41.12, 42.64, 43.52, 44.4, 46.56, 49.92, 51.2, 53.6, DURATION + 1];
const B = [sHook, sTach1, sDealer, sRule, sSmug, sLaunch, sTach2, sEngine, sMacro1, sMacro2, sGentle, sMacro3, sTach3, sMacro4, sMacro5, sTach4, sFine, sWrong, sSeal, sLeak, sBurn, sSmoke, sKid, sSeize, sSkid, sOil, sGlitter];
export const SHOTS = B.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
