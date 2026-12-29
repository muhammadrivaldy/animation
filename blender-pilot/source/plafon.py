"""Gypsum ceiling of the main-house living room: hollow 40/40 frame, angle hangers up to the trusses, tapered boards,
screws, and the skin that carries joint compound and paint. World space, same planes as plafon-gypsum@1.
Run: blender -b --factory-startup -P plafon.py -- <files dir> <out.blend>"""
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
import surfaces
from bark import step

DIR, BLEND = plant.start()
rng = np.random.default_rng(12)
X0, X1, Z0, WT = -2.35, 2.35, -5.95, 3.0
Y = WT - 0.07  # underside of the boards
BOARD, HOL = 0.009, 0.04
G = Y + BOARD
TRUSS_Z = [-5.82, -4.86, -3.9, -2.94, -1.98, -1.02, -0.22]  # as rangka-atap-baja-ringan
RUN = [X0 + HOL / 2 + 0.001, *(X0 + 0.6 * i for i in range(1, 8)), X1 - HOL / 2 - 0.001]
CROSS = [-HOL / 2 - 0.001, *(-0.6 * i for i in range(1, 10)), Z0 + HOL / 2 + 0.001]

# ---- hollow: a folded sheet closed by a lock seam -------------------------------------------------------------------
h = HOL / 2
tube = S.fold([(0.004, h - 0.001), (h, h - 0.001), (h, -h), (-h, -h), (-h, h - 0.001), (0.0052, h - 0.001)], 0.0013, 0.003)
run, cross, hang, tabs = S.Mesh("rangka-memanjang"), S.Mesh("rangka-melintang"), S.Mesh("gantungan"), S.Mesh("lidah")
zs = np.linspace(Z0 + 0.001, -0.0005, 13)
for i, x in enumerate(RUN):
    run.add(S.sweep(tube, np.stack([np.full(13, x), np.full(13, G + h), zs], 1), (0, 1, 0)), part=i, dirt=0.05, ink=0.0028)
for j, z in enumerate(CROSS):
    for i, (a, b) in enumerate(zip(RUN, RUN[1:])):
        xs = np.linspace(a + h + 0.0008, b - h - 0.0008, 4)
        cross.add(S.sweep(tube, np.stack([xs, np.full(4, G + h - 0.0006), np.full(4, z)], 1), (0, 1, 0)), part=j, dirt=0.05, ink=0.0024)
        for x, s in ((a + h, 1), (b - h, -1)):  # flange tongue lapped under the runner, one screw
            tabs.add(S.box((min(x - s * 0.024, x + s * 0.012), G - 0.0012, z - 0.013), (max(x - s * 0.024, x + s * 0.012), G - 0.0002, z + 0.013), 0.0003), part=j, ink=0.001, at=(x, G, z))
            tabs.add([S.move(q, (x - s * 0.012, G - 0.001, z), S.facing((0, -1, 0))) for q in S.screw(0.0045)], part=j, variant=(1, 0.67), ink=0.0007, at=(x, G, z))
for i, x in enumerate(RUN[1:-1], 1):
    side = -1 if i in (1, 5) else 1  # clear of the truss webs
    for z in TRUSS_Z:
        c = np.array([x + side * (h + 0.0006), 0, z + 0.0014])
        L = [(0, 0), (side * 0.026, 0), (side * 0.026, 0.0014), (side * 0.0014, 0.0014), (side * 0.0014, 0.027), (0, 0.027)]
        top, low = WT + 0.062, G + 0.005
        V, F, UV = S.prism(L if side > 0 else L[::-1], low, top, 0.0002)
        V = np.stack([V[:, 0] + c[0], V[:, 2], V[:, 1] + c[2]], 1)
        at = (c[0], low, c[2])
        hang.add((V, F, UV), part=i, dirt=0.05, ink=0.0014, at=at)
        for y in (WT + 0.02, WT + 0.046):
            hang.add([S.move(q, (c[0] + side * 0.014, y, c[2] + 0.0014), S.facing((0, 0, 1))) for q in S.screw(0.0045)], part=i, variant=(1, 0.67), ink=0.0007, at=at)
        for y in (G + 0.014, G + 0.031):
            hang.add([S.move(q, (c[0] + side * 0.0014, y, c[2] + 0.015), S.facing((side, 0, 0))) for q in S.screw(0.0045)], part=i, variant=(1, 0.67), ink=0.0007, at=at)

# ---- boards 1.2 x 2.4, joints of every other column shifted half a board; front row first ---------------------------
papan, kepala = S.Mesh("papan"), S.Mesh("sekrup-papan")
GAP = 0.0016
for col in range(4):
    x0, x1 = X0 + 1.2 * col, min(X1, X0 + 1.2 * (col + 1))
    ends = [0, -1.2, -3.6, Z0] if col % 2 else [0, -2.4, -4.8, Z0]
    for row in range(3):
        k = row * 4 + col
        z1, z0 = ends[row], ends[row + 1]
        a, b = x0 + (GAP if col else 0.002), x1 - (GAP if col < 3 else 0.002)
        f, g = z1 - (GAP if row else 0), z0 + (GAP if row < 2 else 0.002)
        # section across the board: factory edges are pressed thinner so tape and compound sit flush
        w = b - a
        us = np.array([0, 0.004, 0.02, 0.036, 0.055, 0.2, w / 2, w - 0.2, w - 0.055, w - 0.036, w - 0.02, w - 0.004, w])
        d = np.minimum(us if col else us + 1, (w - us) if col < 3 else w - us + 1)
        under = 0.0017 * (1 - step(0.012, 0.055, d))
        prof = np.concatenate([np.stack([us, under], 1), np.stack([us[::-1], np.full(len(us), BOARD)], 1)])
        n = max(3, int((f - g) / 0.2))
        zz = np.linspace(g, f, n)
        V = np.concatenate([np.stack([a + prof[:, 0], Y + prof[:, 1], np.full(len(prof), z)], 1) for z in zz])
        m = len(prof)
        F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
        UV = [[(V[q, 0], V[q, 2]) for q in t] for t in F]
        papan.add((V, F, UV), part=k, dirt=0.0, ink=0.0022)
        for z, s in ((g, -1), (f, 1)):  # cut ends show the white core
            P = np.stack([a + prof[:, 0], Y + prof[:, 1], np.full(m, z + s * 0.0002)], 1)
            t = m // 2
            quads = [(j, j + 1, m - 2 - j, m - 1 - j) for j in range(t - 1)]
            papan.add((np.concatenate([P, P - [0, 0, s * 0.0004]]), quads + [tuple(i + m for i in q[::-1]) for q in quads], [[(P[q % m, 0], P[q % m, 1]) for q in c] for c in quads + [c[::-1] for c in quads]]), part=k, variant=1, ink=0)
        for i in range(round(1.2 / 0.6) + 1):
            x = x0 + 0.6 * i
            if x > x1 + 0.01:
                x = x1
            x = np.clip(x, a + 0.013, b - 0.013)
            for q in np.arange(0.1, -Z0, 0.2):
                if g + 0.01 < -q < f - 0.01:
                    c = (x + rng.normal(0, 0.0014), Y + (0.0014 if d[2] < 1 and min(x - a, b - x) < 0.02 else 0), -q + rng.normal(0, 0.003))
                    kepala.add(S.move(S.lathe([(0, 0), (0.0036, 0), (0.0041, 0.0007), (0, 0.0009)], 9), c, S.facing((0, -1, 0))), part=k, ink=0.0005)

# ---- compound and paint: one thin skin just under the boards --------------------------------------------------------
lapis = S.Mesh("lapisan")
nx, nz = 24, 30
gx, gz = np.meshgrid(np.linspace(X0, X1, nx), np.linspace(Z0, -0.0002, nz))
V = np.stack([gx.ravel(), np.full(gx.size, Y - 0.0007), gz.ravel()], 1)
F = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1)]
keep, S.right_way_out = S.right_way_out, lambda V, F, UV: (np.asarray(V, float), F, UV)
lapis.add((V, F, [[(V[q, 0], V[q, 2]) for q in t] for t in F]), ink=0)
S.right_way_out = keep

obs = {
    "run": run.build(reach=0.05, rays=10),
    "cross": cross.build(around=(run,), reach=0.05, rays=10),
    "hang": hang.build(reach=0.03, rays=8),
    "tabs": tabs.build(air=np.full(tabs.count, 0.9)),
    "papan": papan.build(air=np.ones(papan.count), sharp=30),
    "kepala": kepala.build(air=np.ones(kepala.count)),
    "lapis": lapis.build(air=np.ones(lapis.count)),
}
n = obs["lapis"].data.polygons[0].normal
print("TREE skin faces", tuple(round(c, 2) for c in n), "(blender axes, want z = -1)")
col, rel = surfaces.zinc(3, (0.6, 0.6))
zinc = S.save(DIR, "galvalum", col)
S.save(DIR, "galvalum-relief", rel)
col, rel = surfaces.gypsum_paper()
kertas = S.save(DIR, "kertas", col)
S.save(DIR, "kertas-relief", rel)
col, rel = surfaces.emulsion()
S.save(DIR, "cat-tembok", col)
S.save(DIR, "cat-tembok-relief", rel)
S.save(DIR, "kompon", surfaces.compound())
plant.export(f"{DIR}/plafon.glb")
print("TREE plafon:", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in bpy.data.objects})
for k, o in obs.items():
    S.look(o, kertas if k in ("papan", "lapis") else zinc, (1.2, 1.2) if k in ("papan", "lapis") else (0.6, 0.6), 0.9 if k in ("papan", "lapis") else 0.35, 0 if k in ("papan", "lapis") else 0.85)
obs["lapis"].hide_set(True)
import viewer
viewer.stage(BLEND, viewer.show, 3, 8)
