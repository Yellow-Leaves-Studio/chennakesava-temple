"""Works out the light in Cycles and packs the temple for the web.  Blender -b temple.blend --python bake.py -- out.bin.gz [samples]
Each point of the web mesh gets a tiny white receiving triangle just off the surface; the real model blocks and bounces the light."""
import bpy, sys, math, gzip, json, time
import numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; out = A[0]; spp = int(A[1]) if len(A) > 1 else 24
S = bpy.context.scene; ob = bpy.data.objects['temple']; me = ob.data; T0 = time.time()
me.calc_loop_triangles(); nt = len(me.loop_triangles); nl = len(me.loops)
def get(c, k, n, t=np.float32): a = np.empty(n * len(c), t); c.foreach_get(k, a); return a.reshape(-1, n) if n > 1 else a
co = get(me.vertices, 'co', 3); lv = get(me.loops, 'vertex_index', 1, np.int32); cn = get(me.corner_normals, 'vector', 3); tri = get(me.loop_triangles, 'loops', 3, np.int32); tp = get(me.loop_triangles, 'polygon_index', 1, np.int32)
kind = get(me.attributes['kind'].data, 'value', 1, np.int32); lk = np.empty(nl, np.int32); lk[tri.ravel()] = np.repeat(kind[tp], 3); pc = get(me.color_attributes['paint'].data, 'color', 4)[:, :3]
srgb = np.where(pc <= .0031308, pc * 12.92, 1.055 * np.maximum(pc, 0) ** (1 / 2.4) - .055); c8 = np.clip(srgb * 255 + .5, 0, 255).astype(np.uint8); n8 = np.round(cn * 127).astype(np.int8)
key = np.zeros((nl, 9), np.int32); key[:, 0] = lv; key[:, 1:4] = n8; key[:, 4:7] = c8; key[:, 7] = lk
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); idx = inv[tri]; P = co[lv[first]]; N = cn[first]; C = c8[first]; K = lk[first]; nv = len(P)
# move each receiver a little towards the middle of its faces, so inside corners do not go black
cen = P[idx].mean(1); acc = np.zeros((nv, 3)); cnt = np.zeros(nv)
for q in range(3): np.add.at(acc, idx[:, q], cen); np.add.at(cnt, idx[:, q], 1)
d = acc / cnt[:, None] - P; ln = np.linalg.norm(d, axis=1, keepdims=True); R = P + d * np.minimum(.3, .12 / np.maximum(ln, 1e-6)) + N * .02
h = np.where(np.abs(N[:, 2:3]) > .9, [[1., 0, 0]], [[0, 0, 1.]]); U = np.cross(h, N); U /= np.linalg.norm(U, axis=1, keepdims=True); Q = np.cross(N, U); e = .002
rv = np.stack([R + U * e, R - U * e * .5 + Q * e * .866, R - U * e * .5 - Q * e * .866], 1).reshape(-1, 3).astype(np.float32)
rm = bpy.data.meshes.new('receivers'); rm.vertices.add(nv * 3); rm.vertices.foreach_set('co', rv.ravel()); rm.loops.add(nv * 3); rm.loops.foreach_set('vertex_index', np.arange(nv * 3, dtype=np.int32)); rm.polygons.add(nv); rm.polygons.foreach_set('loop_start', np.arange(0, nv * 3, 3, dtype=np.int32)); rm.update()
ro = bpy.data.objects.new('receivers', rm); S.collection.objects.link(ro); w = bpy.data.materials.new('white'); w.use_nodes = True; b = w.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; rm.materials.append(w)
ro.visible_diffuse = ro.visible_glossy = ro.visible_shadow = ro.visible_transmission = False
light = rm.color_attributes.new('light', 'FLOAT_COLOR', 'CORNER'); rm.color_attributes.active_color = light
for m in me.materials:
    m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); s = t.nodes.new('ShaderNodeBsdfDiffuse'); v = t.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'paint'; t.links.new(v.outputs[0], s.inputs[0]); t.links.new(s.outputs[0], o.inputs[0])
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(x, 'use', True) for x in p.devices]
S.cycles.device = 'GPU'; S.cycles.samples = spp; S.cycles.use_denoising = False; S.cycles.max_bounces = 4; S.cycles.diffuse_bounces = 4; S.render.bake.target = 'VERTEX_COLORS'; S.render.bake.margin = 0; S.render.bake.use_clear = True
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background')
sl = bpy.data.lights.new('sun', 'SUN'); sl.angle = .03; so = bpy.data.objects.new('sun', sl); S.collection.objects.link(so)
X = lambda q: Vector((q[0], -q[2], q[1])); lamps = np.array(list(me['lamps']), np.float32).reshape(-1, 3)
vv, ff = [], []
for q in lamps:
    c = X(q.tolist()); k = len(vv); vv += [c + Vector(z) * .06 for z in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; ff += [tuple(k + j for j in t) for t in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
bm = bpy.data.meshes.new('bulbs'); bm.from_pydata(vv, [], ff); g = bpy.data.materials.new('glow'); g.use_nodes = True; g.node_tree.nodes.clear(); em = g.node_tree.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 40; g.node_tree.links.new(em.outputs[0], g.node_tree.nodes.new('ShaderNodeOutputMaterial').inputs[0]); bm.materials.append(g); bo = bpy.data.objects.new('bulbs', bm); S.collection.objects.link(bo)
bpy.ops.object.select_all(action='DESELECT'); ro.select_set(True); bpy.context.view_layer.objects.active = ro
def bake(name, sky, sun, energy, bulbs, passes):
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = sky; sl.energy = energy; so.hide_render = energy == 0; bo.hide_render = not bulbs
    if sun: so.rotation_euler = X(sun).to_track_quat('Z', 'Y').to_euler()
    t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes); a = np.empty(nv * 12, np.float32); rm.color_attributes['light'].data.foreach_get('color', a); r = a.reshape(nv, 3, 4)[:, :, :3].mean((1, 2)); print('baked', name, 'in %.0fs' % (time.time() - t), 'mean %.3f p50 %.3f p99 %.3f max %.2f' % (r.mean(), np.median(r), np.percentile(r, 99), r.max())); return r
L = [bake('sky', 1, None, 0, False, {'DIRECT', 'INDIRECT'}), bake('sun bounce', 0, (-.62, .5, .72), 3.14159, False, {'INDIRECT'}), bake('lamps', 0, None, 0, True, {'DIRECT', 'INDIRECT'}), bake('low sun in the hall', 0, (.75, .3, .5), 3.14159, False, {'INDIRECT'})]
# points in the same place share light, which removes speckle
grp = np.unique(np.c_[np.round(P * 500).astype(np.int32), np.round(N * 3).astype(np.int32)], axis=0, return_inverse=True)[1].ravel(); n = np.bincount(grp)
L = [(np.bincount(grp, l) / n)[grp] for l in L]
vis = (L[0] + L[1] + L[2] + L[3])[idx].max(1) > .004; T = P[idx]; vis |= np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2 > .01      # a big face with buried corners can still show in the middle
print('hidden triangles dropped', int((~vis).sum()), 'of', len(idx)); idx = idx[vis]
top = [1.0, .6, float(np.percentile(L[2], 98)) * 1.6, .5]; Lt = np.stack([np.sqrt(np.clip(l / t, 0, 1)) * 255 + .5 for l, t in zip(L, top)], 1).astype(np.uint8)
# renumber points in the order they are drawn, then store differences: that packs far smaller
flat = idx.ravel(); u, f1 = np.unique(flat, return_index=True); order = u[np.argsort(f1)]; new = np.full(nv, -1, np.int64); new[order] = np.arange(len(order)); flat = new[flat]; nv = len(order)
P, N, C, K, Lt = P[order], n8[first][order], C[order], K[order], Lt[order]; P = P[:, [0, 2, 1]] * [1, 1, -1]; N = N[:, [0, 2, 1]] * np.array([1, 1, -1], np.int8)
lo, hi = P.min(0), P.max(0); q = np.round((P - lo) / (hi - lo) * 65535).astype(np.int64)
def delta(a, bits): d = np.diff(a, prepend=0); m = 1 << bits; return (d % m).astype(np.uint32)
def planes(d, b): return b''.join(((d >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(b))
body = b''.join(planes(delta(q[:, i], 16), 2) for i in range(3)) + b''.join(N[:, i].astype(np.int8).tobytes() for i in range(3)) + K.astype(np.uint8).tobytes() + b''.join(planes(delta(C[:, i].astype(np.int64), 8), 1) for i in range(3)) + b''.join(planes(delta(Lt[:, i].astype(np.int64), 8), 1) for i in range(4)) + planes(delta(flat, 32), 4) + lamps.astype('<f4').tobytes()
head = json.dumps(dict(nv=nv, ni=len(flat), lamps=len(lamps), lo=lo.tolist(), hi=hi.tolist(), top=top)).encode(); head += b' ' * (-len(head) % 4)
data = np.uint32(len(head)).tobytes() + head + body; open(out, 'wb').write(gzip.compress(data, 9, mtime=0)); print('points', nv, 'triangles', len(flat) // 3, 'raw %.1f MB' % (len(data) / 1e6), 'packed %.2f MB' % (len(gzip.compress(data, 9)) / 1e6), 'total %.0fs' % (time.time() - T0))
