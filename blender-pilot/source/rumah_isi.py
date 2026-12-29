"""Main house, 4 of 5: what stands in the living room. Everything is modelled where it belongs; the component carries
the loose pieces out. Run: blender -b --factory-startup -P rumah_isi.py -- <files dir> <out.blend>"""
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
rng = np.random.default_rng(51)
G = THING
OAK, DARK, TEAK = 0.0625, 0.1875, 0.4375  # woods (n/16)
ZB_, SX = Z0 + T, X0 + T
M = {}
mesh = lambda name: M.setdefault(name, S.Mesh(name))


def turned(at, outline, sides=20):
    return S.move(S.lathe(outline, sides), at)


def leg(m, x, z, y0, y1, r0, r1, kind, lean=(0, 0), sides=14):
    """Round tapered leg from the floor (r0) up to y1 (r1)."""
    path = np.array([(x + lean[0] * (1 - k), y0 + (y1 - y0) * k, z + lean[1] * (1 - k)) for k in np.linspace(0, 1, 5)])
    V, F, UV = S.tube(path, 1.0, sides, up=(0, 0, 1), wave=np.linspace(r0, r1, 5))
    m.add((V, F, UV), variant=kind, dirt=np.repeat([0.3, 0.05, 0, 0, 0], sides), ink=0.003)


# ---- sofa and armchair ------------------------------------------------------------------------------------------------------------
def cushion(lo, hi, r, puff, axis, sag=0.0, cuts=(9, 3, 8)):
    V, F, UV = soft_box(lo, hi, r, 4, puff, cuts, axis)
    V, F, UV = rough((V, F, UV), 0.006, rng, 5.5)
    mid, half_ = (np.asarray(lo) + hi) / 2, (np.asarray(hi) - lo) / 2
    q = (V - mid) / half_
    if sag:
        V[:, 1] -= sag * np.exp(-(q[:, 0] ** 2 + q[:, 2] ** 2) * 2.2) * (q[:, 1] > 0)
    return V, F, UV


def piping(lo, hi, r, axis, puff=0.0, thick=0.0045):
    """Cord sewn round a cushion where its two halves meet."""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    a, b = [k for k in range(3) if k != axis]
    mid = (lo + hi) / 2
    pts = []
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        p = mid.copy()
        p[a] += sx * (hi[a] - lo[a]) / 2
        p[b] += sy * (hi[b] - lo[b]) / 2
        pts.append(p)
    start = (pts[0] + pts[1]) / 2
    path = S.bend([start, pts[1], pts[2], pts[3], pts[0], start], r * 1.25, 7, 0.08)
    up = np.eye(3)[axis]
    return S.tube(path, thick, 6, up=up)


def tilt(piece, about, a):
    """Turns a piece about the x axis through `about`."""
    c, s = math.cos(a), math.sin(a)
    V = (piece[0] - about) @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]]) + about
    return V, piece[1], piece[2]


def couch(name, at, out, W, D, seats, colour):
    cloth, wood = mesh(f"{name}-kain"), mesh(f"{name}-kayu")
    fr = Frame(at, out)
    K = dict(variant=colour, ink=0.007)
    arm, legh, base, arm_h, back_h, back_t = 0.17, 0.1, 0.2, 0.62, 0.86, 0.17
    wi, seat = W - 2 * arm, legh + base
    # frame: base with a front rail, padded arms, back
    fr.put(cloth, S.box((-W / 2 + 0.012, legh, -D / 2 + 0.01), (W / 2 - 0.012, seat, D / 2 - 0.03), 0.02, 3, (8, 2, 4)), dirt=0.12, **K)
    for s in (-1, 1):
        lo, hi = sorted((s * W / 2, s * (W / 2 - arm)))
        box = ((lo, legh - 0.004, -D / 2), (hi, arm_h, D / 2))
        fr.put(cloth, rough(soft_box(*box, 0.055, 5, 0.012, (2, 6, 8), 0), 0.003, rng, 6), **K)
        for x in (lo + 0.012, hi - 0.012):  # cord round the front of the arm
            pass
        r = 0.045
        cord = S.bend([(lo + 0.02, legh + 0.01, D / 2 - 0.004), (lo + 0.02, arm_h - 0.02, D / 2 - 0.004), (hi - 0.02, arm_h - 0.02, D / 2 - 0.004), (hi - 0.02, legh + 0.01, D / 2 - 0.004)], r, 7, 0.08)
        fr.put(cloth, S.tube(cord, 0.0045, 6, up=(0, 0, 1)), variant=colour, dirt=0.18, ink=0.0016)
    fr.put(cloth, rough(soft_box((-wi / 2 - 0.01, seat - 0.05, -D / 2), (wi / 2 + 0.01, back_h, -D / 2 + back_t), 0.05, 5, 0.012, (10, 5, 2), 2), 0.003, rng, 5), **K)
    cw = wi / seats
    for i in range(seats):
        cx = -wi / 2 + cw * (i + 0.5)
        lo, hi = (cx - cw / 2 + 0.003, seat - 0.005, -D / 2 + back_t - 0.02), (cx + cw / 2 - 0.003, seat + 0.135, D / 2 + 0.004)
        fr.put(cloth, cushion(lo, hi, 0.045, 0.022, 1, 0.012), **K)
        for y in (0.024, 0.116):
            q = ((lo[0], seat + y - 0.005, lo[2]), (hi[0], seat + y + 0.005, hi[2]))
            fr.put(cloth, piping(*q, 0.03, 1), variant=colour, dirt=0.18, ink=0.0016)
        lo, hi = np.array([cx - cw / 2 + 0.008, seat + 0.13, -D / 2 + back_t - 0.015]), np.array([cx + cw / 2 - 0.008, seat + 0.57, -D / 2 + back_t + 0.13])
        piv = np.array([0, seat + 0.13, -D / 2 + back_t])
        fr.put(cloth, tilt(cushion(lo, hi, 0.05, 0.035, 2, 0, (9, 8, 3)), piv, -0.15), **K)
        fr.put(cloth, tilt(piping(lo + [0.002, 0.002, 0], hi - [0.002, 0.002, 0], 0.045, 2), piv, -0.15), variant=colour, dirt=0.18, ink=0.0016)
    for sx in (-1, 1):
        for sz in (-1, 1):
            V, F, UV = S.tube(np.array([(sx * (W / 2 - 0.075 + 0.012 * (1 - k)), legh * k, sz * (D / 2 - 0.08 + 0.012 * (1 - k))) for k in np.linspace(0, 1, 4)]), 1.0, 14, up=(0, 0, 1), wave=np.linspace(0.015, 0.025, 4))
            fr.put(wood, (V, F, UV), variant=DARK, dirt=0.15, ink=0.003)
    return fr


zs = ZB_ + 0.44
fr = couch("sofa", (-0.95, FL, zs), (0, 0, 1), 2.0, 0.84, 2, CLOTH["teal"])
for cx, w, colour, lean, yaw, roll in ((-0.6, 0.41, "mustard", -0.34, 0.22, 0.09), (0.62, 0.39, "cream", -0.36, -0.2, -0.1)):
    n = 15  # throw pillow: two skins that meet in a pinched seam with pointed corners
    g = np.linspace(-1, 1, n)
    u, v = np.meshgrid(g, g)
    pinch = 1 - 0.07 * (1 - np.abs(np.where(np.abs(u) > np.abs(v), v, u)) ** 2)
    puff = 0.075 * (np.clip(1 - u**2, 0, 1) * np.clip(1 - v**2, 0, 1)) ** 0.42
    q = np.arange(n * n).reshape(n, n)
    for side in (-1, 1):
        P = np.stack([u * pinch * w / 2, v * pinch * w / 2, side * puff], -1).reshape(-1, 3)
        P[:, 2] += rng.normal(0, 0.0012, len(P)) * (np.abs(P[:, 2]) > 0.02)
        c, s = math.cos(roll), math.sin(roll)
        P = P @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
        c, s = math.cos(lean), math.sin(lean)
        P = P @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
        c, s = math.cos(yaw), math.sin(yaw)
        P = P @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]) + [cx, 0.64, 0.035]
        F = [(q[i, j], q[i, j + 1], q[i + 1, j + 1], q[i + 1, j]) for i in range(n - 1) for j in range(n - 1)]
        F = [tuple(int(x) for x in (f if side > 0 else f[::-1])) for f in F]
        UV = [[(u.flat[i] * w / 2, v.flat[i] * w / 2) for i in f] for f in F]
        fr.put(mesh("sofa-kain"), (P, F, UV), variant=CLOTH[colour], sheet=True, ink=0.005)
couch("kursi", (-1.92, FL, -2.925), (1, 0, 0), 0.8, 0.78, 1, CLOTH["rust"])

# ---- coffee table ----------------------------------------------------------------------------------------------------------------------
wood, stuff = mesh("meja-kayu"), mesh("meja-benda")
cx, cz, top = -1.05, -3.85, FL + 0.4375
for i in range(4):  # four boards glued up, one soft edge all round
    z0, z1 = cz - 0.29 + i * 0.145, cz - 0.29 + (i + 1) * 0.145
    timber(wood, (cx - 0.5, top - 0.0165, (z0 + z1) / 2), (cx + 0.5, top - 0.0165, (z0 + z1) / 2), 0.1446, 0.033, OAK, soft=0.004, every=0.25, rng=rng, ink=0.004)
for z in (cz - 0.215, cz + 0.215):
    timber(wood, (cx - 0.4, top - 0.062, z), (cx + 0.4, top - 0.062, z), 0.02, 0.058, OAK, ink=0.004)
for x in (cx - 0.42, cx + 0.42):
    timber(wood, (x, top - 0.062, cz - 0.2), (x, top - 0.062, cz + 0.2), 0.02, 0.058, OAK, ink=0.004)
for i in range(7):
    z = cz - 0.18 + i * 0.06
    timber(wood, (cx - 0.43, FL + 0.135, z), (cx + 0.43, FL + 0.135, z), 0.044, 0.014, OAK, rng=rng, ink=0.003)
for x in (cx - 0.4, cx + 0.4):
    timber(wood, (x, FL + 0.119, cz - 0.215), (x, FL + 0.119, cz + 0.215), 0.03, 0.02, OAK, ink=0.003)
for sx in (-1, 1):
    for sz in (-1, 1):
        leg(wood, cx + sx * 0.425, cz + sz * 0.22, FL, top - 0.033, 0.014, 0.024, DARK, (sx * 0.035, sz * 0.02))
mug = [(0, 0.004), (0.028, 0.004), (0.029, 0.0), (0.034, 0.002), (0.0375, 0.03), (0.038, 0.09), (0.0366, 0.0925), (0.035, 0.09), (0.0345, 0.074), (0.0, 0.074)]
at = np.array([-1.3, top, -3.78])
stuff.add(turned(at, mug[:-1] + [(0.0, 0.0735)], 26), variant=G["blue"], ink=0.002)
stuff.add(turned(at, [(0, 0.0735), (0.0344, 0.0735), (0.0344, 0.0745), (0, 0.0745)], 26), variant=G["coffee"], ink=0)
stuff.add(S.tube(S.bend([(-1.3 + 0.035, top + 0.074, -3.78), (-1.3 + 0.066, top + 0.074, -3.78), (-1.3 + 0.064, top + 0.024, -3.78), (-1.3 + 0.034, top + 0.02, -3.78)], 0.02, 6), 0.0048, 8, up=(0, 0, 1)), variant=G["blue"], ink=0.0016)
stuff.add(turned(at + [0, 0.0, 0], [(0, 0), (0.052, 0.0), (0.056, 0.004), (0.05, 0.0045), (0, 0.004)], 24), variant=G["brass"], ink=0.0016)
for k, (h, w, d, v, a) in enumerate(((0.006, 0.24, 0.3, "cover", 0.12), (0.022, 0.2, 0.27, "book3", -0.06))):
    y = top + (0.0225 if k == 0 else 0)
    R = S.spin(a)
    c = np.array([-0.93, y, -3.87])
    stuff.add(S.move(S.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), 0.0012), c, R), variant=G[v], ink=0.0024)
    stuff.add(S.move(S.box((-w / 2 + 0.004, 0.0015, -d / 2 - 0.0006), (w / 2 + 0.0008, h - 0.0015, d / 2 + 0.0006)), c, R), variant=G["paper"], ink=0)
v0 = np.array([-0.7, top, -3.95])
stuff.add(turned(v0, [(0, 0.003), (0.034, 0.0), (0.044, 0.012), (0.053, 0.05), (0.05, 0.088), (0.032, 0.13), (0.0235, 0.155), (0.026, 0.178), (0.031, 0.186), (0.0285, 0.187), (0.022, 0.176), (0.02, 0.155), (0, 0.15)], 26), variant=G["ceramic"], ink=0.0028)
for i in range(7):
    a = i / 7 * math.tau + rng.normal(0, 0.2)
    r, h = 0.05 + 0.045 * rng.random(), 0.3 + 0.12 * rng.random()
    tip = v0 + [math.cos(a) * r, h, math.sin(a) * r]
    stuff.add(S.tube(S.bend([v0 + [math.cos(a) * 0.008, 0.15, math.sin(a) * 0.008], v0 + [math.cos(a) * r * 0.35, h * 0.7, math.sin(a) * r * 0.35], tip], 0.05, 5), 0.0019, 6), variant=G["stem"], ink=0.0008)
    out = unit(np.array([math.cos(a) * 0.7, 1.0, math.sin(a) * 0.7]))
    R = S.facing(out)
    for ring, (n, l, up_) in enumerate(((9, 0.031, 0.25), (7, 0.024, 0.75))):  # two rows of petals
        for p in range(n):
            t = p / n * math.tau + ring * 0.4 + rng.normal(0, 0.05)
            d, side = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
            pts = [(0.004, 0.0015, 0), (0.55 * l, 0.0065, 0.1), (l, 0.0045, 0.25), (l * 1.08, 0.0, 0.3)]
            P = np.array([d * u + side * w * s_ + [0, u * up_ + b * l * 0.2, 0] for u, w, b in pts for s_ in (-1, 1)])
            F = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(3)]
            F = F + [f[::-1] for f in F]
            stuff.add((P @ R.T + tip, F, S.unwrap(P, F)), variant=G["petal"] if i % 2 else G["flower"], sheet=True, ink=0)
    stuff.add(S.move(S.lathe([(0, 0), (0.008, 0.001), (0.0085, 0.006), (0.005, 0.011), (0, 0.012)], 10), tip, R), variant=G["brass"] if i % 2 else G["coffee"], ink=0.0006)
    d = np.array([math.cos(a + 1.2), 0.45, math.sin(a + 1.2)])
    b = v0 + [0, 0.19 + 0.05 * rng.random(), 0]
    side = unit(np.cross(d, [0, 1, 0]))
    P = np.array([b + d * u + side * w * s_ - [0, u * u * 5, 0] for u, w in ((0, 0.001), (0.03, 0.009), (0.06, 0.007), (0.085, 0)) for s_ in (-1, 1)])
    F = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(3)]
    stuff.add((P, F + [f[::-1] for f in F], S.unwrap(P, F + F)), variant=G["stem"], sheet=True, ink=0)

# ---- side table with a drawer, table lamp ----------------------------------------------------------------------------------------------------
wood, stuff = mesh("sisi-kayu"), mesh("sisi-benda")
c = np.array([1.85, FL, -1.0])
for i in range(3):
    z = -0.25 + (i + 0.5) * 0.5 / 3
    timber(wood, c + [-0.3, 0.537, z], c + [0.3, 0.537, z], 0.5 / 3 - 0.0004, 0.026, OAK, soft=0.004, rng=rng, ink=0.004)
for z in (-0.215, 0.205):
    timber(wood, c + [-0.25, 0.45, z], c + [0.25, 0.45, z], 0.018, 0.146, OAK, ink=0.004)
for x in (-0.255, 0.255):
    timber(wood, c + [x, 0.45, -0.205], c + [x, 0.45, 0.2], 0.018, 0.146, OAK, ink=0.004)
timber(wood, c + [-0.2, 0.455, 0.2185], c + [0.2, 0.455, 0.2185], 0.012, 0.112, OAK, soft=0.003, ink=0.003)
stuff.add(S.move(S.lathe([(0, 0), (0.006, 0.0), (0.006, 0.01), (0.014, 0.018), (0.013, 0.024), (0, 0.027)], 16), c + [0, 0.455, 0.2245], S.facing((0, 0, 1))), variant=G["brass"], ink=0.0018)
for sx in (-1, 1):
    for sz in (-1, 1):
        V, F, UV = S.box((sx * 0.262 - 0.019, 0.0, sz * 0.213 - 0.019), (sx * 0.262 + 0.019, 0.5245, sz * 0.213 + 0.019), 0.003, 1, (1, 4, 1))
        k = 0.62 + 0.38 * np.clip(V[:, 1] / 0.38, 0, 1)
        V[:, 0], V[:, 2] = sx * 0.262 + (V[:, 0] - sx * 0.262) * k, sz * 0.213 + (V[:, 2] - sz * 0.213) * k
        UV = [[(V[i][1], V[i][0] + V[i][2]) for i in f] for f in F]
        wood.add((V + c, F, UV), variant=OAK, dirt=np.clip(0.3 - V[:, 1], 0, 0.3), ink=0.004)
b = c + [0, 0.55, 0]
stuff.add(turned(b, [(0, 0), (0.062, 0), (0.064, 0.008), (0.05, 0.016), (0.062, 0.035), (0.09, 0.075), (0.097, 0.11), (0.086, 0.15), (0.05, 0.182), (0.026, 0.196), (0.022, 0.206), (0, 0.207)], 30), variant=G["ceramic"], ink=0.0035)
stuff.add(turned(b, [(0, 0.2), (0.015, 0.2), (0.015, 0.214), (0.009, 0.218), (0.009, 0.27), (0.016, 0.274), (0.016, 0.31), (0, 0.312)], 14), variant=G["brass"], ink=0.0016)
k = 36
sh = np.array([(r * (1 + 0.012 * (j % 2)) * math.cos(j / k * math.tau), y, r * (1 + 0.012 * (j % 2)) * math.sin(j / k * math.tau)) for y, r in ((0.27, 0.165), (0.273, 0.168), (0.37, 0.135), (0.468, 0.106), (0.472, 0.103), (0.37, 0.131), (0.273, 0.162)) for j in range(k)])
F = [(g * k + j, g * k + (j + 1) % k, ((g + 1) % 7) * k + (j + 1) % k, ((g + 1) % 7) * k + j) for g in range(7) for j in range(k)]
stuff.add((sh + b, F, S.unwrap(sh, F)), variant=G["shade"], ink=0.0035)
stuff.add(S.tube(S.bend([b + [0.0, 0.012, -0.06], b + [0, 0.01, -0.2], b + [0.02, 0.006, -0.262], b + [0.05, -0.3, -0.262], b + [0.16, -0.548, -0.28], b + [0.42, -0.546, 0.36], b + [0.485, -0.4, 0.42], b + [0.4945, -0.225, 0.42]], 0.05, 5, 0.06), 0.0035, 6, up=(0.3, 1, 0.1)), variant=G["black"], ink=0.0012)

# ---- fiddle-leaf fig -----------------------------------------------------------------------------------------------------------------------------
pot, leaves = mesh("tanaman-benda"), mesh("tanaman-daun")
c = np.array([1.95, FL, -5.45])
pot.add(turned(c, [(0, 0.0), (0.2, 0.0), (0.215, 0.014), (0.22, 0.034), (0.212, 0.036), (0.2, 0.018), (0, 0.016)], 36), variant=G["terracotta"], dirt=0.2, ink=0.004)
pot.add(turned(c, [(0, 0.016), (0.135, 0.016), (0.145, 0.026), (0.186, 0.33), (0.19, 0.34), (0.214, 0.343), (0.218, 0.35), (0.218, 0.408), (0.212, 0.416), (0.196, 0.416), (0.19, 0.408), (0.185, 0.37), (0, 0.37)], 40), variant=G["terracotta"], dirt=0.12, ink=0.006)
V, F, UV = S.lathe([(0, 0.372), (0.06, 0.39), (0.12, 0.386), (0.183, 0.378), (0.18, 0.36), (0, 0.36)], 30)
pot.add(rough((V + c, F, UV), 0.008, rng, 22), variant=G["earth"], ink=0)
stems = [S.bend([c + [0.0, 0.36, 0.0], c + [0.02, 0.8, 0.012], c + [-0.012, 1.2, 0.0], c + [0.03, 1.62, 0.02]], 0.3, 7, 0.06), S.bend([c + [0.015, 0.75, 0.01], c + [0.1, 0.98, 0.05], c + [0.13, 1.36, 0.08]], 0.1, 6, 0.06), S.bend([c + [-0.005, 0.95, 0.005], c + [-0.09, 1.12, 0.06], c + [-0.13, 1.42, 0.09]], 0.1, 6, 0.06)]
for i, s_ in enumerate(stems):
    n = len(s_)
    pot.add(S.tube(s_, 1.0, 10, up=(0.2, 0.1, 1), wave=np.linspace(0.016 if i == 0 else 0.01, 0.006, n) * (1 + 0.06 * rng.random(n))), variant=G["coffee"], dirt=0.3, ink=0.002)


def broad_leaf(base, d, size, droop, roll, hue):
    """Fiddle shape, midrib folded, rim wavy, tip hanging. Skin runs along +u."""
    d = unit(np.asarray(d, float))
    side = unit(np.cross(d, [0, 1, 0]))
    up_ = np.cross(side, d)
    side = side * math.cos(roll) + up_ * math.sin(roll)
    up_ = np.cross(side, d)
    U, W = np.linspace(0, 1, 9), np.linspace(-1, 1, 7)
    w = 0.33 * np.array([0.03, 0.34, 0.5, 0.52, 0.62, 0.82, 0.92, 0.7, 0.06])
    ph = rng.random() * 6
    P, uv = [], []
    for i, u in enumerate(U):
        for t in W:
            wave = 0.02 * math.sin(u * 13 + ph + (2 if t > 0 else 0)) * t * t
            bend_ = -droop * u * u
            P.append(base + size * (d * (u * (1 - 0.25 * droop * u)) + side * t * w[i] + up_ * (abs(t) * w[i] * 0.3 + wave + bend_)))
            uv.append((0.01 + u * 0.98, 0.5 + t * 0.485))
    q = lambda i, j: i * 7 + j
    F = [(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)) for i in range(8) for j in range(6)]
    leaves.add((np.array(P), F, [[uv[i] for i in f] for f in F]), variant=hue, sheet=True, ink=0.0025)


k = 0
for i, s_ in enumerate(stems):
    lo = 0.28 if i == 0 else 0.12
    for j in range(17 if i == 0 else 9):
        t = lo + (1 - lo) * (j + 0.5) / (17 if i == 0 else 9)
        p = s_[min(len(s_) - 1, int(t * len(s_)))]
        a = k * 2.39996 + rng.normal(0, 0.2)
        k += 1
        lift = 0.25 + 1.3 * t**3 + rng.normal(0, 0.12)
        d = np.array([math.cos(a), lift, math.sin(a)])
        size = (0.25 + 0.1 * rng.random()) * (0.78 if t > 0.92 else 1)
        stalk = p + unit(d) * 0.035
        pot.add(S.tube([p, stalk], 0.003, 6), variant=G["stem"], ink=0.001)
        x = stalk + unit(d) * size
        if x[0] > X1 - T - 0.05 or x[2] < ZB_ + 0.05:  # keep clear of the walls
            d = d * [0.35 if x[0] > X1 - T - 0.05 else 1, 1, 0.35 if x[2] < ZB_ + 0.05 else 1] + [0, 0.5, 0]
            size *= 0.8
        broad_leaf(stalk, d, size, 0.3 + 0.25 * rng.random() * (1 - t * 0.6), rng.normal(0, 0.25), rng.random())
for _ in range(3):  # fallen leaves on the pot's soil and floor
    pass

# ---- bookshelf -------------------------------------------------------------------------------------------------------------------------------------
wood, stuff = mesh("rak-kayu"), mesh("rak-benda")
za, zb = -4.95, -4.05
for z in (za + 0.009, zb - 0.009):
    timber(wood, (SX + 0.16, FL, z), (SX + 0.16, FL + 1.85, z), 0.32, 0.018, DARK, up=(0, 0, 1), soft=0.002, rng=rng, ink=0.005)
wood.add(S.box((SX + 0.001, FL + 0.04, za + 0.018), (SX + 0.008, FL + 1.84, zb - 0.018)), variant=DARK, dirt=0.1, ink=0)
shelves = [FL + 0.07, FL + 0.49, FL + 0.94, FL + 1.39]
for y in [*shelves, FL + 1.841]:
    timber(wood, (SX + 0.16, y, za + 0.0185), (SX + 0.16, y, zb - 0.0185), 0.305, 0.018, DARK, soft=0.002, rng=rng, ink=0.004)
timber(wood, (SX + 0.29, FL + 0.032, za + 0.018), (SX + 0.29, FL + 0.032, zb - 0.018), 0.016, 0.062, DARK, soft=0.002, ink=0.003)


def book(at, w, h, d, colour, lean=0.0, flat_=False):
    """Hard cover with a round spine towards the room (+x), pages set back, bands on the spine."""
    c_, s_ = math.cos(lean), math.sin(lean)
    R = np.array([[1, 0, 0], [0, c_, s_], [0, -s_, c_]])
    if flat_:
        R = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float) @ R
    put = lambda p, **kw: stuff.add((np.asarray(p[0]) @ R.T + at, p[1], p[2]), **kw)
    n = 6
    sp = [(d - 0.004 + 0.006 * math.cos(a), w / 2 + (w / 2) * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, n)]
    outline = [(0, 0), *sp, (0, w), (0, w - 0.0022), (d - 0.008, w - 0.0022), (d - 0.008, 0.0022), (0, 0.0022)]
    V = np.array([(x, y, z) for y in (0, h) for x, z in outline])
    m = len(outline)
    F = [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)] + [tuple(range(m))[::-1], tuple(range(m, 2 * m))]
    put((V, F, S.unwrap(V, F)), variant=G[colour], dirt=0.08, ink=0.0022)
    put(S.box((0.004, 0.003, 0.002), (d - 0.007, h - 0.004, w - 0.002)), variant=G["paper"], ink=0)
    if w > 0.026:
        for y in (h * 0.14, h * 0.2, h * 0.82):
            e = [(d - 0.0036 + 0.0062 * math.cos(a), w / 2 + (w / 2 - 0.001) * math.sin(a)) for a in np.linspace(-1.2, 1.2, 5)]
            P = np.array([(x, yy, z) for yy in (y, y + 0.0035) for x, z in e])
            F = [(j, 5 + j, 6 + j, 1 + j) for j in range(4)]
            put((P, F, S.unwrap(P, F)), variant=G["brass"], sheet=True, ink=0)


names = [f"book{i}" for i in range(1, 9)]
for row, y in enumerate(shelves):
    z, end = za + 0.024, (zb - 0.03, -4.4, zb - 0.16, -4.42)[row]
    y += 0.0092
    while z < end - 0.05:
        w, h, d = rng.uniform(0.018, 0.05), rng.uniform(0.2, 0.315), rng.uniform(0.15, 0.215)
        if h > 0.27 and row == 1:
            h = 0.26
        book(np.array([SX + 0.035 + rng.uniform(0, 0.02), y, z]), w, h, d, rng.choice(names))
        z += w + 0.0012
    if end < zb - 0.1:  # the last one leans against the row
        book(np.array([SX + 0.04, y + 0.001, z + 0.052]), 0.024, 0.235, 0.17, rng.choice(names), 0.2)
# things between the books: a stack with a clay jar, a basket box, a small frame
y = shelves[1] + 0.0092
for k, (h, w) in enumerate(((0.03, 0.24), (0.024, 0.215), (0.03, 0.2))):
    y2 = y + sum(x[0] + 0.001 for x in ((0.03, 0), (0.024, 0), (0.03, 0))[:k])
    V, F, UV = S.box((SX + 0.05, y2, -4.31), (SX + 0.05 + 0.2, y2 + h, -4.31 + w), 0.002, 2)
    stuff.add((V, F, UV), variant=G[names[(k * 3 + 1) % 8]], ink=0.0024)
    stuff.add(S.box((SX + 0.052, y2 + 0.003, -4.31 + 0.003), (SX + 0.2505, y2 + h - 0.003, -4.31 + w + 0.0006)), variant=G["paper"], ink=0)
stuff.add(turned((SX + 0.16, y + 0.088, -4.2), [(0, 0), (0.034, 0), (0.05, 0.03), (0.05, 0.06), (0.03, 0.092), (0.027, 0.11), (0.033, 0.122), (0.029, 0.123), (0.022, 0.11), (0, 0.1)], 24), variant=G["terracotta"], ink=0.0024)
y = shelves[3] + 0.0092
stuff.add(S.box((SX + 0.06, y, -4.33), (SX + 0.26, y + 0.15, -4.12), 0.008, 2), variant=G["ivory"], dirt=0.1, ink=0.003)
stuff.add(S.box((SX + 0.056, y + 0.125, -4.334), (SX + 0.264, y + 0.165, -4.116), 0.006, 2), variant=G["cover"], dirt=0.05, ink=0.003)
y = shelves[2] + 0.0092
stuff.add(turned((SX + 0.17, y, -4.12), [(0, 0), (0.026, 0), (0.028, 0.004), (0.014, 0.014), (0.01, 0.03), (0.022, 0.055), (0.034, 0.09), (0.026, 0.125), (0.012, 0.14), (0, 0.142)], 20), variant=G["silver"], ink=0.002)

# ---- painting, clock, curtains, switch and socket -----------------------------------------------------------------------------------------------------
wood, stuff = mesh("diam-kayu"), mesh("diam-benda")
x0, x1, y0, y1, z = -1.47, -0.43, 1.55, 2.2, ZB_
prof = [(0, 0), (0, 0.02), (0.008, 0.03), (0.02, 0.031), (0.028, 0.024), (0.038, 0.02), (0.042, 0.012), (0.042, 0)]
ring = [(x0, y0, 1, 1), (x1, y0, -1, 1), (x1, y1, -1, -1), (x0, y1, 1, -1)]
m = len(prof)
for i in range(4):  # mitred frame
    a, b = ring[i], ring[(i + 1) % 4]
    P = np.array([(c_[0] + c_[2] * d, c_[1] + c_[3] * d, z + 0.003 + h) for c_ in (a, b) for d, h in prof])
    F = [(j, m + j, m + (j + 1) % m, (j + 1) % m) for j in range(m)] + [tuple(range(m)), tuple(range(m, 2 * m))[::-1]]
    horiz = i % 2 == 0
    UV = [[((P[q][0] if horiz else P[q][1]), (P[q][1] if horiz else P[q][0]) + P[q][2]) for q in f] for f in F]
    wood.add((P, F, UV), variant=DARK, ink=0.004)
stuff.add(S.box((x0 + 0.038, y0 + 0.038, z + 0.002), (x1 - 0.038, y1 - 0.038, z + 0.013), 0, 1, (12, 8, 1)), variant=G["paper"], ink=0)
P = np.array([(-1.35, 1.65, z + 0.0142), (-0.55, 1.65, z + 0.0142), (-0.55, 2.1, z + 0.0142), (-1.35, 2.1, z + 0.0142)])
mesh("lukisan").add((P, [(0, 1, 2, 3)], [[(0, 0), (0.8, 0), (0.8, 0.45), (0, 0.45)]]), sheet=True, ink=0)
fr = Frame((SX, 2.35, -2.0), (1, 0, 0))
R = S.facing((0, 0, 1))
fr.put(stuff, S.move(S.lathe([(0, 0.0), (0.165, 0.0), (0.172, 0.008), (0.172, 0.03), (0.163, 0.041), (0.152, 0.04), (0.148, 0.026), (0, 0.026)], 48), (0, 0, 0), R), variant=G["coffee"], ink=0.005)
fr.put(stuff, S.move(S.lathe([(0, 0.0262), (0.1482, 0.0262), (0.1482, 0.0268), (0.135, 0.0268), (0.11, 0.0268), (0.05, 0.0268), (0, 0.0268)], 48), (0, 0, 0), R), variant=G["paper"], ink=0)
for i in range(60):
    a = i / 60 * math.tau
    l, w = (0.026, 0.0045) if i % 15 == 0 else (0.017, 0.0032) if i % 5 == 0 else (0.006, 0.0012)
    d, s_ = np.array([math.sin(a), math.cos(a)]), np.array([math.cos(a), -math.sin(a)])
    P = np.array([(*(d * r + s_ * k * w), 0.0272) for r, k in ((0.141 - l, -1), (0.141, -1), (0.141, 1), (0.141 - l, 1))])
    f = [(0, 1, 2, 3)] if np.cross(P[1] - P[0], P[2] - P[0])[2] > 0 else [(3, 2, 1, 0)]
    fr.put(stuff, (P, f, S.unwrap(P, f)), sheet=True, variant=G["black"], ink=0)
for a, l, w, h, col in ((0.95 + 5.24, 0.078, 0.006, 0.0295, "black"), (0.87, 0.118, 0.0042, 0.0315, "black"), (3.6, 0.125, 0.0014, 0.0332, "cover")):  # ten past ten
    d, s_ = np.array([math.sin(a), math.cos(a)]), np.array([math.cos(a), -math.sin(a)])
    out = [d * -0.02 - s_ * w * 0.7, d * -0.02 + s_ * w * 0.7, d * l * 0.75 + s_ * w, d * l + s_ * w * 0.2, d * l - s_ * w * 0.2, d * l * 0.75 - s_ * w]
    fr.put(stuff, S.prism(out if np.cross(out[1] - out[0], out[2] - out[0]) > 0 else out[::-1], h - 0.0008, h + 0.0008), variant=G[col], ink=0)
fr.put(stuff, S.move(S.lathe([(0, 0.026), (0.007, 0.026), (0.007, 0.036), (0, 0.037)], 14), (0, 0, 0), R), variant=G["brass"], ink=0)

def drape(cloth, stuff, centres, w, xa, xb, wall, out, rng):
    """Curtains on a rod, `out` = +-1: which way the room lies from the wall at z = wall."""
    at = lambda d: wall + out * d
    for cx in centres:
        nu, nv, top, low = 91, 15, 2.42, 0.88
        ph = rng.random(4) * 6
        P = []
        for v in np.linspace(0, 1, nv):
            for u in np.linspace(0, 1, nu):
                f_ = math.sin(u * math.tau * 6.5 + 0.35 * math.sin(v * 3 + ph[0]) + 0.5 * math.sin(u * 5 + ph[1]) * v)
                f_ = math.copysign(abs(f_) ** 0.72, f_)
                deep = 0.028 + 0.012 * v + 0.008 * math.sin(u * 9 + ph[2])
                spread = 1 - 0.1 * math.sin(math.pi * min(1, v * 1.4)) * 0.6
                P.append((cx + (u - 0.5) * w * spread, top + (low - top) * v + 0.004 * math.sin(u * 40) * v, at(0.092 + f_ * deep)))
        P = np.array(P)
        q = np.arange(nu * nv).reshape(nv, nu)
        F = [(int(q[i, j]), int(q[i + 1, j]), int(q[i + 1, j + 1]), int(q[i, j + 1])) for i in range(nv - 1) for j in range(nu - 1)]
        cloth.add((P, F, [[((i % nu) / nu * 0.9, -P[i][1]) for i in f] for f in F]), variant=CLOTH["linen"], dirt=np.where(P[:, 1] < low + 0.06, 0.12, 0), sheet=True, ink=0.0014)
        for i in range(7):
            x = cx - w / 2 + (i + 0.5) * w / 7
            t = np.linspace(0, math.tau, 17)
            stuff.add(S.sweep(S.circle(0.0024, 6), np.stack([np.full(17, x), 2.44 + 0.02 * np.cos(t), at(0.09) + 0.02 * np.sin(t)], 1), (1, 0, 0)), variant=G["steel"], ink=0.001)
    stuff.add(S.tube([(xa, 2.44, at(0.09)), ((xa + xb) / 2, 2.44, at(0.09)), (xb, 2.44, at(0.09))], 0.0125, 14), variant=G["steel"], ink=0.0025)
    for x, s_ in ((xa, -1), (xb, 1)):
        stuff.add(S.move(S.lathe([(0, 0), (0.016, 0), (0.016, 0.008), (0.01, 0.012), (0.022, 0.026), (0.024, 0.036), (0.016, 0.05), (0, 0.055)], 16), (x, 2.44, at(0.09)), S.facing((s_, 0, 0))), variant=G["steel"], ink=0.0022)
    for x in (xa + 0.1, xb - 0.1):
        z = sorted((wall, at(0.005)))
        stuff.add(S.box((x - 0.012, 2.4, z[0]), (x + 0.012, 2.47, z[1]), 0.002), variant=G["steel"], ink=0.0015)
        stuff.add(S.tube(S.bend([(x, 2.425, wall), (x, 2.423, at(0.09)), (x, 2.45, at(0.108))], 0.015), 0.005, 8), variant=G["steel"], ink=0.0014)


drape(mesh("tirai"), stuff, (WIN_B["x0"] - 0.17, WIN_B["x1"] + 0.17), 0.36, WIN_B["x0"] - 0.42, WIN_B["x1"] + 0.42, ZB_, 1, rng)
rf = np.random.default_rng(52)
for w in WIN_F:  # behind the front windows, half drawn
    drape(mesh("tirai-depan"), mesh("rel-depan"), (w["x0"] + 0.14, w["x1"] - 0.14), 0.42, w["x0"] - 0.16, w["x1"] + 0.16, 0.0, -1, rf)
inn = Frame((X1 - T, 0, 0), (-1, 0, 0))
for zc, yc_, kind in ((-2.64, 1.36, "saklar"), (-0.58, 0.34, "kotak")):
    P0 = lambda dx, dy, dz: (dx - 0 + (-zc) * -1 if False else dx + zc, dy + yc_, dz)
    fr = Frame((X1 - T, yc_, zc), (-1, 0, 0))
    fr.put(stuff, S.box((-0.043, -0.043, 0), (0.043, 0.043, 0.0085), 0.004, 3), variant=G["ivory"], dirt=0.12, ink=0.0022)
    if kind == "saklar":
        for sx in (-1, 1):
            V, F, UV = S.box((sx * 0.0125 - 0.0115, -0.024, 0.006), (sx * 0.0125 + 0.0115, 0.024, 0.0125), 0.0015, 2)
            V[:, 2] += V[:, 1] * 0.07 * sx
            fr.put(stuff, (V, F, UV), variant=G["white"], ink=0.0012)
    else:
        fr.put(stuff, S.move(S.lathe([(0.024, 0.0105), (0.027, 0.0105), (0.027, 0.0075), (0.024, 0.0075), (0.024, 0.0105)], 24), (0, 0, 0), R), variant=G["white"], ink=0.0012)
        fr.put(stuff, S.move(S.lathe([(0, 0.0086), (0.024, 0.0086), (0.024, 0.0092), (0, 0.0092)], 24), (0, 0, 0), R), variant=G["grey"], ink=0)
        for sx in (-1, 1):
            fr.put(stuff, S.move(S.lathe([(0, 0.0093), (0.0028, 0.0093), (0.0028, 0.0096), (0, 0.0096)], 10), (sx * 0.0095, 0, 0), R), variant=G["black"], ink=0)

# ---- rug with its fringe ---------------------------------------------------------------------------------------------------------------------------------
rug = mesh("karpet")
V, F, UV = S.box((-2.0, FL + 0.0005, -4.7), (0.7, FL + 0.009, -2.5), 0.003, 2, (18, 1, 14))
V[:, 1] += np.where(V[:, 1] > FL + 0.004, 0.0016 * np.sin(V[:, 0] * 5.1 + 1) * np.sin(V[:, 2] * 4.3), 0)
rug.add((V, F, [[(V[i][0] + 2.0, -(V[i][2] + 2.5)) for i in f] for f in F]), ink=0.003)
fringe = mesh("rumbai")
for x, s_ in ((-2.0, -1), (0.7, 1)):
    for z in np.arange(-4.69, -2.5, 0.021):
        a, l = rng.normal(0, 0.16), rng.uniform(0.05, 0.068)
        pts = [(x - s_ * 0.004, FL + 0.007, z), (x + s_ * 0.02, FL + 0.005, z + a * 0.02), (x + s_ * l, FL + 0.003, z + a * l)]
        V, F, UV = S.tube(np.array(pts), 1.0, 5, up=(0, 1, 0), wave=[0.0028, 0.0036, 0.0058])
        V[:, 1] = FL + 0.0005 + (V[:, 1] - FL) * 0.7
        fringe.add((V, F, UV), variant=CLOTH["fringe"], dirt=0.1, ink=0.001)

# ---- tarp over the bookshelf ------------------------------------------------------------------------------------------------------------------------------
tarp, rope = mesh("terpal"), mesh("tali")
topy, xo = FL + 1.885, SX + 0.345
za, zb = -4.985, -4.015
plan_ = S.bend([(SX + 0.004, 0, zb), (xo, 0, zb), (xo, 0, za), (SX + 0.004, 0, za)], 0.05, 7, 0.035)
run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(plan_, axis=0), axis=1))])
tan = unit(np.gradient(plan_, axis=0))
nrm = np.cross(tan, [0, 1, 0])
if nrm[len(nrm) // 2][0] < 0:
    nrm = -nrm
P, uv = [], []
cols = len(plan_)
for k, r in enumerate((0.0, 0.4, 0.8, 0.96)):  # sheet lying on top of the shelf
    for i in range(cols):
        c_ = np.array([SX + 0.004, 0, np.clip(plan_[i][2], za + 0.2, zb - 0.2)])
        p = c_ + (plan_[i] - c_) * r
        P.append(p + [0, topy + 0.012 + 0.008 * math.sin(p[0] * 21 + p[2] * 9) * (r < 0.9), 0])
        uv.append((run[i], 0.35 * r))
rows_ = np.linspace(0, 1, 22)
for v in rows_:
    y = topy + 0.004 - (topy - FL - 0.012) * v
    for i in range(cols):
        fold_ = math.sin(run[i] * 24 + 0.8 * math.sin(v * 2.3)) * 0.5 + math.sin(run[i] * 11 + 2 + v * 1.1) * 0.5
        o = 0.012 + v**0.8 * (0.03 + 0.03 * fold_) + 0.006 * math.sin(v * 31 + run[i] * 7)
        waist = -0.022 * math.exp(-(((v - 0.5) / 0.05) ** 2))  # where the rope pulls it in
        p = plan_[i] + nrm[i] * max(0.006, o + waist)
        p[0] = max(p[0], SX + 0.004)
        P.append((p[0], y + 0.008 * math.sin(run[i] * 9) * (v > 0.9), p[2]))
        uv.append((run[i], 0.35 + (topy - y)))
P = np.array(P)
R_ = 4 + len(rows_)
F = [(i * cols + j, i * cols + j + 1, (i + 1) * cols + j + 1, (i + 1) * cols + j) for i in range(R_ - 1) for j in range(cols - 1)]
f = F[(R_ - 5) * (cols - 1) + cols // 2]
if np.cross(P[f[1]] - P[f[0]], P[f[3]] - P[f[0]])[0] < 0:
    F = [q[::-1] for q in F]
tarp.add((P, F, [[uv[i] for i in q] for q in F]), sheet=True, ink=0.006)
mid = P[(4 + 11) * cols : (4 + 12) * cols]
rope.add(S.tube(mid + nrm * 0.005 + [0, 0.02, 0], 0.0055, 8, up=(0, 1, 0)), variant=G["ivory"], dirt=0.2, ink=0.0022)
for i in range(2, cols - 1, 4):  # eyelets along the hem
    p = P[(R_ - 1) * cols + i] + [0, 0.045, 0] + nrm[i] * 0.003
    rope.add(S.move(S.lathe([(0.008, 0), (0.0145, 0.0006), (0.014, 0.0024), (0.008, 0.002), (0.008, 0)], 14), p, S.facing(nrm[i])), variant=G["brass"], ink=0.001)

# ---- ceiling lamp, local to its anchor on the ceiling -------------------------------------------------------------------------------------------------------
lamp, bulb = mesh("lampu"), mesh("bohlam")
lamp.add(S.lathe([(0, 0), (0.066, 0), (0.068, -0.006), (0.062, -0.016), (0.034, -0.022), (0.026, -0.026), (0.026, -0.05), (0.022, -0.052), (0, -0.05)][::-1], 28), variant=G["white"], dirt=0.05, ink=0.0025)
for i in range(3):
    lamp.add(S.lathe([(0, -0.05 - i * 0.004), (0.0145, -0.051 - i * 0.004), (0.0145, -0.053 - i * 0.004), (0, -0.054 - i * 0.004)][::-1], 16), variant=G["steel"], ink=0.0008)
bulb.add(S.lathe([(0.0, -0.06), (0.0165, -0.061), (0.018, -0.068), (0.03, -0.086), (0.0375, -0.105), (0.036, -0.124), (0.025, -0.14), (0.0, -0.146)][::-1], 28), ink=0.002)

REACH = {"tirai": 0.05, "tirai-depan": 0.05, "lukisan": 0.03, "karpet": 0.03, "terpal": 0.12, "rak-benda": 0.1, "rak-kayu": 0.16, "tanaman-daun": 0.16, "sofa-kain": 0.16, "kursi-kain": 0.14, "bohlam": 0.01}
PAIRS = {"rak": ("rak-kayu", "rak-benda"), "meja": ("meja-kayu", "meja-benda"), "sisi": ("sisi-kayu", "sisi-benda"), "tanaman": ("tanaman-benda", "tanaman-daun"), "sofa": ("sofa-kain", "sofa-kayu"), "kursi": ("kursi-kain", "kursi-kayu")}
floor = S.Mesh("lantai")
floor.add(S.box((X0, FL - 0.05, Z0), (X1, FL, 0)))
obs = {}
for name, m in list(M.items()):
    mates = [M[n] for n in PAIRS.get(name.split("-")[0], ()) if n != name and n in M]
    obs[name] = m.build([*mates, *([] if name in ("lampu", "bohlam", "karpet", "rumbai", "tirai", "tirai-depan", "rel-depan") else [floor])], reach=REACH.get(name, 0.08), rays=14, sharp=44 if "kayu" in name or "benda" in name else 70)
plant.export(f"{DIR}/isi.glb")
report(obs)
for name, o in obs.items():
    kind = "kayu" if "kayu" in name else "kain" if name in ("tirai", "tirai-depan", "rumbai", "terpal") or "kain" in name else {"karpet": "karpet", "lukisan": "lukisan", "tanaman-daun": "daun"}.get(name, "cat")
    tile = {"kayu": (1.2, 0.3), "kain": (0.16, 0.16), "karpet": (2.7, 2.2), "lukisan": (0.8, 0.45), "daun": (1, 1), "cat": (1.2, 1.2)}[kind]
    tint = (0.3, 0.45, 0.46) if name == "sofa-kain" else (0.7, 0.38, 0.25) if name == "kursi-kain" else (0.2, 0.42, 0.7) if name == "terpal" else (1, 1, 1)
    S.look(o, bpy.data.images.load(f"{DIR}/{kind}.jpg", check_existing=True), tile, 0.7, 0, tint)
for n in ("lampu", "bohlam"):
    obs[n].location = (0.15, 3.2, WT - 0.07)
for n in ("terpal", "tali"):
    obs[n].hide_set(True)
import viewer

viewer.stage(BLEND, viewer.show, 2.0, 9)
