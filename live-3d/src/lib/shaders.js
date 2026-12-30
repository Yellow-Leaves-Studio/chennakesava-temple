// The look of every surface, close to the Blender materials in redesign/3d/blender/real.py. One program per kind of surface, so nothing is decided per pixel.
const COMMON = /* glsl */`
#define sat(x) clamp(x, 0., 1.)
uniform vec3 uSun, uSunCol, uSkyTop, uSkyLow, uGround, uAmb, uBounce, uNight, uHall, uHaze; uniform float uHazeD, uClouds, uFall, uDusk; uniform sampler2D uNoise;
vec3 heaven(vec3 d) {                                       // the sky, also used for reflections
  float h = max(d.y, 0.); vec3 c = mix(uSkyLow, uSkyTop, mix(1. - exp(-h * uFall), smoothstep(-.02, .5, d.y), uDusk)); float s = max(dot(d, uSun), 0.); c += uSunCol * (.05 * pow(s, 8.) + .10 * pow(s, 60.));
  return c;
}
vec3 clouds(vec3 c, vec3 d) { float z = max(d.y, .03); vec2 p = d.xz / z * vec2(.055, .125); float n = textureLod(uNoise, p, 0.).r * .65 + textureLod(uNoise, p * 2.7 + .3, 0.).g * .35; return mix(c, mix(uSkyLow, vec3(.95, .9, .84) * max(uSkyLow.g * 1.6, .12), .8), smoothstep(.52, .86, n) * smoothstep(.04, .28, z) * uClouds); }
vec3 around(vec3 d) { return d.y > 0. ? heaven(d) : mix(uSkyLow * .7, uGround, sat(-d.y * 4.)); }
uniform float uExposure, uPunch, uSat;
vec3 finish(vec3 c) {                                       // film-like response (AgX), then the contrast of the Blender look
  c = AgXToneMapping(c * uExposure); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), uPunch); float g = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(g), c, uSat), 0.); return c;
}`;

export const VERT = /* glsl */`
in vec4 tint, lit; out vec3 vP, vN, vC; out vec4 vL; out vec4 vS; uniform mat4 uShadow; uniform float uSwing;
void main() {
  vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n; float r = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.23))) * 4375.5); vC = pow(tint.rgb, vec3(2.2)) * mix(.75, 1.15, r) * mix(vec3(1.06, 1., .94), vec3(.94, 1., 1.02), fract(r * 7.));
  #else
    vC = pow(tint.rgb, vec3(2.2));
  #endif
  vP = p.xyz; vN = n; vL = lit; vS = uShadow * vec4(p.xyz + normalize(n) * .018, 1.); gl_Position = projectionMatrix * viewMatrix * p;
}`;

// What polished silver sees on a festival night: a dark surround, warm lamps in front, one cool light behind, and the glow of its own garlands. Shared by the walk and the turning chariot
export const STUDIO = /* glsl */`
uniform vec3 uL[3], uLc[3];
vec3 studio(vec3 d, float r) {
  vec3 c = mix(vec3(.045, .020, .022), vec3(.30, .245, .195), smoothstep(-.02, .95, d.y));
  for (int i = 0; i < 3; i++) { float a = max(dot(d, uL[i]), 0.); c += uLc[i] * (mix(9., 2.4, r) * pow(a, mix(110., 24., r)) + .42 * pow(a, 8.)); } return c;
}`;

export const CARF = /* glsl */`
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vC; in vec4 vL, vS; out vec4 outColor;
uniform sampler2D uNoise, uSlope; uniform sampler2DShadow uSunMap; uniform float uTexel; uniform vec3 uHeart; uniform float uExposure, uPunch, uSat;
vec3 finish(vec3 c) { c = AgXToneMapping(c * uExposure); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), uPunch); float g = dot(c, vec3(.2126, .7152, .0722)); return max(mix(vec3(g), c, uSat), 0.); }
${STUDIO}
vec2 face(vec3 p, vec3 n) { return n.y > .7 ? p.xz : n.x > n.z ? p.zy : p.xy; }
float shade() { vec3 q = vS.xyz; float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, s = sin(a), c = cos(a); mat2 r = mat2(c, s, -s, c) * uTexel; float t = 0.; for (int i = 0; i < 4; i++) { float k = float(i) * 1.5708; t += texture(uSunMap, vec3(q.xy + r * vec2(cos(k + .4), sin(k + .4)), q.z)); } return t * .25; }
void main() {
  #if KIND == 8
    outColor = vec4(finish(vec3(1., .93, .80) * 5.), 1.); return;
  #endif
  vec3 n0 = normalize(vN) * (gl_FrontFacing ? 1. : -1.), n = n0, v = normalize(cameraPosition - vP), c = vC, an = abs(n0); float sky = vL.x * vL.x, ao = clamp(sky * 1.7, 0., 1.);
  vec2 uv = face(vP, an), dx = face(dFdx(vP), an), dy = face(dFdy(vP), an);
  #define BUMP(k, s) { vec2 g = (textureGrad(uSlope, uv * (k), dx * (k), dy * (k)).rg - .5) * (s); n = normalize(n - (an.y > .7 ? vec3(g.x, 0., g.y) : an.x > an.z ? vec3(0., g.y, g.x) : vec3(g.x, g.y, 0.))); }
  vec3 to = uHeart - vP; float far2 = dot(to, to); vec3 hl = to / sqrt(far2), lamp = vec3(1., .84, .62) * 2.6 / (.5 + far2) * smoothstep(-.2, .7, dot(n0, hl)) * (1. - smoothstep(2.6, 4.3, length(to.xz))) * step(vP.y, uHeart.y + .25);
  float s = shade(); vec3 col;
  #if KIND == 6
    c = mix(c * vec3(.16, .13, .11), c, smoothstep(.04, .42, sky)); BUMP(.9, 1.5) BUMP(2.6, 1.9) BUMP(7.1, .9)      // beaten by hand, never quite flat
    float grain = textureGrad(uNoise, uv * 1.7, dx * 1.7, dy * 1.7).r, r = mix(.10, .55, smoothstep(.35, .7, grain)); vec3 rd = reflect(-v, n), f = c + (1. - c) * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    vec3 e = studio(rd, r); col = f * (e * mix(.25, 1., ao) * mix(.65, 1., s) + lamp * .9 * (.4 + 1.2 * clamp(dot(rd, hl), 0., 1.))); for (int i = 0; i < 2; i++) col += c * uLc[i] * .035 * max(dot(n, uL[i]), 0.) * (i == 0 ? s : ao);
    float y = vP.y - uHeart.y; col += f * vec3(1., .92, .78) * (1.25 * exp(-abs(y - .66) * 5.) + .5 * exp(-abs(y + 2.05) * 5.)) * clamp(.5 + 3.2 * dot(n - n0, vec3(.5, 1., .5)), .12, 1.5) * ao; col *= mix(.38, 1., smoothstep(-4., -2.5, y));      // the strips of light along the eave and the base; the wheels stay in the dark
  #else
    c = mix(c * vec3(.35, .28, .24), c, smoothstep(.02, .30, sky)); BUMP(2.3, .25) vec3 light = vec3(.17, .125, .105) * sky * (1.2 + .8 * n.y) + lamp;
    for (int i = 0; i < 3; i++) light += uLc[i] * .30 * clamp((dot(n, uL[i]) + .12) / 1.12, 0., 1.) * (i == 0 ? s : ao); col = c * light;
    vec3 rd = reflect(-v, n); col += studio(rd, 1.) * (.022 + .25 * pow(1. - clamp(dot(n, v), 0., 1.), 5.)) * ao;
  #endif
  outColor = vec4(finish(col), 1.);
}`;

export const FRAG = /* glsl */`
precision highp float; precision highp sampler2DShadow;

#ifdef MIRROR
#define FACING (gl_FrontFacing ? -1. : 1.)
#else
#define FACING (gl_FrontFacing ? 1. : -1.)
#endif
in vec3 vP, vN, vC; in vec4 vL, vS; out vec4 outColor;
uniform sampler2D uSlope, uMirror; uniform sampler2DShadow uSunMap; uniform vec4 uTop; uniform vec2 uScreen; uniform vec4 uDisc; uniform float uCar, uCut, uSunOn, uTexel, uFlash;
${COMMON}
${STUDIO}
float shade() {
  if (uSunOn < .5) return 0.; vec3 q = vS.xyz; if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, s = sin(a), c = cos(a); mat2 r = mat2(c, s, -s, c) * uTexel;
  return .25 * (texture(uSunMap, vec3(q.xy + r * vec2(.9, .3), q.z)) + texture(uSunMap, vec3(q.xy + r * vec2(-.3, .9), q.z)) + texture(uSunMap, vec3(q.xy + r * vec2(-.9, -.3), q.z)) + texture(uSunMap, vec3(q.xy + r * vec2(.3, -.9), q.z)));
}
vec2 face(vec3 p, vec3 n) { return n.y > .7 ? p.xz : n.x > n.z ? p.zy : p.xy; }
vec4 brick(vec2 p, vec2 size, float off, float gap) {       // r = joint, g = this block's own shade
  float row = floor(p.y / size.y); p.x += mod(row, 2.) * off * size.x; vec2 q = fract(p / size) * size, id = vec2(floor(p.x / size.x), row); vec2 e = min(q, size - q); float w = max(length(fwidth(p)), .0005);
  return vec4((1. - smoothstep(gap, gap + w + .006, min(e.x, e.y))) * sat(gap / (w * .5 + .004)) * sat(1.3 - w * 6.), fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5), 0., 0.);
}
#define mul(c, k, f) c = mix(c, c * (k), f)
void main() {
  #if (KIND == 10 || KIND == 11) && !defined(MIRROR)          // the town and the chariot come and go as a fine grain, so they need no sorting
    if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) < uCut) discard;
  #elif KIND == 6 || KIND == 7 || KIND == 8
    if (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) >= uCar) discard;
  #endif
  vec3 n0 = normalize(vN) * FACING, n = n0, v = normalize(cameraPosition - vP), c = vC, an = abs(n0); vec4 l = vL * vL * uTop;
  vec2 uv = face(vP, an), dx = face(dFdx(vP), an), dy = face(dFdy(vP), an);
  float side = (1. - smoothstep(.35, .75, an.y)), up = smoothstep(.55, .9, n0.y), ao = sat(max(vL.x * 1.15, vL.w * 1.3)), rough = .9, metal = 0., spec = .02, wet = 0.;
  #define N(k) textureGrad(uNoise, uv * (k), dx * (k), dy * (k))
  #define BUMP(k, s) { vec2 g = (textureGrad(uSlope, uv * (k), dx * (k), dy * (k)).rg - .5) * (s); vec3 q = an.y > .7 ? vec3(g.x, 0., g.y) : an.x > an.z ? vec3(0., g.y, g.x) : vec3(g.x, g.y, 0.); n = normalize(n - q); }
  #if KIND == 9
    c = uGround;
  #elif KIND == 2                                            // glimpse of a lamp-lit room
    outColor = vec4(finish(vec3(1., .5, .16) * uFlash), 1.); return;
  #else
    float mid = N(.27).r, big = N(.045).r, fine = N(1.1).g, streak = textureGrad(uNoise, uv * vec2(.42, .035), dx * vec2(.42, .035), dy * vec2(.42, .035)).r;
  #endif
  #if KIND == 0                                              // limewash and faded enamel, dirty in the corners, dark on the ledges
    float g = dot(c, vec3(.3, .6, .1)); c = mix(vec3(g), c, .86) * .86; mul(c, vec3(.80, .70, .55), smoothstep(.42, .72, mid) * .28); c = mix(c, vec3(.62, .52, .40), smoothstep(.4, .68, big) * .22);
    mul(c, vec3(.36, .31, .26), smoothstep(.52, .74, streak) * .62 * side); c = mix(c, vec3(.19, .165, .135), mix(.06, .62, smoothstep(.5, .95, mid + big * .4)) * up);
    mul(c, vec3(.27, .19, .12), (1. - smoothstep(.30, .80, ao)) * .85); c = mix(c, vec3(.06, .045, .035), (1. - smoothstep(.15, .55, ao)) * .6); c = mix(c, vec3(.50, .43, .34), smoothstep(.62, .74, fine) * .5 * smoothstep(.5, .6, mid)); BUMP(1.1, .55) BUMP(.27, .35)
  #elif KIND == 1                                            // granite blocks: speckled, stained, joints between courses
    float g = dot(c, vec3(.3, .6, .1)); c = mix(vec3(g), c, .8) * .74; vec4 b = brick(vec2(vP.x + vP.z, vP.y), vec2(1.55, .62), .43, .004); c *= mix(vec3(1.), mix(vec3(.86), vec3(1.1, 1.07, 1.02), b.g) * mix(vec3(1.), vec3(.45, .41, .37), b.r), side);
    float spk = N(3.1).b; mul(c, vec3(.35, .33, .32), smoothstep(.56, .7, spk) * .5); c = mix(c, vec3(.62, .58, .52), (1. - smoothstep(.32, .44, spk)) * .3);
    mul(c, vec3(.66, .56, .44), smoothstep(.42, .74, mid) * .5); mul(c, vec3(.34, .31, .28), smoothstep(.5, .72, streak) * .7 * side); mul(c, vec3(.26, .21, .16), (1. - smoothstep(.15, .7, ao)) * .8); c = mix(c, vec3(.17, .15, .125), mix(.08, .42, smoothstep(.4, .8, mid)) * up); BUMP(1.1, .8) BUMP(.27, .6)
  #elif KIND == 4 || KIND == 9
    #if KIND == 9
      float mid = N(.27).r, big = N(.045).r, fine = N(1.1).g, streak = big;
    #endif
    vec4 b = brick(vP.xz, vec2(1.25, .85), .37, .006); vec3 slab = mix(vec3(.36, .315, .26), vec3(.46, .42, .36), smoothstep(.35, .7, mid)) * mix(.78, 1.12, b.g) * mix(vec3(1.), vec3(.42, .37, .3), b.r);
    slab = mix(slab, vec3(.40, .31, .22), smoothstep(.45, .7, big) * .6); slab = mix(slab, vec3(.16, .14, .12), smoothstep(.6, .78, streak) * .35); vec3 earth = mix(vec3(.40, .29, .19), vec3(.28, .20, .13), smoothstep(.35, .7, mid));
    c = mix(earth, slab, smoothstep(-.03, -.01, vP.y)); c = mix(c, vec3(.09, .07, .055), (1. - smoothstep(.2, .7, ao)) * .6); BUMP(1.1, .6)
  #elif KIND == 5                                            // polished floor
    vec4 b = brick(vP.xz, vec2(1.2), 0., .002); c = c * vec3(.42, .42, .44) * mix(vec3(1.), vec3(.75, .75, .78), b.g) * (1. - .7 * b.r); c = mix(c, vec3(.11, .11, .115), smoothstep(.56, .74, mid) * .25); wet = 1.; rough = mix(.07, .34, smoothstep(.35, .75, mid));
  #elif KIND == 3                                            // brass and copper
    mul(c, vec3(.42, .30, .20), smoothstep(.4, .75, mid) * .6); mul(c, vec3(.2, .13, .08), (1. - smoothstep(.15, .6, ao)) * .6); metal = 1.; rough = mix(.24, .55, smoothstep(.3, .7, mid)); BUMP(1.1, .22)
  #elif KIND == 6                                            // beaten silver and gold
    mul(c, vec3(.22, .19, .16), (1. - smoothstep(.2, .62, ao)) * .75); metal = 1.; rough = .26; BUMP(2.3, .75) BUMP(6.1, .5)
  #elif KIND == 7                                            // cloth, wood, flowers, horses
    mul(c, vec3(.4, .34, .3), (1. - smoothstep(.15, .6, ao)) * .7); spec = .04; rough = .55; BUMP(2.3, .2)
  #elif KIND == 8
    outColor = vec4(finish(vec3(1., .88, .70) * 5.), 1.); return;
  #elif KIND == 10                                           // houses and trunks
    c *= mix(1., .7, smoothstep(.35, .7, big)); l.x *= mix(.5, 1., smoothstep(0., 3., vP.y));
  #elif KIND == 11                                           // leaves
    c *= mix(1.15, .55, smoothstep(.3, .7, mid)); l.x *= mix(.35, 1., smoothstep(2., 8., vP.y)); n = normalize(n0 + vec3(0., .5, 0.));
  #endif
  float s = shade(), nl = dot(n, uSun), d = sat(nl); 
  #if KIND == 11
    d = d * .7 + .3 * sat(-nl); 
  #endif
  vec3 light = uAmb * l.x * (.55 + .45 * sat(n.y * .5 + .5) * 1.2) + uBounce * l.y + uNight * l.z + uHall * l.w + uSunCol * (d * s);
  vec3 rd = reflect(-v, n), h = normalize(v + uSun); float nv = sat(dot(n, v)), fr = pow(1. - nv, 5.); vec3 col;
  float gl = pow(sat(dot(n, h)), mix(900., 12., sqrt(rough))) * mix(18., .9, sqrt(rough)) * s * step(0., nl);
  if (metal > .5) {
    vec3 f = c + (1. - c) * fr, soft = uAmb * l.x * .5 + uBounce * l.y + uNight * l.z + uHall * l.w; float occ = sat(ao * 1.35);
    vec3 env = mix(uGround * .22, heaven(rd), smoothstep(-.12 - rough * .5, .10 + rough * .7, rd.y)) * (.55 + .9 * smoothstep(.2, 1., rd.y)); col = f * (env * occ * mix(.25, 1., l.x) + soft * (.35 + .9 * pow(sat(rd.y * .5 + .5), 2.)) + uSunCol * (gl * 1.6 + .05 * d * s));
    #if KIND == 6
      col += f * studio(rd, .45) * (.25 + 1.5 * vL.z * vL.z * uTop.z) * uNight.r * mix(.3, 1., ao);
    #endif
  } else {
    col = c * light + (spec + (1. - spec) * fr * (1. - rough) * .6) * around(rd) * sat(ao * 1.2) * l.x * step(.001, uAmb.r) + uSunCol * gl * spec;
    #if KIND == 5
      vec2 q = gl_FragCoord.xy / uScreen + (vec2(big, mid) - .5) * vec2(.004, .010); float lod = 1.2 + rough * 7.; vec3 m = textureLod(uMirror, q, lod).rgb * .4 + textureLod(uMirror, q + vec2(0., .012 + .03 * rough), lod + .5).rgb * .3 + textureLod(uMirror, q - vec2(0., .012 + .03 * rough), lod + .5).rgb * .3;
      float pk = max(m.r, max(m.g, m.b)); m *= 1. / (1. + pk * .9); m = mix(m, m * vec3(1.1, .74, .30), smoothstep(.10, .45, pk) * step(abs(vP.x), 3.));
      col += m * (.045 + .62 * pow(1. - sat(dot(n0, v)), 4.)) * mix(1.15, .6, rough * 2.5);
    #endif
  }
  float z = distance(cameraPosition, vP), fog = (1. - exp(-z / uHazeD)) * (1. - uCut); col = mix(col, uHaze, fog);
  #ifdef MIRROR
    outColor = vec4(min(col, 4.), 1.); return;
  #endif
  float a = 1.;
  #if KIND == 4 || KIND == 9
    if (uCut > 0.) a = 1. - uCut * smoothstep(uDisc.z, uDisc.w, distance(vP, vec3(uDisc.x, 0., uDisc.y)) + mid * 6.);      // the ground ends in a soft circle
  #endif
  outColor = vec4(finish(col) * a, a);
}`;

export const SKYV = /* glsl */`out vec3 vD; uniform mat4 uBack; void main() { vec4 a = uBack * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - cameraPosition; gl_Position = vec4(position.xy, 1., 1.); }`;
export const SKYF = /* glsl */`precision highp float; in vec3 vD; out vec4 outColor; uniform float uCut; ${COMMON}
void main() { vec3 d = normalize(vD), c = clouds(heaven(d), d); c = mix(uHaze, c, smoothstep(-.01, .10, d.y)); float r = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); outColor = vec4(finish(c) + (r - .5) / 255., 1.) * (1. - uCut); }`;

export const BULBV = /* glsl */`uniform float uH, uSize; out float vA; void main() { vec4 p = viewMatrix * vec4(position, 1.); float s = uSize * uH * projectionMatrix[1][1] / -p.z; gl_PointSize = clamp(s, 3., 60.); vA = min(1., s * s / 9. + .25); gl_Position = projectionMatrix * p; }`;
export const BULBF = /* glsl */`precision mediump float; uniform float uGlow; in float vA; out vec4 outColor; void main() { float r = length(gl_PointCoord - .5) * 2.; float k = max(0., 1. - r); float core = (1. - smoothstep(.2, .34, r)); outColor = vec4((vec3(1., .52, .18) * k * k * .55 + vec3(1., .86, .6) * core) * vA * uGlow, 0.); }`;

// Two small repeating pictures made on the graphics chip at the start, so nothing is downloaded for them: cloudy noise at three sizes, and the slopes of it for relief
export const NOISEF = /* glsl */`precision highp float; in vec2 vU; out vec4 outColor; uniform float uPart;
vec2 h(vec2 p, float n) { p = mod(p, n); vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2. - 1.; }
float g(vec2 p, float n) { vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(dot(h(i, n), f), dot(h(i + vec2(1, 0), n), f - vec2(1, 0)), u.x), mix(dot(h(i + vec2(0, 1), n), f - vec2(0, 1)), dot(h(i + 1., n), f - 1.), u.x), u.y); }
float fbm(vec2 u, float n, float k) { float a = 1., s = 0., t = 0.; for (int i = 0; i < 6; i++) { s += a * g(u * n + float(i) * 7., n); t += a * a; a *= k; n *= 2.; if (n > 260.) break; } return .5 + s / sqrt(t) * .42; }
float tall(vec2 u) { return fbm(u, 10., .68); }
void main() { if (uPart < .5) outColor = vec4(fbm(vU, 5., .6), fbm(vU + .37, 20., .7), fbm(vU + .71, 48., .8), 1.); else { float e = 1. / 512.; outColor = vec4(.5 + (tall(vU + vec2(e, 0.)) - tall(vU - vec2(e, 0.))) * 2.2, .5 + (tall(vU + vec2(0., e)) - tall(vU - vec2(0., e))) * 2.2, 0., 1.); } }`;
