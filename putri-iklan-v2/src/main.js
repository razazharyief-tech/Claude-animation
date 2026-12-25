import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SHOTS, CAPTIONS, DURATION, FADES, preload } from './shots.js';
export { renderer };

const W = 1920, H = 1080;
// quality knobs (URL): scale = internal 3D resolution (captions stay full-res), shadow = shadow map size, msaa = samples, grass = vegetation density
const QP = new URLSearchParams(location.search);
const SCALE = +(QP.get('scale') || 1), SHADOW = +(QP.get('shadow') || 4096), MSAA = +(QP.get('msaa') ?? 4);
window.QUALITY = { scale: SCALE, shadow: SHADOW, msaa: MSAA, grass: +(QP.get('grass') || 1), dof: QP.get('dof') !== '0', grassShadow: QP.get('gs') !== '0', aniso: +(QP.get('aniso') || 4) };
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(SCALE);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').prepend(renderer.domElement);

// ---------- shared environment (reflections for the metal) ----------
const SKY_FRAG = `
  uniform vec3 top, mid, horizon, floorC; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    float y = d.y;
    vec3 c = y > 0.0 ? mix(mix(horizon, mid, smoothstep(0.0,0.12,y)), top, smoothstep(0.1,0.8,y))
                     : mix(horizon, floorC, smoothstep(0.0,-0.08,y));
    gl_FragColor = vec4(c,1.0);
    #include <colorspace_fragment>
  }`;
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(0x2b78d6) }, mid: { value: new THREE.Color(0x5b9fea) },
      horizon: { value: new THREE.Color(0x92c3f2) }, floorC: { value: new THREE.Color(0xa9cdf1) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }`,
    fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false,
  });
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
{
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), skyMaterial());
  s.material.toneMapped = true; envScene.add(s);
  const u = s.material.uniforms;
  u.top.value.set(0x9aa6b6); u.mid.value.set(0xb7c2cf); u.horizon.value.set(0xe2e6ea); u.floorC.value.set(0x5c6066);
  const panel = (w, h, pos, inten) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(inten, inten, inten), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(8, 4, [-6, 8, 6], 3.2);   // key softbox
  panel(4, 10, [9, 3, -2], 1.6); // rim strip
  panel(10, 3, [0, 4, -9], 1.0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x7d8fa6 }));
  fl.rotation.x = -Math.PI / 2; fl.position.y = -1.2; fl.material.color.set(0x55595f); envScene.add(fl);
}
const envTex = pmrem.fromScene(envScene, 0.02).texture;

export function makeStage({ shadowSize = 3, sunDir = [-3, 6, 4], sun = 2.3 } = {}) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.environmentIntensity = 1.0;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), skyMaterial());
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky); scene.userData.sky = sky;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x1a3a66, opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7f93ad, 0.75); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3e6, sun);
  key.position.set(...sunDir); key.castShadow = true;
  key.shadow.mapSize.set(SHADOW, SHADOW);
  const c = key.shadow.camera; c.left = c.bottom = -shadowSize; c.right = c.top = shadowSize; c.near = 0.5; c.far = 30;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdbe9ff, 1.2); rim.position.set(4, 3, -5); scene.add(rim);
  scene.userData.key = key;
  return scene;
}

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W * SCALE, H * SCALE, { samples: MSAA, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
const dummyScene = new THREE.Scene(), dummyCam = new THREE.PerspectiveCamera();
const renderPass = new RenderPass(dummyScene, dummyCam);
const bokeh = new BokehPass(dummyScene, dummyCam, { focus: 2, aperture: 0.002, maxblur: 0.01 });
// Alpha-aware depth for the DOF pass: cut-out cards and grass write depth only where they are opaque,
// sprites/lines are skipped (the stock pass renders every quad as a solid rectangle).
{
  const base = bokeh.materialDepth, cache = new WeakMap();
  const depthFor = (o) => {
    const m = o.material;
    if (!m || Array.isArray(m) || !m.map || !(m.alphaTest > 0 || m.transparent)) return base;
    let d = cache.get(m);
    if (!d) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: Math.max(0.35, m.alphaTest || 0), side: m.side }); d.blending = THREE.NoBlending; cache.set(m, d); }
    return d;
  };
  bokeh.render = function (renderer, writeBuffer, readBuffer) {
    const swaps = [], hidden = [];
    this.scene.traverse(o => {
      if (!o.visible) return;
      if (o.isSprite || o.isPoints || o.isLine) { hidden.push(o); return; }
      if (o.isMesh) { swaps.push([o, o.material]); o.material = depthFor(o); }
    });
    hidden.forEach(o => (o.visible = false));
    renderer.getClearColor(this._oldClearColor);
    const oldClearAlpha = renderer.getClearAlpha(), oldAutoClear = renderer.autoClear;
    renderer.autoClear = false; renderer.setClearColor(0xffffff); renderer.setClearAlpha(1.0);
    renderer.setRenderTarget(this.renderTargetDepth); renderer.clear(); renderer.render(this.scene, this.camera);
    swaps.forEach(([o, m]) => (o.material = m)); hidden.forEach(o => (o.visible = true));
    this.uniforms.tColor.value = readBuffer.texture; this.uniforms.nearClip.value = this.camera.near; this.uniforms.farClip.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); if (!this.renderToScreen) renderer.clear(); this.fsQuad.render(renderer);
    renderer.setClearColor(this._oldClearColor); renderer.setClearAlpha(oldClearAlpha); renderer.autoClear = oldAutoClear;
  };
}
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.25, 0.4, 1.6);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.28 }, uSat: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uBars: { value: 0 }, uFlick: { value: 0 },
    uCA: { value: 0 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Vector3(1, 1, 1) }, uSpeed: { value: 0 }, uRain: { value: 0 }, uGlitch: { value: 0 }, uHeat: { value: 0 },
    uIris: { value: new THREE.Vector3(0.5, 0.5, 9) }, uIrisHeart: { value: 0 }, uFocus: { value: 0 }, uImpact: { value: 0 }, uZoom: { value: 0 }, uLove: { value: 0 }, uHue: { value: 0 },
    uShine: { value: -9 }, uScratch: { value: 0 }, uCrack: { value: 0 }, uCrackC: { value: new THREE.Vector2(0.5, 0.5) }, uWave: { value: 0 }, uZoomC: { value: new THREE.Vector2(0.5, 0.5) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uSat, uBars, uFlick, uCA, uFlash, uSpeed, uRain, uGlitch, uHeat; uniform vec3 uTint, uFlashCol; varying vec2 vUv;
    uniform vec3 uIris; uniform float uIrisHeart, uFocus, uImpact, uZoom, uLove, uHue, uShine, uScratch, uCrack, uWave; uniform vec2 uCrackC, uZoomC;
    float dot2(vec2 v){ return dot(v, v); }
    float heartSDF(vec2 p){ p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0; return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }
    vec3 hueRot(vec3 c, float a){ const mat3 toY = mat3(0.299,0.596,0.211, 0.587,-0.274,-0.523, 0.114,-0.322,0.312); const mat3 toR = mat3(1.0,1.0,1.0, 0.956,-0.272,-1.106, 0.621,-0.647,1.703);
      vec3 y = toY * c; float h = atan(y.z, y.y) + a, ch = length(y.yz); return toR * vec3(y.x, ch * cos(h), ch * sin(h)); }
    float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
    void main(){ vec2 uv = vUv;
      // glitch: horizontal slices shift sideways
      if (uGlitch > 0.0) { float band = floor(uv.y * 24.0 + floor(uTime * 18.0) * 3.0); float k = step(0.6, h1(band + floor(uTime * 24.0))); uv.x += (h1(band * 1.7) - 0.5) * 0.12 * uGlitch * k; }
      // heat shimmer
      if (uHeat > 0.0) uv += vec2(sin(uv.y * 90.0 + uTime * 9.0), cos(uv.x * 70.0 + uTime * 7.0)) * 0.0022 * uHeat * smoothstep(0.55, 0.15, uv.y);
      if (uWave > 0.0) uv += vec2(sin(uv.y * 11.0 + uTime * 4.0), cos(uv.x * 9.0 + uTime * 3.3)) * 0.012 * uWave;
      vec2 d = (uv - 0.5); float ca = uCA + uGlitch * 0.012;
      vec4 c = texture2D(tDiffuse, uv);
      if (uZoom > 0.0) { vec2 zd = (uv - uZoomC); vec3 acc = c.rgb; for (int i = 1; i < 10; i++) acc += texture2D(tDiffuse, uv - zd * uZoom * 0.03 * float(i)).rgb; c.rgb = acc / 10.0; }
      if (ca > 0.0) { c.r = texture2D(tDiffuse, uv + d * ca).r; c.b = texture2D(tDiffuse, uv - d * ca).b; }
      vec2 q = vUv - 0.5; q.x *= 1.7778;
      c.rgb *= 1.0 - uVig * smoothstep(0.18, 0.62, length(q));
      c.rgb += (h(vUv*1920.0) - 0.5) * (0.018 + uFlick * 0.06);
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(vec3(l), c.rgb, uSat) * uTint;
      // speed lines: radial streaks, strongest at the edges
      if (uSpeed > 0.0) { float a = atan(q.y, q.x); float id = floor(a * 70.0); float on = step(0.82, h1(id + floor(uTime * 14.0))); float r = length(q);
        c.rgb = mix(c.rgb, vec3(1.0), on * smoothstep(0.22, 0.5, r) * 0.55 * uSpeed); }
      // rain: slanted streaks on two layers
      if (uRain > 0.0) { for (int L = 0; L < 2; L++) { float sc = L == 0 ? 90.0 : 150.0; vec2 ru = vec2(vUv.x * sc + vUv.y * sc * 0.12, vUv.y * 4.0 + uTime * (L == 0 ? 5.0 : 7.5));
          float col = floor(ru.x); float off = h1(col * (1.3 + float(L))); float y = fract(ru.y * 0.25 + off); float streak = smoothstep(0.0, 0.03, y) * smoothstep(0.16, 0.03, y) * step(0.55, h1(col + 7.0 * float(L)));
          float xw = 1.0 - abs(fract(ru.x) - 0.5) * 2.0; c.rgb += vec3(0.75, 0.82, 0.9) * streak * pow(xw, 6.0) * uRain * (L == 0 ? 0.5 : 0.3); } }
      // manga focus lines (black), impact frame, party hue, love vignette, ad shine, claw scratch, glass crack
      if (uHue != 0.0) c.rgb = max(hueRot(c.rgb, uHue), 0.0);
      if (uFocus > 0.0) { float a = atan(q.y, q.x); float id = floor(a * 90.0); float on = step(0.7, h1(id * 1.31 + floor(uTime * 12.0))); float r = length(q);
        float w = fract(a * 90.0); float th = (1.0 - abs(w - 0.5) * 2.0); c.rgb = mix(c.rgb, vec3(0.08, 0.05, 0.09), on * smoothstep(0.3 + 0.25 * h1(id + 3.0), 0.75, r) * step(0.35, th) * uFocus); }
      if (uImpact > 0.0) { float l2 = dot(c.rgb, vec3(0.299, 0.587, 0.114)); vec3 bw = vec3(1.0 - smoothstep(0.42, 0.5, l2)); c.rgb = mix(c.rgb, bw * vec3(1.0, 0.97, 0.95), uImpact); }
      if (uLove > 0.0) { float r = length(q); c.rgb = mix(c.rgb, c.rgb * vec3(1.06, 0.9, 1.0) + vec3(0.25, 0.04, 0.14) * smoothstep(0.35, 0.95, r), uLove);
        for (int i = 0; i < 14; i++) { float fi = float(i); vec2 hp = vec2(h1(fi * 3.1) * 1.9 - 0.95, fract(h1(fi * 7.7) + uTime * (0.03 + 0.03 * h1(fi))) * 1.3 - 0.65);
          if (abs(hp.x) < 0.55 && abs(hp.y) < 0.3) hp.x = sign(hp.x + 0.001) * (0.55 + abs(hp.x) * 0.4);
          float sz = 0.04 + 0.05 * h1(fi * 1.9); float hd = heartSDF((q - hp) / sz * vec2(1.0, -1.0) + vec2(0.0, 0.5));
          c.rgb = mix(c.rgb, vec3(1.0, 0.55, 0.75), (1.0 - smoothstep(-0.05, 0.12, hd)) * 0.45 * uLove); } }
      if (uShine > -2.0) { float s = q.x * 0.7 + q.y - uShine; c.rgb += vec3(1.0, 0.95, 0.9) * (exp(-s * s * 900.0) * 0.6 + exp(-pow(s - 0.06, 2.0) * 3000.0) * 0.4); }
      if (uScratch > 0.0) { for (int i = 0; i < 3; i++) { float fi = float(i); vec2 a0 = vec2(-0.55 + fi * 0.2, 0.42), b0 = vec2(0.05 + fi * 0.2, -0.45); vec2 b1 = mix(a0, b0, clamp(uScratch * 1.4 - fi * 0.12, 0.0, 1.0));
          float sd = segD(q, a0, b1); c.rgb = mix(c.rgb, vec3(0.85, 0.08, 0.2), smoothstep(0.016, 0.008, sd)); c.rgb = mix(c.rgb, vec3(1.0), smoothstep(0.006, 0.0, sd)); } }
      if (uCrack > 0.0) { vec2 cq = vUv - uCrackC; cq.x *= 1.7778; float a = atan(cq.y, cq.x), r = length(cq); float lines = 0.0;
        for (int i = 0; i < 9; i++) { float fi = float(i); float ang = fi * 0.698 + h1(fi) * 0.4 + sin(r * 18.0 + fi) * 0.06; float dd = abs(sin(a - ang)) * r; lines = max(lines, smoothstep(0.004, 0.0, dd) * step(cos(a - ang), 0.0) * 0.0 + smoothstep(0.004, 0.0, dd) * step(0.0, cos(a - ang))); }
        float ring = smoothstep(0.004, 0.0, abs(r - 0.16 - 0.02 * sin(a * 7.0))) + smoothstep(0.004, 0.0, abs(r - 0.34 - 0.03 * sin(a * 5.0)));
        c.rgb = mix(c.rgb, vec3(1.0), clamp(lines + ring, 0.0, 1.0) * uCrack * smoothstep(uCrack * 1.4, uCrack * 1.4 - 0.2, r)); c.rgb += uCrack * 0.15 * step(0.5, h1(floor(a * 1.4) + 9.0)) * vec3(0.3, 0.35, 0.45) * smoothstep(0.0, 0.2, r); }
      c.rgb *= 1.0 - uFlick * 0.08 * step(0.5, fract(uTime * 11.0));
      c.rgb = mix(c.rgb, uFlashCol, clamp(uFlash, 0.0, 1.0));
      if (uIris.z < 3.0) { vec2 iq = vUv - uIris.xy; iq.x *= 1.7778; float out1 = uIrisHeart > 0.5 ? step(0.0, heartSDF(iq / max(uIris.z, 0.0001) * vec2(1.0, 1.0) * 1.15 + vec2(0.0, 0.5))) : step(uIris.z, length(iq)); c.rgb *= 1.0 - out1; }
      if (vUv.y < uBars || vUv.y > 1.0 - uBars) c.rgb = vec3(0.0);
      gl_FragColor = c; }`,
});
composer.addPass(renderPass);
composer.addPass(bokeh);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(grade);

composer.setSize(W, H);
// ---------- timeline ----------
const capEl = document.getElementById('cap');
const bigEl = document.getElementById('big');
const fadeEl = document.getElementById('fade');
const hud = document.getElementById('hud');
const built = new Map();
function getShot(i) {
  if (!built.has(i)) built.set(i, SHOTS[i].build({ makeStage, W, H }));
  return built.get(i);
}

window.DURATION = DURATION; window.__dbg = { getShot, renderer, composer };
window.renderAt = (t) => {
  window.__frame = Math.round(t * 30);
  let idx = SHOTS.findIndex(s => t >= s.start && t < s.end);
  if (idx < 0) idx = SHOTS.length - 1;
  const def = SHOTS[idx];
  const shot = getShot(idx);
  const lt = t - def.start;
  const r = shot.update(lt, t) || {};
  const cam = shot.camera;
  cam.aspect = W / H; cam.updateProjectionMatrix();
  shot.scene.userData.sky.position.copy(cam.position);
  renderPass.scene = bokeh.scene = shot.scene;
  renderPass.camera = bokeh.camera = cam;
  const dof = r.dof || { focus: 3, aperture: 0, maxblur: 0 };
  bokeh.enabled = dof.aperture > 0 && window.QUALITY.dof;
  bokeh.uniforms.focus.value = dof.focus;
  bokeh.uniforms.aperture.value = dof.aperture;
  bokeh.uniforms.maxblur.value = dof.maxblur ?? 0.012;
  bokeh.uniforms.nearClip.value = cam.near; bokeh.uniforms.farClip.value = cam.far;
  bloom.strength = (r.bloom ?? 0.35) * 0.6;
  renderer.toneMappingExposure = r.exposure ?? 1.0;
  grade.uniforms.uTime.value = t;
  const g = r.grade || {};
  grade.uniforms.uSat.value = g.sat ?? 1; grade.uniforms.uBars.value = g.bars ?? 0; grade.uniforms.uFlick.value = g.flick ?? 0;
  grade.uniforms.uTint.value.set(...(g.tint || [1, 1, 1]));
  const fx = r.fx || {};
  grade.uniforms.uCA.value = fx.ca || 0; grade.uniforms.uFlash.value = fx.flash || 0; grade.uniforms.uFlashCol.value.set(...(fx.flashCol || [1, 1, 1]));
  grade.uniforms.uSpeed.value = fx.speed || 0; grade.uniforms.uRain.value = fx.rain || 0; grade.uniforms.uGlitch.value = fx.glitch || 0; grade.uniforms.uHeat.value = fx.heat || 0;
  grade.uniforms.uVig.value = fx.vig ?? 0.28;
  const U = grade.uniforms; const ir = fx.iris; U.uIris.value.set(ir ? ir[0] : 0.5, ir ? ir[1] : 0.5, ir ? ir[2] : 9); U.uIrisHeart.value = fx.irisHeart ? 1 : 0;
  U.uFocus.value = fx.focus || 0; U.uImpact.value = fx.impact || 0; U.uZoom.value = fx.zoom || 0; U.uZoomC.value.set(...(fx.zoomC || [0.5, 0.5])); U.uLove.value = fx.love || 0; U.uHue.value = fx.hue || 0;
  U.uShine.value = fx.shine ?? -9; U.uScratch.value = fx.scratch || 0; U.uCrack.value = fx.crack || 0; U.uCrackC.value.set(...(fx.crackC || [0.5, 0.5])); U.uWave.value = fx.wave || 0;
  const B = r.big; bigEl.style.opacity = B ? (B.op ?? 1) : 0; if (B) { bigEl.textContent = B.text; bigEl.style.transform = `translateY(-50%) scale(${B.scale ?? 1})`; bigEl.style.color = B.color || '#fff'; bigEl.style.top = (B.top ?? 42) + '%'; bigEl.style.fontSize = (B.size ?? 150) + 'px'; }
  composer.render();
  // captions + fades
  const c = CAPTIONS.filter(c => t >= c[0]).pop();
  capEl.textContent = c && (c[2] == null || t < c[2]) ? c[1] : '';
  let f = 0;
  for (const [a, b, c2, d] of FADES) if (t >= a && t < d) f = Math.max(f, t < b ? (t - a) / (b - a) : t < c2 ? 1 : (d - t) / (d - c2));
  fadeEl.style.opacity = f;
  hud.textContent = `t=${t.toFixed(2)} shot ${idx}`;
  return idx;
};

// interactive preview: ?t=12.3 for a still, otherwise realtime playback
const qs = new URLSearchParams(location.search);
window.ready = document.fonts.ready.then(() => (preload ? preload(renderer) : null)).then(() => true);
if (qs.has('t')) window.ready.then(() => window.renderAt(parseFloat(qs.get('t'))));
else if (!qs.has('render')) {
  const audio = new Audio('./audio.m4a');
  let t0 = null;
  document.body.addEventListener('click', () => { audio.currentTime = 0; audio.play(); t0 = performance.now(); });
  const loop = () => { const t = t0 ? ((performance.now() - t0) / 1000) % DURATION : 0; window.renderAt(t); requestAnimationFrame(loop); };
  window.ready.then(loop);
}
