"""The silver chariot, built from photos and videos of it on Ratha Saptami night: stepped silver base, open pavilion, three-step roof,
round cap with crests, gold pot, umbrella, two white horses, flower strings and strips of light. Sizes are estimated from the people standing on it.
The wheels are hidden by the crowd in every photo, so they are a guess. The seat is left empty: no deity is modelled.
chariot.build() returns one object, 1 unit = 1 metre, front towards the street (+z in the temple's axes)."""
import bpy, bmesh, math, random, os
import numpy as np
from math import sin, cos, pi
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'temple.py')).read()
g = {'__file__': __file__, '__name__': 'helpers'}                                            # borrow the temple's building tools, without building the temple
exec(src[:src.index('# ---------- figures')] + src[src.index('# ---------- the small shrines'):src.index('# ================= THE TOWER')] + src[src.index('def crest('):src.index('def aedicule(')], g)
paint, at, box, lathe, sweep, outline, lid, shrine, kalasa, crest, quad, W = (g[k] for k in 'paint at box lathe sweep outline lid shrine kalasa crest quad W'.split())
KINDS = ['silver', 'gold', 'flower', 'led', 'horse', 'wood', 'cloth']; SILVER, GOLD, FLOWER, LED, HORSE, WOOD, CLOTH = range(7)
S_, G_ = 0xe9e6de, 0xe0a52a
YEL, ORA, RED, WHI, PUR, GRN = 0xf5b800, 0xee6a08, 0xa00d1c, 0xf4efe2, 0x6d1a5c, 0x2f6a1c
rnd = random.Random(11)
_ico = None
def ball(x, y, z, r, c, squash=1.):
    global _ico
    if _ico is None:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); _ico = ([tuple(v.co) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces]); bm.free()
    a, o = rnd.uniform(0, 6.3), len(g['V']); k = rnd.uniform(.82, 1.1); rr = [r * rnd.uniform(.8, 1.12) for _ in _ico[0]]                      # ragged, like petals
    g['V'].extend(W((x + (v[0] * cos(a) - v[2] * sin(a)) * q, y + v[1] * q * squash, z + (v[0] * sin(a) + v[2] * cos(a)) * q)) for v, q in zip(_ico[0], rr))
    col = tuple(min(1, u * k) for u in g['srgb'](c))
    for f in _ico[1]: g['F'].append(tuple(o + i for i in f)); g['FC'].append(col); g['FM'].append(FLOWER)
def strand(x, y, z, n, bands, r=.05):                                                        # a string of flower heads, hanging
    for i in range(n): ball(x + rnd.uniform(-.008, .008), y - i * r * 1.45, z + rnd.uniform(-.008, .008), r * rnd.uniform(.9, 1.08), bands[(i // 3) % len(bands)], .85)
    ball(x, y - n * r * 1.45, z, r * .7, GRN, 1.3)
def rope(p, q, r, bands, sag=0., k=8, seg=5):                                                # a thick garland between two points
    L = math.dist(p, q); n = max(2, int(L / (r * .62)))
    for i in range(n + 1):
        t = i / n; c = [p[j] + (q[j] - p[j]) * t for j in range(3)]; c[1] -= sag * 4 * t * (1 - t); hue = bands[int(t * n / seg) % len(bands)]
        for j in range(k):
            a = j / k * 2 * pi + i * .5; up = abs(q[1] - p[1]) > L * .7
            d = (cos(a) * r, 0, sin(a) * r) if up else ((0, sin(a) * r, cos(a) * r) if abs(q[0] - p[0]) > abs(q[2] - p[2]) else (cos(a) * r, sin(a) * r, 0))
            ball(c[0] + d[0], c[1] + d[1], c[2] + d[2], r * .5, hue)
def led(o, y, out=.0, h=.035):                                                               # a strip of white light round a ledge
    paint(0xffffff, LED); sweep(o, [(out, 0), (out + .02, 0), (out + .02, h), (out, h)], y, 0)

def horse():
    bm = bmesh.new()
    def b(c, r, s=(1, 1, 1)):
        for v in bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)['verts']: v.co = (v.co.x * s[0] + c[0], v.co.y * s[1] + c[1], v.co.z * s[2] + c[2])
    def limb(*pts):
        for (p, r0), (q, r1) in zip(pts, pts[1:]):
            n = max(3, int(math.dist(p, q) / .035))
            for i in range(n + 1): t = i / n; b([p[k] + (q[k] - p[k]) * t for k in range(3)], r0 + (r1 - r0) * t)
    limb(((0, 1.12, -.62), .27), ((0, 1.10, -.3), .27), ((0, 1.08, .1), .27), ((0, 1.16, .45), .26)); b((0, 1.17, -.68), .27, (1.05, 1, .9)); b((0, 1.12, .52), .25)
    limb(((0, 1.22, .44), .26), ((0, 1.46, .64), .205), ((0, 1.70, .78), .16), ((0, 1.88, .84), .13)); limb(((0, 1.90, .88), .125), ((0, 1.76, 1.04), .105), ((0, 1.58, 1.2), .075), ((0, 1.5, 1.27), .078)); b((0, 1.75, .95), .13, (.72, 1.1, 1)); b((0, 1.48, 1.25), .07, (1.05, .9, .9))
    for s in (-1, 1):
        limb(((s * .06, 1.98, .84), .042), ((s * .075, 2.07, .86), .036), ((s * .07, 2.17, .89), .01)); x = s * .15
        limb(((x, 1.05, -.72), .17), ((x, .74, -.68), .095), ((x, .5, -.84), .062), ((x, .16, -.78), .045), ((x, .07, -.75), .06)); b((x, .045, -.72), .068, (1, .7, 1.2))
    limb(((-.14, 1.0, .5), .13), ((-.15, .66, .56), .075), ((-.15, .5, .55), .06), ((-.15, .14, .52), .043), ((-.15, .06, .55), .06)); b((-.15, .045, .58), .066, (1, .7, 1.2))
    limb(((.14, 1.0, .52), .13), ((.15, .86, .86), .078), ((.15, .78, .92), .062), ((.15, .5, .78), .043), ((.15, .43, .74), .055)); b((.15, .40, .73), .062, (1, .8, 1.1))                                    # one foreleg lifted
    me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(ob)
    r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .016; s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = 5
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; out = ([tuple(v.co) for v in e.vertices], [tuple(p.vertices) for p in e.polygons]); bpy.data.objects.remove(ob); return out

def wheel(x, z, r=.62, w=.26):
    at(x, r, z, pi / 2 if x > 0 else -pi / 2); paint(0x4a2a16, WOOD); n = 28
    def ring(r0, r1, z0, z1):
        for i in range(n):
            a, c = i / n * 2 * pi, (i + 1) / n * 2 * pi; P = lambda q, u, d: (cos(u) * q, sin(u) * q, d)
            quad(P(r1, a, z1), P(r1, c, z1), P(r0, c, z1), P(r0, a, z1)); quad(P(r1, a, z0), P(r1, c, z0), P(r1, c, z1), P(r1, a, z1)); quad(P(r0, c, z0), P(r0, a, z0), P(r0, a, z1), P(r0, c, z1))
    ring(.0, r - .02, 0, w * .4); paint(S_, SILVER); ring(r - .1, r, 0, w); ring(r * .52, r * .58, 0, w * .75); ring(0, r * .2, 0, w * 1.1); paint(G_, GOLD); ring(0, r * .09, 0, w * 1.3); paint(S_, SILVER)
    for i in range(12):
        a = i / 12 * 2 * pi; c, s = cos(a), sin(a); p, q = r * .18, r - .08; h = .035
        quad((c * p - s * h, s * p + c * h, w * .7), (c * p + s * h, s * p - c * h, w * .7), (c * q + s * h, s * q - c * h, w * .7), (c * q - s * h, s * q + c * h, w * .7))
    at()

def build():
    for k in ('V', 'F', 'FC', 'FM'): g[k].clear()
    A, D = 3.3, 4.0; body = outline(A, D, [(A * .27, .14)], (D * .28, .14)); core = outline(A - .5, D - .5)
    # --- base: silver mouldings, narrow at the waist, a ledge to stand on
    paint(0x2a1a10, WOOD); sweep(core, [(-.1, .55), (0, .55), (0, 1.0), (-.1, 1.0)]); lid(core, 1.0)
    for x in (-A / 2 + .02, A / 2 - .02):
        for z in (-1.25, 1.25): wheel(x, z)
    paint(S_, SILVER); sweep(body, [(-.5, .92), (.02, .92), (.1, 1.0), (.1, 1.12), (.0, 1.2), (-.1, 1.24), (-.1, 1.30), (.0, 1.36), (.05, 1.44), (.0, 1.52), (-.14, 1.56), (-.14, 1.86), (-.06, 1.9), (.06, 1.98), (.1, 2.06), (.18, 2.1), (.18, 2.2), (.1, 2.24), (-.6, 2.24)], 0, .3); lid(outline(A, D), 2.235)
    for e in g['edges'](body):                                                              # small pilasters and lions' panels in the waist
        n = int(e[2] / .3)
        for i in range(n):
            x, z = g['along'](e, (i + .5) * e[2] / n, -.14); at(x, 1.56, z, g['yaw_of'](e)); paint(S_, SILVER); box(-.05, 0, 0, .05, .3, .05); lathe([(.03, .06), (.085, .12), (.07, .2), (.0, .25)], 10, 0, .15, .01, 1, .5) if i < n - 1 else None
    at(); led(body, 1.30, -.06); led(body, 1.90, -.02); led(body, 1.02, .1)
    paint(S_, SILVER)
    for zz, h0 in ((D / 2 + .5, 1.35), (D / 2 + .95, .92)): box(-.62, h0 - .3, D / 2, .62, h0, zz, .3)                                                # steps at the front
    paint(0x3a0f12, CLOTH); quad((-A / 2 + .1, 2.25, D / 2 - .1), (A / 2 - .1, 2.25, D / 2 - .1), (A / 2 - .1, 2.25, -D / 2 + .1), (-A / 2 + .1, 2.25, -D / 2 + .1), .4)
    # --- pavilion: twelve silver pillars, carved brackets, a silver back wall behind an empty seat
    top, H = 2.24, 2.35
    pil = [(.2, 0), (.2, .12), (.15, .16), (.15, .34), (.18, .38), (.12, .44), (.105, .7), (.13, .74), (.105, .8), (.1, 1.5), (.13, 1.54), (.1, 1.6), (.12, 1.74), (.185, 1.86), (.2, 1.94), (.12, 2.0), (.22, 2.1), (.22, 2.2)]
    spots = [(x, z) for x in (-A / 2 + .22, A / 2 - .22) for z in (-D / 2 + .22, -.62, .62, D / 2 - .22)] + [(s * .62, z) for s in (-1, 1) for z in (D / 2 - .22, -D / 2 + .22)]
    for x, z in spots:
        at(x, top, z); paint(S_, SILVER); lathe(pil, 16); box(-.22, 2.18, -.22, .22, H, .22); paint(G_, GOLD); lathe([(.155, .39), (.165, .41), (.155, .43)], 16); lathe([(.135, 1.62), (.145, 1.66), (.135, 1.7)], 16)
    at(); paint(0x7c0f26, CLOTH); quad((-1.1, top, -1.2), (1.1, top, -1.2), (1.1, top + 2.2, -1.2), (-1.1, top + 2.2, -1.2), .2); paint(S_, SILVER); box(-.95, top, -1.15, .95, top + .42, -.15, .2); box(-.75, top + .42, -1.1, .75, top + .6, -.3, .2)
    at(0, top + .6, -.95); paint(G_, GOLD)
    for i in range(24):                                                                      # an arch of flowers round the empty seat
        a = pi * i / 23; ball(cos(a) * .72, .35 + sin(a) * .95, 0, .1, (YEL, ORA, WHI, RED)[i // 2 % 4]); ball(cos(a) * .6, .32 + sin(a) * .82, .03, .075, (WHI, YEL)[i % 2])
    at(); rope((-.9, top + .46, -.1), (.9, top + .46, -.1), .07, (YEL, RED, WHI), 0, 7, 3)
    # --- the eave
    ea = outline(A + .1, D + .1, [(A * .27, .14)], (D * .28, .14)); paint(S_, SILVER); y = top + H
    sweep(ea, [(-.5, -.02), (-.06, -.02), (-.06, .16), (.02, .2), (.3, .16), (.42, .06), (.46, .08), (.46, .13), (.34, .26), (.12, .4), (-.05, .5), (-.1, .56), (-.5, .56)], y, .2); led(ea, y + .13, .455, .05)
    quad((-A / 2, y - .02, -D / 2), (A / 2, y - .02, -D / 2), (A / 2, y - .02, D / 2), (-A / 2, y - .02, D / 2), .3)
    for sx in (-1, 1):
        for sz in (-1, 1): crest(sx * (A / 2 + .42), y + .1, sz * (D / 2 + .42), math.atan2(sx, sz), .3, .42, G_, G_, G_)
    for e in g['edges'](ea):
        n = max(1, int(e[2] / .13))
        for i in range(n):
            x, z = g['along'](e, (i + .5) * e[2] / n, .44); at(x, y + .13, z, g['yaw_of'](e)); paint(G_ if i % 2 else S_, GOLD if i % 2 else SILVER); lathe([(.055, 0), (.05, .05), (0, .13)], 8, 0, 0, 0, 1, .35)
            x, z = g['along'](e, (i + .5) * e[2] / n, .2); at(x, y + .33, z, g['yaw_of'](e)); paint(S_, SILVER); lathe([(.045, 0), (.03, .03), (0, .045)], 8)
    at()
    # --- three steps of roof, each lined with little shrines, then the cap
    w, d, yy = A - .1, D - .1, y + .52
    for t in range(3):
        o = outline(w, d, [(w * .25, .1)], (d * .25, .1)); paint(S_, SILVER); sweep(o, [(-.3, 0), (0, 0), (0, .1), (-.05, .14), (-.05, .24), (.1, .3), (.13, .35), (.04, .42), (-.5, .46)], yy, .2); led(o, yy + .33, .13, .045)
        nx, nz, hh = 5 - t, 6 - t, .5 - .05 * t
        for i in range(nx):
            for s in (0, 1): x = (i / (nx - 1) - .5) * (w - .34); g['shrine'](x, yy + .42, (d / 2 - .16) * (1 if s else -1), 0 if s else pi, (w - .3) / nx * (1.05 if i == nx // 2 else .8), hh, 'shala' if 0 < i < nx - 1 and i % 2 == 0 else 'kuta', S_, S_, G_)
        for i in range(1, nz - 1):
            for s in (-1, 1): z = (i / (nz - 1) - .5) * (d - .34); g['shrine'](s * (w / 2 - .16), yy + .42, z, s * pi / 2, (d - .3) / nz * .85, hh, 'shala' if i % 2 else 'kuta', S_, S_, G_)
        for s in (-1, 1):                                                                    # marigolds laid along each step
            rope((-w / 2, yy + .5, s * (d / 2 + .1)), (w / 2, yy + .5, s * (d / 2 + .1)), .045, (ORA, YEL) if t % 2 else (YEL, ORA), 0, 6, 9); rope((s * (w / 2 + .1), yy + .5, -d / 2), (s * (w / 2 + .1), yy + .5, d / 2), .045, (ORA, YEL), 0, 6, 9)
        w, d, yy = w - .66, d - .82, yy + .56
    paint(S_, SILVER); at(0, yy, 0); lathe([(.9, 0), (.9, .1), (.74, .16), (.74, .3), (.95, .42), (1.02, .58), (.96, .8), (.76, 1.0), (.46, 1.14), (.28, 1.2), (.28, 1.26), (.4, 1.32), (.34, 1.4), (.18, 1.46), (0, 1.46)], 32)
    for i in range(32): a = i / 32 * 2 * pi; at(sin(a) * .97, yy + .36, cos(a) * .97, a); lathe([(.09, 0), (.085, .1), (0, .2)], 8, 0, 0, 0, 1, .4)
    at()
    for i in range(4): a = i * pi / 2; crest(sin(a) * .98, yy + .28, cos(a) * .98, a, .95, 1.05, S_, G_, S_)
    for i in range(4): a = i * pi / 2 + pi / 4; crest(sin(a) * .98, yy + .2, cos(a) * .98, a, .5, .6, G_, S_, G_)
    paint(0xffffff, LED); at(0, yy, 0); lathe([(.8, .16), (.82, .16), (.82, .2), (.8, .2)], 32); lathe([(.41, 1.31), (.43, 1.31), (.43, 1.35), (.41, 1.35)], 32); at()
    for i in range(40): a = i / 40 * 2 * pi; ball(sin(a) * .5, yy + 1.18, cos(a) * .5, .07, (ORA, YEL)[i % 2])
    paint(G_, GOLD); kalasa(0, yy + 1.44, 0, .82, 28)
    for i in range(18): a = i / 18 * 2 * pi; ball(sin(a) * .2, yy + 2.02 + .03 * sin(3 * a), cos(a) * .2, .06, ORA)
    px, py = -.95, yy + .2; paint(S_, SILVER); at(px, py, -.3); lathe([(.028, 0), (.028, 2.75)], 8); at(); box(px, py + 2.68, -.33, .06, py + 2.74, -.27)                                                    # the pole that carries the white umbrella
    at(0, py + 2.62, -.3); paint(S_, SILVER); lathe([(.52, 0), (.5, .1), (.36, .24), (.14, .33), (.04, .36), (.05, .44), (0, .5)], 24); lathe([(.49, .0), (.33, .2), (0, .3)], 24); paint(0xffffff, LED); lathe([(.525, 0), (.535, 0), (.535, .04), (.525, .04)], 24); at()
    for i in range(20): a = i / 20 * 2 * pi; strand(sin(a) * .5, py + 2.6, -.3 + cos(a) * .5, 4, (WHI, YEL) if i % 2 else (WHI, RED), .032)
    # --- flowers: strings under the eave, thick ropes down the corners, swags between the pillars
    pal = [(YEL, RED), (RED, WHI), (YEL, WHI, PUR), (ORA, YEL), (WHI, RED, YEL)]; e2 = outline(A + .1, D + .1); k = 0
    for e in g['edges'](e2):
        n = int(e[2] / .21)
        for i in range(n):
            x, z = g['along'](e, (i + .5) * e[2] / n, .3 if abs((i + .5) / n - .5) > .0 else .3); strand(x, y + .06, z, 9 if k % 2 else 12, pal[k % 5], .05); k += 1
    for sx in (-1, 1):
        for sz in (-1, 1): rope((sx * (A / 2 + .3), y + .05, sz * (D / 2 + .3)), (sx * (A / 2 + .22), 1.55, sz * (D / 2 + .22)), .115, (YEL, WHI, RED, WHI, ORA, GRN) if sz > 0 else (WHI, RED, WHI, YEL), 0, 9, 6)
    for s in (-1, 1):
        rope((-A / 2 + .1, 2.2, s * (D / 2 + .22)), (A / 2 - .1, 2.2, s * (D / 2 + .22)), .055, (YEL, ORA, RED), .0, 7, 5)
        for a, c in ((-1.4, -.1), (.1, 1.4)) : rope((s * (A / 2 + .25), 2.18, a), (s * (A / 2 + .25), 2.18, c), .05, (YEL, WHI, RED), .38, 7, 4)
        for a, c in ((-1.5, -.66), (.66, 1.5)): rope((a, 2.18, s * (D / 2 + .24)), (c, 2.18, s * (D / 2 + .24)), .05, (WHI, RED, YEL), .3, 7, 4)
    # --- two white horses, with gold saddles, reins and garlands
    hv, hf = horse()
    for s in (-1, 1):
        X, Y, Z, K = s * .98, .28, D / 2 + 1.5, 1.12; at(X, Y, Z, 0, K); paint(0xf1efe9, HORSE); o = len(g['V']); g['V'].extend(W((-p[0] if s > 0 else p[0], p[1], p[2])) for p in hv)
        for q in hf: g['F'].append(tuple(o + i for i in (reversed(q) if s > 0 else q))); g['FC'].append(g['srgb'](0xf1efe9)); g['FM'].append(HORSE)
        paint(0x9c1230, CLOTH)
        for i in range(14):                                                                  # saddle cloth, laid over the back
            a, c = (i / 14 - .5) * 3.6, ((i + 1) / 14 - .5) * 3.6; q = lambda u, z, r=.305: (sin(u) * r, 1.09 + cos(u) * r, z)
            quad(q(a, .18), q(c, .18), q(c, -.42), q(a, -.42)); paint(G_, GOLD); quad(q(a, .22, .312), q(c, .22, .312), q(c, .16, .312), q(a, .16, .312)); quad(q(a, -.4, .312), q(c, -.4, .312), q(c, -.46, .312), q(a, -.46, .312)); paint(0x9c1230, CLOTH)
        for i in range(26): a = i / 26 * 2 * pi; ball(sin(a) * .29, 1.24 - .2 * cos(a) - .05, .60 + .19 * cos(a) + .03, .05, (YEL, RED, WHI)[i % 3])
        paint(G_, GOLD)
        for i in range(20): a = i / 20 * 2 * pi; ball(sin(a) * .16, 1.70 + cos(a) * .13, .80 - cos(a) * .1, .022, YEL)
        for i in range(150):                                                                 # mane and tail: separate locks of hair
            paint((0xd8d2c4, 0xc9c2b2, 0xe6e1d6)[i % 3], HORSE); u = rnd.random(); sd = rnd.choice((-1, 1, 1)); y0, z0 = 1.32 + .68 * u, .34 + .42 * u; l = rnd.uniform(.2, .34); w = .016; p = (0, y0 + .04, z0 + rnd.uniform(-.02, .02))
            pts = [p, (sd * .1, y0 - .02, z0 + .03), (sd * (.17 + .08 * (1 - u)), y0 - l * .5, z0 + .05 + rnd.uniform(-.03, .03)), (sd * (.18 + .08 * (1 - u)), y0 - l, z0 + .02 + rnd.uniform(-.05, .05))]
            for a, c in zip(pts, pts[1:]): quad((a[0], a[1], a[2] - w), (a[0], a[1], a[2] + w), (c[0], c[1], c[2] + w * .8), (c[0], c[1], c[2] - w * .8)); quad((a[0], a[1], a[2] + w), (a[0], a[1], a[2] - w), (c[0], c[1], c[2] - w * .8), (c[0], c[1], c[2] + w * .8))
        for i in range(90):
            paint((0xd8d2c4, 0xc9c2b2, 0xe6e1d6)[i % 3], HORSE); a = rnd.uniform(0, 6.3); q = rnd.uniform(.02, .085); dx, dz, w = cos(a) * q, sin(a) * q, .014; e = rnd.uniform(.45, .7); pts = [(dx * .4, 1.3, -.88), (dx, 1.24, -1.02 + dz * .5), (dx * 1.3, .95, -1.13 + dz), (dx * .8, e, -1.1 + dz)]
            for a, c in zip(pts, pts[1:]): quad((a[0] - w, a[1], a[2]), (a[0] + w, a[1], a[2]), (c[0] + w, c[1], c[2]), (c[0] - w, c[1], c[2])); quad((a[0] + w, a[1], a[2]), (a[0] - w, a[1], a[2]), (c[0] - w, c[1], c[2]), (c[0] + w, c[1], c[2]))
        for q in (-1, 1): ball(q * .094, 1.815, 1.0, .021, 0x0a0604); ball(q * .05, 1.5, 1.315, .013, 0x3a2420)
        def strap(c, up, rx, ry, n=22):                                                      # a flat gold band round the head
            y1, z1 = up
            for i in range(n):
                a, d = i / n * 2 * pi, (i + 1) / n * 2 * pi; P = lambda u, k: (sin(u) * rx, c[1] + cos(u) * ry * y1 + k * -z1, c[2] + cos(u) * ry * z1 + k * y1); quad(P(a, .016), P(d, .016), P(d, -.016), P(a, -.016)); quad(P(d, .016), P(a, .016), P(a, -.016), P(d, -.016))
        paint(G_, GOLD); strap((0, 1.6, 1.16), (.75, .66), .096, .1); strap((0, 1.86, .93), (.75, .66), .128, .165); lathe([(0, 0), (.045, .02), (.05, .07), (.02, .13), (0, .2)], 12, 0, 0, .93, 1, 1) if False else None
        for q in (-1, 1): quad((q * .1, 1.62, 1.15), (q * .102, 1.65, 1.17), (q * .122, 1.84, .98), (q * .12, 1.81, .95)); quad((q * .102, 1.65, 1.17), (q * .1, 1.62, 1.15), (q * .12, 1.81, .95), (q * .122, 1.84, .98))
        strand(0, 2.13, .92, 1, (RED,), .06); paint(S_, SILVER); box(-.42, -.24, -.95, .42, .02, .85); wood = g['paint'](0x4a2a16, WOOD); box(-.05 - s * .6, .55, -1.6, .05 - s * .6, .63, .9); at()
    # --- hand it to Blender
    v = np.array(g['V'], np.float32); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); F = g['F']; me = bpy.data.meshes.new('chariot'); me.from_pydata(v.tolist(), [], F); me.update()
    nl = np.array([len(f) for f in F]); fc = np.array(g['FC'], np.float32); lin = np.where(fc <= .04045, fc / 12.92, ((fc + .055) / 1.055) ** 2.4)
    a = me.color_attributes.new('paint', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.repeat(np.c_[lin, np.ones(len(lin))], nl, 0).astype(np.float32).ravel())
    for k in KINDS: me.materials.append(material(k))
    me.polygons.foreach_set('material_index', np.array(g['FM'], np.int32)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0006); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(36))
    ob = bpy.data.objects.new('chariot', me); bpy.context.scene.collection.objects.link(ob); print('chariot', len(me.polygons), 'faces', 'top', round(float(v[:, 2].max()), 2)); return ob

def material(k):
    m = bpy.data.materials.new('car-' + k); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes.new, t.links.new
    out = N('ShaderNodeOutputMaterial'); c = N('ShaderNodeVertexColor'); c.layer_name = 'paint'
    if k == 'led': e = N('ShaderNodeEmission'); e.inputs[0].default_value = (1, .93, .80, 1); e.inputs[1].default_value = 7.; L(e.outputs[0], out.inputs[0]); return m
    p = N('ShaderNodeBsdfPrincipled'); L(p.outputs[0], out.inputs[0]); co = N('ShaderNodeTexCoord').outputs['Object']; ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .14; ao.samples = 6
    mul = N('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1; L(c.outputs[0], mul.inputs[6]); r = N('ShaderNodeValToRGB'); L(ao.outputs['AO'], r.inputs[0]); L(r.outputs[0], mul.inputs[7]); L(mul.outputs[2], p.inputs['Base Color'])
    r.color_ramp.elements[0].position = .15; r.color_ramp.elements[0].color = {'silver': (.10, .085, .07, 1), 'gold': (.25, .1, .03, 1)}.get(k, (.35, .3, .28, 1)); r.color_ramp.elements[1].position = .8
    ro, metal, spec = {'silver': (.24, 1, .5), 'gold': (.25, 1, .5), 'flower': (.8, 0, .2), 'horse': (.38, 0, .5), 'wood': (.6, 0, .3), 'cloth': (.75, 0, .3)}[k]
    p.inputs['Roughness'].default_value = ro; p.inputs['Metallic'].default_value = metal; p.inputs['Specular IOR Level'].default_value = spec
    if k in ('silver', 'gold'):                                                              # beaten metal: small raised scrolls, never quite flat
        vo = N('ShaderNodeTexVoronoi'); vo.feature = 'SMOOTH_F1'; vo.inputs['Scale'].default_value = 26; L(co, vo.inputs['Vector']); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 7; no.inputs['Detail'].default_value = 5; L(co, no.inputs['Vector'])
        ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L(no.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .6; L(vo.outputs['Distance'], ad.inputs[2]); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .38; bp.inputs['Distance'].default_value = .014; L(ad.outputs[0], bp.inputs['Height']); L(bp.outputs[0], p.inputs['Normal'])
    if k == 'flower': p.inputs['Subsurface Weight'].default_value = .15; p.inputs['Subsurface Radius'].default_value = (.03, .015, .008)
    return m
