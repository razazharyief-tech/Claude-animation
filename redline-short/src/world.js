// Real-world sets built from CC0 Poly Haven assets: a sunny roadside (own asphalt + verges, HDRI backdrop) and a garage (ground-projected HDRI).
import * as THREE from 'three';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { rng } from './textures.js';
import { V } from './anim.js';

export const A = {};                                 // filled by preload() in shots.js
export const SUN_ROAD = V(0.634, 0.62, 0.461).normalize();
export const SUN_GARAGE = V(-0.579, 0.752, -0.314).normalize();

// keep the shadow camera on the subject: call every frame with the point of interest
export function followSun(scene, at, dir, dist = 25) {
  const k = scene.userData.key; k.target.position.copy(at); k.position.copy(at).addScaledVector(dir, dist); k.target.updateMatrixWorld();
}
function baseLight(scene, env, envI, sunDir, sunI, sunCol, extent) {
  scene.userData.sky.visible = false;
  scene.environment = env; scene.environmentIntensity = envI;
  const key = scene.userData.key; key.color.set(sunCol); key.intensity = sunI; key.shadow.radius = 3;
  const c = key.shadow.camera; c.left = c.bottom = -extent; c.right = c.top = extent; c.near = 1; c.far = 60; c.updateProjectionMatrix();
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.12; if (o.isDirectionalLight && o !== key) o.intensity = 0; if (o.material?.isShadowMaterial) o.visible = false; });
  followSun(scene, V(0, 0, 0), sunDir);
}
// texture-space motion blur along U for a fast-moving ground (uSmear in UV units)
function smearable(mat) {
  mat.userData.smear = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSmear = mat.userData.smear;
    sh.fragmentShader = 'uniform float uSmear;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 sampledDiffuseColor = texture2D(map, vMapUv);
      if (uSmear > 0.0005) { for (int i = 0; i < 8; i++) { float f = (float(i) + 0.5) / 8.0 - 0.5; sampledDiffuseColor += texture2D(map, vMapUv + vec2(uSmear * f, 0.0)); } sampledDiffuseColor /= 9.0; }
      diffuseColor *= sampledDiffuseColor;`);
  };
  return mat;
}
const rep = (t, x, y) => { t = t.clone(); t.repeat.set(x, y); t.anisotropy = window.QUALITY?.aniso ?? 4; t.needsUpdate = true; return t; };

export const CHUNKS = [];
function instanced(scene, root, pts, castShadow = false, chunk = 8) {
  // split into x-chunks with real bounding spheres so off-screen clumps are culled (vertex cost dominates on CPU GL)
  root.updateMatrixWorld(true);
  const groups = new Map(); for (const p of pts) { const k = Math.floor(p.x / chunk); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const m = o.material;
    if (m.map) m.map.anisotropy = 4; m.alphaTest = m.alphaTest || 0.4; m.side = THREE.DoubleSide; m.envMapIntensity = 0.9;
    for (const ps of groups.values()) {
      const im = new THREE.InstancedMesh(g, m, ps.length), mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
      ps.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, p.ry, 0)); mtx.compose(V(p.x, 0, p.z), q, V(p.s, p.s * (p.sy || 1), p.s)); im.setMatrixAt(i, mtx); });
      im.computeBoundingSphere(); im.castShadow = castShadow; im.receiveShadow = true; im.frustumCulled = true; scene.add(im); CHUNKS.push(im);
    }
  });
}

// road along x. Lanes: near lane centre z = +1.8, far lane z = -1.8. Returns { road, setSmear(v) }
export function roadWorld(scene, { x0 = -80, x1 = 120, grass = 1, lamps = true, bgRot = 0 } = {}) {
  baseLight(scene, A.roadEnv, 0.85, SUN_ROAD, 2.8, 0xfff0dc, 9);
  scene.background = A.roadBg; scene.backgroundRotation = new THREE.Euler(0, bgRot, 0); scene.backgroundIntensity = 1.0;
  scene.environmentRotation = new THREE.Euler(0, bgRot, 0);
  scene.fog = new THREE.FogExp2(0xc9d6e2, 0.006);
  const L = x1 - x0, cx = (x0 + x1) / 2, q = window.QUALITY?.grass ?? 1;
  const roadMat = smearable(new THREE.MeshStandardMaterial({ map: rep(A.asphalt.map, L / 4, 9 / 4), normalMap: rep(A.asphalt.normalMap, L / 4, 9 / 4), roughnessMap: rep(A.asphalt.roughnessMap, L / 4, 9 / 4), color: 0xb8b8b8 }));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(L, 9), roadMat); road.rotation.x = -Math.PI / 2; road.position.set(cx, 0, 0); road.receiveShadow = true; scene.add(road);
  const paint = new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.7 });
  for (const z of [-4.1, 4.1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.14), paint); m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.004, z); m.receiveShadow = true; scene.add(m); }
  const n = Math.floor(L / 9), dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(3, 0.13).rotateX(-Math.PI / 2), paint, n), mt = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { mt.makeTranslation(x0 + i * 9 + 1.5, 0.004, 0); dash.setMatrixAt(i, mt); } dash.receiveShadow = true; scene.add(dash);
  const vergeMat = smearable(new THREE.MeshStandardMaterial({ map: rep(A.grass.map, L / 6, 40 / 6), normalMap: rep(A.grass.normalMap, L / 6, 40 / 6), color: 0xd8e0c8 }));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L * 3, 400), vergeMat); m.rotation.x = -Math.PI / 2; m.position.set(cx, -0.01, s * (4.5 + 200)); m.receiveShadow = true; scene.add(m); }
  // kerb strips
  const kerb = new THREE.MeshStandardMaterial({ color: 0x9c9a94, roughness: 0.9 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.3), kerb); m.position.set(cx, 0.06, s * 4.65); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const r = rng(11);
  if (grass > 0 && A.grass_medium_01) {
    const pts = []; for (let i = 0; i < Math.round(1500 * grass * q); i++) pts.push({ x: x0 + r() * L, z: -(4.9 + r() * 7), ry: r() * 6.28, s: 0.8 + r() * 0.8 });
    instanced(scene, A.grass_medium_01, pts);
    const sh = []; for (let i = 0; i < Math.round(L / 7); i++) sh.push({ x: x0 + r() * L, z: -(9 + r() * 10), ry: r() * 6.28, s: 1.2 + r() * 1.2 });
    instanced(scene, A.shrub_01, sh, true);
  }
  if (lamps) {                                        // street lamps: real parallax / speed cue
    const metal = new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.8, roughness: 0.35 });
    for (let x = x0 + 10; x < x1; x += 32) {
      const g = new THREE.Group(); g.position.set(x, 0, -5.4);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 7, 12), metal); pole.position.y = 3.5;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), metal); arm.rotation.x = Math.PI / 2; arm.position.set(0, 6.9, 0.8);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.6), metal); head.position.set(0, 6.85, 1.6);
      [pole, arm, head].forEach(m => { m.castShadow = true; g.add(m); }); scene.add(g);
    }
  }
  return { road, setSmear(v) { roadMat.userData.smear.value = v * L / 4 / L; vergeMat.userData.smear.value = v * L / 6 / L; roadMat.normalScale.setScalar(1 - Math.min(1, Math.abs(v) * 0.3)); } };
}

// garage: ground-projected HDRI (real floor, walls and parallax); subject near the origin
export function garageWorld(scene, { rot = 0 } = {}) {
  baseLight(scene, A.garageEnv, 1.0, SUN_GARAGE, 1.4, 0xfff4e4, 3);
  const sky = new GroundedSkybox(A.garageBg, 1.6, 30, 160); sky.position.y = 1.6 - 0.01; sky.rotation.y = rot; sky.material.toneMapped = false; sky.material.fog = false; scene.add(sky);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ color: 0x1a1410, opacity: 0.5 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.002; fl.receiveShadow = true; scene.add(fl);
  scene.environmentRotation = new THREE.Euler(0, rot, 0);
  return { sky };
}

// soft smoke / dust puff sprite
let _puff = null;
export function puffTexture() {
  if (_puff) return _puff;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 7; i++) { const x = 40 + (i * 37) % 50, y = 40 + (i * 23) % 50, gr = g.createRadialGradient(x, y, 0, x, y, 44); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  _puff = new THREE.CanvasTexture(c); return _puff;
}
// a stream of puffs emitted from a moving point; update(t, emitterWorldPos(t), {rate, color, opacity, rise, drift})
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
        s.material.opacity = on * opacity * Math.sin(Math.PI * Math.min(1, k)) * (k < 1 ? 1 : 0);
        if (col) s.material.color.set(col);
        s.material.rotation = i * 1.7 + age;
      });
    },
  };
}
