// Draws the temple that Blender made (blender/temple.py) with the light Blender worked out (blender/bake.py). No libraries.
async function load(url, onProgress) {
  const res = await fetch(url); if (!res.ok) throw new Error('model ' + res.status);
  const size = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (size) onProgress(got / size * .85); }
  const buf = await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), u8 = new Uint8Array(buf), hl = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))), { nv, ni } = h; let o = 4 + hl;
  const undo = (n, bytes, out, stride, at) => { let a = 0; for (let i = 0; i < n; i++) { let d = 0; for (let b = 0; b < bytes; b++) d |= u8[o + b * n + i] << (8 * b); a = (a + d) | 0; out[i * stride + at] = a; } o += n * bytes; };
  const pos = new Uint16Array(nv * 4), nor = new Int8Array(nv * 4), col = new Uint8Array(nv * 4), light = new Uint8Array(nv * 4), idx = new Uint32Array(ni);
  for (let i = 0; i < 3; i++) undo(nv, 2, pos, 4, i);
  for (let i = 0; i < 3; i++) { for (let k = 0; k < nv; k++) nor[k * 4 + i] = u8[o + k] << 24 >> 24; o += nv; }
  for (let k = 0; k < nv; k++) col[k * 4 + 3] = u8[o + k]; o += nv;
  for (let i = 0; i < 3; i++) undo(nv, 1, col, 4, i);
  for (let i = 0; i < 4; i++) undo(nv, 1, light, 4, i);
  undo(ni, 4, idx, 1, 0);
  return { ...h, pos, nor, col, light, idx, lampPos: new Float32Array(buf.slice(o, o + h.lamps * 12)) };
}
// ---------- small maths
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const look = (e, t, u = [0, 1, 0]) => { const z = norm(sub(e, t)), x = norm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const persp = (fov, asp, n, f, sx, sy) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const mix = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((x, i) => mix(x, b[i], t)), smooth = (t) => t * t * (3 - 2 * t), hex = (h) => [h >> 16, (h >> 8) & 255, h & 255];

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in vec4 b;
uniform mat4 vp, sm; uniform vec3 lo, sz; out vec3 wp, nn, cc; out vec4 sp; out vec4 bk; flat out int m;
void main(){ vec3 q=lo+p*sz; wp=q; nn=n.xyz; cc=c.rgb; m=int(c.a*255.+.5); bk=b; sp=sm*vec4(q+n.xyz*.12,1.); gl_Position=vp*vec4(q,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 wp, nn, cc; in vec4 sp, bk; flat in int m; out vec4 o; uniform vec4 top; uniform float inside, mirror; uniform sampler2D refl; uniform vec2 res;
uniform vec3 eye, sun, sunC, sky, bounce, haze; uniform float lampI, time, vol, fade, expo; uniform mat4 sm; uniform sampler2DShadow sh;
float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float lit(vec3 q){ if(any(greaterThan(abs(q-.5),vec3(.499)))) return 1.; float s=0., e=1./float(textureSize(sh,0).x); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(sh,vec3(q.xy+vec2(x,y)*e*1.1,q.z-.0007)); return s/9.; }
void main(){
  if(mirror>.5 && wp.y<1.36) discard;
  vec3 n=normalize(nn), v=normalize(eye-wp), a=pow(cc,vec3(2.2)); vec4 L=bk*bk*top; float ao=L.x;
  float g=noise(wp*1.7)*.6+noise(wp*7.)*.4, g2=noise(wp*23.);
  if(m==1||m==4) a*=mix(.74,1.14,g)*mix(.88,1.06,g2);
  if(m==0) { a*=mix(.94,1.03,g); a=mix(a,a*vec3(.74,.62,.46),smoothstep(.42,.08,ao)*.6*(1.-inside)); }
  if(m==4) { vec2 t=abs(fract(wp.xz/1.6)-.5); a*=mix(.8,1.,smoothstep(.5,.485,max(t.x,t.y))); }
  float s=lit(sp.xyz*.5+.5), d=max(dot(n,sun),0.)*s, fl=.92+.08*sin(time*7.+wp.x*3.1+wp.y*1.7)*sin(time*4.3+wp.z*2.3);
  vec3 lampC=vec3(1.,.5,.14)*lampI*fl;
  vec3 col=a*(sunC*(d+mix(L.y,L.w*1.6,inside)*vec3(1.,.8,.62)) + sky*(.75+.25*n.y)*ao*1.35 + bounce*(.5-.5*n.y)*ao + lampC*min(L.z,1.5));
  if(m==2) col=mix(a*sky*.25, mix(a*3.,vec3(1.,.42,.09),.6)*1.7*fl, clamp(lampI*.6,0.,1.));
  if(m==3){ vec3 r=reflect(-v,n); float f=.55+.45*pow(1.-max(dot(n,v),0.),4.); vec3 env=mix(bounce*1.4,sky*2.2+haze*.5,smoothstep(-.35,.6,r.y))*min(1.,ao*1.6+.1); vec3 sp2=sunC*(pow(max(dot(r,sun),0.),60.)*3.+pow(max(dot(r,sun),0.),9.)*.5)*s; col=a*(env*f*1.7+sp2*1.6+sunC*d*.5+lampC*(L.z*1.5+.25)); }
  if(m==5){ float f=.16+.84*pow(1.-max(dot(n,v),0.),5.); vec3 r=inside>.5?texture(refl,gl_FragCoord.xy/res+vec2(noise(wp*2.)-.5,noise(wp*2.+9.)-.5)*.006).rgb:sky*ao; vec2 t=abs(fract(wp.xz/1.2)-.5); col=col*mix(.6,1.,smoothstep(.5,.49,max(t.x,t.y)))+r*r*f*1.5; }
  if(vol>0.){ vec3 ray=wp-eye; float len=length(ray), j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), acc=0.; for(int i=0;i<22;i++){ vec3 q=eye+ray*(float(i)+j)/22.; vec4 z=sm*vec4(q,1.); vec3 u=z.xyz*.5+.5; acc+=(any(greaterThan(abs(u-.5),vec3(.499)))?1.:texture(sh,vec3(u.xy,u.z-.0007))); } col+=sunC*vec3(1.,.8,.5)*acc/22.*min(len,46.)*.0062*vol; }
  float dist=length(wp-eye); col=mix(col,haze,(1.-exp(-dist*.0035))*fade*.45);
  col*=expo; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); col=pow(clamp(col,0.,1.),vec3(1./2.2));
  col+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;
  float al=1.; if(fade>0.&&m==4) { vec2 r=max(abs(wp.xz-vec2(0.,-37.))-vec2(30.,50.),0.); al=smoothstep(34.,0.,length(r)); }
  o=vec4(col*al,al);
}`;
const DV = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 vp; uniform vec3 lo, sz; void main(){ gl_Position=vp*vec4(lo+p*sz,1.); }`;
const DF = `#version 300 es
precision highp float; void main(){}`;
const LV = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 vp; uniform float time,px,k; out float f; void main(){ gl_Position=vp*vec4(p,1.); f=.8+.2*sin(time*9.+p.x*12.+p.z*7.)*sin(time*5.+p.y*9.); gl_PointSize=min(90.,px*k*f/gl_Position.w); }`;
const LF = `#version 300 es
precision highp float; in float f; uniform float a; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=pow(max(0.,1.-d),3.)*.55+smoothstep(.16,.05,d)*1.4; o=vec4(vec3(1.,.62,.24)*g*f*a,0.); }`;
const PV = `#version 300 es
layout(location=0) in vec4 s; uniform mat4 vp; uniform float time,px; uniform vec3 eye; out float r; flat out int k; void main(){ float t=time*.05*(.6+s.w*.8)+s.y; vec3 p=vec3((s.x-.5)*64.+sin(time*.5+s.w*40.)*1.6,(1.-fract(t))*46.,(s.z-.5)*56.+20.+cos(time*.4+s.w*30.)); gl_Position=vp*vec4(p,1.); r=time*(1.+s.w*2.)+s.x*40.; k=int(s.w*997.)%4; gl_PointSize=min(60.,px*.34/gl_Position.w); }`;
const PF = `#version 300 es
precision highp float; in float r; flat in int k; uniform float a; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; float c=cos(r),s=sin(r); q=vec2(c*q.x-s*q.y,s*q.x+c*q.y); q.y/=.25+.6*abs(sin(r*.7)); float e=smoothstep(.5,.4,length(q*vec2(1.25,1.))); vec3 col=k==0?vec3(.86,.1,.32):k==1?vec3(1.,.85,.4):vec3(.98,.68,.07); o=vec4(col*(.75+.25*sin(r)),1.)*e*a; }`;

export async function start(canvas, { onProgress, onFrame }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const main = prog(VS, FS), depth = prog(DV, DF), lampP = prog(LV, LF), petalP = prog(PV, PF);
  const g = await load(new URL('./temple.bin.gz', import.meta.url), onProgress), size = g.hi.map((x, i) => x - g.lo[i]);
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  [[g.pos, 3, gl.UNSIGNED_SHORT], [g.nor, 4, gl.BYTE], [g.col, 4, gl.UNSIGNED_BYTE], [g.light, 4, gl.UNSIGNED_BYTE]].forEach(([d, n, t], i) => { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, true, i ? 0 : 8, 0); });
  buf(g.idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
  const lv = gl.createVertexArray(); gl.bindVertexArray(lv); buf(g.lampPos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const NP = 420, pv = gl.createVertexArray(); gl.bindVertexArray(pv); buf(new Float32Array(NP * 4).map(() => Math.random())); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  // ---------- sun shadows
  const SR = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / (innerWidth < 800 ? 2 : 1), st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SR, SR);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  let lastSun = '', SM, mw = 0, mh = 0;
  // what the polished floor of the hall reflects: the same scene seen from below the floor
  const mt = gl.createTexture(), mr = gl.createRenderbuffer(), mf = gl.createFramebuffer();
  const mirrorSize = (w, h) => { if (w === mw && h === mh) return; mw = w; mh = h; gl.bindTexture(gl.TEXTURE_2D, mt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindRenderbuffer(gl.RENDERBUFFER, mr); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, mf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mt, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mr); };
  mirrorSize(8, 8);
  onProgress(1);

  const api = { tris: g.ni / 3,
    draw(f, time) {                                                      // f: camera and light for this moment
      const dpr = Math.min(devicePixelRatio || 1, 1.75), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const sun = norm(f.sun), k = sun.map((x) => x.toFixed(3)).join();
      if (k !== lastSun) { lastSun = k; const c = [0, 14, -34]; SM = mul(ortho(62, 1, 260), look([c[0] + sun[0] * 130, c[1] + sun[1] * 130, c[2] + sun[2] * 130], c)); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SR, SR); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.vp, false, SM); gl.uniform3fv(depth.u.lo, g.lo); gl.uniform3fv(depth.u.sz, size); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
      const P = persp(f.fov * Math.PI / 180, w / h, .3, 400, f.shift[0], f.shift[1]), VW = look(f.eye, f.at), VP = mul(P, VW), u = main.u, FY = 1.35;
      const scene = (m, mirror) => {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(main.p); gl.uniformMatrix4fv(u.vp, false, m); gl.uniformMatrix4fv(u.sm, false, SM);
        for (const [k, v] of Object.entries({ eye: mirror ? [f.eye[0], 2 * FY - f.eye[1], f.eye[2]] : f.eye, sun, sunC: f.sunC, sky: f.sky, bounce: f.bounce, haze: f.haze, lo: g.lo, sz: size })) gl.uniform3fv(u[k], v);
        for (const [k, v] of Object.entries({ lampI: f.lamp, time, vol: mirror ? 0 : f.vol, fade: f.fade, expo: f.expo, inside: f.inside, mirror: +mirror })) gl.uniform1f(u[k], v);
        gl.uniform4fv(u.top, g.top); gl.uniform2f(u.res, w, h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mirror ? null : mt); gl.uniform1i(u.refl, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); gl.uniform1i(u.sh, 0); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, g.ni, gl.UNSIGNED_INT, 0);
      };
      if (f.inside > .5) { gl.activeTexture(gl.TEXTURE0); mirrorSize(w >> 1, h >> 1); gl.bindFramebuffer(gl.FRAMEBUFFER, mf); gl.viewport(0, 0, mw, mh); scene(mul(P, mul(VW, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * FY, 0, 1]))), true); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); scene(VP, false);
      gl.depthMask(false);
      if (f.lamp > .02) { gl.useProgram(lampP.p); gl.uniformMatrix4fv(lampP.u.vp, false, VP); gl.uniform1f(lampP.u.time, time); gl.uniform1f(lampP.u.px, h); gl.uniform1f(lampP.u.k, 1.5); gl.uniform1f(lampP.u.a, Math.min(1, f.lamp * .55)); gl.bindVertexArray(lv); gl.drawArrays(gl.POINTS, 0, g.lamps); }
      if (f.petal > .02) { gl.useProgram(petalP.p); gl.uniformMatrix4fv(petalP.u.vp, false, VP); gl.uniform1f(petalP.u.time, time); gl.uniform1f(petalP.u.px, h); gl.uniform1f(petalP.u.a, f.petal); gl.bindVertexArray(pv); gl.drawArrays(gl.POINTS, 0, NP); }
      gl.bindVertexArray(null); gl.depthMask(true);
    } };
  return api;
}
export { mix, mixv, smooth, hex };
