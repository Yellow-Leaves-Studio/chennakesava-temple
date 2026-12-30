// Draws the walk's pictures on the graphics chip. Each picture is laid on a grid of points that can be bent,
// so that near things travel further than far things on the way to the next picture.
export const GRID = { wide: [25, 15], tall: [13, 27], car: [27, 31] };
const VERT = `#version 300 es
in vec2 at, uv; out vec2 v; void main() { v = uv; gl_Position = vec4(at, 0., 1.); }`;
const FRAG = `#version 300 es
precision mediump float; in vec2 v; out vec4 c; uniform sampler2D pic; uniform float a; void main() { vec2 e = step(vec2(0.), v) * step(v, vec2(1.)); c = texture(pic, v) * a * e.x * e.y; }`;
export function makeFilm(canvas, lost) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false }); if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'at'); gl.bindAttribLocation(prog, 1, 'uv'); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); const alpha = gl.getUniformLocation(prog, 'a'); gl.enable(gl.BLEND); canvas.addEventListener('webglcontextlost', lost);
  const meshes = {}; let pos;
  for (const [size, [nx, ny]] of Object.entries(GRID)) {
    const vao = gl.createVertexArray(), uv = new Float32Array(nx * ny * 2), idx = []; gl.bindVertexArray(vao);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const k = y * nx + x; uv[2 * k] = x / (nx - 1); uv[2 * k + 1] = y / (ny - 1); if (x < nx - 1 && y < ny - 1) idx.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }
    const at = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, at); gl.bufferData(gl.ARRAY_BUFFER, uv.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); meshes[size] = { vao, at, uv, n: idx.length };
  }
  return {
    picture(b) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const p = { t, width: b.width, height: b.height, drop: () => gl.deleteTexture(t) }; b.close(); return p;
    },
    clear() { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    // move(x, y, k) says where a point of the picture goes, in picture heights from its middle. add: mix see-through pictures by adding them up
    lay(size, p, left, top, w, h, a, move, add) {
      const m = meshes[size], asp = p.width / p.height, n = m.uv.length / 2; if (!pos || pos.length !== n * 2) pos = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) { const q = move((m.uv[2 * k] - .5) * asp, m.uv[2 * k + 1] - .5, k); pos[2 * k] = (left + w / 2 + q[0] * h) / canvas.width * 2 - 1; pos[2 * k + 1] = 1 - (top + h / 2 + q[1] * h) / canvas.height * 2; }
      gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.at); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); gl.bindTexture(gl.TEXTURE_2D, p.t); gl.uniform1f(alpha, a); gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    },
  };
}
