// "Putri Iklan v2" — a visual-only stage backdrop (16:9) for the song by Fajar Noor x Eka Gustiwana. No lyrics on screen.
// Cuts follow the song's lines (timed from the karaoke video) and its 124.6 bpm beat.
// Story: Abang dreams of a shampoo-ad princess... and keeps waking up to his cat, his Mak, his bolster and the rooster.
import * as THREE from 'three';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, place, shake } from './anim.js';
import { DURATION as DUR } from './captions.js';
import { followSun, P, A, BEAT, B0, bph, bpulse, bn, bounce, PH, pulse, whip, flick, DOF, orbit, pop, C, on, lie, face, headAt, show,
  shot, NIGHT, ROOMN, ROOMD, DREAM, BATH, STUDIO, MEADOW, MAMAK, ROOF, STREET, SPACE, DAWN } from './stage.js';
export { preload } from './stage.js';

export const DURATION = DUR;
export const CAPTIONS = [];
export const FADES = [[-2, -1, 0, 1.2], [DUR - 1.2, DUR - 0.3, DUR + 1, DUR + 2]];
const BOL = 0.72;                                                  // the bolster card is scaled to chibi size
const sleepPose = (t, o = {}) => ({ ph: PH(t), facing: 0, expr: 'sleep', armR: [-1.9, -0.9], armL: [1.6, 0.9], legL: [0.05, 0.1], legR: [-0.05, 0.05], ...o });
const snoreK = (t) => 0.5 + 0.5 * Math.sin((t - B0) / (BEAT * 4) * Math.PI * 2);
const jit = (t, a = 14) => Math.round(Math.sin(t * 97) * a);
function dance(t, style, k = 1, off = 0) {
  const tt = t + off * BEAT, b = bn(tt), p = bph(tt), alt = b % 2 ? 1 : -1, sw = Math.sin(p * Math.PI), bob = bounce(tt, 0.8 * k);
  if (style === 'disco') return { bob, armR: alt > 0 ? [2.7, -0.15] : [-0.55, -1.3], armL: alt > 0 ? [-0.5, 0.6] : [-0.45, 0.5], legL: [-0.2 * alt - 0.05, 0.05], legR: [0.12, 0], lean: 0.07 * alt, facing: 0.3 * alt };
  if (style === 'wave') return { bob, armR: [2.4 + 0.35 * Math.sin(tt * 6.52), -0.3], armL: [-2.4 + 0.35 * Math.sin(tt * 6.52), 0.3], lean: 0.1 * Math.sin(tt * 3.26), legL: [-0.1, 0], legR: [0.1, 0] };
  if (style === 'side') return { bob, dx: Math.round(alt * 46 * sw), armR: [0.9 + 0.6 * alt, -0.7], armL: [-0.9 + 0.6 * alt, 0.7], legL: [-0.28 * alt - 0.05, 0.1], legR: [0.28 * alt + 0.05, -0.1], lean: -0.09 * alt };
  if (style === 'clap') { const c = Math.exp(-p * 6); return { bob, armR: [lerp(0.6, -0.9, c), lerp(-0.4, -1.0, c)], armL: [lerp(-0.6, 0.9, c), lerp(0.4, 1.0, c)], legL: [-0.1, 0], legR: [0.1, 0], expr: 'joy' }; }
  if (style === 'point') return { bob, armR: alt > 0 ? [2.5, 0.2] : [1.2, 0.2], armL: alt > 0 ? [-1.2, -0.2] : [-2.5, -0.2], legL: [-0.15, 0], legR: [0.15, 0], lean: 0.12 * alt, prop: 'finger', facing: 0.4 * alt };
  if (style === 'robot') return { bob: bob * 0.4, armR: alt > 0 ? [1.6, -1.57] : [1.6, 1.57], armL: alt > 0 ? [-1.6, -1.57] : [-1.6, 1.57], legL: [-0.12, 0], legR: [0.12, 0], tilt: 0.12 * alt };
  return { bob };
}
const party = (S, t, at, k = 1) => S.party.forEach((l, i) => { l.intensity = k * (2 + 10 * bpulse(t + i * BEAT * 0.33, 5)); l.position.set(at.x + Math.cos(t * 1.5 + i * 2.1) * 2, at.y + 2.2, at.z + Math.sin(t * 1.5 + i * 2.1) * 2); });
const lasers = (S, t, at, k = 1) => S.lasers.forEach((m, i) => { m.visible = k > 0.01; m.position.set(at.x - 3 + i * 1.2, 0.2, at.z - 3); m.rotation.set(0.35 * Math.sin(t * 1.7 + i), 0, -0.7 + 0.25 * i + 0.4 * Math.sin(t * 2.2 + i * 1.3)); m.material.opacity = k * (0.35 + 0.5 * bpulse(t + i * 0.1, 4)); });
const Zs = (S) => S.zzs || (S.zzs = [0, 1, 2].map(() => { const z = P.comicText('Z', { size: 0.26, color: '#dfe8ff', color2: '#9ab0ff' }); S.scene.add(z); S.all.push(z); return z; }));
const floatZ = (S, t, at, op = 1) => Zs(S).forEach((z, i) => { const a = ((t * 0.4 + i / 3) % 1); z.visible = op > 0; z.position.set(at.x + a * 0.5, at.y + a * 0.9, at.z); z.scale.set(1.04 * (0.5 + a), 0.26 * (0.5 + a), 1); z.material.opacity = op * Math.sin(Math.PI * a); z.material.rotation = 0.3 * Math.sin(t * 2 + i); });

// ======================= INTRO (0 - 18) =======================
// the sleepy moon snores over the town; a shooting star
const s01 = shot(NIGHT, (S, c, lt, t) => {
  show(S, [S.moon, S.meteor, S.T.zz, ...S.starsBg, ...S.clouds]);
  S.moon.position.set(2, 17, -22); S.moon.material.rotation = 0.06 * Math.sin(t * 0.8); S.moon.userData.set({ mood: 'sleep', bubble: +(0.3 + 0.7 * snoreK(t + 2)).toFixed(2) });
  S.starsBg.forEach((s, i) => { s.material.opacity = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7); s.scale.setScalar(0.2 + 0.12 * Math.max(0, Math.sin(t * 3 + i))); });
  S.clouds.forEach((cl, i) => cl.position.set(-12 + i * 9 + t * 0.5, 15 + i * 1.3, -20 - i * 2));
  const mk = range(t, 3.4, 4.6); S.meteor.visible = mk > 0 && mk < 1; S.meteor.position.set(lerp(-11, 7, mk), lerp(22, 16.5, mk), -22); S.meteor.scale.setScalar(1.6 * Math.sin(Math.PI * mk));
  const zk = (t * 0.35) % 1; S.T.zz.visible = true; S.T.zz.position.set(5 + zk * 2, 19 + zk * 3, -22); S.T.zz.scale.set(3.2 * (0.6 + zk), 0.8 * (0.6 + zk), 1); S.T.zz.material.opacity = Math.sin(Math.PI * zk);
  const k = easeInOut(range(t, 0, 6.0));
  place(c, [0, lerp(1.6, 2.4, k), 4], [lerp(2.2, 0.8, k), lerp(17, 9.5, k), -20]);
  return { dof: DOF(25, 0.0006), bloom: 1.0, exposure: 0.92, grade: { sat: 1.1, tint: [0.92, 0.95, 1.12] }, fx: { vig: 0.5 } };
});
// in the bedroom: Abang snores hugging his bolster; Oyen the cat sleeps on his belly, riding every snore
const bedScene = (S, t, o = {}) => {
  on(S, 'abang', 'bol', 'cat');
  const sn = snoreK(t);
  lie(C('abang'), 0.2, 0.66, -0.22); C('abang').set(sleepPose(t, { mouth: 0.25 + sn * 0.55, drool: 0.5 + 0.3 * sn, ...o.abang }));
  lie(C('bol'), -0.05, 0.6, -0.55); C('bol').group.scale.setScalar(BOL); C('bol').set({ ph: PH(t), face: true, expr: 'closed', ...o.bol });
  const cg = C('cat'); cg.group.position.set(-0.1, 0.72 + sn * 0.06, -0.12); cg.group.scale.setScalar(0.45); cg.shadow.visible = false;
  cg.set({ ph: PH(t), pose: 'loaf', expr: 'sleep', facing: 1, squashY: +(1 - sn * 0.06).toFixed(3), ...o.cat });
  return sn;
};
const s02 = shot(ROOMN, (S, c, lt, t) => {
  show(S, []);
  bedScene(S, t);
  floatZ(S, t, V(-0.75, 0.95, -0.1));
  const k = easeInOut(range(t, 6, 12));
  const d = orbit(c, V(-0.2, 0.7, -0.25), lerp(-30, 10, k), lerp(3.4, 2.1, k), lerp(1.9, 1.2, k), { s: shake(t, 0.25) });
  face(c, 'abang', 'bol', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.55, exposure: 0.92, grade: { sat: 1.0, tint: [0.88, 0.92, 1.12] }, fx: { flash: whip(lt) * 0.4, flashCol: [0.6, 0.7, 1], vig: 0.5 } };
});
// close: every snore blows the cat's fur flat; Oyen opens one eye... vein
const s03 = shot(ROOMN, (S, c, lt, t) => {
  show(S, [...S.puff.sprites]);
  const awake = t > 14.0, mad = t > 15.6;
  const sn = bedScene(S, t, { cat: { expr: mad ? 'angry' : awake ? 'smug' : 'sleep', vein: mad, earUp: 1, squashX: +(1 + snoreK(t) * 0.08).toFixed(3) } });
  S.puff.update(t, () => V(-0.5, 0.66, -0.12), { on: sn > 0.6 ? 1 : 0, opacity: 0.3, rise: 0.1, drift: [0.7, 0.1, 0.1], grow: 2 });
  floatZ(S, t, V(-0.75, 0.95, -0.1));
  const k = easeInOut(range(t, 12, 18));
  const d = orbit(c, V(-0.4, 0.78, -0.15), lerp(-8, 8, k), lerp(1.4, 1.15, k), 0.95, { s: shake(t, 0.2) });
  face(c, 'abang', 'bol', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.012), bloom: 0.5, exposure: 0.95, grade: { sat: 1.0, tint: [0.9, 0.93, 1.1] }, fx: { flash: whip(lt) * 0.3, vig: 0.5, zoom: mad ? pulse(t, 15.6, 0.3) * 0.6 : 0, zoomC: [0.5, 0.5] } };
});
// VERSE: the snot bubble breathes with the snores; the cat's eyes follow it, tail swishing
const nose = V(-0.53, 0.68, -0.15);
const s04 = shot(ROOMN, (S, c, lt, t) => {
  show(S, [S.bubble]);
  const sn = snoreK(t);
  bedScene(S, t, { cat: { expr: 'open', look: Math.round(Math.sin(t * 1.6) * 10) / 10, tailSpeed: 10, earUp: 1, pose: 'sit' }, abang: { mouth: 0 } });
  C('cat').group.position.set(0.05, 0.66, -0.1);
  S.bubble.visible = true; S.bubble.position.copy(nose).add(V(0.03, 0.04 + sn * 0.05, 0.08)); S.bubble.scale.setScalar(0.05 + sn * 0.09);
  const k = easeInOut(range(t, 18, 22.8));
  const d = orbit(c, V(-0.35, 0.8, -0.1), lerp(18, 6, k), lerp(1.5, 1.25, k), 0.98, { s: shake(t, 0.2) });
  face(c, 'abang', 'bol', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.01), bloom: 0.55, exposure: 0.97, grade: { sat: 1.05, tint: [0.9, 0.93, 1.1] }, fx: { flash: whip(lt) * 0.3, vig: 0.45 } };
});
// he smiles in his sleep (dreaming of her), the bubble balloons... the cat wiggles and POUNCES — POP into the dream
const s05 = shot(ROOMN, (S, c, lt, t) => {
  show(S, [S.bubble, S.T.pop, ...S.hearts.sprites, ...S.tw.sprites]);
  const sn = snoreK(t), grow = easeIn(range(t, 25.6, 29.6)), jump = t > 29.5, popped = t >= 29.85;
  bedScene(S, t, { abang: { expr: 'bliss', blush: 1, mouth: 0, drool: 0.9 }, cat: { pose: jump ? 'pounce' : 'sit', expr: jump ? 'shock' : 'open', look: -0.6, tailSpeed: 14, earUp: 1, lean: jump ? 0 : Math.round(Math.sin(t * 30) * 4) / 100 } });
  const cj = range(t, 29.5, 29.9); C('cat').group.position.set(lerp(-0.02, -0.4, cj), 0.66 + Math.sin(cj * Math.PI) * 0.3, -0.05);
  S.bubble.visible = !popped; S.bubble.position.copy(nose).add(V(0.05 + grow * 0.25, 0.05 + grow * 0.4, 0.1)); S.bubble.scale.setScalar(0.06 + sn * 0.08 + grow * 0.9);
  S.hearts.float(V(-0.4, 0.9, -0.15), t, { w: 0.6, h: 1.0, d: 0.3, size: 0.07, speed: 0.35, op: popped ? 0 : 1 });
  if (popped) S.tw.burst(nose.clone().add(V(0.3, 0.45, 0.1)), t - 29.85, { spread: 1.2, size: 0.12, life: 0.6 }); else S.tw.hide();
  pop(S.T.pop, t, 29.85, nose.clone().add(V(0.3, 0.75, 0.3)), { dur: 0.6, size: 0.3 });
  const k = easeInOut(range(t, 22.8, 29.8));
  const d = orbit(c, V(-0.35, 0.8 + grow * 0.25, -0.1), lerp(-10, 4, k), lerp(1.4, 1.2, k) + grow * 0.5, 0.98 + grow * 0.25, { s: shake(t, 0.2 + (popped ? 2 : 0)) });
  face(c, 'abang', 'bol', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.012), bloom: 0.55 + grow * 0.4, exposure: 0.97, grade: { sat: 1.05, tint: [0.92, 0.93, 1.1] }, fx: { love: 0.5 * range(t, 23, 24.5) * (popped ? 0 : 1), flash: popped ? easeIn(range(t, 29.9, 30.4)) : 0, flashCol: [1, 0.9, 0.97], wave: popped ? range(t, 29.9, 30.4) * 2 : 0, ca: grow * 0.004, vig: 0.45 } };
});
// the bed flies through candy clouds; sleep mask on; counting sheep leap over him — the third one crashes
const s06 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.bed, S.T.boing, ...S.clouds, ...S.pink.sprites]);
  const y = 3 + Math.sin(t * 1.2) * 0.25;
  S.bed.position.set(0, y, 0); S.bed.rotation.set(0.04 * Math.sin(t * 1.5), 0, 0.04 * Math.sin(t * 1.1));
  on(S, 'abang', 'bol', 'sheep0', 'sheep1', 'sheep2');
  lie(C('abang'), 0.2, y + 0.66, 0.08); C('abang').set(sleepPose(t, { expr: 'bliss', mask: 'sleep', blush: 0.8 }));
  lie(C('bol'), -0.05, y + 0.6, -0.25); C('bol').group.scale.setScalar(BOL); C('bol').set({ ph: PH(t), face: true, expr: 'closed' });
  ['sheep0', 'sheep1', 'sheep2'].forEach((k, i) => {
    const t0 = 31.0 + i * 2.2, a = range(t, t0, t0 + 1.6), crash = i === 2 && t > t0 + 0.75, sc = C(k);
    sc.group.visible = a > 0 && a < 1 || (crash && t < t0 + 2.4); sc.group.scale.setScalar(0.75); sc.shadow.visible = false;
    if (!crash) { sc.group.position.set(lerp(-2.2, 2.2, a), y + 0.35 + Math.sin(a * Math.PI) * 1.0, 0.1); sc.set({ ph: PH(t), jump: 1, facing: 1, expr: 'happy' }); }
    else { const b = range(t, t0 + 0.75, t0 + 2.4); sc.group.position.set(lerp(-0.05, -2.5, b), y + 0.9 + Math.sin(b * Math.PI) * 1.2 - b * 2, 0.1); sc.group.rotation.z = b * 8; sc.set({ ph: PH(t), jump: 1, facing: 1, expr: 'dizzy' }); }
  });
  pop(S.T.boing, t, 36.0, V(-0.2, y + 1.9, 0), { dur: 0.9, size: 0.32 });
  S.clouds.forEach((cl, i) => cl.position.set(((i * 2.3 - t * 1.6) % 22 + 22) % 22 - 11, i % 2 ? y - 2.2 - (i % 3) * 0.4 : y + 2.6 + (i % 3) * 0.6, -6.5 - (i % 3) * 2.0));
  S.pink.float(V(0, y - 0.5, 0), t, { w: 5, h: 3, d: 3, size: 0.07, speed: 0.2 });
  const k = range(t, 30.4, 38.2);
  const d = orbit(c, V(0, y + 0.75, 0), lerp(-25, 20, easeInOut(k)), lerp(2.8, 2.4, k), y + lerp(0.9, 1.5, k), { s: shake(t, 0.3 + (t > 36 && t < 36.4 ? 3 : 0)) });
  face(c, 'abang', 'bol', 'sheep0', 'sheep1', 'sheep2'); followSun(S.scene, V(0, y, 0));
  return { dof: DOF(d, 0.003), bloom: 0.8, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.94, 1.08] }, fx: { flash: (1 - range(t, 30.4, 31.0)) * 0.9, flashCol: [1, 0.9, 0.97], wave: (1 - range(t, 30.4, 31.2)) * 1.5, vig: 0.35 } };
});
// he sits up, pushes up the sleep mask, sniffs a sparkle... turns
const s07 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.bed, ...S.clouds, ...S.pink.sprites, ...S.tw.sprites]);
  S.bed.position.set(0, 0, 0); S.bed.rotation.set(0, 0, 0);
  on(S, 'abang'); const ab = C('abang'); ab.group.position.set(0.15, 0.22, 0.1);
  const up = t > 39.3, sniff = t > 40.0 && t < 41.3, turn = t > 41.3;
  ab.set({ ph: PH(t), sit: 100, legL: [1.45, -1.45], legR: [1.5, -1.5], mask: up ? null : 'sleep', expr: turn ? 'shock' : sniff ? 'blink' : up ? 'neutral' : 'sleep', facing: turn ? -0.6 : 0, armR: !up && t > 38.8 ? [-2.3, -1.2] : [0.3, -0.3], armL: [-0.3, 0.3], tilt: sniff ? Math.sin(t * 20) * 0.05 : 0, headDy: sniff ? -10 : 0, fx: turn ? ['exclaim'] : sniff ? ['sparkle'] : [] });
  S.tw.float(V(-0.8, 0.6, 0), t, { w: 1.4, h: 1.2, d: 0.5, size: 0.06, speed: 0.4, op: sniff || turn ? 1 : 0 });
  S.clouds.forEach((cl, i) => cl.position.set(-9 + i * 1.6, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  const k = easeInOut(range(t, 38.2, 42.2));
  const d = orbit(c, V(0.1, 0.95, 0.1), lerp(10, -5, k), lerp(2.0, 1.5, k), 1.05, { s: shake(t, 0.2) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.75, exposure: 1.05, grade: { sat: 1.15, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt) * 0.5, zoom: turn ? pulse(t, 41.3, 0.3) * 0.7 : 0, focus: turn ? 0.6 : 0 } };
});
// the reveal: clouds part, god rays, she twirls into being... his jaw hits the floor, hearts for eyes
const s08 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.rays.group, S.halo, ...S.clouds, ...S.petals.sprites, ...S.tw.sprites, ...S.hearts.sprites]);
  on(S, 'abang', 'putri');
  const ap = easeOut(range(t, 42.3, 43.1)), love = t > 43.3;
  const pu = C('putri'); pu.group.position.set(-0.9, 0, -1.0); pu.group.scale.setScalar(0.001 + ap); pu.mesh.rotation.z = (1 - ap) * 1.2;
  pu.set({ ph: PH(t), facing: 0.35, expr: 'happy', wind: 0.7, windDir: 1, armR: [2.5, -0.5], armL: [-0.5, 0.4], bgSparkle: 1 });
  const ab = C('abang'); ab.group.position.set(0.55, 0, 0.45);
  ab.set({ ph: PH(t), facing: -0.6, expr: love ? 'love' : 'shock', jaw: love ? +easeOut(range(t, 43.3, 43.7)).toFixed(2) : 0, fx: love ? ['hearts'] : ['shock'], armL: [-0.4, 0.3], armR: [0.4, -0.3], heartAhoge: love });
  S.rays.group.position.set(-0.9, 5, -1.3); S.rays.update(t, 0.3 + ap * 0.8); S.halo.position.set(-0.9, 0.9, -1.3); S.halo.scale.setScalar(2.6 * ap + 0.001); S.halo.material.opacity = ap * 0.7;
  if (ap > 0) S.tw.burst(V(-0.9, 0.8, -1.0), t - 42.3, { spread: 1.4, size: 0.12, life: 1.2 }); else S.tw.hide();
  S.petals.swirl(V(-0.9, 0, -1.0), t, { r: 0.9, h: 2.0, size: 0.06, op: ap });
  S.hearts.float(V(0.55, 0.6, 0.45), t, { w: 0.6, h: 1.2, d: 0.3, size: 0.07, speed: 0.4, op: love ? 1 : 0 });
  S.clouds.forEach((cl, i) => cl.position.set(-9 + i * 1.6 + (i % 2 ? -1 : 1) * ap * 1.5, 3.2 + (i % 3) * 0.8, -8 - (i % 2) * 3));
  const k = easeInOut(range(t, 42.2, 45.8));
  const d = orbit(c, V(lerp(0.4, -0.3, k), 0.85, lerp(0.3, -0.3, k)), lerp(30, 12, k), lerp(2.2, 2.9, k), 0.95, { s: shake(t, 0.25) });
  face(c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.8 + ap * 0.3, exposure: 1.05, grade: { sat: 1.18, tint: [1.08, 0.94, 1.06] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 42.3, 0.25) * 0.5, love: love ? 0.8 : 0, zoom: pulse(t, 43.3, 0.3) * 0.8, zoomC: [0.62, 0.5] } };
});
// slow-motion walk, hair flowing... pull back: the rooster directs with a megaphone, Oyen throws petals, the crew's giant fan
const s09 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.fan.group, S.rays.group, ...S.clouds, ...S.petals.sprites, ...S.tw.sprites]);
  on(S, 'putri', 'rooster', 'cat');
  const k = range(t, 45.8, 50.8), pu = C('putri');
  pu.group.position.set(0, 0, lerp(-1.0, 0.4, k));
  const wph = t * 0.42, s = Math.sin(wph * Math.PI * 2);
  pu.set({ ph: PH(t), facing: 0.15, expr: t > 48.2 && t < 48.8 ? 'bliss' : 'happy', wind: 1, windDir: 1, legL: [0.2 * s, 0], legR: [-0.2 * s, 0], armL: [-0.3 - 0.2 * s, 0.3], armR: [0.6, -1.4], bob: Math.round(-8 * Math.abs(Math.cos(wph * Math.PI * 2))), bgSparkle: 0.6 });
  S.fan.group.position.set(-1.7, 0, 0.2); S.fan.group.rotation.y = Math.PI / 2 - 0.25; S.fan.spin(t * 40, 40);
  const ro = C('rooster'); ro.group.position.set(1.4, 0, 0.6); ro.group.scale.setScalar(0.8); ro.set({ ph: PH(t), hat: 'beret', prop: 'megaphone', facing: -1, crow: Math.round(bpulse(t, 4)) ? 0.4 : 0, bob: bounce(t, 0.4) });
  const ct = C('cat'); ct.group.position.set(-1.1, 0, 0.9); ct.group.scale.setScalar(0.6); ct.set({ ph: PH(t), pose: 'stand', expr: 'happy', prop: 'basket', arms: [0.3 + 0.8 * Math.max(0, Math.sin(t * 6)), -1.0], facing: 1, bob: bounce(t, 0.5) });
  S.rays.group.position.set(0.5, 5, -4); S.rays.update(t, 1);
  S.clouds.forEach((cl, i) => cl.position.set(-9 + i * 1.6, 3.5 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.petals.float(V(-0.6, 0.2, 0.3), t, { w: 3, h: 2.2, d: 1.5, size: 0.06, speed: 0.35 });
  S.tw.along([0, 1, 2, 3, 4, 5].map(i => headAt('putri', 0.95).add(V(0.25 + i * 0.12, -0.1 - i * 0.06, 0.05))), t, { size: 0.1 });
  const pull = easeInOut(range(t, 47.9, 49.6));
  const d = orbit(c, V(lerp(0.05, -0.1, pull), lerp(0.95, 0.75, pull), pu.group.position.z), lerp(6, -4, k), lerp(1.7, 4.4, pull), lerp(0.75, 1.3, pull), { lookDy: 0.1 });
  face(c, 'putri', 'rooster', 'cat'); followSun(S.scene, pu.group.position);
  return { dof: DOF(d, lerp(0.008, 0.003, pull)), bloom: 0.9, exposure: 1.1, grade: { sat: 1.2, tint: [1.08, 0.95, 1.05] }, fx: { flash: whip(lt) * 0.6, flashCol: [1, 0.9, 0.95], love: 0.5 * (1 - pull), vig: 0.3 } };
});
// close two-shot: he puckers — the lips stretch and stretch — she leans in... record scratch, freeze, the dream CRACKS
const s10 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.halo, S.T.scratch, ...S.clouds, ...S.hearts.sprites, ...S.pink.sprites]);
  on(S, 'abang', 'putri');
  const frz = t > 54.4, tt = frz ? 54.4 : t, lean = easeInOut(range(tt, 52.4, 54.2));
  C('abang').group.position.set(-0.42, 0, 0); C('putri').group.position.set(0.45, 0, 0);
  C('abang').set({ ph: PH(tt), facing: 0.8, expr: 'kiss', kiss: +easeOut(range(tt, 51.0, 53.8)).toFixed(2), blush: 1, lean: 0.06 * lean, armL: [-0.6, -0.3], armR: [-0.9, -0.6], heartAhoge: true });
  C('putri').set({ ph: PH(tt), facing: -0.8, expr: tt > 52.6 ? 'kiss' : 'happy', kiss: tt > 52.6 ? 0.2 : 0, wind: 0.5, windDir: -1, lean: -0.05 * lean, armL: [0.3, -0.2], armR: [-0.5, -0.8] });
  S.halo.position.set(0.45, 1.2, -0.6); S.halo.scale.setScalar(2.0); S.halo.material.opacity = 0.6;
  S.hearts.float(V(0, 0.6, 0), frz ? 54.4 : t, { w: 1.4, h: 1.4, d: 0.5, size: 0.07, speed: 0.3 });
  S.clouds.forEach((cl, i) => cl.position.set(-9 + i * 1.6, 3.2 + (i % 3) * 0.8, -9 - (i % 2) * 3));
  S.pink.float(V(0, 0, 0), frz ? 54.4 : t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  pop(S.T.scratch, t, 54.45, V(0, 1.55, 0.3), { dur: 0.9, size: 0.3 });
  const k = easeInOut(range(tt, 50.8, 54.4));
  const d = orbit(c, V(0, 0.92, 0), lerp(-4, 4, k), lerp(2.0, 1.15, k), 0.98, { s: shake(t, frz ? 0 : 0.2) });
  face(c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  const cr = range(t, 55.0, 55.7);
  return { dof: DOF(d, 0.006), bloom: 0.8, exposure: 1.05 + cr * 0.4, grade: { sat: frz ? 0.25 : 1.15, tint: frz ? [1.05, 1.0, 0.92] : [1.06, 0.94, 1.06] }, fx: { love: frz ? 0 : 0.9, glitch: flick(t, 54.4, 0.15) * 0.9, focus: frz ? 0.7 : 0, crack: cr > 0 ? 0.4 + cr * 0.8 : 0, crackC: [0.5, 0.45], flash: easeIn(range(t, 55.55, 55.8)), vig: 0.3 } };
});
// ...morning. He is kissing the CAT. Oyen puffs up — MEOWW!! — and SCRATCH
const s11 = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.rays.group, S.T.meow]);
  on(S, 'abang', 'bol', 'cat');
  const open = t > 56.5, clawed = t > 57.15;
  lie(C('abang'), 0.2, 0.66, -0.22); C('abang').set(sleepPose(t, { expr: clawed ? 'tiny' : open ? 'shock' : 'kiss', kiss: open ? 0 : 0.55, blush: open ? 0 : 1, scratch: clawed ? 1 : 0, fx: clawed ? ['sweat'] : [], facing: 0.9 }));
  lie(C('bol'), -0.05, 0.6, -0.55); C('bol').group.scale.setScalar(BOL); C('bol').set({ ph: PH(t), face: true, expr: 'closed' });
  const ct = C('cat'); ct.group.position.set(-0.5, 0.66, -0.45); ct.group.scale.setScalar(0.62); ct.shadow.visible = false;
  ct.set({ ph: PH(t), pose: t > 56.2 ? 'puff' : 'sit', expr: t > 56.2 ? (t > 57.0 ? 'angry' : 'shock') : 'shock', facing: -1, vein: t > 56.9, claw: t > 57.0 ? +range(t, 57.0, 57.15).toFixed(2) : 0, arms: [0.4, -0.4] });
  pop(S.T.meow, t, 56.5, V(-0.1, 1.55, -0.2), { dur: 1.0, size: 0.32 });
  S.rays.group.position.set(2.2, 3.4, -1.6); S.rays.group.rotation.z = 0.5; S.rays.update(t, 1);
  const k = easeInOut(range(t, 55.8, 58.4)), pb = easeOut(range(t, 56.0, 56.6));
  const d = orbit(c, V(-0.5, 0.9, -0.2), lerp(4, -6, k), lerp(0.7, 1.1, pb), lerp(0.95, 1.05, pb), { s: shake(t, t > 56.5 ? 1.5 : 0.2) });
  face(c, 'abang', 'bol', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.6, exposure: 1.05, grade: { sat: 1.1, tint: [1.06, 1.0, 0.92] }, fx: { flash: (1 - range(t, 55.8, 56.1)), flashCol: [1, 1, 1], scratch: t > 57.0 ? range(t, 57.0, 57.2) * (1 - range(t, 58.0, 58.4)) : 0, impact: flick(t, 57.05, 0.07), zoom: pulse(t, 56.5, 0.3) * 0.8 } };
});
// MAK bursts in banging the pot — KLANG KLANG — he is launched to the ceiling (the cat too)
const s12 = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.ceil, S.T.klang, S.T.aaa]);
  on(S, 'mak', 'abang', 'cat');
  const bang = Math.exp(-bph(t) * 6), launch = range(t, 59.6, 59.95), stuck = t > 59.95;
  const mk = C('mak'); mk.group.position.set(0.95, 0, 0.35);
  mk.set({ ph: PH(t), facing: -0.5, expr: 'angry', mouth: 0.9, fx: ['vein', 'steam'], prop: 'ladle', propL: 'pot', armR: [lerp(2.7, 1.9, bang), 0.2], ladleA: lerp(-2.7, -1.9, bang), armL: [-1.2, -0.5], potA: 0.25, bob: bounce(t, 0.3), lookY: stuck ? -1 : 0 });
  pop(S.T.klang, t, 58.5, V(1.1, 1.75, 0.5), { dur: 1.2, size: 0.3 });
  const ab = C('abang'), ct = C('cat');
  if (!stuck) { lie(ab, 0.2, lerp(0.66, 2.0, easeIn(launch)), -0.22); ab.set(sleepPose(t, { expr: launch > 0 ? 'tiny' : 'sleep', scratch: 1, fx: launch > 0 ? ['shock'] : [] })); }
  else { ab.group.position.set(-0.1, 2.58, -0.1); ab.mesh.rotation.z = Math.PI; ab.shadow.visible = false; ab.set({ ph: PH(t), expr: 'tiny', scratch: 1, armL: [-2.2, 0.3], armR: [2.2, -0.3], legL: [-0.6, 0.2], legR: [0.6, -0.2], fx: ['sweat'], mouth: 0.6 }); }
  ct.group.scale.setScalar(0.55); ct.shadow.visible = false;
  if (!stuck) { ct.group.position.set(-0.55, lerp(0.6, 2.0, easeIn(launch)), 0); ct.set({ ph: PH(t), pose: 'puff', expr: 'shock' }); }
  else { ct.group.position.set(0.55, 2.58, -0.1); ct.mesh.rotation.z = Math.PI; ct.set({ ph: PH(t), pose: 'puff', expr: 'shock' }); }
  pop(S.T.aaa, t, 59.65, V(0.9, 2.0, 0.2), { dur: 1.0, size: 0.32 });
  const up = easeInOut(range(t, 59.65, 60.3));
  const d = stuck || launch > 0.3 ? orbit(c, V(0.2, lerp(1.0, 1.9, up), 0), lerp(-15, -5, up), lerp(2.4, 2.6, up), lerp(1.2, 0.9, up), { lookDy: 0, s: shake(t, 1.0) })
    : orbit(c, V(0.8, 0.85, 0.35), lerp(-25, -15, range(t, 58.4, 59.6)), 1.6, 1.0, { s: shake(t, 0.5 + bang * 2.5) });
  face(c, 'mak'); if (stuck) { ab.face(c); ct.face(c); } else face(c, 'abang', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.55, exposure: 1.05, grade: { sat: 1.12, tint: [1.06, 1.0, 0.92] }, fx: { flash: whip(lt) * 0.5, zoom: bang * 0.5 * (t < 59.6 ? 1 : 0) + pulse(t, 59.6, 0.3) * 0.8, focus: t < 59.6 ? 0.5 * bang : 0.4, ca: bang * 0.004 } };
});
// sunrise: the sun, in sunglasses, rises and winks — TING
const s13 = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.T.ting]);
  const k = easeOut(range(t, 62.2, 64.0));
  S.sun.position.set(-2.5, lerp(-1.5, 4.0, k), -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: t > 63.6 && t < 64.4 ? 1 : 0 });
  pop(S.T.ting, t, 63.65, S.sun.position.clone().add(V(3.5, 3.5, 2)), { dur: 0.9, size: 1.4 });
  const kk = easeInOut(range(t, 62.2, 64.6));
  place(c, [0.5, 1.2, 4.5], [lerp(-1.5, -2.2, kk), lerp(2.5, 3.4, kk), -20]);
  return { dof: DOF(20, 0.0005), bloom: 1.1, exposure: lerp(0.8, 1.05, k), grade: { sat: 1.2, tint: [1.1, 0.96, 0.88] }, fx: { flash: whip(lt) * 0.6 + pulse(t, 63.65, 0.2) * 0.4, vig: 0.4 } };
});
// he peels off the ceiling, falls flat on the floor like a pancake — PLEK — pops up, plaster on his head, stretches
const s14 = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.ceil, S.T.splat, ...S.stars.sprites]);
  on(S, 'abang'); const ab = C('abang');
  const fall = range(t, 64.6, 65.0), flat = t > 65.0 && t < 65.6, up = t >= 65.6;
  if (fall < 1) { ab.group.position.set(-0.1, lerp(2.58, 0, easeIn(fall)), 0.4); ab.mesh.rotation.z = Math.PI * (1 - easeIn(fall)); ab.set({ ph: PH(t), expr: 'tiny', armL: [-2.6, 0.2], armR: [2.6, -0.2], scratch: 1, mouth: 0.8 }); }
  else if (flat) { ab.group.position.set(-0.1, 0, 0.4); ab.set({ ph: PH(t), expr: 'dizzy', squashY: 0.14, squashX: 1.9, scratch: 1, armL: [-1.6, 0], armR: [1.6, 0], legL: [-0.7, 0], legR: [0.7, 0] }); }
  else { const s2 = easeOut(range(t, 65.6, 65.9)); ab.group.position.set(-0.1, 0, 0.4); ab.set({ ph: PH(t), expr: t > 65.95 ? 'joy' : 'neutral', bandage: true, squashY: +lerp(0.5, 1, s2).toFixed(2) * (1 + 0.15 * pulse(t, 65.6, 0.35)), squashX: +lerp(1.4, 1, s2).toFixed(2), armL: [-2.7, 0.3], armR: [2.7, -0.3], mouth: t > 65.7 && t < 66.1 ? 0.8 : 0 }); }
  pop(S.T.splat, t, 65.0, V(-0.1, 0.95, 0.2), { dur: 0.6, size: 0.3 });
  if (flat) S.stars.swirl(V(-0.1, 0.12, 0.4), t, { r: 0.5, h: 0.2, size: 0.07 }); else S.stars.hide();
  const d = orbit(c, V(-0.1, lerp(1.6, 0.45, easeIn(fall)), 0.4), 5, 1.8, lerp(1.4, 1.25, fall), { s: shake(t, flat ? 2 * (1 - range(t, 65.0, 65.3)) : 0.3) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.6, exposure: 1.05, grade: { sat: 1.12, tint: [1.06, 1.0, 0.92] }, fx: { flash: whip(lt) * 0.5, impact: flick(t, 65.0, 0.07), zoom: pulse(t, 65.0, 0.25) * 0.8, zoomC: [0.5, 0.65] } };
});

// ======================= CHORUS 1 (66.4 - 95.4) =======================
// brushing teeth... the mirror shows HER, winking. He vibrates so hard the foam explodes — BRRRR
const s15 = shot(BATH, (S, c, lt, t) => {
  const insert = t > 67.3 && t < 68.4, vib = t > 68.4;
  show(S, [S.T.shake, ...S.foam.sprites, ...S.hearts.sprites]);
  on(S, 'abang'); const ab = C('abang'); ab.group.position.set(0, 0, -0.15);
  const br = Math.sin(t * 30);
  ab.set({ ph: PH(t), expr: vib ? 'love' : t > 66.9 ? 'neutral' : 'happy', prop: vib ? null : 'brush', brushA: -2.0 + 0.4 * br, armR: vib ? [1.2, -0.4] : [-2.2 + 0.25 * br, -1.6], armL: vib ? [-1.2, 0.4] : [-0.3, 0.3], mouth: vib ? 0.9 : 0.15, dx: vib ? jit(t, 16) : 0, dy: vib ? jit(t + 3, 6) : 0, fx: vib ? ['hearts'] : [], blush: vib ? 1 : 0.5, armsFront: !vib, heartAhoge: vib });
  S.mirror.set(insert ? 'mirrorP' : 'mirrorA', { t: PH(t), wink: t > 67.8 ? 1 : 0 });
  if (vib) S.foam.burst(V(0, 0.8, -0.05), t - 68.5, { spread: 1.6, size: 0.12, life: 1.6, grav: 0.3 }); else S.foam.hide();
  if (vib) S.hearts.burst(V(0, 0.95, 0), t - 68.5, { spread: 1.2, size: 0.09, life: 1.3 }); else S.hearts.hide();
  pop(S.T.shake, t, 68.5, V(0.35, 1.45, 0.2), { dur: 1.2, size: 0.3 });
  let d;
  if (insert) { place(c, [0.0, 1.62, -0.98 + 1.25 - range(t, 67.3, 68.4) * 0.15], [0, 1.62, -0.98]); d = 1.2; }
  else d = orbit(c, V(0, 0.9, -0.15), vib ? lerp(-12, 12, range(t, 68.4, 70.2)) : 8, vib ? 1.5 : 1.25, 1.0, { s: shake(t, vib ? 2.5 : 0.3) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, insert ? 0.002 : 0.007), bloom: insert ? 0.9 : 0.6, exposure: 1.05, grade: { sat: 1.15, tint: [1.04, 1.0, 1.0] }, fx: { flash: whip(lt) * 0.5 + flick(t, 67.3, 0.06) * 0.6 + flick(t, 68.4, 0.06) * 0.6, love: insert ? 0.7 : vib ? 0.6 : 0, ca: vib ? 0.006 : 0, zoom: vib ? 0.15 : 0 } };
});
// his heart-eyes pop out on springs and rocket into the sky; empty white eyes left behind; the hearts burst like fireworks
const s16 = shot(DREAM, (S, c, lt, t) => {
  show(S, [...S.eyes, ...S.trails.flatMap(x => x.sprites), ...S.clouds, ...S.boom.sprites, ...S.tw.sprites]);
  on(S, 'abang'); const ab = C('abang'); ab.group.position.set(0, 0, 0);
  const go = range(t, 70.7, 73.0), out = t > 70.7;
  ab.set({ ph: PH(t), expr: out ? 'blank' : 'love', jaw: out ? 0.35 : 0, armL: [-0.6, 0.5], armR: [0.6, -0.5], fx: out ? ['shock'] : [], lookY: -1 });
  const eyeAt = (i, tt) => { const g = clamp((tt - 70.7) / 2.3), e = g * g; return V((i ? 0.12 : -0.12) + (i ? 1 : -1) * 0.25 * g + Math.sin(tt * 9 + i * 3) * 0.08 * g, 0.93 + e * 8.2, 0.12); };
  S.eyes.forEach((s, i) => { s.visible = out && go < 1; s.position.copy(eyeAt(i, t)); s.scale.setScalar(0.22 + go * 0.5); s.material.rotation = Math.sin(t * 12 + i) * 0.3; });
  S.trails.forEach((tr, i) => tr.update(t, (tt) => eyeAt(i, tt), { on: out && go < 1 ? 1 : 0, opacity: 0.5, rise: 0, drift: [0, -0.3, 0], grow: 2 }));
  S.clouds.forEach((cl, i) => cl.position.set(-8 + i * 1.5, 3 + (i % 3) * 2.5, -8 - (i % 2) * 2));
  if (t > 73.0) { S.boom.burst(V(0, 9.2, 0.1), t - 73.0, { spread: 2.5, size: 0.35, life: 1.0, grav: 0.5 }); S.tw.burst(V(0, 9.2, 0.1), t - 73.0, { spread: 3, size: 0.3, life: 0.9 }); } else { S.boom.hide(); S.tw.hide(); }
  const ey = out ? eyeAt(0, Math.min(t, 72.95)).y : 0.93, camY = Math.max(0.95, ey - 1.0);
  place(c, [0.25, camY + shake(t, 0.3)[1], 2.3], [0, Math.max(0.95, ey - 0.15), 0]);
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(2.3, 0.002), bloom: 0.7 + (t > 73 ? 0.5 : 0), exposure: 1.0, grade: { sat: 1.2, tint: [1.06, 0.94, 1.08] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 73.0, 0.3) * 0.4, flashCol: [1, 0.8, 0.9], speed: go > 0.1 && go < 1 ? 0.4 : 0, zoom: pulse(t, 70.7, 0.25) * 0.6 } };
});
// her glam shot on the rotating pedestal — and her fan club: Abang, Oyen and the rooster with light sticks, on the beat
const s17 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8 - 1); l.intensity = 30 + 30 * bpulse(t + i * 0.16, 6); });
  S.ped.visible = true; S.bottle.visible = false;
  show(S, [S.ped, S.rays.group, ...S.tw.sprites, ...S.hearts.sprites]);
  on(S, 'putri', 'abang', 'cat', 'rooster');
  S.ped.position.set(0, 0, -1.3); S.ped.rotation.y = t * 0.8;
  const pu = C('putri'); pu.group.position.set(0, 0.18, -1.3);
  pu.set({ ph: PH(t), facing: Math.sin(t * 0.8) * 0.5, expr: bn(t) % 4 === 3 ? 'bliss' : 'happy', wink: bn(t) % 8 === 5 ? 1 : 0, wind: 0.7, windDir: 1, armR: [2.6, -0.6], armL: [-0.5, 1.2], tilt: 0.06 * Math.sin(t * 3), bgSparkle: 1 });
  const sw = Math.sin((t - B0) / BEAT * Math.PI);
  const ab = C('abang'); ab.group.position.set(0.0, 0, 0.85);
  ab.set({ ph: PH(t), facing: 0, expr: 'stars', hat: 'headband', prop: 'lightstick', stickA: 0.5 * sw, armR: [2.5 + 0.3 * sw, -0.3], propL: 'lightstick', stickCol: '#5ad8ff', armL: [-2.5 + 0.3 * sw, 0.3], bob: bounce(t, 0.8), mouth: 0.7, fx: ['notes'] });
  const ct = C('cat'); ct.group.position.set(-0.75, 0, 0.95); ct.group.scale.setScalar(0.55); ct.set({ ph: PH(t), pose: 'stand', expr: 'happy', prop: 'lightstick', stickA: 0.5 * sw, arms: [0.5, -2.4 + 0.3 * sw], bob: bounce(t, 0.8) });
  const ro = C('rooster'); ro.group.position.set(0.8, 0, 0.95); ro.group.scale.setScalar(0.7); ro.set({ ph: PH(t), facing: -1, prop: 'lightstick', stickA: -0.5 * sw, bob: bounce(t, 0.8), expr: 'love' });
  S.rays.group.position.set(0, 5.5, -2.1); S.rays.update(t, 1);
  S.tw.swirl(V(0, 0.2, -1.3), t, { r: 0.8, h: 2.0, size: 0.08, op: 1 });
  S.hearts.float(V(0, 0.8, 0.9), t, { w: 2.0, h: 1.0, d: 0.3, size: 0.06, speed: 0.4 });
  const k = easeInOut(range(t, 73.8, 77.6)), rack = smooth(range(t, 75.2, 76.2));
  const d = orbit(c, V(0, lerp(0.85, 0.95, rack), lerp(0.7, -1.1, rack)), lerp(-12, 6, k), lerp(1.6, 2.6, rack), lerp(0.75, 1.0, rack));
  face(c, 'putri', 'abang', 'cat', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(lerp(d - 0.4, d, rack), 0.008), bloom: 0.9, exposure: 1.05, grade: { sat: 1.22, tint: [1.06, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.6, hue: 0, love: 0.3 } };
});
// the skincare glow: TING — the sparkle is so bright Abang gets toasted: smoking afro, soot face, blinking white eyes... shades on, thumbs up
const s18 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8); l.intensity = 30; });
  S.ped.visible = false; S.bottle.visible = false;
  show(S, [S.flare, S.T.ting, S.rays.group, ...S.tw.sprites]);
  on(S, 'putri', 'abang');
  const glowK = easeIn(range(t, 77.8, 78.6)), burnt = t > 78.65, shades = t > 80.3;
  const pu = C('putri'); pu.group.position.set(0.55, 0, 0); pu.set({ ph: PH(t), facing: -0.3, expr: 'bliss', wind: 0.3, windDir: 1, armR: [2.7, -1.0], armL: [-0.4, 0.3], tilt: -0.1, bgSparkle: 1 });
  const ab = C('abang'); ab.group.position.set(-0.55, 0, 0.3);
  const blink = burnt && (t % 1.1) < 0.12;
  ab.set({ ph: PH(t), facing: 0.4, expr: shades ? 'smug' : burnt ? (blink ? 'blink' : 'blank') : 'squint', afro: burnt ? 0.7 : 0, soot: burnt ? 0.92 : 0, smoke: burnt, shades, armR: shades ? [-1.2, -1.2] : burnt ? [0.3, -0.3] : [-2.2, -1.5], prop: shades ? 'thumb' : null, armL: [-0.3, 0.3] });
  S.flare.position.copy(headAt('putri', 0.9)).add(V(0.1, 0, 0.25)); S.flare.scale.setScalar(0.3 + glowK * 1.6 + pulse(t, 78.5, 0.4) * 2.0);
  pop(S.T.ting, t, 78.4, headAt('putri', 1.45).add(V(0.3, 0, 0.3)), { dur: 1.0, size: 0.24 });
  S.rays.group.position.copy(headAt('putri', 0.9)).add(V(0, 0, -0.2)); S.rays.update(t, glowK * (1 - range(t, 79.0, 80.0)));
  S.tw.float(V(0.55, 0.3, 0), t, { w: 1.0, h: 1.4, d: 0.4, size: 0.07, speed: 0.35 });
  const pan = easeInOut(range(t, 78.9, 79.4));
  const d = orbit(c, V(lerp(0.55, -0.35, pan), 0.88, lerp(0, 0.3, pan)), lerp(-6, 6, range(t, 77.6, 81.4)), lerp(1.8, 1.9, pan), 0.95, { s: shake(t, 0.3 + pulse(t, 78.6, 0.4) * 3) });
  face(c, 'abang', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.008), bloom: 0.7 + glowK * 0.5 * (1 - pan), exposure: 1.0 + glowK * 0.15 * (1 - pan), grade: { sat: 1.15, tint: [1.08, 0.98, 1.0] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 78.6, 0.5) * 1.0 + pulse(t, 80.3, 0.2) * 0.4, impact: flick(t, 78.65, 0.07), shine: shades ? lerp(-1.2, 1.4, range(t, 80.4, 81.0)) : -9 } };
});
// an angel: wings, halo, floating up... Abang with tiny wings flaps like mad, hovers an inch, drops. The rooster flaps too.
const s19 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.rays.group, S.halo, ...S.clouds, ...S.tw.sprites, ...S.pink.sprites]);
  on(S, 'putri', 'abang', 'rooster');
  const up = easeInOut(range(t, 81.6, 84.6)), wk = easeOut(range(t, 81.5, 82.2));
  const pu = C('putri'); pu.group.position.set(-0.45, 0, -0.3); pu.lift(up * 1.0 + Math.sin(t * 2) * 0.04);
  pu.set({ ph: PH(t), facing: 0.2, expr: 'bliss', wings: +(wk * (1 + 0.04 * Math.sin(t * 6))).toFixed(2), halo: +wk.toFixed(2), wind: 0.25, windDir: 1, armL: [-1.0, -0.4], armR: [1.0, 0.4], legL: [0.1, 0.2], legR: [-0.05, 0.1] });
  const hop = t > 82.6 && t < 84.2 ? Math.max(0, Math.sin(range(t, 82.6, 84.2) * Math.PI)) * 0.18 : 0, drop = t > 84.2;
  const ab = C('abang'); ab.group.position.set(0.5, 0, 0.3); ab.lift(hop);
  ab.set({ ph: +(t % 10).toFixed(3), facing: -0.3, expr: drop ? 'deadpan' : 'grit', tinyWings: 0.6, armL: [-1.6 + 0.6 * Math.sin(t * 50), 0.3], armR: [1.6 - 0.6 * Math.sin(t * 50), -0.3], fx: drop ? ['sweat'] : [], squashY: drop ? +lerp(0.8, 1, range(t, 84.2, 84.5)).toFixed(2) : 1 });
  const ro = C('rooster'); ro.group.position.set(1.15, 0, 0.5); ro.group.scale.setScalar(0.65); ro.lift(hop * 0.8); ro.set({ ph: +(t % 10).toFixed(3), pose: 'flap', facing: -1, expr: drop ? 'closed' : 'open' });
  S.rays.group.position.set(-0.45, 6, -1.0); S.rays.update(t, 0.5 + wk * 0.6); S.halo.position.set(-0.45, 0.9 + up, -0.8); S.halo.scale.setScalar(2.6); S.halo.material.opacity = 0.35 * wk;
  S.clouds.forEach((cl, i) => cl.position.set(-7 + i * 1.3, 0.3 + (i % 3) * 0.4, -2.8 - (i % 3) * 1.5));
  S.tw.float(V(-0.45, 0.2 + up, -0.3), t, { w: 1.4, h: 2.2, d: 0.6, size: 0.08, speed: 0.4 });
  S.pink.float(V(0, -0.2, 0), t, { w: 5, h: 4, d: 3, size: 0.06, speed: 0.3 });
  const k = easeInOut(range(t, 81.4, 85.4));
  const d = orbit(c, V(0.3, 0.9 + up * 0.6, 0), lerp(15, -10, k), lerp(2.8, 3.1, k), lerp(0.7, 1.3, k), { lookDy: 0.1 });
  face(c, 'putri', 'abang', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.8, exposure: 1.02, grade: { sat: 1.15, tint: [1.08, 0.98, 1.04] }, fx: { flash: whip(lt) * 0.6, vig: 0.3 } };
});
// slow-motion run across the flower meadow, arms wide... she steps aside — he hugs the ROOSTER. The rooster blushes.
const s20 = shot(MEADOW, (S, c, lt, t) => {
  const swap = t > 87.6;
  show(S, [S.T.ehh, ...S.petals.sprites, ...S.tw.sprites, ...S.hearts.sprites]);
  on(S, 'abang', 'putri', 'rooster');
  const k = range(t, 85.4, 87.6), ph = t * 0.45, s = Math.sin(ph * Math.PI * 2);
  const ab = C('abang'); ab.group.position.set(lerp(-2.2, 0.15, easeOut(k)), 0, 0);
  if (!swap) ab.set({ ph: PH(t), facing: 0.7, expr: 'love', legL: [0.5 * s, -0.4 * Math.max(0, s)], legR: [-0.5 * s, -0.4 * Math.max(0, -s)], armL: [-2.0, 0.2], armR: [2.0, -0.2], bob: Math.round(-14 * Math.abs(Math.cos(ph * Math.PI * 2))), mouth: 0.4, heartAhoge: true });
  else ab.set({ ph: PH(t), facing: 0.7, expr: t > 88.2 ? 'tiny' : 'bliss', armL: [-0.9, -1.2], armR: [0.9, 1.2], armsFront: true, fx: t > 88.2 ? ['sweat', 'shock'] : ['hearts'], blush: 1 });
  const pu = C('putri'); const side = easeInOut(range(t, 87.3, 87.7));
  pu.group.position.set(lerp(1.9, 0.5, easeOut(k)) + side * 0.9, 0, -side * 0.6);
  pu.set({ ph: PH(t), facing: -0.6, expr: swap ? 'happy' : 'joy', wind: 0.8, windDir: -1, legL: [0.25 * s, 0], legR: [-0.25 * s, 0], armL: [-2.0, 0.2], armR: [2.0, -0.2], bgSparkle: 0.5, wink: swap ? 1 : 0 });
  const ro = C('rooster'); ro.group.visible = swap; ro.group.position.set(0.35, 0, 0.2); ro.lift(0.22); ro.group.scale.setScalar(0.72); ro.set({ ph: PH(t), facing: -1, expr: 'love', hearts: true, blushAll: true, squashY: 0.9, squashX: 0.95 });
  pop(S.T.ehh, t, 88.2, V(0.3, 1.25, 0.3), { dur: 1.0, size: 0.3 });
  S.petals.float(V(0, 0.1, 0), t, { w: 5, h: 2.2, d: 2, size: 0.06, speed: 0.25 });
  if (swap) S.tw.burst(V(1.0, 0.9, -0.3), t - 87.6, { spread: 0.8, size: 0.1, life: 0.6 }); else S.tw.hide();
  S.hearts.float(V(0.3, 0.8, 0.1), t, { w: 0.8, h: 1.0, d: 0.3, size: 0.07, speed: 0.4, op: swap ? 1 : 0 });
  const kk = easeInOut(range(t, 85.4, 89.2));
  const d = orbit(c, V(lerp(-0.8, 0.3, kk), 0.8, 0), lerp(-15, 6, kk), swap ? 1.8 : 2.6, 0.8, { s: shake(t, swap ? 0.8 : 0.3) });
  face(c, 'abang', 'putri', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.98, 1.0] }, fx: { flash: whip(lt) * 0.6, love: swap ? 0 : 0.8, zoom: pulse(t, 88.2, 0.3) * 0.8, focus: t > 88.2 ? 0.5 : 0 } };
}, 30);
// she flips her hair... the hair becomes a glossy WAVE and Abang SURFS it on a shampoo bottle, shades on
const s21 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8); l.intensity = 30; });
  S.ped.visible = false; S.bottle.visible = true;
  show(S, [S.bottle, S.T.swish, ...S.tw.sprites, ...S.foam.sprites]);
  on(S, 'putri', 'wave', 'abang');
  const fl = easeInOut(range(t, 89.3, 90.0)), surf = range(t, 89.9, 93.0);
  const pu = C('putri'); pu.group.position.set(-1.9, 0, -0.2);
  pu.set({ ph: PH(t), facing: 0.6, expr: 'joy', flip: +fl.toFixed(2), windDir: 1, armR: [2.6, -0.4], armL: [-0.4, 0.3], tilt: -0.15 * fl });
  pop(S.T.swish, t, 89.5, V(-1.6, 1.4, 0.2), { dur: 0.9, size: 0.28 });
  const wv = C('wave'); wv.group.position.set(lerp(-1.2, 0.6, surf), 0, -0.4); wv.group.scale.setScalar(0.001 + easeOut(range(t, 89.7, 90.3))); wv.shadow.visible = false; wv.set({ ph: PH(t) });
  const crestX = wv.group.position.x + 0.15 * 2.6, crestY = 0.85 * 2.6 * wv.group.scale.x * 0.42 + 0.3;
  const ab = C('abang'); ab.group.visible = surf > 0; ab.group.position.set(crestX + Math.sin(t * 3) * 0.08, Math.max(0, crestY) + Math.sin(t * 4) * 0.04, -0.1);
  ab.set({ ph: PH(t), facing: 0.5, expr: 'smug', shades: true, armL: [-1.7, 0.3], armR: [1.7, -0.6], legL: [-0.4, 0.2], legR: [0.45, -0.1], lean: 0.12 * Math.sin(t * 3), prop: 'thumb', mouth: 0 });
  S.bottle.position.set(ab.group.position.x + 0.02, ab.group.position.y - 0.05, -0.05); S.bottle.rotation.set(0.05 * Math.sin(t * 4), 0.2, Math.PI / 2 - 0.12 * Math.sin(t * 3)); S.bottle.scale.setScalar(1.6);
  S.tw.float(V(crestX, 0.2, -0.2), t, { w: 2.4, h: 1.6, d: 0.6, size: 0.08, speed: 0.4, op: surf > 0 ? 1 : 0 });
  S.foam.float(V(crestX - 0.4, 0.4, -0.1), t, { w: 1.2, h: 1.0, d: 0.4, size: 0.06, speed: 0.5, op: surf > 0 ? 1 : 0 });
  const tx = lerp(-1.6, crestX, easeInOut(range(t, 89.6, 90.6)));
  const d = orbit(c, V(tx, lerp(0.9, Math.max(0.9, crestY + 0.6), range(t, 89.6, 90.6)), -0.2), lerp(5, -10, range(t, 89.2, 93.0)), 3.0, lerp(1.0, 1.4, surf), { s: shake(t, 0.6) });
  face(c, 'putri', 'abang'); wv.mesh.rotation.y = 0; followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.9, exposure: 1.05, grade: { sat: 1.22, tint: [1.06, 0.96, 1.04] }, fx: { flash: whip(lt) * 0.6, speed: surf > 0.05 ? 0.25 : 0, shine: lerp(-1.4, 1.6, range(t, 91.8, 92.6)) } };
});
// pull back from the TV ad: Abang and the uncle at the mamak, heart-eyed; the teh tarik overflows; Oyen laps it up
const s22 = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.spill, ...S.hearts.sprites]);
  on(S, 'abang', 'uncle', 'cat');
  S.tv.set('ad', { t: PH(t) }); S.tv.light.intensity = 3;
  const ab = C('abang'), un = C('uncle'), ct = C('cat');
  ab.group.position.set(-0.55, 0.0, 0.15); ab.set({ ph: PH(t), facing: -0.8, expr: 'love', jaw: 0.25, sit: 0, heartAhoge: true, armL: [-0.3, 0.3], armR: [0.3, -0.3], fx: ['hearts'] });
  un.group.position.set(0.95, 0, 0.15); un.set({ ph: PH(t), facing: -0.8, expr: 'love', teh: true, armL: [-0.7, -1.0], armR: [0.5, -0.3], fx: ['hearts'] });
  ct.group.position.set(0.25, 0.775, 0.05); ct.group.scale.setScalar(0.42); ct.shadow.visible = false; ct.set({ ph: PH(t), pose: 'loaf', expr: 'happy', facing: 1 });
  S.spill.scale.setScalar(0.4 + range(t, 93.4, 95.4) * 1.2);
  S.hearts.float(V(0.2, 0.9, 0.15), t, { w: 2.0, h: 1.0, d: 0.3, size: 0.06, speed: 0.4 });
  const k = easeInOut(range(t, 93.0, 95.0));
  const tvP = S.tv.group.position;
  place(c, [lerp(tvP.x + 0.75, 1.9, k), lerp(1.35, 1.25, k), lerp(-0.2, 2.6, k)], [lerp(tvP.x, -0.1, k), lerp(1.35, 0.75, k), lerp(-0.2, -0.1, k)]);
  face(c, 'abang', 'uncle', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(c.position.distanceTo(V(0, 0.8, 0)), 0.004), bloom: 0.6, exposure: 1.05, grade: { sat: 1.12, tint: [1.06, 1.0, 0.94] }, fx: { flash: whip(lt) * 0.4, vig: 0.35 } };
}, 34);

// ======================= INTERLUDE (95.4 - 127.8): party =======================
// the mamak dance: Abang on a stool, the uncle pulls teh tarik on the beat, Oyen dances; party lights
const s23 = shot(MAMAK, (S, c, lt, t) => {
  show(S, [...S.notes.sprites, ...S.S_conf || []]);
  on(S, 'abang', 'uncle', 'cat');
  S.tv.set('ad', { t: PH(t) }); S.tv.light.intensity = 2;
  const ab = C('abang'), un = C('uncle'), ct = C('cat');
  ab.group.position.set(-0.55, 0.47, 0.15); ab.shadow.visible = false;
  const style = ['wave', 'disco', 'side', 'point'][Math.floor(bn(t) / 4) % 4];
  ab.set({ ph: PH(t), expr: 'joy', mouth: 0.6, ...dance(t, style), fx: ['notes'] });
  const hi = bn(t) % 2;
  un.group.position.set(0.95, 0, 0.15); un.set({ ph: PH(t), facing: -0.3, expr: 'joy', teh: true, armL: hi ? [-2.6, 0.2] : [-0.6, -0.8], armR: hi ? [0.5, -0.4] : [2.5, -0.2], bob: bounce(t, 0.6) });
  ct.group.position.set(0.2, 0, 0.75); ct.group.scale.setScalar(0.55); ct.set({ ph: PH(t), pose: 'stand', expr: 'happy', arms: bn(t) % 2 ? [2.6, -0.4] : [0.4, -2.6], bob: bounce(t, 0.8), facing: bn(t) % 2 ? 1 : -1 });
  party(S, t, V(0, 0, 0.2), range(t, 95.6, 97.0));
  S.notes.float(V(0, 0.8, 0.3), t, { w: 2.4, h: 1.4, d: 0.6, size: 0.1, speed: 0.4 });
  const cut = Math.floor((t - 95.4) / (BEAT * 4)) % 3, kk = ((t - 95.4) % (BEAT * 4)) / (BEAT * 4);
  const d = cut === 0 ? orbit(c, V(0.1, 0.9, 0.2), lerp(-10, 10, kk), 2.6, 1.0) : cut === 1 ? orbit(c, V(-0.4, 1.15, 0.15), lerp(20, 5, kk), 1.9, 1.25, { s: shake(t, 0.4) }) : orbit(c, V(0.6, 0.7, 0.3), lerp(-30, -15, kk), 1.6, 0.6);
  face(c, 'abang', 'uncle', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 1.0, 1.0] }, fx: { flash: whip(lt) * 0.4 + bpulse(t, 12) * 0.08, zoom: bpulse(t, 10) * 0.15 } };
}, 34);
// rooftop dance battle: Abang vs the rooster, four beats each; lasers, mirror ball, confetti
const s24 = shot(ROOF, (S, c, lt, t) => {
  show(S, [...S.conf.items, ...S.lasers, S.disco.group, ...S.disco.beams, ...S.notes.sprites]);
  on(S, 'abang', 'rooster');
  const turn = Math.floor((t - 103.1) / (BEAT * 4)) % 2, kk = ((t - 103.1) % (BEAT * 4)) / (BEAT * 4);
  const ab = C('abang'), ro = C('rooster');
  ab.group.position.set(-0.5, 0, 0); ro.group.position.set(0.55, 0, 0); ro.group.scale.setScalar(0.8);
  if (turn === 0) { ab.set({ ph: PH(t), expr: 'joy', mouth: 0.6, ...dance(t, bn(t) % 8 < 4 ? 'disco' : 'robot'), fx: ['notes'] }); ro.set({ ph: PH(t), facing: -1, expr: 'shock' }); }
  else { ab.set({ ph: PH(t), expr: 'smug', facing: 0.6, armL: [-0.6, -0.9], armR: [0.6, 0.9], fx: ['sweat'] }); ro.set({ ph: +(t % 10).toFixed(3), facing: -1, pose: bn(t) % 2 ? 'flap' : 'stand', crow: bn(t) % 2 ? 0 : 1, bob: bounce(t, 1.2), lean: (bn(t) % 2 ? 0.15 : -0.15), shades: true }); }
  S.disco.update(t, V(0, 2.8, -0.2), bpulse(t), 1);
  lasers(S, t, V(0, 0, 0), 1); party(S, t, V(0, 0, 0), 1);
  S.spot.intensity = 60; S.spot.target.position.set(turn ? 0.55 : -0.5, 0, 0);
  S.conf.update(t - 103.1, V(0, 0, 0), { w: 5, h: 3.5 });
  S.notes.float(V(0, 0.8, 0), t, { w: 2.4, h: 1.4, d: 0.6, size: 0.1, speed: 0.4 });
  const tgt = turn ? V(0.55, 0.75, 0) : V(-0.5, 0.85, 0);
  const d = orbit(c, V(tgt.x * 0.6, tgt.y, 0), (turn ? -20 : 20) + lerp(-8, 8, kk), lerp(2.5, 2.1, kk), lerp(0.6, 0.9, kk), { s: shake(t, 0.5) });
  face(c, 'abang', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 1.1, exposure: 1.0, grade: { sat: 1.25, tint: [1.0, 0.95, 1.08] }, fx: { flash: whip(lt, 0.1) * 0.6 + flick(t, 103.1 + BEAT * 4 * Math.floor((t - 103.1) / (BEAT * 4)), 0.05) * 0.5, hue: 0.4 * Math.sin(t * 0.8), zoom: bpulse(t, 10) * 0.2 } };
});
// the whole gang in formation: Mak (rollers), the uncle, Abang, Oyen, the rooster and the bolster, in sync
const s25 = shot(ROOF, (S, c, lt, t) => {
  show(S, [...S.conf.items, ...S.lasers, S.disco.group, ...S.disco.beams]);
  const gang = ['mak', 'uncle', 'abang', 'cat', 'rooster', 'bol'];
  on(S, ...gang);
  const seq = ['point', 'wave', 'side', 'clap'][Math.floor(bn(t) / 4) % 4];
  gang.forEach((k, i) => { const cd = C(k); const x = (i - 2.5) * 0.62, z = -Math.abs(i - 2.5) * 0.25; cd.group.position.set(x, 0, z);
    if (k === 'cat') { cd.group.scale.setScalar(0.55); cd.set({ ph: PH(t), pose: 'stand', expr: 'happy', arms: bn(t) % 2 ? [2.6, -0.4] : [0.4, -2.6], bob: bounce(t, 0.8) }); }
    else if (k === 'rooster') { cd.group.scale.setScalar(0.72); cd.set({ ph: +(t % 10).toFixed(3), facing: -1, pose: 'flap', bob: bounce(t, 1), expr: 'open' }); }
    else if (k === 'bol') { cd.group.scale.setScalar(BOL); cd.set({ ph: PH(t), face: true, expr: 'happy', tilt: (bn(t) % 2 ? 0.15 : -0.15) }); cd.lift(Math.abs(Math.sin(Math.PI * bph(t))) * 0.06); }
    else cd.set({ ph: PH(t), expr: k === 'mak' ? 'happy' : 'joy', mouth: 0.5, ...dance(t, seq, 1, 0) }); });
  S.disco.update(t, V(0, 3.0, -0.5), bpulse(t), 1); lasers(S, t, V(0, 0, 0), 1); party(S, t, V(0, 0, 0), 1);
  S.spot.intensity = 50; S.spot.target.position.set(0, 0, 0);
  S.conf.update(t - 110.8, V(0, 0, 0), { w: 6, h: 3.5 });
  const cut = Math.floor((t - 110.8) / (BEAT * 8)) % 3, kk = ((t - 110.8) % (BEAT * 8)) / (BEAT * 8);
  const d = cut === 0 ? orbit(c, V(0, 0.7, -0.2), lerp(-10, 10, kk), 4.4, 1.0) : cut === 1 ? orbit(c, V(lerp(-1.4, 1.4, kk), 0.75, -0.2), 0, 1.8, 0.8) : orbit(c, V(0, 0.7, -0.2), lerp(30, -30, kk), 3.6, lerp(2.4, 0.5, kk));
  face(c, ...gang); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.1, exposure: 1.0, grade: { sat: 1.25, tint: [1.0, 0.95, 1.08] }, fx: { flash: whip(lt, 0.1) * 0.5 + flick(t, 110.8 + BEAT * 8 * Math.floor((t - 110.8) / (BEAT * 8)), 0.05) * 0.5, hue: 0.5 * Math.sin(t * 0.6), zoom: bpulse(t, 10) * 0.2 } };
});
// Abang's big finish: a spin into the splits — KRAKK — the pyjamas rip (heart patch!), everyone gasps; thumbs up
const s26 = shot(ROOF, (S, c, lt, t) => {
  show(S, [S.T.krak, S.T.gasp, ...S.lasers, S.disco.group, ...S.disco.beams, ...S.stars.sprites]);
  on(S, 'abang', 'mak', 'uncle', 'cat', 'rooster');
  const spin = t < 120.9, split = t >= 120.9, gasp = t > 121.3 && t < 122.4, ok = t >= 122.4;
  const ab = C('abang'); ab.group.position.set(0, 0, 0);
  if (spin) ab.set({ ph: PH(t), expr: 'determined', facing: Math.sin(t * 25), squashX: +(0.75 + 0.25 * Math.abs(Math.cos(t * 12.5))).toFixed(2), armL: [-2.8, 0.2], armR: [2.8, -0.2], legL: [-0.1, 0], legR: [0.1, 0] });
  else ab.set({ ph: PH(t), expr: ok ? 'joy' : 'tiny', dy: 150, legL: [-1.55, 0], legR: [1.55, 0], armL: ok ? [-0.4, 0.3] : [-2.4, 0.3], armR: ok ? [-1.2, -1.2] : [2.4, -0.3], prop: ok ? 'thumb' : null, rip: true, fx: ok ? ['sparkle'] : ['sweat'], mouth: ok ? 0.6 : 0.4 });
  const ring = [['mak', -1.1, -0.7], ['uncle', 1.1, -0.7], ['cat', -0.8, 0.6], ['rooster', 0.85, 0.6]];
  ring.forEach(([k, x, z]) => { const cd = C(k); cd.group.position.set(x, 0, z);
    if (k === 'cat') { cd.group.scale.setScalar(0.55); cd.set({ ph: PH(t), pose: ok ? 'laugh' : 'sit', expr: ok ? 'laugh' : gasp ? 'shock' : 'open' }); }
    else if (k === 'rooster') { cd.group.scale.setScalar(0.7); cd.set({ ph: PH(t), facing: -1, expr: gasp ? 'shock' : 'open' }); }
    else cd.set({ ph: PH(t), expr: gasp ? 'shock' : ok ? 'laugh' : 'happy', armL: gasp ? [-0.6, -1.8] : [-0.3, 0.3], armR: gasp ? [0.6, 1.8] : [0.3, -0.3], armsFront: gasp, fx: gasp ? ['shock'] : [] }); });
  S.disco.update(t, V(0, 3.0, -0.5), bpulse(t), 1); lasers(S, t, V(0, 0, 0), spin ? 1 : 0.3); party(S, t, V(0, 0, 0), 1);
  S.spot.intensity = 70; S.spot.target.position.set(0, 0, 0);
  pop(S.T.krak, t, 120.9, V(0, 0.9, 0.3), { dur: 0.9, size: 0.34 }); pop(S.T.gasp, t, 121.4, V(0, 1.55, -0.5), { dur: 0.9, size: 0.3 });
  if (ok) S.stars.burst(V(0, 0.6, 0.1), t - 122.4, { spread: 1.0, size: 0.08, life: 0.9 }); else S.stars.hide();
  const k = easeInOut(range(t, 118.5, 120.9));
  const d = split ? orbit(c, V(0, 0.55, 0), lerp(-5, 5, range(t, 120.9, 123.4)), lerp(1.4, 2.4, easeOut(range(t, 121.2, 122.0))), 0.75, { s: shake(t, 2 * (1 - range(t, 120.9, 121.3))) }) : orbit(c, V(0, 0.75, 0), lerp(-60, 300, k), 2.2, 1.0);
  face(c, 'abang', 'mak', 'uncle', 'cat', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 1.0, exposure: 1.0, grade: { sat: split && t < 121.3 ? 0.2 : 1.25, tint: [1.0, 0.95, 1.08] }, fx: { flash: whip(lt, 0.1) * 0.5, impact: flick(t, 120.9, 0.1), focus: split && t < 122.4 ? 0.7 : 0, zoom: pulse(t, 120.9, 0.3) * 0.5, speed: spin ? 0.4 : 0 } };
});
// heart-shaped fireworks; her face shimmers in the sky and winks; the gang looks up, heart-eyed
const s27 = shot(ROOF, (S, c, lt, t) => {
  show(S, [...S.fw.flatMap(f => f.sprites), S.sky]);
  on(S, 'abang', 'cat', 'rooster', 'putri');
  const ab = C('abang'), ct = C('cat'), ro = C('rooster'), pu = C('putri');
  ab.group.position.set(-0.1, 0, 1.0); ab.set({ ph: PH(t), expr: 'love', lookY: -1, facing: -0.2, heartAhoge: true, armL: [-0.3, 0.3], armR: [0.3, -0.3], fx: ['hearts'] });
  ct.group.position.set(-0.7, 0, 1.1); ct.group.scale.setScalar(0.5); ct.set({ ph: PH(t), pose: 'sit', expr: 'love' });
  ro.group.position.set(0.5, 0, 1.1); ro.group.scale.setScalar(0.65); ro.set({ ph: PH(t), facing: -1, expr: 'love' });
  const ap = easeOut(range(t, 124.4, 125.6));
  pu.group.position.set(4.2, -0.6, -12); pu.group.scale.setScalar(4.2 * ap + 0.001); pu.shadow.visible = false; pu.mesh.material.opacity = 1;
  pu.set({ ph: PH(t), facing: -0.2, expr: 'happy', wink: t > 126.2 && t < 126.9 ? 1 : 0, wind: 0.6, windDir: 1, armR: [2.6, -0.5], bgSparkle: 1 });
  pu.tint([1.1 * ap + 0.2, 0.8 * ap + 0.2, 1.1 * ap + 0.2]);
  S.fw.forEach((f, i) => f.update(V(-3.8 + i * 1.5, 3.0 + (i % 2) * 1.2, -7), t - (123.5 + (i % 4) * BEAT * 2 + Math.floor((t - 123.5) / (BEAT * 8)) * BEAT * 8), { size: 2.2, life: 2.6, spark: 0.75 }));
  S.sky.position.set(4.2, 3.0, -13); S.sky.scale.setScalar(10 * ap + 0.01); S.sky.material.opacity = 0.5 * ap;
  S.disco.update(t, V(0, 30, 0), 0, 0); lasers(S, t, V(0, 0, 0), 0); party(S, t, V(0, 0, 0), 0.6);
  const k = easeInOut(range(t, 123.4, 127.8));
  place(c, [lerp(0.3, 0.0, k), lerp(0.6, 0.45, k), lerp(3.4, 3.9, k)], [lerp(0, 0.5, k), lerp(0.9, 2.3, k), lerp(0, -6, k)]);
  face(c, 'abang', 'cat', 'rooster', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(3, 0.0015), bloom: 1.3, exposure: 1.0, grade: { sat: 1.2, tint: [1.02, 0.95, 1.1] }, fx: { flash: whip(lt) * 0.5, love: 0.5 * ap } };
});

// ======================= CHORUS 2 (127.8 - 160) =======================
// the street billboard: she winks — he vibrates so hard he DRILLS himself into the pavement
const s28 = shot(STREET, (S, c, lt, t) => {
  if (!S.occ) { const sky = S.scene.children.find(o => o.isMesh && o.material?.map === A.wide_street_01Bg); if (sky) sky.renderOrder = -10; S.occ = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ colorWrite: false })); S.occ.rotation.x = -Math.PI / 2; S.occ.position.y = 0.0; S.occ.renderOrder = -5; S.scene.add(S.occ); }
  S.occ.visible = true;
  show(S, [S.hole, S.T.drill, ...S.dust.sprites, ...S.hearts.sprites]);
  on(S, 'abang'); const ab = C('abang');
  S.bb.set('ad', { t: PH(t) });
  const vib = t > 128.8, sink = easeIn(range(t, 129.6, 131.4)) * 0.95;
  ab.group.position.set(0, -sink, 0.6); ab.shadow.visible = sink < 0.05;
  ab.set({ ph: PH(t), facing: -0.2, expr: vib ? 'love' : 'shock', lookY: -1, dx: vib ? jit(t, 22) : 0, mouth: vib ? 0.8 : 0.3, armL: [-2.3, 0.3], armR: [2.3, -0.3], heartAhoge: vib, fx: vib ? ['hearts'] : ['exclaim'] });
  S.hole.visible = sink > 0.02; S.hole.position.set(0, 0.012, 0.6); S.hole.scale.setScalar(0.4 + range(t, 129.6, 130.2) * 0.6);
  S.dust.update(t, () => V(0, 0.03, 0.6), { on: vib ? 1 : 0, opacity: 0.35, rise: 0.3, drift: [0, 0, 0.2], grow: 2, sizeMul: 0.35 });
  pop(S.T.drill, t, 129.7, V(0.5, 1.3, 0.9), { dur: 1.6, size: 0.28 });
  S.hearts.float(V(0, 0.6 - sink, 0.6), t, { w: 0.6, h: 1.0, d: 0.3, size: 0.06, speed: 0.4, op: vib ? 1 : 0 });
  const k = easeInOut(range(t, 127.8, 132.0)), lookBB = 1 - range(t, 127.8, 128.8);
  const d = orbit(c, V(0, lerp(0.75, 0.35, range(t, 129.6, 131.4)), 0.6), lerp(15, -10, k), lerp(2.4, 1.6, k), lerp(0.4, 0.8, k), { lookDy: lookBB * 3.5, s: shake(t, vib ? 2.2 : 0.3) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.7, exposure: 1.05, grade: { sat: 1.15, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.5, love: vib ? 0.5 : 0, ca: vib ? 0.005 : 0, zoom: vib ? 0.12 : 0 } };
});
// his heart-eyes orbit the moon in space... the moon wakes up grumpy and swats them away — PAKK
const s29 = shot(SPACE, (S, c, lt, t) => {
  show(S, [S.moon, S.T.swat, ...S.eyes, ...S.trails.flatMap(x => x.sprites)]);
  S.moon.position.set(0, 0, -6); S.moon.material.rotation = 0.05 * Math.sin(t * 0.6);
  const wake = t > 134.2, swat = t > 134.9;
  S.moon.userData.set({ mood: wake ? 'grumpy' : 'sleep' });
  const ep = (i, tt) => { if (tt < 134.9) { const a = tt * 2.4 + i * Math.PI; return V(Math.cos(a) * 4.2, Math.sin(a * 0.5) * 0.8 + Math.sin(a) * 0.6, -6 + Math.sin(a) * 2.5); } const k = tt - 134.9; return V(3 + k * 9 * (i ? 1 : 0.8), 1 + k * 5 * (i ? 0.6 : 1.2), -6 - k * 2); };
  S.eyes.forEach((s, i) => { s.visible = true; s.position.copy(ep(i, t)); s.scale.setScalar(1.2); s.material.rotation = swat ? t * 20 : Math.sin(t * 6 + i) * 0.3; });
  S.trails.forEach((tr, i) => tr.update(t, (tt) => ep(i, tt), { on: 1, opacity: 0.55, rise: 0, drift: [0, 0, 0], grow: 1.5 }));
  pop(S.T.swat, t, 134.9, V(2.4, 1.6, -5), { dur: 1.0, size: 1.0 });
  const k = easeInOut(range(t, 132, 136));
  place(c, [Math.sin(k * 1.2 - 0.6) * 9, 1.5 + shake(t, swat ? 6 : 0.3)[1] * 10, -6 + Math.cos(k * 1.2 - 0.6) * 9], [0, 0, -6]);
  return { dof: DOF(9, 0.0008), bloom: 1.2, exposure: 1.0, grade: { sat: 1.2, tint: [0.98, 0.96, 1.08] }, fx: { flash: whip(lt) * 0.6 + pulse(t, 134.9, 0.2) * 0.5, impact: flick(t, 134.9, 0.07), zoom: pulse(t, 134.9, 0.3) } };
}, 40);
// walking along heart-eyed, staring at the billboard — BONK into the lamppost; dizzy stars; Oyen laughs on the pavement
const s30 = shot(STREET, (S, c, lt, t) => {
  if (S.occ) S.occ.visible = false;
  show(S, [S.T.bonk, S.T.hahaha, ...S.stars.sprites]);
  on(S, 'abang', 'cat'); const ab = C('abang'), ct = C('cat');
  S.bb.set('ad', { t: PH(t) });
  const hit = t > 137.2, k = range(t, 136.0, 137.2), ph = t * 0.7, s = Math.sin(ph * Math.PI * 2);
  ab.group.position.set(lerp(-1.2, 1.15, k), 0, 0.2);
  if (!hit) ab.set({ ph: PH(t), facing: 0.6, expr: 'love', lookY: -1, legL: [0.35 * s, 0], legR: [-0.35 * s, 0], armL: [-0.3 - 0.2 * s, 0.3], armR: [0.3 - 0.2 * s, -0.3], bob: Math.round(-10 * Math.abs(Math.cos(ph * Math.PI * 2))), heartAhoge: true, fx: ['hearts'] });
  else ab.set({ ph: PH(t), facing: -0.2, expr: 'dizzy', bandage: t > 137.8, squashX: +(1 + 0.25 * pulse(t, 137.2, 0.25)).toFixed(2), squashY: +(1 - 0.2 * pulse(t, 137.2, 0.25)).toFixed(2), lean: Math.sin(t * 5) * 0.08, fx: ['dizzy'], armL: [-0.5, 0.3], armR: [0.5, -0.3] });
  ct.group.position.set(-0.4, 0, 0.9); ct.group.scale.setScalar(0.55); ct.set({ ph: PH(t), pose: hit ? 'laugh' : 'sit', expr: hit ? 'laugh' : 'smug', tears: hit });
  pop(S.T.bonk, t, 137.2, V(1.2, 1.35, 0.4), { dur: 0.8, size: 0.32 }); pop(S.T.hahaha, t, 137.9, V(-0.4, 0.9, 1.0), { dur: 1.6, size: 0.24 });
  if (hit) S.stars.swirl(V(1.15, 1.15, 0.2), t, { r: 0.3, h: 0.05, size: 0.07, speed: 3 }); else S.stars.hide();
  const kk = easeInOut(range(t, 136, 139.8));
  const d = orbit(c, V(lerp(-0.3, 0.6, kk), 0.75, 0.4), lerp(-10, 10, kk), 2.4, 0.9, { s: shake(t, 0.3 + pulse(t, 137.2, 0.4) * 4) });
  face(c, 'abang', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.6, exposure: 1.05, grade: { sat: 1.15, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.5, impact: flick(t, 137.2, 0.07), zoom: pulse(t, 137.2, 0.3) * 0.9, zoomC: [0.62, 0.45] } };
});
// he tries KILAU himself — FWOOSH — instant long glossy hair; a slow-mo hair flip; the rooster falls in love and faints
const s31 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8); l.intensity = 35; });
  S.ped.visible = false; S.bottle.visible = false;
  show(S, [S.T.fwoosh, S.T.swish, ...S.tw.sprites, ...S.hearts.sprites, ...S.foam.sprites]);
  on(S, 'abang', 'rooster'); const ab = C('abang'), ro = C('rooster');
  const grow = easeOut(range(t, 140.5, 141.1)), flip = easeInOut(range(t, 141.4, 142.2)), faint = t > 142.7;
  ab.group.position.set(-0.3, 0, 0.1);
  ab.set({ ph: PH(t), facing: 0.3, expr: grow > 0.5 ? (flip > 0 ? 'bliss' : 'smug') : 'determined', longHair: +grow.toFixed(2), flip: +flip.toFixed(2), windDir: 1, prop: grow < 0.5 ? 'bottle' : null, armR: grow < 0.5 ? [-2.0, -1.4] : [2.6, -0.5], armL: [-0.4, 0.3], tilt: -0.12 * flip, bgSparkle: grow, blush: 0.8 });
  ro.group.position.set(0.65, 0, 0.3); ro.group.scale.setScalar(0.75); ro.set({ ph: PH(t), facing: -1, expr: faint ? 'love' : flip > 0.3 ? 'love' : 'open', hearts: flip > 0.3, blushAll: flip > 0.3, pose: faint ? 'faint' : 'stand' });
  pop(S.T.fwoosh, t, 140.5, V(-0.3, 1.5, 0.3), { dur: 0.8, size: 0.28 }); pop(S.T.swish, t, 141.5, V(-0.6, 1.3, 0.3), { dur: 0.9, size: 0.26 });
  if (grow > 0) S.foam.burst(V(-0.3, 0.95, 0.1), t - 140.5, { spread: 1.2, size: 0.1, life: 1.0, grav: 0.2 }); else S.foam.hide();
  S.tw.float(V(-0.3, 0.3, 0.1), t, { w: 1.2, h: 1.5, d: 0.4, size: 0.08, speed: 0.4, op: grow });
  S.hearts.float(V(0.6, 0.5, 0.3), t, { w: 0.6, h: 1.0, d: 0.3, size: 0.07, speed: 0.5, op: flip > 0.3 ? 1 : 0 });
  const k = easeInOut(range(t, 139.8, 143.6));
  const d = orbit(c, V(lerp(-0.3, 0.15, range(t, 142.2, 143.0)), 0.85, 0.15), lerp(-8, 8, k), lerp(1.6, 2.0, k), 0.9, { s: shake(t, 0.3) });
  face(c, 'abang', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.006), bloom: 0.9, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.97, 1.03] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 140.5, 0.3) * 0.7, shine: flip > 0 ? lerp(-1.4, 1.6, range(t, 141.5, 142.2)) : -9, love: flip > 0.3 ? 0.6 : 0 } };
});
// tiny wings again: he flaps, hovers... looks at the camera... and drops — PLEKK, flat as a pancake
const s32 = shot(STREET, (S, c, lt, t) => {
  if (S.occ) S.occ.visible = false;
  show(S, [S.T.plek, ...S.dust.sprites, ...S.stars.sprites]);
  on(S, 'abang'); const ab = C('abang');
  S.bb.set('ad', { t: PH(t) });
  const rise = easeOut(range(t, 143.8, 145.0)) * 1.4, hang = t > 145.0 && t < 145.9, fall = range(t, 145.9, 146.25), flat = t >= 146.25;
  const y = flat ? 0 : fall > 0 ? lerp(1.4, 0, easeIn(fall)) : rise;
  ab.group.position.set(0, y, 0.4); ab.shadow.visible = true;
  if (flat) ab.set({ ph: PH(t), expr: 'dizzy', squashY: 0.14, squashX: 1.9, armL: [-1.6, 0], armR: [1.6, 0], legL: [-0.7, 0], legR: [0.7, 0], bandage: true });
  else ab.set({ ph: +(t % 10).toFixed(3), facing: hang ? 0 : 0.2, expr: hang ? 'deadpan' : fall > 0 ? 'tiny' : 'grit', tinyWings: 0.6, armL: hang ? [-0.3, 0.3] : [-1.6 + 0.6 * Math.sin(t * 50), 0.3], armR: hang ? [0.3, -0.3] : [1.6 - 0.6 * Math.sin(t * 50), -0.3], fx: hang ? ['sweat'] : [], mouth: fall > 0 ? 0.8 : 0 });
  pop(S.T.plek, t, 146.25, V(0, 0.55, 0.7), { dur: 0.8, size: 0.32 });
  S.dust.update(t, () => V(0, 0.03, 0.4), { on: flat && t < 146.9 ? 1 : 0, opacity: 0.4, rise: 0.3, drift: [0, 0, 0.2], grow: 2, sizeMul: 0.4 });
  if (flat) S.stars.swirl(V(0, 0.15, 0.4), t, { r: 0.45, h: 0.15, size: 0.07 }); else S.stars.hide();
  const d = hang ? orbit(c, V(0, y + 0.85, 0.4), 0, 1.3, y + 0.9) : orbit(c, V(0, lerp(0.8, y + 0.8, 0.7), 0.4), lerp(-10, 10, range(t, 143.6, 147.8)), 2.6, 0.9, { s: shake(t, flat ? 2 * (1 - range(t, 146.25, 146.6)) : 0.3) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.6, exposure: 1.05, grade: { sat: hang ? 0.7 : 1.15, tint: [1.04, 1.0, 0.96] }, fx: { flash: whip(lt) * 0.5, impact: flick(t, 146.25, 0.07), zoom: pulse(t, 146.25, 0.3) * 0.8, zoomC: [0.5, 0.62] } };
});
// she steps OUT of the mamak TV — he runs for the hug — she pops back in — he hugs the UNCLE, who puckers up
const s33 = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.T.ehh, ...S.tw.sprites, ...S.hearts.sprites]);
  on(S, 'abang', 'uncle', 'putri');
  const outK = easeOut(range(t, 147.9, 148.4)), back = t > 149.4, hug = t > 149.6;
  S.tv.set(back || outK < 0.5 ? 'ad' : 'static', { t: PH(t) }); S.tv.light.intensity = 3;
  const pu = C('putri'); pu.group.visible = !back && outK > 0; pu.group.position.set(-1.25, 0, -0.2); pu.group.scale.setScalar(0.001 + outK * (1 - range(t, 149.2, 149.4)));
  pu.set({ ph: PH(t), facing: 0.5, expr: 'happy', wink: 1, armR: [2.0, -0.5], armL: [-2.0, 0.5], wind: 0.5, windDir: 1, bgSparkle: 0.8 });
  const ab = C('abang'), un = C('uncle');
  const run = range(t, 148.3, 149.6), ph = t * 0.6, s = Math.sin(ph * Math.PI * 2);
  ab.group.position.set(lerp(1.5, 0.25, easeOut(run)), 0, 0.5);
  if (!hug) ab.set({ ph: PH(t), facing: -0.7, expr: 'love', legL: [0.5 * s, -0.3 * Math.max(0, s)], legR: [-0.5 * s, -0.3 * Math.max(0, -s)], armL: [-2.0, 0.2], armR: [2.0, -0.2], bob: Math.round(-14 * Math.abs(Math.cos(ph * Math.PI * 2))), heartAhoge: true });
  else ab.set({ ph: PH(t), facing: -0.7, expr: t > 150.2 ? 'tiny' : 'bliss', armL: [0.9, 1.2], armR: [-0.9, -1.2], armsFront: true, fx: t > 150.2 ? ['sweat', 'shock'] : ['hearts'], blush: 1 });
  un.group.position.set(hug ? -0.1 : -0.3, 0, hug ? 0.5 : 0.35); un.set({ ph: PH(t), facing: 0.5, expr: hug ? 'kiss' : 'neutral', kiss: hug ? +easeOut(range(t, 150.0, 150.6)).toFixed(2) * 0.6 : 0, blush: hug ? 1.2 : 0.3, prop: hug ? null : 'cup', armR: [0.4, -1.2], fx: hug ? ['hearts'] : [] });
  pop(S.T.ehh, t, 150.25, V(0.1, 1.45, 0.7), { dur: 0.9, size: 0.3 });
  if (outK > 0 && !back) S.tw.burst(V(-1.25, 0.8, -0.2), t - 147.9, { spread: 1.0, size: 0.1, life: 0.8 }); else if (back) S.tw.burst(V(-1.25, 0.8, -0.2), t - 149.3, { spread: 0.8, size: 0.1, life: 0.6 }); else S.tw.hide();
  S.hearts.float(V(0.1, 0.8, 0.5), t, { w: 0.8, h: 1.0, d: 0.3, size: 0.06, speed: 0.4, op: hug ? 1 : 0 });
  const k = easeInOut(range(t, 147.8, 151.2));
  const d = orbit(c, V(lerp(-0.6, 0.05, k), 0.82, 0.4), lerp(25, -18, k), lerp(2.8, 1.8, k), 0.9, { s: shake(t, hug ? 0.8 : 0.3) });
  face(c, 'abang', 'uncle', 'putri'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.7, exposure: 1.05, grade: { sat: 1.15, tint: [1.06, 1.0, 0.95] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 147.9, 0.2) * 0.4, love: hug ? 0.4 : 0.6, zoom: pulse(t, 150.25, 0.3) * 0.8, focus: t > 150.2 ? 0.5 : 0 } };
});
// her hair flip slaps him — PAP!! — he spins off into the distance and becomes a twinkling star
const s34 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 0.9 + i * 2) * 1.5, 0, Math.cos(t * 0.7 + i) * 0.8); l.intensity = 30; });
  S.ped.visible = false; S.bottle.visible = false;
  show(S, [S.T.pap, S.flare, ...S.stars.sprites]);
  on(S, 'abang', 'putri'); const ab = C('abang'), pu = C('putri');
  const fl = easeInOut(range(t, 151.4, 151.9)), hit = t > 151.85, fly = range(t, 151.9, 153.2);
  pu.group.position.set(-0.35, 0, 0); pu.set({ ph: PH(t), facing: -0.4, expr: hit ? 'joy' : 'happy', flip: +(fl * (1 - range(t, 152.3, 152.9))).toFixed(2), windDir: 1, armR: [2.6, -0.4], tilt: 0.12 * fl });
  ab.group.position.set(lerp(0.45, 2.2, easeOut(fly)), lerp(0, 1.9, easeOut(fly)), lerp(0.1, -5, easeOut(fly))); ab.mesh.rotation.z = -fly * 12; ab.shadow.visible = !hit;
  ab.set({ ph: PH(t), facing: -0.6, expr: hit ? 'dizzy' : 'love', squashX: hit && fly < 0.1 ? 1.3 : 1, armL: hit ? [-2.6, 0.3] : [-0.3, 0.3], armR: hit ? [2.6, -0.3] : [0.3, -0.3], heartAhoge: !hit, scratch: hit ? 0.6 : 0 });
  pop(S.T.pap, t, 151.88, V(0.45, 1.2, 0.3), { dur: 0.9, size: 0.36 });
  const tw = t > 153.2; S.flare.visible = tw; S.flare.position.set(2.2, 1.9, -5); S.flare.scale.setScalar(tw ? 2.2 * pulse(t, 153.2, 0.9) + 0.01 : 0.01);
  if (tw) S.stars.burst(V(2.2, 1.9, -5), t - 153.2, { spread: 0.9, size: 0.2, life: 0.9 }); else S.stars.hide();
  const d = orbit(c, V(lerp(0.1, 0.9, easeInOut(range(t, 151.9, 152.8))), lerp(0.85, 1.3, range(t, 151.9, 152.8)), lerp(0, -1.5, range(t, 151.9, 152.8))), lerp(-6, 8, range(t, 151.2, 154.2)), lerp(2.2, 3.2, range(t, 151.9, 152.8)), 0.95, { s: shake(t, 0.3 + pulse(t, 151.9, 0.4) * 4) });
  face(c, 'putri'); ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 0.9, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 0.97, 1.03] }, fx: { flash: whip(lt) * 0.5, impact: flick(t, 151.88, 0.08), zoom: pulse(t, 151.88, 0.3), speed: fly > 0 && fly < 1 ? 0.35 : 0 } };
});
// the packshot: the KILAU bottle on the pedestal, the shine sweep... and the whole gang pops in for the ad pose
const s35 = shot(STUDIO, (S, c, lt, t) => {
  S.spots.forEach((l, i) => { l.target.position.set(Math.sin(t * 1.2 + i * 2) * 0.8, 0, Math.cos(t * 0.9 + i) * 0.6); l.intensity = 40 + 30 * bpulse(t + i * 0.16, 6); });
  S.ped.visible = true; S.bottle.visible = true;
  show(S, [S.ped, S.bottle, S.rays.group, S.T.ting, ...S.tw.sprites, ...S.stars.sprites]);
  const gangOn = t > 155.8;
  if (gangOn) on(S, 'putri', 'abang', 'cat', 'rooster');
  S.ped.position.set(0, 0, 0); S.ped.rotation.y = t * 0.6; S.bottle.position.set(0, 0.18, 0); S.bottle.rotation.set(0, t * 0.9, 0); S.bottle.scale.setScalar(2.2 * (1 + 0.04 * bpulse(t)));
  if (gangOn) {
    const pk = (t0) => +P.popScale(range(t, t0, t0 + 0.3)).toFixed(3);
    const pu = C('putri'); pu.group.position.set(-0.85, 0, 0.1); pu.group.scale.setScalar(pk(155.8)); pu.set({ ph: PH(t), facing: 0.4, expr: 'happy', wink: 1, armR: [2.6, -0.5], armL: [-0.4, 0.3], bgSparkle: 1 });
    const ab = C('abang'); ab.group.position.set(0.85, 0, 0.1); ab.group.scale.setScalar(pk(155.95)); ab.set({ ph: PH(t), facing: -0.4, expr: 'joy', bandage: true, prop: 'thumb', armR: [-1.2, -1.2], armL: [-0.3, 0.3], fx: ['sparkle'], mouth: 0.6 });
    const ct = C('cat'); ct.group.position.set(-0.4, 0, 0.75); ct.group.scale.setScalar(0.5 * pk(156.1)); ct.set({ ph: PH(t), pose: 'stand', expr: 'happy', arms: [0.4, -2.6] });
    const ro = C('rooster'); ro.group.position.set(0.4, 0, 0.75); ro.group.scale.setScalar(0.62 * pk(156.25)); ro.set({ ph: PH(t), facing: -1, expr: 'happy', shades: true });
  }
  pop(S.T.ting, t, 156.4, V(0, 1.6, 0.4), { dur: 1.0, size: 0.3 });
  S.rays.group.position.set(0, 5.5, -1.0); S.rays.update(t, 1);
  S.tw.swirl(V(0, 0.2, 0), t, { r: 0.6, h: 1.6, size: 0.08, op: 1 });
  if (gangOn) S.stars.burst(V(0, 0.9, 0.3), t - 155.8, { spread: 1.6, size: 0.08, life: 1.0 }); else S.stars.hide();
  const k = easeInOut(range(t, 154.2, 155.8)), w = easeInOut(range(t, 155.6, 156.3));
  const d = orbit(c, V(0, lerp(0.7, 0.75, w), 0), lerp(25, 0, k), lerp(1.3, 3.0, w), lerp(0.6, 0.9, w), { lookDy: 0 });
  if (gangOn) face(c, 'putri', 'abang', 'cat', 'rooster'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: gangOn ? 0.55 : 0.9, exposure: gangOn ? 1.0 : 1.08, grade: { sat: 1.2, tint: [1.06, 0.97, 1.03] }, fx: { flash: whip(lt) * 0.5 + pulse(t, 155.8, 0.25) * 0.6, shine: lerp(-1.4, 1.6, range(t, 154.6, 155.3)) + (t > 156.6 ? lerp(-3, 0, 1) : 0), love: gangOn ? 0.4 : 0 } };
});
// the mamak cheers — confetti
const s36 = shot(MAMAK, (S, c, lt, t) => {
  show(S, [S.T.yay, ...S.conf.items]);
  on(S, 'abang', 'uncle', 'cat', 'mak');
  S.tv.set('pack', { t: PH(t) }); S.tv.light.intensity = 2;
  [['abang', -0.4, 0.2], ['uncle', 0.5, 0.1], ['mak', 1.2, -0.3]].forEach(([k, x, z]) => { const cd = C(k); cd.group.position.set(x, 0, z); cd.set({ ph: PH(t), expr: 'joy', mouth: 0.7, ...dance(t, 'clap'), facing: -0.5 }); });
  const ct = C('cat'); ct.group.position.set(0.0, 0, 0.8); ct.group.scale.setScalar(0.5); ct.set({ ph: PH(t), pose: 'stand', expr: 'laugh', arms: [2.6, -2.6], bob: bounce(t, 1) });
  party(S, t, V(0, 0, 0), 1);
  S.conf.update(t - 158.0, V(0.2, 0, 0.2), { w: 4, h: 3 });
  pop(S.T.yay, t, 158.15, V(0.3, 1.65, 0.3), { dur: 1.7, size: 0.34 });
  const d = orbit(c, V(0.3, 0.85, 0.1), lerp(-15, 5, range(t, 158, 160)), 2.6, 0.9, { s: shake(t, 0.6) });
  face(c, 'abang', 'uncle', 'cat', 'mak'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.004), bloom: 0.8, exposure: 1.05, grade: { sat: 1.2, tint: [1.06, 1.0, 0.98] }, fx: { flash: whip(lt) * 0.5, zoom: bpulse(t, 10) * 0.2 } };
}, 34);

// ======================= OUTRO (160 - end) =======================
// she floats away on a cloud into the sunset, waving; he runs after her crying waterfall tears; Oyen pats his back
const s37 = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.seat, ...S.tw.sprites]);
  on(S, 'putri', 'abang', 'cat');
  S.sun.position.set(-2.5, 1.0, -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t) });
  const dr = easeIn(range(t, 160.6, 164.2));
  const pu = C('putri'); pu.group.position.set(lerp(0.4, 1.8, dr), 0.35 + dr * 2.4, lerp(-0.4, -3.5, dr)); pu.shadow.visible = false;
  pu.set({ ph: PH(t), facing: -0.3, expr: 'happy', sit: 60, legL: [1.2, -1.2], legR: [1.3, -1.3], armR: [2.6 + 0.35 * Math.sin(t * 7), -0.4], armL: [-0.3, 0.3], wind: 0.4, windDir: 1 });
  S.seat.position.copy(pu.group.position).add(V(0, 0.08, 0.12)); S.seat.scale.setScalar(0.35);
  const ab = C('abang'), ph = t * 0.65, s = Math.sin(ph * Math.PI * 2);
  ab.group.position.set(lerp(-1.4, -0.3, easeOut(range(t, 160, 162))), 0, 0.5);
  ab.set({ ph: PH(t), facing: 0.6, expr: 'cry', tears: 1, legL: [0.4 * s, 0], legR: [-0.4 * s, 0], armR: [2.4 + 0.2 * s, -0.4], armL: [-0.4, 0.3], bob: Math.round(-10 * Math.abs(Math.cos(ph * Math.PI * 2))) });
  const ct = C('cat'); ct.group.position.copy(ab.group.position).add(V(-0.45, 0, 0.05)); ct.group.scale.setScalar(0.5); ct.set({ ph: PH(t), pose: 'stand', expr: 'closed', arms: [0.4, -1.6 + 0.4 * Math.sin(t * 8)], facing: 1 });
  S.tw.along([0, 1, 2, 3].map(i => pu.group.position.clone().add(V(-0.2 + i * 0.15, 0.5, 0))), t, { size: 0.08 });
  const k = easeInOut(range(t, 160, 164.2));
  const d = orbit(c, V(lerp(-0.2, 0.6, k), lerp(0.85, 1.6, k), lerp(0.2, -1.0, k)), lerp(-25, -10, k), lerp(2.8, 4.2, k), lerp(0.7, 1.0, k), { lookDy: k * 0.6 });
  face(c, 'putri', 'abang', 'cat'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: 1.02, grade: { sat: 1.05, tint: [1.12, 0.98, 0.9] }, fx: { flash: whip(lt) * 0.5, vig: 0.45 } };
});
// the dream wobbles... he pokes it... POP
const s38 = shot(DREAM, (S, c, lt, t) => {
  show(S, [S.T.pop, ...S.clouds, ...S.pink.sprites, ...S.tw.sprites]);
  on(S, 'abang'); const ab = C('abang'); ab.group.position.set(0, 0, 0);
  const poke = t > 165.7;
  ab.set({ ph: PH(t), facing: 0.2, expr: poke ? 'worried' : 'sad', armR: poke ? [2.3, 0.2] : [0.3, -0.3], prop: poke ? 'finger' : null, fx: ['question'], tears: poke ? 0 : 0.3 });
  S.clouds.forEach((cl, i) => cl.position.set(-6 + i * 1.2, 2.5 + (i % 3) * 0.8, -4 - (i % 2) * 2));
  S.pink.float(V(0, 0, 0), t, { w: 5, h: 3, d: 3, size: 0.06, speed: 0.2 });
  if (t > 166.8) S.tw.burst(V(0.4, 1.3, 0.4), t - 166.8, { spread: 2.5, size: 0.2, life: 0.5 }); else S.tw.hide();
  pop(S.T.pop, t, 166.8, V(0.35, 1.5, 0.4), { dur: 0.5, size: 0.4 });
  const k = easeInOut(range(t, 164.2, 167.3)), wob = range(t, 164.4, 166.8);
  const d = orbit(c, V(0.1, 0.95, 0), lerp(-8, 8, k), lerp(2.2, 1.5, k), 1.0, { s: shake(t, 0.3 + wob * 1.5) });
  ab.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.005), bloom: 0.8, exposure: 1.05 + easeIn(range(t, 166.8, 167.3)) * 1.5, grade: { sat: 1.0 - wob * 0.4, tint: [1.08, 0.96, 1.0] }, fx: { wave: wob * 2.5, glitch: t > 166.5 ? 0.5 : 0, ca: wob * 0.006, flash: easeIn(range(t, 166.85, 167.3)), flashCol: [1, 1, 1], crack: t > 166.4 ? range(t, 166.4, 166.85) : 0 } };
});
// awake again, hugging the bolster... opens his eyes: MAK's face, in a green face mask with cucumbers, inches away — AAAAAA — his soul leaves his body
const s39 = shot(ROOMD, (S, c, lt, t) => {
  show(S, [S.T.aaa, S.rays.group]);
  on(S, 'abang', 'bol', 'mak');
  const open = t > 168.4, scream = t > 168.9;
  lie(C('abang'), 0.2, 0.66, -0.22); C('abang').set(sleepPose(t, { expr: scream ? 'blank' : open ? 'tiny' : 'sleep', mouth: scream ? 0.95 : 0, soul: scream ? +easeOut(range(t, 169.2, 170.6)).toFixed(2) : 0, fx: scream ? ['shock'] : [], facing: 0.6 }));
  lie(C('bol'), -0.05, 0.6, -0.55); C('bol').group.scale.setScalar(BOL); C('bol').set({ ph: PH(t), face: true, expr: 'happy' });
  const mk = C('mak'); mk.group.position.set(-0.75, 0, -0.8); mk.lift(0.42); mk.shadow.visible = false;
  mk.set({ ph: PH(t), facing: 0.3, expr: 'neutral', mask: true, cucumber: !open || t > 169.6, lean: 0.0, armL: [-0.3, 0.3], armR: [0.3, -0.3], prop: 'ladle', ladleA: 2.9 });
  pop(S.T.aaa, t, 168.95, V(-0.1, 1.2, 0.2), { dur: 1.3, size: 0.34 });
  S.rays.group.position.set(2.2, 3.4, -1.6); S.rays.group.rotation.z = 0.5; S.rays.update(t, 1);
  const d = open ? orbit(c, V(-0.65, 1.0, -0.3), lerp(6, -4, range(t, 168.4, 171)), lerp(1.1, 1.7, easeOut(range(t, 168.9, 169.6))), 1.0, { s: shake(t, scream ? 2 : 0.3) })
    : orbit(c, V(-0.4, 0.75, -0.1), lerp(-5, 5, range(t, 167.3, 168.4)), 1.3, 1.0);
  face(c, 'abang', 'bol', 'mak'); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.007), bloom: 0.6, exposure: 1.05, grade: { sat: 1.08, tint: [1.06, 1.0, 0.92] }, fx: { flash: (1 - range(t, 167.3, 167.7)) + flick(t, 168.4, 0.05) * 0.5, flashCol: [1, 1, 1], impact: flick(t, 168.9, 0.08), zoom: pulse(t, 168.4, 0.3) * 0.35 + pulse(t, 168.9, 0.3) * 0.5, focus: scream ? 0.6 : 0 } };
});
// sunrise together on the rooftop: Abang, the bolster (in a wig and a tiara), Oyen on his head, the rooster crows; the sun winks
const s40 = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.T.kuku, S.T.ting2, ...S.hearts.sprites]);
  on(S, 'abang', 'bol', 'rooster', 'cat');
  const k = easeOut(range(t, 171.0, 175.0));
  S.sun.position.set(-2.5, lerp(0.5, 4.5, k), -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: t > 175.4 && t < 176.2 ? 1 : 0 });
  const ab = C('abang'), bo = C('bol'), ro = C('rooster'), ct = C('cat');
  ab.group.position.set(-0.2, 0, 0); bo.group.position.set(0.22, 0, -0.05); bo.group.scale.setScalar(BOL); ro.group.position.set(0.85, 0, 0.55); ro.group.scale.setScalar(0.65);
  const hugK = easeInOut(range(t, 172.6, 173.4));
  ab.set({ ph: PH(t), facing: 0.2, expr: t > 173.4 ? 'bliss' : 'neutral', blush: 0.9, armR: [lerp(0.3, -1.2, hugK), lerp(-0.3, -1.0, hugK)], armL: [-0.3, 0.3], tilt: 0.12 * hugK, armsFront: true });
  bo.set({ ph: PH(t), wig: true, tiara: true, face: true, expr: 'happy', lashes: true, tilt: -0.1 * hugK });
  ct.group.position.copy(ab.group.position).add(V(0.02, 0, 0.01)); ct.group.scale.setScalar(0.4); ct.lift(1.12 / 0.4); ct.shadow.visible = false; ct.set({ ph: PH(t), pose: 'loaf', expr: 'sleep', facing: 1 });
  const crow = t > 176.4 && t < 177.8 ? 1 : 0; ro.set({ ph: PH(t), crow, facing: -1, bob: crow ? Math.round(Math.sin(t * 30) * 6) : 0 });
  pop(S.T.kuku, t, 176.45, V(1.1, 1.1, 0.8), { dur: 1.4, size: 0.24 }); pop(S.T.ting2, t, 175.45, S.sun.position.clone().add(V(3, 3, 2)), { dur: 0.9, size: 1.2 });
  S.hearts.float(V(0, 0.9, 0), t, { w: 0.8, h: 1.0, d: 0.3, size: 0.06, speed: 0.3, op: t > 173.4 ? 1 : 0 });
  const kk = easeInOut(range(t, 171.0, 179.0));
  const d = orbit(c, V(0.2, lerp(0.8, 1.3, kk), 0), lerp(28, 5, kk), lerp(2.6, 3.6, kk), lerp(0.6, 1.0, kk), { lookDy: 0.25 });
  face(c, 'abang', 'bol', 'rooster'); ct.face(c); followSun(S.scene, V(0, 0, 0));
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: 1.0, grade: { sat: 1.15, tint: [1.12, 0.96, 0.86] }, fx: { flash: whip(lt) * 0.5, vig: 0.4 } };
});
// finale: everyone waves at us... she sparkles in, kisses his cheek — MUAHH — he turns red from chin to crown, steam,
// and faints backwards stiff as a plank, blissful. Heart-shaped iris out.
const s41 = shot(DAWN, (S, c, lt, t) => {
  show(S, [S.sun, S.sunGlow, S.T.muah, ...S.hearts.sprites, ...S.tw.sprites]);
  on(S, 'abang', 'bol', 'rooster', 'cat', 'putri');
  S.sun.position.set(-2.5, 4.5, -20); S.sunGlow.position.copy(S.sun.position); S.sun.userData.set({ ph: PH(t), wink: 0 });
  const wave = Math.sin(t * 7) * 0.4, inK = easeOut(range(t, 181.4, 181.9)), kissed = t > 182.2, faint = range(t, 183.8, 184.3);
  const ab = C('abang'), bo = C('bol'), ro = C('rooster'), ct = C('cat'), pu = C('putri');
  ab.group.position.set(0, 0, 0); ab.group.rotation.z = -faint * 1.0;
  ab.set({ ph: PH(t), facing: kissed ? -0.2 : 0, expr: kissed ? (faint > 0 ? 'bliss' : 'tiny') : 'joy', red: kissed ? +easeInOut(range(t, 182.4, 183.4)).toFixed(2) : 0, lipmark: kissed, fx: kissed ? (faint > 0 ? ['hearts', 'steam'] : ['steam', 'shock']) : [], armR: kissed ? [0.2, -0.2] : [2.6 + wave, -0.4], armL: [-0.3, 0.3], heartAhoge: kissed, mouth: kissed ? 0 : 0.6 });
  bo.group.position.set(-0.6, 0, -0.1); bo.group.scale.setScalar(BOL); bo.set({ ph: PH(t), wig: true, tiara: true, face: true, expr: kissed ? 'love' : 'happy', lashes: true, wink: t > 180.5 && t < 181.2 });
  ro.group.position.set(1.15, 0, 0.3); ro.group.scale.setScalar(0.65); ro.set({ ph: PH(t), facing: -1, expr: faint > 0 ? 'happy' : 'open', crow: faint > 0 ? 1 : 0 });
  ct.group.position.set(-0.3, 0, 0.55); ct.group.scale.setScalar(0.5); ct.set({ ph: PH(t), pose: faint > 0 ? 'laugh' : 'stand', expr: faint > 0 ? 'laugh' : 'happy', arms: [0.4, -2.6 + wave] });
  pu.group.visible = inK > 0; pu.group.position.set(0.5, 0, -0.2); pu.group.scale.setScalar(0.001 + inK * (1 - range(t, 184.6, 185.0)));
  pu.set({ ph: PH(t), facing: -0.8, expr: t > 181.9 && t < 182.5 ? 'kiss' : 'happy', kiss: t > 181.9 && t < 182.5 ? 0.25 : 0, wink: t > 182.5 ? 1 : 0, armR: [-0.5, -0.8], armL: [-2.4, 0.4], lean: t > 181.9 && t < 182.5 ? -0.12 : 0, bgSparkle: 0.8 });
  pop(S.T.muah, t, 182.15, V(0.25, 1.35, 0.4), { dur: 1.2, size: 0.28 });
  if (inK > 0 && t < 182.4) S.tw.burst(V(0.42, 0.8, 0.12), t - 181.4, { spread: 0.9, size: 0.1, life: 0.8 }); else if (t > 184.6) S.tw.burst(V(0.42, 0.8, 0.12), t - 184.6, { spread: 0.9, size: 0.1, life: 0.7 }); else S.tw.hide();
  S.hearts.float(V(0, 0.8, 0), t, { w: 1.6, h: 1.4, d: 0.4, size: 0.07, speed: 0.35, op: kissed ? 1 : 0.3 });
  const k = easeInOut(range(t, 179.0, 182.0)), cl = easeInOut(range(t, 182.0, 183.0));
  const d = orbit(c, V(lerp(0, 0.12, cl), lerp(0.75, 0.78, cl), 0), lerp(-8, -14, k), lerp(3.0, 2.5, cl), 0.85, { lookDy: 0.05 });
  face(c, 'abang', 'bol', 'rooster', 'cat', 'putri'); followSun(S.scene, V(0, 0, 0));
  const ir = easeInOut(range(t, 185.0, 187.3)), irC = [0.66, 0.4];
  return { dof: DOF(d, 0.003), bloom: 1.0, exposure: 1.02, grade: { sat: 1.15, tint: [1.1, 0.97, 0.9] }, fx: { flash: whip(lt) * 0.5, love: kissed ? 0.7 : 0, zoom: pulse(t, 182.2, 0.3) * 0.35, iris: t > 185.0 ? [irC[0], irC[1], lerp(1.2, 0.0, ir)] : null, irisHeart: true, vig: 0.4 } };
});

const T = [0, 6, 12, 18, 22.8, 30.4, 38.2, 42.2, 45.8, 50.8, 55.8, 58.4, 62.2, 64.6, 66.4, 70.2, 73.8, 77.6, 81.4, 85.4, 89.2, 93.0, 95.4, 103.1, 110.8, 118.5, 123.4,
  127.8, 132.0, 136.0, 139.8, 143.6, 147.8, 151.2, 154.2, 158.0, 160.0, 164.2, 167.3, 171.0, 179.0, DUR + 1];
const ORDER = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27,
  s28, s29, s30, s31, s32, s33, s34, s35, s36, s37, s38, s39, s40, s41];
if (ORDER.length !== T.length - 1) console.error('shot table mismatch', ORDER.length, T.length);
export const SHOTS = ORDER.map((build, i) => ({ start: T[i], end: T[i + 1], build }));
