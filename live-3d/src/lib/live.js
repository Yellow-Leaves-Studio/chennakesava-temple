// The temple, drawn live with three.js from the Blender model (blender/export.py). Its light was worked out in Blender; only the sun's shadow edge and the reflections are worked out here.
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Mesh, InstancedMesh, Points, BufferGeometry, BufferAttribute, ShaderMaterial, WebGLRenderTarget, DepthTexture, Matrix4, Vector2, Vector3, Vector4, Color, Quaternion, Frustum, Sphere, PlaneGeometry,
  GLSL3, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, LessEqualCompare, UnsignedIntType, CustomBlending, AddEquation, OneFactor, OneMinusSrcAlphaFactor, NoBlending, DoubleSide, FrontSide, HalfFloatType, NoToneMapping, LinearSRGBColorSpace } from 'three';
import { noise, loader, tone } from './kit.js';
import { VERT, FRAG, SKYV, SKYF, BULBV, BULBF } from './shaders.js';
import { SEG, cam } from './camera.js';

const v3 = (...a) => new Vector3(...a), sunny = (k) => [1 * k, .83 * k, .62 * k];
// one light setting per scene. Numbers follow the Blender scene: sun strength / pi, sky, bounce, floodlights
const MOOD = {
  cut: { sun: [-.62, .5, .72], sunCol: sunny(1.97), top: [.105, .245, .50], low: [.70, .80, .86], fall: 2.6, ground: [.24, .20, .15], amb: [.235, .315, .43], bounce: 1, night: 0, hall: 0, haze: [.66, .68, .70], hazeD: 1500, exp: 1.17, punch: .55, sat: 1.12, box: [[-30, 0, -14], [30, 46, 30]], clouds: 1 },
  hall: { sun: [.90, .33, .28], sunCol: sunny(4.14), top: [.20, .36, .66], low: [.9, .84, .74], fall: 3, ground: [.05, .04, .03], amb: [.5, .52, .56], bounce: 0, night: 0, hall: 1, haze: [.8, .74, .64], hazeD: 9000, exp: 5.0, punch: .35, sat: 1.06, box: [[-14, 0, -66], [14, 9, -30]], clouds: 0, flash: .25 },
  night: { sun: [-.4, .7, .5], sunCol: [0, 0, 0], top: [.0062, .0066, .026], low: [.150, .066, .080], fall: -1, ground: [.03, .018, .016], amb: [.028, .021, .036], bounce: 0, night: .92, hall: 0, haze: [.066, .036, .050], hazeD: 800, exp: 1.32, punch: .35, sat: 1.08, box: null, clouds: .16, flash: 1.6 },
};
MOOD.day = { ...MOOD.cut, box: [[-32, 0, -104], [32, 44, 14]], flash: 0 }; MOOD.cut.flash = 0;
const FOCUS = { cut: null, day: [.2, .16], hall: [.62, .62], night: [.68, .69] };

export async function makeLive(canvas, base, { phone, lost, got, step = () => {} }) {
  const R = new WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, stencil: false, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.autoClear = false; R.toneMapping = NoToneMapping; R.outputColorSpace = LinearSRGBColorSpace; R.info.autoReset = false; R.sortObjects = false; R.debug.onShaderError = () => lost();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost(); });
  const world = new Scene(), eye = new PerspectiveCamera(45, 1, .25, 900), twin = new PerspectiveCamera(), U = {}; world.matrixWorldAutoUpdate = false; eye.matrixAutoUpdate = false; twin.matrixAutoUpdate = false;
  const set = (o) => { for (const [k, v] of Object.entries(o)) U[k] = { value: v }; };
  set({ uSun: v3(), uSunCol: v3(), uSkyTop: v3(), uSkyLow: v3(), uGround: v3(), uAmb: v3(), uBounce: v3(), uNight: v3(), uHall: v3(), uHaze: v3(), uHazeD: 1500, uClouds: 1, uFall: 3, uNoise: null, uSlope: null, uMirror: null, uSunMap: null, uTop: new Vector4(1, 1, 1, 1), uScreen: new Vector2(1, 1), uCut: 1, uSunOn: 1, uTexel: 1, uFlash: 0, uShadow: new Matrix4(), uSwing: 0, uExposure: 1, uPunch: .4, uSat: 1, uBack: new Matrix4() }); { const t = Math.cos(.3), w = Math.sin(.3), turn = (x, y, z) => v3(x * t + z * w, y, z * t - x * w).normalize(); U.uL = { value: [turn(-6, 2.6, 9), turn(5, 3.6, 8), turn(0, 9, -7)] }; U.uLc = { value: [v3(1.9, 1.5, 1.05), v3(1.3, 1, .72), v3(.35, .42, .6)] }; }      // the lamps the silver reflects

  noise(R, U, phone);

  // materials: one per kind of surface
  const made = {}, material = (kind) => (made[kind] ??= new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, defines: { KIND: kind }, vertexShader: VERT, fragmentShader: tone(FRAG), side: kind === 11 || kind === 7 || kind === 0 ? DoubleSide : FrontSide,
    ...(kind === 4 || kind === 9 ? { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } : { blending: NoBlending }) }));
  const mirrored = {}, reflectMat = (kind) => (mirrored[kind] ??= new ShaderMaterial({ glslVersion: GLSL3, uniforms: { ...U }, defines: { KIND: kind, MIRROR: 1 }, vertexShader: VERT, fragmentShader: tone(FRAG), side: DoubleSide, blending: NoBlending }));

  // load: the unpacking happens off the main thread
  const { bring, begin, breathe, dispose } = loader(base, got), json = (n) => fetch(`${base}/live/${n}.json`).then((r) => r.json());
  const light = json('light'), places = json('town');
  const temple = [], cars = [], town = [], KINDS = { paint: 0, stone: 1, inside: 2, metal: 3, ground: 4, floor: 5 };
  const add = (g, kind, list, o = new Mesh(g, material(kind))) => { o.matrixAutoUpdate = false; o.kind = kind; list.push(o); world.add(o); return o; };
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ glslVersion: GLSL3, uniforms: U, vertexShader: SKYV, fragmentShader: tone(SKYF), depthWrite: false, blending: NoBlending })); sky.frustumCulled = false; 
  const lite = phone ? '-phone' : ''; begin(['temple' + lite, 'chariot' + lite, 'town']); await bring('temple' + lite, (m, g) => { const [area, k] = m.material.name.split('.'); add(g, KINDS[k], temple).area = area.replace('temple-', ''); });
  temple.sort((a, b) => (a.kind === 4) - (b.kind === 4)); const L = await light; U.uTop.value.set(...L.top);
  for (const [w, z0, z1, y] of [[26, -40, 9, -.041], [2500, -2500, 2500, -.09]]) { const g = new BufferGeometry(), n = 4; g.setAttribute('position', new BufferAttribute(new Float32Array([-w, y, z0, -w, y, z1, w, y, z1, w, y, z0]), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array([0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0]), 4, true)); g.setAttribute('tint', new BufferAttribute(new Uint8Array(16).fill(128), 4, true)); g.setAttribute('lit', new BufferAttribute(new Uint8Array(Array(4).fill([250, 60, w > 100 ? 8 : 40, 0]).flat()), 4, true)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere(); add(g, 4, temple).area = w > 100 ? 'land' : 'under'; }

  // the sun's shadow: drawn once when a scene begins, never per frame
  const res = Math.min(phone ? 1024 : 4096, R.capabilities.maxTextureSize), sunMap = new WebGLRenderTarget(res, res, { depthTexture: new DepthTexture(res, res, UnsignedIntType) }); sunMap.depthTexture.compareFunction = LessEqualCompare; sunMap.depthTexture.minFilter = sunMap.depthTexture.magFilter = LinearFilter; U.uSunMap.value = sunMap.depthTexture;
  const sunEye = new OrthographicCamera(), depth = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main() { vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'precision lowp float; out vec4 c; void main() { c = vec4(1.); }', side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  const BIAS = new Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function shadow(m) {
    if (!m.box) return; const [a, b] = m.box, dir = v3(...m.sun).normalize(), mid = v3(...a).add(v3(...b)).multiplyScalar(.5); sunEye.position.copy(mid).addScaledVector(dir, 150); sunEye.lookAt(mid); sunEye.updateMatrixWorld(); const inv = sunEye.matrixWorldInverse.copy(sunEye.matrixWorld).invert(), lo = v3(1e9, 1e9, 1e9), hi = v3(-1e9, -1e9, -1e9), q = v3();
    for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) { q.set(x, y, z).applyMatrix4(inv); lo.min(q); hi.max(q); }
    Object.assign(sunEye, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: 1, far: -lo.z + 40 }); sunEye.updateProjectionMatrix(); U.uTexel.value = 1.4 / res; U.uShadow.value.copy(BIAS).multiply(sunEye.projectionMatrix).multiply(inv);
    const keep = world.children.map((o) => o.visible); sky.visible = false; bulbs && (bulbs.visible = false); town.forEach((o) => (o.visible = false)); cars.forEach((o) => (o.visible = false)); temple.forEach((o) => (o.visible = o.kind !== 4 && o.kind !== 2));
    world.overrideMaterial = depth; R.setRenderTarget(sunMap); R.clear(); R.render(world, sunEye); world.overrideMaterial = null; R.setRenderTarget(null); world.children.forEach((o, i) => (o.visible = keep[i]));
  }

  // the polished floor of the hall shows the hall upside down
  const mirror = new WebGLRenderTarget(4, 4, { samples: 0, type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); U.uMirror.value = mirror.texture; const flip = new Matrix4().makeScale(1, -1, 1); let floorY = 0;
  { const f = temple.find((o) => o.kind === 5); if (f) floorY = f.geometry.boundingBox.max.y; flip.elements[13] = 2 * floorY; }

  // festival lamps
  let bulbs; { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(L.lamps), 3)); g.computeBoundingSphere(); bulbs = new Points(g, new ShaderMaterial({ glslVersion: GLSL3, uniforms: { uH: { value: 1 }, uSize: { value: .30 } }, vertexShader: BULBV, fragmentShader: BULBF, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor })); bulbs.visible = false; bulbs.matrixAutoUpdate = false; }
  world.add(sky);

  let last = 0, W = 1, H = 1, tall = false, mode = '', fx = .5, far = 0, wide = 0, wait = false;
  function aim(s, c = eye) {
    const m = part(s), g = SEG[m], [e, a, fov, sh] = cam(g.K, Math.min(s, g.to - 1e-6), tall), asp = tall ? 900 / 1900 : 16 / 9, cover = m === 'cut' && !tall ? 1 : Math.max(1, W / H / asp), pw = H * asp * cover, t = (s - g.from) / (g.to - g.from);
    fx = tall ? .5 : m === 'cut' ? focus(s) : FOCUS[m][0] + (FOCUS[m][1] - FOCUS[m][0]) * t;
    if (far && c === eye && m === 'cut') e.forEach((q, i) => (e[i] = q + (q - a[i]) * far * (i === 1 ? .5 : 1)));      // the opening: the camera starts further back
    c.position.set(...e); c.up.set(0, 1, 0); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.lookAt(...a); c.updateMatrix(); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const y = Math.tan(fov * Math.PI / 360) / cover, x = y * W / H, n = m === 'hall' ? .15 : .4, f = m === 'cut' ? 160 : m === 'hall' ? 120 : 900, p = c.projectionMatrix; p.makePerspective(-n * x, n * x, n * y, -n * y, n, f);
    p.elements[8] = -(sh[0] * pw / W + 2 * (1 - pw / W) * (fx - .5)); p.elements[9] = -sh[1] * cover; c.projectionMatrixInverse.copy(p).invert(); return m;
  }
  const focus = (s) => { const F = [[0, .5], [.45, .54], [1, .71], [2.42, .7]]; let i = 0; while (i < 2 && F[i + 1][0] <= s) i++; const t = Math.min(1, (s - F[i][0]) / (F[i + 1][0] - F[i][0])); return F[i][1] + (F[i + 1][1] - F[i][1]) * t; };
  const part = (s) => (s < 2.42 ? 'cut' : s < 3.42 ? 'day' : s < 4.42 ? 'hall' : 'night');

  function scene(m) {
    if (m === mode) return; mode = m; const q = MOOD[m], k = (n, a, f = 1) => U[n].value.set(a[0] * f, a[1] * f, a[2] * f); U.uSun.value.set(...q.sun).normalize(); k('uSunCol', q.sunCol); k('uSkyTop', q.top); k('uSkyLow', q.low); k('uGround', q.ground); k('uAmb', q.amb); k('uBounce', [1, .80, .58], q.bounce); k('uNight', [1, .60, .32], q.night); k('uHall', [1, .82, .62], q.hall); k('uHaze', q.haze);
    U.uHazeD.value = q.hazeD; U.uExposure.value = tall && m === 'hall' ? q.exp * 1.5 : q.exp; U.uPunch.value = q.punch; U.uSat.value = q.sat; U.uCut.value = +(m === 'cut'); U.uSunOn.value = +!!q.box; U.uClouds.value = q.clouds; U.uFall.value = q.fall; U.uFlash.value = q.flash;
    const seen = { cut: ['gate', 'front', 'hall', 'under'], day: ['gate', 'front', 'hall', 'shrine', 'land', 'under'], hall: ['front', 'hall', 'shrine', 'under'], night: ['gate', 'front', 'land', 'under'] }[m]; temple.forEach((o) => (o.visible = seen.includes(o.area))); sky.visible = m !== 'cut'; bulbs.visible = m === 'night'; cars.forEach((o) => (o.visible = m === 'night'));
    town.forEach((o) => { const n = o.sets?.[m]; o.visible = !!n; if (n) { o.instanceMatrix = n; o.count = n.count; } }); shadow(q);
  }
  function draw(s) {
    if (wait) return;
    const m = aim(s); scene(m); R.info.reset(); U.uBack.value.multiplyMatrices(eye.matrixWorld, eye.projectionMatrixInverse);
    if (m === 'hall') {                                       // the same view from below the floor
      twin.matrixWorld.multiplyMatrices(flip, eye.matrixWorld); twin.matrixWorldInverse.copy(twin.matrixWorld).invert(); twin.projectionMatrix.copy(eye.projectionMatrix); twin.projectionMatrixInverse.copy(eye.projectionMatrixInverse); twin.position.setFromMatrixPosition(twin.matrixWorld);
      const hid = []; for (const o of temple) { if (o.visible && (o.kind === 5 || o.kind === 4)) { o.visible = false; hid.push(o); } else if (o.visible) o.material = reflectMat(o.kind); } sky.visible = false;
      twin.matrixWorldAutoUpdate = false; R.setRenderTarget(mirror); R.clear(); R.render(world, twin); R.setRenderTarget(null); for (const o of temple) o.material = material(o.kind); hid.forEach((o) => (o.visible = true)); sky.visible = true;
    }
    R.clear(); R.render(world, eye); last = s;
  }
  eye.matrixWorldAutoUpdate = false;
  function size(w, h, ratio, t) { W = Math.round(w * ratio); H = Math.round(h * ratio); if (t !== tall || W / H > wide + .01) { tall = t; wide = W / H; mode = ''; pickTown(); } R.setSize(W, H, false); U.uScreen.value.set(W, H); bulbs.material.uniforms.uH.value = H; mirror.setSize(Math.max(4, W >> 1), Math.max(4, H >> 1)); }

  // the town: only houses and trees that some view along the path can see are kept
  let spots = [];
  function pickTown() {
    if (!spots.length) return; const f = new Frustum(), pm = new Matrix4(), ball = new Sphere(), views = {}, c = new PerspectiveCamera();
    for (const m of ['day', 'night']) { const g = SEG[m]; views[m] = [0, .25, .5, .75, .999].map((t) => { aim(g.from + (g.to - g.from) * t, c); return [c.position.clone(), new Frustum().setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))]; }); }
    for (const [name, meshes, list] of spots) for (const m of ['day', 'night']) {
      const r = meshes[0].geometry.boundingSphere, keep = list.filter(([x, , z, , sc]) => { if (m === 'night' && ((Math.abs(x) < 60 && z > 24) || z > 70)) return false; ball.center.set(x, 5, z); ball.radius = r.radius * sc + 1; return views[m].some(([e, q]) => { const d = e.distanceTo(ball.center); return d > (name.startsWith('house') ? 14 : 11) && d < (phone ? 190 : 330) && q.intersectsSphere(ball); }) && !(m === 'night' && name.startsWith('tree') && views[m].some(([e]) => Math.hypot(e.x - x, e.z - z) < 16)); });
      const a = new Float32Array(Math.max(1, keep.length) * 16), M = new Matrix4(), Q = new Quaternion(), Y = v3(0, 1, 0); keep.forEach(([x, y, z, yaw, sx, sy], i) => M.compose(v3(x, y, z), Q.setFromAxisAngle(Y, yaw), v3(sx, sy, sx)).toArray(a, i * 16)); const at = new InstancedMesh(meshes[0].geometry, null, 0).instanceMatrix.constructor;
      const buf = new at(a, 16); buf.count2 = keep.length; meshes.forEach((o) => ((o.sets ??= {})[m] = keep.length ? buf : null));
    }
  }
  // chariot and town come after the first picture is up
  async function rest() {
    step(.35);
    await bring('chariot' + lite, (m, g) => { const k = m.material.name.split('.')[1].replace('car-', ''); add(g, /silver|gold/.test(k) ? 6 : k === 'led' ? 8 : 7, cars).visible = false; });
    step(.5); const by = {}; await bring('town', (m, g) => { const [name, k] = m.material.name.split('.'); const o = new InstancedMesh(g, material(k === 'leaf' ? 11 : 10), 1); o.frustumCulled = false; o.visible = false; add(g, k === 'leaf' ? 11 : 10, town, o); (by[name] ??= []).push(o); });
    const P = await places; spots = Object.entries(by).map(([n, o]) => [n, o, P[n]]); pickTown(); dispose(); world.add(bulbs);
    // draw order: solid things, then sky where nothing stands, then ground that may fade
    for (const o of temple) reflectMat(o.kind); step(.6); await breathe();
    for (const q of [3, 4, 5]) { mode = ''; aim(q); scene(part(q)); await R.compileAsync(world, eye); if (part(q) === 'hall') { wait = true; temple.forEach((o) => (o.material = reflectMat(o.kind))); await R.compileAsync(world, eye); temple.forEach((o) => (o.material = material(o.kind))); wait = false; } const now = last; draw(q); draw(now); step(.6 + (q - 2) * .13); await breathe(); await breathe(); }      // drawn once out of sight: the page only shows the second drawing
  }
  return { size, draw, rest, back: (q) => (far = q), info: R.info, renderer: R, U, MOOD, scene: () => mode, redo: () => (mode = ''), dispose: () => R.dispose(), aim, world };
}
