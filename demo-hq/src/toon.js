// Toon look for 3D props: 3-step cel shading + inked outlines of constant screen width (inverted hull in clip space).
// This is what makes the 3D world sit with the 2D cards, as in the reference (outlined, cel-shaded props).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const INK = 0x2b2026;
let _grad = null;
export function gradientMap() {
  if (_grad) return _grad;
  const d = new Uint8Array([70, 70, 70, 255, 165, 165, 165, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true;
  return _grad;
}
const hullMat = (px, color) => new THREE.ShaderMaterial({
  uniforms: { uPx: { value: px }, uRes: { value: new THREE.Vector2(1080, 1920) }, uColor: { value: new THREE.Color(color) } },
  vertexShader: `uniform float uPx; uniform vec2 uRes;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec4 clip = projectionMatrix * mv;
      vec3 nv = normalize(normalMatrix * normal);
      vec4 nc = projectionMatrix * vec4(nv, 0.0);
      vec2 dir = normalize(nc.xy + 1e-6);
      clip.xy += dir * uPx * 2.0 / uRes * clip.w;
      gl_Position = clip;
    }`,
  fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }`,
  side: THREE.BackSide,
});
const hullCache = new WeakMap();
function hullGeometry(geo) {
  if (hullCache.has(geo)) return hullCache.get(geo);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position.clone());
  if (geo.index) g.setIndex(geo.index.clone());
  const m = mergeVertices(g, 1e-4); m.computeVertexNormals();
  hullCache.set(geo, m); return m;
}
// toonify(root): every plain mesh gets MeshToonMaterial (keeps colour/map/emissive) and, unless skipped, an ink hull.
export function toonify(root, { px = 3.2, ink = INK, outline = true, skip = () => false } = {}) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.noToon && !o.userData.isHull) list.push(o); });
  for (const o of list) {
    if (skip(o)) continue;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const conv = mats.map(m => {
      if (!m || m.isShaderMaterial || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isShadowMaterial || m.isMeshToonMaterial) return m;
      const t = new THREE.MeshToonMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, gradientMap: gradientMap(), transparent: m.transparent, opacity: m.opacity, side: m.side });
      if (m.emissive) { t.emissive = m.emissive.clone(); t.emissiveIntensity = m.emissiveIntensity ?? 1; }
      return t;
    });
    o.material = Array.isArray(o.material) ? conv : conv[0];
    if (outline && !o.userData.noOutline) {
      const h = new THREE.Mesh(hullGeometry(o.geometry), hullMat(o.userData.outlinePx || px, ink));
      h.userData.isHull = true; h.castShadow = false; h.receiveShadow = false; h.renderOrder = -1;
      o.add(h);
    }
  }
  return root;
}
