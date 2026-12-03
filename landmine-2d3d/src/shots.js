// "Otto's field" — 2D characters in a full 3D world. Shots are timed to audio/vo.words.json.
import * as THREE from 'three';
import { glowSprite, rippleOverlay } from './props.js';
import { landmine, dirtMound, soilSection, blast, warningSign, markerFlag, flakes } from './mine.js';
import { human, goat, OTTO, SOLDIER, DEMINER, walk } from './chars2d.js';
import { farm, meadow, tractor, tank, smokePuffs, comicText, light, fence } from './world.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [];

// ---------- helpers ----------
function stage(makeStage, name, opts = {}) {
  const scene = makeStage({ shadowSize: opts.shadowSize || 8, sunDir: [-4, 7, 5] });
  const L = light(scene, name);
  return { scene, L };
}
const out = (L, extra = {}) => ({ exposure: L.exp, grade: L.grade, ...extra });
const tintAll = (L, ...cards) => cards.forEach(c => c.tint(L.tint));
// the cut-away field: a big soil block whose cut face is z = 0, top surface y = 0, the old anti-tank mine at x = 0
function sectionField(scene, { mineScale = 2.2, depth = 0.1, pathZ = -0.5 } = {}) {
  const sec = soilSection({ w: 12, h: 2.6, d: 8, depth, rust: 0.85 });
  const blk = sec.children[0];
  blk.material[2] = new THREE.MeshStandardMaterial({ color: 0x6fa443, roughness: 1 });
  blk.material[4].map.repeat.set(6, 1);
  sec.mine.scale.setScalar(mineScale); sec.mine.position.y = -depth - 0.06 * mineScale;
  scene.add(sec);
  meadow(scene, { pathZ, pathW: 0.7, area: 9, behind: true });
  return sec;
}
const mineCore = sec => { sec.mine.updateMatrixWorld(true); return sec.charge.getWorldPosition(V(0, 0, 0)); };

// ============ 1. Hook: Otto walks his path at dawn; the camera sinks to show the mine under his feet (0 - 6.08) ============
function s1({ makeStage }) {
  const { scene, L } = stage(makeStage, 'DAWN');
  const sec = sectionField(scene);
  const f = fence(10); f.position.set(-2, 0, -2.4); scene.add(f);
  const otto = human(OTTO); otto.group.position.set(-3.9, 0, -0.45); scene.add(otto.group); tintAll(L, otto);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const x = -3.9 + 0.74 * t; otto.group.position.x = x;
    otto.set({ ...walk(t * 0.82, 1), expr: 'happy', prop: 'stick' });
    const dn = easeInOut(range(t, 3.6, 5.0));
    const s = shake(t, 0.5);
    place(c, [lerp(x + 1.3, 0.12, dn) + s[0], lerp(0.95, 0.02, dn) + s[1], lerp(4.6, 1.55, dn)], [lerp(x + 0.2, 0, dn), lerp(0.75, -0.02, dn), lerp(-0.3, 0, dn)]);
    otto.face(c);
    return out(L, { dof: { focus: lerp(4.4, 1.5, dn), aperture: 0.0025, maxblur: 0.007 } });
  } };
}

// ============ 2. Flashback: soldiers bury mines; war ends; grass grows over them (6.08 - 12.0) ============
function s2({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SEPIA');
  const fm = farm(scene, { pathW: 0 });
  fm.barn.visible = true;
  const soldiers = [0, 1, 2].map(i => { const h = human(SOLDIER); h.group.position.set(-2.4 + i * 2.2, 0, 0.6); scene.add(h.group); h.tint(L.tint); return h; });
  const mines = [], mounds = [];
  for (let i = 0; i < 7; i++) {
    const m = landmine({ rust: 0.05, seed: 3 + i }); m.scale.setScalar(2.2); m.position.set(-3.3 + i * 1.1, 0.0, 0.1 + (i % 2) * 0.35); scene.add(m); mines.push(m);
    const d = dirtMound(0.2, 9 + i); d.position.set(m.position.x, 0, m.position.z); scene.add(d); mounds.push(d);
  }
  const c = cam(40);
  const T_END = 9.44 - 6.08;                        // "and when it ended"
  return { scene, camera: c, update(t) {
    soldiers.forEach((h, i) => {
      const leave = range(t, T_END + 0.2 + i * 0.15, T_END + 2.6);
      if (leave <= 0) {
        const dig = Math.sin((t * 2.2 + i) * Math.PI);
        h.set({ expr: 'neutral', prop: 'shovel', armR: [0.5 + 0.35 * dig, -0.8], armL: [-0.4 + 0.25 * dig, 0.9], lean: 0.08 * dig });
      } else { h.group.position.x = -2.4 + i * 2.2 + leave * 9; h.set({ ...walk(t * 1.1 + i * 0.3, 1), expr: 'neutral', prop: 'shovel' }); }
    });
    mines.forEach((m, i) => {
      const place_ = smooth(range(t, 0.2 + i * 0.35, 0.9 + i * 0.35));
      const bury = smooth(range(t, T_END + 0.4, T_END + 2.4));
      m.position.y = lerp(0.6, -0.03, easeOut(place_)) - bury * 0.25; m.visible = place_ > 0;
      mounds[i].scale.setScalar(1 - bury * 0.9);
    });
    const k = easeInOut(range(t, 0, 5.92));
    place(c, [lerp(-1.0, 0.8, k), lerp(2.6, 1.6, k), lerp(6.8, 5.6, k)], [lerp(-0.6, 0.6, k), 0.4, 0]);
    soldiers.forEach(h => h.face(c));
    const col = smooth(range(t, T_END + 1.0, 5.9));     // colour returns as time passes
    return out(L, { dof: { focus: 6, aperture: 0.0015, maxblur: 0.006 }, grade: { sat: lerp(0.22, 1, col), tint: [lerp(1.12, 1, col), lerp(0.98, 1, col), lerp(0.78, 1, col)], flick: 0.5 * (1 - col) } });
  } };
}

// ============ 3. "Rusted into harmless junk": Otto taps a rusty helmet on his fence (12.0 - 17.28) ============
function s3({ makeStage }) {
  const { scene, L } = stage(makeStage, 'DAY');
  farm(scene, {});
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), new THREE.MeshStandardMaterial({ color: 0x8b6a48, roughness: 0.9 })); post.position.set(0.55, 0.62, 0.3); post.castShadow = true; scene.add(post);
  const helmet = new THREE.Group(); scene.add(helmet); helmet.position.set(0.55, 1.25, 0.3);
  const hm = new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.95, metalness: 0.2 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hm); dome.castShadow = true; helmet.add(dome);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24), hm); brim.rotation.x = Math.PI / 2; helmet.add(brim);
  const fl = flakes(60, 7); fl.scale.setScalar(3); helmet.add(fl);
  const otto = human(OTTO); otto.group.position.set(-0.35, 0, 0.35); scene.add(otto.group); tintAll(L, otto);
  const c = cam(38);
  const TAP = [13.6 - 12, 14.3 - 12, 15.5 - 12];
  return { scene, camera: c, update(t) {
    const tap = Math.max(...TAP.map(tt => Math.exp(-Math.max(0, t - tt) * 9) * (t > tt - 0.12 ? 1 : 0)));
    otto.set({ expr: t < 1.4 ? 'neutral' : 'smug', facing: 0.4, prop: 'stick', armR: [lerp(0.4, 1.9, smooth(range(t, 1.2, 1.5))) - tap * 0.3, -0.3], tilt: 0.05 });
    const crumble = smooth(range(t, 3.6, 5.0));
    dome.scale.set(1 + crumble * 0.15, 1 - crumble * 0.55, 1 + crumble * 0.15); fl.update(t > 3.4 ? (t - 3.4) * 1.6 : -1);
    helmet.position.y = 1.25 - crumble * 0.03 + tap * 0.01;
    const close = easeInOut(range(t, 3.3, 3.9));
    const k = easeInOut(range(t, 0, 3.3));
    place(c, [lerp(lerp(0.2, 0.05, k), 0.95, close), lerp(1.2, 1.38, close), lerp(lerp(4.4, 3.8, k), 1.0, close)], [lerp(-0.05, 0.55, close), lerp(0.95, 1.25, close), 0.3]);
    otto.face(c);
    return out(L, { dof: { focus: lerp(2.8, 0.75, close), aperture: lerp(0.002, 0.02, close), maxblur: 0.01 } });
  } };
}

// ============ 4. The goat grazes over the mine every spring (17.28 - 20.72) — split view above/below ground ============
function s4({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SPRING');
  const sec = sectionField(scene);
  meadow(scene, { pathW: 0, flowers: 300, tufts: 500, area: 8, seed: 11, behind: true, clear: [[0, -0.3, 1.2]] });
  const gt = goat(); gt.group.position.set(-0.6, 0, -0.45); scene.add(gt.group); tintAll(L, gt);
  const otto = human(OTTO); otto.group.position.set(2.6, 0, -4); scene.add(otto.group); tintAll(L, otto);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const x = lerp(-0.9, 0.15, smooth(range(t, 0, 1.2)));
    const hopT = t - 1.6; const hop = hopT > 0 && hopT < 0.5 ? Math.sin(hopT / 0.5 * Math.PI) * 120 : 0;
    gt.group.position.x = x;
    gt.set({ facing: 1, step: t < 1.2 ? t * 1.6 : 0, graze: t > 2.2 ? 0.55 : 0, chew: t > 2.4 ? t : 0, hop, expr: t > 2.3 ? 'happy-closed' : 'neutral' });
    otto.set({ expr: 'happy', armR: [2.2, 0.4], facing: -0.3 });
    const k = easeInOut(range(t, 0, 3.44));
    place(c, [lerp(0.5, 0.25, k), 0.1, lerp(3.1, 2.8, k)], [0.1, 0.3, 0]);
    gt.face(c); otto.face(c);
    return out(L, { dof: { focus: 2.1, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 });
  } };
}

// ============ 5+6. New tractor -> drives across -> BOOM -> front wheel lands on the barn roof (20.72 - 26.80) ============
function s5({ makeStage }) {
  const { scene, L } = stage(makeStage, 'DAY', { shadowSize: 14 });
  const fm = farm(scene, { barnAt: [-5, -9], clear: [[0, 0, 0.4]] });
  const tr = tractor(); scene.add(tr);
  const otto = human(OTTO); scene.add(otto.group); tintAll(L, otto);
  const rider = human(OTTO, { size: 0.82 }); tr.add(rider.group); rider.group.position.set(-0.65, 0.95, 0); rider.shadow.visible = false; tintAll(L, rider);
  const bl = blast({ scale: 2.4, seed: 5, debris: 120 }); bl.position.set(0, 0, 0); scene.add(bl);
  const smoke = smokePuffs(14, 0x5a5550, 4); smoke.position.set(0.2, 0.3, 0); smoke.scale.setScalar(6); scene.add(smoke);
  const flyer = tr.frontR;
  const T_DRIVE = 22.8 - 20.72, T_BOOM = 24.3 - 20.72, T_LAND = 26.32 - 20.72;
  scene.updateMatrixWorld(true);
  const roof = fm.barn.localToWorld(fm.barn.roofSpot.clone());
  const c = cam(38);
  let wheelStart = null;
  return { scene, camera: c, update(t) {
    // tractor path: parked at x=-6, then drives +x along the path; the front wheels reach x=0 at T_BOOM
    const drive = t < T_DRIVE ? 0 : Math.min(t, T_BOOM) - T_DRIVE;
    const tx = -6.2 + drive * (6.2 - 1.05) / (T_BOOM - T_DRIVE);
    const boom = t - T_BOOM;
    tr.position.set(tx, boom > 0 ? Math.max(0, Math.sin(Math.min(boom, 0.6) / 0.6 * Math.PI) * 0.7) : 0, 0);
    tr.rotation.z = boom > 0 ? Math.sin(Math.min(boom, 0.7) / 0.7 * Math.PI) * 0.35 : 0;
    tr.bow.visible = t < T_DRIVE;
    for (const w of [tr.rearL, tr.rearR, tr.frontL]) w.rotation.z = -drive * 2.2;
    // Otto beside the tractor for the reveal, then riding
    otto.group.visible = t < T_DRIVE; otto.group.position.set(-4.75, 0, 1.45);
    otto.set({ expr: 'proud', prop: 'keys', armR: [lerp(0.2, 2.3, smooth(range(t, 0.6, 1.1))), -0.4], armL: [-0.9, 1.6], facing: 0.2 });
    rider.group.visible = t >= T_DRIVE && boom < 0.12;
    rider.set({ expr: 'happy', sit: true, armL: [-1.2, -0.4], armR: [1.2, 0.4], legL: [-1.2, 1.1], legR: [1.2, -1.1], facing: 0.6 });
    // the flying front wheel
    if (boom <= 0) { if (flyer.parent !== tr) tr.add(flyer); flyer.position.set(1.05, 0.42, -0.6); flyer.rotation.set(0, 0, -drive * 4); wheelStart = null; }
    else {
      if (!wheelStart) { wheelStart = V(tx + 1.05, 0.42, -0.6); scene.add(flyer); }
      const k = range(t, T_BOOM, T_LAND);
      const p = wheelStart.clone().lerp(roof, k); p.y = lerp(wheelStart.y, roof.y + 0.42, k) + Math.sin(k * Math.PI) * 9;
      const settle = t > T_LAND ? Math.abs(Math.sin((t - T_LAND) * 14)) * 0.25 * Math.exp(-(t - T_LAND) * 6) : 0;
      flyer.position.copy(p).add(V(0, settle, 0)); flyer.rotation.set(k * 9, 0.4, -k * 14);
    }
    bl.update(boom); smoke.update(boom > 0 ? boom : -1, 2.2);
    // camera: low reveal -> chase -> whip up after the wheel -> barn roof
    let pos, look, dof;
    if (t < T_DRIVE) { const k = easeInOut(range(t, 0, T_DRIVE)); pos = [-3.3 + k * 0.3, 0.9, 5.6 - k * 0.5]; look = [-5.4, 1.0, 0.5]; dof = 5.0; }
    else if (boom < 0.35) { pos = [tx + 2.4, 1.7, 7.0]; look = [tx + 0.2, 1.3, 0]; dof = 7.2; }
    else {
      const k = easeInOut(range(t, T_BOOM + 0.35, T_LAND - 0.15));
      const fp = flyer.position;
      pos = [lerp(3.2, roof.x + 3.2, k), lerp(2.5, roof.y + 1.6, k), lerp(7.5, roof.z + 6.5, k)];
      look = [lerp(fp.x, roof.x, k * k), lerp(fp.y, roof.y, k), lerp(fp.z, roof.z, k)];
      dof = 7;
    }
    const s = shake(t, boom > 0 ? 10 * Math.exp(-boom * 2.2) + 0.6 : 0.6, 2);
    place(c, [pos[0] + s[0], pos[1] + s[1], pos[2]], look);
    otto.face(c); rider.face(c);
    return out(L, { dof: { focus: dof, aperture: 0.0015, maxblur: 0.006 }, bloom: boom > 0 && boom < 1 ? 0.9 : 0.35 });
  } };
}

// ============ 7. "Otto is fine. His eyebrows are not." (26.80 - 28.80) ============
function s7({ makeStage }) {
  const { scene, L } = stage(makeStage, 'DAY');
  farm(scene, { clear: [[0.5, 0, 1.2]] });
  const tr = tractor(); tr.remove(tr.frontR); tr.bow.visible = false; tr.position.set(1.6, 0, -0.6); tr.rotation.set(0, -0.4, -0.12); scene.add(tr);
  const crater = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshStandardMaterial({ color: 0x2e241c, roughness: 1 })); crater.rotation.x = -Math.PI / 2; crater.position.set(2.5, 0.006, -0.5); scene.add(crater);
  const otto = human(OTTO); otto.group.position.set(-0.9, 0, 1.0); scene.add(otto.group); tintAll(L, otto);
  const smokeA = smokePuffs(8, 0x77726c, 1), smokeB = smokePuffs(8, 0x77726c, 2); smokeA.scale.setScalar(1.6); smokeB.scale.setScalar(1.6); scene.add(smokeA, smokeB);
  const wreck = smokePuffs(12, 0x4a4542, 3); wreck.scale.setScalar(5); wreck.position.set(2.6, 0.5, -0.6); scene.add(wreck);
  const c = cam(36);
  const T_BROW = 27.68 - 26.8;
  return { scene, camera: c, update(t) {
    const blink = t > 0.55 && t < 0.68;
    otto.set({ expr: blink ? 'blink' : 'deadpan', soot: true, noBrows: true, sit: true, legL: [-1.25, 1.2], legR: [1.25, -1.2], armL: [-0.5, 0.3], armR: [0.5, -0.3], hatTilt: 0 });
    // smoke rises from where his eyebrows used to be (sitting head centre ~1.07 m, brows +0.1 m, eyes +/-0.09 m)
    const hb = V(-0.9, 1.07 + 0.12, 1.0 + 0.03);
    smokeA.position.copy(hb).add(V(-0.09, 0, 0.05)); smokeB.position.copy(hb).add(V(0.09, 0, 0.05));
    smokeA.update(t, 1.2); smokeB.update(t + 0.4, 1.2); wreck.update(t, 2.5);
    const push = easeInOut(range(t, T_BROW - 0.1, T_BROW + 0.5));
    place(c, [lerp(-0.5, -0.85, push), lerp(1.0, 1.15, push), lerp(4.6, 2.0, push)], [lerp(-0.6, -0.9, push), lerp(0.75, 1.1, push), 1.0]);
    otto.face(c);
    return out(L, { dof: { focus: lerp(2.9, 0.75, push), aperture: lerp(0.002, 0.012, push), maxblur: 0.01 } });
  } };
}

// ============ 8. The question: "So how does a mine that ignored him for eighty years suddenly go off?" (28.80 - 32.32) ============
function s8({ makeStage }) {
  const { scene, L } = stage(makeStage, 'DUSK');
  farm(scene, { clear: [[0, 0, 1.4]] });
  const crater = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshStandardMaterial({ color: 0x2e241c, roughness: 1 })); crater.rotation.x = -Math.PI / 2; crater.position.set(0, 0.006, 0); scene.add(crater);
  const rim = dirtMound(1.0, 5); rim.scale.set(1, 2.5, 1); scene.add(rim);
  const sm = smokePuffs(10, 0x5a5048, 6); sm.scale.setScalar(4); sm.position.set(0, 0.2, 0); scene.add(sm);
  const otto = human(OTTO); otto.group.position.set(0.3, 0, 1.4); scene.add(otto.group); tintAll(L, otto);
  const c = cam(36);
  return { scene, camera: c, update(t) {
    const look = t < 1.3 ? -1 : 0;
    otto.set({ expr: t < 1.3 ? 'worried' : 'confused', soot: true, noBrows: true, facing: t < 1.3 ? -0.5 : 0, look, tilt: t > 1.3 ? 0.1 : 0, armL: [-0.3, 0.3], armR: [lerp(0.2, 1.9, smooth(range(t, 1.5, 1.9))), lerp(-0.2, 1.5, smooth(range(t, 1.5, 1.9)))] });
    sm.update(t, 2.5);
    const k = easeInOut(range(t, 0, 3.4));
    place(c, [lerp(-1.4, 0.32, k), lerp(1.8, 1.3, k), lerp(4.8, 3.35, k)], [lerp(0.0, 0.3, k), lerp(0.7, 1.22, k), lerp(0.4, 1.4, k)]);
    otto.face(c);
    return out(L, { dof: { focus: c.position.distanceTo(V(0.3, 1.3, 1.4)), aperture: 0.004, maxblur: 0.01 } });
  } };
}

// ============ 9. Mechanism A: anti-tank mine ignores people, waits for a tank... or a tractor (32.32 - 39.04) ============
function s9({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SECTION');
  const sec = sectionField(scene);
  const otto = human(OTTO); otto.group.position.set(0, 0, -0.45); scene.add(otto.group); tintAll(L, otto);
  const tk = tank(); tk.position.set(0.2, 0, -1.2); tk.scale.setScalar(0.001); scene.add(tk);
  const tr = tractor(); tr.position.set(-1.05, 0, -0.9); tr.scale.setScalar(0.001); tr.bow.visible = false; scene.add(tr);
  const pop1 = comicText('TANK?', { color: '#c9d86a', size: 1.6 }); pop1.position.set(0.9, 2.6, -1.0); scene.add(pop1);
  const T_OTTO = 34.08 - 32.32, T_TANK = 36.24 - 32.32, T_TRAC = 37.68 - 32.32;
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const show = range(t, T_OTTO - 0.2, T_OTTO + 0.1);
    otto.group.visible = t > T_OTTO - 0.2 && t < T_TANK;
    const j = t - (T_OTTO + 0.9); const jump = j > 0 && j < 1.2 ? Math.abs(Math.sin(j / 0.6 * Math.PI)) * 0.35 : 0;
    otto.lift(jump); otto.set({ expr: jump > 0.05 ? 'happy' : 'smug', armL: [-2.2, -0.3], armR: [2.2, 0.3], legL: [-0.2, jump ? 0.6 : 0], legR: [0.2, jump ? -0.6 : 0], squashY: 1 + (jump > 0 ? 0.06 : 0) });
    const tankS = t < T_TANK ? 0 : t < T_TRAC ? easeOut(range(t, T_TANK, T_TANK + 0.25)) * (1 + 0.1 * Math.sin(range(t, T_TANK, T_TANK + 0.5) * Math.PI)) : 1 - easeIn(range(t, T_TRAC, T_TRAC + 0.18));
    tk.scale.setScalar(Math.max(0.001, tankS));
    const trS = t < T_TRAC ? 0 : easeOut(range(t, T_TRAC, T_TRAC + 0.25));
    tr.scale.setScalar(Math.max(0.001, trS));
    pop1.visible = false;
    const press = t > T_TANK ? smooth(range(t, T_TANK + 0.2, T_TANK + 0.6)) * (t < T_TRAC ? 1 : 1) : 0;
    sec.plate.position.y = -0.006 * press;
    // camera: split view, then widens for the tank
    const wide = easeInOut(range(t, T_TANK - 0.3, T_TANK + 0.3));
    const k = easeInOut(range(t, 0, T_OTTO));
    place(c, [lerp(lerp(0.5, 0.25, k), 0.6, wide), lerp(lerp(-0.2, 0.25, k), 0.5, wide), lerp(lerp(1.4, 3.0, k), 6.4, wide)], [lerp(0, 0.1, wide), lerp(lerp(-0.2, 0.3, k), 0.25, wide), -0.4]);
    otto.face(c);
    return out(L, { dof: { focus: c.position.distanceTo(V(0, 0, 0)), aperture: 0.002, maxblur: 0.006 } });
  } };
}

// ============ 10. "The explosive inside can stay deadly for decades." (39.04 - 41.76) ============
function s10({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SECTION');
  const sec = sectionField(scene);
  const core = mineCore(sec);
  const glow = glowSprite(0xff7a30, 0.4); glow.position.copy(core).add(V(0, 0, 0.03)); scene.add(glow);
  const rp = rippleOverlay(sec.charge);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    const on = smooth(range(t, 0.3, 1.0)), pulse = 0.5 + 0.5 * Math.sin(t * 5.5);
    sec.chargeM.emissiveIntensity = on * (0.3 + 0.4 * pulse);
    glow.material.opacity = on * (0.35 + 0.25 * pulse); glow.scale.setScalar(0.3 + 0.08 * pulse);
    const u = rp.material.uniforms; u.uCenter.value.set(0, 0, 0); u.uRadius.value = 0.02 + 0.08 * easeOut(range(t, 0.4, 2.4)); u.uAmp.value = 0.8 * on; u.uRings.value = 600; u.uSpot.value = 0.012; u.uSpotAmp.value = 0.8; u.uTime.value = t;
    const k = easeInOut(range(t, 0, 2.72));
    place(c, [lerp(0.15, 0.04, k), lerp(core.y + 0.08, core.y + 0.02, k), lerp(1.3, 0.55, k)], [0, core.y + 0.01, 0]);
    return out(L, { dof: { focus: c.position.distanceTo(core), aperture: 0.004, maxblur: 0.006 }, bloom: 0.7 });
  } };
}

// ============ 11. "Forget the movies": sepia, letterbox, CLICK, frozen hero (41.76 - 44.72) ============
function s11({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SEPIA');
  farm(scene, { clear: [[0.15, 0.1, 0.4]] });
  const otto = human(OTTO); otto.group.position.set(0, 0, 0); scene.add(otto.group); tintAll(L, otto);
  const m = landmine({ rust: 0.6, seed: 21 }); m.scale.setScalar(2.2); m.position.set(0.14, -0.02, 0.12); scene.add(m);
  const click = comicText('CLICK!', { size: 1.1 }); click.position.set(0.28, 1.24, 0.5); scene.add(click);
  const c = cam(36);
  const T_CLICK = 43.36 - 41.76;
  return { scene, camera: c, update(t) {
    const cl = t > T_CLICK ? easeOut(range(t, T_CLICK, T_CLICK + 0.15)) : 0;
    click.visible = t > T_CLICK; click.scale.set(0.5 * cl, 0.25 * cl, 1);
    const tremble = t > T_CLICK ? Math.sin(t * 40) * 0.006 : 0;
    otto.set({ expr: t > T_CLICK ? 'shock' : 'neutral', sweat: t > T_CLICK ? 1 + range(t, T_CLICK + 0.3, 2.9) : 0, legR: [0.1, 0], armL: [-0.6, 0.2], armR: [0.6, -0.2], lean: tremble, look: 1 });
    const k = easeInOut(range(t, 0, 2.96));
    const zoom = t > T_CLICK ? easeOut(range(t, T_CLICK, T_CLICK + 0.25)) : 0;   // dramatic snap zoom on the click
    place(c, [lerp(-0.8, -0.4, k), lerp(0.9, 1.0, k), lerp(4.0, 3.2, k) - zoom * 0.6], [0.2, lerp(0.8, 1.0, k) + zoom * 0.1, 0]);
    otto.face(c);
    return out(L, { dof: { focus: c.position.distanceTo(V(0, 1, 0)), aperture: 0.002, maxblur: 0.006 }, grade: { ...L.grade, bars: 0.11, flick: 0.8 } });
  } };
}

// ============ 12. Reality: the plate goes down and it fires — no waiting (44.72 - 47.04) ============
function s12({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SECTION');
  const sec = sectionField(scene);
  const tr = tractor(); tr.bow.visible = false; scene.add(tr);
  const core = mineCore(sec);
  const glow = glowSprite(0xff7a30, 0.3); glow.position.copy(core).add(V(0, 0, 0.03)); scene.add(glow);
  const detGlow = glowSprite(0xffe0a0, 0.1); detGlow.position.copy(sec.det.getWorldPosition(V(0, 0, 0))).add(V(0, 0, 0.03)); scene.add(detGlow);
  const bl = blast({ scale: 1.6, seed: 31, debris: 80 }); bl.position.set(0, 0, -0.1); scene.add(bl);
  const rp = rippleOverlay(sec.children[0]);
  const T_ROLL = 45.5 - 44.72, T_DOWN = 45.68 - 44.72, T_FIRE = 46.32 - 44.72;
  const c = cam(38);
  return { scene, camera: c, update(t) {
    const roll = easeOut(range(t, 0, T_ROLL));
    tr.position.set(lerp(-3.4, -1.05, roll), 0, -0.85); for (const w of [tr.rearL, tr.rearR, tr.frontL, tr.frontR]) w.rotation.z = -roll * 6;
    tr.visible = t < T_FIRE + 0.1;
    const press = smooth(range(t, T_DOWN, T_DOWN + 0.2));
    sec.plate.position.y = -0.008 * press; sec.striker.position.y = -0.006 * smooth(range(t, T_DOWN + 0.15, T_FIRE - 0.05));
    const it = t - T_FIRE, f = it > 0 ? Math.exp(-it * 4) : 0;
    sec.detM.emissiveIntensity = 3 * f; detGlow.material.opacity = f; sec.chargeM.emissiveIntensity = it > 0 ? 2.5 : 0;
    glow.material.opacity = it > 0 ? 0.9 * Math.exp(-it * 1.5) : 0;
    bl.update(it - 0.05);
    const u = rp.material.uniforms; u.uCenter.value.copy(sec.children[0].worldToLocal(core.clone()));
    u.uAmp.value = it > 0 ? Math.min(1, it * 6) : 0; u.uRadius.value = it > 0 ? 0.05 + easeOut(range(it, 0, 0.7)) * 0.8 : 0; u.uRings.value = 160; u.uSpot.value = 0.05; u.uSpotAmp.value = 1; u.uTime.value = t;
    const back = easeOut(range(it, 0, 0.6));
    const s = shake(t, it > 0 ? 9 * Math.exp(-it * 2) + 0.4 : 0.4, 4);
    place(c, [0.3 + s[0], 0.15 + 0.5 * back + s[1], 2.1 + 1.6 * back], [0, 0.1 + 0.4 * back, 0]);
    return out(L, { dof: { focus: c.position.distanceTo(core), aperture: 0.002, maxblur: 0.006 }, bloom: it > 0 ? 0.9 : 0.4, exposure: it > 0 ? 1 - 0.2 * Math.exp(-it * 2) : 1 });
  } };
}

// ============ 13. Deminers sweep the field; corroded mines (47.04 - 53.20) ============
function s13({ makeStage }) {
  const { scene, L } = stage(makeStage, 'COOL');
  const spots = [[-2.2, 0.8], [-1.0, -0.6], [0.4, 0.5], [1.6, -0.9], [2.8, 0.6], [-3.4, -0.9], [3.9, -0.4]];
  farm(scene, { clear: spots.map(([x, z]) => [x, z, 0.35]) });
  const mines = spots.map(([x, z], i) => { const m = landmine({ rust: 0.9, seed: 40 + i }); m.scale.setScalar(2.2); m.position.set(x, -0.03, z); scene.add(m); const d = dirtMound(0.25, 50 + i); d.position.set(x, 0, z); scene.add(d); const f = markerFlag(i); f.position.set(x + 0.3, 0, z - 0.1); f.scale.setScalar(1.5); scene.add(f); return m; });
  for (const [x, z, ry] of [[2.4, 2.0, -0.2], [-4.2, -1.4, 0.3]]) { const s = warningSign(); s.scale.setScalar(1.3); s.position.set(x, 0, z); s.rotation.y = ry; scene.add(s); }
  const dm = human(DEMINER); dm.group.position.set(-2.9, 0, 1.4); scene.add(dm.group); tintAll(L, dm);
  const dm2 = human(DEMINER); dm2.group.position.set(3.4, 0, -2.6); scene.add(dm2.group); tintAll(L, dm2);
  const hero = mines[2];
  const rp = rippleOverlay(hero.plateMesh);
  const T_INS = 49.92 - 47.04, T_STEP = 51.84 - 47.04;
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const sw = Math.sin(t * 2.4);
    dm.group.position.x = -2.9 + Math.min(t, T_INS) * 0.5;
    dm.set({ ...walk(t * 0.45, 1), expr: 'neutral', prop: 'detector', armR: [0.95 + 0.25 * sw, 0.15], detDir: 1, facing: 0.6 });
    dm2.set({ expr: 'neutral', prop: 'detector', armR: [0.8 - 0.2 * sw, 0.1], detDir: -1, facing: -0.5 });
    const u = rp.material.uniforms; const amp = t > T_INS ? smooth(range(t, T_INS + 0.3, T_INS + 0.8)) : 0; const big = smooth(range(t, T_STEP, T_STEP + 0.4));
    u.uCenter.value.set(0, 0.006, 0); u.uRadius.value = 0.01 + (0.04 + 0.03 * big) * easeOut(range(t, T_INS + 0.3, T_INS + 1.8)); u.uAmp.value = amp; u.uRings.value = 500; u.uSpot.value = 0.012; u.uSpotAmp.value = 1; u.uTime.value = t;
    hero.plate.position.y = 0.025 - 0.0015 * big * (0.5 + 0.5 * Math.sin(t * 22));
    let pos, look, dof;
    if (t < T_INS) { const k = easeInOut(range(t, 0, T_INS)); const dx = dm.group.position.x; pos = [dx + 1.4, lerp(2.4, 1.9, k), lerp(7.0, 6.2, k)]; look = [dx + 0.9, 0.6, 0.6]; dof = 5.4; }
    else { const k = easeInOut(range(t, T_INS, 6.16)); const a = lerp(-0.6, 0.1, k); pos = [0.4 + Math.sin(a) * 0.42, lerp(0.55, 0.42, k), 0.5 + Math.cos(a) * 0.42]; look = [0.4, 0.04, 0.5]; dof = 0.58; }
    place(c, pos, look); dm.face(c); dm2.face(c);
    return out(L, { dof: { focus: dof, aperture: t < T_INS ? 0.0015 : 0.02, maxblur: 0.01 }, bloom: 0.45 });
  } };
}

// ============ 14. Payoff at sunset: Otto stops at the new rope line, foot hovering, steps back (53.20 - end) ============
function s14({ makeStage }) {
  const { scene, L } = stage(makeStage, 'SUNSET');
  farm(scene, {});
  const sign = warningSign(); sign.scale.setScalar(1.3); sign.position.set(0.9, 0, -0.7); sign.rotation.y = -0.3; scene.add(sign);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 5, 8), new THREE.MeshStandardMaterial({ color: 0xe8d040 })); rope.rotation.x = Math.PI / 2; rope.position.set(0.3, 0.55, 0); scene.add(rope);
  for (const z of [-2.4, 2.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x8b6a48 })); p.position.set(0.3, 0.35, z); scene.add(p); }
  const otto = human(OTTO); otto.group.position.set(-3.5, 0, -0.32); scene.add(otto.group); tintAll(L, otto);
  const T_STOP = 55.2 - 53.2, T_HOVER = 55.8 - 53.2, T_BACK = 57.12 - 53.2;
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const walkT = Math.min(t, T_STOP);
    const x = -3.5 + walkT * 1.55 - (t > T_BACK ? easeOut(range(t, T_BACK, T_BACK + 0.4)) * 0.35 : 0);
    otto.group.position.x = x;
    if (t < T_STOP) otto.set({ ...walk(t * 0.82, 1), expr: 'neutral', prop: 'stick' });
    else {
      const hov = t < T_BACK ? smooth(range(t, T_HOVER - 0.3, T_HOVER)) : 1 - smooth(range(t, T_BACK, T_BACK + 0.3));
      otto.set({ facing: t > T_BACK ? 0 : 0.7, expr: t < T_HOVER ? 'neutral' : t < T_BACK ? 'worried' : 'deadpan', look: t < T_BACK ? 1 : 0, legR: [0.55 * hov, -0.5 * hov], legL: [-0.08, 0], prop: 'stick', sweat: t > T_HOVER + 0.4 && t < T_BACK ? 1 + range(t, T_HOVER + 0.4, T_BACK) : 0 });
    }
    const k = easeInOut(range(t, 0, 4.9));
    place(c, [lerp(x + 1.3, -0.3, smooth(range(t, T_STOP - 0.5, 4.9))), lerp(0.95, 1.2, k), lerp(4.6, 3.6, k)], [lerp(x + 0.2, -0.1, smooth(range(t, T_STOP - 0.5, 4.9))), lerp(0.75, 0.85, k), -0.2]);
    otto.face(c);
    return out(L, { dof: { focus: c.position.distanceTo(otto.group.position) , aperture: 0.002, maxblur: 0.007 }, bloom: 0.5 });
  } };
}

export const SHOTS = [
  { start: 0.0, end: 6.08, build: s1 },
  { start: 6.08, end: 12.0, build: s2 },
  { start: 12.0, end: 17.28, build: s3 },
  { start: 17.28, end: 20.72, build: s4 },
  { start: 20.72, end: 26.8, build: s5 },
  { start: 26.8, end: 28.8, build: s7 },
  { start: 28.8, end: 32.32, build: s8 },
  { start: 32.32, end: 39.04, build: s9 },
  { start: 39.04, end: 41.76, build: s10 },
  { start: 41.76, end: 44.72, build: s11 },
  { start: 44.72, end: 47.04, build: s12 },
  { start: 47.04, end: 53.2, build: s13 },
  { start: 53.2, end: DURATION + 1, build: s14 },
];
