// "Lelaki yang terjumpa dunia Hollow Earth": 2D cards in real 3D sets (Poly Haven HDRIs + procedural props), timed to the voiceover.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { human, run, walk, EXPLORER, makeCard, line as dline, blob as dblob } from './chars2d.js';
import { A, SUN_RAW, groundedWorld, followSun, smokeTrail, model } from './world.js';
import * as P from './props_he.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [[DUR - 1.0, DUR - 0.1, DUR + 1, DUR + 2]];

Object.assign(SUN_RAW, {
  klippad_sunrise_1: V(0.802, 0.25, 0.588), blue_grotto: V(0.034, 0.963, 0.267), neurathen_rock_castle: V(0.761, 0.339, 0.553), mossy_forest: V(0.135, 0.688, 0.712),
  bellapais_abbey_ruins: V(0.346, 0.902, 0.257), castle_zavelstein_cellar: V(0.733, 0.378, 0.565), quarry_cloudy: V(0.275, 0.950, 0.150), kiara_1_dawn: V(0.714, 0.25, 0.693),
});
const HDRIS = ['klippad_sunrise_1', 'blue_grotto', 'neurathen_rock_castle', 'mossy_forest', 'bellapais_abbey_ruins', 'castle_zavelstein_cellar', 'quarry_cloudy', 'kiara_1_dawn', 'drachenfels_cellar'];
const MODELS = ['wooden_bookshelf_worn', 'book_encyclopedia_set_01', 'treasure_chest', 'Lantern_01', 'ship_pinnace', 'boulder_01', 'rock_moss_set_01', 'namaqualand_boulder_02', 'fern_02', 'WoodenTable_03'];
const TEX = ['rock_wall_08', 'large_sandstone_blocks', 'rusty_metal_02', 'worn_planks', 'rock_face_03'];
export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), rl = new RGBELoader(), tl = new THREE.TextureLoader(), gl = new GLTFLoader(), il = new THREE.ImageLoader();
  for (const n of HDRIS) {
    const h = await rl.loadAsync(`assets/hdri/${n}_2k.hdr`); h.mapping = THREE.EquirectangularReflectionMapping; A[n + 'Env'] = pm.fromEquirectangular(h).texture;
    const t = await tl.loadAsync(`assets/hdri/${n}_tonemapped.jpg`); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = window.QUALITY.aniso; A[n + 'Bg'] = t;
  }
  for (const m of MODELS) A[m] = (await gl.loadAsync(`assets/models/${m}/${m}.gltf`)).scene;
  for (const n of TEX) {
    const map = await tl.loadAsync(`assets/textures/${n}_Diffuse.jpg`); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const nor = await tl.loadAsync(`assets/textures/${n}_nor_gl.jpg`); nor.wrapS = nor.wrapT = THREE.RepeatWrapping; A[n] = { map, normalMap: nor };
  }
  A.interiorWorld = await il.loadAsync('refs/interior_world_1892.png');
  A.ortelius = await il.loadAsync('refs/ortelius_1570.jpg');
  const mk = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  A.mapTex = mk(P.terraInfinitaCanvas()); A.layerTex = mk(P.hiddenLayerCanvas());
  A.outerTex = mk(P.terraInfinitaCanvas({ w: 2048, h: 1280 })); A.outerTex.wrapS = A.outerTex.wrapT = THREE.RepeatWrapping;
}

// ---------- helpers ----------
const memo = (f) => { let v; return (o) => v || (v = f(o)); };
const show = (S, list) => { for (const o of S.all) o.visible = list.includes(o); };
const DOF = (focus, ap = 0.005, mb = 0.014) => ({ focus, aperture: ap, maxblur: mb });
const deg = Math.PI / 180;
let DK = 1.4;
function orbit(c, tgt, yawDeg, dist, h, { lookDy = 0, roll = 0, s } = {}) {
  const y = yawDeg * deg; s = s || [0, 0, 0]; dist *= DK;
  place(c, [tgt.x + Math.sin(y) * dist + s[0], h + s[1], tgt.z + Math.cos(y) * dist + s[2]], [tgt.x, tgt.y + lookDy, tgt.z], roll);
  return c.position.distanceTo(tgt);
}
const sdir = (c, v) => { const r = V(1, 0, 0).applyQuaternion(c.quaternion); return Math.sign(r.dot(v)) || 1; };
const pop = (sprite, t, t0, at, { dur = 1.2, size } = {}) => {
  const on = t >= t0 && t < t0 + dur; sprite.visible = on; if (!on) return;
  const k = easeOut(range(t, t0, t0 + 0.14)) * (1 + 0.12 * Math.sin(range(t, t0, t0 + 0.3) * Math.PI)) * (1 - easeIn(range(t, t0 + dur - 0.15, t0 + dur)));
  const b = size ?? sprite.userData.base; sprite.scale.set(b * 4 * k, b * k, 1); sprite.position.copy(at); sprite.material.rotation = 0.05 * Math.sin(t * 3);
};
const hit = (t, t0, d = 0.35) => P.popScale(range(t, t0, t0 + d));
const pulse = (t, t0, d = 0.3) => Math.sin(range(t, t0, t0 + d) * Math.PI);
const PH = (t) => Math.floor(t * 15) / 15;          // flutter phase, quantised (cards draw on twos)
function shot(SET, fn, fov = 32) { return ({ makeStage }) => { const S = SET({ makeStage }); const c = cam(fov); return { scene: S.scene, camera: c, update(lt, t) { c.fov = fov; DK = 1.4; S.ex?.lift(0); S.ex?.group.rotation.set(0, 0, 0); return fn(S, c, lt, t); } }; }; }
const card = (scene, spec = EXPLORER, tint = [1, 1, 1], opts = {}) => { const k = human(spec, { shadowW: 0.6, ...opts }); k.tint(tint); scene.add(k.group); return k; };
const WARM = { sat: 1.08, tint: [1.06, 1.0, 0.9] }, COOL = { sat: 0.9, tint: [0.88, 0.98, 1.06] };

// ================= SETS =================
// the surface: rocky mountains at sunrise (klippad). The hatch at the origin; the camera looks towards -z (the peak).
const MOUNT = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'klippad_sunrise_1', { rot: Math.PI / 2, height: 1.6, radius: 40, envI: 1.0, sunI: 2.2, extent: 6 });
  const hatch = P.makeHatch(); scene.add(hatch.group);
  const b1 = model('boulder_01', { h: 1.1 }); b1.position.set(-1.6, 0, -1.2); scene.add(b1);
  const b2 = model('namaqualand_boulder_02', { h: 0.9 }); b2.position.set(1.7, 0, -0.9); b2.rotation.y = 1.2; scene.add(b2);
  const ex = card(scene, EXPLORER, [1.04, 0.98, 0.92]);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: A.mapTex, roughness: 0.9 })); scene.add(map);
  const layer = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: A.layerTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); scene.add(layer);
  const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.glowTex('rgba(255,60,50,1)', 'rgba(255,0,0,0)'), transparent: true, depthWrite: false, toneMapped: false })); scene.add(dot);
  const T = { q: P.comicText('?', { size: 0.45 }), here: P.comicText('YOU ARE HERE', { color: '#ff4a3a', size: 0.12 }), phew: P.comicText('FUH!', { size: 0.32 }) };
  Object.values(T).forEach(s => scene.add(s));
  const dust = smokeTrail(scene, { n: 14, size: 0.5, life: 1.0, color: 0xc8b8a0 });
  return { scene, hatch, ex, map, layer, dot, T, dust, all: [ex.group, map, layer, dot, ...Object.values(T), ...dust.sprites] };
});
// the stair tunnel: dark, lit only by the flashlight
const TUNNEL = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 4 });
  scene.userData.sky.visible = false; scene.background = new THREE.Color(0x050403); scene.environment = A.drachenfels_cellarEnv; scene.environmentIntensity = 0.12;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.05; if (o.isDirectionalLight) o.intensity = 0; if (o.material?.isShadowMaterial) o.visible = false; });
  scene.fog = new THREE.FogExp2(0x050403, 0.14);
  const tun = P.makeStairTunnel(30); scene.add(tun.group);
  const spot = new THREE.SpotLight(0xfff1c8, 40, 14, 0.42, 0.5, 1.4); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);
  const amb = new THREE.PointLight(0xffd8a0, 1.2, 4, 2); scene.add(amb);
  const ex = card(scene, EXPLORER, [0.95, 0.9, 0.85]);
  const deb = P.debris(scene, 22), dust = smokeTrail(scene, { n: 16, size: 0.5, life: 1.2, color: 0x8a7a6a });
  const T = { krak: P.comicText('KRAKK!', { color: '#ffd23a', size: 0.3 }), aaa: P.comicText('AAAAA!', { size: 0.34 }) };
  Object.values(T).forEach(s => scene.add(s));
  return { scene, tun, spot, amb, ex, deb, dust, T, all: [ex.group, ...deb.meshes, ...dust.sprites, ...Object.values(T)] };
});
// the fall shaft
const SHAFT = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 4 });
  scene.userData.sky.visible = false; scene.background = new THREE.Color(0x030302); scene.environment = A.drachenfels_cellarEnv; scene.environmentIntensity = 0.25;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.1; if (o.isDirectionalLight) o.intensity = 0; if (o.material?.isShadowMaterial) o.visible = false; });
  scene.fog = new THREE.Fog(0x030302, 4, 22);
  const sh = P.makeShaft(70); scene.add(sh.group);
  const light = new THREE.PointLight(0xffe0b0, 30, 12, 1.6); scene.add(light);
  const ex = card(scene, EXPLORER, [0.95, 0.9, 0.85]);
  const T = { bonk: P.comicText('BONK!', { color: '#ffd23a', size: 0.3 }), bonk2: P.comicText('DUSH!', { color: '#ffd23a', size: 0.3 }) };
  Object.values(T).forEach(s => scene.add(s));
  const streaks = Array.from({ length: 24 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.6), new THREE.MeshBasicMaterial({ color: 0xd8c8b0, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(m); m.userData = { a: i * 2.4, r: 0.6 + (i % 5) * 0.25, o: i * 0.37 }; return m; });
  return { scene, sh, light, ex, T, streaks, all: [ex.group, ...Object.values(T), ...streaks] };
});
// the landing pool (blue grotto)
const GROTTO = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 4 });
  groundedWorld(scene, 'blue_grotto', { rot: 0, height: 1.6, radius: 30, envI: 0.9, sunI: 1.4, extent: 5 });
  const water = P.makeWater({ size: 9, color: 0x2a5a58, opacity: 0.88, repeat: 3 }); water.mesh.position.set(0, 0.02, -1.2); scene.add(water.mesh);
  const ex = card(scene, EXPLORER, [0.98, 1.0, 0.96]);
  const splash = P.makeSplash(scene, 46);
  const T = { splash: P.comicText('BYURR!', { color: '#bfe6ff', size: 0.42 }), q: P.comicText('?!', { size: 0.4 }) };
  Object.values(T).forEach(s => scene.add(s));
  return { scene, water, ex, splash, T, all: [ex.group, ...splash.objs, ...Object.values(T)] };
});
// the inner world: cliff vista over forest + river, a rock dome above, an inner sun
// dome + sun must sit inside the ground-projected sky sphere (radius R) or its depth hides them
const innerSky = (scene, name, rot, { domeColor = 0x6a5a4a, sunSize = 6, R = 40 } = {}) => {
  const dome = P.makeDome(R - 3, { color: domeColor, start: 0.24, full: 0.62 }); dome.position.y = 1.6; scene.add(dome);
  const sun = P.makeInnerSun(sunSize); sun.position.copy(scene.userData.sunDir).multiplyScalar(R - 8).add(V(0, 1.6, 0)); scene.add(sun);
  scene.fog = new THREE.FogExp2(0xd8b890, 0.0025);
  return { dome, sun };
};
const VISTA = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'neurathen_rock_castle', { rot: Math.PI / 2, height: 1.6, radius: 40, envI: 1.0, sunI: 2.6, sunCol: 0xffe2b0, extent: 6, tint: [1.08, 0.98, 0.84] });
  const sky = innerSky(scene, 'neurathen_rock_castle', Math.PI / 2);
  const ex = card(scene, EXPLORER, [1.06, 0.98, 0.88]);
  const T = { q: P.comicText('?', { size: 0.5 }), wow: P.comicText('WOAAH!', { color: '#ffd23a', size: 0.36 }) };
  Object.values(T).forEach(s => scene.add(s));
  const labels = ['GUNUNG', 'HUTAN', 'SUNGAI', 'MATAHARI'].map(s => { const k = P.comicText(s, { color: '#ffffff', size: 1.4 }); scene.add(k); return k; });
  return { scene, ex, sky, T, labels, all: [ex.group, ...Object.values(T), ...labels] };
});
// the forest with the carving wall and the globe
const FOREST = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'mossy_forest', { rot: 0, height: 1.6, radius: 30, envI: 1.0, sunI: 1.6, sunCol: 0xffe2b0, extent: 6, tint: [1.04, 1.0, 0.88] });
  scene.fog = new THREE.FogExp2(0xb8b090, 0.01);
  const wall = P.makeCarvingWall(); wall.group.position.set(0.6, 0, -2.6); scene.add(wall.group);
  const fern = model('fern_02', { h: 0.7 }); fern.position.set(-1.0, 0, -2.2); scene.add(fern);
  const rocks = model('rock_moss_set_01', { h: 0.5 }); rocks.position.set(2.0, 0, -1.8); scene.add(rocks);
  const globe = P.makeGlobe(0.55); scene.add(globe.group);
  const ex = card(scene, EXPLORER, [1.0, 1.0, 0.9]);
  const T = { stamp: P.comicText('TIADA BUKTI!', { color: '#ff4a3a', size: 0.2 }), q: P.comicText('???', { size: 0.4 }), he: P.comicText('HOLLOW EARTH', { color: '#ffd23a', size: 0.3 }) };
  Object.values(T).forEach(s => scene.add(s));
  const odd = P.makeOddities(); odd.group.position.set(0, 0, 0); scene.add(odd.group);
  return { scene, wall, globe, ex, T, odd, all: [ex.group, globe.group, odd.group, ...Object.values(T)] };
});
// the ancient city, wide: a valley (kiara) under the inner sun, procedural towers and a bridge
const CITY = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 8 });
  groundedWorld(scene, 'kiara_1_dawn', { rot: 0, height: 1.6, radius: 60, envI: 0.9, sunI: 2.4, sunCol: 0xffd8a0, extent: 10, tint: [1.1, 0.98, 0.82] });
  const sky = innerSky(scene, 'kiara_1_dawn', 0, { sunSize: 9, R: 60 });
  const city = P.makeCity(); scene.add(city.group);
  const veh = P.makeVehicle(); veh.position.set(2.6, 0, -3.5); veh.rotation.y = -0.6; scene.add(veh);
  const ex = card(scene, EXPLORER, [1.06, 0.98, 0.88]);
  return { scene, city, veh, ex, sky, all: [ex.group] };
});
// the city streets (abbey ruins) + the library facade
const STREET = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'bellapais_abbey_ruins', { rot: 0, height: 1.6, radius: 30, envI: 1.0, sunI: 2.0, sunCol: 0xffd8a0, extent: 6, tint: [1.08, 0.98, 0.86] });
  const veh = P.makeVehicle(); veh.position.set(-1.6, 0, -2.0); veh.rotation.y = 0.5; scene.add(veh);
  // the library: columns, a pediment, a glowing glyph sign
  const lib = new THREE.Group(); lib.position.set(0, 0, -6.5); scene.add(lib);
  const sand = new THREE.MeshStandardMaterial({ map: A.large_sandstone_blocks.map, normalMap: A.large_sandstone_blocks.normalMap, color: 0xd8c8aa, roughness: 0.95 });
  for (let i = -2; i <= 2; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.2, 16), sand); col.position.set(i * 1.3, 2.1 + 0.3, 0.8); col.castShadow = true; lib.add(col); }
  const steps = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 2.4), sand); steps.position.set(0, 0.15, 0.8); steps.receiveShadow = true; lib.add(steps);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.8, 3, 1), sand); ped.rotation.set(Math.PI / 2, 0, Math.PI / 2); ped.scale.set(1, 1, 0.35); ped.position.set(0, 5.4, 0.8); lib.add(ped);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(7, 0.6, 1.2), sand); beam.position.set(0, 4.75, 0.8); lib.add(beam);
  const back = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 0.6), sand); back.position.set(0, 2.5, -0.4); lib.add(back);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.8), new THREE.MeshBasicMaterial({ color: 0x1a120a })); door.position.set(0, 1.7, -0.09); lib.add(door);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.55), new THREE.MeshBasicMaterial({ map: P.glyphTex(77, { w: 1024, h: 128 }), transparent: true, toneMapped: false, blending: THREE.AdditiveBlending })); sign.position.set(0, 4.75, 1.42); lib.add(sign);
  const glyphs = [];
  for (const [x, z, ry] of [[-3.2, -2.5, 0.6], [3.4, -3.0, -0.5]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: P.glyphTex(Math.round(x * 13)), transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); g.position.set(x, 1.8, z); g.rotation.y = ry; scene.add(g); glyphs.push(g); }
  const ex = card(scene, EXPLORER, [1.06, 0.98, 0.88]);
  const T = { q: P.comicText('?!', { size: 0.4 }) }; scene.add(T.q);
  return { scene, lib, veh, glyphs, ex, T, all: [ex.group, T.q] };
});
// the library interior (vaulted cellar) + chest + the giant door
const LIB = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 5 });
  groundedWorld(scene, 'castle_zavelstein_cellar', { rot: 0, height: 1.6, radius: 14, envI: 0.7, sunI: 0.9, sunCol: 0xffd0a0, extent: 6, tint: [0.75, 0.68, 0.6] });
  const shelves = [];
  for (const [x, z, ry] of [[-2.4, -1.8, 0.5], [-2.9, 0.2, Math.PI / 2], [2.4, -1.8, -0.5], [2.9, 0.2, -Math.PI / 2]]) { const s = model('wooden_bookshelf_worn', { h: 2.0 }); s.position.set(x, 0, z); s.rotation.y = ry; scene.add(s); shelves.push(s); const b = model('book_encyclopedia_set_01', { h: 0.3 }); b.position.set(x * 0.98, 1.05, z); b.rotation.y = ry; scene.add(b); }
  const lamps = [];
  for (const [x, z] of [[-1.3, -1.0], [1.4, -1.1]]) { const l = model('Lantern_01', { h: 0.4 }); l.position.set(x, 0, z); scene.add(l); const pl = new THREE.PointLight(0xffb060, 6, 5, 1.6); pl.position.set(x, 0.3, z); scene.add(pl); lamps.push(pl); }
  const chest = model('treasure_chest', { h: 0.55 }); chest.position.set(0, 0, -0.6); scene.add(chest);
  const table = model('WoodenTable_03', { h: 0.8 }); table.position.set(-0.2, 0, 0.9); scene.add(table);
  const door = P.makeGiantDoor(); door.group.position.set(0, 0, -5.2); scene.add(door.group);
  const doorLight = new THREE.PointLight(0xfff0d0, 0, 12, 1.2); doorLight.position.set(0, 2.5, -4.6); scene.add(doorLight);
  const ex = card(scene, EXPLORER, [1.04, 0.94, 0.84]);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: A.mapTex, roughness: 0.9 })); scene.add(map);
  const T = { wow: P.comicText('WOW!', { color: '#ffd23a', size: 0.3 }) }; scene.add(T.wow);
  const sp = P.sparks(scene, 16, 0xfff0b0);
  return { scene, door, doorLight, chest, ex, map, T, sp, all: [ex.group, map, T.wow, ...sp.sprites] };
});
// the map, on a dark table: close-ups, the endless zoom-out, the hidden layer
const MAP = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 3 });
  scene.userData.sky.visible = false; scene.background = new THREE.Color(0x140c06); scene.environment = A.castle_zavelstein_cellarEnv; scene.environmentIntensity = 0.6;
  scene.traverse(o => { if (o.material?.isShadowMaterial) o.visible = false; if (o.isHemisphereLight) o.intensity = 0.25; });
  scene.userData.key.intensity = 1.6; scene.userData.key.color.set(0xffe0b0); scene.userData.key.position.set(-2, 6, 3);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ map: A.mapTex, roughness: 0.85 })); map.rotation.x = -Math.PI / 2; map.receiveShadow = true; scene.add(map);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(400, 250), new THREE.MeshStandardMaterial({ map: A.outerTex, roughness: 0.9 })); outer.material.map.repeat.set(250, 250 * 0.625 / 0.625 * 250 / 400 * 1.6); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.004; scene.add(outer);
  const layer = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: A.layerTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); layer.rotation.x = -Math.PI / 2; layer.position.y = 0.002; scene.add(layer);
  const glow = (col) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.glowTex(col, 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); scene.add(s); return s; };
  const dot = glow('rgba(255,50,40,1)'), sym = glow('rgba(255,70,50,1)'), ice = glow('rgba(170,230,255,1)');
  const finger = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: P.canvasTex(256, 256, (g) => { dline(g, [[128, 250], [128, 70]], 26); dblob(g, 128, 210, 50, 46, '#2b2026', 0); dline(g, [[128, 250], [128, 70]], 14, '#f8f4ee'); }), transparent: true, depthWrite: false })); finger.rotation.x = -Math.PI / 2; scene.add(finger);
  const T = { title: P.comicText('TERRA INFINITA', { color: '#ffd23a', size: 0.06 }), here: P.comicText('YOU ARE HERE', { color: '#ff4a3a', size: 0.04 }) };
  Object.values(T).forEach(s => scene.add(s));
  return { scene, map, outer, layer, dot, sym, ice, finger, T, all: [layer, dot, sym, ice, finger, ...Object.values(T)] };
});
// map uv (0..1, v down) -> world position on the MAP set
const MUV = (u, v, y = 0.003) => V((u - 0.5) * 1.6, y, (v - 0.5) * 1.0);
// the underground sea (quarry lake, darkened) + boat + creature + a far shore with lights
const SEA = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 6 });
  groundedWorld(scene, 'quarry_cloudy', { rot: 0, height: 1.6, radius: 50, envI: 0.6, sunI: 1.2, sunCol: 0xc8e0ff, extent: 8, tint: [0.42, 0.55, 0.6] });
  const dome = P.makeDome(46, { color: 0x3a3a3a, start: 0.2, full: 0.5 }); dome.position.y = 1.6; scene.add(dome);
  scene.fog = new THREE.FogExp2(0x2a3a40, 0.012);
  const water = P.makeWater({ size: 400, color: 0x14343a, opacity: 0.86, repeat: 60 }); water.mesh.position.y = 0.0; scene.add(water.mesh);
  const boat = P.makeRowboat(); scene.add(boat);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 3.5), new THREE.MeshStandardMaterial({ map: A.large_sandstone_blocks.map, normalMap: A.large_sandstone_blocks.normalMap, color: 0x9a8e7c, roughness: 0.95 })); ledge.position.set(0, -0.3, 6.6); ledge.receiveShadow = true; scene.add(ledge);
  const cr = P.makeCreature(); scene.add(cr.group); scene.add(cr.shadow);
  // the far shore: dark ridges with warm city lights
  const far = new THREE.Group(); far.position.set(0, 0, -140); scene.add(far);
  const rock = new THREE.MeshStandardMaterial({ color: 0x3a4648, roughness: 1, fog: false });
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(9 + (i % 4) * 3, 1), rock); m.scale.set(1.8, 0.45 + (i * 7 % 5) * 0.08, 0.8); m.position.set(-120 + i * 16, 0, (i % 2) * -10); far.add(m); }
  const lights = [];
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.glowTex('rgba(255,210,140,1)', 'rgba(255,160,60,0)'), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(-36 + (i * 37) % 72, 2 + (i % 5) * 1.2, 14 + (i % 3) * 2); s.scale.setScalar(3.2); far.add(s); lights.push(s); }
  const ex = card(scene, EXPLORER, [0.85, 0.95, 1.0]);
  const splash = P.makeSplash(scene, 50);
  const T = { roar: P.comicText('GRAAAWR!', { color: '#ff6a4a', size: 0.7 }), go: P.comicText('LARIII!', { size: 0.4 }), eh: P.comicText('...?', { size: 0.35 }) };
  Object.values(T).forEach(s => scene.add(s));
  return { scene, water, boat, cr, far, lights, ex, splash, T, all: [ex.group, boat, cr.group, cr.shadow, ...splash.objs, ...Object.values(T)] };
});
// the far shore with the monument (kiara valley, dusk, eerie)
const SHORE = memo(({ makeStage }) => {
  const scene = makeStage({ shadowSize: 6 });
  groundedWorld(scene, 'kiara_1_dawn', { rot: Math.PI, height: 1.6, radius: 50, envI: 0.7, sunI: 1.4, sunCol: 0xd8c8ff, extent: 8, tint: [0.62, 0.62, 0.78] });
  const dome = P.makeDome(46, { color: 0x3a3440, start: 0.22, full: 0.55 }); dome.position.y = 1.6; scene.add(dome);
  scene.fog = new THREE.FogExp2(0x3a3448, 0.008);
  const mon = P.makeMonument(); mon.group.position.set(0, 0, -3.2); scene.add(mon.group);
  const b = model('boulder_01', { h: 0.9 }); b.position.set(-2.4, 0, -2.5); scene.add(b);
  const ex = card(scene, EXPLORER, [0.9, 0.9, 1.0]);
  const T = { dots: P.comicText('...', { size: 0.4 }) }; scene.add(T.dots);
  return { scene, mon, ex, T, all: [ex.group, T.dots] };
});

// ================= SHOTS =================
const EXH = (t, o = {}) => ({ ph: PH(t), ...o });
// 1. exploring the mountains (0 - 4.45)
const sM1 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.hatch.group.visible = false;
  const x = lerp(-2.6, 0.6, range(t, 0, 4.45));
  S.ex.group.position.set(x, 0, 1.6);
  S.ex.set(EXH(t, { ...walk(t * 1.3, 1), expr: 'happy', armR: [-0.9, -0.6], prop: 'torch', torchA: 0.2 }));
  const k = easeInOut(range(t, 0, 4.45));
  const d = orbit(c, V(x * 0.6, 1.4, 0.8), lerp(28, 10, k), lerp(11, 7.5, k), lerp(3.0, 1.8, k), { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(x, 0, 1.6));
  return { dof: DOF(d, 0.003), bloom: 0.35, grade: WARM };
});
// 2. the hidden door (4.45 - 9.4): "pintu" 6.72, "tersembunyi" 7.76
const sM2 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.q]); S.hatch.group.visible = true; S.hatch.open(0);
  S.ex.group.position.set(lerp(1.4, 0.95, range(t, 4.45, 6.5)), 0, 0.9);
  const crouch = range(t, 6.6, 7.2);
  S.ex.set(EXH(t, { facing: -0.5, expr: t < 5.0 ? 'happy' : 'shock', look: -1, armR: [-0.9, -0.6], prop: 'torch', torchA: lerp(0.2, 1.2, crouch), beam: true, sit: Math.round(crouch * 90), legL: [-0.4 * crouch, 0.8 * crouch], legR: [0.5 * crouch, -0.9 * crouch], mouth: t > 5 && t < 6 ? 0.6 : 0 }));
  pop(S.T.q, t, 5.0, V(0.95, 2.05, 0.9), { dur: 1.2, size: 0.35 });
  const k = easeInOut(range(t, 4.45, 9.4));
  const d = orbit(c, V(lerp(0.7, 0.45, k), lerp(0.9, 0.5, k), lerp(0.6, 0.4, k)), lerp(-10, 15, k), lerp(5.0, 2.8, k), lerp(1.8, 1.5, k), { s: shake(t, 0.6) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.35, grade: WARM };
});
// 3. too curious: opens it, steps in (9.4 - 14.8): "masuk" 14.24
const sM3 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.q]); S.hatch.group.visible = true;
  const op = easeInOut(range(t, 11.2, 12.6)); S.hatch.open(op);
  const step = range(t, 13.6, 14.8);
  S.ex.group.position.set(lerp(0.95, 0.1, range(t, 12.6, 13.6)), -step * 0.9, lerp(0.9, 0.2, range(t, 12.6, 13.6)));
  S.ex.set(EXH(t, { facing: -0.3, expr: t < 11.0 ? 'smug' : t < 13.0 ? 'determined' : 'happy', look: -0.6, armR: t > 11 && t < 12.6 ? [-2.0, -0.6] : [-0.9, -0.6], prop: 'torch', torchA: 1.1, beam: t > 12.6, bob: t > 13.6 ? -10 * Math.abs(Math.sin(t * 8)) : 0, tilt: t < 11 ? 0.15 * Math.sin(t * 2) : 0 }));
  pop(S.T.q, t, 9.6, V(0.95, 2.05, 0.9), { dur: 1.6, size: 0.3 });
  const k = easeInOut(range(t, 9.4, 14.8));
  const d = orbit(c, V(0.4, lerp(1.0, 0.5, k), 0.4), lerp(35, 15, k), lerp(4.2, 3.4, k), lerp(1.4, 2.6, k), { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.35, grade: WARM };
});
// 4. down the stairs (14.8 - 17.8)
const tunnelPose = (S, t, i, o = {}) => {
  const st = S.tun.steps[Math.max(0, Math.min(S.tun.steps.length - 1, Math.floor(i)))];
  return V(0, st.position.y + 0.11, st.position.z);
};
const sD1 = shot(TUNNEL, (S, c, lt, t) => { DK = 1.0;
  show(S, [S.ex.group]);
  const i = lerp(1, 7, range(t, 14.8, 17.8)), p = tunnelPose(S, t, i);
  S.ex.group.position.copy(p);
  S.ex.set(EXH(t, { ...walk(t * 1.1, 0.4, 0.6), facing: 0.2, expr: 'worried', look: 0.5, armR: [-1.3, -0.3], prop: 'torch', torchA: 0.1, beam: true }));
  S.spot.position.copy(p).add(V(0.25, 1.1, -0.15)); S.spot.target.position.copy(p).add(V(0, -0.8, -3)); S.amb.position.copy(p).add(V(0, 1.3, 0.5));
  const d = orbit(c, p.clone().add(V(0, 0.9, 0)), 18, 2.6, p.y + 1.6, { s: shake(t, 0.8) });
  S.ex.face(c);
  c.fov = 46; return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 1.15, grade: { sat: 0.85, tint: [1.05, 0.96, 0.86] } };
});
// 5. the floor gives way (17.8 - 20.95): "runtuh" 19.76
const sD2 = shot(TUNNEL, (S, c, lt, t) => { DK = 1.0;
  show(S, [S.ex.group, ...S.deb.meshes, ...S.dust.sprites, S.T.krak, S.T.aaa]);
  const p0 = tunnelPose(S, t, 8);
  const fall = easeIn(range(t, 19.75, 20.95));
  S.tun.steps.forEach((s, j) => { s.position.y = -j * 0.22 - (j >= 7 && j <= 10 ? fall * 6 + (t > 19.5 ? Math.sin(t * 60 + j) * 0.02 : 0) : 0); s.rotation.z = (j >= 7 && j <= 10) ? fall * (j % 2 ? 0.6 : -0.5) : 0; });
  const p = p0.clone(); p.y -= fall * 6;
  S.ex.group.position.copy(p);
  const sh = t > 17.9 && t < 19.75 ? Math.sin(t * 50) * 0.5 : 0;
  S.ex.set(EXH(t, { facing: 0.2, expr: t < 18.3 ? 'worried' : 'shock', look: t < 19 ? -1 : 0, armR: t > 19.75 ? [-2.6, 0.3] : [-1.3, -0.3], armL: t > 19.75 ? [2.6, -0.3] : [-0.2, 0.3], prop: 'torch', torchA: t > 19.75 ? -2.4 : 0.6, beam: true, mouth: t > 19.75 ? 0.9 : 0, legL: t > 19.75 ? [-0.6, 0.9] : [-0.06, 0], legR: t > 19.75 ? [0.5, -0.8] : [0.06, 0] }));
  S.spot.position.copy(p).add(V(0.25, 1.1, -0.15)); S.spot.target.position.copy(p).add(V(0, -1.2, -2)); S.amb.position.copy(p0).add(V(0, 1.3, 0.5));
  S.deb.update(p0.clone().add(V(0, 0.2, 0)), t - 19.6);
  S.dust.update(t, () => p0.clone().add(V(0, 0.1, 0)), { on: t > 17.9 ? 1 : 0, opacity: 0.4, rise: 0.4, drift: [0.2, 0, 0.3] });
  pop(S.T.krak, t, 17.95, p0.clone().add(V(0.4, 1.9, 0)), { dur: 1.0, size: 0.26 });
  pop(S.T.aaa, t, 19.8, p0.clone().add(V(-0.1, 1.9, 0)), { dur: 1.1, size: 0.3 });
  const d = orbit(c, p0.clone().add(V(0, 0.8 - fall * 1.5, 0)), 25, 2.9, p0.y + 1.7 - fall * 1.0, { s: shake(t * 2, t > 17.9 ? 2.5 + sh : 0.6) });
  S.ex.face(c); c.fov = 46;
  return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 1.15, grade: { sat: 0.85, tint: [1.05, 0.96, 0.86] } };
});
// 6. falling down the deep shaft, bouncing off ledges (20.95 - 26.15)
const sF1 = shot(SHAFT, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.bonk, S.T.bonk2, ...S.streaks]);
  const y = -2 - (t - 20.95) * 9.5;
  const bx = Math.sin(t * 1.3) * 0.5 + (pulse(t, 22.5, 0.4) - pulse(t, 23.8, 0.4)) * 0.7;
  S.ex.group.position.set(bx, y, 0);
  S.ex.group.rotation.z = Math.sin(t * 3) * 0.6;
  S.ex.set(EXH(t, { facing: 0, expr: t > 22.5 && t < 23.0 || t > 23.8 && t < 24.3 ? 'blast' : 'shock', mouth: 0.9, armL: [-2.4 + Math.sin(t * 11) * 0.4, -0.5], armR: [2.4 + Math.sin(t * 13) * 0.4, 0.5], legL: [-0.5 + Math.sin(t * 9) * 0.3, 0.6], legR: [0.5 + Math.sin(t * 10) * 0.3, -0.6] }));
  S.light.position.set(0, y + 1.5, 1.2);
  S.streaks.forEach((m, i) => { const u = m.userData, k = ((t * 3 + u.o) % 1); m.position.set(Math.cos(u.a) * u.r, y + 2 - k * 6, Math.sin(u.a) * u.r * 0.4 + 0.5); m.material.opacity = 0.3 * Math.sin(Math.PI * k); });
  pop(S.T.bonk, t, 22.5, V(bx + 0.5, y + 1.8, 0), { dur: 0.6, size: 0.26 }); pop(S.T.bonk2, t, 23.8, V(bx - 0.4, y + 1.8, 0), { dur: 0.6, size: 0.26 });
  const k = range(t, 20.95, 26.15);
  place(c, [Math.sin(t * 0.5) * 0.6, y + 1.0 + lerp(1.0, -0.4, k), 4.2], [bx, y + 0.9, 0], Math.sin(t * 0.7) * 0.15); c.fov = 44;
  S.ex.face(c);
  const flash = pulse(t, 22.5, 0.15) + pulse(t, 23.8, 0.15);
  return { dof: DOF(3.2, 0.004), bloom: 0.4, exposure: 1.2 + flash * 0.5, grade: { sat: 0.85, tint: [1.05, 0.96, 0.86] } };
});
// 7. splash! he surfaces, opens his eyes, climbs out (26.15 - 31.5): "air" 26.32, "membuka mata" 27.76-28.08, "terkejut" 28.88
const sG1 = shot(GROTTO, (S, c, lt, t) => {
  show(S, [S.ex.group, ...S.splash.objs, S.T.splash, S.T.q]);
  S.water.update(t, 0.01);
  const land = 26.32, sub = t < land ? 1 - (land - t) * 3 : 0;
  const swim = range(t, 28.9, 31.0);
  const P0 = V(0, 0, -1.4);
  const yy = t < land ? (land - t) * 6 : t < 27.2 ? -1.6 + Math.min(1, (t - land) * 2.2) * 0.9 : -0.85 + swim * 0.85;
  S.ex.group.position.set(P0.x + swim * 0.2, yy, P0.z + swim * 2.0);
  const eyes = t < 27.75 ? 'blink' : t < 28.85 ? 'neutral' : 'shock';
  S.ex.set(EXH(t, t < land ? { facing: 0, expr: 'shock', mouth: 1, armL: [-2.6, 0.2], armR: [2.6, -0.2] } : { facing: 0.1, expr: eyes, armL: [-1.4 + Math.sin(t * 6) * 0.5, -0.4], armR: [1.4 - Math.sin(t * 6) * 0.5, 0.4], mouth: t > 28.85 && t < 30 ? 0.7 : 0, sweat: t > 28.85 ? 1.2 : 0 }));
  S.splash.update(P0.clone().add(V(0, 0.02, 0)), t - land, { scale: 1.2 });
  pop(S.T.splash, t, land, V(0.1, 1.6, -1.2), { dur: 1.2, size: 0.4 });
  pop(S.T.q, t, 28.9, V(0.3, 1.4, -0.6), { dur: 1.4, size: 0.34 });
  const k = easeInOut(range(t, 26.3, 31.5));
  const d = orbit(c, V(0, lerp(0.6, 0.4, k), lerp(-1.3, -0.4, k)), lerp(8, -10, k), lerp(4.2, 2.8, k), lerp(1.2, 0.8, k), { s: shake(t * 2, t < 27 ? 4 : 0.6) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -1));
  return { dof: DOF(d, 0.005), bloom: 0.35, grade: { sat: 1.05, tint: [0.98, 1.02, 1.0] } };
});
// 8. a whole world inside (31.5 - 35.35): pull back from the man on the cliff edge
const sV1 = shot(VISTA, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.wow]);
  S.ex.group.position.set(0, 0, -0.6);
  S.ex.set(EXH(t, { facing: -0.2, expr: 'shock', mouth: 0.5, armL: [-0.4, 0.3], armR: [0.4, -0.3] }));
  pop(S.T.wow, t, 34.0, V(0.1, 2.1, -0.6), { dur: 1.3, size: 0.3 });
  const k = easeInOut(range(t, 31.5, 35.35));
  // behind him, looking over his shoulder at the valley (-x is the view after rot)
  const d = orbit(c, V(0, lerp(1.4, 2.0, k), lerp(-0.6, -3.5, k)), lerp(-14, 10, k), lerp(2.2, 5.6, k), lerp(2.3, 3.6, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.002), bloom: 0.55, exposure: 1.05, grade: WARM };
});
// 9. mountains, forest, river and a sun (35.35 - 41.45): the camera pans across the valley and up to the inner sun
const sV2 = shot(VISTA, (S, c, lt, t) => {
  show(S, [S.ex.group]);
  S.ex.group.position.set(0, 0, -0.6);
  S.ex.set(EXH(t, { facing: 0.3, expr: 'happy', armR: [2.0, 0.6], prop: 'finger' }));
  const sd = S.scene.userData.sunDir, sunAz = Math.atan2(sd.x, -sd.z) / deg;          // azimuth from -z towards +x
  const az = kf(t, [[35.35, -42], [36.4, -22], [37.3, -2], [38.4, 14], [39.6, sunAz], [41.45, sunAz + 3]]);
  const el = kf(t, [[35.35, -4], [37.3, -8], [38.4, -3], [39.6, Math.asin(sd.y) / deg - 2], [41.45, Math.asin(sd.y) / deg]]);
  const cp = V(0.5, 2.6, 2.2), dir = V(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), -Math.cos(az * deg) * Math.cos(el * deg));
  place(c, [cp.x, cp.y, cp.z], [cp.x + dir.x * 50, cp.y + dir.y * 50, cp.z + dir.z * 50]); c.fov = 40;
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  const sunK = range(t, 38.6, 39.6);
  return { dof: DOF(20, 0.0005), bloom: 0.55 + sunK * 0.7, exposure: 1.05 + sunK * 0.1, grade: WARM };
});
// 10. another world? (41.45 - 44.0)
const sV3 = shot(VISTA, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.q]);
  S.ex.group.position.set(0, 0, -0.6);
  S.ex.set(EXH(t, { facing: 0.2, expr: 'worried', look: 0.6, tilt: 0.12, armL: [-0.3, 0.4], armR: [0.3, -2.3], prop: 'finger' }));
  pop(S.T.q, t, 42.4, V(0.35, 2.15, -0.6), { dur: 1.6, size: 0.4 });
  const k = easeInOut(range(t, 41.45, 44.0));
  const d = orbit(c, V(0, 1.25, -0.6), lerp(-30, -15, k), lerp(3.8, 3.2, k), 1.4, { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.45, grade: WARM };
});
// 11. through the forest to the carving (44.0 - 50.3): "ukiran" 45.36, "Hollow Earth" 49.28
const sC1 = shot(FOREST, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.he]); S.wall.group.visible = true;
  const wk = range(t, 44.0, 46.4);
  S.ex.group.position.set(lerp(-2.6, -0.7, wk), 0, lerp(1.4, -1.2, wk));
  S.ex.set(EXH(t, wk < 1 ? { ...walk(t * 1.3, 0.6, 0.8), expr: 'happy', armR: [-0.9, -0.6], prop: 'torch', torchA: 0.2 } : { facing: 0.5, expr: t > 49.2 ? 'shock' : 'neutral', look: 0.8, armR: [-0.9, -0.6], prop: 'torch', torchA: -0.2, beam: true, mouth: t > 49.2 ? 0.5 : 0 }));
  S.wall.setGlow(range(t, 49.2, 49.8));
  pop(S.T.he, t, 49.3, V(0.6, 3.4, -2.4), { dur: 1.0, size: 0.32 });
  const k = easeInOut(range(t, 44.0, 47.5)), k2 = easeInOut(range(t, 47.5, 50.3));
  const d = orbit(c, V(lerp(-1.4, 0.2, k), lerp(1.2, 1.6, k), lerp(0.2, -2.0, k)), lerp(-20, 10, k), lerp(5.8, 4.2, k) - 1.0 * k2, lerp(1.6, 1.7, k), { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -1.5));
  return { dof: DOF(d, 0.004), bloom: 0.45 + range(t, 49.2, 49.8) * 0.3, grade: WARM };
});
// 12. the Hollow Earth idea, as a cut-away globe (50.3 - 58.3)
const sC2 = shot(FOREST, (S, c, lt, t) => {
  show(S, [S.ex.group, S.globe.group]); S.wall.group.visible = true; S.wall.setGlow(0.4);
  const gp = V(-0.2, 1.7, -1.4);
  S.globe.group.position.copy(gp); S.globe.group.scale.setScalar(hit(t, 50.4, 0.6)); S.globe.spin(2.36 + Math.sin((t - 50.3) * 0.5) * 0.35);
  S.ex.group.position.set(-1.25, 0, -0.9);
  S.ex.set(EXH(t, { facing: 0.5, expr: t < 54 ? 'shock' : 'neutral', look: 0.6, armR: [-2.0, -0.4], prop: 'finger', mouth: t < 54 ? 0.4 : 0 }));
  const k = easeInOut(range(t, 50.3, 58.3));
  const d = orbit(c, gp.clone().add(V(-0.5, -0.45, 0)), lerp(-15, 15, k), lerp(4.0, 3.4, k), lerp(1.8, 2.1, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, gp);
  return { dof: DOF(d, 0.006), bloom: 0.5, grade: WARM };
});
// 13. no scientific proof (58.3 - 62.3)
const sC3 = shot(FOREST, (S, c, lt, t) => {
  show(S, [S.ex.group, S.globe.group, S.T.stamp]); S.wall.group.visible = true; S.wall.setGlow(0.2);
  const gp = V(-0.2, 1.7, -1.4); S.globe.group.position.copy(gp); S.globe.group.scale.setScalar(1); S.globe.spin(2.36 + Math.sin((t - 50.3) * 0.5) * 0.35);
  S.ex.group.position.set(-1.25, 0, -0.9);
  S.ex.set(EXH(t, { facing: 0.3, expr: t > 59.4 ? 'worried' : 'neutral', armL: t > 59.4 ? [-1.0, -1.4] : [-0.3, 0.3], armR: t > 59.4 ? [1.0, 1.4] : [0.3, -0.3] }));
  pop(S.T.stamp, t, 59.35, gp.clone().add(V(-0.3, 0.1, 0.9)), { dur: 2.9, size: 0.2 });
  const d = orbit(c, gp.clone().add(V(-0.5, -0.45, 0)), 20, 3.8, 1.9, { s: shake(t * 2, t > 59.35 && t < 59.6 ? 4 : 0.4) });
  S.ex.face(c); followSun(S.scene, gp);
  return { dof: DOF(d, 0.005), bloom: 0.4, grade: { sat: 0.95, tint: [1.02, 1.0, 0.94] } };
});
// 14. stranger things on the way (62.3 - 67.35)
const sT1 = shot(FOREST, (S, c, lt, t) => {
  show(S, [S.ex.group, S.odd.group, S.T.q]); S.wall.group.visible = false; S.odd.pulse(t);
  const x = lerp(-2.0, 1.4, range(t, 62.3, 67.35));
  S.ex.group.position.set(x, 0, -0.4);
  S.ex.set(EXH(t, { ...walk(t * 1.2, 1, 0.8), expr: t > 65.4 ? 'shock' : 'worried', look: -0.5, armR: [-0.9, -0.6], prop: 'torch', torchA: 0.6, beam: true }));
  pop(S.T.q, t, 65.5, V(x, 2.05, -0.4), { dur: 1.4, size: 0.34 });
  const k = easeInOut(range(t, 62.3, 67.35));
  const d = orbit(c, V(x * 0.7, 0.9, -1.5), lerp(-15, 15, k), 5.2, 1.4, { s: shake(t, 0.5) });
  S.ex.face(c); followSun(S.scene, V(x, 0, -1));
  return { dof: DOF(d, 0.004), bloom: 0.6, exposure: 0.95, grade: { sat: 1.0, tint: [0.98, 1.0, 1.04] } };
});
// 15. the ancient city (67.35 - 74.7): "bandar purba" 69.12, "maju" 74.08
const sT2 = shot(CITY, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.city.pulse(t);
  S.ex.group.position.set(0.4, 0, 4.0);
  S.ex.set(EXH(t, { facing: 0, expr: 'shock', mouth: 0.4, armL: [-0.4, 0.3], armR: [0.4, -0.3] }));
  const k = easeInOut(range(t, 67.35, 74.7));
  const d = orbit(c, V(0, lerp(2, 7, k), lerp(2, -14, k)), lerp(-8, 12, k), lerp(5, 34, k), lerp(1.6, 9, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -5));
  return { dof: DOF(d, 0.002), bloom: 0.6, grade: WARM };
});
// 16. the library in the middle of the city (74.7 - 79.2)
const sT3 = shot(STREET, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.q]);
  const wk = range(t, 74.7, 78.4);
  S.ex.group.position.set(lerp(1.2, 0.2, wk), 0, lerp(1.0, -4.4, wk));
  S.ex.set(EXH(t, wk < 1 ? { ...walk(t * 1.2, -0.3, 0.8), facing: -0.2, expr: 'shock', armR: [-0.9, -0.6], prop: 'torch', torchA: -0.5 } : { facing: 0, expr: 'happy', armR: [-0.9, -0.6], prop: 'torch' }));
  pop(S.T.q, t, 77.9, S.ex.group.position.clone().add(V(0, 2.05, 0)), { dur: 1.2, size: 0.3 });
  const k = easeInOut(range(t, 74.7, 79.2));
  const d = orbit(c, V(0, lerp(1.5, 2.6, k), lerp(0, -4.5, k)), lerp(20, 5, k), lerp(5, 7.5, k), lerp(1.6, 2.2, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -3));
  return { dof: DOF(d, 0.003), bloom: 0.55, grade: WARM };
});
// 17. inside the library: the iron chest, the map (79.2 - 84.9): "peta" 82.64
const sL1 = shot(LIB, (S, c, lt, t) => {
  show(S, [S.ex.group, S.map, S.T.wow, ...S.sp.sprites]); S.door.open(0); S.door.glow(0.2);
  S.ex.group.position.set(0.75, 0, -0.35);
  const lift = easeOut(range(t, 82.4, 83.3));
  S.ex.set(EXH(t, { facing: -0.6, expr: t < 81.5 ? 'happy' : 'shock', look: -1, armR: t > 81.0 && t < 82.4 ? [-1.4, -0.4] : [-0.9, -0.6], armL: [-0.2, 0.3], prop: t < 82.4 ? 'torch' : null, torchA: 0.8, beam: t < 82.4, mouth: t > 82.6 && t < 83.5 ? 0.6 : 0 }));
  S.map.position.set(0, lerp(0.45, 1.25, lift), lerp(-0.6, -0.1, lift)); S.map.rotation.set(lerp(-Math.PI / 2, -0.2, lift), 0, 0); S.map.scale.setScalar(lerp(0.4, 0.7, lift)); S.map.visible = t > 82.4;
  S.sp.burst(V(0, 0.7, -0.5), t - 82.5, { spread: 0.8, size: 0.08, life: 0.9, grav: -0.2 });
  pop(S.T.wow, t, 83.2, V(0.3, 2.1, -0.3), { dur: 1.2, size: 0.22 });
  const k = easeInOut(range(t, 79.2, 84.9));
  const d = orbit(c, V(0.2, lerp(1.4, 1.0, k), -0.4), lerp(-30, 15, k), lerp(5.6, 3.2, k), lerp(2.0, 1.4, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.55, exposure: 1.1, grade: WARM };
});
// map close-ups on the MAP set
function mapShot(fn) { return shot(MAP, (S, c, lt, t) => { show(S, []); S.layer.material.opacity = 0; return fn(S, c, lt, t); }, 34); }
const mapCam = (c, u, v, h, tilt = 0.25) => { const p = MUV(u, v); place(c, [p.x, h, p.z + h * tilt], [p.x, 0, p.z]); return h; };
// 18. "Terra Infinita" (84.9 - 87.0)
const sL2 = mapShot((S, c, lt, t) => {
  show(S, [S.T.title]);
  const k = easeOut(range(t, 84.9, 87.0));
  const h = mapCam(c, 0.5, lerp(0.2, 0.12, k), lerp(0.5, 0.36, k), 0.3);
  pop(S.T.title, t, 85.5, MUV(0.5, 0.0, 0.12), { dur: 1.5, size: 0.05 });
  return { dof: DOF(h, 0.01), bloom: 0.5 + pulse(t, 85.5, 0.6) * 0.5, grade: WARM };
});
// 19. beyond the Antarctic ice wall (87.0 - 95.35): "ais Antartika" 94.22
const sL3 = mapShot((S, c, lt, t) => {
  show(S, [S.ice]);
  const k = easeInOut(range(t, 87.0, 95.35));
  const h = mapCam(c, lerp(0.5, 0.5, k), lerp(0.4, 0.82, k), lerp(1.2, 0.55, k), 0.35);
  S.ice.position.copy(MUV(0.5, 0.86, 0.02)); S.ice.scale.set(0.9, 0.18, 1); S.ice.material.opacity = range(t, 93.8, 94.6) * (0.6 + 0.3 * Math.sin(t * 6));
  return { dof: DOF(h, 0.008), bloom: 0.5 + S.ice.material.opacity * 0.4, grade: WARM };
});
// 20. continents that are on no normal map (95.35 - 100.7)
const sL4 = mapShot((S, c, lt, t) => {
  const k = easeInOut(range(t, 95.35, 100.7));
  const u = kf(t, [[95.35, 0.12], [97.2, 0.12], [98.4, 0.86], [100.7, 0.88]]), v = kf(t, [[95.35, 0.78], [97.2, 0.2], [98.4, 0.2], [100.7, 0.8]]);
  const h = mapCam(c, u, v, 0.55 + 0.1 * Math.sin(k * 3), 0.3);
  return { dof: DOF(h, 0.008), bloom: 0.45, grade: WARM };
});
// 21. he holds it up against the world around him (100.7 - 107.75)
const sL5 = shot(LIB, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.door.open(0); S.door.glow(0.2);
  S.ex.group.position.set(0.2, 0, 0.2);
  S.ex.set(EXH(t, { facing: 0, expr: t < 104 ? 'shock' : 'idea', armR: [-0.6, -1.4], armL: [0.6, 1.4], prop: 'map', mapW: 1, mouth: 0.4, look: Math.sin(t * 1.5) }));
  const k = easeInOut(range(t, 100.7, 107.75));
  const d = orbit(c, V(0.2, 1.25, 0.2), lerp(-40, 40, k), 3.2, 1.5, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.5, exposure: 1.1, grade: WARM };
});
// 22. endless: the map keeps going (107.75 - 112.25): "tidak berpenghujung" 110.32-110.8
const sL6 = mapShot((S, c, lt, t) => {
  const k = easeInOut(range(t, 107.75, 112.25));
  const h = Math.exp(lerp(Math.log(1.2), Math.log(60), k));
  place(c, [0, h, h * 0.15], [0, 0, 0], k * 0.6);
  return { dof: DOF(h, 0.002), bloom: 0.4, grade: WARM };
}, 40);
// 23. the finger traces a route to the red glyph (112.25 - 116.6): "simbol" 115.84
const sL7 = mapShot((S, c, lt, t) => {
  show(S, [S.finger, S.sym]);
  const r = easeInOut(range(t, 112.4, 115.6));
  const u = lerp(0.42, 0.86, r), v = lerp(0.55, 0.2, r) + Math.sin(r * 9) * 0.02;
  S.finger.position.copy(MUV(u, v + 0.06, 0.03));
  S.sym.position.copy(MUV(0.86, 0.2, 0.03)); S.sym.scale.setScalar(0.16 + 0.04 * Math.sin(t * 8)); S.sym.material.opacity = range(t, 115.8, 116.2);
  const h = mapCam(c, lerp(0.5, 0.84, r), lerp(0.5, 0.24, r), lerp(0.85, 0.55, r), 0.3);
  return { dof: DOF(h, 0.008), bloom: 0.5 + S.sym.material.opacity * 0.5, grade: WARM };
});
// 24. the same glyph on the giant door (116.6 - 119.65): "pintu misteri" 118.72
const sL8 = shot(LIB, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.door.open(0); S.door.glow(0.2 + range(t, 118.6, 119.0) * (0.8 + 0.2 * Math.sin(t * 9)));
  S.ex.group.position.set(0.5, 0, -2.4);
  S.ex.set(EXH(t, { facing: -0.2, expr: 'shock', armR: [-0.6, -1.4], armL: [0.6, 1.4], prop: 'map', mapW: 0.8, mouth: 0.5 }));
  const k = easeInOut(range(t, 116.6, 119.65));
  const d = orbit(c, V(0, lerp(2.4, 4.0, k), -4.6), lerp(15, 5, k), lerp(5.5, 3.6, k), lerp(1.4, 2.6, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -3));
  return { dof: DOF(d, 0.004), bloom: 0.55 + range(t, 118.6, 119.0) * 0.5, grade: WARM };
});
// 25. he pushes the door open (119.65 - 123.05): "membuka pintu" 121.64-122.24
const sO1 = shot(LIB, (S, c, lt, t) => {
  show(S, [S.ex.group]); const op = easeInOut(range(t, 121.4, 123.0)); S.door.open(op); S.door.glow(1 - op);
  S.doorLight.intensity = op * 30;
  S.ex.group.position.set(0.1, 0, -4.4 + op * 0.3);
  S.ex.set(EXH(t, { facing: 0, expr: 'determined', armL: [-1.4, -1.2], armR: [1.4, 1.2], lean: -0.15, legL: [-0.4, 0.2], legR: [0.5, -0.3], sweat: t > 120.5 ? 1.2 : 0 }));
  const d = orbit(c, V(0, 1.7, -4.8), lerp(25, 15, range(t, 119.65, 123.05)), 4.0, 1.5, { s: shake(t * 2, t > 121.4 && t < 122.5 ? 2.5 : 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -4));
  return { dof: DOF(d, 0.004), bloom: 0.5 + op * 0.8, exposure: 1.1 + op * 0.3, grade: WARM };
});
// 26. an underground sea (123.05 - 127.75) ; 27. land across it, with lights (127.75 - 133.75)
const sO2 = shot(SEA, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.water.update(t);
  S.ex.group.position.set(0, 0.3, 6.2); S.boat.visible = false;
  S.ex.set(EXH(t, { facing: 0, expr: 'shock', mouth: 0.5 }));
  const k = easeInOut(range(t, 123.05, 127.75));
  const d = orbit(c, V(0, lerp(1.4, 2.5, k), lerp(6, 0, k)), lerp(170, 175, k), lerp(2.2, 14, k), lerp(1.8, 4.5, k), { s: shake(t, 0.3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 4));
  return { dof: DOF(d, 0.002), bloom: 0.5, grade: COOL };
});
const sO3 = shot(SEA, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.water.update(t); S.boat.visible = false;
  S.lights.forEach((l, i) => { l.material.opacity = range(t, 129.4 + i * 0.05, 130.4 + i * 0.05) * (0.7 + 0.3 * Math.sin(t * 3 + i)); });
  S.ex.group.position.set(0.6, 0.3, 6.2);
  S.ex.set(EXH(t, { facing: -0.2, expr: 'happy', armR: [-2.1, -0.3], prop: 'finger' }));
  const k = easeInOut(range(t, 127.75, 133.75));
  const d = orbit(c, V(0, 2, -40), 180, lerp(46.5, 44, k), 2.3, { lookDy: -1, s: shake(t, 0.3) });
  place(c, [1.6, 2.1, 9.0 - k * 1.5], [0, 4, -140]);
  S.ex.face(c); followSun(S.scene, V(0, 0, 4));
  return { dof: DOF(3, 0.003), bloom: 0.7, grade: COOL };
});
// the boat, bobbing; the man rows
const boatAt = (S, x, z, t, ry = 0) => {
  S.boat.position.set(x, -0.15 + Math.sin(t * 1.4) * 0.05, z); S.boat.rotation.set(Math.sin(t * 1.1) * 0.04, ry, Math.sin(t * 1.3) * 0.05);
  S.ex.group.position.set(x, S.boat.position.y + 0.1, z + 0.1);
};
const rowPose = (t, sp = 1, o = {}) => { const s = Math.sin(t * 3.2 * sp); return { facing: 0.6, sit: 135, legL: [1.42, -1.42], legR: [1.52, -1.52], armR: [-0.8 + s * 0.5, -0.9], prop: 'oar', oarA: 0.5 + s * 0.4, ...o }; };
// 28. something is watching from below (133.75 - 140.3): shadow passes at ~139
const sS1 = shot(SEA, (S, c, lt, t) => {
  show(S, [S.ex.group, S.boat, S.cr.shadow, S.T.eh]); S.water.update(t); S.cr.group.visible = false;
  boatAt(S, 0, 0, t, 0.4);
  S.ex.set(EXH(t, rowPose(t, 1, { expr: t < 138.6 ? 'happy' : 'worried', look: t > 138.6 ? -1 : 0 })));
  S.cr.shadow.position.set(lerp(-14, 12, range(t, 136.5, 140.3)), -0.5, -2.5); S.cr.shadow.rotation.z = 0.2;
  pop(S.T.eh, t, 139.0, V(0, 2.2, 0.1), { dur: 1.3, size: 0.3 });
  const k = easeInOut(range(t, 133.75, 140.3));
  const d = orbit(c, V(0, lerp(1.0, 0.0, k), lerp(0, -1.5, k)), lerp(40, 10, k), lerp(6, 9, k), lerp(2.4, 6.5, k), { s: shake(t, 0.3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.45, grade: COOL };
});
// 29. the creature rises (140.3 - 144.05): "muncul di permukaan" 142.72-143.36
const sS2 = shot(SEA, (S, c, lt, t) => {
  show(S, [S.ex.group, S.boat, S.cr.group, ...S.splash.objs, S.T.roar]); S.water.update(t, 0.05);
  boatAt(S, 0, 0, t * 2, 0.4);
  const rise = easeOut(range(t, 142.5, 143.6));
  S.cr.group.position.set(-3.5, 0, -9); S.cr.group.rotation.y = 0.5; S.cr.set({ rise, t, open: range(t, 143.4, 143.8) });
  S.cr.group.position.y = -6.5 + rise * 6.0;
  S.ex.set(EXH(t, { ...rowPose(t, 0.3), expr: t < 142.6 ? 'worried' : 'shock', look: -1, mouth: t > 142.6 ? 1 : 0, sweat: 1.4 }));
  S.splash.update(V(-2.5, 0, -8.6), t - 142.6, { scale: 3 });
  pop(S.T.roar, t, 143.45, V(-1.6, 6.6, -6), { dur: 0.6, size: 0.55 });
  const k = easeInOut(range(t, 140.3, 144.05));
  const d = orbit(c, V(-1.4, lerp(1.2, 3.4, rise), -3.5), lerp(25, 30, k), lerp(7.5, 10, rise), lerp(1.4, 2.4, rise), { s: shake(t * 2, 0.5 + rise * 5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -3));
  return { dof: DOF(d, 0.003), bloom: 0.5, exposure: 1 - rise * 0.1, grade: COOL };
});
// 30. row for your life (144.05 - 148.8)
const sS3 = shot(SEA, (S, c, lt, t) => {
  show(S, [S.ex.group, S.boat, S.cr.group, S.T.go]); S.water.update(t, 0.08);
  const z = -(t - 144.05) * 1.6;
  boatAt(S, 0, z, t * 3, 0);
  S.cr.group.position.set(-1.8, -0.6 + Math.sin(t * 2) * 0.3, z + 6.5 - range(t, 144.05, 148.8) * 2); S.cr.group.rotation.y = -Math.PI / 2 - 0.2; S.cr.set({ rise: 0.85, t, open: 0.5 + 0.5 * Math.sin(t * 4) });
  S.cr.group.position.y = -1.0 + Math.sin(t * 2) * 0.3;
  S.ex.set(EXH(t, { ...rowPose(t, 3.2), facing: 0.2, expr: 'shock', mouth: 0.9, sweat: 1.4 }));
  pop(S.T.go, t, 144.3, V(0, 2.3, z), { dur: 1.4, size: 0.34 });
  const d = orbit(c, V(-0.6, 1.4, z + 2.2), 62 + Math.sin(t) * 6, 7.0, 2.6, { s: shake(t * 2, 3) });
  S.ex.face(c); followSun(S.scene, V(0, 0, z));
  return { dof: DOF(d, 0.003), bloom: 0.45, grade: COOL };
});
// 31. the monument (148.8 - 153.0): "monumen" 152.08
const sN1 = shot(SHORE, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.mon.setGlow(0);
  const wk = range(t, 148.8, 151.4);
  S.ex.group.position.set(lerp(-1.5, -0.6, wk), 0, lerp(2.6, 0.2, wk));
  S.ex.set(EXH(t, wk < 1 ? { ...walk(t * 1.2, 0.5, 0.8), expr: 'worried', sweat: 1 } : { facing: 0.2, expr: 'shock', look: 0.5, mouth: 0.4 }));
  const k = easeInOut(range(t, 148.8, 153.0));
  const d = orbit(c, V(-0.3, lerp(1.5, 4.0, k), -1.5), lerp(-25, 0, k), lerp(7, 7.5, k), lerp(1.4, 0.9, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -2));
  return { dof: DOF(d, 0.003), bloom: 0.4, grade: { sat: 0.9, tint: [0.95, 0.92, 1.05] } };
});
// 32. the carving: a tiny man on top of the world (153.0 - 157.95)
const sN2 = shot(SHORE, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.mon.setGlow(0.15);
  S.ex.group.position.set(-0.6, 0, 0.2);
  S.ex.set(EXH(t, { facing: 0.2, expr: 'worried', look: 0.4 }));
  const k = easeInOut(range(t, 153.0, 157.95));
  const p = V(0, kf(t, [[153.0, 3.75], [155.4, 3.1], [157.95, 2.45]]), -2.2);
  place(c, [0.05, p.y + 0.05, -2.2 + lerp(1.6, 1.25, k)], [0, p.y, -2.2]);
  S.ex.face(c); followSun(S.scene, V(0, 0, -2));
  return { dof: DOF(1.3, 0.006), bloom: 0.4, grade: { sat: 0.9, tint: [0.95, 0.92, 1.05] } };
});
// 33. "The surface is only the beginning" (157.95 - 160.7)
const sN3 = shot(SHORE, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.dots]); S.mon.setGlow(range(t, 158.0, 158.6) * (0.8 + 0.2 * Math.sin(t * 6)));
  S.ex.group.position.set(-0.6, 0, 0.2);
  S.ex.set(EXH(t, { facing: 0.3, expr: 'shock', look: 0.5, sweat: 1.3 }));
  pop(S.T.dots, t, 159.2, V(-0.6, 2.05, 0.2), { dur: 1.5, size: 0.3 });
  const k = easeInOut(range(t, 157.95, 160.7));
  const d = orbit(c, V(-0.3, 1.9, -1.4), lerp(-30, -20, k), lerp(4.6, 4.0, k), 1.5, { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, -2));
  return { dof: DOF(d, 0.004), bloom: 0.5 + S.mon.panel.visible * 0.2, grade: { sat: 0.88, tint: [0.92, 0.95, 1.08] } };
});
// 34. fear (160.7 - 163.35)
const sR1 = shot(SHORE, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.mon.setGlow(0.5);
  S.ex.group.position.set(-0.6, 0, 0.2);
  S.ex.set(EXH(t, { facing: 0, expr: 'worried', mouth: 0.3, sweat: 1 + (t % 0.7), armL: [-0.4, 1.8], armR: [0.4, -1.8], dx: Math.sin(t * 40) * 3 }));
  const k = easeIn(range(t, 160.7, 163.35));
  const d = orbit(c, V(-0.6, 1.35, 0.2), 0, lerp(2.6, 1.7, k), 1.3, { s: shake(t * 3, 1.5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.35, exposure: 1 - k * 0.25, grade: { sat: 0.7, tint: [0.9, 0.95, 1.1] } };
});
// 35. running back: shore -> streets -> library -> forest -> stairs (163.35 - 172.6)
const runShot = (SET, setup, { x0, x1, z = 0.5, cam: cy = 1.2, yaw = 0, dist = 4.6 }) => shot(SET, (S, c, lt, t) => {
  const r = setup(S, t) || {}; show(S, [S.ex.group, ...(r.extra || [])]);
  const k = range(t, r.t0, r.t1), x = lerp(x0, x1, k);
  S.ex.group.position.set(x, 0, z);
  S.ex.set(EXH(t, { ...run(t * 2.6, x1 > x0 ? 1 : -1), expr: 'shock', mouth: 0.8, sweat: 1.4 }));
  const d = orbit(c, V(x, 1.0, z), yaw, dist, cy, { s: shake(t * 2, 2) });
  S.ex.face(c); followSun(S.scene, V(x, 0, z));
  return { dof: DOF(d, 0.004), bloom: 0.4, grade: r.grade || WARM };
});
const sR2a = runShot(SHORE, (S) => { S.mon.setGlow(0.3); return { t0: 163.35, t1: 164.95, grade: { sat: 0.8, tint: [0.92, 0.95, 1.08] } }; }, { x0: -2.5, x1: 2.5, z: 1.0 });
const sR2b = runShot(STREET, () => ({ t0: 164.95, t1: 166.45 }), { x0: 2.5, x1: -2.5, z: 0.5, yaw: 10 });
const sR2c = runShot(LIB, (S) => { S.door.open(1); S.doorLight.intensity = 20; return { t0: 166.45, t1: 168.0 }; }, { x0: -1.8, x1: 1.8, z: -3.0, yaw: 0, dist: 4.8 });
const sR3a = runShot(FOREST, (S) => { S.wall.group.visible = true; return { t0: 168.0, t1: 169.6 }; }, { x0: 2.5, x1: -2.5, z: 0.2, yaw: -10 });
// climbing back up the stairs, towards the light
const sR3b = shot(TUNNEL, (S, c, lt, t) => { DK = 1.0;
  show(S, [S.ex.group]); S.tun.steps.forEach((s, j) => { s.position.y = -j * 0.22; s.rotation.z = 0; });
  const i = lerp(12, 1, range(t, 169.6, 172.6)), p = tunnelPose(S, t, i);
  S.ex.group.position.copy(p);
  S.ex.set(EXH(t, { ...run(t * 2.4, -0.3), facing: -0.2, expr: 'determined', sweat: 1.4, armR: [-1.3, -0.3], prop: 'torch', torchA: -0.9, beam: true }));
  S.spot.position.copy(p).add(V(0.25, 1.1, 0.15)); S.spot.target.position.copy(p).add(V(0, 1.2, 3)); S.amb.position.copy(p).add(V(0, 1.3, -0.5));
  const d = orbit(c, p.clone().add(V(0, 0.9, 0)), 180 + 15, 2.8, p.y + 1.2, { s: shake(t * 2, 1.5) });
  S.ex.face(c); c.fov = 46;
  const light = range(t, 171.4, 172.6);
  return { dof: DOF(d, 0.006), bloom: 0.5 + light * 1.2, exposure: 1.15 + light * 1.5, grade: { sat: 0.85, tint: [1.05, 0.96, 0.86] } };
});
// 36. out on the surface again (172.6 - 174.0): "permukaan bumi" 172.92
const sR4 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group, S.T.phew, ...S.dust.sprites]); S.hatch.group.visible = true; S.hatch.open(1);
  const out = easeOut(range(t, 172.6, 173.1)), flop = range(t, 173.2, 173.6);
  S.ex.group.position.set(lerp(0, 0.7, out), lerp(-0.9, 0, out), lerp(0.1, 1.1, out));
  S.ex.set(EXH(t, flop > 0 ? { facing: 0.2, expr: 'blink', sit: Math.round(260 * flop), legL: [1.5 * flop, 0], legR: [1.6 * flop, 0], armL: [-0.6, 0.3], armR: [0.6, -0.3], mouth: 0.5 } : { facing: 0.2, expr: 'shock', armL: [-2.6, 0.2], armR: [2.6, -0.2], mouth: 0.8 }));
  S.dust.update(t, () => V(0, 0.1, 0.2), { on: t < 173.3 ? 1 : 0, opacity: 0.4, rise: 0.4 });
  pop(S.T.phew, t, 173.3, V(0.7, 1.7, 1.1), { dur: 0.7, size: 0.28 });
  const d = orbit(c, V(0.4, 0.7, 0.6), 20, 4.0, 1.4, { s: shake(t * 2, 1.5) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.45, exposure: 1.1, grade: WARM };
});
// 37. resting, map in hand (174.0 - 177.0) ; 38. looks at the map again (177.0 - 182.9)
const sitPose = { sit: 260, legL: [1.5, 0], legR: [1.6, 0] };
const sE1 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.hatch.group.visible = true; S.hatch.open(1);
  S.ex.group.position.set(0.7, 0, 1.1);
  S.ex.set(EXH(t, { ...sitPose, facing: 0.2, expr: t < 175.6 ? 'blink' : 'happy', armR: [-0.6, -1.4], armL: [0.6, 1.4], prop: 'map', mapW: 0.6 }));
  const k = easeInOut(range(t, 174.0, 177.0));
  const d = orbit(c, V(0.5, 0.8, 0.8), lerp(40, 20, k), lerp(6.5, 4.2, k), lerp(2.2, 1.4, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.5, grade: { sat: 1.1, tint: [1.1, 0.98, 0.86] } };
});
const sE2 = mapShot((S, c, lt, t) => {
  const k = easeInOut(range(t, 177.0, 182.9));
  const h = mapCam(c, 0.5, 0.5, lerp(1.25, 0.95, k), 0.35);
  return { dof: DOF(h, 0.006), bloom: 0.45, grade: { sat: 1.05, tint: [1.08, 0.98, 0.88] } };
});
// 39. a hidden second layer (182.9 - 186.1)
const sE3 = mapShot((S, c, lt, t) => {
  show(S, [S.layer]);
  const r = easeInOut(range(t, 183.0, 184.6)); S.layer.material.opacity = r;
  const h = mapCam(c, 0.5, 0.5, lerp(0.95, 1.05, r), 0.35);
  return { dof: DOF(h, 0.006), bloom: 0.5 + r * 0.4, grade: { sat: 1.05, tint: [1.08, 0.96, 0.9] } };
});
// 40. YOU ARE HERE (186.1 - 191.3): "lokasi dirinya" 188.08
const sE4 = mapShot((S, c, lt, t) => {
  show(S, [S.layer, S.dot, S.T.here]); S.layer.material.opacity = 0.9;
  const [u, v] = P.YOU_ARE_HERE;
  const blink = (Math.floor(t * 3) % 2) ? 1 : 0.35;
  S.dot.position.copy(MUV(u, v, 0.01)); S.dot.scale.setScalar(0.12 * (t > 187.9 ? 1 : 0.6)); S.dot.material.opacity = blink * range(t, 186.6, 187.0);
  pop(S.T.here, t, 188.05, MUV(u, v + 0.075, 0.05), { dur: 3.3, size: 0.026 });
  const zin = easeInOut(range(t, 186.1, 188.4)), zout = easeInOut(range(t, 189.4, 191.3));
  const h = lerp(lerp(1.0, 0.62, zin), 1.3, zout);
  mapCam(c, lerp(lerp(0.5, u, zin), 0.5, zout), lerp(lerp(0.5, v, zin), 0.5, zout), h, 0.3);
  return { dof: DOF(h, 0.008), bloom: 0.5 + blink * 0.2, grade: { sat: 1.05, tint: [1.08, 0.96, 0.9] } };
});
// 41. the adventure has only just begun (191.3 - end)
const sE5 = shot(MOUNT, (S, c, lt, t) => {
  show(S, [S.ex.group]); S.hatch.group.visible = true; S.hatch.open(1);
  S.ex.group.position.set(0.7, 0, 1.1);
  const up = easeOut(range(t, 191.4, 192.4));
  S.ex.set(EXH(t, { ...sitPose, facing: 0, expr: 'shock', look: 0, headDy: Math.round(-12 * up), armR: [-0.6, -1.4], armL: [0.6, 1.4], prop: 'map', mapW: 0.6, mapDot: (Math.floor(t * 3) % 2) === 0, sweat: 1.3 }));
  const k = easeInOut(range(t, 191.3, DUR));
  const d = orbit(c, V(0.4, lerp(1.1, 1.6, k), 0.6), lerp(5, 30, k), lerp(2.2, 14, k), lerp(1.2, 6.5, k), { s: shake(t, 0.4) });
  S.ex.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.5, exposure: 1 - k * 0.2, grade: { sat: 1.0, tint: [1.08, 0.94, 0.9] } };
});

const T = [0, 4.45, 9.4, 14.8, 17.8, 20.95, 26.15, 31.5, 35.35, 41.45, 44.0, 50.3, 58.3, 62.3, 67.35, 74.7, 79.2, 84.9, 87.0, 95.35, 100.7, 107.75, 112.25, 116.6,
  119.65, 123.05, 127.75, 133.75, 140.3, 144.05, 148.8, 153.0, 157.95, 160.7, 163.35, 164.95, 166.45, 168.0, 169.6, 172.6, 174.0, 177.0, 182.9, 186.1, 191.3, DUR + 1];
const ORDER = [sM1, sM2, sM3, sD1, sD2, sF1, sG1, sV1, sV2, sV3, sC1, sC2, sC3, sT1, sT2, sT3, sL1, sL2, sL3, sL4, sL5, sL6, sL7, sL8,
  sO1, sO2, sO3, sS1, sS2, sS3, sN1, sN2, sN3, sR1, sR2a, sR2b, sR2c, sR3a, sR3b, sR4, sE1, sE2, sE3, sE4, sE5];
if (ORDER.length !== T.length - 1) console.error('shot table mismatch', ORDER.length, T.length);
export const SHOTS = ORDER.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
