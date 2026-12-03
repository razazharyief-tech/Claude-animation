// 5 s "real world" demo: a flat 2D character walking through a photographic 3D farm (CC0 Poly Haven assets),
// with a ground-projected HDRI (real parallax), 3D grass/plants, matched sun shadows and strong depth of field.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { human, OTTO, walk } from './chars2d.js';
import { rng } from './textures.js';
import { lerp, smooth, easeInOut, range, V, cam, place, shake } from './anim.js';
import { CAPTIONS as CAPS } from './captions.js';

export const DURATION = 5.0;
export const CAPTIONS = CAPS.filter(c => c[0] < 4.2).map((c, i, a) => (i === a.length - 1 ? [c[0], c[1], 4.9] : c));
export const FADES = [];

const A = {};
const SUN = V(0.742, 0.634, 0.215);
export async function preload(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const hdr = await new RGBELoader().loadAsync('assets/hdri/belfast_farmhouse_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  A.env = pm.fromEquirectangular(hdr).texture;
  A.bg = await new THREE.TextureLoader().loadAsync('assets/hdri/belfast_farmhouse_tonemapped.jpg');
  A.bg.mapping = THREE.EquirectangularReflectionMapping; A.bg.colorSpace = THREE.SRGBColorSpace; A.bg.anisotropy = 8;
  const gl = new GLTFLoader();
  for (const m of ['grass_medium_01', 'grass_medium_02', 'shrub_01', 'dandelion_01', 'fern_02']) A[m] = (await gl.loadAsync(`assets/models/${m}/${m}.gltf`)).scene;
  const tl = new THREE.TextureLoader();
  const tex = async (f, srgb) => { const t = await tl.loadAsync(`assets/textures/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  A.mud = { map: await tex('brown_mud_dry_Diffuse.jpg', true), normalMap: await tex('brown_mud_dry_nor_gl.jpg'), roughnessMap: await tex('brown_mud_dry_Rough.jpg') };
  A.grass = { map: await tex('aerial_grass_rock_Diffuse.jpg', true), normalMap: await tex('aerial_grass_rock_nor_gl.jpg') };
}

// every mesh in a glTF scene as {geometry, material} (world transform baked) for instancing
function parts(root) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); out.push({ g, m: o.material }); } });
  return out;
}
function scatter(scene, root, pts, { castShadow = window.QUALITY?.grassShadow ?? true } = {}) {
  const ps = parts(root);
  for (const { g, m } of ps) {
    if (m.map) m.map.anisotropy = 8; m.alphaTest = m.alphaTest || 0.4; m.side = THREE.DoubleSide; m.envMapIntensity = 0.9;
    const im = new THREE.InstancedMesh(g, m, pts.length); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
    pts.forEach((p, i) => { q.setFromEuler(new THREE.Euler(0, p.ry, 0)); mtx.compose(V(p.x, 0, p.z), q, V(p.s, p.s * (p.sy || 1), p.s)); im.setMatrixAt(i, mtx); });
    im.castShadow = castShadow; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
}
// soft-edged textured ground patch (blends into the projected HDRI ground)
function softPatch(w, d, mat, rep, edge = 0.35) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 128 * (1 - edge), 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const alpha = new THREE.CanvasTexture(c);
  for (const k of ['map', 'normalMap', 'roughnessMap']) if (mat[k]) { mat[k] = mat[k].clone(); mat[k].repeat.set(...rep); mat[k].needsUpdate = true; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ ...mat, alphaMap: alpha, transparent: true, depthWrite: false, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

function shot({ makeStage }) {
  const scene = makeStage({ shadowSize: 7 });
  scene.userData.sky.visible = false;
  scene.environment = A.env; scene.environmentIntensity = 0.9;
  const sky = new GroundedSkybox(A.bg, 2.2, 60, 192); sky.position.y = 2.2 - 0.02; sky.rotation.y = 0.0; sky.material.toneMapped = false; sky.material.fog = false; scene.add(sky);
  // sun matched to the HDRI
  const key = scene.userData.key; key.position.copy(SUN.clone().multiplyScalar(20)); key.color.set(0xfff1dc); key.intensity = 2.6;
  key.shadow.camera.left = key.shadow.camera.bottom = -7; key.shadow.camera.right = key.shadow.camera.top = 7; key.shadow.camera.updateProjectionMatrix(); key.shadow.radius = 3;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = 0.15; if (o.isDirectionalLight && o !== key) o.intensity = 0.0; if (o.material && o.material.isShadowMaterial) { o.material.opacity = 0.42; o.material.color.set(0x1d2a12); } });
  scene.fog = new THREE.FogExp2(0xcfdbe6, 0.0035);

  const pathZ = 0;
  const grassPatch = softPatch(26, 16, { ...A.grass }, [6, 4], 0.45); grassPatch.position.set(0, 0.004, -1); scene.add(grassPatch);
  const path = softPatch(30, 1.3, { ...A.mud }, [18, 0.8], 0.5); path.position.set(0, 0.008, pathZ); path.scale.set(1, 1, 1); scene.add(path);

  const r = rng(4); const pts = (n, f) => Array.from({ length: n }, () => f());
  const near = (zmin, zmax, xmin = -7, xmax = 6) => ({ x: xmin + r() * (xmax - xmin), z: zmin + r() * (zmax - zmin), ry: r() * 6.28, s: 0.7 + r() * 0.7 });
  // grass: background band, mid band, and a foreground band close to the lens (blurred by DOF)
  const okPath = p => Math.abs(p.z - pathZ) > 0.55;
  scatter(scene, A.grass_medium_01, pts(Math.round(260 * (window.QUALITY?.grass ?? 1)), () => near(-6, -0.6, -8, 8)).filter(okPath));
  scatter(scene, A.grass_medium_02, pts(Math.round(120 * (window.QUALITY?.grass ?? 1)), () => near(0.6, 2.6)).filter(okPath));
  scatter(scene, A.dandelion_01, [{ x: -2.35, z: 2.1, ry: 1, s: 1.25 }, { x: -2.05, z: 2.3, ry: 2, s: 1.1 }, { x: 0.7, z: 1.5, ry: 0.4, s: 1.1 }, { x: -3.2, z: -1.0, ry: 0, s: 1 }, { x: 1.6, z: -1.2, ry: 2, s: 1 }]);
  scatter(scene, A.fern_02, [{ x: -2.9, z: 2.0, ry: 0.5, s: 0.9 }, { x: 2.2, z: 1.7, ry: 2.1, s: 1.0 }]);
  scatter(scene, A.shrub_01, [{ x: -3.6, z: -3.4, ry: 0.3, s: 1.1 }, { x: 2.8, z: -3.9, ry: 1.4, s: 1.3 }, { x: 5.0, z: -2.6, ry: 2.4, s: 0.9 }]);
  // (no 3D tree: its alpha leaf cards render as solid quads in the DOF depth pass; the HDRI already has real trees)

  const otto = human(OTTO); otto.group.position.set(-2.9, 0, pathZ); scene.add(otto.group);
  otto.tint([1.04, 1.0, 0.95]); otto.shadow.scale.set(0.45, 0.2, 1);
  const c = cam(30);
  const T_RACK = [1.05, 1.75];
  return { scene, camera: c, update(t) {
    const x = -2.9 + 0.86 * t; otto.group.position.x = x;
    otto.set({ ...walk(t * 0.95, 1), expr: 'happy', prop: 'stick', lightX: 0.7 });
    const k = easeInOut(range(t, 0, 5));
    const s = shake(t, 0.35);
    const camPos = [x + 0.35 + s[0], lerp(0.6, 0.75, k) + s[1], lerp(6.4, 5.6, k)];
    const look = [x + 0.25, lerp(0.75, 0.9, k), pathZ - 0.1];
    place(c, camPos, look);
    otto.face(c);
    // rack focus: foreground dandelions -> Otto (as his name is spoken)
    const fgDist = c.position.distanceTo(V(-1.45, 0.35, 1.8)) * 0 + 4.4;
    const ottoDist = c.position.distanceTo(V(x, 0.9, pathZ));
    const rk = smooth(range(t, T_RACK[0], T_RACK[1]));
    return { exposure: 1.0, bloom: 0.25, dof: { focus: lerp(fgDist, ottoDist, rk), aperture: 0.009, maxblur: 0.018 }, grade: { sat: 1.04, tint: [1.02, 1.0, 0.98] } };
  } };
}

export const SHOTS = [{ start: 0, end: DURATION + 1, build: shot }];
