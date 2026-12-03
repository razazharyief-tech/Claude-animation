// HQ demo (10 s): one continuous camera move along Otto's morning path — 2D cards in a toon-shaded, outlined 3D world.
import * as THREE from 'three';
import { glowSprite, rippleOverlay } from './props.js';
import { soilSection } from './mine.js';
import { human, cow, crow, OTTO, walk } from './chars2d.js';
import { meadow, barn, farmhouse, tree, fence, hills, light, clouds, sunGlow, comicText } from './world.js';
import { toonify } from './toon.js';
import { kf, lerp, smooth, easeOut, easeInOut, range, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS, DURATION as DUR } from './captions.js';

export const DURATION = DUR;
export const CAPTIONS = CAPS;
export const FADES = [];

function noteSprite(ch) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.font = '900 100px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#2b2026'; g.strokeText(ch, 64, 70); g.fillStyle = '#ffffff'; g.fillText(ch, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}

function shot({ makeStage }) {
  const scene = makeStage({ shadowSize: 12, sunDir: [-6, 4, -3] });
  const L = light(scene, 'DAWN');
  const key = scene.userData.key; key.position.set(-9, 5.5, -4); key.intensity = 2.6; key.color.set(0xffcf9a);
  scene.fog = new THREE.Fog(0xf3c9a0, 22, 95);

  // --- the cut-away field: soil block (cut face z = 0), old anti-tank mine under the path at x = 0 ---
  const depth = 0.1, ms = 2.2;
  const sec = soilSection({ w: 16, h: 3, d: 12, depth, rust: 0.85 });
  sec.children[0].material[2] = new THREE.MeshStandardMaterial({ color: 0x77a94a, roughness: 1 });
  sec.children[0].material[4].map.repeat.set(14, 3);
  sec.mine.scale.setScalar(ms); sec.mine.position.y = -depth - 0.06 * ms;
  scene.add(sec);
  const pathZ = -0.45;
  const back = meadow(scene, { pathZ, pathW: 0.75, area: 14, tufts: 3200, behind: true, flowers: 160, seed: 6 });
  const frontG = meadow(scene, { pathW: 0, area: 9, tufts: 900, front: true, seed: 8, clear: [[0, 1.2, 2.6], [-6, 3, 1.5]] });

  // --- farm set ---
  const house = farmhouse(); house.position.set(-9.5, 0, -5.5); house.rotation.y = 0.5; scene.add(house);
  const b = barn(); b.position.set(7.5, 0, -11); b.rotation.y = -0.4; scene.add(b);
  const fb = fence(9.5, { posts: 7 }); fb.position.set(-2.2, 0, -1.65); scene.add(fb);
  const ffront = new THREE.Group(); scene.add(ffront);
  for (const x of [-6.2, -4.4, -2.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), new THREE.MeshStandardMaterial({ color: 0x8b6a48 })); p.position.set(x, 0.575, 1.35); p.castShadow = true; ffront.add(p); }
  for (const [x, z, s] of [[-13, -4, 1.3], [-6, -9, 1.5], [3, -14, 1.6], [12, -6, 1.2], [-2, -20, 1.8]]) { const t = tree(Math.abs(x * 13 + z), s); t.position.set(x, 0, z); scene.add(t); }
  hills(scene, { z: -55 });
  toonify(scene, { px: 3.2, skip: o => o === scene.userData.sky || o.material?.isShadowMaterial || o.parent === back || o.parent === frontG || o === sec.children[0] });
  const fill = new THREE.DirectionalLight(0xffe2c4, 1.1); fill.position.set(2, 3, 8); scene.add(fill);   // front fill so the cut face and props read
  clouds(scene, { n: 10, y: [12, 24], z: [-80, -40] });
  sunGlow(scene, [-34, 9, -60], 0xffd9a0, 34);

  // --- cast: 2D cards ---
  const otto = human(OTTO); otto.group.position.set(-6.6, 0, pathZ); scene.add(otto.group);
  const cows = [cow(), cow()]; cows[0].group.position.set(-3.6, 0, -2.6); cows[1].group.position.set(-2.1, 0, -3.5); cows.forEach(c => scene.add(c.group));
  const crows = [crow({ size: 0.62 }), crow({ size: 0.56 })];
  crows[0].group.position.set(-1.35, 1.1, -1.65); crows[1].group.position.set(-0.6, 1.1, -1.65); crows.forEach(c => scene.add(c.group));
  const tint = [1.06, 0.97, 0.9]; [otto, ...cows, ...crows].forEach(c => c.tint(tint));
  const notes = ['♪', '♫', '♪', '♫'].map(ch => { const s = noteSprite(ch); s.scale.setScalar(0.22); scene.add(s); return s; });
  const caw = comicText('CAW!', { color: '#ffffff', size: 0.5 }); scene.add(caw);

  // --- the mine reveal ---
  sec.mine.updateMatrixWorld(true);
  const core = sec.charge.getWorldPosition(V(0, 0, 0));
  const glow = glowSprite(0xff5a30, 0.5); glow.position.copy(core).add(V(0, 0, 0.04)); scene.add(glow);
  const rp = rippleOverlay(sec.charge);

  const c = cam(38);
  const T = { crane: 1.6, cows: 4.24, crows: 5.52, sink: 6.8, over: 7.6, mine: 8.64 };
  const ox = t => -6.6 + 0.86 * t;
  return { scene, camera: c, update(t) {
    const x = ox(t); otto.group.position.x = x;
    // ---- Otto: walk + wave + whistle (expressions switch on the words) ----
    const wv = t > T.cows - 0.1 && t < T.crows - 0.15;
    const wh = t > T.crows && t < 9.6;
    const pose = { ...walk(t * 0.95, 1), expr: wv ? 'happy' : 'happy', prop: 'stick', lightX: -0.7 };
    if (wv) pose.armL = [-2.5 + Math.sin(t * 16) * 0.35, -0.2];
    if (wh) { pose.expr = 'neutral'; pose.mouth = 0.25; pose.facing = 0.5; }
    otto.set(pose);
    // cows: deadpan stare, one chews, heads follow Otto when he waves
    cows.forEach((cw, i) => cw.set({ facing: i ? -1 : 1, chew: t * (i ? 1.1 : 0.8), look: wv ? 1 : 0, expr: 'deadpan', lightX: -0.7 }));
    // crows turn to the whistle; one caws back
    crows.forEach((cr, i) => cr.set({ facing: t > T.crows + 0.2 + i * 0.15 ? -1 : 1, caw: i === 0 && t > 6.3 && t < 6.7 ? 1 : 0, flap: i === 0 && t > 6.3 && t < 6.8 ? Math.abs(Math.sin(t * 30)) : 0 }));
    caw.visible = t > 6.3 && t < 6.9; caw.position.set(-1.0, 1.75, -1.5); caw.scale.set(0.5 * easeOut(range(t, 6.3, 6.42)), 0.25 * easeOut(range(t, 6.3, 6.42)), 1);
    notes.forEach((n, i) => {
      const k = ((t - T.crows - i * 0.32) % 1.3 + 1.3) % 1.3; const on = wh && t > T.crows + i * 0.32;
      n.visible = on; n.position.set(x + 0.25 + k * 0.5, 1.45 + k * 0.6 + Math.sin(k * 8 + i) * 0.04, pathZ + 0.1); n.material.opacity = on ? Math.sin(Math.min(1, k / 1.3) * Math.PI) : 0;
    });
    // ---- mine: dormant, then the red pulse on "mine." ----
    const on = smooth(range(t, T.mine - 0.15, T.mine + 0.35)), pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
    sec.chargeM.emissiveIntensity = on * (0.35 + 0.4 * pulse); glow.material.opacity = on * (0.35 + 0.3 * pulse); glow.scale.setScalar(0.35 + 0.1 * pulse);
    const u = rp.material.uniforms; u.uCenter.value.set(0, 0, 0); u.uRadius.value = 0.02 + 0.09 * easeOut(range(t, T.mine, T.mine + 1.2)); u.uAmp.value = 0.85 * on; u.uRings.value = 600; u.uSpot.value = 0.012; u.uSpotAmp.value = 0.8; u.uTime.value = t;
    // ---- camera: crane down from the dawn sky -> side track -> cows -> crows -> sink to the split view ----
    const P = (tt) => {
      const xx = ox(tt);
      if (tt < T.crane) { const k = easeInOut(range(tt, 0, T.crane)); return [[lerp(xx - 1.2, xx + 1.4, k), lerp(3.4, 1.35, k), lerp(6.8, 4.3, k)], [xx + lerp(0.2, 0.6, k), lerp(1.6, 1.0, k), pathZ - 0.2]]; }
      if (tt < T.cows) return [[xx + 1.4, 1.3, lerp(4.3, 3.8, range(tt, T.crane, T.cows))], [xx + 0.6, 1.0, pathZ - 0.2]];
      if (tt < T.crows) { const k = easeInOut(range(tt, T.cows, T.cows + 0.6)); return [[xx + lerp(1.4, 1.9, k), lerp(1.3, 1.55, k), lerp(3.8, 4.5, k)], [xx + lerp(0.6, -0.2, k), lerp(1.0, 1.05, k), lerp(pathZ - 0.2, -1.8, k)]]; }
      if (tt < T.sink) { const k = easeInOut(range(tt, T.crows, T.crows + 0.6)); return [[xx + lerp(1.9, 1.3, k), lerp(1.55, 1.4, k), lerp(4.5, 3.2, k)], [lerp(xx - 0.2, -0.9, k), lerp(1.05, 1.2, k), lerp(-1.8, -1.4, k)]]; }
      const k = easeInOut(range(tt, T.sink, T.over)), h = easeInOut(range(tt, T.over, 10));
      return [[lerp(ox(T.sink) + 1.3, 0.22, k), lerp(1.4, 0.04, k), lerp(3.2, lerp(1.75, 1.35, h), k)], [lerp(-0.9, 0.05, k), lerp(1.2, lerp(-0.12, -0.2, h), k), lerp(-1.4, -0.15, k)]];
    };
    // light temporal smoothing between camera segments (blend nearby samples)
    const a = P(t), b2 = P(Math.max(0, t - 0.12)), c2 = P(Math.min(10, t + 0.12));
    const pos = a[0].map((v, i) => (v * 2 + b2[0][i] + c2[0][i]) / 4), look = a[1].map((v, i) => (v * 2 + b2[1][i] + c2[1][i]) / 4);
    const s = shake(t, 0.35);
    place(c, [pos[0] + s[0], pos[1] + s[1], pos[2]], look);
    frontG.visible = ffront.visible = c.position.y > 0.12;     // the near ground hides once the camera is at grass level -> the cut-away reads
    [otto, ...cows, ...crows].forEach(cd => cd.face(c));
    const focus = t < T.sink ? c.position.distanceTo(otto.group.position) : lerp(c.position.distanceTo(otto.group.position), c.position.distanceTo(core), range(t, T.over, T.mine));
    return { exposure: 1.02, dof: { focus, aperture: 0.0016, maxblur: 0.008 }, bloom: 0.55, grade: { sat: 1.08, tint: [1.03, 1.0, 0.96] } };
  } };
}

export const SHOTS = [{ start: 0, end: DURATION + 1, build: shot }];
