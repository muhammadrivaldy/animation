"""Main house, 5 of 5: the optional yard. Soil block, kerb, slabs, and the small things the component scatters.
Run: blender -b --factory-startup -P rumah_halaman.py -- <files dir> <out.blend>"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from rumah import *

DIR, BLEND = plant.start()
rng = np.random.default_rng(61)
xa, xb, za, G = X0 - 2.4, X1 + 3.4, Z0 - 2.2, 0.008
YF = 2.4  # front edge of the plot; the component pushes it back to z = 0 for the cut view
soil, lawn, slab = S.Mesh("tanah"), S.Mesh("rumput-dasar"), S.Mesh("paving")
soil.add(rough(S.box((xa, -0.6, za), (xb, -0.004, YF), 0, 1, (60, 8, 50)), 0.012, rng, 5, (0, 0.0, 1)), ink=0.01)
bump = lambda u, v: 0.004 + 0.006 * np.sin(u * 2.1 + 1) * np.sin(v * 1.7)
lawn.add(sheet("y", bump, 1, (xa, xb), (za, YF), every=0.3), sheet=True, ink=0)
pa, pb = DOOR["z0"] - 0.2, DOOR["z1"] + 0.2
for a, b in (((X1 + 0.6, za + 1.6), (X1 + 0.65, pa)), ((X1 + 0.6, pb), (X1 + 0.65, 0)), ((X0 - 0.65, za + 1.6), (X0 - 0.6, 0))):
    n = max(1, round((b[1] - a[1]) / 0.6))
    for i in range(n):  # kerb stones
        z0, z1 = a[1] + (b[1] - a[1]) * i / n, a[1] + (b[1] - a[1]) * (i + 1) / n
        slab.add(rough(S.box((a[0], -0.03, z0 + 0.003), (b[0], 0.052 + rng.normal(0, 0.002), z1 - (0.003 if i < n - 1 else 0)), 0.007, 2, (1, 1, 5)), 0.003, rng, 12), dirt=0.3, ink=0.005)
n = 10
for i in range(n):
    x0, x1 = X0 - 0.65 + (X1 - X0 + 1.3) * i / n, X0 - 0.65 + (X1 - X0 + 1.3) * (i + 1) / n
    slab.add(rough(S.box((x0 + 0.003, -0.03, Z0 - 0.6), (x1 - 0.003, 0.052 + rng.normal(0, 0.002), Z0 - 0.55), 0.007, 2, (5, 1, 1)), 0.003, rng, 12), dirt=0.3, ink=0.005)
x = X1 + 0.7
while x + 0.5 <= xb:
    V, F, UV = rough(S.box((x, -0.02, pa + 0.05), (x + 0.5, 0.036, pb - 0.05), 0.009, 2, (5, 1, 13)), 0.005, rng, 4)
    a = rng.normal(0, 0.012)
    slab.add((V + [0, 0, 0] + np.stack([np.zeros(len(V)), (V[:, 0] - x) * a, np.zeros(len(V))], 1), F, UV), dirt=np.where(V[:, 1] < 0.02, 0.5, 0.18), ink=0.006)
    x += 0.6
# drip line round the front
slabF, rf = S.Mesh("paving-depan"), np.random.default_rng(62)
zk = T + 0.55
for x0, x1, z0, z1 in [(s, s + 0.05, a, a + zk / 1) for s in (X0 - 0.65, X1 + 0.6) for a in (0.0,)] + [(X0 - 0.65 + (X1 - X0 + 1.3) * i / 10, X0 - 0.65 + (X1 - X0 + 1.3) * (i + 1) / 10, zk, zk + 0.05) for i in range(10)]:
    along = x1 - x0 > 0.1
    slabF.add(rough(S.box((x0 + 0.003 * along, -0.03, z0 + 0.003), (x1 - 0.003 * along, 0.052 + rf.normal(0, 0.002), z1), 0.007, 2, (5, 1, 1) if along else (1, 1, 5)), 0.003, rf, 12), dirt=0.3, ink=0.005)
# gravel: four pebbles; grass: three tufts; one shrub leaf and the shrub's dark heart
small = {}
for i in range(4):
    import bmesh

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    V, F, UV = S.from_bmesh(bm, (0, 0))
    V = V * (1 + 0.24 * plant.lumps(V + i * 9.1, 1.3, 1.3, 1.3)[:, None]) * [1, 0.62, 0.78]
    small[f"kerikil-{i}"] = S.Mesh(f"kerikil-{i}").add((V, F, UV), ink=0.0)
for i in range(3):
    m = S.Mesh(f"rumput-{i}")
    for j in range(9):
        a, l, r = rng.random() * math.tau, rng.uniform(0.6, 1.0), rng.random() * 0.35
        base, d = np.array([math.cos(a * 3) * r, 0, math.sin(a * 3) * r]), np.array([math.cos(a), 0, math.sin(a)])
        s_ = np.array([-d[2], 0, d[0]])
        lean = rng.uniform(0.15, 0.6)
        P = np.array([base + d * lean * k * k * l + [0, l * k * (1 - 0.25 * lean * k), 0] + s_ * w * q for k, w in ((0, 0.05), (0.45, 0.045), (0.8, 0.025), (1, 0.0)) for q in (-1, 1)])
        F = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(3)]
        m.add((P, F, [[(q % 2, P[q][1]) for q in f] for f in F]), variant=rng.random(), dirt=np.repeat([0.75, 0.25, 0, 0], 2), sheet=True, ink=0)
    small[m.name] = m
m = S.Mesh("daun-semak")
P, uv = [], []
for u, w in ((0, 0.02), (0.25, 0.2), (0.55, 0.24), (0.82, 0.14), (1, 0.0)):
    for t in (-1, 0, 1):
        P.append((t * w, abs(t) * w * 0.35 - 0.16 * u * u, u))
        uv.append((0.02 + 0.96 * u, 0.5 + 0.47 * t))
F = [(i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j) for i in range(4) for j in range(2)]
m.add((np.array(P, float), F, [[uv[i] for i in f] for f in F]), sheet=True, ink=0)
small[m.name] = m
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
V, F, UV = S.from_bmesh(bm, (0, 0))
small["semak"] = S.Mesh("semak").add((V, F, UV), ink=0)
obs = {"tanah": soil.build(reach=0.05, rays=8), "lawn": lawn.build(air=np.ones(lawn.count)), "slab": slab.build(reach=0.06, rays=10, sharp=50), "slab-depan": slabF.build(reach=0.06, rays=10, sharp=50)}
for k, m in small.items():
    obs[k] = m.build(air=np.ones(m.count), sharp=70)
plant.export(f"{DIR}/halaman.glb")
report(obs)
for k, o in obs.items():
    name = "tanah" if k in ("tanah", "lawn", "semak") else "daun" if k == "daun-semak" else "beton"
    S.look(o, bpy.data.images.load(f"{DIR}/{name}.jpg", check_existing=True), (1, 1), 0.8, 0, (0.4, 0.8, 0.3) if "rumput" in o.name else (1, 1, 1))
for i, k in enumerate(small):
    obs[k].location = (i * 0.3 - 1.5, 1.2, 0.3)
    obs[k].scale = (0.1,) * 3
import viewer

viewer.stage(BLEND, viewer.show, 1.0, 15)
