"""Cakar ayam footing: tied rebar cage, stek and sengkang, tahu beton, lantai kerja and the concrete.
Same places and sizes as cakar-ayam-rebar-cage@1. Run: blender -b --factory-startup -P cakar_ayam.py -- <files dir> <out.blend>"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
import surfaces
from skeleton import unit

DIR, BLEND = plant.start()
R, RS, H = 0.008, 0.0045, 0.13
XS = [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375]
STEK_TOP, LK = 2.242, -(0.05 + R)
PLATE, PED = LK + 0.25, 1.042
rng = np.random.default_rng(5)
EVERY = 0.035


def bar(points, r, radius, sway=0.0012, part=0.0):
    """A cut length of bar with slightly uneven bends; the ends show the cut."""
    path = S.bend(points, radius, 6, EVERY)
    n = len(path)
    wob = np.stack([np.interp(np.arange(n), np.linspace(0, n - 1, 5), rng.normal(0, sway, 5)) for _ in range(3)], 1)
    wob[0] = wob[-1] = 0
    return S.tube(path + wob, r, 12, shift=(rng.random() * 3, 0))


def tie(at, a, b, r, big):
    """Kawat bendrat: a loop across the crossing of bars along a and b, twisted into a short pigtail."""
    a, b = unit(np.array(a, float)), unit(np.array(b, float))
    n = np.cross(a, b)
    if n[1] < 0 or (abs(n[1]) < 0.1 and n[2] < 0):
        n = -n
    d1, wide, tall = unit(a + b * rng.choice([-1, 1])), big * 1.3, big * 1.62 + 0.0012  # hugs both bars
    w = 0.0011
    out = []
    for s in (-0.0016, 0.0016):  # two strands side by side
        side = np.cross(n, d1) * s
        loop = [at + side + d1 * wide * math.cos(t) + n * (tall * math.sin(t)) for t in np.linspace(-0.4, math.pi + 0.4, 12)]
        out.append(S.tube(loop, w, 5))
        loop = [at + side + d1 * wide * math.cos(t) + n * (tall * math.sin(t)) for t in np.linspace(math.pi + 0.3, math.tau - 0.3, 8)]
        out.append(S.tube(loop, w, 5))
    # pigtail, bent over
    way = unit(d1 * rng.uniform(-0.5, 0.5) + np.cross(n, d1) * rng.uniform(0.3, 1) * rng.choice([-1, 1]) + n * rng.uniform(0.2, 0.6))
    foot = at + n * tall
    tail = [foot, foot + n * 0.005, foot + n * 0.006 + way * 0.008, foot + n * 0.003 + way * rng.uniform(0.014, 0.021)]
    out.append(S.tube(S.bend(tail, 0.004, 4), w * 1.55, 5))
    return out


def ties(mesh, spots, dirt=0.1):
    for at, a, b, r in spots:
        mesh.add(tie(np.array(at, float), a, b, 0.001, r), variant=1, dirt=dirt, ink=0.0004)


# ---- mat ---------------------------------------------------------------------------------------------------------
mat, e = S.Mesh("anyaman"), 0.4
dusty = lambda piece, k=0.35: (piece, dict(dirt=k * np.clip(1 - (piece[0][:, 1] + R) / 0.09, 0, 1) * rng.uniform(0.5, 1), ink=0.0028))
jit = lambda k=0.004: rng.normal(0, k)
for z in XS:
    p, o = dusty(bar([(-e, H - 2 * R + jit(), z), (-e, 0, z), (e, 0, z), (e, H - 2 * R + jit(), z)], R, 0.03))
    mat.add(p, **o)
for x in XS:
    p, o = dusty(bar([(x, H + jit(), -e + 0.02), (x, 2 * R, -e + 0.02), (x, 2 * R, e - 0.02), (x, H + jit(), e - 0.02)], R, 0.03))
    mat.add(p, **o)
for z in XS:
    z += 0.018
    mat.add(bar([(-e + 0.03, 2 * R + jit(), z), (-e + 0.03, H, z), (e - 0.03, H, z), (e - 0.03, 2 * R + jit(), z)], R, 0.03), ink=0.0028)
for x in XS:
    x += 0.018
    mat.add(bar([(x, 4 * R + jit(), -e + 0.05), (x, H + 2 * R, -e + 0.05), (x, H + 2 * R, e - 0.05), (x, 4 * R + jit(), e - 0.05)], R, 0.03), ink=0.0028)
X, Z = (1, 0, 0), (0, 0, 1)
ties(mat, [((x, R, z), X, Z, R * 1.25) for x in XS for z in XS if (XS.index(x) + XS.index(z)) % 2 == 0 or abs(x) > 0.3 or abs(z) > 0.3], 0.3)
ties(mat, [((x + 0.018, H + R, z + 0.018), X, Z, R * 1.25) for x in XS for z in XS if (XS.index(x) + XS.index(z)) % 2 == 1 or abs(x) > 0.3 or abs(z) > 0.3])

# ---- stek + sengkang ---------------------------------------------------------------------------------------------
stek = S.Mesh("stek")
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * 0.055, sz * 0.055
        stek.add(bar([(x + sx * 0.18, 2 * R, z), (x, 2 * R, z), (x, STEK_TOP + jit(0.006), z)], R, 0.04, 0.0016), ink=0.0028)
ties(stek, [((sx * 0.055, 3 * R, sz * 0.055 + sz * 0.02), X, Z, R * 1.3) for sx in (-1, 1) for sz in (-1, 1)])


def hoop(y, turn):
    """Sengkang Ø8 with two 135 degree hooks into the core, slightly out of level."""
    h = 0.055 + R + RS
    c = [np.array(q, float) for q in ((h, h), (-h, h), (-h, -h), (h, -h))]
    c = c[turn:] + c[:turn]
    into = unit(c[2] - c[0])
    lift = 0.0045
    pts2 = [c[0] + into * 0.052 + unit(c[1] - c[0]) * 0.004, c[0] + into * 0.004, c[0] * 1.0, c[1], c[2], c[3], c[0] * 1.0, c[0] + into * 0.004, c[0] + into * 0.052 + unit(c[3] - c[0]) * 0.004]
    n = len(pts2)
    a, b = jit(0.012), jit(0.012)
    pts = [(p[0], y + lift * (2 * i / (n - 1) - 1) + p[0] * a + p[1] * b, p[1]) for i, p in enumerate(pts2)]
    # corners c0 twice: hook, round the core, hook
    path = S.bend([pts[0], pts[2], pts[3], pts[4], pts[5], pts[6], pts[8]], 0.012, 6, 0.03)
    return S.tube(path, RS, 8, shift=(rng.random() * 3, 0))


for name, ys in (("sengkang-bawah", (0.292, 0.492, 0.692, 0.892)), ("sengkang-atas", (1.092, 1.292, 1.492, 1.692, 1.892, 2.092))):
    hoops = S.Mesh(name)
    for i, y in enumerate(ys):
        hoops.add(hoop(y, i % 4), variant=0.5, ink=0.0016)
        for j, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            hoops.add(tie(np.array((sx * 0.0615, y, sz * 0.0615)), (sx, 0, sz) if False else (0, 1, 0), (sz, 0, -sx), 0.001, R * 1.3), variant=1, ink=0.0004)
    globals()[name.replace("-", "_")] = hoops

# ---- rust flakes: curled scales that lift off the lower bars -----------------------------------------------------
flakes = S.Mesh("serpih")
for i in range(90):
    along = rng.random() < 0.5
    lay = rng.random() < 0.55
    at = np.array([-0.38 + rng.random() * 0.76, R * 0.9, XS[rng.integers(6)]] if along else [XS[rng.integers(6)], 3 * R - 0.001, -0.36 + rng.random() * 0.72])
    if lay:  # fallen on the lantai kerja below
        at = np.array([rng.uniform(-0.46, 0.46), LK + 0.002, rng.uniform(-0.46, 0.46)])
    k, m = 0.005 + 0.009 * rng.random(), 7
    a = np.sort(rng.random(m) * math.tau)
    rim = np.stack([np.cos(a) * k * rng.uniform(0.6, 1, m), k * 0.18 * np.sin(a * 2), np.sin(a) * k * rng.uniform(0.6, 1, m)], 1)
    V = np.concatenate([rim, rim * [0.9, 1, 0.9] + [0, 0.0011, 0]])
    F = [tuple(range(m))[::-1], tuple(range(m, 2 * m))] + [(j, (j + 1) % m, m + (j + 1) % m, m + j) for j in range(m)]
    tilt = S.facing(unit(np.array([rng.normal(0, 0.35), 1, rng.normal(0, 0.35)])))
    flakes.add(S.move((V, F, S.unwrap(V, F)), at, tilt), part=rng.random(), ink=0.0006, at=at)

# ---- lantai kerja + tahu beton -----------------------------------------------------------------------------------
base = S.Mesh("lantai-kerja")
V, F, UV = S.box((-0.65, LK - 0.1, -0.65), (0.65, LK, 0.65), 0.006, 1, (26, 3, 26), shift=(0.4, 0.7))
n = plant.lumps(V, 5, 5, 5) * 0.6 + plant.lumps(V, 17, 17, 17, shift=3) * 0.4
rim = np.maximum(np.abs(V[:, 0]), np.abs(V[:, 2])) > 0.64
V = V.copy()
V[:, [0, 2]] -= np.sign(V[:, [0, 2]]) * (np.abs(V[:, [0, 2]]) > 0.64) * (0.006 + 0.011 * np.abs(n))[:, None]
V[:, 1] -= (V[:, 1] > LK - 0.004) * (0.0014 + 0.0022 * n + rim * 0.004)
under = np.clip(1 - np.maximum(np.abs(V[:, 0]), np.abs(V[:, 2])) / 0.6, 0, 1)
base.add((V, F, UV), dirt=np.clip(0.55 * (LK - V[:, 1]) / 0.1 + rim * 0.35 + 0.25 * np.clip(n, 0, 1), 0, 0.9), ink=0.006)

tahu = S.Mesh("tahu-beton")
for x, z in ((-0.27, -0.27), (0.27, -0.27), (-0.27, 0.27), (0.27, 0.27), (0, 0)):
    V, F, UV = S.box((-0.027, 0, -0.027), (0.027, 0.0495, 0.027), 0.0035, 2, (3, 2, 3))
    V = V * (1 - 0.07 * V[:, 1:2] / 0.05 * [1, 0, 1]) + plant.lumps(V, 60, 60, 60, shift=x * 9)[:, None] * 0.0016 * [1, 0.4, 1]
    V[:, 1] = np.clip(V[:, 1], 0, 0.0497)
    tahu.add(S.move((V, F, UV), (x, LK, z), S.spin(rng.uniform(-0.5, 0.5))), dirt=np.clip(0.4 - V[:, 1] * 12, 0, 1), ink=0.002)
    for s in (-1, 1):  # the wire cast into the block, wound up round the bar
        p = [(x + s * 0.007, LK + 0.044, z), (x + s * 0.012, LK + 0.056, z + 0.003), (x + s * 0.011, LK + 0.068, z - 0.002), (x - s * 0.004, LK + 0.0745, z), (x - s * 0.016, LK + 0.081, z + s * 0.012)]
        tahu.add(S.tube(S.bend(p, 0.004, 3), 0.0011, 5), variant=1, ink=0.0004)


# ---- concrete ----------------------------------------------------------------------------------------------------
def cast(name, half, y0, y1, cuts, seed):
    """Block with worn edges. aPart 1 = top face, which rides on the rising concrete."""
    V, F, UV = S.box((-half, y0, -half), (half, y1, half), 0.005, 2, cuts, shift=(seed, 0))
    n = plant.lumps(V, 7, 7, 7, shift=seed) * 0.55 + plant.lumps(V, 26, 26, 26, shift=seed + 4) * 0.45
    top = V[:, 1] > y1 - 0.0052
    inner = np.maximum(np.abs(V[:, 0]), np.abs(V[:, 2])) < half - 0.006
    V = V.copy()
    V[:, 1] += (top & inner) * n * 0.0035
    V[:, [0, 2]] *= 1 + (~top)[:, None] * n[:, None] * 0.0012 / half
    m = S.Mesh(name)
    m.add((V, F, UV), part=top.astype(float), variant=n * 0.5 + 0.5, dirt=np.clip(0.35 - (V[:, 1] - y0) * 5, 0, 1), ink=0.005)
    return m


telapak = cast("telapak", 0.45, LK, PLATE, (30, 10, 30), 0.3)
pedestal = cast("pedestal", 0.1, PLATE, PED, (8, 34, 8), 0.8)

obs = {}
cage = (stek, sengkang_bawah, base)
obs["mat"] = mat.build(around=(base, stek), reach=0.09, rays=10)
obs["stek"] = stek.build(around=(mat, base), reach=0.09, rays=10)
obs["hb"] = sengkang_bawah.build(around=(stek,), reach=0.05, rays=10)
obs["ha"] = sengkang_atas.build(around=(stek,), reach=0.05, rays=10)
obs["fl"] = flakes.build(air=np.full(flakes.count, 0.9))
obs["base"] = base.build(around=(mat, tahu), reach=0.14, rays=24)
obs["tahu"] = tahu.build(around=(base, mat), reach=0.06)
obs["tel"] = telapak.build(around=(base,), reach=0.1)
obs["ped"] = pedestal.build(around=(telapak,), reach=0.12)

pics = {}
col, rel = surfaces.concrete(4, (1.0, 1.0), base=(172, 167, 157))
pics["beton"], _ = S.save(DIR, "beton", col), S.save(DIR, "beton-relief", rel)
col, rel = surfaces.concrete(14, (1.0, 1.0), boards=6, base=(172, 169, 162))
pics["cor"], _ = S.save(DIR, "cor", col), S.save(DIR, "cor-relief", rel)
pics["besi"] = S.save(DIR, "besi", surfaces.mill_steel())
col, rel = surfaces.rust()
pics["karat"] = S.save(DIR, "karat", col)
S.save(DIR, "ulir", surfaces.rebar((0.096, 2 * math.pi * R), 12, R))
plant.export(f"{DIR}/cakar-ayam.glb")
print("TREE cakar ayam:", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in bpy.data.objects})
for k, o in obs.items():
    pic, tile = ("beton", (1, 1)) if k in ("base", "tahu") else ("cor", (1, 1)) if k in ("tel", "ped") else ("karat", (0.3, 0.3)) if k == "fl" else ("besi", (0.4, 0.4))
    S.look(o, pics[pic], tile, 0.9 if k in ("base", "tahu", "tel", "ped") else 0.55, 0.0 if k in ("base", "tahu", "tel", "ped", "fl") else 0.5)
obs["tel"].hide_set(True), obs["ped"].hide_set(True)
import viewer
viewer.stage(BLEND, viewer.show, 0.9, 4)
