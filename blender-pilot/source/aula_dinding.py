"""Gedung aula, 1 of 5: slab, cut brick walls, plaster, wall columns, stone plinth, floor tiles, ceiling, exit steps and
canopy; and for the whole building the gable front with its porch (`-depan`).
Run: blender -b --factory-startup -P aula_dinding.py -- <files/dinding.glb> <out.blend>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from aula import *

OUT, BLEND = plant.start()
rng, rf = np.random.default_rng(201), np.random.default_rng(202)
P = PAINT
CONCRETE, MORTAR, SKIM, GROUT = 0.0, 0.25, 0.5, 0.75
M = {}
mesh = lambda n: M.setdefault(n, S.Mesh(n))
cat, grey, cor, bata, tiles, stones, plafon = (mesh(n) for n in "cat beton cor bata granit batu plafon".split())
catF, greyF, tilesF, stonesF, plafonF = (mesh(n + "-depan") for n in "cat beton granit batu plafon".split())
near, nearF = S.Mesh("near"), S.Mesh("nearF")  # only cast shade
K = dict(sheet=True, ink=0.014, every=0.16)


def wall(m, axis, at, out, u, v, holes=(), paint="wall", every=0.16):
    m.add(sheet(axis, at, out, u, v, holes, every), variant=P[paint], sheet=True, ink=0.014)


def reveal(m, axis, wallspan, h, sill=True, paint="wall"):
    """The four plastered sides of an opening h = (u0, y0, u1, y1) through a wall spanning `wallspan`."""
    a = "z" if axis == "x" else "x"
    for u, o in ((h[0], 1), (h[2], -1)):
        m.add(sheet(a, u, o, wallspan, (h[1], h[3]), every=0.1), variant=P[paint], sheet=True, ink=0.005)
    for y, o in ((h[1], 1), (h[3], -1))[0 if sill else 1 :]:
        r = (wallspan, (h[0], h[2])) if axis == "x" else ((h[0], h[2]), wallspan)
        m.add(sheet("y", y, o, *r, every=0.1), variant=P[paint], sheet=True, ink=0.005)


# ---- plaster ---------------------------------------------------------------------------------------------------------
win = lambda c: (c - WIN["w"] / 2, WIN["y0"], c + WIN["w"] / 2, WIN["y1"])
door = (EXIT["z0"], FL, EXIT["z1"], FL + EXIT["h"])
right, left, front = [win(z) for z in WIN_R], [win(z) for z in WIN_L], [win(x) for x in WIN_F]
gate = (-GATE["x"], FL, GATE["x"], GATE["top"])
wall(cat, "x", HW, 1, (-LEN, T), (0, WTOP), [*right, door])
wall(cat, "x", -HW, -1, (-LEN, T), (0, WTOP), left)
wall(cat, "x", XI, -1, (ZI, 0), (FL, WTOP), [*right, door], "inside")
wall(cat, "x", -XI, 1, (ZI, 0), (FL, WTOP), left, "inside")
wall(cat, "z", -LEN, -1, (-HW, HW), (0, WTOP))
wall(cat, "z", ZI, 1, (-XI, XI), (FL, WTOP), (), "inside")
wall(catF, "z", T, 1, (-HW, HW), (0, WTOP), [*front, gate])
wall(catF, "z", 0.0, -1, (-XI, XI), (FL, WTOP), [*front, gate], "inside")
for h in right:
    reveal(cat, "x", (XI, HW), h)
for h in left:
    reveal(cat, "x", (-HW, -XI), h)
reveal(cat, "x", (XI, HW), door, False)
for h in front:
    reveal(catF, "z", (0, T), h)
reveal(catF, "z", (0, T), gate, False)


def gable(z, out, rows=16, cols=70):
    """From the ring beam up to the roof sheets, with the vent blocks let in from outside."""
    x = np.linspace(-HW, HW, cols + 1)
    top = np.array([yr(v) - 0.012 for v in x])
    G = np.stack([np.stack([x, WTOP + (top - WTOP) * k, np.full(cols + 1, z)], 1) for k in np.linspace(0, 1, rows + 1)])
    uv = np.stack([G[..., 0], G[..., 1]], -1)
    return S.right_way_out(*grid(G, uv)) if False else grid(G, uv, flip=out < 0)


cat.add(gable(-LEN, -1), variant=P["wall"], sheet=True, ink=0.014)
cat.add(gable(ZI, 1), variant=P["inside"], sheet=True, ink=0.01)
catF.add(gable(T, 1), variant=P["wall"], sheet=True, ink=0.014)
catF.add(gable(0.0, -1), variant=P["inside"], sheet=True, ink=0.01)
for m, z in ((grey, (-LEN, ZI)), (greyF, (0, T))):  # rough tops of the gables
    x = np.linspace(-HW, HW, 41)
    m.add(grid(np.stack([np.stack([x, [yr(v) - 0.012 for v in x], np.full(41, q)], 1) for q in z[::-1]])), variant=MORTAR, sheet=True, ink=0.004)
for s in (-1, 1):  # bare ring beam on the side walls
    grey.add(sheet("y", WTOP, 1, sorted((s * XI, s * HW)), (-LEN, 0), every=0.2), variant=CONCRETE, sheet=True, ink=0.005, dirt=0.15)

# ---- wall columns, band under the eaves -----------------------------------------------------------------------------------
PJ, CW, BAND = 0.1, 0.15, WTOP - 0.35
band = [(0, 0.35), (0, 0), (0.045, 0), (0.05, 0.006), (0.05, 0.05), (0.066, 0.062), (0.066, 0.085), (0.052, 0.1), (0.052, 0.25), (0.075, 0.275), (0.09, 0.3), (0.09, 0.345), (0.084, 0.35)]
cap = [(0, 0), (PJ - 0.01 + 0.03, 0.0), (PJ + 0.03, 0.03), (PJ + 0.03, 0.055), (PJ, 0.09), (0, 0.09)]


def column(m, at, out, y1=BAND, y0=0.0, wide=2 * CW):
    fr = Frame(at, out)
    fr.put(m, S.box((-wide / 2, y0, -0.02), (wide / 2, y1, PJ), 0.007, 2, (2, 30, 1)), variant=P["trim"], ink=0.009)
    for y in (y1 - 0.28,):  # astragal under the band
        fr.put(m, S.box((-wide / 2 - 0.018, y, -0.02), (wide / 2 + 0.018, y + 0.035, PJ + 0.018), 0.01, 3, (2, 1, 1)), variant=P["trim"], ink=0.005)


for s in (-1, 1):
    for z in (*COLS, -LEN + 0.15):
        column(cat, (s * HW, 0, z), (s, 0, 0))
    cat.add(moulding(band, (s * HW, BAND, -LEN), (s * HW, BAND, T), (s, 0, 0), ends=0.05), variant=P["accent"], dirt=0.12, ink=0.009)
    column(cat, (s * (HW - 0.15), 0, -LEN), (0, 0, -1))
for x in (-2.0, 2.0):
    column(cat, (x, 0, -LEN), (0, 0, -1))
cat.add(moulding(band, (-HW, BAND, -LEN), (HW, BAND, -LEN), (0, 0, -1), ends=0.05), variant=P["accent"], dirt=0.12, ink=0.009)
for x in COLS_F:
    for s in (-1, 1):
        column(catF, (s * x, 0, T), (0, 0, 1))
for s in (-1, 1):
    column(catF, (s * HW, 0, T - 0.15 + 0.05), (s, 0, 0))
catF.add(moulding(band, (-HW, BAND, T), (HW, BAND, T), (0, 0, 1), ends=0.05), variant=P["accent"], dirt=0.12, ink=0.009)
# a thin plaster frame that follows the gable
rim = [(0, 0), (0.028, 0), (0.034, 0.008), (0.034, 0.07), (0.028, 0.078), (0, 0.078)]
for s in (-1, 1):
    a, b = np.array([s * (HW - 0.12), yr(HW - 0.12) - 0.3, T]), np.array([0, yr(0) - 0.3, T])
    d = unit(b - a)
    up = np.array([-d[1], d[0], 0]) * (1 if d[0] > 0 else -1)
    t = np.linspace(0, 1, 13)[:, None]
    V, F, UV = S.sweep([(x, y) for x, y in rim], a + (b - a) * t, up, shift=(0, 0))
    V[:, 2] = T + np.abs(V[:, 2] - T)
    catF.add((V, F, UV), variant=P["trim"], dirt=0.15, ink=0.006)

# painted boards behind the letters, in a moulded frame
for m, fr, w, y0, y1 in ((catF, Frame((0, 0, T), (0, 0, 1)), 3.05, 5.53, 6.21), (cat, Frame((HW, 0, -2.45), (1, 0, 0)), 1.71, FL + 3.12, FL + 3.64)):
    fr.put(m, S.box((-w, y0, -0.01), (w, y1, 0.02), 0.003, 1, (10, 2, 1)), variant=P["accent"], dirt=0.05, ink=0.005)
    for a, b in (((-w - 0.03, y0 - 0.03), (w + 0.03, y0 + 0.015)), ((-w - 0.03, y1 - 0.015), (w + 0.03, y1 + 0.03)), ((-w - 0.03, y0 + 0.015), (-w + 0.015, y1 - 0.015)), ((w - 0.015, y0 + 0.015), (w + 0.03, y1 - 0.015))):
        fr.put(m, S.box((*a, -0.01), (*b, 0.036), 0.008, 2, (6 if b[0] - a[0] > 1 else 1, 1, 1)), variant=P["trim"], dirt=0.12, ink=0.004)

# ---- sills ---------------------------------------------------------------------------------------------------------------
sill = [(-0.02, -0.055), (0.045, -0.06), (0.052, -0.066), (0.062, -0.062), (0.068, -0.056), (0.068, -0.016), (0.062, -0.008), (-0.02, 0.005)]
hood = [(0, 0.0), (0.05, 0.0), (0.056, 0.006), (0.056, 0.03), (0.03, 0.05), (0, 0.05)]
for m, holes, at, out in ((cat, right, HW, (1, 0, 0)), (cat, left, -HW, (-1, 0, 0)), (catF, front, T, (0, 0, 1))):
    for h in holes:
        q = lambda u, y: (at, y, u) if out[0] else (u, y, at)
        m.add(moulding(sill, q(h[0] - 0.045, h[1]), q(h[2] + 0.045, h[1]), out, 0.2), variant=P["trim"], dirt=0.22, ink=0.006)
        m.add(moulding(hood, q(h[0] - 0.045, h[3] + 0.02), q(h[2] + 0.045, h[3] + 0.02), out, 0.2), variant=P["trim"], dirt=0.2, ink=0.005)

# ---- the cut: bricks in English bond between plaster, ring beam above, sloof below ---------------------------------------------
frame, bars = mesh("cor-struktur"), mesh("tulangan")
Y0, Y1 = FL, WTOP - 0.25
N_ = 76
pitch = (Y1 - Y0) / N_
for xa in (-HW, XI):
    grey.add(rough(S.box((xa + 0.0125, Y0, -0.05), (xa + T - 0.0125, Y1, -0.0045), 0, 1, (4, 150, 1)), 0.0016, rng, 40, (0, 0, 1)), variant=MORTAR, ink=0)
    for lo, hi in ((xa + 0.0006, xa + 0.0026), (xa + T - 0.0026, xa + T - 0.0006)):
        grey.add(S.box((lo, 0, -0.03), (hi, WTOP - 0.001, 0.0), 0, 1, (1, 18, 1)), variant=SKIM, part=2, ink=0.003)
    for lo, hi in ((xa + 0.0026, xa + 0.0155), (xa + T - 0.0155, xa + T - 0.0026)):
        grey.add(rough(S.box((lo, 0, -0.03), (hi, WTOP - 0.001, -0.0004), 0, 1, (1, 120, 1)), 0.0014, rng, 30, (0.4, 0, 0.6)), variant=MORTAR, ink=0)
    for i in range(N_):
        y = Y0 + pitch * (i + 0.5)
        for c, w in (((0.0, 0.158),) if i % 2 else ((-0.0425, 0.0745), (0.0425, 0.0745))):
            w, h = w + rng.normal(0, 0.002), 0.0515 + rng.normal(0, 0.0012)
            V, F, UV = S.box((-w / 2, -h / 2, -0.04), (w / 2, h / 2, 0), 0.0042, 1, (4, 2, 1))
            a = rng.normal(0, 0.007)
            V[:, :2] = V[:, :2] @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
            V, F, UV = rough((V, F, UV), 0.0022, rng, 34)
            bata.add((V + [xa + T / 2 + c + rng.normal(0, 0.0012), y + rng.normal(0, 0.0007), -0.0004 - abs(rng.normal(0, 0.0012))], F, UV), variant=rng.random(), ink=0.0012)
    m = xa + T / 2
    for y0, y1 in ((0.0, FL), (Y1, WTOP)):
        frame.add(rough(S.box((xa + 0.014, y0, -0.05), (xa + T - 0.014, y1, 0.0015), 0, 1, (6, 8, 1)), 0.0012, rng, 26, (0, 0, 1)), ink=0.004)
        c, hh, hw = (y0 + y1) / 2, (y1 - y0) / 2 - 0.034, 0.055
        loop = S.bend([(m - hw, c + hh * 0.4, 0.002), (m - hw, c + hh, 0.002), (m + hw, c + hh, 0.002), (m + hw, c - hh, 0.002), (m - hw, c - hh, 0.002), (m - hw, c + hh * 0.55, 0.002)], 0.014, 4)
        bars.add(S.sweep(S.circle(0.004, 6), loop, (0, 0, 1)), ink=0.0014, variant=0.5)
        for sx in (-1, 1):
            for sy in (-1, 1):
                bars.add(S.tube([(m + sx * (hw - 0.01), c + sy * (hh - 0.0105), -0.03), (m + sx * (hw - 0.01), c + sy * (hh - 0.0105), 0.0035)], 0.0065, 12), ink=0.0016)

# ---- slab and floor ---------------------------------------------------------------------------------------------------------
SCREED, TH, GAP, TILE = 0.03, 0.0095, 0.003, 0.6
cor.add(rough(S.box((-XI, 0, -0.05), (XI, FL - TH - SCREED, 0), 0, 1, (140, 5, 1)), 0.002, rng, 14, (0, 0.5, 0.5)), ink=0.005)
grey.add(rough(S.box((-XI, FL - TH - SCREED, -0.05), (XI, FL - TH, -0.0012), 0, 1, (150, 1, 1)), 0.0022, rng, 22, (0, 0.4, 0.5)), variant=MORTAR, ink=0)
grey.add(sheet("y", FL - 0.0024, 1, (-XI, XI), (ZI, 0), every=0.4), variant=GROUT, sheet=True, ink=0)


def paved(m, x, z, y, kind, r, size=TILE, thick=TH, ink=0.0, x0=0.0, z0=0.0, free=()):
    """Tiles on a grid through (x0, z0), each from its own place in the picture and a hair out of level."""
    cut = lambda a, b, o: [a, *[o + k * size for k in range(-40, 40) if a + 0.02 < o + k * size < b - 0.02], b]
    xs, zs = cut(*x, x0), cut(*z, z0)
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            e = [GAP / 2 if side not in free else 0.0 for side in ("a", "b", "c", "d")]
            V, F, UV = S.box((a + e[0], y - thick, c + GAP / 2), (b - e[1], y, d - (GAP / 2 if abs(d) > 1e-6 else 0)), 0.0012, 1, (2, 1, 2))
            m.add((V + [0, r.normal(0, 0.0003), 0], F, UV), variant=kind + r.random() * 0.2, ink=ink)


paved(tiles, (-XI, XI), (ZI, 0), FL, 0.0, rng)
grey.add(S.box((-XI, FL - TH - 0.006, -0.03), (XI, FL - TH, -0.0008)), variant=MORTAR, ink=0)

# ---- plinth: sawn andesite in running bond, a moulded cap over it ------------------------------------------------------------
COURSE = PLINTH / 4


def clad(ms, mg, a, b, out, r, y0=0.0, rows=4, long=0.4, corner=(0, 0), lap=0.0):
    """Stone tiles on a wall from a to b (points at the foot of the wall)."""
    a, b, out = (np.asarray(q, float) for q in (a, b, out))
    fr = Frame((a + b) / 2, out)
    if fr.R[:, 0].dot(b - a) < 0:
        a, b, corner = b, a, corner[::-1]
    L = np.linalg.norm(b - a) / 2
    fr.put(mg, S.box((-L, y0, 0.0), (L, y0 + rows * COURSE - 0.004, 0.007), 0, 1, (max(1, int(L)), 1, 1)), variant=MORTAR, dirt=0.4, ink=0)
    for i in range(rows):
        u = -L - (long / 2 if i % 2 else 0) - lap
        while u < L - 1e-4:
            p, q = max(u, -L), min(u + long, L)
            u += long
            if q - p < 0.035:
                continue
            g, deep = 0.0028, 0.018 + r.normal(0, 0.0012)
            lo = p + (g if p > -L + 1e-6 or not corner[0] else -deep + 0.001)
            hi = q - (g if q < L - 1e-6 or not corner[1] else -deep + 0.001)
            V, F, UV = S.box((lo, y0 + i * COURSE + g, 0), (hi, y0 + (i + 1) * COURSE - g, deep), 0.0025, 1, (max(2, round((q - p) / 0.13)), 2, 1))
            V, F, UV = rough((V, F, UV), 0.0012, r, 22)
            s = r.random(2) * 0.6
            UV = [[(k[0] + s[0], k[1] + s[1]) for k in w] for w in S.unwrap(V, F, (0, 0))]
            z = (fr.R @ [lo, 0, 0] + fr.at)[2], (fr.R @ [hi, 0, 0] + fr.at)[2]
            fr.put(ms, (V, F, UV), variant=r.random(), dirt=np.clip(0.5 - V[:, 1] * 1.6, 0.0, 0.5), part=float(abs(out[0]) > 0.5 and min(z) > -0.004), ink=0.004)


topcap = [(0, 0), (0.032, 0.002), (0.037, 0.008), (0.037, 0.022), (0.03, 0.032), (0, 0.04)]


def footed(ms, mg, mc, axis, at, out, lo, hi, cols, r):
    """Plinth along a wall and round the feet of its columns."""
    q = lambda u, d=0.0: (at + out * d, 0, u) if axis == "x" else (u, 0, at + out * d)
    o = (out, 0, 0) if axis == "x" else (0, 0, out)
    stops = [lo, *[v for c in sorted(cols) for v in (c - CW, c + CW)], hi]
    for a, b in zip(stops[::2], stops[1::2]):
        if b - a < 0.04:
            continue
        clad(ms, mg, q(a), q(b), o, r)
        mc.add(moulding(topcap, (*[v + (PLINTH if k == 1 else 0) for k, v in enumerate(q(a))],), (*[v + (PLINTH if k == 1 else 0) for k, v in enumerate(q(b))],), o), variant=P["trim"], dirt=0.3, ink=0.005)
    for c in cols:
        clad(ms, mg, q(c - CW, PJ), q(c + CW, PJ), o, r, corner=(1, 1))
        for s in (-1, 1):
            clad(ms, mg, q(c + s * CW, 0.0), q(c + s * CW, PJ), (0, 0, s) if axis == "x" else (s, 0, 0), r)
        lift = lambda p: (p[0], PLINTH, p[2])
        mc.add(moulding(topcap, lift(q(c - CW, PJ)), lift(q(c + CW, PJ)), o, ends=0.037), variant=P["trim"], dirt=0.3, ink=0.005)
        for s in (-1, 1):
            mc.add(moulding(topcap, lift(q(c + s * CW, 0.0)), lift(q(c + s * CW, PJ)), (0, 0, s) if axis == "x" else (s, 0, 0)), variant=P["trim"], dirt=0.3, ink=0.004)


corner = -LEN + CW
footed(stones, grey, cat, "x", HW, 1, -LEN, EXIT["z0"], [z for z in (*COLS, corner)], rng)
footed(stones, grey, cat, "x", HW, 1, EXIT["z1"], T, [], rng)
footed(stones, grey, cat, "x", -HW, -1, -LEN, T, [*COLS, corner], rng)
footed(stones, grey, cat, "z", -LEN, -1, -HW, HW, [-HW + CW, -2.0, 2.0, HW - CW], rng)
footed(stonesF, greyF, catF, "z", T, 1, -HW, -PORCH["x"], [-x for x in COLS_F if x > 3], rf)
footed(stonesF, greyF, catF, "z", T, 1, PORCH["x"], HW, [x for x in COLS_F if x > 3], rf)
for s in (-1, 1):  # corner columns seen from the side
    clad(stonesF, greyF, (s * (HW + PJ), 0, T - 0.25), (s * (HW + PJ), 0, T + 0.05), (s, 0, 0), rf, corner=(1, 1))
    catF.add(moulding(topcap, (s * (HW + PJ), PLINTH, T - 0.25), (s * (HW + PJ), PLINTH, T + 0.05), (s, 0, 0), ends=0.037), variant=P["trim"], dirt=0.3, ink=0.005)

# concrete apron round the foot of the walls, poured in bays
AP, AH = 0.55, 0.035


def apron(m, x, z, r):
    along_ = 0 if x[1] - x[0] > z[1] - z[0] else 2
    a, b = (x, z)[along_ // 2]
    n = max(1, round((b - a) / 1.75))
    for i in range(n):
        lo, hi = [x[0], -0.02, z[0]], [x[1], AH + r.normal(0, 0.0015), z[1]]
        lo[along_], hi[along_] = a + (b - a) * i / n + 0.004, a + (b - a) * (i + 1) / n - 0.004
        cuts = [2, 1, 2]
        cuts[along_] = 7
        m.add(rough(S.box(lo, hi, 0.006, 1, cuts), 0.003, r, 5), variant=CONCRETE, dirt=0.3, ink=0.005)


apron(grey, (HW, HW + AP), (-LEN - AP, EXIT["z0"] - 0.5), rng)
apron(grey, (HW, HW + AP), (EXIT["z1"] + 0.5, 0.0), rng)
apron(grey, (-HW - AP, -HW), (-LEN - AP, 0.0), rng)
apron(grey, (-HW, HW), (-LEN - AP, -LEN), rng)
for s in (-1, 1):
    apron(greyF, tuple(sorted((s * PORCH["x"], s * (HW + AP)))), (T, T + AP), rf)
    apron(greyF, tuple(sorted((s * HW, s * (HW + AP)))), (0.0, T), rf)

# ---- exit: steps and canopy --------------------------------------------------------------------------------------------------
DARK = 0.5


def step_(mg, mt, lo, hi, nose, r):
    """Concrete step dressed with dark granite: riser slabs and a tread with a rounded, projecting nose."""
    mg.add(S.box((lo[0], 0, lo[2]), (hi[0] - 0.02, hi[1] - 0.02, hi[2] - 0.02 if nose[2] else hi[2]), 0, 1, (2, 1, 6)), variant=MORTAR, ink=0)
    ax = 0 if nose[0] else 2
    u, v = (2, 0) if ax == 0 else (0, 2)
    n = max(1, round((hi[u] - lo[u]) / 0.6))
    for i in range(n):
        a, b = lo[u] + (hi[u] - lo[u]) * i / n, lo[u] + (hi[u] - lo[u]) * (i + 1) / n
        p, q = [0, hi[1] - 0.022, 0], [0, hi[1], 0]
        p[u], q[u], p[ax], q[ax] = a + 0.0015, b - 0.0015, lo[ax], hi[ax] + 0.018
        mt.add(S.box(p, q, 0.006, 3, (2, 1, 2)), variant=DARK + r.random() * 0.2, dirt=0.1, ink=0.004)
        p, q = [0, 0.0, 0], [0, hi[1] - 0.022, 0]
        p[u], q[u], p[ax], q[ax] = a + 0.0015, b - 0.0015, hi[ax] - 0.02, hi[ax]
        mt.add(S.box(p, q, 0.0015, 1, (2, 1, 1)), variant=DARK + r.random() * 0.2, dirt=0.25, ink=0.003)
    for e, s in ((lo[u], -1), (hi[u], 1)):  # cheeks
        p, q = [0, 0, 0], [0, hi[1] - 0.022, 0]
        p[u], q[u] = sorted((e, e - s * 0.012))
        p[ax], q[ax] = lo[ax], hi[ax] - 0.0215
        mt.add(S.box(p, q, 0.0015, 1, (1, 1, 2)), variant=DARK + r.random() * 0.2, dirt=0.3, ink=0.003)


ez = (EXIT["z0"] - 0.5, EXIT["z1"] + 0.5)
step_(grey, tiles, (HW + 0.0, 0, ez[0]), (HW + 1.2, FL - 0.15, ez[1]), (1, 0, 0), rng)
step_(grey, tiles, (HW + 0.0, 0, ez[0]), (HW + 0.6, FL, ez[1]), (1, 0, 0), rng)
tiles.add(S.box((XI, FL - 0.02, EXIT["z0"] + 0.002), (HW, FL + 0.006, EXIT["z1"] - 0.002), 0.003, 2, (1, 1, 4)), variant=DARK, ink=0.003)
canopy = [(0, 0.15), (0, 0.03), (0.02, 0.0), (1.28, 0.0), (1.29, 0.0), (1.3, 0.018), (1.325, 0.018), (1.333, -0.045), (1.342, -0.05), (1.392, -0.05), (1.4, -0.042), (1.4, 0.16), (1.39, 0.17), (1.335, 0.17), (1.325, 0.16), (1.318, 0.135)]
cat.add(moulding(canopy, (HW, FL + 2.75, EXIT["z0"] - 0.7), (HW, FL + 2.75, EXIT["z1"] + 0.7), (1, 0, 0), 0.25), variant=P["trim"], dirt=0.12, ink=0.008)

# ---- ceiling with three raised trays, cornice ----------------------------------------------------------------------------------
TR = [(-2.4, z - 1.2, 2.4, z + 1.2) for z in (-3.4, -7.2, -10.6)]
UP = 0.17
plafon.add(sheet("y", PLAFON, -1, (-XI, XI), (ZI, 0), TR, every=0.3), variant=P["ceiling"], sheet=True, ink=0)
plafon.add(S.box((-XI, PLAFON + 0.0005, -0.05), (XI, PLAFON + 0.012, 0), 0, 1, (30, 1, 1)), variant=P["ceiling"], ink=0.004)
plafon.add(sheet("y", PLAFON + 0.0125, 1, (-XI, XI), (ZI, -0.05), TR, every=0.8), variant=P["ceiling"], sheet=True, ink=0, dirt=0.3)
cornice = [(0, 0), (0, -0.12), (0.012, -0.12), (0.018, -0.108), (0.03, -0.1), (0.045, -0.07), (0.075, -0.035), (0.1, -0.025), (0.108, -0.014), (0.12, -0.012), (0.12, 0)]
lip = [(0, -0.02), (0.02, -0.022), (0.03, -0.012), (0.05, -0.008), (0.055, 0.006), (0.0, 0.03)]
for x0, z0, x1, z1 in TR:
    plafon.add(sheet("y", PLAFON + UP, -1, (x0, x1), (z0, z1), every=0.3), variant=P["ceiling"], sheet=True, ink=0)
    plafon.add(S.box((x0 - 0.03, PLAFON + UP, z0 - 0.03), (x1 + 0.03, PLAFON + UP + 0.012, z1 + 0.03), 0, 1, (6, 1, 4)), variant=P["ceiling"], ink=0.004)
    for a, b, o in (((x0, z0), (x1, z0), (0, 0, 1)), ((x1, z1), (x0, z1), (0, 0, -1)), ((x0, z1), (x0, z0), (1, 0, 0)), ((x1, z0), (x1, z1), (-1, 0, 0))):
        L = np.linspace(0, 1, 13)
        G = np.stack([[(a[0] + (b[0] - a[0]) * k, PLAFON + UP * v, a[1] + (b[1] - a[1]) * k) for k in L] for v in (0, 0.5, 1)])
        V, F, UV = grid(G)
        n = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][3]] - V[F[0][0]])
        if n.dot(o) < 0:
            F, UV = [f[::-1] for f in F], [u[::-1] for u in UV]
        plafon.add((V, F, UV), variant=P["ceiling"], sheet=True, ink=0)
        out = tuple(-v for v in o)
        plafon.add(moulding(lip, (a[0], PLAFON, a[1]), (b[0], PLAFON, b[1]), out, 0.4, ends=0.05), variant=P["ceiling"], ink=0.004)
        plafon.add(moulding([(p, q * 0.62) for p, q in cornice], (a[0], PLAFON + UP, a[1]), (b[0], PLAFON + UP, b[1]), o, 0.4), variant=P["ceiling"], ink=0.004)
for s in (-1, 1):
    plafon.add(moulding(cornice, (s * XI, PLAFON, ZI), (s * XI, PLAFON, 0), (-s, 0, 0)), variant=P["ceiling"], ink=0.005)
plafon.add(moulding(cornice, (-XI, PLAFON, ZI), (XI, PLAFON, ZI), (0, 0, 1)), variant=P["ceiling"], ink=0.005)
plafonF.add(moulding(cornice, (-XI, PLAFON, 0), (XI, PLAFON, 0), (0, 0, -1)), variant=P["ceiling"], ink=0.005)

# ---- porch ----------------------------------------------------------------------------------------------------------------------
px, pz, pc, cz = PORCH["x"], PORCH["z"], PORCH["col"], PORCH["colz"]
b0, b1 = PORCH["beam0"], PORCH["beam1"]
greyF.add(S.box((-px + 0.02, 0, T), (px - 0.02, FL - TH, pz - 0.02), 0, 1, (6, 1, 4)), variant=MORTAR, ink=0)
paved(tilesF, (-px, px), (T, pz - 0.3), FL, 0.25, rf, z0=pz - 0.3)
for i in range(8):  # dark border with a rounded nose
    a, b = -px + i * 2 * px / 8, -px + (i + 1) * 2 * px / 8
    tilesF.add(S.box((a + 0.0015, FL - 0.022, pz - 0.3 + 0.0015), (b - 0.0015, FL, pz + 0.018), 0.006, 3, (2, 1, 2)), variant=DARK + rf.random() * 0.2, dirt=0.08, ink=0.004)
    tilesF.add(S.box((a + 0.0015, 0.0, pz - 0.02), (b - 0.0015, FL - 0.022, pz), 0.0015, 1, (2, 2, 1)), variant=DARK + rf.random() * 0.2, dirt=0.25, ink=0.003)
for s in (-1, 1):
    for i in range(4):
        a, b = T + i * (pz - 0.02 - T) / 4, T + (i + 1) * (pz - 0.02 - T) / 4
        tilesF.add(S.box((*[min(s * px, s * (px - 0.012))], 0.0, a + 0.0015), (max(s * px, s * (px - 0.012)), FL - 0.0095, b - 0.0015), 0.0015, 1, (1, 2, 2)), variant=DARK + rf.random() * 0.2, dirt=0.3, ink=0.003)
step_(greyF, tilesF, (-px, 0, pz - 0.02), (px, FL - 0.15, pz + 0.32), (0, 0, 1), rf)
tilesF.add(S.box((-GATE["x"] + 0.002, FL - 0.02, 0.0), (GATE["x"] - 0.002, FL + 0.006, T), 0.003, 2, (4, 1, 1)), variant=DARK, ink=0.003)
for s in (-1, 1):
    x = s * pc
    catF.add(S.box((x - 0.15, FL, cz - 0.15), (x + 0.15, b0, cz + 0.15), 0.008, 2, (2, 18, 2)), variant=P["trim"], ink=0.009)
    for y, h, w in ((b0 - 0.05, 0.05, 0.05), (b0 - 0.1, 0.05, 0.03), (b0 - 0.3, 0.03, 0.018)):
        catF.add(S.box((x - 0.15 - w, y, cz - 0.15 - w), (x + 0.15 + w, y + h, cz + 0.15 + w), 0.009, 3), variant=P["trim"], dirt=0.08, ink=0.005)
    for o in ((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1)):
        o_ = np.array(o, float)
        side = np.cross([0, 1, 0], o_)
        c = np.array([x, 0, cz]) + o_ * 0.15
        clad(stonesF, greyF, c - side * 0.15, c + side * 0.15, o, rf, y0=FL, long=0.3, corner=(1, 1) if o[2] else (0, 0))
        catF.add(moulding(topcap, c - side * 0.15 + [0, FL + PLINTH, 0], c + side * 0.15 + [0, FL + PLINTH, 0], o, ends=0.037), variant=P["trim"], dirt=0.25, ink=0.005)
    catF.add(S.box((x - 0.11, b0, T), (x + 0.11, b1, cz - 0.1), 0.006, 2, (1, 1, 8)), variant=P["accent"], ink=0.007)
catF.add(S.box((-pc - 0.13, b0, cz - 0.11), (pc + 0.13, b1, cz + 0.11), 0.006, 2, (14, 1, 1)), variant=P["accent"], ink=0.007)
fascia = [(0, 0), (0.02, 0), (0.026, 0.006), (0.026, 0.05), (0.04, 0.06), (0.04, 0.08), (0, 0.09)]
catF.add(moulding(fascia, (-pc - 0.13, b1 - 0.09, cz + 0.11), (pc + 0.13, b1 - 0.09, cz + 0.11), (0, 0, 1), ends=0.03), variant=P["trim"], dirt=0.15, ink=0.005)
yp = lambda x: b1 + 0.11 + (pc + 0.13 - abs(x)) * TAN  # underside of the porch's sheets
x = np.linspace(-pc - 0.13, pc + 0.13, 31)
for z, o in ((cz + 0.08, 1), (cz - 0.08, -1)):
    G = np.stack([np.stack([x, b1 + (np.array([yp(v) - 0.012 for v in x]) - b1) * k, np.full(31, z)], 1) for k in np.linspace(0, 1, 7)])
    catF.add(grid(G, np.stack([G[..., 0], G[..., 1]], -1), flip=o < 0), variant=P["wall"], sheet=True, ink=0.01)
greyF.add(grid(np.stack([np.stack([x, [yp(v) - 0.012 for v in x], np.full(31, q)], 1) for q in (cz + 0.08, cz - 0.08)])), variant=MORTAR, sheet=True, ink=0.004)
plafonF.add(sheet("y", b0 + 0.05, -1, (-pc + 0.11, pc - 0.11), (T, cz - 0.11), every=0.25), variant=P["ceiling"], sheet=True, ink=0)
plafonF.add(S.box((-pc + 0.11, b0 + 0.051, T), (pc - 0.11, b0 + 0.063, cz - 0.11)), variant=P["ceiling"], ink=0)

# vent blocks in the gable: 5 below, 3 above, terracotta with a diamond and a ring
CLAY, HOLE = THING["terracotta"], THING["dark"]
ros = mesh("roster-depan")


def block(fr, m, cx, cy, h=0.1):
    fr.put(m, S.box((cx - h + 0.004, cy - h + 0.004, -0.002), (cx + h - 0.004, cy + h - 0.004, 0.002)), variant=HOLE, ink=0)
    for a, b in (((-h, -h), (h, -h + 0.022)), ((-h, h - 0.022), (h, h)), ((-h, -h + 0.022), (-h + 0.022, h - 0.022)), ((h - 0.022, -h + 0.022), (h, h - 0.022))):
        fr.put(m, S.box((cx + a[0], cy + a[1], 0), (cx + b[0], cy + b[1], 0.034), 0.004, 2, (2, 2, 1)), variant=CLAY, dirt=0.3, ink=0.0032)
    q = h - 0.018
    rg = [(q, 0), (0, q), (-q, 0), (0, -q)]
    for a, b in zip(rg, rg[1:] + rg[:1]):
        fr.put(m, S.sweep([(-0.0065, -0.013), (0.0065, -0.013), (0.0065, 0.013), (-0.0065, 0.013)], [(cx + a[0], cy + a[1], 0.0145), (cx + (a[0] + b[0]) / 2, cy + (a[1] + b[1]) / 2, 0.0145), (cx + b[0], cy + b[1], 0.0145)], (0, 0, 1)), variant=CLAY, dirt=0.3, ink=0.0026)
    t = np.linspace(0, math.tau, 21)
    fr.put(m, S.sweep([(-0.006, -0.013), (0.006, -0.013), (0.006, 0.013), (-0.006, 0.013)], np.stack([cx + 0.03 * np.cos(t), cy + 0.03 * np.sin(t), np.full(21, 0.0145)], 1), (0, 0, 1)), variant=CLAY, dirt=0.3, ink=0.0026)


for z, o in ((T, 1), (-LEN, -1)):
    m = ros if o > 0 else mesh("roster")
    fr = Frame((0, 6.42, z), (0, 0, o))
    for row, n in enumerate((5, 3)):
        for i in range(n):
            block(fr, m, (i - (n - 1) / 2) * 0.206, 0.1 + row * 0.206)
        w, y = n * 0.103 + 0.003, row * 0.206
        lower = n * 0.103 + 0.003
        for a, b in (((-w - 0.035, y - 0.038 if row == 0 else y + 0.171), (w + 0.035, y if row == 0 else y + 0.209 + 0.0)),) if row == 0 else ():
            fr.put(m, S.box((*a, -0.002), (*b, 0.028), 0.004, 2, (6, 1, 1)), variant=THING["white"], dirt=0.3, ink=0.004)
        for s in (-1, 1):
            a, b = sorted((s * w, s * (w + 0.035)))
            fr.put(m, S.box((a, y, -0.002), (b, y + 0.205, 0.028), 0.004, 2, (1, 3, 1)), variant=THING["white"], dirt=0.3, ink=0.004)
        nxt = 0.0 if row else 3 * 0.103 + 0.003
        for s in (-1, 1) if row == 0 else (0,):
            a, b = sorted((s * nxt, s * (w + 0.035))) if s else (-w - 0.035, w + 0.035)
            fr.put(m, S.box((a, y + 0.205, -0.002), (b, y + 0.24, 0.028), 0.004, 2, (4, 1, 1)), variant=THING["white"], dirt=0.3, ink=0.004)

# ---- shade cast by the other files' parts -------------------------------------------------------------------------------------------
for s in (-1, 1):
    a, b = np.array([0, yr(0)]), np.array([s * EAVE, yr(EAVE)])
    slab = [a, b, b + [0, 0.02], a + [0, 0.02]]
    near.add(S.prism(slab[:: 1 if s < 0 else -1], ZB, 0.0))
    nearF.add(S.prism(slab[:: 1 if s < 0 else -1], 0.0, ZF))
    c, d = np.array([0, yp(0)]), np.array([s * (pc + 0.5), yp(pc + 0.5)])
    slab = [c, d, d + [0, 0.02], c + [0, 0.02]]
    nearF.add(S.prism(slab[:: 1 if s < 0 else -1], T, cz + 0.45))
near.add(S.box((-9, -0.05, -LEN - 3), (9, 0.0, 0.0)))
nearF.add(S.box((-9, -0.05, 0.0), (9, 0.0, 6)))
near.add(S.box((-3.6, FL, ZI), (3.6, FL + 0.4, -11.5)))  # stage
near.add(S.box((-XI, FL, -3.9), (-XI + 0.82, FL + 0.74, -0.9)))  # buffet
chairs = S.Mesh("chairs")
for z in (-4.6, -5.55, -6.5, -7.45, -8.4, -9.35):
    for xc in (-4.1, -3.5, -2.9, -2.3, -1.7, -1.1, 1.1, 1.7, 2.3, 2.9, 3.5, 4.1):
        chairs.add(S.box((xc - 0.24, FL + 0.005, z - 0.24), (xc + 0.24, FL + 0.5, z + 0.24)))

obs = {
    "cat": cat.build([near, tiles], reach=0.7, rays=30),
    "beton": grey.build([near, cat], reach=0.2, rays=10),
    "cor": cor.build(reach=0.06),
    "bata": bata.build([grey], reach=0.02, rays=10, sharp=50),
    "cor-struktur": frame.build(reach=0.05),
    "tulangan": bars.build([frame], reach=0.02, sharp=50),
    "granit": tiles.build([cat, near, chairs], reach=0.55, rays=24, sharp=50),
    "batu": stones.build([near, cat], reach=0.12, rays=12, sharp=50),
    "plafon": plafon.build([cat], reach=0.5, rays=24, sharp=50),
    "roster": mesh("roster").build(reach=0.05, rays=12),
    "cat-depan": catF.build([nearF, tilesF, stonesF], reach=0.7, rays=30),
    "beton-depan": greyF.build([nearF, catF], reach=0.2, rays=10),
    "granit-depan": tilesF.build([catF, nearF], reach=0.4, rays=20, sharp=50),
    "batu-depan": stonesF.build([nearF, catF], reach=0.12, rays=12, sharp=50),
    "plafon-depan": plafonF.build([catF], reach=0.4, rays=20, sharp=50),
    "roster-depan": ros.build(reach=0.05, rays=12),
}
one = (1.0, 1.0, 1.0)
base = {"cat": ("cat", (1.2, 1.2), (0.95, 0.86, 0.68), 0.8), "beton": ("beton", (1, 1), one, 0.8), "cor": ("cor", (0.6, 0.6), one, 0.8), "bata": ("bata", (0.4, 0.4), one, 0.8), "cor-struktur": ("cor", (0.6, 0.6), one, 0.8), "granit": ("granit", (1.2, 1.2), one, 0.3), "batu": ("batu", (0.6, 0.6), (0.6, 0.6, 0.62), 0.7), "plafon": ("cat", (1.2, 1.2), one, 0.8), "roster": ("cat", (1.2, 1.2), (0.65, 0.33, 0.22), 0.8), "tulangan": ("beton", (0.1, 0.1), (0.4, 0.3, 0.25), 0.6)}
finish(OUT, obs, {k: base[k.replace("-depan", "")] for k in obs}, BLEND)
