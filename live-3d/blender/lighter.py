"""Makes the phone copy of the temple and chariot from what export.py kept (cache-*.npz): fewer triangles, same light.
Blender -b --python lighter.py -- ../public/live"""
import bpy, sys, os, re, subprocess
import numpy as np
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1]); HERE = os.path.dirname(os.path.abspath(__file__)); S = bpy.context.scene; T0 = 0; import time; T0 = time.time()
src = open(os.path.join(HERE, 'export.py')).read(); exec(src[src.index('AREAS = ['):src.index('def prune(')] + src[src.index('def build(name'):src.index("save('temple', parts(")].replace('position_quantization=16', 'position_quantization=14').replace('normal_quantization=9', 'normal_quantization=7').replace('texcoord_quantization=8', 'texcoord_quantization=6').replace('color_quantization=8', 'color_quantization=6'))
NODE = os.environ.get('NODE', os.path.expanduser('~/.local/node/bin/node'))
def fewer(I, P, N, share, err):
    d = os.path.join(HERE, 'cache-'); I.astype(np.uint32).tofile(d + 'i.bin'); P.astype(np.float32).tofile(d + 'p.bin'); N.astype(np.float32).tofile(d + 'n.bin')
    subprocess.run([NODE, os.path.join(HERE, 'fewer.mjs'), d, str(share), str(err)], check=True); r = np.fromfile(d + 'o.bin', np.uint32).reshape(-1, 3).astype(np.int64); [os.remove(d + k + '.bin') for k in 'ipno']; return r
def flowers(d, I):                                         # every second flower, a little larger
    lab = np.arange(len(d['P']))
    for _ in range(12): m = lab[I].min(1); np.minimum.at(lab, I.ravel(), np.repeat(m, 3))
    u, c = np.unique(lab[I[:, 0]], return_inverse=True); keep = c % 2 == 0; I = I[keep]; c = c[keep]; mid = np.zeros((len(u), 3)); cnt = np.bincount(c, minlength=len(u)); [np.add.at(mid[:, q], c, d['P'][I].mean(1)[:, q]) for q in range(3)]; mid /= np.maximum(cnt, 1)[:, None]
    pts, first = np.unique(I.ravel(), return_index=True); d['P'][pts] = mid[np.repeat(c, 3)[first]] + (d['P'][pts] - mid[np.repeat(c, 3)[first]]) * 1.34; print('FLOWERS', len(u), '->', len(np.unique(c))); return I
for name, areas, share, err in (('temple', AREAS, .28, .030), ('chariot', None, .42, .006)):
    for o in list(S.collection.objects): bpy.data.objects.remove(o)
    d = {k: v for k, v in np.load(os.path.join(HERE, 'cache-%s.npz' % name), allow_pickle=True).items()}; I = d['I']; z = -d['P'][I][:, :, 1].mean(1); K = d['K'][I[:, 0]]; obs = []
    for a, lo, hi in (areas or [(None, -1e9, 1e9)]):
        new = []
        for k in range(len(d['names'])):
            J = I[(z >= lo) & (z < hi) & (K == k)]
            if len(J) and 'flower' in d['names'][k]: new.append(flowers(d, J))
            elif len(J): new.append(fewer(J, d['P'], d['N'], share, err) if len(J) > 3000 else J)
        obs.append(build(name + '-' + a if a else name, dict(P=d['P'], N=d['N'], C=d['C'], K=d['K'], names=list(d['names'])), d['Q'], np.concatenate(new)))
    save(name + '-phone', obs)
