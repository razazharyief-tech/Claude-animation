import * as THREE from 'three';
import { makeHuman, standArmor } from './human.js';
import { glowSprite, sparks, rippleOverlay } from './props.js';
import { field, landmine, dirtMound, bootLeg, soilSection, blast, warningSign, markerFlag, flakes } from './mine.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

export const DURATION = 30.49;

// [start, text, end?]
export const CAPTIONS = [
  [0.00, 'If you stepped'], [0.56, 'on a landmine'], [1.44, 'that was buried'], [2.08, 'eighty years ago'],
  [3.36, 'would it still'], [3.92, 'explode?'], [4.88, 'Some people think'], [5.76, 'old mines just'],
  [7.04, 'rust into'], [7.68, 'harmless junk'], [8.72, 'But the explosive'], [9.68, 'inside can stay'],
  [10.56, 'deadly'], [11.04, 'for a lifetime'], [12.00, 'And in movies'], [12.96, 'you hear a click'],
  [13.76, 'and freeze'], [14.56, 'safe until you'], [15.28, 'lift your foot'], [16.08, 'In reality'],
  [16.96, 'most mines'], [17.84, 'go off'], [18.24, 'the instant'], [18.64, 'you step down'],
  [19.52, 'Your weight pushes'], [20.32, 'a pressure plate'], [21.12, 'the charge fires'], [22.40, 'and the blast'],
  [23.12, 'shoots straight up'], [24.08, 'Age can even'], [24.88, 'make the trigger'], [25.68, 'more sensitive'],
  [26.64, "That's why mines"], [27.60, 'from World War Two'], [28.72, 'are still'], [29.20, 'found today', 30.29],
];
// [fadeInStart, fullStart, fullEnd, fadeOutEnd] to black
export const FADES = [[8.5, 8.66, 8.76, 8.92]];

const toWorld = (obj, v) => obj.localToWorld(v.clone());
function surfaceHit(scene, target, from, to) {
  scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 10);
  const hits = rc.intersectObject(target, false);
  if (!hits.length) return { point: to.clone(), normal: from.clone().sub(to).normalize() };
  const n = hits[0].face.normal.clone().transformDirection(target.matrixWorld);
  return { point: hits[0].point, normal: n };
}
function idle(t, k = 1) { return Math.sin(t * 1.6) * 0.012 * k; }

// relaxed standing pose
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}

// ---------- shared ----------
const FOOT_Y = 0.075; // lifts the hiker so his soles sit on y=0
const TAU = Math.PI * 2;
// walk cycle; phase in cycles (1 cycle = left + right step)
function walkPose(h, ph, extra = {}) {
  const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
  h.setPose({
    lHip: [-0.42 * s, 0, 0.05], rHip: [0.42 * s, 0, -0.05],
    lKn: [0.12 + 0.55 * Math.max(0, c), 0, 0], rKn: [0.12 + 0.55 * Math.max(0, -c), 0, 0],
    lAn: [0.2 * s, 0, -0.05], rAn: [-0.2 * s, 0, 0.05],
    lSh: [0.38 * s, 0, 0.14], rSh: [-0.38 * s, 0, -0.14], lEl: [-0.35, 0, 0], rEl: [-0.35, 0, 0],
    spine: [0.05, 0.06 * s, 0], chest: [0.03, -0.08 * s, 0], neck: [0.02, 0, 0], head: [0.04, 0, 0],
    drop: -0.025 * Math.abs(s), ...extra,
  });
}
const STEP = 0.62;   // metres per half cycle
const CAD = 0.95;    // cycles per second
function hiker() { const h = makeHuman('hiker'); h.root.position.y = FOOT_Y; return h; }
function footWorld(h, side) { h.root.updateMatrixWorld(true); return h.j[side + 'Foot'].getWorldPosition(V(0, 0, 0)); }

// ============ SHOT 1: hiker walks across a quiet field, a rusty mine waits in the grass ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-3, 6, 3] });
  field(scene, { clear: [[0.4, 2.5, 0.22]] });
  const mine = landmine({ rust: 0.75 }); mine.position.set(0.4, -0.014, 2.5); scene.add(mine);
  const md = dirtMound(0.1); md.position.copy(mine.position).setY(0); scene.add(md);
  const h = hiker(); scene.add(h.root);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const ph = t * CAD;
      walkPose(h, ph);
      h.root.position.z = -1.6 + ph * 2 * STEP;
      h.setMouth(0);
      const k = easeInOut(range(t, 0, 2.2));
      const s = shake(t, 0.8);
      place(c, [lerp(0.45, 0.38, k) + s[0], lerp(0.17, 0.2, k) + s[1], lerp(3.3, 3.1, k)], [0.05, lerp(0.42, 0.48, k), 0]);
      return { dof: { focus: c.position.distanceTo(h.root.position), aperture: 0.0025, maxblur: 0.008 } };
    },
  };
}

// ============ SHOT 2: slow-motion boot coming down over the mine, stops just short ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 1, sunDir: [-2, 6, 3] });
  field(scene, { area: 2, tufts: 500, clear: [[0, 0, 0.16]], seed: 5 });
  const mine = landmine({ rust: 0.75 }); mine.position.set(0, -0.014, 0); scene.add(mine);
  const md = dirtMound(0.1); scene.add(md);
  const leg = bootLeg(); scene.add(leg);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const k = easeOut(range(t, 0, 2.6));
      leg.position.set(-0.01, lerp(0.42, 0.045, k), lerp(-0.2, -0.03, k));
      leg.rotation.set(lerp(-0.35, -0.04, k), 0.15, 0);
      const kk = easeInOut(range(t, 0, 2.8));
      const s = shake(t, 0.25);
      place(c, [lerp(0.34, 0.28, kk) + s[0] * 0.2, lerp(0.05, 0.06, kk) + s[1] * 0.2, lerp(0.42, 0.3, kk)], [0, lerp(0.1, 0.05, kk), 0]);
      return { dof: { focus: c.position.distanceTo(V(0, 0.03, 0)), aperture: 0.03, maxblur: 0.014 } };
    },
  };
}

// ============ SHOT 3: rusty mine close-up, flakes falling off ("harmless junk") ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 0.8, sunDir: [-3, 6, 2] });
  field(scene, { area: 1.5, tufts: 350, clear: [[0, 0, 0.17]], seed: 9 });
  const mine = landmine({ rust: 1, seed: 11 }); mine.position.set(0, -0.012, 0); scene.add(mine);
  const md = dirtMound(0.1, 8); scene.add(md);
  const fl = flakes(50, 6); mine.add(fl);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      fl.update(t * 1.1);
      const k = easeInOut(range(t, 0, 3.84));
      const a = lerp(0.9, 0.2, k), R = lerp(0.36, 0.28, k);
      place(c, [Math.sin(a) * R, lerp(0.2, 0.15, k), Math.cos(a) * R], [0, 0.015, 0]);
      return { dof: { focus: R * 1.05, aperture: 0.02, maxblur: 0.01 }, exposure: 0.95 };
    },
  };
}

// ============ SHOT 4: cut-away, the explosive inside still glowing with energy ============
function sectionScene(makeStage) {
  const scene = makeStage({ shadowSize: 1.2, sunDir: [-2, 6, 4] });
  scene.traverse(o => { if (o.material && o.material.isShadowMaterial) o.visible = false; });
  const sec = soilSection({ rust: 0.7 }); scene.add(sec);
  return { scene, sec };
}
function shot4({ makeStage }) {
  const { scene, sec } = sectionScene(makeStage);
  const glow = glowSprite(0xff7a30, 0.2); scene.add(glow);
  sec.mine.updateMatrixWorld(true);
  const core = sec.charge.getWorldPosition(V(0, 0, 0));
  glow.position.copy(core).add(V(0, 0, 0.02));
  const rp = rippleOverlay(sec.charge);
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      const on = smooth(range(t, 0.6, 1.4));
      const pulse = 0.5 + 0.5 * Math.sin(t * 5.5);
      sec.chargeM.emissiveIntensity = on * (0.25 + 0.35 * pulse);
      glow.material.opacity = on * (0.35 + 0.25 * pulse); glow.scale.setScalar(0.16 + 0.05 * pulse);
      const u = rp.material.uniforms;
      u.uCenter.value.set(0, 0, 0); u.uRadius.value = 0.02 + 0.06 * easeOut(range(t, 0.6, 2.6));
      u.uAmp.value = 0.8 * on; u.uRings.value = 700; u.uSpot.value = 0.012; u.uSpotAmp.value = 0.8; u.uTime.value = t;
      const k = easeInOut(range(t, 0, 3.28));
      const s = shake(t, 0.3);
      place(c, [lerp(0.12, 0.04, k) + s[0] * 0.3, lerp(0.02, -0.04, k) + s[1] * 0.3, lerp(0.95, 0.42, k)], [0, lerp(-0.05, -0.06, k), 0]);
      return { dof: { focus: c.position.distanceTo(core), aperture: 0.004, maxblur: 0.006 }, bloom: 0.7 };
    },
  };
}

// ============ SHOT 5: the movie version: click, freeze, sweat ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 6, 4] });
  const h = hiker(); scene.add(h.root);
  const pose = (t, fear) => {
    const tr = Math.sin(t * 31) * 0.012 * fear;
    h.setPose({
      ...STAND,
      rHip: [-0.22, 0, -0.07], rKn: [0.08, 0, 0], rAn: [0.14, 0, 0.07],
      lHip: [0.06, 0, 0.09], lKn: [0.06, 0, 0],
      lSh: [-0.1 - 0.25 * fear, 0, 0.35 + 0.25 * fear], rSh: [-0.1 - 0.25 * fear, 0, -0.35 - 0.25 * fear],
      lEl: [-0.4 - 0.5 * fear, 0, 0], rEl: [-0.4 - 0.5 * fear, 0, 0],
      spine: [0.08 * fear, 0, tr], chest: [0.05 * fear, 0, 0],
      neck: [0.35 * (1 - fear) + 0.15 * fear, 0, 0], head: [0.25 * (1 - fear) + 0.1 * fear + tr, tr * 0.5, 0], drop: -0.02 * fear,
    });
  };
  pose(0, 0);
  const fw = footWorld(h, 'r');
  // left foot defines the ground; put the mine under the right sole
  const lf = footWorld(h, 'l'); h.root.position.y += -(lf.y - 0.035) + 0.0;
  const fr = footWorld(h, 'r');
  field(scene, { area: 4, clear: [[fr.x, fr.z + 0.02, 0.15]], seed: 4 });
  const mine = landmine({ rust: 0.75 }); mine.position.set(fr.x, fr.y - 0.035 - 0.037, fr.z + 0.02); scene.add(mine);
  const md = dirtMound(0.1); md.position.set(mine.position.x, 0, mine.position.z); scene.add(md);
  const clickGlow = glowSprite(0xffffff, 0.08); clickGlow.position.set(mine.position.x + 0.07, mine.position.y + 0.03, mine.position.z + 0.08); scene.add(clickGlow);
  const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, transmission: 0.5, clearcoat: 1 }));
  sweat.scale.set(0.8, 1.2, 0.8); h.j.head.add(sweat);
  const c = cam(36);
  const TC = 1.44;
  return {
    scene, camera: c,
    update(t) {
      const fear = smooth(range(t, TC, TC + 0.35));
      pose(t, fear);
      h.setMouth(fear * (0.55 + 0.05 * Math.sin(t * 7)));
      const cg = t > TC ? Math.exp(-(t - TC) * 9) : 0;
      clickGlow.material.opacity = cg; clickGlow.scale.setScalar(0.04 + 0.1 * (1 - cg));
      const sw = range(t, 2.4, 4.0);
      sweat.visible = t > 2.4; sweat.position.set(0.075, 0.15 - sw * 0.1, 0.06);
      // camera: low on the boot, then crane up to the face after the click
      const up = easeInOut(range(t, TC + 0.15, TC + 1.3));
      const head = h.j.head.getWorldPosition(V(0, 0, 0));
      const s = shake(t, 0.6 + 2.5 * cg, 5);
      const pos = [lerp(fr.x + 0.32, 0.12, up) + s[0], lerp(0.12, head.y + 0.02, up) + s[1], lerp(fr.z + 0.55, 1.25 - 0.2 * range(t, 2.5, 4.1), up)];
      const look = [lerp(fr.x, 0, up), lerp(0.04, head.y - 0.06, up), lerp(fr.z, 0, up)];
      place(c, pos, look);
      return { dof: { focus: c.position.distanceTo(V(...look)), aperture: 0.01, maxblur: 0.01 } };
    },
  };
}

// ============ SHOT 6: reality: he steps down and it goes off instantly ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 5, sunDir: [-3, 6, 4] });
  const h = hiker(); h.root.rotation.y = Math.PI / 2; scene.add(h.root);   // walks along +x
  const TB = 2.92;
  // find where the right foot plants at TB
  const phAt = t => 0.25 + t * CAD * 0.8;
  const xAt = t => -2.0 + phAt(t) * 2 * STEP * 0.8;
  walkPose(h, phAt(TB)); h.root.position.x = xAt(TB);
  const fr = footWorld(h, 'r');
  field(scene, { area: 6, clear: [[fr.x + 0.06, fr.z, 0.15]], seed: 13 });
  const mine = landmine({ rust: 0.8 }); mine.position.set(fr.x + 0.06, -0.016, fr.z); scene.add(mine);
  const md = dirtMound(0.1); md.position.set(mine.position.x, 0, mine.position.z); scene.add(md);
  const bl = blast({ scale: 1.1, seed: 3 }); bl.position.set(mine.position.x, 0, mine.position.z); scene.add(bl);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const tt = Math.min(t, TB);
      walkPose(h, phAt(tt)); h.root.position.x = xAt(tt);
      h.root.visible = t < TB + 0.12;
      mine.visible = t < TB + 0.05;
      bl.update(t - TB);
      const it = t - TB;
      const s = shake(t, it > 0 ? 9 * Math.exp(-it * 2.5) + 0.7 : 0.7, 9);
      const k = easeInOut(range(t, 0, TB));
      place(c, [lerp(-0.3, 0.2, k) + s[0], 0.28 + s[1], 3.5], [lerp(-0.5, fr.x, k), lerp(0.7, 0.8, k), 0]);
      return { dof: { focus: 3.4, aperture: 0.002, maxblur: 0.006 }, bloom: it > 0 ? 0.9 : 0.35 };
    },
  };
}

// ============ SHOT 7: mechanism (cut-away): weight -> plate -> charge -> blast straight up ============
function shot7({ makeStage }) {
  const { scene, sec } = sectionScene(makeStage);
  const leg = bootLeg(); scene.add(leg);
  sec.mine.updateMatrixWorld(true);
  const core = sec.charge.getWorldPosition(V(0, 0, 0));
  const glow = glowSprite(0xff7a30, 0.2); glow.position.copy(core).add(V(0, 0, 0.02)); scene.add(glow);
  const detGlow = glowSprite(0xffe0a0, 0.05); detGlow.position.copy(sec.det.getWorldPosition(V(0, 0, 0))).add(V(0, 0, 0.02)); scene.add(detGlow);
  // the blast punching up through the soil: a rising column of fire sprites on the cut face
  const col = [];
  for (let i = 0; i < 8; i++) { const g = glowSprite(i % 2 ? 0xff6a1a : 0xffb050, 0.1); g.position.set(0, core.y, 0.03); scene.add(g); col.push(g); }
  const bl = blast({ scale: 0.55, seed: 21, debris: 60 }); bl.children[0].material.color.set(0xff6a1a); bl.children[1].material.color.set(0xffc080); bl.position.set(0, 0, -0.05); scene.add(bl);
  const rp = rippleOverlay(sec.children[0]);
  const T_PLATE = 0.88, T_FIRE = 1.76, T_BLAST = 3.2;
  const c = cam(34);
  return {
    scene, camera: c,
    update(t) {
      // boot lands on the surface above the mine
      const down = easeOut(range(t, 0.0, 0.8));
      const press = smooth(range(t, T_PLATE - 0.1, T_PLATE + 0.25));
      leg.position.set(-0.02, lerp(0.35, 0.0, down) - 0.008 * press, lerp(-0.12, -0.06, down));
      leg.rotation.set(lerp(-0.3, 0, down), 0, 0);
      leg.visible = t < T_BLAST + 0.1;
      sec.plate.position.y = -0.008 * press;
      sec.striker.position.y = -0.006 * smooth(range(t, T_FIRE - 0.3, T_FIRE - 0.05));
      const fire = t > T_FIRE ? 1 : 0;
      const df = t > T_FIRE ? Math.exp(-(t - T_FIRE) * 4) : 0;
      sec.detM.emissiveIntensity = 3 * df;
      detGlow.material.opacity = df; detGlow.scale.setScalar(0.03 + 0.08 * (1 - df) * fire);
      const heat = smooth(range(t, T_FIRE, T_BLAST));
      sec.chargeM.emissiveIntensity = fire * (0.3 + 2.2 * heat);
      glow.material.opacity = fire * (0.3 + 0.7 * heat); glow.scale.setScalar(0.1 + 0.25 * heat);
      const it = t - T_BLAST;
      col.forEach((g, i) => {
        const p = it > 0 ? easeOut(range(it, i * 0.03, 0.35 + i * 0.05)) : 0;
        g.position.y = lerp(core.y, 0.05 + i * 0.09, p);
        g.material.opacity = it > 0 ? Math.exp(-Math.max(0, it - 0.2) * 1.8) * 0.55 : 0;
        g.scale.setScalar(0.06 + 0.18 * p);
      });
      bl.update(it - 0.08);
      const u = rp.material.uniforms;
      const coreL = sec.children[0].worldToLocal(core.clone());
      u.uCenter.value.copy(coreL);
      u.uAmp.value = it > 0 ? Math.min(1, it * 6) * (1 - 0.5 * smooth(range(it, 0.5, 0.9))) : 0;
      u.uRadius.value = it > 0 ? 0.02 + easeOut(range(it, 0, 0.8)) * 0.4 : 0;
      u.uRings.value = 260; u.uSpot.value = 0.03; u.uSpotAmp.value = 1; u.uTime.value = t;
      // camera: framed on boot + mine, pulls back as the blast goes up
      const back = easeOut(range(it, 0, 0.8));
      const s = shake(t, it > 0 ? 6 * Math.exp(-it * 2) + 0.4 : 0.4 + 2 * df, 4);
      const k = easeInOut(range(t, 0, T_BLAST));
      place(c, [lerp(0.08, 0.02, k) + s[0] * 0.4, lerp(0.07, 0.04, k) + 0.12 * back + s[1] * 0.4, lerp(0.75, 0.62, k) + 0.55 * back], [0, lerp(0.02, -0.01, k) + 0.15 * back, 0]);
      return { dof: { focus: c.position.distanceTo(core), aperture: 0.003, maxblur: 0.006 }, bloom: 0.45 + 0.2 * heat, exposure: it > 0 ? 1 - 0.25 * Math.exp(-it * 2) : 1 };
    },
  };
}

// ============ SHOT 8: corroded trigger, red ripple = sensitivity ============
function shot8({ makeStage }) {
  const scene = makeStage({ shadowSize: 0.8, sunDir: [-3, 6, 2] });
  field(scene, { area: 1.5, tufts: 350, clear: [[0, 0, 0.17]], seed: 17 });
  const mine = landmine({ rust: 1, seed: 19 }); mine.position.set(0, -0.012, 0); scene.add(mine);
  const md = dirtMound(0.1, 3); scene.add(md);
  const rp = rippleOverlay(mine.plateMesh);
  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      const u = rp.material.uniforms;
      u.uCenter.value.set(0, 0.006, 0);
      u.uRadius.value = 0.01 + 0.05 * easeOut(range(t, 0.3, 1.6));
      u.uAmp.value = smooth(range(t, 0.3, 0.6)); u.uRings.value = 500; u.uSpot.value = 0.01; u.uSpotAmp.value = 1; u.uTime.value = t;
      mine.plate.position.y = 0.025 - 0.0015 * (0.5 + 0.5 * Math.sin(t * 18)) * smooth(range(t, 1.0, 1.4));
      const k = easeInOut(range(t, 0, 2.56));
      const a = lerp(-0.5, 0.1, k);
      place(c, [Math.sin(a) * 0.17, lerp(0.24, 0.2, k), Math.cos(a) * 0.17], [0, 0.02, 0]);
      return { dof: { focus: 0.25, aperture: 0.02, maxblur: 0.01 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 9: payoff: a marked minefield today, crane up ============
function shot9({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-3, 6, 3] });
  const spots = [[-0.6, 0.4], [0.35, -0.3], [0.9, 0.9], [-1.3, -0.8], [0.0, 1.6], [1.6, -0.2], [-0.4, -1.6]];
  field(scene, { area: 7, tufts: 1800, clear: spots.map(([x, z]) => [x, z, 0.16]), seed: 21 });
  spots.forEach(([x, z], i) => {
    const m = landmine({ rust: 0.7 + 0.3 * ((i * 37) % 10) / 10, seed: 30 + i }); m.position.set(x, -0.014, z); m.rotation.y = i; scene.add(m);
    const d = dirtMound(0.1, 40 + i); d.position.set(x, 0, z); scene.add(d);
    const f = markerFlag(i); f.position.set(x + 0.13, 0, z - 0.05); scene.add(f);
  });
  for (const [x, z, ry] of [[-0.2, 0.95, 0.1], [0.75, 0.3, -0.2], [-1.5, -0.2, 0.4]]) {
    const s = warningSign(); s.position.set(x, 0, z); s.rotation.y = ry; scene.add(s);
  }
  // a rope line along the front
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 6, 6), new THREE.MeshStandardMaterial({ color: 0xe8d040 }));
  rope.rotation.z = Math.PI / 2; rope.position.set(0, 0.45, 2.3); scene.add(rope);
  const c = cam(40);
  return {
    scene, camera: c,
    update(t) {
      const k = easeInOut(range(t, 0, 3.85));
      const s = shake(t, 0.5);
      place(c, [lerp(-0.4, -0.2, k) + s[0], lerp(0.55, 2.9, k) + s[1], lerp(3.6, 4.6, k)], [lerp(-0.3, 0.0, k), lerp(0.5, 0.0, k), lerp(1.4, 0.2, k)]);
      return { dof: { focus: lerp(2.3, 5, k), aperture: 0.0018, maxblur: 0.006 } };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 2.08, build: shot1 },
  { start: 2.08, end: 4.88, build: shot2 },
  { start: 4.88, end: 8.72, build: shot3 },
  { start: 8.72, end: 12.0, build: shot4 },
  { start: 12.0, end: 16.08, build: shot5 },
  { start: 16.08, end: 19.52, build: shot6 },
  { start: 19.52, end: 24.08, build: shot7 },
  { start: 24.08, end: 26.64, build: shot8 },
  { start: 26.64, end: DURATION + 1, build: shot9 },
];
