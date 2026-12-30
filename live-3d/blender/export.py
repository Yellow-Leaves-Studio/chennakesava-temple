"""Saves the temple, the silver chariot and the town as .glb files for three.js, with the light worked out by Cycles stored in the points.
Run from this folder:  Blender -b ../../redesign/3d/blender/temple.blend --python export.py -- ../public/live [samples]
Light is kept in two UV sets: uv0 = (open sky, sun bouncing by day), uv1 = (floodlights and bulbs at night, low sun and lamps in the hall). Values are square roots, against the peaks in light.json."""
import bpy, sys, os, math, json, time
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(A[0]); SPP = int(A[1]) if len(A) > 1 else 24; T0 = time.time(); os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, '../../redesign/3d/blender'); sys.path.insert(0, SRC)
S = bpy.context.scene; X = lambda q: Vector((q[0], -q[2], q[1])); temple = bpy.data.objects['temple']

# ---------- the town: the same made-up houses and trees as the pictures, with fewer, larger leaves
src = open(os.path.join(SRC, 'real.py')).read(); a, z = src.index('# ---------- the town around'), src.index('under = mesh(')
helper = src[src.index('class T:'):src.index('def surface(m)')]; town = src[a:z].replace('range(620)', 'range(17)').replace('r.uniform(.09, .17)', 'r.uniform(.42, .72)').replace('range(24)', 'range(16)').replace('range(22)', 'range(9)').replace('t = j / 21', 't = j / 8')
import random
G = dict(bpy=bpy, math=math, random=random, np=np, Vector=Vector, S=S, CUT=False, MODE='day', J=dict(w=2, h=1, shots=[]), HAZE=(0, 0, 0), HDIST=1, b=X, rnd=random.Random(4), hypot=math.hypot); exec(helper + town, G)
def base(m):                                               # the plain colour behind a town material
    for k, c in dict(bark=(.16, .115, .08), leaf=(.055, .10, .022), palm=(.075, .115, .028), conc=(.36, .34, .31), dark=(.03, .032, .035), tank=(.03, .03, .03), land=(.30, .24, .15)).items():
        if m.name.startswith(k): return c
    return [(.60, .55, .46), (.62, .47, .34), (.46, .52, .50), (.66, .62, .56), (.60, .50, .30), (.48, .42, .38)][int(m.name[4])]
places = {}
for o in list(S.collection.objects):
    if o == temple or o.type != 'MESH': continue
    if o.data.name[:4] in ('tree', 'palm', 'hous'): places.setdefault(o.data.name, []).append([round(v, 3) for v in (o.location.x, o.location.z, -o.location.y, o.rotation_euler.z, o.scale.x, o.scale.z)])
    bpy.data.objects.remove(o)
json.dump(places, open(os.path.join(OUT, 'town.json'), 'w'), separators=(',', ':'))

# ---------- points of a mesh, split where colour, direction or material changes
def srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)
def points(me, names):                                     # names: a word for each material slot
    me.calc_loop_triangles(); nl = len(me.loops)
    def get(c, k, n, t=np.float32): q = np.empty(n * len(c), t); c.foreach_get(k, q); return q.reshape(-1, n) if n > 1 else q
    co, lv, cn, tri, tm = get(me.vertices, 'co', 3), get(me.loops, 'vertex_index', 1, np.int32), get(me.corner_normals, 'vector', 3), get(me.loop_triangles, 'loops', 3, np.int32), get(me.loop_triangles, 'material_index', 1, np.int32)
    lm = np.zeros(nl, np.int32); lm[tri.ravel()] = np.repeat(tm, 3)
    if 'paint' in me.color_attributes:
        at = me.color_attributes['paint']; c = get(at.data, 'color', 4)[:, :3]; c = srgb(c if at.domain == 'CORNER' else c[lv])
    else: c = srgb(np.array([base(m) for m in me.materials], np.float32))[lm]
    c8 = np.clip(c * 255 + .5, 0, 255).astype(np.int32); n8 = np.round(cn * 127).astype(np.int32)
    _, first, inv = np.unique(np.c_[lv, n8, c8, lm], axis=0, return_index=True, return_inverse=True)
    return dict(P=co[lv[first]], N=cn[first], C=c8[first] / 255., K=lm[first], I=inv.ravel()[tri], names=names)

# ---------- light
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(x, 'use', x.type != 'CPU') for x in p.devices]
S.cycles.device = 'CPU' if os.environ.get('CPU') else 'GPU'; S.cycles.samples = SPP; S.cycles.use_denoising = False; S.cycles.max_bounces = S.cycles.diffuse_bounces = 4; S.render.bake.target = 'VERTEX_COLORS'; S.render.bake.margin = 0; S.render.bake.use_clear = True
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (1, 1, 1, 1)
def lamp(kind, name, e, p=(0, 0, 0), aim=None, **kw):
    l = bpy.data.lights.new(name, kind); l.energy = e; [setattr(l, k, v) for k, v in kw.items()]; o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.location = X(p)
    if aim is not None: o.rotation_euler = (X(aim) if kind == 'SUN' else X(p) - X(aim)).to_track_quat('Z', 'Y').to_euler()
    return o
day = [lamp('SUN', 'day', 6.2, aim=(-.62, .5, .72), angle=.0105)]; low = [lamp('SUN', 'low', 13., aim=(.90, .33, .28), angle=.0105)]
tubes = [lamp('AREA', 'tube', 42, (0, 6.1, z), shape='RECTANGLE', size=1.2, size_y=.08) for z in (-34, -41, -48, -55)]
night = [lamp('SPOT', 'flood', e * 6, (x, y, z), (x * .15, 19, 2), spot_size=1.25, spot_blend=.8, shadow_soft_size=.3) for x, z, y, e in ((-15, 17, 1, 4200), (15, 17, 1, 4200), (0, 25, .8, 2600), (-24, 6, 6, 1500), (24, 6, 6, 1500))]
lamps = np.array(list(temple.data['lamps']), np.float32).reshape(-1, 3); vv, ff = [], []
for q in lamps:
    c = X(q.tolist()); k = len(vv); vv += [c + Vector(d) * .042 for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; ff += [tuple(k + j for j in u) for u in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
def diffuse(m, glow=0.):
    m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial')
    if glow: s = t.nodes.new('ShaderNodeEmission'); s.inputs[1].default_value = glow
    else: s = t.nodes.new('ShaderNodeBsdfDiffuse'); v = t.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'paint'; t.links.new(v.outputs[0], s.inputs[0])
    t.links.new(s.outputs[0], o.inputs[0])
bm = bpy.data.meshes.new('bulbs'); bm.from_pydata(vv, [], ff); g = bpy.data.materials.new('glow'); diffuse(g, 60.); bm.materials.append(g); bulbs = bpy.data.objects.new('bulbs', bm); S.collection.objects.link(bulbs); night.append(bulbs)
tnames = [m.name for m in temple.data.materials]; tp = points(temple.data, tnames); [diffuse(m) for m in temple.data.materials]
# the chariot, lighter: each flower has 20 faces instead of 80, and the horses a fifth of theirs
import types
chariot = types.ModuleType('chariot'); chariot.__file__ = os.path.join(SRC, 'chariot.py'); code = open(chariot.__file__).read(); n1, n2 = 'create_icosphere(bm, subdivisions=2, radius=1)', 's.iterations = 5'; assert n1 in code and n2 in code
exec(compile(code.replace(n1, n1.replace('=2', '=1')).replace(n2, n2 + "; dd = ob.modifiers.new('d', 'DECIMATE'); dd.ratio = .18"), chariot.__file__, 'exec'), chariot.__dict__)
car = chariot.build(); CX, CZ, CY = -10, 17, .3; car.location = X((CX, -.03, CZ)); car.rotation_euler = (0, 0, CY); bpy.context.view_layer.update()
if car.name not in S.collection.objects and car.name not in bpy.context.view_layer.objects: S.collection.objects.link(car)
soft = {i for i, m in enumerate(car.data.materials) if 'flower' in m.name or 'horse' in m.name}; sharp = car.data.attributes.get('sharp_edge')
if sharp:
    for f in car.data.polygons:
        if f.material_index in soft:
            for l in f.loop_indices: sharp.data[car.data.loops[l].edge_index].value = False
cnames = [m.name for m in car.data.materials]; cp = points(car.data, cnames); mw = np.array(car.matrix_world); cp['P'] = (cp['P'] @ mw[:3, :3].T + mw[:3, 3]).astype(np.float32); cp['N'] = (cp['N'] @ mw[:3, :3].T).astype(np.float32); print('CHARIOT materials', cnames, 'colours' , [a.name for a in car.data.color_attributes])
k, n = math.cos(CY), math.sin(CY); night += [lamp('POINT', 'carlight', e, (CX + p[0] * k + p[2] * n, p[1], CZ - p[0] * n + p[2] * k), shadow_soft_size=r) for p, e, r in (((0, 4.3, 0), 420, .4), ((-6, 3.5, 9), 900, .6), ((5, 5, 8), 500, .6))]
for m in car.data.materials: diffuse(m, 3. if 'led' in m.name.lower() else 0.)
white = bpy.data.materials.new('white'); white.use_nodes = True; w = white.node_tree.nodes.get('Principled BSDF'); w.inputs['Base Color'].default_value = (1, 1, 1, 1); w.inputs['Roughness'].default_value = 1; w.inputs['Specular IOR Level'].default_value = 0
def receivers(d):
    P, N, I = d['P'], d['N'], d['I']; nv = len(P); cen = P[I].mean(1); acc = np.zeros((nv, 3)); cnt = np.zeros(nv)
    for q in range(3): np.add.at(acc, I[:, q], cen); np.add.at(cnt, I[:, q], 1)
    e = acc / np.maximum(cnt, 1)[:, None] - P; ln = np.linalg.norm(e, axis=1, keepdims=True); R = P + e * np.minimum(.3, .12 / np.maximum(ln, 1e-6)) + N * .02      # a little towards the middle of its faces, so inside corners do not go black
    h = np.where(np.abs(N[:, 2:3]) > .9, [[1., 0, 0]], [[0, 0, 1.]]); U = np.cross(h, N); U /= np.maximum(np.linalg.norm(U, axis=1, keepdims=True), 1e-9); Q = np.cross(N, U); s = .002
    rv = np.stack([R + U * s, R - U * s * .5 + Q * s * .866, R - U * s * .5 - Q * s * .866], 1).reshape(-1, 3).astype(np.float32)
    m = bpy.data.meshes.new('receivers'); m.vertices.add(nv * 3); m.vertices.foreach_set('co', rv.ravel()); m.loops.add(nv * 3); m.loops.foreach_set('vertex_index', np.arange(nv * 3, dtype=np.int32)); m.polygons.add(nv); m.polygons.foreach_set('loop_start', np.arange(0, nv * 3, 3, dtype=np.int32)); m.update(); m.materials.append(white)
    o = bpy.data.objects.new('receivers', m); S.collection.objects.link(o); o.visible_diffuse = o.visible_glossy = o.visible_shadow = o.visible_transmission = False; m.color_attributes.active_color = m.color_attributes.new('light', 'FLOAT_COLOR', 'CORNER'); return o
every = day + low + tubes + night
def bake(o, sky, on, passes, with_car):
    bg.inputs[1].default_value = sky; [setattr(l, 'hide_render', l not in on) for l in every]; car.hide_render = not with_car; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes); n = len(o.data.polygons); q = np.empty(n * 12, np.float32); o.data.color_attributes['light'].data.foreach_get('color', q); r = q.reshape(n, 3, 4)[:, :, :3].mean((1, 2)); print('LIGHT %d points %.0fs mean %.3f p99 %.2f' % (n, time.time() - t, r.mean(), np.percentile(r, 99)), flush=True); return r
both = {'DIRECT', 'INDIRECT'}
def light(d, with_car):
    o = receivers(d); L = [bake(o, 1, [], both, with_car), bake(o, 0, day, {'INDIRECT'}, with_car), bake(o, 0, night, both, with_car), bake(o, 0, low, {'INDIRECT'}, with_car) + bake(o, 0, tubes, both, with_car)]
    grp = np.unique(np.c_[np.round(d['P'] * 400).astype(np.int32), np.round(d['N'] * 3).astype(np.int32)], axis=0, return_inverse=True)[1].ravel(); c = np.bincount(grp); bpy.data.objects.remove(o); return [(np.bincount(grp, l) / c)[grp] for l in L]      # points in the same place share light, which removes speckle
tl, cl = light(tp, False), light(cp, True); top = [1.] + [float(max(np.percentile(tl[i], 99.5), 1e-3)) for i in (1, 2, 3)]; top[2] = max(top[2], float(np.percentile(cl[2], 97)))
json.dump(dict(top=top, lamps=[round(float(v), 2) for v in lamps.ravel()]), open(os.path.join(OUT, 'light.json'), 'w'), separators=(',', ':'))

# ---------- save
AREAS = [('gate', -14, 1e9), ('front', -33, -14), ('hall', -63, -33), ('shrine', -1e9, -63)]
def prune(name, d, L):                                     # triangles no light ever reaches are inside something
    P, I = d['P'], d['I']; T = P[I]; vis = sum(L)[I].max(1) > .004; vis |= np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2 > .01; print('MESH', name, 'hidden triangles dropped', int((~vis).sum()), 'of', len(I)); return I[vis]
def parts(name, d, L, areas=None):
    q = np.stack([np.sqrt(np.clip(l / t, 0, 1)) for l, t in zip(L, top)], 1).astype(np.float32); I = prune(name, d, L); np.savez_compressed(os.path.join(HERE, 'cache-%s.npz' % name), P=d['P'], N=d['N'], C=d['C'], K=d['K'], I=I, Q=q, names=d['names'])
    if not areas: return [build(name, d, q, I)]
    z = -d['P'][I][:, :, 1].mean(1); return [build('%s-%s' % (name, a), d, q, I[(z >= lo) & (z < hi)]) for a, lo, hi in areas]
def build(name, d, q, I):
    P, N, C, K = d['P'], d['N'], d['C'], d['K']
    if q is None: q = np.tile(np.array([[.95, 0, 0, 0]], np.float32), (len(P), 1))
    used, J = np.unique(I, return_inverse=True); J = J.reshape(-1, 3); n = len(J); fl = J.ravel()
    m = bpy.data.meshes.new(name); m.vertices.add(len(used)); m.vertices.foreach_set('co', P[used].astype(np.float32).ravel()); m.loops.add(n * 3); m.loops.foreach_set('vertex_index', fl.astype(np.int32)); m.polygons.add(n); m.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32)); m.polygons.foreach_set('use_smooth', np.ones(n, bool))
    for k in d['names']: m.materials.append(bpy.data.materials.new('x')); m.materials[-1].name = name + '.' + str(k)
    m.polygons.foreach_set('material_index', K[I[:, 0]].astype(np.int32)); m.update(); q = q[used]
    for i in (0, 1): u = m.uv_layers.new(name='light%d' % i); u.data.foreach_set('uv', np.c_[q[fl, 2 * i], 1 - q[fl, 2 * i + 1]].astype(np.float32).ravel())
    c = m.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C[used], np.ones(len(used))].astype(np.float32).ravel()); m.color_attributes.active_color = c
    m.normals_split_custom_set_from_vertices([tuple(v) for v in N[used].tolist()]); o = bpy.data.objects.new(name, m); S.collection.objects.link(o); print('MESH', name, 'points', len(used), 'triangles', n); return o
def save(name, obs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; f = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=False, export_animations=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=16, export_draco_normal_quantization=9, export_draco_texcoord_quantization=8, export_draco_color_quantization=8)
    print('SAVED %s %.2f MB, %.0fs so far' % (name, os.path.getsize(f) / 1e6, time.time() - T0), flush=True)
save('temple', parts('temple', tp, tl, AREAS)); save('chariot', parts('chariot', cp, cl))
def simple(me): d = points(me, ['plain', 'leaf']); leaf = np.array([m.name.startswith(('leaf', 'palm')) for m in me.materials]); d['K'] = leaf[d['K']].astype(np.int32); return d
save('town', [(lambda d: build(k, d, None, d['I']))(simple(bpy.data.meshes[k])) for k in sorted(places)])
