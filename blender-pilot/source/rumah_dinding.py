"""Main house, 1 of 5: slab, cut brick walls, plaster, ceramic floor, stone plinth, step, luifel, the correct
structure (sloof, kolom, ring balok) and the cracks.
Run: blender -b --factory-startup -P rumah_dinding.py -- <files dir> <out.blend>"""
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
rng = np.random.default_rng(21)
B = SLAB  # the walls stand on the slab
WTOP = WIN_R["y1"] + BOV
# colours of the painted plaster, and of the grey mixes: position in the look's palette
OUT, IN, SAGE, TRIM = 0.0, 0.25, 0.5, 0.75
CONCRETE, MORTAR, SKIM, GROUT = 0.0, 0.25, 0.5, 0.75

cat, grey, cor, bata = S.Mesh("cat"), S.Mesh("beton"), S.Mesh("cor"), S.Mesh("bata")
tiles, stones = S.Mesh("keramik"), S.Mesh("batu")
near = S.Mesh("near")  # only casts shade

# ---- plaster ---------------------------------------------------------------------------------------------------------
door = (DOOR["z0"], B - 1, DOOR["z1"], DOOR["y1"])
win_r = (WIN_R["z0"], WIN_R["y0"], WIN_R["z1"], WTOP)
win_b = (WIN_B["x0"], WIN_B["y0"], WIN_B["x1"], WTOP)
K = dict(sheet=True, ink=0.012)
cat.add(sheet("x", X1, 1, (Z0, T), (B, WT), [door, win_r]), variant=OUT, **K)
cat.add(sheet("x", X0, -1, (Z0, T), (B, WT)), variant=OUT, **K)
cat.add(sheet("z", Z0, -1, (X0, X1), (B, WT), [win_b]), variant=OUT, **K)
cat.add(sheet("x", X1 - T, -1, (Z0 + T, 0), (B, WT), [door, win_r]), variant=IN, **K)
cat.add(sheet("x", X0 + T, 1, (Z0 + T, 0), (B, WT)), variant=IN, **K)
cat.add(sheet("z", Z0 + T, 1, (X0 + T, X1 - T), (B, WT), [win_b]), variant=IN, **K)
cat.add(sheet("z", Z0 + T + 0.0025, 1, (X0 + T, WIN_B["x0"] - 0.12), (FL + 0.08, WT - 0.13)), variant=SAGE, sheet=True, ink=0)
# reveals of the openings
for h in (door, win_r):
    lo = max(h[1], B)
    for z, o in ((h[0], 1), (h[2], -1)):
        cat.add(sheet("z", z, o, (X1 - T, X1), (lo, h[3]), every=0.075), variant=OUT, sheet=True, ink=0.004)
    cat.add(sheet("y", h[3], -1, (X1 - T, X1), (h[0], h[2]), every=0.075), variant=OUT, sheet=True, ink=0.004)
cat.add(sheet("y", win_r[1], 1, (X1 - T, X1), (win_r[0], win_r[2]), every=0.075), variant=OUT, sheet=True, ink=0.004)
for x, o in ((win_b[0], 1), (win_b[2], -1)):
    cat.add(sheet("x", x, o, (Z0, Z0 + T), (win_b[1], win_b[3]), every=0.075), variant=OUT, sheet=True, ink=0.004)
for y, o in ((win_b[1], 1), (win_b[3], -1)):
    cat.add(sheet("y", y, o, (win_b[0], win_b[2]), (Z0, Z0 + T), every=0.075), variant=OUT, sheet=True, ink=0.004)


def gable(z, out, variant):
    rows, cols = 14, 32
    t = np.linspace(0, 0.996, rows + 1)
    P = np.array([[(X0 + (X1 - X0) * j / cols) * (1 - k), WT + (yc(0) - WT) * k, z] for k in t for j in range(cols + 1)])
    # the sides follow the roof line, which starts above the wall's outer edge
    q = np.arange(len(P)).reshape(rows + 1, cols + 1)
    F = [(q[i, j], q[i, j + 1], q[i + 1, j + 1], q[i + 1, j]) for i in range(rows) for j in range(cols)]
    F = [tuple(int(x) for x in (f if out > 0 else f[::-1])) for f in F]
    return P, F, S.unwrap(P, F, (0, 0))


cat.add(gable(Z0, -1, OUT), variant=OUT, **K)
cat.add(gable(Z0 + T, 1, IN), variant=IN, **K)
for s in (-1, 1):  # sloping top of the gable
    a, b = np.array([s * X1, WT + 0.001, 0]), np.array([0, yc(0), 0])
    P = np.array([(*(a + (b - a) * k)[:2], z) for k in np.linspace(0, 1, 13) for z in (Z0, Z0 + T)])
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(12)]
    if np.cross(P[1] - P[0], P[2] - P[0])[1] < 0:
        F = [f[::-1] for f in F]
    grey.add((P, F, S.unwrap(P, F, (0, 0))), variant=MORTAR, sheet=True, ink=0.004)
# bare tops of the walls, seen when the roof is off
for x, z in (((X0, X0 + T), (Z0, 0)), ((X1 - T, X1), (Z0, 0)), ((X0 + T, X1 - T), (Z0, Z0 + T))):
    grey.add(sheet("y", WT, 1, x, z, every=0.075), variant=MORTAR, sheet=True, ink=0.004, dirt=0.15)

# ---- the cut: bricks laid in mortar between two skins of plaster --------------------------------------------------------
COURSES = 44
pitch = (WT - B) / COURSES
for xa in (X0, X1 - T):
    grey.add(rough(S.box((xa + 0.0125, B, -0.05), (xa + T - 0.0125, WT - 0.001, -0.0045), 0, 1, (4, 90, 1)), 0.0016, rng, 40, (0, 0, 1)), variant=MORTAR, ink=0)
    for lo, hi, tint, thick in ((xa + 0.0006, xa + 0.0026, SKIM, 0.0), (xa + T - 0.0026, xa + T - 0.0006, SKIM, 0.0)):
        grey.add(S.box((lo, B, -0.03), (hi, WT - 0.001, 0.0), 0, 1, (1, 12, 1)), variant=tint, part=2, ink=0.003)  # part 2: only there in the cut
    for lo, hi in ((xa + 0.0026, xa + 0.0155), (xa + T - 0.0155, xa + T - 0.0026)):
        p = rough(S.box((lo, B, -0.03), (hi, WT - 0.001, -0.0004), 0, 1, (1, 80, 1)), 0.0014, rng, 30, (0.4, 0, 0.6))
        grey.add(p, variant=MORTAR, ink=0)
    for i in range(COURSES):
        w, h = 0.1125 + rng.normal(0, 0.0022), 0.0515 + rng.normal(0, 0.0012)
        c = np.array([xa + T / 2 + rng.normal(0, 0.0014), B + pitch * (i + 0.5) + rng.normal(0, 0.0007)])
        front = -0.0004 - abs(rng.normal(0, 0.0012))
        V, F, UV = S.box((-w / 2, -h / 2, -0.04), (w / 2, h / 2, 0), 0.0042, 2, (5, 3, 1))
        a = rng.normal(0, 0.008)
        V[:, :2] = V[:, :2] @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
        V, F, UV = rough((V, F, UV), 0.0022, rng, 34)
        bata.add((V + [*c, front], F, UV), variant=rng.random(), ink=0.0012)

# ---- slab and floor -----------------------------------------------------------------------------------------------------
SCREED = 0.024
cor.add(rough(S.box((X0, 0, -0.05), (X1, SLAB - SCREED, 0), 0, 1, (70, 2, 1)), 0.002, rng, 14, (0, 0.6, 0.4)), ink=0.005)
grey.add(rough(S.box((X0, SLAB - SCREED, -0.05), (X1, SLAB, -0.0012), 0, 1, (90, 1, 1)), 0.0022, rng, 22, (0, 0.5, 0.4)), variant=MORTAR, ink=0)
grey.add(S.box((X0, 0, Z0), (X1, SLAB - 0.001, -0.05), 0, 1, (8, 1, 10)), variant=CONCRETE, ink=0)
grey.add(sheet("y", FL - 0.0022, 1, (X0 + T, X1 - T), (Z0 + T, 0), every=0.2), variant=GROUT, sheet=True, ink=0)
GAP = 0.0028
P40 = 0.4


def paved(x, z, y, thick, variant=0.0, lip=0.0, ink=0.0):
    """40 x 40 tiles on the house's own grid, each from its own place in the picture and a hair out of level."""
    xs = [x[0], *[k * P40 for k in range(-20, 20) if x[0] + 0.01 < k * P40 < x[1] - 0.01], x[1]]
    zs = [z[0], *[k * P40 for k in range(-20, 1) if z[0] + 0.01 < k * P40 < z[1] - 0.01], z[1]]
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            V, F, UV = S.box((a + GAP / 2, y - thick, c + GAP / 2), (b - GAP / 2, y, d - (GAP / 2 if d < -1e-6 else 0)), 0.0012, 1, (3, 1, 3))
            V = V + [0, rng.normal(0, 0.0003), 0]
            tiles.add((V, F, UV), variant=variant + rng.random() * 0.2, ink=ink)


paved((X0 + T, X1 - T), (Z0 + T, 0), FL, 0.0095)
grey.add(S.box((X0 + T, SLAB, -0.03), (X1 - T, FL - 0.0095, -0.0008)), variant=MORTAR, ink=0)
for axis, at, out, lo, hi in (("z", Z0 + T, 1, X0 + T, X1 - T), ("x", X0 + T, 1, Z0 + T, 0), ("x", X1 - T, -1, Z0 + T, DOOR["z0"]), ("x", X1 - T, -1, DOOR["z1"], 0)):
    cuts = [lo, *[k * P40 for k in range(-20, 20) if lo + 0.01 < k * P40 < hi - 0.01], hi]
    for a, b in zip(cuts, cuts[1:]):  # skirting
        u = (a + GAP / 2, b - (GAP / 2 if b < -1e-6 or axis == "z" else 0))
        d = sorted((at, at + out * 0.009))
        box = ((u[0], FL, d[0]), (u[1], FL + 0.08, d[1])) if axis == "z" else ((d[0], FL, u[0]), (d[1], FL + 0.08, u[1]))
        tiles.add(S.box(*box, 0.002, 2, (3, 1, 1) if axis == "z" else (1, 1, 3)), variant=0.25 + rng.random() * 0.1, ink=0.003)

# ---- step, luifel, sills ------------------------------------------------------------------------------------------------
sz = (DOOR["z0"] - 0.22, DOOR["z1"] + 0.22)
grey.add(rough(S.box((X1 + 0.022, 0, sz[0]), (X1 + 0.6, FL - 0.03, sz[1]), 0.004, 1, (4, 2, 10)), 0.002, rng, 7), variant=CONCRETE, dirt=0.25, ink=0.006)
grey.add(S.box((X1 + 0.022, FL - 0.03, sz[0] + 0.004), (X1 + 0.606, FL - 0.0095, sz[1] - 0.004)), variant=GROUT, ink=0)
for i in range(4):
    a, b = sz[0] - 0.01 + i * 0.365, sz[0] - 0.01 + (i + 1) * 0.365
    for x in ((X1 + 0.022, X1 + 0.225), (X1 + 0.225, X1 + 0.62)):
        tiles.add(S.box((x[0] + 0.0014, FL - 0.03, a + 0.0014), (x[1] - 0.0014, FL - 0.008, b - 0.0014), 0.003, 2, (2, 1, 2)), variant=rng.random() * 0.2, dirt=0.12, ink=0.004)

L = (-5.15, -1.15)
profile = [(0, 0.08), (0, 0.0), (0.462, 0.0), (0.47, -0.034), (0.476, -0.04), (0.496, -0.04), (0.5, -0.036), (0.5, 0.066), (0.49, 0.072)]
path = np.stack([np.zeros(17), np.zeros(17), np.linspace(L[0], L[1], 17)], 1)
V, F, UV = S.sweep([(x, y) for x, y in profile], path, (0, 1, 0), shift=(0, 0))
V[:, 0] = np.abs(V[:, 0])
cat.add((V + [X1, 2.62, 0], F, UV), variant=TRIM, dirt=np.where(V[:, 1] > 0.05, 0.35, 0.08), ink=0.007)


def sill(run, lo, hi, at, out, axis, cat=cat, tiles=tiles):
    """Concrete sill with a fall and a drip nose, outside; pale stone inside."""
    prof = [(-0.02, -0.045), (0.041, -0.049), (0.047, -0.053), (0.055, -0.05), (0.055, -0.013), (0.05, -0.006), (-0.02, 0.004)]
    pts = np.linspace(lo - 0.05, hi + 0.05, 9)
    V, F, UV = S.sweep(prof, np.stack([np.zeros(9), np.zeros(9), pts], 1), (0, 1, 0), shift=(0, 0))
    d = V[:, 0] * (1 if V[:, 0].max() > 0.04 else -1)
    inner = S.box((-T - 0.03, -0.025, lo - 0.03), (-0.115, 0.004, hi + 0.03), 0.003, 2, (1, 1, 5))[0:3]
    for (P, G, W), mesh, kw in (((np.stack([d, V[:, 1], V[:, 2]], 1), F, UV), cat, dict(variant=TRIM, dirt=0.2, ink=0.005)), (inner, tiles, dict(variant=0.5, ink=0.003))):
        Q = np.stack([at + out * P[:, 0], P[:, 1] + run, P[:, 2]], 1) if axis == "x" else np.stack([P[:, 2], P[:, 1] + run, at + out * P[:, 0]], 1)
        mesh.add((Q, G, W), **kw)


sill(WIN_R["y0"], WIN_R["z0"], WIN_R["z1"], X1, 1, "x")
sill(WIN_B["y0"], WIN_B["x0"], WIN_B["x1"], Z0, -1, "z")
tiles.add(S.box((X1 - T, FL - 0.02, DOOR["z0"] + 0.055), (X1, FL + 0.004, DOOR["z1"] - 0.055), 0.003, 2, (1, 1, 4)), variant=0.5, ink=0.003)

# ---- plinth: split stone in courses ----------------------------------------------------------------------------------------
def plinth(axis, at, out, lo, hi, stones=stones, grey=grey, rng=rng):
    """`_part` = 1: a stone wholly in front of the section plane."""
    hs = [0.095, 0.075, 0.11, 0.08, 0.1, 0.09]
    y = 0.0
    face = lambda u, v, d: np.stack([at + out * d, v, u], 1) if axis == "x" else np.stack([u, v, at + out * d], 1)
    grey.add(sheet(axis, at + out * 0.0055, out, (lo, hi), (0, PLINTH), every=0.25), variant=MORTAR, dirt=0.35, sheet=True, ink=0)
    while y < PLINTH - 0.02:
        h = min(PLINTH - y, rng.choice(hs))
        if PLINTH - y - h < 0.05:
            h = PLINTH - y
        u = lo - rng.random() * 0.2
        while u < hi - 0.004:
            w = rng.uniform(0.13, 0.4)
            a, b = max(u, lo), min(u + w, hi)
            if hi - b < 0.05:
                b, w = hi, hi - u
            u += w
            if b - a < 0.03:
                continue
            g = 0.0035
            deep = rng.uniform(0.014, 0.025)
            edge = b > hi - 1e-6
            V, F, UV = S.box((a + g, y + g, 0), (b - (0 if edge else g), y + h - g, deep), 0.005, 1, (max(2, round((b - a) / 0.07)), 2, 1))
            V, F, UV = rough((V, F, UV), 0.0045, rng, 16)
            s = rng.random(2) * 0.6
            UV = [[(p[0] + s[0], p[1] + s[1]) for p in q] for q in S.unwrap(V, F, (0, 0))]
            stones.add((face(V[:, 0], V[:, 1], V[:, 2]), F, UV), variant=rng.random(), dirt=np.clip(0.55 - V[:, 1] * 2.2, 0.0, 0.55), part=float(axis == "x" and a > -0.004), ink=0.004)
        y += h


O = 0.022
plinth("x", X1, 1, Z0 - O, DOOR["z0"])
plinth("x", X1, 1, DOOR["z1"], T + O)
plinth("x", X0, -1, Z0 - O, T + O)
plinth("z", Z0, -1, X0, X1)
cap = [(0, 0), (0.03, 0.002), (0.034, 0.006), (0.034, 0.016), (0.0, 0.03)]
catF = S.Mesh("cat-depan")
for axis, at, out, lo, hi in (("x", X1, 1, Z0 - 0.03, DOOR["z0"]), ("x", X1, 1, DOOR["z1"], T + 0.03), ("x", X0, -1, Z0 - 0.03, T + 0.03), ("z", Z0, -1, X0 - 0.03, X1 + 0.03), ("z", T, 1, X0 - 0.03, X1 + 0.03)):
    n = max(3, round((hi - lo) / 0.25))
    V, F, UV = S.sweep(cap, np.stack([np.zeros(n), np.zeros(n), np.linspace(lo, hi, n)], 1), (0, 1, 0), shift=(0, 0))
    d = np.abs(V[:, 0])
    Q = np.stack([at + out * d, V[:, 1] + PLINTH, V[:, 2]], 1) if axis == "x" else np.stack([V[:, 2], V[:, 1] + PLINTH, at + out * d], 1)
    (catF if at == T else cat).add((Q, F, UV), variant=TRIM, dirt=0.3, ink=0.005)

# ---- the right way: sloof, kolom praktis, ring balok ---------------------------------------------------------------------------
frame, bars, body = S.Mesh("struktur-cor"), S.Mesh("struktur-besi"), S.Mesh("struktur-beton")
Zc = 0.004
E = 0.002
bar = lambda pts, r=0.005: S.tube(pts, r, 8)
ring = lambda x, y, w, h, z: S.bend([(x - w, y + h * 0.4, z), (x - w, y + h, z), (x + w, y + h, z), (x + w, y - h, z), (x - w, y - h, z), (x - w, y + h * 0.55, z)], 0.012, 4)
for xa in (X0, X1 - T):
    m = xa + T / 2
    lo, hi = xa - E, xa + T + E
    # sloof and ring balok are cut across, the kolom is cut along its height
    for y0, y1 in ((-0.2, 0.0), (WT - 0.15, WT)):
        body.add(rough(S.box((lo, y0, Z0), (hi, y1 + (E if y1 == WT else 0), T + E), 0.003, 1, (1, 1, 20)), 0.0012, rng, 6), dirt=0.1, ink=0.005)
        frame.add(rough(S.box((lo, y0, -0.05), (hi, y1 + (E if y1 == WT else 0), Zc), 0, 1, (5, 6, 1)), 0.0012, rng, 26, (0, 0, 1)), ink=0.005)
        c, hh = (y0 + y1) / 2, (y1 - y0) / 2 - 0.024
        bars.add(S.sweep(S.circle(0.004, 6), ring(m, c, 0.05, hh, Zc + 0.0005), (0, 0, 1)), ink=0.0014, variant=0.5)
        for sx in (-1, 1):
            for sy in (-1, 1):
                bars.add(S.tube([(m + sx * 0.041, c + sy * (hh - 0.0095), Zc - 0.03), (m + sx * 0.041, c + sy * (hh - 0.0095), Zc + 0.003)], 0.006, 12), ink=0.0016)
    body.add(rough(S.box((lo, SLAB, -T), (hi, WT - 0.15, -0.03), 0.003, 1, (1, 24, 1)), 0.0012, rng, 6), part=1, dirt=0.08, ink=0.005)  # stands in the front corner when the house is whole
    frame.add(rough(S.box((lo, SLAB, -0.05), (hi, WT - 0.15, Zc - 0.001), 0, 1, (5, 80, 1)), 0.0016, rng, 26, (0, 0, 1)), ink=0.005)
    for sx in (-1, 1):
        ys = np.linspace(-0.17, WT - 0.03, 40)
        bars.add(S.sweep(S.circle(0.0055, 8), np.stack([m + sx * 0.042 + rng.normal(0, 0.0004, 40), ys, np.full(40, Zc - 0.001)], 1), (0, 0, 1)), ink=0.0018)
    for y in np.arange(SLAB + 0.08, WT - 0.2, 0.15):
        y += rng.normal(0, 0.004)
        bars.add(bar([(m - 0.052, y, Zc + 0.001), (m, y + 0.0015, Zc + 0.0022), (m + 0.052, y, Zc + 0.001)], 0.004), variant=0.5, ink=0.0014)
body.add(rough(S.box((X0 + T, -0.2, Z0), (X1 - T, 0, Z0 + T), 0.003, 1, (12, 1, 1)), 0.0012, rng, 6), dirt=0.1, ink=0.005)
body.add(rough(S.box((X0 + T, WT - 0.15, Z0 - E), (X1 - T, WT + E, Z0 + T + E), 0.003, 1, (12, 1, 1)), 0.0012, rng, 6), dirt=0.05, ink=0.005)

# ---- cracks ------------------------------------------------------------------------------------------------------------------
retak = S.Mesh("retak")


def zig(a, b, n, amp, axis, seed):
    r, out = random32(seed), []
    for i in range(n + 1):
        p = [a[k] + (b[k] - a[k]) * i / n for k in range(3)]
        if 0 < i < n:
            p[axis] += (r() - 0.5) * amp
            p[1] += (r() - 0.5) * amp * 0.6
        out.append(p)
    return out


on_face = lambda pts: [[X1 + 0.027 if x > X1 and y < PLINTH + 0.035 else x, y, z] for x, y, z in pts]
xr, zs, zb = X1 + 0.004, 0.004, Z0 + T + 0.006
CRACKS = [
    (on_face(zig((xr, 0.95, -3.5), (xr, FL + 0.05, -2.55), 9, 0.12, 2, 1)), 0.0, 1.0, "x"),
    (zig((xr, WTOP, -4.9), (xr, WT - 0.02, -5.45), 6, 0.1, 2, 2), 0.1, 0.9, "x"),
    (zig((xr, DOOR["y1"], -1.4), (xr, WT - 0.02, -0.8), 6, 0.1, 2, 3), 0.2, 0.9, "x"),
    (zig((xr, DOOR["y1"], -2.4), (xr, 2.3, -3.25), 6, 0.1, 2, 4), 0.35, 0.75, "x"),
    (on_face(zig((xr, 0.6, -0.15), (xr, 1.9, -0.85), 8, 0.12, 2, 5)), 0.3, 0.75, "x"),
    (zig((X1 - 0.07, WT - 0.05, zs), (X1 - 0.06, 1.2, zs), 8, 0.05, 0, 6), 0.25, 0.75, "z"),
    (zig((1.25, FL + 0.002, zs), (1.35, 0.01, zs), 3, 0.04, 0, 7), 0.15, 0.75, "z"),
    (zig((0.45, 1.0, zb), (-0.45, FL + 0.15, zb), 8, 0.12, 0, 8), 0.2, 0.75, "z"),
    (zig((1.75, WTOP, zb), (2.25, WT - 0.1, zb), 5, 0.1, 0, 9), 0.3, 0.7, "z"),
    ([[x, FL + 0.005, z] for x, _, z in zig((1.25, FL, 0.003), (1.55, FL, -2.4), 10, 0.14, 0, 10)], 0.1, 0.7, "y"),
]


def crack(pts, t0, t1, w, normal, taper=0.55, seed=0, retak=retak):
    """Ribbon along the crack: `_part` = when it opens, `_ink` = half its width, `_at` = which way it widens."""
    r = np.random.default_rng(seed)
    P = np.asarray(pts, float)
    fine = [P[0]]
    for a, b in zip(P, P[1:]):  # every straight run breaks up into small steps
        n = max(2, int(np.linalg.norm(b - a) / 0.022))
        s = np.cross(b - a, normal)
        s /= max(np.linalg.norm(s), 1e-9)
        for i in range(1, n + 1):
            k = i / n
            fine.append(a + (b - a) * k + s * r.normal(0, 0.0042) * (i < n))
    Q = np.array(fine)
    for i in range(1, len(Q)):  # the step from plaster onto the stone stays sharp
        if normal[0]:
            Q[i, 0] = X1 + 0.027 if Q[i, 1] < PLINTH + 0.035 else X1 + 0.004
        elif Q[i, 2] > T:
            Q[i, 2] = T + 0.027 if Q[i, 1] < PLINTH + 0.035 else T + 0.004
    m = len(Q)
    side = unit(np.cross(unit(np.gradient(Q, axis=0)), normal))
    k = np.linspace(0, 1, m)
    half = w * 0.0125 * ((1 - k) ** taper * 0.85 + 0.15) * (0.55 + 0.9 * r.random(m))
    half = (half + np.roll(half, 1) + np.roll(half, -1)) / 3
    V = np.repeat(Q, 2, 0)
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(m - 1)]
    if np.dot(np.cross(side[0], Q[1] - Q[0]), normal) < 0:
        F = [f[::-1] for f in F]
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
    uv = np.stack([np.repeat(run, 2), np.tile([1.0, -1.0], m)], 1)
    # sideways offset is applied by the shader, so the hairlines never get thinner than a pixel
    retak.V.append(V)
    retak.F += [tuple(i + retak.count for i in f) for f in F]
    retak.UV += [[tuple(uv[i]) for i in f] for f in F]
    retak.count += len(V)
    for name, x in (("variant", np.zeros(2 * m)), ("dirt", np.zeros(2 * m)), ("part", np.repeat(t0 + (t1 - t0) * k, 2)), ("ink", np.repeat(half, 2))):
        retak.per[name].append(x)
    retak.extra.setdefault("at", []).append(np.stack([side, -side], 1).reshape(-1, 3))
    return Q, k


zf = T + 0.004
FRONT_CRACKS = [
    (zig((0.55, 0.95, zf), (-0.1, 0.2, zf), 9, 0.12, 0, 11), 0.05, 0.9, "z"),
    (zig((-1.85, WTOP, zf), (-2.35, WT - 0.02, zf), 6, 0.1, 0, 12), 0.15, 0.8, "z"),
    (zig((1.85, WTOP, zf), (2.38, WT - 0.02, zf), 6, 0.1, 0, 13), 0.25, 0.85, "z"),
    (zig((0.42, 4.1, zf), (0.95, WT + 0.12, zf), 9, 0.12, 0, 14), 0.3, 0.7, "z"),
    (zig((-0.55, 0.95, zf), (-0.95, 0.12, zf), 8, 0.1, 0, 15), 0.4, 0.65, "z"),
]
retakF = S.Mesh("retak-depan")
for i, (pts, at, w, ax, into) in enumerate([(*c, retak) for c in CRACKS] + [(*c, retakF) for c in FRONT_CRACKS]):
    n = np.eye(3)[AXIS[ax]]
    Q, k = crack(pts, at, 1.0, w, n, seed=100 + i, retak=into)
    r = np.random.default_rng(300 + i)
    for j in range(int(r.integers(2, 5))):  # side branches
        s = int(r.integers(4, max(5, int(len(Q) * 0.75))))
        d = Q[min(s + 3, len(Q) - 1)] - Q[s]
        d = unit(d + np.cross(d, n) * r.choice([-1, 1]) * r.uniform(0.6, 1.2))
        end = Q[s] + d * r.uniform(0.08, 0.24)
        if ax == "z" and i in (5, 6):
            continue
        t0 = at + (1 - at) * k[s]
        crack([Q[s], (Q[s] + end) / 2 + np.cross(d, n) * r.normal(0, 0.012), end], t0, min(1.0, t0 + 0.25), w * 0.45, n, seed=500 + i * 9 + j, retak=into)

# ---- the front of the house: windows, luifel, gable, plinth --------------------------------------------------------------------------
rf = np.random.default_rng(22)
greyF, tilesF, stonesF, bodyF, nearF = (S.Mesh(f"{n}-depan") for n in ("beton", "keramik", "batu", "struktur", "near"))
holes = [(w["x0"], w["y0"], w["x1"], WTOP) for w in WIN_F]
catF.add(sheet("z", T, 1, (X0, X1), (0, WT), holes), variant=OUT, **K)
catF.add(sheet("z", 0, -1, (X0 + T, X1 - T), (B, WT), holes), variant=IN, **K)
catF.add(gable(T, 1, OUT), variant=OUT, **K)
catF.add(gable(0.0, -1, IN), variant=IN, **K)
for a, lo, b, hi in holes:
    for x, o in ((a, 1), (b, -1)):
        catF.add(sheet("x", x, o, (0, T), (lo, hi), every=0.075), variant=OUT, sheet=True, ink=0.004)
    for y, o in ((lo, 1), (hi, -1)):
        catF.add(sheet("y", y, o, (a, b), (0, T), every=0.075), variant=OUT, sheet=True, ink=0.004)
    sill(lo, a, b, T, 1, "z", catF, tilesF)
for s in (-1, 1):
    a, b = np.array([s * X1, WT + 0.001, 0]), np.array([0, yc(0), 0])
    P = np.array([(*(a + (b - a) * k)[:2], z) for k in np.linspace(0, 1, 13) for z in (0, T)])
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(12)]
    if np.cross(P[1] - P[0], P[2] - P[0])[1] < 0:
        F = [f[::-1] for f in F]
    greyF.add((P, F, S.unwrap(P, F, (0, 0))), variant=MORTAR, sheet=True, ink=0.004)
path = np.stack([np.zeros(17), np.zeros(17), np.linspace(-2.12, 2.12, 17)], 1)
V, F, UV = S.sweep(profile, path, (0, 1, 0), shift=(0, 0))
catF.add((np.stack([V[:, 2], V[:, 1] + 2.62, T + np.abs(V[:, 0]) * 0.92], 1), F, UV), variant=TRIM, dirt=np.where(V[:, 1] > 0.05, 0.35, 0.08), ink=0.007)
plinth("z", T, 1, X0, X1, stonesF, greyF, rf)
cuts = [X0 + T, *[k * P40 for k in range(-5, 6)], X1 - T]
for a, b in zip(cuts, cuts[1:]):  # skirting inside
    tilesF.add(S.box((a + GAP / 2, FL, -0.009), (b - GAP / 2, FL + 0.08, 0), 0.002, 2, (3, 1, 1)), variant=0.25 + rf.random() * 0.1, ink=0.003)
for y0, y1 in ((-0.2, 0.0), (WT - 0.15, WT + E)):
    bodyF.add(rough(S.box((X0 + T, y0, 0.001), (X1 - T, y1, T + E), 0.003, 1, (12, 1, 1)), 0.0012, rf, 6), dirt=0.08, ink=0.005)
nearF.add(S.box((-4, -0.05, 0), (4, 0.0, 2)))
for s in (-1, 1):  # the roof over the gable
    nearF.add(S.prism([(0, yc(0) + G_H), (s * EAVE, yc(EAVE) + G_H), (s * EAVE, yc(EAVE) + BASE), (0, yc(0) + BASE)][:: s], T, ZF))

# ---- shade from the parts in the other files ------------------------------------------------------------------------------------
near.add(S.box((X0 + T, WT - 0.07, Z0 + T), (X1 - T, WT - 0.055, 0)))
near.add(S.box((X1, SOFFIT, ZB), (EAVE, SOFFIT + 0.02, ZF)))
near.add(S.box((-EAVE, SOFFIT, ZB), (X0, SOFFIT + 0.02, ZF)))
near.add(S.box((-4, -0.05, Z0 - 1.5), (4, 0.0, 0.0)))

obs = {
    "cat": cat.build([tiles, near], reach=0.6, rays=40),
    "beton": grey.build([near], reach=0.12, rays=12),
    "cor": cor.build(reach=0.06),
    "bata": bata.build([grey], reach=0.02, rays=10, sharp=50),
    "keramik": tiles.build([cat], reach=0.55, rays=30, sharp=50),
    "batu": stones.build([near, cat], reach=0.09, rays=14, sharp=55),
    "scor": frame.build(reach=0.05),
    "sbeton": body.build([near], reach=0.2),
    "sbesi": bars.build([frame], reach=0.02, sharp=50),
    "retak": retak.build(air=np.ones(retak.count)),
    "cat-depan": catF.build([tilesF, nearF], reach=0.6, rays=40),
    "beton-depan": greyF.build([nearF], reach=0.12, rays=12),
    "keramik-depan": tilesF.build([catF], reach=0.3, rays=20, sharp=50),
    "batu-depan": stonesF.build([nearF, catF], reach=0.09, rays=14, sharp=55),
    "struktur-depan": bodyF.build([nearF], reach=0.2),
    "retak-depan": retakF.build(air=np.ones(retakF.count)),
}
plant.export(f"{DIR}/dinding.glb")
report(obs)
for k, o in obs.items():
    name, tile = {"cat": ("cat", 1.2), "cor": ("cor", 0.6), "scor": ("cor", 0.6), "bata": ("bata", 0.4), "keramik": ("keramik", 0.8), "batu": ("batu", 0.6)}.get(k.replace("-depan", ""), ("beton", 1.0))
    if "retak" not in k:
        S.look(o, bpy.data.images.load(f"{DIR}/{name}.jpg", check_existing=True), (tile, tile), 0.7)
for k in ("retak", "retak-depan"):
    obs[k].hide_set(True)
import viewer

viewer.stage(BLEND, viewer.show, 3.0, 13)
