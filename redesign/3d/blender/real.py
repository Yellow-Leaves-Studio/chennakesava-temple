"""The temple with weathered materials, a real sky and a town around it, rendered in Cycles.
Blender -b temple.blend --python real.py -- OUTDIR SPEC.json
SPEC: {"mode": "cut|day|hall|night", "w": 1600, "h": 900, "spp": 64, "exp": 0, "shots": [[name, eye, look-at, vertical fov, [shift x, shift y]], ...]}   points are x, up, towards the street"""
import bpy, time, sys, math, json, os, random
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; OUT, J = A[0], json.load(open(A[1])); CUT = J['mode'] == 'cut'; MODE = 'day' if CUT else J['mode']; S = bpy.context.scene
b = lambda p: Vector((p[0], -p[2], p[1])); rnd = random.Random(4)
HAZE = {'day': (.66, .68, .70), 'hall': (.8, .74, .64), 'night': (.10, .075, .15)}[MODE]; HDIST = {'day': 1500, 'hall': 1500, 'night': 420}[MODE]

class T:                                                   # small helper for building node trees
    def __init__(s, tree): s.t = tree; tree.nodes.clear()
    def n(s, kind, ins=None, **kw):
        q = s.t.nodes.new('ShaderNode' + kind)
        for a, v in kw.items(): setattr(q, a, v)
        for a, v in (ins or {}).items(): s.put(q.inputs[a], v)
        return q
    def put(s, sock, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        elif hasattr(v, 'outputs'): s.t.links.new(v.outputs[0], sock)
        else: sock.default_value = v
    def math(s, op, a, c=0.): return s.n('Math', {0: a, 1: c}, operation=op).outputs[0]
    def ramp(s, v, a, c, lo=0., hi=1.): return s.n('MapRange', {0: v, 1: a, 2: c, 3: lo, 4: hi}, interpolation_type='SMOOTHSTEP').outputs[0]
    def noise(s, vec, scale, detail=6, rough=.55): return s.n('TexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs[0]
    def mix(s, f, a, c, mode='MIX'): q = s.n('Mix', data_type='RGBA', blend_type=mode); s.put(q.inputs[0], f); s.put(q.inputs[6], a); s.put(q.inputs[7], c); return q.outputs[2]
    def scale(s, vec, k): return s.n('VectorMath', {0: vec, 1: k}, operation='MULTIPLY').outputs[0]
    def end(s, shader):                                    # distance haze, seen by the camera only
        if CUT: s.put(s.n('OutputMaterial').inputs[0], shader); return
        d = s.n('CameraData').outputs['View Distance']; f = s.math('SUBTRACT', 1., s.math('EXPONENT', s.math('DIVIDE', d, -HDIST))); f = s.math('MULTIPLY', f, s.n('LightPath').outputs['Is Camera Ray'])
        if MODE == 'hall': f = s.math('MULTIPLY', f, .15)
        e = s.n('Emission', {0: (*HAZE, 1), 1: 1.}); m = s.n('MixShader', {0: f, 1: shader, 2: e}); s.put(s.n('OutputMaterial').inputs[0], m)

def surface(m):
    m.use_nodes = True; t = T(m.node_tree); k = m.name; P = t.n('TexCoord').outputs['Object']; G = t.n('NewGeometry'); xyz = t.n('SeparateXYZ', {0: P}); nz = t.n('SeparateXYZ', {0: G.outputs['Normal']}).outputs[2]
    c = t.n('VertexColor', layer_name='paint').outputs[0]
    if k == 'inside':
        s = t.n('BsdfPrincipled', {'Base Color': (.02, .015, .01, 1), 'Roughness': 1., 'Emission Color': (1, .5, .16, 1), 'Emission Strength': 1.6 if MODE == 'night' else .25 if MODE == 'hall' else 0.}); t.end(s); return
    ao = t.n('AmbientOcclusion', {'Distance': .55}, samples=6).outputs['AO']; ao2 = t.n('AmbientOcclusion', {'Distance': .12}, samples=4).outputs['AO']
    big = t.noise(P, .35, 5); mid = t.noise(P, 2.2, 8, .62); fine = t.noise(P, 26., 8, .7); streak = t.noise(t.scale(P, (3.2, 3.2, .28)), 1., 7, .65)
    side = t.ramp(t.math('ABSOLUTE', nz), .75, .35); top = t.ramp(nz, .55, .9)
    if k == 'paint':                                       # limewash and faded enamel: softer than the tin, dirty in the corners, black on the ledges
        c = t.n('HueSaturation', {'Saturation': .86, 'Value': .86, 'Color': c}).outputs[0]
        c = t.mix(t.ramp(mid, .42, .72, 0, .28), c, t.mix(1., c, (.80, .70, .55, 1), 'MULTIPLY')); c = t.mix(t.ramp(big, .4, .68, 0, .22), c, (.62, .52, .40, 1))
        c = t.mix(t.math('MULTIPLY', t.ramp(streak, .52, .74, 0, .62), side), c, t.mix(1., c, (.36, .31, .26, 1), 'MULTIPLY'))
        c = t.mix(t.math('MULTIPLY', t.ramp(t.math('ADD', mid, t.math('MULTIPLY', big, .4)), .5, .95, .06, .62), top), c, (.19, .165, .135, 1))
        c = t.mix(t.ramp(ao, .72, .18, 0, .8), c, t.mix(1., c, (.27, .19, .12, 1), 'MULTIPLY')); c = t.mix(t.ramp(ao2, .6, .15, 0, .55), c, (.06, .045, .035, 1))
        c = t.mix(t.math('MULTIPLY', t.ramp(fine, .62, .74, 0, .5), t.ramp(mid, .5, .6)), c, (.50, .43, .34, 1)); r, H, st = t.ramp(mid, .3, .7, .62, .92), (fine, .35, mid, .65), .32
    elif k == 'stone':                                     # granite blocks: speckled, stained, joints between courses
        c = t.n('HueSaturation', {'Saturation': .8, 'Value': .74, 'Color': c}).outputs[0]
        uv = t.n('CombineXYZ', {0: t.math('ADD', xyz.outputs[0], xyz.outputs[1]), 1: xyz.outputs[2]}).outputs[0]
        br = t.n('TexBrick', {'Vector': uv, 'Color1': (.86, .86, .86, 1), 'Color2': (1.1, 1.07, 1.02, 1), 'Mortar': (.42, .38, .34, 1), 'Scale': 1., 'Mortar Size': .006, 'Mortar Smooth': .3, 'Brick Width': 1.55, 'Row Height': .62}, offset=.43)
        c = t.mix(side, c, t.mix(1., c, br.outputs[0], 'MULTIPLY')); spk = t.noise(P, 95., 3, .8); c = t.mix(t.ramp(spk, .56, .7, 0, .5), c, t.mix(1., c, (.35, .33, .32, 1), 'MULTIPLY')); c = t.mix(t.ramp(spk, .44, .32, 0, .3), c, (.62, .58, .52, 1))
        c = t.mix(t.ramp(mid, .42, .74, 0, .5), c, t.mix(1., c, (.66, .56, .44, 1), 'MULTIPLY')); c = t.mix(t.math('MULTIPLY', t.ramp(streak, .5, .72, 0, .7), side), c, t.mix(1., c, (.34, .31, .28, 1), 'MULTIPLY'))
        c = t.mix(t.ramp(ao, .7, .15, 0, .8), c, t.mix(1., c, (.26, .21, .16, 1), 'MULTIPLY')); c = t.mix(t.math('MULTIPLY', t.ramp(mid, .4, .8, .08, .42), top), c, (.17, .15, .125, 1)); r, H, st = t.ramp(mid, .3, .7, .68, .95), (fine, .6, mid, .8), .5
    elif k == 'ground':
        yard = t.ramp(xyz.outputs[2], -.03, -.01); br = t.n('TexBrick', {'Vector': P, 'Color1': (.78, .78, .78, 1), 'Color2': (1.12, 1.08, 1.02, 1), 'Mortar': (.36, .31, .25, 1), 'Scale': 1., 'Mortar Size': .009, 'Mortar Smooth': .4, 'Brick Width': 1.25, 'Row Height': .85}, offset=.37)
        slab = t.mix(1., t.mix(t.ramp(mid, .35, .7), (.36, .315, .26, 1), (.46, .42, .36, 1)), br.outputs[0], 'MULTIPLY'); slab = t.mix(t.ramp(big, .45, .7, 0, .6), slab, (.40, .31, .22, 1)); slab = t.mix(t.ramp(streak, .6, .78, 0, .35), slab, (.16, .14, .12, 1))
        earth = t.mix(t.ramp(mid, .35, .7), (.40, .29, .19, 1), (.28, .20, .13, 1)); c = t.mix(yard, earth, slab); c = t.mix(t.ramp(ao, .8, .25, 0, .6), c, (.09, .07, .055, 1)); r, H, st = t.ramp(mid, .3, .7, .55, .9), (fine, .5, t.math('SUBTRACT', 1., br.outputs[1]), .6), .4
    elif k == 'floor':
        c = t.mix(1., c, (.42, .42, .44, 1), 'MULTIPLY'); c = t.mix(t.ramp(t.noise(P, 5., 9, .7), .56, .74, 0, .45), c, (.11, .11, .115, 1)); br = t.n('TexBrick', {'Vector': P, 'Color1': (1, 1, 1, 1), 'Color2': (.75, .75, .78, 1), 'Mortar': (.2, .2, .2, 1), 'Scale': 1., 'Mortar Size': .003, 'Brick Width': 1.2, 'Row Height': 1.2}, offset=0.); c = t.mix(1., c, br.outputs[0], 'MULTIPLY'); r, H, st = t.ramp(t.noise(P, 1.6, 8, .7), .35, .75, .07, .34), (big, .3, mid, .1), .015
    else: c = t.mix(t.ramp(mid, .4, .75, 0, .6), c, t.mix(1., c, (.42, .30, .20, 1), 'MULTIPLY')); c = t.mix(t.ramp(ao, .7, .2, 0, .8), c, (.05, .032, .02, 1)); r, H, st = t.ramp(mid, .3, .7, .24, .55), (fine, .3, mid, .4), .15
    h = t.math('ADD', t.math('MULTIPLY', H[0], H[1]), t.math('MULTIPLY', H[2], H[3]))
    if k == 'stone': h = t.math('SUBTRACT', h, t.math('MULTIPLY', t.math('MULTIPLY', br.outputs[1], side), .7))
    bv = t.n('Bevel', {'Radius': {'stone': .04, 'paint': .025}.get(k, .012)}, samples=4); bp = t.n('Bump', {'Strength': st, 'Distance': .05, 'Height': h, 'Normal': bv})
    q = (t.n('BsdfPrincipled', {'Base Color': c, 'Roughness': r, 'Metallic': 1. if k == 'metal' else 0., 'Normal': bp, 'Specular IOR Level': .5 if k in ('floor', 'metal') else .25}))
    if CUT and k == 'ground': d = t.n('VectorMath', {0: P, 1: (0, -6, 0)}, operation='DISTANCE').outputs[1]; q = t.n('MixShader', {0: t.ramp(t.math('ADD', d, t.math('MULTIPLY', mid, 6.)), 27., 46.), 1: q, 2: t.n('BsdfTransparent')})      # the ground fades out under a drawn sky
    t.end(q)
for m in list(bpy.data.materials):
    if m.name in ('paint', 'stone', 'inside', 'metal', 'ground', 'floor'): surface(m)

# ---------- the town around the walls: trees, palms, plain houses, a road. Made up, only there so the temple is not standing in a desert
def plain(name, col, rough=.9, var=.3, leaf=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = T(m.node_tree); P = t.n('TexCoord').outputs['Object']; i = t.n('ObjectInfo').outputs['Random']; f = t.noise(P, .8 if not leaf else 1.5, 6)
    c = t.mix(t.ramp(f, .3, .7, 0, var), (*col, 1), (*[q * .45 for q in col], 1)); c = t.n('HueSaturation', {'Hue': t.ramp(i, 0., 1., .48, .52), 'Value': t.ramp(i, 0., 1., .75, 1.15), 'Color': c}).outputs[0]
    s = t.n('BsdfPrincipled', {'Base Color': c, 'Roughness': rough, 'Specular IOR Level': .3})
    if leaf: s = t.n('MixShader', {0: .38, 1: s, 2: t.n('BsdfTranslucent', {0: t.mix(.5, c, (.30, .36, .05, 1))})})
    t.end(s); return m
def mesh(name, v, f, mats, idx=None):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); [me.materials.append(m) for m in mats]
    if idx is not None: me.polygons.foreach_set('material_index', np.array(idx, np.int32))
    return me
def put(me, p, yaw=0, s=1): o = bpy.data.objects.new(me.name, me); o.location = b(p); o.rotation_euler = (0, 0, yaw); o.scale = (s, s, s * rnd.uniform(.9, 1.12)); S.collection.objects.link(o)
BARK, LEAF, PALM = plain('bark', (.16, .115, .08)), plain('leaf', (.055, .10, .022), .6, .5, True), plain('palm', (.075, .115, .028), .5, .4, True)
def tube(v, f, idx, pts, rad, mi, n=7):
    o = len(v)
    for i, p in enumerate(pts):
        for j in range(n): a = 6.283 * j / n; v.append((p[0] + math.cos(a) * rad[i], p[1] + math.sin(a) * rad[i], p[2]))
    for i in range(len(pts) - 1):
        for j in range(n): f.append((o + i * n + j, o + i * n + (j + 1) % n, o + (i + 1) * n + (j + 1) % n, o + (i + 1) * n + j)); idx.append(mi)
def tree(seed):
    r = random.Random(seed); v, f, idx = [], [], []; H = 4.2; tube(v, f, idx, [(0, 0, -.2), (.1, .05, 1.5), (.05, .2, 3), (.2, .1, H)], [.34, .26, .23, .18], 0)
    for _ in range(26):
        a, u = r.uniform(0, 6.283), r.random(); R = 3.4 * math.sqrt(r.random()); c = (math.cos(a) * R, math.sin(a) * R, H + .6 + 3.6 * u * (1 - (R / 4.6) ** 2)); tube(v, f, idx, [(.2, .1, H - 1), (c[0] * .5, c[1] * .5, (H + c[2]) / 2 - .4), c], [.12, .07, .02], 0, 5); rr = r.uniform(.9, 1.6)
        for _ in range(620):
            d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized() * rr * r.uniform(.55, 1.05); d.z *= .7; p = Vector(c) + d; n = (d.normalized() + Vector((r.gauss(0, .6), r.gauss(0, .6), r.gauss(.5, .6)))).normalized(); q = n.orthogonal().normalized(); q.rotate(__import__('mathutils').Quaternion(n, r.uniform(0, 6.28))); w = n.cross(q); s = r.uniform(.09, .17); o = len(v)
            v.extend([tuple(p - q * s * 1.5), tuple(p + w * s * .55), tuple(p + q * s * 1.5), tuple(p - w * s * .55)]); f.append((o, o + 1, o + 2, o + 3)); idx.append(1)
    return mesh('tree%d' % seed, v, f, [BARK, LEAF], idx)
def palm(seed):
    r = random.Random(seed); v, f, idx = [], [], []; H = r.uniform(9, 12); bx = r.uniform(-1.2, 1.2); pts = [(bx * (t / 8) ** 2, 0, H * t / 8) for t in range(9)]; tube(v, f, idx, pts, [.24 - .012 * t for t in range(9)], 0, 8); top = Vector(pts[-1])
    for i in range(24):
        a = i * 2.4; el = r.uniform(-.35, 1.1); L = r.uniform(3.2, 4.2); d = Vector((math.cos(a), math.sin(a), 0)); sd = Vector((-d.y, d.x, 0)); prev = None
        for j in range(22):
            t = j / 21; p = top + d * L * t * math.cos(el * (1 - t * .5)) + Vector((0, 0, L * (math.sin(el) * t - .85 * t * t)))
            if prev is not None:
                for q in (-1, 1):
                    ll = .95 * math.sin(3.0 * (t * .9 + .08)); o = len(v); tip = p + sd * q * ll * .8 + d * ll * .45 - Vector((0, 0, ll * r.uniform(.35, .7))); v.extend([tuple(prev), tuple(p), tuple(tip)]); f.append((o, o + 1, o + 2)); idx.append(1)
            prev = p
    return mesh('palm%d' % seed, v, f, [BARK, PALM], idx)
def house(seed):
    r = random.Random(seed); v, f, idx = [], [], []
    def bx(x0, y0, z0, x1, y1, z1, mi): o = len(v); v.extend([(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]); f.extend([(o, o + 3, o + 2, o + 1), (o + 4, o + 5, o + 6, o + 7), (o, o + 1, o + 5, o + 4), (o + 1, o + 2, o + 6, o + 5), (o + 2, o + 3, o + 7, o + 6), (o + 3, o, o + 4, o + 7)]); idx.extend([mi] * 6)
    w, d, n = r.uniform(7, 12), r.uniform(8, 14), r.choice((1, 2, 2, 3)); a, c = w / 2, d / 2; h = n * 3.2; bx(-a, -c, 0, a, c, h, 0)
    for i in range(n):
        z = i * 3.2; bx(-a - .5, -c - .5, z + 2.55, a + .5, c + .5, z + 2.67, 1)
        for sx in range(int(w // 2.6)):
            for s in (-1, 1): x = -a + 1.6 + sx * 2.6; bx(x - .5, s * c - .04, z + .95, x + .5, s * c + .04, z + 2.2, 2)
        for sy in range(int(d // 2.8)):
            for s in (-1, 1): y = -c + 1.6 + sy * 2.8; bx(s * a - .04, y - .5, z + .95, s * a + .04, y + .5, z + 2.2, 2)
    for x0, y0, x1, y1 in ((-a, -c, a, -c + .15), (-a, c - .15, a, c), (-a, -c, -a + .15, c), (a - .15, -c, a, c)): bx(x0, y0, h, x1, y1, h + .9, 0)
    bx(-a + 1, -c + 1, h, -a + 3.6, -c + 4, h + 2.5, 0); bx(a - 2.4, c - 2.4, h, a - 1.2, c - 1.2, h + 1.5, 3)
    return mesh('house%d' % seed, v, f, [WALLS[seed % len(WALLS)], CONC, GLASS, TANK], idx)
WALLS = [plain('wall%d' % i, c, .9, .35) for i, c in enumerate([(.60, .55, .46), (.62, .47, .34), (.46, .52, .50), (.66, .62, .56), (.60, .50, .30), (.48, .42, .38)])]; CONC, GLASS, TANK = plain('conc', (.36, .34, .31)), plain('dark', (.03, .032, .035), .3), plain('tank', (.03, .03, .03), .5)
trees, palms, houses = [tree(i) for i in range(4)], [palm(i) for i in range(3)], [house(i) for i in range(12)]
for x, z, s in ((27, -48, .9), (29, -84, 1.1), (15, -86, .9), (27, -22, .75)): put(trees[rnd.randrange(4)], (x, 0, z), rnd.uniform(0, 6), s)
taken = []
for ring in range(0 if CUT else 1600):
    x, z = rnd.uniform(-300, 300), rnd.uniform(-330, 70 if MODE == 'night' else 380)
    if (abs(x) < 43 and -112 < z < (60 if MODE == 'night' else 26)) or (abs(x) < 13 and z > 0) or (MODE == 'night' and abs(x) < 60 and z > 24) or any(abs(x - q) < 13 and abs(z - w) < 14 for q, w in taken): continue
    if len(taken) < 330: taken.append((x, z)); put(rnd.choice(houses), (x, -.05, z), rnd.choice((0, 1.571, 3.1416, 4.712)) + rnd.uniform(-.06, .06), 1)
for i in range(0 if CUT else 520):
    x, z = rnd.uniform(-300, 300), rnd.uniform(-330, 70 if MODE == 'night' else 380)
    if (abs(x) < 36 and -112 < z < (70 if MODE == 'night' else 24)) or (abs(x) < 16 and z > 0): continue
    if any(abs(x - q) < 7.5 and abs(z - w) < 8.5 for q, w in taken): continue
    pick = (rnd.choice(trees if rnd.random() < .72 else palms), (x, -.05, z), rnd.uniform(0, 6.28), rnd.uniform(.8, 1.5))
    if MODE == 'night' and J['h'] > J['w'] and any(math.hypot(x - q[1][0], z - q[1][2]) < 16 or math.hypot(x - q[1][0] * .7 + 3, z - q[1][2] * .7 - 5) < 11 for q in J['shots']): continue   # the phone camera stands further back: no tree may hide the chariot
    put(*pick)
if not CUT: far = mesh('far', [(-2500, -2500, -.09), (2500, -2500, -.09), (2500, 2500, -.09), (-2500, 2500, -.09)], [(0, 1, 2, 3)], [plain('land', (.30, .24, .15), .95, .5)]); S.collection.objects.link(bpy.data.objects.new('far', far))

under = mesh('under', [(-26, -40, -.041), (26, -40, -.041), (26, 9, -.041), (-26, 9, -.041)], [(0, 1, 2, 3)], [bpy.data.materials['ground']]); S.collection.objects.link(bpy.data.objects.new('under', under))   # closes the hairline gap at the edge of the forecourt

# ---------- sky and light
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = T(w.node_tree); D = t.n('TexCoord').outputs['Generated']; sun = J.get('sun') or {'day': (-.62, .5, .72), 'hall': (.90, .33, .28), 'night': (-.4, .7, .5)}[MODE]; v = b(sun).normalized(); el, az = math.asin(v.z), math.atan2(v.x, v.y)
dz = t.math('MAXIMUM', t.n('SeparateXYZ', {0: D}).outputs[2], .03); cl = t.n('VectorMath', {0: D, 1: t.n('CombineXYZ', {0: dz, 1: dz, 2: 1.})}, operation='DIVIDE').outputs[0]; warp = t.n('VectorMath', {0: t.scale(cl, (.55, 1.25, 0.)), 1: (3.7, 1.2, 0)}, operation='ADD').outputs[0]; cloud = t.math('MULTIPLY', t.ramp(t.noise(warp, .9, 9, .62), .5, .82), t.ramp(dz, .04, .28))
if MODE == 'night':
    g = t.ramp(t.n('SeparateXYZ', {0: D}).outputs[2], -.02, .55); c = t.mix(g, (.30, .13, .16, 1), (.018, .022, .075, 1)); c = t.mix(t.math('MULTIPLY', cloud, .5), c, (.20, .10, .16, 1)); bg = t.n('Background', {0: c, 1: .55})
else:
    sk = t.n('TexSky', sky_type='MULTIPLE_SCATTERING', sun_disc=False, sun_elevation=el, sun_rotation=az, altitude=140., air_density=1.1, aerosol_density=2.2); c = t.mix(t.math('MULTIPLY', cloud, .75), t.scale(sk.outputs[0], (.085,) * 3), (.95, .90, .84, 1)); bg = t.n('Background', {0: c, 1: 1.})
t.put(t.n('OutputWorld').inputs[0], bg)
l = bpy.data.lights.new('sun', 'SUN'); l.angle = math.radians(.6); l.energy = {'day': 6.2, 'hall': 13., 'night': .03}[MODE]; l.color = (1, .83, .62) if MODE != 'night' else (.6, .7, 1); so = bpy.data.objects.new('sun', l); S.collection.objects.link(so); so.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
if MODE == 'hall':
    for z in (-34, -41, -48, -55):
        a = bpy.data.lights.new('tubelight', 'AREA'); a.shape = 'RECTANGLE'; a.size, a.size_y = 1.2, .08; a.energy = 42; a.color = (1, .80, .58); o = bpy.data.objects.new('tubelight', a); S.collection.objects.link(o); o.location = b((0, 6.1, z)); o.visible_glossy = False
if MODE == 'night':
    q = list(bpy.data.meshes['temple']['lamps']); vv, ff = [], []
    for i in range(0, len(q), 3):
        c = b(q[i:i + 3]); k = len(vv); vv += [c + Vector(d) * .042 for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; ff += [tuple(k + j for j in u) for u in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
    m = bpy.data.materials.new('glow'); m.use_nodes = True; t = T(m.node_tree); t.put(t.n('OutputMaterial').inputs[0], t.n('Emission', {0: (1, .56, .2, 1), 1: 60.})); S.collection.objects.link(bpy.data.objects.new('bulbs', mesh('bulbs', vv, ff, [m])))
    for x, z, y, e, c in ((-15, 17, 1, 4200, (1, .62, .30)), (15, 17, 1, 4200, (1, .62, .30)), (0, 25, .8, 2600, (1, .72, .45)), (-24, 6, 6, 1500, (1, .45, .22)), (24, 6, 6, 1500, (1, .45, .22))):
        a = bpy.data.lights.new('flood', 'SPOT'); a.energy = e * 6; a.color = c; a.spot_size = 1.25; a.spot_blend = .8; a.shadow_soft_size = .3; o = bpy.data.objects.new('flood', a); S.collection.objects.link(o); o.location = b((x, y, z)); o.rotation_euler = (b((x * .15, 19, 2)) - b((x, y, z))).to_track_quat('-Z', 'Y').to_euler()

if MODE == 'night':                                        # the silver chariot, standing outside the gate
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import chariot
    CX, CZ, CY = J.get('car') or (-10, 17, .3); car = chariot.build(); car.location = b((CX, -.03, CZ)); car.rotation_euler = (0, 0, CY)
    for p, e, c, r in (((0, 4.3, 0), 420, (1, .88, .70), .4), ((-6, 3.5, 9), 900, (1, .78, .52), .6), ((5, 5, 8), 500, (1, .80, .6), .6)):
        a = bpy.data.lights.new('carlight', 'POINT'); a.energy = e; a.color = c; a.shadow_soft_size = r; o = bpy.data.objects.new('carlight', a); S.collection.objects.link(o); k, n = math.cos(CY), math.sin(CY); o.location = b((CX + p[0] * k + p[2] * n, p[1], CZ - p[0] * n + p[2] * k))

# ---------- camera and output
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', d.type != 'CPU') for d in p.devices]   # graphics chip only: the processor stays free for whoever is using the Mac
C = S.cycles; C.device = 'GPU'; C.samples = J.get('spp', 64); C.use_adaptive_sampling = True; C.adaptive_threshold = .05; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.denoising_use_gpu = True; C.denoising_quality = 'FAST'; C.max_bounces = 6; C.diffuse_bounces = 4 if MODE != 'day' else 3; C.glossy_bounces = 3; C.caustics_reflective = C.caustics_refractive = False; C.sample_clamp_indirect = 6; S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = J['w'], J['h']; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast' if MODE == 'day' else 'AgX - Medium High Contrast'; S.render.film_transparent = CUT; S.view_settings.exposure = J.get('exp', 0); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.compression = 15
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.clip_end = 6000; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; os.makedirs(OUT, exist_ok=True)
if J.get('flow'):                                           # no pictures: how far each point of a grid travels to the next picture and to the one before
    nx, ny = J['flow']; asp = J['w'] / J['h']; dg = bpy.context.evaluated_depsgraph_get(); tr = lambda v: Vector((v[0], v[2], -v[1])); R = []
    def lens(q): e, a, f = Vector(q[1]), Vector(q[2]), q[3]; fw = (a - e).normalized(); rt = fw.cross(Vector((0, 1, 0))).normalized(); return e, fw, rt, rt.cross(fw), .5 / math.tan(math.radians(f) / 2), q[4]
    def travel(a, c):
        e, fw, rt, up, k, sh = lens(a); e2, fw2, rt2, up2, k2, sh2 = lens(c); g = np.full((ny, nx, 2), np.nan)
        for j in range(ny):
            for i in range(nx):
                u, w = (i / (nx - 1) - .5) * asp, j / (ny - 1) - .5; d = (fw + rt * ((u - sh[0] / 2 * asp) / k) - up * ((w + sh[1] / 2) / k)).normalized(); hit, p, *_ = S.ray_cast(dg, b(e), b(d)); 
                if hit: p = tr(p)
                elif CUT: continue
                else: p = e + d * 4000
                q = p - e2; z = q.dot(fw2)
                if z > .5: g[j, i] = (k2 * q.dot(rt2) / z + sh2[0] / 2 * asp - u, -k2 * q.dot(up2) / z - sh2[1] / 2 - w)
        while np.isnan(g).any() and not np.isnan(g).all():  # empty sky follows the nearest part of the temple, so its outline is not smeared
            o = g.copy(); pad = np.pad(g, ((1, 1), (1, 1), (0, 0)), constant_values=np.nan); near = np.stack([pad[1 + y:1 + y + ny, 1 + x:1 + x + nx] for y in (-1, 0, 1) for x in (-1, 0, 1)])
            miss = np.isnan(g[..., 0]); ok = ~np.isnan(near[..., 0]); cnt = ok.sum(0); av = np.where(ok[..., None], near, 0).sum(0) / np.maximum(cnt, 1)[..., None]; g = np.where((miss & (cnt > 0))[..., None], av, o)
        return np.nan_to_num(g)
    Q = J['shots']
    for i in range(len(Q)):
        for o in (i + 1, i - 1): R.append(travel(Q[i], Q[o]) if 0 <= o < len(Q) else np.zeros((ny, nx, 2)))
    os.makedirs(OUT, exist_ok=True); np.save(os.path.join(OUT, os.path.basename(A[1]).replace('.json', '')), np.array(R, np.float32)); print('FRAME flow', os.path.basename(A[1]), len(Q), 'largest', round(float(np.abs(R).max()), 3), flush=True); J['shots'] = []
for name, eye, at, fov, sh in J['shots']:
    f = os.path.join(OUT, name + '.png')
    if os.path.exists(f) and J.get('skip', True): continue
    cam.lens = cam.sensor_height / 2 / math.tan(math.radians(fov) / 2); k = max(J['w'], J['h']); cam.shift_x = -sh[0] / 2 * J['w'] / (J['h'] if cam.sensor_fit == 'VERTICAL' else k); cam.shift_y = -sh[1] / 2
    co.location = b(eye); co.rotation_euler = (b(at) - b(eye)).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = f; t0 = time.time(); bpy.ops.render.render(write_still=True); t1 = time.time() - t0; print('FRAME', name, f'{t1:.1f}s', flush=True); time.sleep(t1 * J.get('rest', 0))   # rest: a pause after each frame, as a share of the time it took
