"""Gedung aula, 2 of 5: spandek roof with ridge cap and screws, channel purlins, bolted angle trusses on the wall
columns, fascias, box gutters, downpipes, ceiling hangers; for the whole building the roof over the front and the porch.
Run: blender -b --factory-startup -P aula_atap.py -- <files/atap.glb> <out.blend>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from aula import *

OUT, BLEND = plant.start()
rng, rf = np.random.default_rng(211), np.random.default_rng(212)
M = {}
mesh = lambda n: M.setdefault(n, S.Mesh(n))
STEEL, WHITE, GREY, RUBBER, IRON = (THING[n] for n in "steel white grey rubber iron".split())
cosp, sinp = math.cos(PITCH), math.sin(PITCH)

# ---- ribbed sheets ----------------------------------------------------------------------------------------------------------
PITCH_R = 0.2
RIB = [(0.0, 0), (0.015, 0.027), (0.037, 0.027), (0.052, 0), (0.092, 0), (0.098, 0.004), (0.108, 0.004), (0.114, 0), (0.146, 0), (0.152, 0.004), (0.162, 0.004), (0.168, 0)]
WIDE = 5 * PITCH_R


def profile(z0, z1, start):
    """(z, height) of the ribs between z0 and z1; ribs count from `start`."""
    k0, k1 = int(np.floor((z0 - start) / PITCH_R)) - 1, int(np.ceil((z1 - start) / PITCH_R)) + 1
    pts = np.array([(start + (k * PITCH_R) + a, h) for k in range(k0, k1) for a, h in RIB])
    ends = [(z, np.interp(z, pts[:, 0], pts[:, 1])) for z in (z0, z1)]
    keep = pts[(pts[:, 0] > z0 + 1e-4) & (pts[:, 0] < z1 - 1e-4)]
    return np.concatenate([[ends[0]], keep, [ends[1]]])


def sheets(m, s, line, u0, u1, z0, z1, start, r, rows=8):
    """Sheets one metre wide on one slope: x = s * u, underside at line(u). Each laps one rib over the next."""
    k = int(np.floor((z0 - start) / WIDE))
    while start + k * WIDE < z1 - 1e-6:
        a, b = max(z0, start + k * WIDE), min(z1, start + (k + 1) * WIDE + 0.052)
        lap = start + (k + 1) * WIDE
        k += 1
        if b - a < 0.06:
            continue
        pr = profile(a, b, start)
        lift = np.where(pr[:, 0] > lap - 1e-6, 0.0016, 0.0) + 0.0004
        us = np.linspace(u0, u1 + r.normal(0, 0.004), rows)
        G = np.zeros((rows, len(pr), 3))
        for i, u in enumerate(us):
            n = pr[:, 1] + lift + 0.0012 * np.sin(pr[:, 0] * 2.1 + i * 1.7 + k)
            G[i] = np.stack([s * (u + n * sinp), line(u) + n * cosp, pr[:, 0]], 1)
        along = us / cosp
        uv = np.stack(np.broadcast_arrays(pr[:, 0][None], -along[:, None]), -1) + [r.random() * 0.2, r.random()]
        m.add(grid(G, uv, flip=s < 0), variant=r.random(), dirt=np.repeat(np.linspace(0.02, 0.3, rows), len(pr)) * r.uniform(0.6, 1.2), sheet=True, ink=0.004)


def screws(m, s, line, us, zs):
    head = S.lathe([(0.0105, 0), (0.0095, 0.0022), (0.0056, 0.003), (0.0052, 0.0075), (0, 0.008)], 6)
    up = np.array([s * sinp, cosp, 0])
    for u in us:
        for z in zs:
            m.add(S.move(head, np.array([s * u, line(u), z]) + up * 0.0276, S.facing(up)), variant=STEEL, dirt=0.35, ink=0.0014, sheet=True)


GORD = [0.35, 1.55, 2.75, 3.95, 5.15, 6.45]
START = ZB
for s in (-1, 1):
    sheets(mesh("spandek"), s, yr, 0.06, EAVE + 0.06, ZB, 0.0, START, rng)
    sheets(mesh("spandek-depan"), s, yr, 0.06, EAVE + 0.06, 0.0, ZF, START, rf)
    zs = np.arange(START + 0.026, ZF, 0.4)
    screws(mesh("benda-atap"), s, yr, GORD, zs[zs < -0.02])
    screws(mesh("benda-atap-depan"), s, yr, GORD, zs[zs > 0.02])


def ridge(m, top, z0, z1, r, wide=0.24, piece_=2.4, joint=0.0):
    """Folded cap in overlapping lengths; its rims are bent down between the ribs."""
    pts = [(-wide, -0.03), (-wide, 0), (-wide * 0.55, 0), (0, 0), (wide * 0.55, 0), (wide, 0), (wide, -0.03)]
    prof = np.array([(x, 0.034 / cosp - abs(x) * TAN + y) for x, y in pts])
    prof[3, 1] += 0.012
    z = z0 + joint
    cuts = [z0]
    while z + piece_ < z1 - 0.2:
        z += piece_
        cuts.append(z)
    cuts.append(z1)
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        zz = np.linspace(a - (0.12 if i else 0), b, 6)
        G = np.stack([np.stack([prof[:, 0], prof[:, 1] + top + (0.0025 if i % 2 else 0) + r.normal(0, 0.0006), np.full(len(prof), q)], 1) for q in zz[::-1]])
        m.add(grid(G, shift=r.random(2)), variant=r.random(), dirt=0.1, sheet=True, ink=0.005)


ridge(mesh("spandek"), yr(0), ZB - 0.01, 0.0, rng)
ridge(mesh("spandek-depan"), yr(0), 0.0, ZF + 0.01, rf)
zs = np.arange(START + 0.226, ZF, 0.8)
for s in (-1, 1):
    screws(mesh("benda-atap"), s, lambda u: yr(u) + 0.009, [0.2], zs[zs < -0.02])
    screws(mesh("benda-atap-depan"), s, lambda u: yr(u) + 0.009, [0.2], zs[zs > 0.02])

# ---- purlins: C 125 x 50 x 20 on cleats, tie rods between them ----------------------------------------------------------------------
besi = mesh("besi")
C = S.fold([(0.046, 0.02), (0.046, 0.001), (0.0, 0.001), (0.0, G_H - 0.001), (0.046, G_H - 0.001), (0.046, G_H - 0.02)], 0.0028)
runs = np.linspace(ZB + 0.03, ZF - 0.03, 11)
for s in (-1, 1):
    up = np.array([s * sinp, cosp, 0])
    for u in GORD:
        base = np.array([s * u, yr(u), 0]) - up * (G_H + 0.003)
        besi.add(S.sweep(C * [s, 1], np.stack([np.full(11, base[0]), np.full(11, base[1]), runs], 1), up), dirt=0.12, ink=0.005)
    for z in (-2.3, -5.9, -8.8, -11.9):
        for u, v in zip(GORD, GORD[1:]):
            q = lambda w: np.array([s * w, yr(w), z]) - up * 0.06
            besi.add(S.tube([q(u), q(v)], 0.005, 6), dirt=0.2, ink=0.002)


def angles(m, a, b, leg=0.06, t=0.006, gap=0.004, rest=0.0, **kw):
    """Two angle irons back to back on a gusset, from a to b in a plane of constant z. rest: moves the pair sideways."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = unit(b - a)
    up = np.array([-d[1], d[0], 0])
    if up[1] < 0:
        up = -up
    for g in (-1, 1):
        L = np.array([(0, 0), (leg, 0), (leg, t), (t, t), (t, leg), (0, leg)]) + [gap, -leg / 2]
        m.add(S.sweep(L * [g, 1], [a + up * rest, (a + b) / 2 + up * rest, b + up * rest], up), dirt=0.12, ink=0.004, **kw)


def plate_(m, pts, z, t=0.008):
    m.add(S.prism(pts, z - t / 2, z + t / 2), dirt=0.2, ink=0.003)


YB = WTOP + 0.062  # middle of the bottom chord
NODES = [0.0, 1.3, 2.6, 3.9, 5.1]
yt = lambda x: yr(x) - (G_H + 0.006 + 0.031) / cosp  # middle of the top chord
baut = mesh("baut")
for z in TRUSS:
    fine = z == TRUSS[0]
    for s in (-1, 1):
        p = lambda x, y: np.array([s * x, y, z])
        angles(besi, p(0.02, yt(0.02)), p(6.68, yt(6.68)))
        angles(besi, p(0.0, YB), p(5.93, YB), 0.05, 0.005)
        for i, x in enumerate(NODES):
            if i or s > 0:
                angles(besi, p(x, YB), p(x, yt(x)), 0.04, 0.004)
            if i:
                angles(besi, p(x, yt(x) - 0.02), p(NODES[i - 1], YB + 0.02), 0.045 if i > 2 else 0.04, 0.004)
        for i, x in enumerate(NODES):
            w = 0.13
            low = [(x - w, YB - 0.03), (x + w * 0.7, YB - 0.03), (x + w * 0.7, YB + 0.05), (x + 0.05, YB + 0.13), (x - 0.05, YB + 0.13), (x - w, YB + 0.07)]
            t_ = yt(x)
            high = [(x - w * 0.8, yt(max(0, x - w * 0.8)) + 0.03 if x else t_ - 0.02), (x + w, yt(x + w) + 0.03), (x + w, yt(x + w) - 0.05), (x + 0.04, t_ - 0.16), (x - 0.07, t_ - 0.16), (x - w * 0.8, t_ - 0.07)][::-1]
            for poly in (low, high):
                if i == 0 and s < 0:
                    continue
                if i == 0:
                    poly = [(-w, YB - 0.03), (w, YB - 0.03), (w, YB + 0.06), (0.05, YB + 0.14), (-0.05, YB + 0.14), (-w, YB + 0.06)] if poly is low else [(-w, t_ - 0.11), (0.0, t_ - 0.19), (w, t_ - 0.11), (w, yt(w) + 0.03), (0, t_ + 0.035), (-w, yt(w) + 0.03)]
                q = np.array(poly) * [s, 1]
                plate_(besi, q if s > 0 else q[::-1], z)
            if fine:
                spots_ = [(x - 0.09, YB - 0.003), (x + 0.06, YB - 0.003), (x, YB + 0.085), (x + 0.09, yt(x + 0.09)), (x - 0.07 if x else 0.0, yt(max(0, x - 0.07))), (x, t_ - 0.1)]
                for bx, by in spots_:
                    for g in (1,):
                        baut.add([S.move(q, (s * bx, by, z + 0.0095), S.facing((0, 0, g))) for q in S.bolt(0.0095, 0.007, 0.014, 0.006, 0.006)], variant=STEEL, dirt=0.3, ink=0.0016)
        # heel: gusset, base plate on the ring beam, anchor bolts
        heel = [(5.62, YB - 0.035), (6.0, YB - 0.035), (6.0, yt(6.0) + 0.02), (5.62, yt(5.62) + 0.02)]
        q = np.array(heel) * [s, 1]
        plate_(besi, q if s > 0 else q[::-1], z)
        besi.add(S.box((min(s * 5.8, s * 5.985), WTOP + 0.002, z - 0.11), (max(s * 5.8, s * 5.985), WTOP + 0.016, z + 0.11), 0.002), dirt=0.25, ink=0.003)
        besi.add(S.prism([(s * 5.84, WTOP + 0.016), (s * 5.95, WTOP + 0.016), (s * 5.95, YB), (s * 5.84, YB)][:: s], z - 0.006, z + 0.006), ink=0.002)
        for dz in (-0.075, 0.075):
            baut.add([S.move(q_, (s * 5.845, WTOP + 0.016, z + dz)) for q_ in S.bolt(0.011, 0.009, 0.017, 0.022, 0.007)], variant=STEEL, dirt=0.35, ink=0.0018)
        up = np.array([s * sinp, cosp, 0])
        for u in GORD:  # cleats hold the purlins upright
            c = np.array([s * u, yr(u), z]) - up * (G_H + 0.003)
            v = np.array([s * cosp, -sinp, 0])
            besi.add(S.sweep([(0, 0), (0.006, 0), (0.006, 0.1), (0, 0.1)], [c - v * 0.008 + [0, 0, -0.03], c - v * 0.008, c - v * 0.008 + [0, 0, 0.03]], up), dirt=0.2, ink=0.002)

# ceiling frame: galvanised hollow rails on hangers, seen in the cut
gal = mesh("rangka-plafon")
for x in (-5.0, -3.8, -2.62, 2.62, 3.8, 5.0):
    gal.add(S.box((x - 0.02, PLAFON + 0.013, ZI), (x + 0.02, PLAFON + 0.053, -0.004), 0.002, 1, (1, 1, 6)), variant=STEEL, dirt=0.1, ink=0.003)
    for z in (-0.45, -1.7, -4.9, -9.0, -12.6):
        gal.add(S.tube([(x, PLAFON + 0.05, z), (x, WTOP + 0.03, z)], 0.004, 6), variant=STEEL, dirt=0.2, ink=0.0018)
for z in (-0.35, -1.25, -1.95):
    gal.add(S.box((-XI + 0.005, PLAFON + 0.0535, z - 0.02), (XI - 0.005, PLAFON + 0.0935, z + 0.02), 0.002, 1, (8, 1, 1)), variant=STEEL, dirt=0.1, ink=0.003)

# ---- fascias and gutters ----------------------------------------------------------------------------------------------------------------
papan, talang = mesh("papan"), mesh("talang")
FACE = EAVE + 0.015
ye = yr(EAVE)
trough = S.fold([(0.0, 0.11), (0.0, 0.0), (0.125, 0.0), (0.138, 0.098), (0.152, 0.104), (0.152, 0.092)], 0.002)
zz = np.linspace(ZB, ZF, 12)
for s in (-1, 1):
    n = len(zz)
    V, F, UV = S.sweep([(0, -0.2), (0.018, -0.2), (0.018, -0.004), (0, -0.004)], np.stack([np.full(n, 0.0), np.full(n, ye), zz], 1), (0, 1, 0))
    V[:, 0] = s * (EAVE - 0.004 + np.abs(V[:, 0]))
    papan.add((V, F, UV), variant=0.0, dirt=0.12, ink=0.006)
    V, F, UV = S.sweep(trough, np.stack([np.full(n, 0.0), np.full(n, ye - 0.125), zz], 1), (0, 1, 0))
    V[:, 0] = s * (FACE + np.abs(V[:, 0]))
    talang.add((V, F, UV), variant=0.25, dirt=0.2, ink=0.005)
    for z in (ZB + 0.001, ZF - 0.001):
        m = talang if z < 0 else mesh("talang-depan")
        a = np.array([(0, 0), (0.125, 0), (0.138, 0.098), (0, 0.108)]) * [s, 1] + [s * FACE, ye - 0.125]
        m.add(S.prism(a if s > 0 else a[::-1], z - 0.001, z + 0.001), variant=0.25, dirt=0.2, ink=0.003)
    for z in np.arange(ZB + 0.35, ZF - 0.1, 0.95):
        m = talang if z < 0 else mesh("talang-depan")
        strap = [(-0.001, 0.112), (-0.001, 0.13), (0.156, 0.108), (0.156, 0.09)]
        V, F, UV = S.sweep([(-0.011, -0.0012), (0.011, -0.0012), (0.011, 0.0012), (-0.011, 0.0012)], [(0, y + ye - 0.125, x) for x, y in strap], (0, 0, 1) if False else (1, 0, 0))
        Q = np.stack([s * (FACE + V[:, 2]), V[:, 1], z + V[:, 0]], 1)
        m.add((Q, F, UV), variant=0.5, dirt=0.25, ink=0.002)
    # downpipes with their outlets, bends and straps
    for z in (-13.35, -0.62):
        for x_ in ((0,),):
            pts = [(s * (FACE + 0.065), ye - 0.122, z), (s * (FACE + 0.065), ye - 0.3, z), (s * (HW + 0.075), ye - 0.86, z), (s * (HW + 0.075), 0.32, z), (s * (HW + 0.075), 0.12, z), (s * (HW + 0.25), 0.075, z)]
            run = S.bend(pts, 0.09, 6, 0.4)
            mesh("benda-atap").add(S.tube(run, 0.044, 16, up=(0, 0, 1)), variant=WHITE, dirt=np.repeat(np.clip(0.4 - run[:, 1] * 0.3, 0.1, 0.4), 16), ink=0.005)
        for y in (0.9, 2.2, 3.5, 4.5):
            t = np.linspace(-1.9, 1.9, 13)
            c = np.array([s * (HW + 0.075), y, z])
            arc = [c + [s * 0.0462 * math.cos(a), 0, 0.0462 * math.sin(a)] for a in t]
            arc = [c + [-s * 0.075, 0, -0.085], c + [-s * 0.068, 0, -0.05], *arc, c + [-s * 0.068, 0, 0.05], c + [-s * 0.075, 0, 0.085]]
            mesh("benda-atap").add(S.sweep([(-0.0012, -0.012), (0.0012, -0.012), (0.0012, 0.012), (-0.0012, 0.012)], arc, (0, 1, 0)), variant=STEEL, dirt=0.3, ink=0.002)
        for y in (1.55, 3.05):  # sockets
            c = np.array([s * (HW + 0.075), y, z])
            mesh("benda-atap").add(S.move(S.lathe([(0.0442, 0), (0.049, 0.001), (0.049, 0.085), (0.0442, 0.09)], 16), c), variant=WHITE, dirt=0.25, ink=0.003, sheet=True)


def rake(mb, mt, line, half, z, o, r, high=0.24, x0=0.0):
    """Fascia board under the sheets' edge at z, facing o along z, with a folded metal trim over it."""
    top = lambda u: line(u) + 0.012
    for s in (-1, 1):
        us = np.linspace(x0, half, 9)
        ring_ = np.array([[(s * u, top(u) - high, d), (s * u, top(u) - high, d + o * 0.018), (s * u, top(u), d + o * 0.018), (s * u, top(u), d)] for u, d in zip(us, np.full(9, z))])
        V = ring_.reshape(-1, 3)
        F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(8) for j in range(4)] + [(3, 2, 1, 0), (32, 33, 34, 35)]
        piece = S.right_way_out(V, F, S.unwrap(V, F, r.random(2)))
        mb.add(piece, variant=0.0, dirt=0.14, ink=0.007)
        prof = [(-0.16, 0.038), (-0.02, 0.038), (0.0235, 0.036), (0.0235, -0.05), (0.03, -0.058)]
        G = np.array([[(s * u, top(u) - 0.012 + y / cosp, z + o * d) for d, y in prof] for u in np.linspace(x0, half + 0.03, 9)])
        g = grid(G, shift=r.random(2))
        n = np.cross(g[0][g[1][0][1]] - g[0][g[1][0][0]], g[0][g[1][0][3]] - g[0][g[1][0][0]])
        mt.add(g if n[1] > 0 else grid(G, flip=True), variant=r.random(), dirt=0.12, sheet=True, ink=0.004)


rake(papan, mesh("spandek"), yr, EAVE + 0.02, ZB, -1, rng)
rake(mesh("papan-depan"), mesh("spandek-depan"), yr, EAVE + 0.02, ZF, 1, rf)

# ---- porch roof -----------------------------------------------------------------------------------------------------------------------------
pc, cz, b1 = PORCH["col"], PORCH["colz"], PORCH["beam1"]
yp = lambda x: b1 + 0.11 + (pc + 0.13 - abs(x)) * TAN
PE, PZ = pc + 0.52, cz + 0.45
for s in (-1, 1):
    sheets(mesh("spandek-depan"), s, yp, 0.05, PE + 0.05, T, PZ, T - 0.013, rf, 5)
    pz_ = np.arange(T + 0.19, PZ, 0.4)
    screws(mesh("benda-atap-depan"), s, yp, [0.3, 1.25, 2.2], pz_)
    up = np.array([s * sinp, cosp, 0])
    for u in (0.3, 1.25, 2.2):
        c = np.array([s * u, yp(u), 0]) - up * 0.032
        mesh("besi-depan").add(S.sweep([(-0.03, -0.03), (0.03, -0.03), (0.03, 0.03), (-0.03, 0.03)], [(c[0], c[1], z) for z in np.linspace(T, PZ - 0.02, 5)], up), dirt=0.12, ink=0.004)
    V, F, UV = S.sweep([(0, -0.16), (0.018, -0.16), (0.018, -0.004), (0, -0.004)], [(0, yp(PE), z) for z in np.linspace(T, PZ, 5)], (0, 1, 0))
    V[:, 0] = s * (PE + 0.03 + np.abs(V[:, 0]))
    mesh("papan-depan").add((V, F, UV), variant=0.0, dirt=0.12, ink=0.005)
ridge(mesh("spandek-depan"), yp(0), T, PZ + 0.01, rf, 0.2)
rake(mesh("papan-depan"), mesh("spandek-depan"), yp, PE + 0.05, PZ, 1, rf, 0.18)
# flashing where the porch roof meets the wall
for s in (-1, 1):
    G = np.array([[(s * u, yp(u) + 0.13, T + 0.003), (s * u, yp(u) + 0.045, T + 0.004), (s * u, yp(u) + 0.036, T + 0.13)] for u in np.linspace(0, PE + 0.05, 7)])
    g = grid(G)
    n = np.cross(g[0][g[1][0][1]] - g[0][g[1][0][0]], g[0][g[1][0][3]] - g[0][g[1][0][0]])
    mesh("spandek-depan").add(g if n[2] > 0 else grid(G, flip=True), variant=0.4, dirt=0.15, sheet=True, ink=0.003)

near = S.Mesh("near")
near.add(S.box((-HW, 4.6, -LEN), (HW, WTOP, 0.0)))
nearF = S.Mesh("nearF")
nearF.add(S.box((-HW, 0, -0.5), (HW, WTOP + 0.2, T)))
nearF.add(S.box((-pc - 0.13, 3.3, T), (pc + 0.13, b1, cz + 0.11)))
A = dict(reach=0.15, rays=10)
obs = {k: m.build([near] if not k.endswith("depan") else [nearF], **({"reach": 0.3, "rays": 14, "sharp": 30} if "spandek" in k else {**A, "sharp": 40})) for k, m in M.items()}
z_ = ("spandek", (1.0, 1.0), (0.9, 0.9, 0.9), 0.4)
b_ = ("besi", (0.8, 0.8), (0.7, 0.72, 0.75), 0.5)
c_ = ("cat", (1.2, 1.2), (0.85, 0.85, 0.83), 0.6)
finish(OUT, obs, {k: z_ if "spandek" in k or "talang" in k else b_ if "besi" in k else c_ for k in obs}, BLEND)
