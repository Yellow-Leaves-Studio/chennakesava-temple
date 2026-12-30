"""Sri Lakshmi Chennakesava Swamy temple, Markapuram: a first model, built from photos.
Run:  Blender -b --factory-startup --python temple.py -- [view name]
Units are metres. Written as x = left/right, y = up, z = towards the street; turned to Blender's axes at the end.
The tower's height follows the reported 135 feet. Every other size is an estimate from photos.
Carved figures are plain stand-ins, not portraits of any deity."""
import bpy, math, random, sys, os
import numpy as np
from math import sin, cos, pi, hypot, atan2
random.seed(7)
HERE = os.path.dirname(os.path.abspath(__file__))
IVORY, CREAM, WARM, STONE, GREY = 0xf2e8c8, 0xf7efd6, 0xecca93, 0xb09a7c, 0xb9b1a2
COPPER, GOLD, DARK, MINT, RED = 0xb8551f, 0xd9a521, 0x120a08, 0x8fd0ac, 0xb3202a
WHITE, PINK, YELLOW, SKY, LEAF, BLUE = 0xf6f0ea, 0xe79aae, 0xf3cf5a, 0x9cc9e6, 0x7cc29a, 0x5b7fc4
# kinds of surface: 0 paint, 1 stone, 2 inside a doorway, 3 metal, 4 ground, 5 polished floor
V, F, FC, FM = [], [], [], []
col, mat = (1, 1, 1), 0
M = (1, 0, 1, 0, 0, 0)
lamps = []
def srgb(h): return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)
def paint(h, m=0):
    global col, mat
    col, mat = srgb(h), m
def at(x=0, y=0, z=0, yaw=0, s=1):
    global M
    M = (cos(yaw), sin(yaw), s, x, y, z)
def W(p):
    c, n, s, a, b, d = M; x, y, z = p
    return (a + (x * c + z * n) * s, b + y * s, d + (-x * n + z * c) * s)
def quad(a, b, c, d, step=0):
    a, b, c, d = W(a), W(b), W(c), W(d)
    if step:
        nx = min(60, max(1, math.ceil(math.dist(a, b) / step))); ny = min(60, max(1, math.ceil(math.dist(a, d) / step)))
    else: nx = ny = 1
    o = len(V)
    for j in range(ny + 1):
        t = j / ny
        for i in range(nx + 1):
            s = i / nx
            V.append(tuple((a[q] * (1 - s) + b[q] * s) * (1 - t) + (d[q] * (1 - s) + c[q] * s) * t for q in range(3)))
    r = nx + 1
    for j in range(ny):
        for i in range(nx):
            k = o + j * r + i; F.append((k, k + 1, k + r + 1, k + r)); FC.append(col); FM.append(mat)
def box(x0, y0, z0, x1, y1, z1, step=0, skip=''):
    if 'f' not in skip: quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), step)
    if 'b' not in skip: quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), step)
    quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), step); quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), step)
    if 't' not in skip: quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), step)
    if 'u' not in skip: quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), step)
def lathe(prof, seg=10, turn=0, cx=0, cz=0, sx=1, sz=1, colours=None):
    if not colours: seg = max(seg, 14)                      # smooth enough for close film shots
    for j in range(len(prof) - 1):
        for i in range(seg):
            def p(k, q): a = turn + k / seg * 2 * pi; return (cx + sin(a) * q[0] * sx, q[1], cz + cos(a) * q[0] * sz)
            if colours: paint(colours[(i + j) % len(colours)], mat)
            quad(p(i, prof[j]), p(i + 1, prof[j]), p(i + 1, prof[j + 1]), p(i, prof[j + 1]))
def outline(w, d, front=(), side=None):
    a, b = w / 2, d / 2; f = [(-a, b)]; z = b
    for h, p in front: f += [(-h, z), (-h, b + p)]; z = b + p
    fr = f + [(-x, y) for x, y in reversed(f)]
    s = [(a, side[0]), (a + side[1], side[0]), (a + side[1], -side[0]), (a, -side[0])] if side else []
    neg = lambda l: [(-x, -y) for x, y in l]
    l = fr + s + neg(fr) + neg(s)
    return [p for i, p in enumerate(l) if math.dist(p, l[i - 1]) > 1e-4]
def edges(o):
    r = []
    for i, p in enumerate(o):
        q = o[(i + 1) % len(o)]; l = math.dist(p, q); t = ((q[0] - p[0]) / l, (q[1] - p[1]) / l); r.append((p, q, l, t, (-t[1], t[0])))
    return r
def sweep(o, prof, y0=0, step=.6, only=None):
    E = edges(o); n = len(o)
    def off(i, r): a, b, p = E[(i - 1) % n][4], E[i % n][4], o[i % n]; return (p[0] + (a[0] + b[0]) * r, p[1] + (a[1] + b[1]) * r)
    for i in range(n):
        if only and not only(E[i]): continue
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            A, B, D, K = off(i, r0), off(i + 1, r0), off(i, r1), off(i + 1, r1)
            quad((A[0], y0 + h0, A[1]), (B[0], y0 + h0, B[1]), (K[0], y0 + h1, K[1]), (D[0], y0 + h1, D[1]), step)
def along(e, s, out): return (e[0][0] + e[3][0] * s + e[4][0] * out, e[0][1] + e[3][1] * s + e[4][1] * out)
def yaw_of(e): return atan2(e[4][0], e[4][1])
def lid(o, y, step=1.5):                                   # a flat top over a rectangle-ish outline
    xs = [p[0] for p in o]; zs = [p[1] for p in o]; quad((min(xs), y, max(zs)), (max(xs), y, max(zs)), (max(xs), y, min(zs)), (min(xs), y, min(zs)), step)

# ---------- figures: rough limbs fused together by Blender's remesh, then thinned out
def make_figure(pose, tris):
    import bmesh
    bm = bmesh.new()
    def ball(c, r, s=(1, 1, 1)):
        g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for v in g['verts']: v.co = (v.co.x * s[0] + c[0], v.co.y * s[1] + c[1], v.co.z * s[2] + c[2])
    def limb(a, b, r0, r1, n=6):
        for i in range(n + 1): t = i / n; ball([a[q] + (b[q] - a[q]) * t for q in range(3)], r0 + (r1 - r0) * t)
    if pose == 'lion':
        limb((0, .3, -.32), (0, .34, .2), .17, .19); limb((0, .4, .22), (0, .62, .36), .17, .17); ball((0, .62, .36), .23, (1.05, 1.1, .8)); limb((0, .6, .46), (0, .55, .62), .12, .09)
        for q in (-1, 1): limb((q * .13, .3, .2), (q * .14, .05, .5), .08, .06); limb((q * .15, .28, -.3), (q * .2, .06, -.1), .1, .07); ball((q * .13, .8, .36), .05)
        limb((0, .3, -.45), (0, .62, -.52), .05, .04); ball((0, .68, -.5), .08); return finish(bm, pose, tris)
    k = .035 if pose != 'fold' else 0
    limb((-.07, .05, .0), (-.085, .27, .03), .042, .052); limb((-.085, .27, .03), (-.06, .5, 0), .052, .075)
    limb((.09, .05, .03), (.11, .27, .06), .042, .052); limb((.11, .27, .06), (.06, .5, 0), .052, .075)
    ball((-.07, .03, .05), .045, (1, .6, 1.7)); ball((.1, .03, .08), .045, (1, .6, 1.7))
    ball((k, .5, 0), .115, (1.15, .7, .85)); limb((k, .52, 0), (k * .4, .63, 0), .085, .08); ball((0, .7, .005), .112, (1.15, .85, .8)); ball((0, .485, .03), .115, (1.2, .25, .95))
    limb((0, .76, 0), (-.01, .84, .01), .04, .04); ball((-.012, .875, .015), .066, (1, 1.15, 1)); limb((-.012, .92, 0), (-.012, 1.06, 0), .062, .018, 5); ball((-.012, .935, 0), .075, (1.1, .35, 1.1))
    for s in (-1, 1): ball((s * .13, .755, 0), .05)
    A = {'guard': (((-.14, .74, 0), (-.23, .6, .03), (-.2, .47, .1)), ((.14, .74, 0), (.25, .66, .04), (.2, .84, .08))),
         'dance': (((-.14, .74, 0), (-.27, .78, .02), (-.22, .95, .05)), ((.14, .74, 0), (.24, .6, .06), (.1, .54, .14))),
         'fold': (((-.14, .74, 0), (-.17, .59, .06), (-.015, .67, .13)), ((.14, .74, 0), (.17, .59, .06), (.015, .67, .13)))}[pose]
    for a, b, c in A: limb(a, b, .042, .034); limb(b, c, .034, .026); ball(c, .034)
    if pose == 'guard': limb((-.2, .05, .13), (-.2, .5, .1), .034, .022, 12); ball((-.2, .1, .13), .055)
    if pose != 'lion': ball((0, .015, .03), .2, (1.1, .13, .75))
    return finish(bm, pose, tris)
def finish(bm, pose, tris):
    me = bpy.data.meshes.new(pose); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(pose, me); bpy.context.scene.collection.objects.link(ob)
    r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .014; s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = 2
    dg = bpy.context.evaluated_depsgraph_get(); n = len(ob.evaluated_get(dg).data.polygons) * 2
    d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n
    dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).data
    out = ([tuple(v.co) for v in e.vertices], [tuple(p.vertices) for p in e.polygons]); bpy.data.objects.remove(ob); return out
FIG = {(p, q): make_figure(p, n) for p in ('guard', 'dance', 'fold') for q, n in (('hi', 560), ('lo', 260))}; FIG[('lion', 'lo')] = FIG[('lion', 'hi')] = make_figure('lion', 420)
def figure(x, y, z, yaw, h, pose='fold', hi=False, colour=WARM, flip=False):
    v, f = FIG[(pose, 'hi' if hi else 'lo')]; at(x, y, z, yaw, h); paint(colour); o = len(V)
    V.extend(W((-p[0], p[1], p[2]) if flip else p) for p in v)
    for q in f: F.append(tuple(o + i for i in (reversed(q) if flip else q))); FC.append(col); FM.append(mat)
    at()

# ---------- the small shrines that line every ledge
def shrine(x, y, z, yaw, w, h, kind, body=IVORY, roof=None, trim=WARM, seg=8):
    at(x, y, z, yaw); paint(body); b = w / 2; dp = min(b, h * .42) if kind == 'shala' else b
    box(-b * .82, 0, -dp, b * .82, h * .4, dp * .74, 0, 'ut')
    for s in (-1, 1): box(s * b * .7 - b * .11, 0, dp * .7, s * b * .7 + b * .11, h * .38, dp * .9, 0, 'utb')
    box(-b, h * .39, -dp, b, h * .46, dp); box(-b * .84, h * .46, -dp, b * .84, h * .51, dp * .84, 0, 'ut'); box(-b * .7, h * .51, -dp * .8, b * .7, h * .6, dp * .7, 0, 'ut')
    if roof: paint(roof)
    if kind == 'shala':
        arc = [(.78, .6), (.92, .68), (.88, .79), (.66, .89), (.34, .95), (0, .97)]; full = arc + [(-q, r) for q, r in reversed(arc[:-1])]; n = max(4, round(w / .2))
        for i in range(n):
            x0 = -b * .92 + i / n * b * 1.84; x1 = x0 + b * 1.84 / n; g = .94 if i % 2 else 1
            for (a, r), (c, t) in zip(full, full[1:]):
                quad((x0, h * r, a * dp * g), (x1, h * r, a * dp * g), (x1, h * t, c * dp * g), (x0, h * t, c * dp * g))
                if i % 2 == 0: quad((x1, h * r, a * dp), (x1, h * r, a * dp * .94), (x1, h * t, c * dp * .94), (x1, h * t, c * dp)); quad((x0, h * r, a * dp * .94), (x0, h * r, a * dp), (x0, h * t, c * dp), (x0, h * t, c * dp * .94))
        for s in (-1, 1):
            for (a, r), (c, t) in zip(arc, arc[1:]):
                e = s * b * .94; q = [(e, h * r, a * dp), (e, h * r, -a * dp), (e, h * t, -c * dp), (e, h * t, c * dp)]; quad(*(q if s > 0 else (q[1], q[0], q[3], q[2])))
        paint(trim); lathe([(.2 * h, .58 * h), (.23 * h, .7 * h), (.17 * h, .84 * h), (.05 * h, .95 * h), (0, 1.02 * h)], 8, 0, 0, dp * .8, 1, .4)
        for s in (-1, 0, 1): lathe([(.03 * h, .96 * h), (.055 * h, 1.03 * h), (0, 1.12 * h)], 5, 0, s * b * .55)
    else:
        lathe([(b * .74, h * .6), (b * .98, h * .67), (b * .93, h * .77), (b * .6, h * .88), (b * .17, h * .94), (b * .21, h * .98), (0, h * 1.1)], seg, pi / seg)
    at()
def kalasa(x, y, z, s=1, seg=14):
    at(x, y, z, 0, s); lathe([(.2, 0), (.24, .06), (.13, .16), (.13, .22), (.27, .36), (.33, .55), (.29, .74), (.14, .88), (.12, .95), (.19, 1.0), (.17, 1.08), (.07, 1.2), (.08, 1.27), (0, 1.52)], seg); at()

# ================= THE TOWER =================
def tower():
    BW, BD, BH, GATE, GH = 18.8, 13.2, 9.9, 1.9, 6.7
    paint(STONE, 1)
    prof = [(.75, 0), (.75, .55), (.5, .62), (.5, 1.0), (.62, 1.06), (.7, 1.18), (.62, 1.32), (.5, 1.4), (.3, 1.5), (.3, 1.95), (.5, 2.02), (.54, 2.16), (.5, 2.3), (.12, 2.4), (0, 2.5), (0, 4.7), (.16, 4.8), (.3, 4.95), (.16, 5.1), (0, 5.2), (0, 7.5), (.2, 7.6), (.2, 7.85)]
    for s in (-1, 1):
        cx = s * (GATE + BW / 2) / 2; hw = (BW / 2 - GATE) / 2; o = [(x + cx, z) for x, z in outline(hw * 2, BD, [(hw * .42, .35)])]
        sweep(o, prof)
        for e in edges(o):
            if abs(e[4][0]) > .5 and (e[4][0] > 0) != (s > 0): continue
            n = max(1, round(e[2] / 1.25))
            for i in range(n + 1):
                p = along(e, .28 + (e[2] - .56) * i / n, 0); at(p[0], 0, p[1], yaw_of(e))
                box(-.16, 2.5, 0, .16, 4.7, .16, .7, 'utb'); box(-.24, 2.5, 0, .24, 2.75, .22, 0, 'ub'); box(-.26, 4.45, 0, .26, 4.7, .24, 0, 'b'); box(-.13, 5.2, 0, .13, 7.2, .16, .7, 'utb'); box(-.2, 5.2, 0, .2, 5.5, .22, 0, 'ub'); box(-.2, 6.75, 0, .2, 6.95, .22, 0, 'b'); box(-.3, 7.05, 0, .3, 7.5, .26, 0, 'b')
            if e[2] > 2:
                n = 2 if e[2] > 5 else 1
                for i in range(n):
                    p = along(e, e[2] * (i + .5) / n, 0); at(p[0], 0, p[1], yaw_of(e))
                    for q in (-1, 1): box(q * .54 - .08, 5.2, 0, q * .54 + .08, 6.6, .3, 0, 'b'); box(q * .54 - .08, 2.5, 0, q * .54 + .08, 4.1, .3, 0, 'b')
                    paint(0x54432f, 1); box(-.46, 5.2, 0, .46, 6.6, .03, 0, 'b'); paint(STONE, 1); at(); figure(p[0] + e[4][0] * .1, 5.25, p[1] + e[4][1] * .1, yaw_of(e), 1.15, 'fold', True, STONE); FM[-560:] = [1] * 560; paint(STONE, 1)
                    shrine(p[0], 6.6, p[1], yaw_of(e), 1.5, .85, 'shala', STONE, STONE, STONE); shrine(p[0], 4.1, p[1], yaw_of(e), 1.4, .6, 'shala', STONE, STONE, STONE); paint(STONE, 1)
    at(); box(-GATE - .1, GH, -BD / 2, GATE + .1, 8.4, BD / 2, .6)
    for f in (1, -1):                                       # the painted gate surround, its board and its door frames
        z0, z1 = (BD / 2, BD / 2 + 1.05) if f > 0 else (-BD / 2 - 1.05, -BD / 2)
        paint(MINT)
        for s in (-1, 1):
            x0 = GATE if s > 0 else -GATE - 1.5; box(x0, 0, z0, x0 + 1.5, GH + .1, z1, .7); zf = z1 if f > 0 else z0 - .12
            box(x0 + .2, 0, zf, x0 + 1.3, .9, zf + .12); box(x0 + .3, .9, zf, x0 + 1.2, 5.6, zf + .12, .8); box(x0 + .1, 5.6, zf, x0 + 1.4, 6.3, zf + .12)
        box(-GATE - 1.5, GH + .1, z0, GATE + 1.5, GH + 1.5, z1, .7)
        paint(0xa81d25); zf = z1 if f > 0 else z0 - .16; box(-3.1, GH + .35, zf, 3.1, GH + 1.35, zf + .16, .7); paint(YELLOW); box(-3.18, GH + .25, zf, 3.18, GH + .35, zf + .2); box(-3.18, GH + 1.35, zf, 3.18, GH + 1.45, zf + .2)
    paint(0x5b2a16); 
    for s in (-1, 1): box(min(s * GATE, s * (GATE - .16)), 0, .6, max(s * GATE, s * (GATE - .16)), 5.9, 3.0, .7)   # great doors, folded open
    paint(STONE, 1); eave = outline(BW, BD, [(3.9, 1.15)])
    sweep(eave, [(-.6, 7.6), (.3, 7.75), (.8, 7.86), (1.05, 8.0), (1.12, 8.2), (1.06, 8.4), (.9, 8.6), (.6, 8.8), (.35, 8.9), (.35, 9.2), (.5, 9.3), (.5, 9.6), (.2, 9.75), (-1.2, BH)])
    for e in edges(eave):
        s = .3
        while s < e[2]: p = along(e, s, .3); at(p[0], 0, p[1], yaw_of(e)); box(-.12, 7.62, 0, .12, 7.86, .5, 0, 't'); s += .55
    at()
    H = [4.7, 4.1, 3.6, 3.2, 2.9, 2.65, 2.45, 2.3]; y = BH; strands = []
    for s, h in enumerate(H):
        t = s / (len(H) - .2); w, d = 17 - 10.2 * t, 11.6 - 7.0 * t; bay = w * .19; k = h / 4.7 * .55 + .45; hi = s < 3
        o = outline(w, d, [(bay * 1.55, .45 - .15 * t), (bay, 1.05 - .4 * t)], [d * .2, .5 - .2 * t]); paint(IVORY)
        sweep(o, [(.42 * k, 0), (.44 * k, .02 * h), (.42 * k, .04 * h), (.26 * k, .05 * h), (.33 * k, .06 * h), (.37 * k, .078 * h), (.33 * k, .096 * h), (.12 * k, .115 * h), (0, .13 * h), (0, .53 * h), (.1 * k, .54 * h), (.1 * k, .6 * h), (.5 * k, .608 * h), (.66 * k, .625 * h), (.69 * k, .65 * h), (.62 * k, .682 * h), (.44 * k, .715 * h), (.22 * k, .735 * h), (.22 * k, .76 * h), (-.55 * k, .76 * h), (-.55 * k, 1.02 * h), (-1.5, 1.02 * h)], y, .7)
        for e in edges(o):
            yw = yaw_of(e); L = e[2]; centre = abs(e[4][1]) > .5 and abs(L - 2 * bay) < .01; q = .14
            if L > .5:
                while q < L: p = along(e, q, .1 * k); at(p[0], y, p[1], yw); box(-.075, .545 * h, 0, .075, .6 * h, .32 * k, 0, 'tb'); q += .36
                q = .5                                     # little horseshoe gables that stand on the cornice
                while q < L - .3:
                    p = along(e, q, .5 * k); at(p[0], y, p[1], yw); g = .085 * h; lathe([(g * .75, .645 * h), (g, .69 * h), (g * .7, .74 * h), (0, .79 * h)], 7, 0, 0, 0, 1, .35); q += 1.15 * k
            at(); n = max(1, round(L / (.95 * k + .1)))
            if L > .3:
                for i in range(n + 1):
                    r = .17 + (L - .34) * i / n
                    if centre and abs(r - L / 2) < bay * .72: continue
                    p = along(e, r, 0); at(p[0], y, p[1], yw); u = k
                    box(-.18 * u, .13 * h, 0, .18 * u, .17 * h, .18 * u, 0, 'ub'); box(-.11 * u, .17 * h, 0, .11 * u, .44 * h, .13 * u, 0, 'utb'); box(-.17 * u, .44 * h, 0, .17 * u, .465 * h, .2 * u, 0, 'b'); box(-.22 * u, .495 * h, 0, .22 * u, .53 * h, .25 * u, 0, 'b'); box(-.13 * u, .465 * h, 0, .13 * u, .495 * h, .15 * u, 0, 'utb')
            at(); sh = .27 * h; sw = sh * .95
            if centre:
                p = along(e, L / 2, .02); shrine(p[0], y + .76 * h, p[1], yw, bay * 1.35, sh * 1.15, 'shala')
                for q in (-1, 1): c = along(e, L / 2 + q * bay * .84, 0); shrine(c[0], y + .76 * h, c[1], yw, sw * .62, sh * .9, 'kuta')
                dw, dh = bay * .27, .4 * h; p = along(e, L / 2, 0); at(p[0], y + .115 * h, p[1], yw)
                paint(DARK, 2); quad((-dw, 0, .05), (dw, 0, .05), (dw, dh, .05), (-dw, dh, .05), .5); paint(IVORY)
                for q in (-1, 1): box(q * (dw + .1 * k) - .1 * k, 0, 0, q * (dw + .1 * k) + .1 * k, dh, .36 * k, .6, 'ub')
                box(-dw - .3 * k, dh, 0, dw + .3 * k, dh + .05 * h, .46 * k); at()
                for q in (-1, 1):
                    g = along(e, L / 2 + q * bay * .56, .3 * k); figure(g[0], y + .1 * h, g[1], yw, .47 * h, 'guard', hi, flip=q > 0)
                    if s < 4: g = along(e, L / 2 + q * bay * .86, .26 * k); figure(g[0], y + .1 * h, g[1], yw, .36 * h, 'dance', False, flip=q < 0)
                    if abs(e[4][1]) > .5: strands.append((s, along(e, L / 2 + q * bay * .98, .75 * k), y, h))
            elif L > 1.1:
                m = max(1, round(L / (sw * 1.32)))
                for i in range(m):
                    p = along(e, L * (i + .5) / m, -.02); mid = i % 3 == 1; shrine(p[0], y + .76 * h, p[1], yw, sw * (1.12 if mid else .72), sh * (1 if mid else .92), 'shala' if mid else 'kuta', seg=8 if s < 5 else 6)
                c = max(1, round(L / (1.9 * k)))
                for i in range(c): g = along(e, L * (i + .5) / c, .2 * k); figure(g[0], y + .11 * h, g[1], yw, (.38 if s < 2 else .34) * h, ('fold', 'dance', 'guard')[(i + s) % 3], s < 2, flip=i % 2 == 1)
            q = .3
            while q < L: p = along(e, q, .72 * k); lamps.append((p[0], y + .66 * h, p[1])); q += .62
        y += h
    for i, (s, p, y0, h) in enumerate(strands):
        for j in range(int(h / .34)): lamps.append((p[0], y0 + j * .34, p[1]))
    paint(IVORY); top = outline(7.3, 4.5, [(1.1, .3)]); sweep(top, [(.4, 0), (.4, .12), (.2, .16), (.2, .3), (0, .34), (0, .95), (.4, 1.02), (.45, 1.12), (.3, 1.28), (-.5, 1.34)], y)
    for f in (1, -1): at(0, y + .3, f * (2.25 + .3), 0 if f > 0 else pi); paint(DARK, 2); box(-.32, 0, 0, .32, .55, .04); paint(IVORY); box(-.5, .55, 0, .5, .7, .3)
    at(); Y = y + 1.3; RL = 5.7; tot = RL + 1.4; seg = 74
    arc = [(1.75, 0), (2.02, .35), (2.18, .9), (2.12, 1.5), (1.84, 2.05), (1.36, 2.5), (.75, 2.78), (0, 2.88)]; ring = arc + [(-a, b) for a, b in reversed(arc[:-1])]
    def flare(x): u = max(0, (abs(x) - RL / 2 + 1) / 1.7); return 1 + .1 * u * u, 1 + .62 * u * u
    for i in range(seg):
        x0 = -tot / 2 + tot * i / seg; x1 = x0 + tot / seg; g = .95 if i % 2 else 1; (m0, n0), (m1, n1) = flare(x0), flare(x1)
        for (a, b), (c, e) in zip(ring, ring[1:]):
            quad((x0, Y + b * n0 * g, a * m0 * g), (x1, Y + b * n1 * g, a * m1 * g), (x1, Y + e * n1 * g, c * m1 * g), (x0, Y + e * n0 * g, c * m0 * g))
            if i % 2 == 0:
                for x, m, n, u in ((x1, m1, n1, 1), (x0, m0, n0, 0)): q = [(x, Y + b * n, a * m), (x, Y + b * n * .95, a * m * .95), (x, Y + e * n * .95, c * m * .95), (x, Y + e * n, c * m)]; quad(*(q if u else reversed(q)))
    for s in (-1, 1):
        X = s * tot / 2; m, n = flare(X)
        def layer(x, k0, k1, x1):
            for (a, b), (c, e) in zip(ring, ring[1:]):
                q = [(x, Y + b * n * k0, a * m * k0), (x1, Y + b * n * k1, a * m * k1), (x1, Y + e * n * k1, c * m * k1), (x, Y + e * n * k0, c * m * k0)]; quad(*(reversed(q) if s < 0 else q))
        layer(X, 1, 1.03, X + s * .3); layer(X + s * .3, 1.03, .84, X + s * .34); layer(X + s * .34, .84, .8, X + s * .2); paint(WARM); layer(X + s * .2, .8, .52, X + s * .26); layer(X + s * .26, .52, .46, X + s * .4); layer(X + s * .4, .46, .3, X + s * .28); paint(IVORY); layer(X + s * .28, .3, 0, X + s * .5); figure(X + s * .3, Y + .5, 0, s * pi / 2, 1.5, 'fold', True, IVORY)
        for j in range(1, len(ring) - 1): a, b = ring[j]; at(X + s * .15, Y + b * n * 1.02, a * m * 1.03); lathe([(.13, -.08), (.2, .05), (.1, .24), (0, .36)], 6)
        at()
    for f in (1, -1):
        at(0, Y, f * 2.18, 0 if f > 0 else pi); paint(WARM); lathe([(.55, 0), (.7, .65), (.62, 1.0), (.3, 1.45), (0, 1.7)], 12, 0, 0, 0, 1, .45); at(); figure(0, Y + .3, f * 2.48, 0 if f > 0 else pi, 1.0, 'fold', True, IVORY)
    paint(COPPER, 3)
    for i in range(9): kalasa((i - 4) * .62, Y + 2.8, 0, .9, 20)
    for i in range(30):
        a, b = ring[2]; x = -tot / 2 + tot * i / 29; m, n = flare(x)
        for f in (1, -1): lamps.append((x, Y + b * n, f * (a * m + .1)))

# ================= FLAGPOLE, HALL, SHRINES =================
def pillar(x, z, h, y0=0, carved=True, colour=GREY, wide=.42):
    w = wide; at(x, y0, z); paint(colour, 1); t = h
    box(-w * 1.45, 0, -w * 1.45, w * 1.45, .3, w * 1.45, 0, 'u'); box(-w * 1.2, .3, -w * 1.2, w * 1.2, .5, w * 1.2, 0, 'u'); box(-w, .5, -w, w, t * .32, w, .5, 'ut')
    lathe([(w * .95, t * .32), (w * .8, t * .335), (w * .8, t * .43), (w * .95, t * .44), (w * 1.0, t * .455), (w * .95, t * .47), (w * .8, t * .48), (w * .8, t * .56)], 8, pi / 8); box(-w, t * .56, -w, w, t * .68, w, 0, 'u')
    lathe([(w * .78, t * .68), (w * .78, t * .72), (w * 1.0, t * .745), (w * 1.05, t * .765), (w * .7, t * .785)], 12); box(-w * 1.25, t * .785, -w * 1.25, w * 1.25, t * .82, w * 1.25)
    for a in range(4):                                     # brackets that step out under the beams, with a hanging bud
        at(x, y0, z, a * pi / 2); box(-w * .62, t * .82, 0, w * .62, t * 1.0, w * 1.5, 0, 'b'); box(-w * .55, t * .88, w * 1.5, w * .55, t * 1.0, w * 2.2, 0, 'b'); lathe([(0, t * .8), (w * .28, t * .83), (w * .36, t * .855), (w * .2, t * .88)], 6, 0, 0, w * 1.9)
    if carved:
        for a in range(4):
            at(x, y0, z, a * pi / 2)
            for s in (-1, 1): box(s * w * .72 - .05, .5, w, s * w * .72 + .05, t * .32, w + .05, 0, 'b')
            at(); c, n = cos(a * pi / 2), sin(a * pi / 2); figure(x + n * (w + .02), y0 + .55, z + c * (w + .02), a * pi / 2, t * .2, 'dance' if a % 2 else 'fold', False, colour); FM[-260:] = [1] * 260
    at()
def arch_niche(x, y, z, yaw, w, h, i):                     # one arched bay of the parapet above the hall
    at(x, y, z, yaw); paint(CREAM); b = w / 2; r = b * .5
    for s in (-1, 1):
        lathe([(b * .16, 0), (b * .19, h * .04), (b * .13, h * .08), (b * .13, h * .38), (b * .19, h * .41), (b * .15, h * .44)], 8, 0, s * b * .84, .12); lathe([(b * .13, 0), (b * .1, h * .06), (b * .1, h * .36), (b * .15, h * .4)], 8, 0, s * b * .6, .18)
    n = 14
    for j in range(n):                                     # wall with an arch cut in it
        a0, a1 = pi * j / n, pi * (j + 1) / n; p0, p1 = (cos(a0) * r, h * .34 + sin(a0) * r * 1.1), (cos(a1) * r, h * .34 + sin(a1) * r * 1.1); T = h * .62
        quad((p1[0], p1[1], 0), (p0[0], p0[1], 0), (p0[0], T, 0), (p1[0], T, 0)); quad((p0[0], p0[1], 0), (p1[0], p1[1], 0), (p1[0], p1[1], -.7), (p0[0], p0[1], -.7))
        o0, o1 = [(x_ * 1.22, h * .34 + (y_ - h * .34) * 1.22) for x_, y_ in (p0, p1)]; quad((p1[0], p1[1], .1), (p0[0], p0[1], .1), (o0[0], o0[1], .1), (o1[0], o1[1], .1)); quad((o1[0], o1[1], .1), (o0[0], o0[1], .1), (o0[0], o0[1], 0), (o1[0], o1[1], 0))
    for s in (-1, 1): x0, x1 = sorted((s * r, s * b)); quad((x0, 0, 0), (x1, 0, 0), (x1, h * .62, 0), (x0, h * .62, 0)); q = [(s * r, 0, 0), (s * r, 0, -.7), (s * r, h * .34, -.7), (s * r, h * .34, 0)]; quad(*(q if s < 0 else reversed(q)))
    paint(0xd8c9a4); quad((-r, 0, -.7), (r, 0, -.7), (r, h * .7, -.7), (-r, h * .7, -.7)); paint(CREAM)
    for wd, y0, y1, out in ((1.0, .6, .66, .28), (.9, .66, .74, .1), (.94, .74, .78, .22), (.74, .78, .86, .06), (.8, .86, .9, .16), (.6, .9, .97, .02)): box(-b * wd, h * y0, -.7, b * wd, h * y1, out)
    paint(0x4a2f22, 3)
    for j in (-1, 0, 1): lathe([(.05, h * .97), (.13, h * 1.02), (.05, h * 1.07), (.08, h * 1.1), (0, h * 1.2)], 7, 0, j * b * .34, -.25)
    paint(CREAM)
    at(); figure(x - sin(yaw) * .35, y + .02, z - cos(yaw) * .35, yaw, h * .5, ('dance', 'fold', 'guard')[i % 3], False, (0x8fb4d6, 0xdfe6ea, 0xa9c4dc)[i % 3]); c_, n_ = cos(yaw), sin(yaw); figure(x + c_ * b, y + .5, z - n_ * b, yaw, h * .42, 'dance', False, 0x4f8f73)
HZ0, HZ1, HW, FL, PH = -29.0, -60.0, 11.4, 1.35, 4.9        # hall: front, back, half width, floor height, pillar height
def hall():
    cz = (HZ0 + HZ1) / 2; o = [(x, z + cz) for x, z in outline(HW * 2, HZ0 - HZ1)]; paint(GREY, 1)
    sweep(o, [(.5, 0), (.5, .3), (.25, .36), (.25, .6), (.42, .7), (.42, .85), (.2, .95), (.2, 1.1), (.4, 1.18), (.4, FL)], 0, .8)
    paint(0x2b2a2e, 5); quad((-HW - .4, FL, HZ0 + .4), (HW + .4, FL, HZ0 + .4), (HW + .4, FL, HZ1), (-HW - .4, FL, HZ1), .55)
    zs = [HZ0 - 1.0 - i * 3.62 for i in range(9)]
    for z in zs[:-1] if False else zs:
        for x in (-10.4, -6.9, -3.6, 3.6, 6.9, 10.4): pillar(x, z, PH, FL)
    paint(GREY, 1); yb = FL + PH
    for x in (-10.4, -6.9, -3.6, 3.6, 6.9, 10.4): box(x - .4, yb, HZ1, x + .4, yb + .55, HZ0 - .2, .9)
    for z in zs: box(-10.8, yb + .02, z - .36, 10.8, yb + .5, z + .36, .9)
    paint(0x8f867a, 1); quad((-HW, yb + .5, HZ1), (HW, yb + .5, HZ1), (HW, yb + .5, HZ0), (-HW, yb + .5, HZ0), .8)
    three = lambda e: e[4][1] > -.5                          # everything but the back wall
    paint(STONE, 1); sweep(o, [(-.7, yb + .5), (.2, yb + .42), (1.5, yb - .5), (1.62, yb - .46), (1.62, yb - .34)], 0, .8, three)
    E = edges(o); N = len(o); w_ = [(1.62, -.34), (1.45, -.02), (1.1, .34), (.6, .62), (0, .8), (-.4, .86)]     # the curved, ribbed stone eave
    def off(i, r): a, b, p = E[(i - 1) % N][4], E[i % N][4], o[i % N]; return (p[0] + (a[0] + b[0]) * r, p[1] + (a[1] + b[1]) * r)
    for i, e in enumerate(E):
        if not three(e): continue
        n = round(e[2] / 1.5) * 6
        for (r0, h0), (r1, h1) in zip(w_, w_[1:]):
            A0, A1, B0, B1 = off(i, r0), off(i + 1, r0), off(i, r1), off(i + 1, r1)
            for j in range(n):
                P = []
                for (c0, c1, h, k) in ((A0, A1, h0, j), (A0, A1, h0, j + 1), (B0, B1, h1, j + 1), (B0, B1, h1, j)): t = k / n; P.append((c0[0] + (c1[0] - c0[0]) * t, yb + h + .1 * abs(sin(pi * k / 6)), c0[1] + (c1[1] - c0[1]) * t))
                quad(*P)
    paint(GREY, 1); box(-HW - .3, yb + .3, HZ1 - .6, HW + .3, yb + 1.75, HZ1, 1)
    paint(0xb23a34); sweep(o, [(1.6, yb - .5), (1.68, yb - .46), (1.68, yb - .3), (1.6, yb - .28)], 0, 2, three)
    paint(0xb9dfd2); sweep(o, [(-.35, yb + .6), (-.35, yb + 1.5), (-.2, yb + 1.55), (-.2, yb + 1.72), (-1.6, yb + 1.72)], 0, 1, three); paint(0xc9bda4, 1); quad((-HW, yb + 1.0, HZ0), (HW, yb + 1.0, HZ0), (HW, yb + 1.0, HZ1), (-HW, yb + 1.0, HZ1), 1.4)
    k = 0
    for e in edges(o):
        if not three(e): continue
        n = round(e[2] / 2.75)
        for i in range(n): p = along(e, e[2] * (i + .5) / n, -.95); arch_niche(p[0], yb + 1.72, p[1], yaw_of(e), e[2] / n * .97, 2.9, k); k += 1
    # the doorway to the inner shrine, seen down the middle of the hall
    paint(GREY, 1); box(-HW, FL, HZ1 - .5, -2.0, yb + .5, HZ1, .7); box(2.0, FL, HZ1 - .5, HW, yb + .5, HZ1, .7); box(-2.0, FL + 3.5, HZ1 - .5, 2.0, yb + .5, HZ1, .7)
    z = HZ1; paint(GREY, 1)
    for s in (-1, 1): box(s * 1.75 - .28, FL, z - .1, s * 1.75 + .28, FL + 3.5, z + .3, .5)
    box(-2.1, FL + 3.4, z - .1, 2.1, FL + 3.62, z + .34, .5); paint(0xe9c3cc); box(-2.05, FL + 3.0, z - .1, 2.05, FL + 3.4, z + .32, .5)      # the board over the gate
    paint(0x2d4d8a); box(-2.0, FL + 3.62, z - .1, 2.0, yb - .02, z + .1, .5); paint(0xd98f2e); box(-1.85, FL + 3.75, z + .1, 1.85, yb - .2, z + .13, .5); paint(0x3f74b4); box(-1.6, FL + 3.95, z + .13, 1.6, yb - .4, z + .15, .5)   # a painted panel, left plain
    paint(0xd9a24a, 2); quad((-1.5, FL, z - .4), (1.5, FL, z - .4), (1.5, FL + 3.0, z - .4), (-1.5, FL + 3.0, z - .4), .4)
    paint(0x2f62a8)                                         # the blue grille gate
    for i in range(13): x = -1.44 + i * .24; w_ = .05 if i in (0, 6, 12) else .018; box(x - w_, FL, z - .12, x + w_, FL + 3.0, z - .06, .6)
    for i in range(12): y = FL + .1 + i * .26; box(-1.46, y - .02, z - .13, 1.46, y + .02, z - .07, .6)
    def border(x0, z0, x1, z1):                             # red diamonds between two cream lines, let into the black floor
        L = math.dist((x0, z0), (x1, z1)); n = round(L / .55); tx, tz = (x1 - x0) / L, (z1 - z0) / L; nx, nz = -tz, tx; y = FL + .006
        def P(u, v, h=0): return (x0 + tx * u + nx * v, y + h, z0 + tz * u + nz * v)
        def up(a, b, c, d): q = [a, b, c, d]; u = [b[i] - a[i] for i in range(3)]; v = [c[i] - a[i] for i in range(3)]; quad(*(q if u[2] * v[0] - u[0] * v[2] > 0 else reversed(q)))
        for v in (-.2, .2):
            paint(0xe6d8c2, 5)
            for i in range(n): up(P(L * i / n, v - .03), P(L * (i + 1) / n, v - .03), P(L * (i + 1) / n, v + .03), P(L * i / n, v + .03))
        paint(0x9c2f3a, 5)
        for i in range(n): u, d = L * (i + .5) / n, L / n / 2; up(P(u - d, 0, .003), P(u, -.15, .003), P(u + d, 0, .003), P(u, .15, .003))
    for x in (-2.9, 2.9): border(x, HZ0 - .3, x, HZ1 + 1.5)
    for zz in (HZ0 - 1.8, HZ1 + 1.7, (HZ0 + HZ1) / 2): border(-2.7, zz, 2.7, zz)
    paint(0x6c6a6c, 1)
    for q in (-1, 1): X = sorted((q * (HW + .9), q * (HW + 5.2))); quad((X[0], .035, HZ0 + 1), (X[1], .035, HZ0 + 1), (X[1], .035, HZ1), (X[0], .035, HZ1), 1.2)
    paint(0xb9bec4, 3)
    for q in (-1, 1):
        for sx in (-1.55, 1.55):
            x = q * 6.2 + sx; A, B = (HZ0 + .5, FL), (HZ0 + 2.7, .22)
            for i in range(4): z, y = A[0] + (B[0] - A[0]) * i / 3, A[1] + (B[1] - A[1]) * i / 3; box(x - .025, y, z - .025, x + .025, y + .95, z + .025)
            for u in (.4, .65, .93): y0, y1 = A[1] + u, B[1] + u; k = .022; quad((x - k, y0 + k, A[0]), (x - k, y1 + k, B[0]), (x + k, y1 + k, B[0]), (x + k, y0 + k, A[0])); quad((x + k, y0 - k, A[0]), (x + k, y0 + k, A[0]), (x + k, y1 + k, B[0]), (x + k, y1 - k, B[0])); quad((x - k, y0 + k, A[0]), (x - k, y0 - k, A[0]), (x - k, y1 - k, B[0]), (x - k, y1 + k, B[0]))
    paint(0x3b3836, 1)                                      # steps beside the front porch
    for q in (-1, 1):
        for i in range(6): box(q * 6.2 - 1.5, i * .22, HZ0 + .4, q * 6.2 + 1.5, (i + 1) * .225, HZ0 + 2.8 - i * .38, .9, 'u')
    # steps on both long sides and at the front corners
    paint(0x57534f, 1)
    for s in (-1, 1):
        for i in range(6):
            x0 = s * (HW + .4); x1 = s * (HW + 2.6 - i * .36); box(min(x0, x1), i * .22, cz - 2.2, max(x0, x1), (i + 1) * .225, cz + 2.2, .9, 'u')
    for z in np.arange(HZ0 - 2, HZ1 + 1, -1.81):
        for s in (-2.75, 2.75): lamps.append((s, FL + .12, float(z)))
    for e in edges(o):
        if three(e):
            for q in np.arange(.3, e[2], .6): p = along(e, float(q), 1.72); lamps.append((p[0], yb - .42, p[1]))
def porch_and_pole():
    paint(GREY, 1); z0, z1 = -28.8, -24.4                   # the small stone room that stands before the hall
    o = [(x, z + (z0 + z1) / 2) for x, z in outline(6.0, z1 - z0)]; sweep(o, [(.45, 0), (.45, .3), (.25, .4), (.25, .7), (.4, .8), (.4, 1.0), (0, 1.1), (0, 5.3)], 0, .7)
    for x in (-2.7, 2.7): pillar(x, z1 + .1, 5.2, 0, False, GREY, .34)
    paint(DARK, 2)
    for x in (-1.0, 1.0): box(x - .3, 2.6, z1, x + .3, 3.3, z1 + .03)
    paint(STONE, 1); sweep(o, [(-.5, 5.3), (1.2, 5.0), (1.3, 5.05), (1.3, 5.2), (.8, 5.6), (0, 5.95), (-1, 6.1)], 0, .8); paint(WHITE); sweep(o, [(1.28, 5.24), (.8, 5.64), (0, 5.99), (-1, 6.14)], 0, .8); lid([(p[0] * .7, (p[1] - (z0 + z1) / 2) * .6 + (z0 + z1) / 2) for p in o], 6.13); paint(0xb23a34); sweep(o, [(1.3, 5.0), (1.36, 5.05), (1.36, 5.2), (1.28, 5.22)], 0, 2)
    z = -21.6                                               # flagpole: stepped stone foot, brass-clad mast
    for i, (w, y0, y1, c) in enumerate(((1.5, 0, .45, 0x8d3b2c), (1.15, .45, .6, 0xc4552a), (1.3, .6, .95, 0x9d3a2b), (.95, .95, 1.15, 0xd8702a), (1.08, 1.15, 1.5, 0xa9402c), (.7, 1.5, 1.8, 0xe08a2e))): paint(c, 1); at(0, 0, z); box(-w, y0, -w, w, y1, w, .5, 'u')
    paint(GOLD, 3); lathe([(.72, 1.8), (.78, 1.95), (.5, 2.15), (.34, 2.3)], 20)
    y = 2.3
    while y < 15: lathe([(.27, y), (.27, y + 1.05), (.33, y + 1.1), (.33, y + 1.2), (.27, y + 1.25)], 16); y += 1.25
    for i, (w, h) in enumerate(((1.5, 0), (1.15, .55), (.8, 1.1))): box(-w * .5, y + h, -.12, w * .9, y + h + .1, .12); [lathe([(0, y + h - .3), (.09, y + h - .26), (.05, y + h - .1), (.0, y + h)], 6, 0, w * .85 - j * .3) for j in range(4)]
    at(); kalasa(0, y + 1.2, z, .7)
def crest(x, y, z, yaw, w, h, c1, c2, c3=None):              # the leafy arch that stands on roofs and domes: a scalloped plate with raised layers
    at(x, y, z, yaw); shape = ((0, .30), (.08, .34), (.2, .46), (.34, .5), (.48, .47), (.6, .38), (.7, .25), (.78, .14), (.84, .1)); N = 18 if h > .8 else 9
    def half(t): return float(np.interp(t, [u for u, _ in shape], [v for _, v in shape]))
    def plate(k, z0, z1, lo, hi, scal):
        P = []
        for i in range(N + 1): t = .84 * i / N; P.append((half(t) * w * k * (1 + (scal if i % 2 else 0)), h * (lo + (hi - lo) * i / N)))
        for (a, u), (b, v) in zip(P, P[1:]):
            quad((-a, u, z1), (a, u, z1), (b, v, z1), (-b, v, z1)); quad((a, u, z1), (a, u, z0), (b, v, z0), (b, v, z1)); quad((-a, u, z0), (-a, u, z1), (-b, v, z1), (-b, v, z0))
            if z0 < 0: quad((a, u, z0), (-a, u, z0), (-b, v, z0), (b, v, z0))
    d = .07 * w; paint(c1); plate(1, -d, d, 0, .84, .13)
    if h > .8:
        for i in range(7):
            for q in (-1, 1): t = .1 + i * .095; lathe([(0, h * t - .035 * h), (.055 * w, h * t), (0, h * t + .035 * h)], 6, 0, q * half(t) * w * .86, d, 1, .8)
    paint(c2); plate(.68, d, d * 1.9, .08, .68, 0)
    if c3: paint(c3); plate(.4, d * 1.9, d * 2.8, .16, .52, .1)
    paint(c1); lathe([(w * .08, .78 * h), (w * .17, .84 * h), (w * .15, .91 * h), (w * .07, .95 * h), (0, h)], 9, 0, 0, d, 1, .9); lathe([(0, .82 * h), (w * .07, .86 * h), (0, .9 * h)], 6, 0, 0, w * .2, 1, 1.3)
    at()
ORANGE, TEAL, LIME, LILAC, PURPLE, EMERALD, LION = 0xe8622a, 0x3fa3b5, 0x7cc23a, 0xb9a5d8, 0x5d3f9a, 0x2fae6a, 0xb8894a
def aedicule(x, y, z, yaw, w, h, a, b, c, kind):            # a small painted shrine with a stripe down its middle
    at(x, y, z, yaw); q = w / 2; dp = q * (.8 if kind == 'kuta' else .5)
    paint(a); box(-q * .8, 0, -dp, q * .8, h * .42, dp * .8, 0, 'ut')
    paint(b)
    for t in (-.72, -.36, .36, .72): box(q * t - q * .07, 0, dp * .8, q * t + q * .07, h * .42, dp * .92, 0, 'utb')
    for y0, y1, k in ((0, .05, 1.0), (.4, .45, .98), (.45, .52, 1.1), (.52, .56, .9), (.56, .68, .74), (.68, .73, .92)): paint(b if y0 in (.4, .52) else a); box(-q * k, h * y0, -dp * k, q * k, h * y1, dp * k * 1.02, 0, 'u')
    paint(c); box(-q * .2, 0, dp * .8, q * .2, h * .72, dp * 1.14, 0, 'ub')
    for y0 in (.45, .68): box(-q * .3, h * y0, dp, q * .3, h * (y0 + .06), dp * 1.24, 0, 'b')
    paint(a)
    if kind == 'kuta': lathe([(q * .7, h * .73), (q * .95, h * .78), (q * .92, h * .85), (q * .6, h * .93), (q * .2, h * .97)], 12); paint(GOLD); lathe([(q * .2, h * .96), (q * .24, h * .99), (0, h * 1.08)], 8); at(); n, m = sin(yaw), cos(yaw); crest(x + n * dp * .95, y + h * .72, z + m * dp * .95, yaw, w * .42, h * .22, c, b)
    else:
        arc = [(.8, .73), (.98, .79), (.92, .87), (.6, .94), (0, .97)]; full = arc + [(-u, v) for u, v in reversed(arc[:-1])]; n = 12
        for i in range(n):
            x0, x1 = -q * .85 + q * 1.7 * i / n, -q * .85 + q * 1.7 * (i + 1) / n; paint(a if i % 2 else b)
            for (u, v), (k, t) in zip(full, full[1:]): quad((x0, h * v, u * dp), (x1, h * v, u * dp), (x1, h * t, k * dp), (x0, h * t, k * dp))
        paint(b)
        for t in (-1, 1): box(min(q * t * .85, q * t * .98), h * .72, -dp * .9, max(q * t * .85, q * t * .98), h * 1.06, dp * .9)
        for i in range(5): lathe([(q * .05, h * .96), (q * .08, h * 1.0), (0, h * 1.07)], 6, 0, (i - 2) * q * .3)
        at(); n, m = sin(yaw), cos(yaw); crest(x + n * dp, y + h * .73, z + m * dp, yaw, w * .26, h * .26, c, PINK)
    at()
def stone_wall(cx, cz, w, d, h):                            # carved granite walls: moulded foot, pilasters, blind doorways, pot-pillars
    o = [(x + cx, z + cz) for x, z in outline(w, d)]; paint(0xa3927a, 1)
    sweep(o, [(.95, 0), (.95, .3), (.7, .36), (.7, .62), (.82, .7), (.86, .82), (.78, .94), (.5, 1.0), (.5, 1.18), (.66, 1.24), (.66, 1.4), (.2, 1.5), (.14, 1.58), (0, 1.62), (0, h - .5), (.12, h - .44), (.12, h - .3), (.34, h - .2), (.42, h - .05), (.4, h + .02)], 0, .7)
    paint(WHITE); sweep(o, [(.4, h + .02), (.4, h + .12), (.1, h + .16), (-.6, h + .16)], 0, .9); lid(o, h + .16)
    for e in edges(o):
        L = e[2]; yw = yaw_of(e); n = max(3, round(L / 1.05)); q = .2
        while q < L: p = along(e, q, 0); at(p[0], 0, p[1], yw); paint(0xa3927a, 1); lathe([(0, h - .32), (.1, h - .26), (.1, h - .2)], 6, 0, 0, .36, 1, .6); q += .26
        for i in range(n + 1):
            p = along(e, .2 + (L - .4) * i / n, 0); at(p[0], 0, p[1], yw); paint(0xab9a82, 1); box(-.13, 1.62, 0, .13, h - .95, .13, .7, 'utb'); box(-.17, 1.62, 0, .17, 1.85, .17, 0, 'ub'); lathe([(.13, h - 1.0), (.24, h - .92), (.27, h - .84), (.15, h - .78)], 8, 0, 0, .06, 1, .8); box(-.26, h - .8, 0, .26, h - .66, .24, 0, 'b'); box(-.15, h - .66, 0, .15, h - .5, .18, 0, 'utb')
        for i in range(n):
            p = along(e, .2 + (L - .4) * (i + .5) / n, 0); at(p[0], 0, p[1], yw); paint(0xab9a82, 1); g = h - 2.6
            if i % 2 == 0:                                  # blind doorway with a little roof
                for t in (-1, 1): box(t * .24 - .05, 1.64, 0, t * .24 + .05, 1.64 + g * .55, .1, 0, 'ub')
                box(-.36, 1.64 + g * .55, 0, .36, 1.64 + g * .62, .17, 0, 'b'); lathe([(.3, 1.64 + g * .62), (.33, 1.64 + g * .72), (.2, 1.64 + g * .84), (.05, 1.64 + g * .95), (0, 1.64 + g)], 10, 0, 0, .04, 1, .35); paint(0x6f6251, 1); quad((-.19, 1.64, .012), (.19, 1.64, .012), (.19, 1.64 + g * .55, .012), (-.19, 1.64 + g * .55, .012))
            else: lathe([(.1, 1.64), (.2, 1.72), (.24, 1.86), (.16, 2.0), (.09, 2.06), (.09, 1.64 + g * .4), (.17, 1.64 + g * .44), (.09, 1.64 + g * .48), (.12, 1.64 + g * .62), (.22, 1.64 + g * .72), (.1, 1.64 + g * .8), (.14, 1.64 + g * .86), (0, 1.64 + g)], 10, 0, 0, .05, 1, .6)
    at()
def lattice(cx, cz, w, h):                                  # the side shrine is closed in by a stone lattice
    o = [(x + cx, z + cz) for x, z in outline(w, w)]; paint(STONE, 1); sweep(o, [(.6, 0), (.6, .3), (.4, .4), (.4, .8), (.5, .9), (.5, 1.1), (0, 1.12)], 0, .8); paint(0x5a4d3e, 1); sweep(o, [(-.12, 1.1), (-.12, h)], 0, .7); paint(0xcdb996, 1)
    for e in edges(o):
        L = e[2]; n = round(L / .3); m = round((h - 1.1) / .3); yw = yaw_of(e)
        for i in range(n + 1): p = along(e, L * i / n, -.06); at(p[0], 0, p[1], yw); k = .12 if i % 9 == 0 else .04; box(-k, 1.1, -.05, k, h, .06, .9, 'utb')
        p = along(e, L / 2, -.06); at(p[0], 0, p[1], yw)
        for j in range(m + 1): y = 1.1 + (h - 1.1) * j / m; box(-L / 2, y - .035, -.04, L / 2, y + .035, .045, .9, 'b')
    at(); paint(WHITE); sweep(o, [(-.2, h), (1.1, h - .1), (1.15, h), (.6, h + .35), (-.4, h + .6), (-1.2, h + .66)], 0, .7); lid([(cx + (p[0] - cx) * .8, cz + (p[1] - cz) * .8) for p in o], h + .64); paint(0xb23a34); sweep(o, [(1.08, h - .14), (1.18, h - .1), (1.18, h + .02), (1.12, h + .03)], 0, 2)
def dome(cx, y, cz, r, main=True):
    at(cx, y, cz); paint(0x3a3f45); lathe([(r * .98, 0), (r * .92, .1 * r), (r * .84, .16 * r), (r * .84, .3 * r), (r * .9, .34 * r)], 28)
    bands = ((RED, [(1.0, .34), (1.1, .42), (1.12, .5)]), (PINK, [(1.12, .5), (1.05, .56), (1.12, .64)]), (LIME, [(1.12, .64), (1.05, .68)])) if main else ((PINK, [(1.0, .34), (1.12, .44), (1.1, .56)]), (RED, [(1.1, .56), (1.02, .6)]))
    for c, q in bands: paint(c); lathe([(a * r, b * r) for a, b in q], 28)
    if main: lathe([(a * r, b * r) for a, b in ((1.05, .68), (1.1, .84), (1.05, 1.02), (.92, 1.2), (.72, 1.35), (.5, 1.45))], 40, 0, 0, 0, 1, 1, [TEAL, TEAL, SKY, YELLOW, SKY]); paint(YELLOW); lathe([(.5 * r, 1.45 * r), (.56 * r, 1.5 * r), (.3 * r, 1.62 * r), (.12 * r, 1.66 * r)], 20); at(cx, y, cz)
    else: lathe([(a * r, b * r) for a, b in ((1.02, .6), (1.08, .76), (1.02, .94), (.88, 1.12), (.66, 1.28), (.44, 1.38))], 28, 0, 0, 0, 1, 1, [YELLOW, 0xe0a83a]); paint(PINK); lathe([(.44 * r, 1.38 * r), (.52 * r, 1.44 * r), (.28 * r, 1.54 * r), (.12 * r, 1.6 * r)], 20)
    at()
def vimana(cx, cz, w, h0, main=True):                       # storey, lions, crests and dome, after the photo of the shrine today
    o = [(x + cx, z + cz) for x, z in outline(w, w)]; k = w / 9; y = h0; paint(0x35703f); sweep(o, [(-.02, 0), (-.02, .5 * k), (-1, .5 * k)], y, .8); lid(o, y + .5 * k); y += .5 * k
    if main:
        H = 3.3 * k; m = [(x + cx, z + cz) for x, z in outline(w * .78, w * .78)]; paint(0x2c2f36); sweep(m, [(0, 0), (0, H * .74)], y, .7)
        for a in range(4):
            q = a * pi / 2; n, c = sin(q), cos(q); R = lambda u, v: (cx + n * v + c * u, cz + c * v - n * u); e = w * .41
            p = R(0, e); aedicule(p[0], y, p[1], q, w * .27, H * .82, 0x3f7fc0, PURPLE, PINK, 'shala'); p = R(e, e); aedicule(p[0], y, p[1], q, w * .17, H * .8, ORANGE, YELLOW, LIME, 'kuta')
            p = R(e, e); aedicule(p[0], y, p[1], q + pi / 2, w * .17, H * .8, ORANGE, YELLOW, LIME, 'kuta')
            for u in (-1, 1): p = R(u * w * .24, e * 1.03); figure(p[0], y, p[1], q, H * .42, 'fold', True, GOLD); p = R(u * w * .24, e * .95); crest(p[0], y + H * .46, p[1], q, w * .085, H * .24, PINK, WHITE)
        y += H * .74; m = [(x + cx, z + cz) for x, z in outline(w * .84, w * .84, [(w * .13, .14)], [w * .13, .14])]
        for c, prof in ((GOLD, [(-.5, 0), (0, 0), (0, .16), (.12, .2), (.12, .34)]), (PINK, [(.12, .34), (.3, .42), (.36, .62), (.26, .82)]), (ORANGE, [(.26, .82), (.1, .86), (.1, 1.0), (.2, 1.04), (.2, 1.14)]), (YELLOW, [(.2, 1.14), (-.8, 1.16), (-1.5, 1.16)])): paint(c); sweep(m, [(a * k, b * k) for a, b in prof], y, .7)
        lid(m, y + 1.15 * k); r = w * .3
        for a in range(4):
            q = a * pi / 2; n, c = sin(q), cos(q)
            for i, u in enumerate((-.3, -.1, .1, .3)): crest(cx + n * w * .45 + c * u * w, y + .3 * k, cz + c * w * .45 - n * u * w, q, .62 * k, .95 * k, (LION, EMERALD)[i % 2], YELLOW)
            for u in (-1, 1): figure(cx + n * w * .345 + c * u * w * .24, y + 1.16 * k, cz + c * w * .345 - n * u * w * .24, q + u * pi / 2, 1.25 * k, 'lion', False, LION)
        y += 1.16 * k
    else:
        H = 1.5 * k; m = [(x + cx, z + cz) for x, z in outline(w * .84, w * .84)]; paint(0x7f8fae); sweep(m, [(0, 0), (0, H * .6)], y, .7); paint(LIME); sweep(m, [(0, H * .6), (.3 * k, H * .68), (.3 * k, H * .85), (-1, H), (-2, H)], y, .7); lid(m, y + H); r = w * .3
        for e in edges(m):
            for i in range(6): p = along(e, e[2] * (i + .5) / 6, .12 * k); figure(p[0], y, p[1], yaw_of(e), H * .62, ('fold', 'dance')[i % 2], False, (YELLOW, WHITE, PINK)[i % 3])
        for a in range(4): q = a * pi / 2 + pi / 4; figure(cx + sin(q) * r * 1.5, y + H, cz + cos(q) * r * 1.5, q, .95 * k, 'lion', False, LION)
        y += H
    dome(cx, y, cz, r, main)
    for a in range(8 if main else 4):
        q = a * pi / (4 if main else 2); n, c = sin(q), cos(q); big = a % 2 == 0
        if main: crest(cx + n * r * 1.13, y + (.05 if big else .3) * r, cz + c * r * 1.13, q, r * (.78 if big else .6), r * (1.5 if big else 1.12), EMERALD if big else LILAC, LIME if big else WHITE, PINK if big else PURPLE)
        else: crest(cx + n * r * 1.1, y + .1 * r, cz + c * r * 1.1, q, r * .8, r * 1.35, 0x5aa6d8, SKY, PURPLE)
        if big or not main: figure(cx + n * r * 1.42, y + .05 * r, cz + c * r * 1.42, q, r * .72, 'fold', True, GOLD)
    paint(GOLD, 3); kalasa(cx, y + (1.62 if main else 1.56) * r, cz, 1.15 * k, 18)
    for q in np.arange(-w / 2, w / 2, .7):
        for f in (-1, 1): lamps.extend([(cx + float(q), h0 + .1, cz + f * (w / 2 + .45)), (cx + f * (w / 2 + .45), h0 + .1, cz + float(q))])
def white_row(x, z0, z1):                                   # the long white building with the gold parapet, facing the courtyard
    D = 5.6; h = 4.6; L = abs(z1 - z0); cz = (z0 + z1) / 2; o = [(a + x + D / 2, b + cz) for a, b in outline(D, L)]; f = lambda e: e[4][0] > -.5
    paint(0x4b3d3a, 1); sweep(o, [(.02, 0), (.02, .25)], 0, 1.2, f); paint(0xf4f3f0); sweep(o, [(0, .2), (0, h)], 0, .8, f)
    BRICK, GILT = 0x9c4526, 0xd6a02a
    for c, pr in ((BRICK, [(0, h), (.14, h + .04), (.14, h + .24)]), (GILT, [(.14, h + .24), (.18, h + .28), (.18, h + .62), (.14, h + .66)]), (BRICK, [(.14, h + .66), (.14, h + 1.0)]), (GILT, [(.14, h + 1.0), (.3, h + 1.05), (.3, h + 1.16), (-.6, h + 1.18)])): paint(c); sweep(o, pr, 0, 1, f)
    paint(0xb9b2a6, 1); lid(o, h + 1.1); y = h + 1.17
    for e in edges(o):
        if not f(e): continue
        L_ = e[2]; yw = yaw_of(e); n = max(2, round(L_ / 1.25)); a, b = along(e, 0, -.45), along(e, L_, -.45); p = along(e, L_ / 2, -.5); at(p[0], y, p[1], yw); paint(BRICK); box(-L_ / 2, 0, -.2, L_ / 2, .75, .1, 1); paint(GILT); box(-L_ / 2, .75, -.3, L_ / 2, .88, .25, 1)
        for i in range(n + 1): p = along(e, .15 + (L_ - .3) * i / n, -.4); at(p[0], y, p[1], yw); paint(GILT); lathe([(.12, 0), (.08, .1), (.08, .62), (.13, .72)], 6)
        at()
        for i in range(n): p = along(e, .15 + (L_ - .3) * (i + .5) / n, -.45); shrine(p[0], y + .85, p[1], yw, (1.1, .75)[i % 2], .85, ('shala', 'kuta')[i % 2], GILT, GILT, YELLOW)
    X = x + D; n = round(L / 5)
    for i in range(n):
        z = z0 + (z1 - z0) * (i + .5) / n
        for s, w, y0, y1, c in ((-1.1, 1.15, .95, 3.2, 0x35a65a if i % 2 else 0x49b3ab), (1.2, 1.3, 1.6, 3.1, 0x2c8f72)):
            at(X, 0, z, pi / 2); paint(c); box(s - w / 2, y0, 0, s + w / 2, y1, .05, .8, 'b'); paint(0x1f5c48)
            for j in range(4): box(s - w / 2 + w * j / 3 - .025, y0, .05, s - w / 2 + w * j / 3 + .025, y1, .09, 0, 'b')
            for t in (y0, y1): box(s - w / 2 - .06, t - .05, 0, s + w / 2 + .06, t + .05, .12)
        paint(0x5a4542, 1)
        for j in range(4): box(-2.0, j * .23, 0, -.2, (j + 1) * .235, 1.3 - j * .32)
    at()
def cloister(x0, x1, z, face):                              # low pillared walk along the inside of the wall
    paint(0xd8cdb8, 1); d = 3.4; za, zb = (z, z + d) if face > 0 else (z - d, z); box(x0, 0, za, x1, .5, zb, 1.4, 'u'); box(x0, 3.7, za - .3, x1, 4.15, zb + .3, 1.4); paint(0xb23a34); box(x0, 3.62, zb + .3 if face > 0 else za - .42, x1, 3.8, zb + .42 if face > 0 else za - .3, 2)
    n = round((x1 - x0) / 2.8); zf = zb - .3 if face > 0 else za + .3; paint(0xe3d9c6, 1)
    for i in range(n + 1): at(x0 + .4 + (x1 - x0 - .8) * i / n, 0, zf); box(-.22, .5, -.22, .22, 1.3, .22, 0, 'ut'); lathe([(.24, 1.3), (.2, 1.4), (.2, 2.7), (.26, 2.8), (.2, 2.9)], 8, pi / 8); box(-.24, 2.9, -.24, .24, 3.3, .24); box(-.7, 3.3, -.24, .7, 3.62, .24)
    at()
def grounds():
    X, Z1 = 33.0, -92.0; paint(0xe6d8bd, 1)
    def wall(x0, z0, x1, z1): box(min(x0, x1) - .4, 0, min(z0, z1) - .4, max(x0, x1) + .4, 5.0, max(z0, z1) + .4, 1.5, 'u'); box(min(x0, x1) - .6, 5.0, min(z0, z1) - .6, max(x0, x1) + .6, 5.3, max(z0, z1) + .6, 1.5)
    wall(-X, -1, -9.6, -1); wall(9.6, -1, X, -1); wall(-X, -1, -X, Z1); wall(X, -1, X, Z1); wall(-X, Z1, X, Z1); paint(RED)
    for x in np.arange(10.6, X, 2.4):
        for s in (-1, 1): at(s * float(x), 0, -.6); box(-.45, .8, 0, .45, 4.9, .03, 1.2, 'b')
    at(); cloister(-X + .5, -10.5, -1.5, -1); cloister(10.5, X - .5, -1.5, -1); cloister(-X + .5, X - .5, Z1 + .5, 1)
    paint(0xb7aa96, 4); quad((-X, .03, -7.8), (X, .03, -7.8), (X, .03, Z1), (-X, .03, Z1), 1.1); quad((-24, 0, 16), (24, 0, 16), (24, 0, -7.8), (-24, 0, -7.8), .9); paint(0xa98a66, 4)
    quad((-110, -.04, 110), (110, -.04, 110), (110, -.04, 16), (-110, -.04, 16), 4); quad((-110, -.04, 16), (-24, -.04, 16), (-24, -.04, -130), (-110, -.04, -130), 4); quad((24, -.04, 16), (110, -.04, 16), (110, -.04, -130), (24, -.04, -130), 4)
tower(); hall(); porch_and_pole()
stone_wall(0, -65.0, 8.6, 7.0, 5.6); stone_wall(0, -74.0, 10.4, 11.0, 5.6); vimana(0, -74.2, 9.4, 5.76); lattice(20, -66, 8.0, 4.6); vimana(20, -66, 6.6, 5.2, False); white_row(-32.4, -18, -66); vimana(-29.6, -42, 5.2, 5.7); grounds()
print('built', len(V), 'points', len(F), 'faces', len(lamps), 'lamps')

# ---------- hand it to Blender
v = np.array(V, np.float32); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
me = bpy.data.meshes.new('temple'); me.from_pydata(v.tolist(), [], F); me.update()
nl = np.array([len(f) for f in F]); fc = np.array(FC, np.float32); lin = np.where(fc <= .04045, fc / 12.92, ((fc + .055) / 1.055) ** 2.4)
a = me.color_attributes.new('paint', 'FLOAT_COLOR', 'CORNER'); c = np.repeat(np.c_[lin, np.ones(len(lin))], nl, 0).astype(np.float32); a.data.foreach_set('color', c.ravel())
k = me.attributes.new('kind', 'INT', 'FACE'); k.data.foreach_set('value', np.array(FM, np.int32)); 
for i in range(6): me.materials.append(bpy.data.materials.new(['paint', 'stone', 'inside', 'metal', 'ground', 'floor'][i]))
me.polygons.foreach_set('material_index', np.array(FM, np.int32))
import bmesh
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bm.to_mesh(me); bm.free()
me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(38))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
ob = bpy.data.objects.new('temple', me); bpy.context.scene.collection.objects.link(ob); me['lamps'] = [q for l in lamps for q in l]
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'temple.blend'), compress=True); me.calc_loop_triangles(); print('saved', len(me.vertices), len(me.loop_triangles), 'triangles')
