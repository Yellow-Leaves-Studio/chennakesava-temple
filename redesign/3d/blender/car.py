"""The chariot alone, turning, on a see-through background, lit like the festival night.   Blender -b --factory-startup --python car.py -- OUTDIR W H FRAMES FROM TO SPP [only this frame]"""
import bpy, sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chariot
from mathutils import Vector
OUT, *n = sys.argv[sys.argv.index('--') + 1:]; w, h, N, a0, a1, spp = map(int, n[:6]); only = int(n[6]) if len(n) > 6 else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S = bpy.context.scene; ob = chariot.build(); wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; t = wd.node_tree; bg = t.nodes['Background']; g, r, c = t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB'), t.nodes.new('ShaderNodeTexCoord')
t.links.new(c.outputs['Generated'], g.inputs[0]); t.links.new(g.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); r.color_ramp.elements[0].color = (.16, .05, .07, 1); r.color_ramp.elements[1].color = (.75, .62, .5, 1); r.color_ramp.elements[1].position = .9; bg.inputs[1].default_value = .38
def area(p, at, size, e, col): a = bpy.data.lights.new('a', 'AREA'); a.size = size; a.energy = e; a.color = col; o = bpy.data.objects.new('a', a); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
area((-9, -11, 9), (0, 0, 4), 2.2, 3000, (1, .84, .62)); area((10, -7, 6), (0, 0, 4), 4, 1300, (1, .70, .45)); area((5, 11, 12), (0, 0, 5), 5, 2200, (.75, .8, 1)); area((0, -3, 4.35), (0, 0, 3), 1.2, 60, (1, .9, .75))
i = bpy.data.lights.new('in', 'POINT'); i.energy = 160; i.color = (1, .9, .74); i.shadow_soft_size = .4; o = bpy.data.objects.new('in', i); S.collection.objects.link(o); o.location = (0, 0, 4.2); o.parent = ob
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', d.type != 'CPU') for d in p.devices]
C = S.cycles; C.device = 'GPU'; C.samples = spp; C.use_adaptive_sampling = True; C.adaptive_threshold = .04; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.denoising_use_gpu = True; C.max_bounces = 6; C.sample_clamp_indirect = 5; C.caustics_reflective = False
S.render.film_transparent = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.resolution_x, S.render.resolution_y = w, h; S.render.use_persistent_data = True
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.lens = 64; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; e, l = Vector((0, -31, 3.0)), Vector((0, 0, 4.95)); co.location = e; co.rotation_euler = (l - e).to_track_quat('-Z', 'Y').to_euler(); os.makedirs(OUT, exist_ok=True)
turn = lambda k: math.radians(a0 + (a1 - a0) * k / max(1, N - 1))
if os.environ.get('FLOW'):                                 # no pictures: how far each point of a grid travels to the next picture and to the one before, as in real.py
    import numpy as np
    from mathutils import Matrix
    nx, ny = map(int, os.environ['FLOW'].split(',')); asp = w / h; fw = (l - e).normalized(); rt = fw.cross(Vector((0, 0, 1))).normalized(); up = rt.cross(fw); f = cam.lens / cam.sensor_height; R = []
    for k in range(N):
        ob.rotation_euler = (0, 0, turn(k)); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); hits = {}
        for j in range(ny):
            for i in range(nx):
                u, v = (i / (nx - 1) - .5) * asp, j / (ny - 1) - .5; hit, p, *_ = S.ray_cast(dg, e, (fw + rt * (u / f) - up * (v / f)).normalized())
                if hit: hits[j, i] = (p.copy(), u, v)
        for o in (k + 1, k - 1):
            g = np.full((ny, nx, 2), np.nan)
            if not 0 <= o < N: R.append(np.zeros((ny, nx, 2))); continue
            m = Matrix.Rotation(turn(o) - turn(k), 3, 'Z')
            for (j, i), (p, u, v) in hits.items(): q = m @ p - e; z = q.dot(fw); g[j, i] = (f * q.dot(rt) / z - u, -f * q.dot(up) / z - v)
            while np.isnan(g).any():                       # empty air follows the nearest part of the chariot
                pad = np.pad(g, ((1, 1), (1, 1), (0, 0)), constant_values=np.nan); near = np.stack([pad[1 + y:1 + y + ny, 1 + x:1 + x + nx] for y in (-1, 0, 1) for x in (-1, 0, 1)]); ok = ~np.isnan(near[..., 0]); c = ok.sum(0)
                g = np.where((np.isnan(g[..., 0]) & (c > 0))[..., None], np.where(ok[..., None], near, 0).sum(0) / np.maximum(c, 1)[..., None], g)
            R.append(g)
    np.save(os.path.join(OUT, 'flow'), np.array(R, np.float32)); print('FRAME flow car', N, 'largest', round(float(np.abs(R).max()), 3), flush=True); N = 0
for k in range(N):
    f = os.path.join(OUT, f'car-{k:03d}.png')
    if (only is not None and k != only) or os.path.exists(f): continue
    ob.rotation_euler = (0, 0, turn(k)); S.render.filepath = f; t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', k, f'{time.time() - t0:.1f}s', flush=True)
