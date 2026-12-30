// Shared by the walk (live.js) and the turning chariot (car.js): loading the models, making the noise, and the colour response.
import { WebGLRenderTarget, Scene, OrthographicCamera, Mesh, PlaneGeometry, ShaderMaterial, BufferGeometry, BufferAttribute, Sphere, GLSL3, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { NOISEF } from './shaders.js';

// three.js's own AgX formula, copied in because these materials finish their colour themselves
const AGX = /* glsl */`
vec3 agxCurve(vec3 x) { vec3 a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + .4298 * a + .1191 * x - .00232; }
vec3 AgXToneMapping(vec3 c) {
  const mat3 I = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859), O = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
  const mat3 A = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956), B = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
  c = I * (A * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); c = O * agxCurve(c); return clamp(B * pow(max(c, 0.), vec3(2.2)), 0., 1.);
}`;
export const tone = (s) => s.replace('uniform float uExposure', AGX + '\nuniform float uExposure');

// small repeating noise, drawn once on the graphics chip
export function noise(R, U, phone) {
  const flat = new Scene(), lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new Mesh(new PlaneGeometry(2, 2)); quad.frustumCulled = false; flat.add(quad);
  quad.material = new ShaderMaterial({ glslVersion: GLSL3, uniforms: { uPart: { value: 0 } }, vertexShader: 'out vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: NOISEF, depthTest: false, depthWrite: false });
  for (const [k, i] of [['uNoise', 0], ['uSlope', 1]]) { const t = new WebGLRenderTarget(512, 512, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: phone ? 2 : 6 }); quad.material.uniforms.uPart.value = i; R.setRenderTarget(t); R.render(flat, lens); U[k].value = t.texture; }
  R.setRenderTarget(null); quad.material.dispose(); quad.geometry.dispose();
}

export function loader(base, got = () => {}) {
  const draco = new DRACOLoader().setDecoderPath(`${base}/draco/`), gltf = new GLTFLoader().setDRACOLoader(draco), begun = {}, get = (n) => (begun[n] ??= gltf.loadAsync(`${base}/live/${n}.glb`, (e) => got(n, e.loaded))), begin = (names) => names.forEach((n) => get(n).catch(() => {}));      // the unpacking happens off the main thread
  // full-precision numbers become single bytes, about half the graphics memory. Done in slices of a few milliseconds, so the page never stops
  const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  let slice = performance.now(); const pause = async () => { if (performance.now() - slice > 6) { await breathe(); slice = performance.now(); } };
  async function bytes(srcs, T, max, n, low) {                // srcs: [array, numbers per point in it, how many to take]
    const o = new T(n * 4); let at = 0;
    for (const [a, size, take, k = 1] of srcs) { for (let from = 0; from < n; from += 40000) { const to = Math.min(n, from + 40000); for (let i = from; i < to; i++) for (let j = 0; j < take; j++) { const v = a[i * size + j] * k; o[i * 4 + at + j] = (v < low ? low : v > 1 ? 1 : v) * max; } await pause(); } at += take; } return new BufferAttribute(o, 4, true);
  }
  async function lean(g) {
    const o = new BufferGeometry(), a = g.attributes, n = a.position.count, raw = (q) => [q.array, q.itemSize, q.normalized ? 1 / { Uint8Array: 255, Uint16Array: 65535 }[q.array.constructor.name] : 1];
    const [c, cs, ck] = raw(a.color), [u, us, uk] = raw(a.uv), [w, ws, wk] = raw(a.uv1); o.setAttribute('position', a.position); o.setAttribute('normal', await bytes([[a.normal.array, 3, 3]], Int8Array, 127, n, -1)); o.setAttribute('tint', await bytes([[c, cs, 3, ck]], Uint8Array, 255, n, 0)); o.setAttribute('lit', await bytes([[u, us, 2, uk], [w, ws, 2, wk]], Uint8Array, 255, n, 0));
    o.setIndex(g.index); o.computeBoundingBox(); await pause(); o.boundingSphere = o.boundingBox.getBoundingSphere(new Sphere()); return o;
  }
  async function bring(name, f) { const file = await get(name), all = []; file.scene.traverse((m) => { if (m.isMesh) all.push(m); }); for (const m of all) { f(m, await lean(m.geometry)); await pause(); } }
  return { bring, begin, breathe, dispose: () => draco.dispose() };
}
