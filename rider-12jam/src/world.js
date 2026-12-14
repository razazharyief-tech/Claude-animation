// Real-world sets from CC0 Poly Haven HDRIs, ground-projected so the 2D cards stand on a real floor:
// COURT = a tiled courtyard outside a yellow house (palms, carport) ; GARDEN = an open suburban lawn.
// Plus the wind FX: swoosh streaks, tumbling leaves, dust puffs.
import * as THREE from 'three';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { rng } from './textures.js';
import { V } from './anim.js';

export const A = {};                                 // filled by preload() in shots.js

// sun directions measured from the HDR files (brightest lobe), before the set's own yaw is applied
export const SUN_RAW = {};
export function sunFor(name, rot) { return (SUN_RAW[name] || V(0.4, 0.8, 0.4)).clone().applyAxisAngle(V(0, 1, 0), rot).normalize(); }

// keep the shadow camera on the subject: call every frame with the point of interest
export function followSun(scene, at, dir = scene.userData.sunDir, dist = 25) {
  const k = scene.userData.key; k.target.position.copy(at); k.position.copy(at).addScaledVector(dir, dist); k.target.updateMatrixWorld();
}

// ground-projected HDRI set. height = camera height of the capture, radius = how far the floor reaches
export function groundedWorld(scene, name, { rot = 0, height = 1.6, radius = 40, envI = 1.0, sunI = 2.2, sunCol = 0xfff1de, extent = 5, shadowOpacity = 0.5, tint = null } = {}) {
  scene.userData.sky.visible = false;
  scene.environment = A[name + 'Env']; scene.environmentIntensity = envI; scene.environmentRotation = new THREE.Euler(0, rot, 0);
  const key = scene.userData.key; key.color.set(sunCol); key.intensity = sunI; key.shadow.radius = 3;
  const c = key.shadow.camera; c.left = c.bottom = -extent; c.right = c.top = extent; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.15; if (o.isDirectionalLight && o !== key) o.intensity = 0; if (o.material?.isShadowMaterial) o.visible = false; });
  const sky = new GroundedSkybox(A[name + 'Bg'], height, radius, 128); sky.position.y = height - 0.01; sky.rotation.y = rot;
  sky.material.toneMapped = false; sky.material.fog = false; scene.add(sky);
  if (tint) sky.material.color.setRGB(...tint);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: 0x1a1410, opacity: shadowOpacity }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = 0.002; fl.receiveShadow = true; scene.add(fl);
  scene.userData.sunDir = sunFor(name, rot);
  followSun(scene, V(0, 0, 0));
  return { sky, floor: fl };
}

// load a Poly Haven model clone with shadows on, scaled to a target height (m)
export function model(name, { h, s, castShadow = true } = {}) {
  const m = A[name].clone(true);
  m.traverse(o => { if (o.isMesh) { o.castShadow = castShadow; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
  const box = new THREE.Box3().setFromObject(m), size = box.getSize(V(0, 0, 0));
  const k = s ?? (h ? h / size.y : 1); m.scale.multiplyScalar(k);
  const b2 = new THREE.Box3().setFromObject(m); m.position.y -= b2.min.y;
  const g = new THREE.Group(); g.add(m); g.userData.size = b2.getSize(V(0, 0, 0)); return g;
}

// ---------------- sprites ----------------
function canvasSprite(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, ...opts });
}
let _puff = null;
export function puffTexture() {
  if (_puff) return _puff;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) { const x = 40 + (i * 37) % 50, y = 40 + (i * 23) % 50, gr = g.createRadialGradient(x, y, 0, x, y, 44); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  _puff = new THREE.CanvasTexture(c); return _puff;
}
// a stream of puffs from a moving point; update(t, emitterWorldPos(t), {on, opacity, rise, drift, grow, col, sizeMul})
export function smokeTrail(scene, { n = 24, color = 0xcfd2d6, size = 0.5, life = 1.4 } = {}) {
  const sprites = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), color, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });
  return {
    sprites,
    update(t, src, { on = 1, opacity = 0.6, rise = 0.25, drift = [-1.5, 0, 0], grow = 2.5, col, sizeMul = 1 } = {}) {
      sprites.forEach((s, i) => {
        const age = ((t - i * life / n) % life + life) % life, born = t - age, k = age / life;
        const p = src(born);
        s.position.set(p.x + drift[0] * age, p.y + rise * age + 0.6 * age * age * 0.2, p.z + drift[2] * age);
        s.scale.setScalar(size * sizeMul * (0.4 + grow * k));
        s.material.opacity = on * opacity * Math.sin(Math.PI * Math.min(1, k));
        if (col) s.material.color.set(col);
        s.material.rotation = i * 1.7 + age;
        s.visible = s.material.opacity > 0.003;
      });
    },
  };
}

// cartoon wind: white swoosh lines with a curl, flying along dir through a box around `at`
const SWOOSH = (curl) => (g, w, h) => {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => {
    g.beginPath(); g.moveTo(20, h * 0.62);
    g.bezierCurveTo(w * 0.35, h * 0.5, w * 0.62, h * 0.66, w * 0.78, h * 0.5);
    if (curl) { g.bezierCurveTo(w * 0.9, h * 0.36, w * 0.82, h * 0.12, w * 0.72, h * 0.22); g.bezierCurveTo(w * 0.64, h * 0.3, w * 0.7, h * 0.42, w * 0.78, h * 0.4); }
    else g.lineTo(w - 20, h * 0.46);
  };
  const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.35, 'rgba(255,255,255,.95)'); grd.addColorStop(1, 'rgba(255,255,255,1)');
  path(); g.strokeStyle = 'rgba(70,110,150,.35)'; g.lineWidth = 22; g.stroke();
  path(); g.strokeStyle = grd; g.lineWidth = 12; g.stroke();
};
export function windStreaks(scene, { n = 14, seed = 3 } = {}) {
  const mats = [canvasSprite(512, 160, SWOOSH(true)), canvasSprite(512, 160, SWOOSH(false))], R = rng(seed);
  const items = Array.from({ length: n }, (_, i) => {
    const s = new THREE.Sprite(mats[i % 2].clone()); s.center.set(0.5, 0.5); scene.add(s);
    return { s, y: R(), z: R(), ph: R(), sp: 0.7 + R() * 0.6, sc: 0.7 + R() * 0.6 };
  });
  return {
    sprites: items.map(i => i.s),
    // at = centre, dir = +1/-1 along x (or a Vector3), len = travel length, box = [h, depth]
    update(t, { on = 1, at = V(0, 1, 0), dir = 1, len = 8, box = [1.8, 3], speed = 7, size = 0.9, period = 1.4, wobble = 0.15 } = {}) {
      for (const it of items) {
        const k = ((t / period * it.sp + it.ph) % 1 + 1) % 1, x = (k - 0.5) * len;
        it.s.position.set(at.x + dir * x, at.y + (it.y - 0.5) * box[0] + Math.sin(t * 3 + it.ph * 9) * wobble, at.z + (it.z - 0.5) * box[1]);
        it.s.scale.set(size * 1.6 * it.sc, size * 0.5 * it.sc, 1);
        it.s.material.rotation = dir < 0 ? Math.PI : 0;
        it.s.material.opacity = on * Math.sin(Math.PI * k) ** 0.7;
        it.s.visible = it.s.material.opacity > 0.01;
      }
    },
  };
}
// tumbling leaves blown along x
const LEAF = (fill, vein) => (g, w, h) => {
  g.translate(w / 2, h / 2); g.rotate(-0.5);
  g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(-5, -34, 50, 0); g.quadraticCurveTo(-5, 34, -50, 0); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b2026'; g.stroke();
  g.beginPath(); g.moveTo(-56, 0); g.lineTo(44, 0); g.strokeStyle = vein; g.lineWidth = 4; g.stroke();
};
export function leaves(scene, { n = 30, seed = 7 } = {}) {
  const mats = [LEAF('#6aa83e', '#3d6e22'), LEAF('#9cc24a', '#5b7e25'), LEAF('#e0a83a', '#9a6a1c'), LEAF('#b8742e', '#6e4318')].map(f => canvasSprite(128, 128, f));
  const R = rng(seed);
  const items = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(mats[i % 4].clone()); scene.add(s); return { s, y: R(), z: R(), ph: R(), sp: 0.6 + R() * 0.8, spin: (R() - 0.5) * 14, sc: 0.7 + R() * 0.6 }; });
  return {
    sprites: items.map(i => i.s),
    update(t, { on = 1, at = V(0, 1, 0), dir = 1, len = 9, box = [2.2, 3], period = 2.2, size = 0.14, rest = 0 } = {}) {
      for (const it of items) {
        const k = ((t / period * it.sp + it.ph) % 1 + 1) % 1, x = (k - 0.5) * len;
        const y = at.y + (it.y - 0.5) * box[0] + Math.sin(t * 4 * it.sp + it.ph * 20) * 0.25;
        // rest = 1: leaves lie still on the ground where they are
        it.s.position.set(at.x + dir * x * (1 - rest) + (it.ph - 0.5) * len * rest, rest ? 0.02 : y, at.z + (it.z - 0.5) * box[1]);
        it.s.scale.setScalar(size * it.sc);
        it.s.material.rotation = it.spin * t * (1 - rest) + it.ph * 6;
        it.s.material.opacity = on * (rest ? 1 : Math.min(1, Math.sin(Math.PI * k) * 3));
        it.s.visible = it.s.material.opacity > 0.01;
      }
    },
  };
}
