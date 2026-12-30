// The silver chariot on the Festivals page, drawn live. The chariot stands still in its file; the camera and lamps go round it together, so it seems to turn under fixed lights.
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, ShaderMaterial, WebGLRenderTarget, DepthTexture, Matrix4, Vector3, GLSL3, LessEqualCompare, UnsignedIntType, LinearFilter, NoBlending, DoubleSide, FrontSide, NoToneMapping, LinearSRGBColorSpace } from 'three';
import { noise, loader, tone } from './kit.js';
import { VERT, CARF } from './shaders.js';
const PLACE = new Vector3(-10, -.03, 17), YAW = .3, UP = new Vector3(0, 1, 0), v3 = (...a) => new Vector3(...a);      // where export.py left it, on the forecourt
const LAMPS = [[[-9, 5, 11], [3.4, 2.75, 1.95]], [[10, 2.5, 7], [1.7, 1.15, .72]], [[5, 7.5, -11], [1.15, 1.25, 1.65]]];

export async function makeCar(canvas, base, { phone, lost }) {
  const R = new WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: false, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.autoClear = false; R.toneMapping = NoToneMapping; R.outputColorSpace = LinearSRGBColorSpace; R.sortObjects = false; R.debug.onShaderError = () => lost(); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost(); });
  const world = new Scene(), eye = new PerspectiveCamera(21.24, 1040 / 1220, 18, 48), sun = new OrthographicCamera(-7, 7, 7.2, -7.2, 1, 40), res = phone ? 1024 : 2048, map = new WebGLRenderTarget(res, res, { depthTexture: new DepthTexture(res, res, UnsignedIntType) }); map.depthTexture.compareFunction = LessEqualCompare; map.depthTexture.minFilter = map.depthTexture.magFilter = LinearFilter;
  const U = { uNoise: { value: null }, uSlope: { value: null }, uSunMap: { value: map.depthTexture }, uShadow: { value: new Matrix4() }, uTexel: { value: 1.6 / res }, uSwing: { value: 0 }, uL: { value: LAMPS.map(() => v3()) }, uLc: { value: LAMPS.map(([, c]) => v3(...c)) }, uHeart: { value: v3(0, 4.2, 0).add(PLACE) }, uExposure: { value: 1 }, uPunch: { value: .35 }, uSat: { value: 1.1 } };
  noise(R, U, phone); const made = {}, material = (k) => (made[k] ??= new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, defines: { KIND: k }, vertexShader: VERT, fragmentShader: tone(CARF), side: k === 7 ? DoubleSide : FrontSide, blending: NoBlending }));
  const { bring, dispose } = loader(base); await bring('chariot' + (phone ? '-phone' : ''), (m, g) => { const k = m.material.name, o = new Mesh(g, material(/silver|gold/.test(k) ? 6 : /led/.test(k) ? 8 : 7)); o.matrixAutoUpdate = false; o.frustumCulled = false; world.add(o); }); dispose();
  const depth = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'precision lowp float; out vec4 c; void main() { c = vec4(1.); }', side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }), BIAS = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), mid = v3(0, 4.6, 0).add(PLACE), look = v3(0, 4.95, 0).add(PLACE);
  function draw(deg) {
    const a = YAW - deg * Math.PI / 180; LAMPS.forEach(([p], i) => U.uL.value[i].set(...p).applyAxisAngle(UP, a).normalize());
    sun.position.copy(mid).addScaledVector(U.uL.value[0], 20); sun.lookAt(mid); sun.updateMatrixWorld(); U.uShadow.value.copy(BIAS).multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse); world.overrideMaterial = depth; R.setRenderTarget(map); R.clear(); R.render(world, sun); world.overrideMaterial = null; R.setRenderTarget(null);
    eye.position.set(0, 3, 31).applyAxisAngle(UP, a).add(PLACE); eye.lookAt(look); R.clear(); R.render(world, eye);
  }
  await R.compileAsync(world, eye);
  return { draw, size: (w) => R.setSize(Math.round(w), Math.round(w * 1220 / 1040), false), renderer: R };
}
