"""Rumpun bambu (bambu apus), tallest culms 10 m.

    blender -b --factory-startup -P source/pohon_bambu.py -- models/pohon-bambu.glb [file.blend]

    Batang    30 culms with their branches and sheaths, cut stumps. _batang = (culm number + 0.5) / 64
    Rebung    young shoots;  Tanah  the raised soil they grow from
    Ranting   one leafy twig;  Daun / Gugur  twigs (group = culm) and dry leaves on the ground
"""
import math
import os
import sys

import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint
import plant
import skeleton
from bark import cells, noise, rgb, step
from skeleton import UP, unit

ARGS = plant.start()
STEM = os.path.splitext(ARGS[0])[0]
rng = np.random.default_rng(12)
CULMS, ROWS = 30, 6
polar = lambda az, r: np.array([math.cos(az) * r, math.sin(az) * r, 0.0])
row_v = lambda row, k: (row + 0.02 + 0.96 * np.asarray(k)) / ROWS

# --- culms: straight below, arching over at the top; the ones at the edge lean out most ---------------------------

spots = []
while len(spots) < CULMS + 9:
    a, d = rng.uniform(0, math.tau), 1.02 * math.sqrt(rng.random())
    p = polar(a, d) * [1.15, 0.9, 1]
    if all(np.linalg.norm(p - q) > 0.155 for q in spots):
        spots.append(p)
stumps = spots[CULMS:]
spots = spots[:CULMS]


class Culm:
    def __init__(self, n, foot):
        self.n = n
        far = np.linalg.norm(foot[:2])
        self.length = (11.5 - 1.5 * far) * rng.uniform(0.86, 1.0)
        self.r0 = rng.uniform(0.036, 0.052)
        az = math.atan2(foot[1], foot[0]) + rng.normal(0, 0.3 + 0.7 * (1 - min(1, far)))
        lean, arch = math.radians(rng.uniform(0.5, 3) + 7 * far), math.radians(rng.uniform(24, 50) + 36 * far * rng.uniform(0.6, 1))
        s = np.linspace(0, self.length, 160)
        k = s / self.length
        tilt = lean + arch * k**3.2 + math.radians(1.2) * np.sin(k * 9 + n)
        turn = az + 0.25 * np.sin(k * 2.5 + n) * k
        self.t_all = np.stack([np.sin(tilt) * np.cos(turn), np.sin(tilt) * np.sin(turn), np.cos(tilt)], 1)
        ds = s[1] - s[0]
        self.p_all = foot - UP * 0.1 + np.concatenate([[np.zeros(3)], np.cumsum((self.t_all[1:] + self.t_all[:-1]) / 2 * ds, 0)])
        self.s_all = s
        self.side = np.array([-math.sin(az), math.cos(az), 0])
        nodes, at = [0.0], 0.17
        while at < self.length - 0.12:
            nodes.append(at)
            x = at / self.length
            at += (0.2 + 0.27 * math.sin(math.pi * min(1, x * 1.15 + 0.08)) ** 0.8) * rng.uniform(0.94, 1.06)
        self.nodes = np.array(nodes + [self.length])
        self.age = rng.random()  # 0 fresh .. 1 old
        self.young = n % 6 == 2

    def at(self, s):
        s = np.atleast_1d(s)
        p = np.stack([np.interp(s, self.s_all, self.p_all[:, i]) for i in range(3)], 1)
        t = unit(np.stack([np.interp(s, self.s_all, self.t_all[:, i]) for i in range(3)], 1))
        n = unit(self.side - t * (t @ self.side)[:, None])
        return p, t, n

    def radius(self, s):
        return self.r0 * (1 - 0.88 * np.clip(np.asarray(s) / self.length, 0, 1) ** 1.35)


culms = [Culm(n, p) for n, p in enumerate(spots)]
top = max(c.p_all[:, 2].max() for c in culms)
body, twigs = plant.Sheets(), []
RINGS, SWELL = np.array([0, 0.03, 0.075, 0.5, 0.93, 1.0]), np.array([1.1, 1.13, 1.0, 0.985, 1.0, 1.07])


def branch(c, start, d, length, r, depth=0):
    n = max(4, int(length / 0.16))
    p, way = [start], unit(d)
    for i in range(n):
        way = unit(way - UP * (0.05 + 0.11 * i / n) + rng.normal(0, 0.05, 3))
        p.append(p[-1] + way * length / n)
    p = np.array(p)
    l = skeleton.resample({"pos": p, "r": np.linspace(r, r * 0.35, len(p)), "root": True, "gap": 0.17}, 0)
    m = len(l["p"])
    body.tube(l["p"], l["t"], l["n"], l["r"], 0.3, row_v(1, np.linspace(0.35, 0.6, m)), (0.8, 0.5, 0), 4, batang=(c.n + 0.5) / 64)
    for i in range(1, m):
        if i / m > (0.25 if depth else 0.4) and rng.random() < 0.85:
            side = unit(np.cross(l["t"][i], UP)) * (1 if i % 2 else -1)
            twigs.append((l["p"][i], unit(l["t"][i] * 0.8 + side * rng.uniform(0.3, 0.9) - UP * rng.uniform(0.05, 0.5)), c.n))
    twigs.append((l["p"][-1], unit(l["t"][-1] - UP * 0.25), c.n))
    if not depth and length > 0.6:
        for k in range(rng.integers(1, 3)):
            i = rng.integers(m // 4, m - 1)
            side = unit(np.cross(l["t"][i], UP)) * rng.choice([-1, 1])
            branch(c, l["p"][i], l["t"][i] + side * 0.8 + UP * 0.1, length * rng.uniform(0.35, 0.55), r * 0.6, 1)


def sheath(c, a, b, turn, dry):
    """Papery sleeve: wraps the culm from its node and narrows to a point."""
    k = np.linspace(0, 1, 7)
    p, t, n = c.at(a + (b - a) * k)
    half = np.interp(k, [0, 0.45, 0.85, 1], [2.9, 2.5, 1.1, 0.12])
    ang = turn + half[:, None] * np.linspace(-1, 1, 9)
    r = c.radius(a + (b - a) * k)[:, None] * (1.12 + 0.1 * k[:, None] ** 2 + (0.55 if dry else 0.12) * np.clip(k[:, None] - 0.6, 0, 1))
    P = p[:, None] + (np.cos(ang) * r)[..., None] * n[:, None] + (np.sin(ang) * r)[..., None] * np.cross(t, n)[:, None]
    UV = np.stack(np.broadcast_arrays(0.5 + ang * 0.13, row_v(4, k)[:, None]), -1)
    N = unit(P - p[:, None])
    body.grid(P, UV, (0.9, 0.5, 0), 0.02, normals=N, batang=(c.n + 0.5) / 64)
    body.grid(P * 0.97 + p[:, None] * 0.03, UV, (0.6, 0.5, 0), 0.0, normals=N, flip=True, batang=(c.n + 0.5) / 64)


for c in culms:
    for i in range(len(c.nodes) - 1):
        a, b = c.nodes[i], c.nodes[i + 1]
        x = a / c.length
        s = a + (b - a) * RINGS
        p, t, n = c.at(s)
        old = np.clip(c.age * 0.75 + 0.35 * (1 - x) + rng.normal(0, 0.16), 0, 1)
        row = 0 if old < 0.3 else 1 if old < 0.6 else 2 if old < 0.85 else 3
        last = i == len(c.nodes) - 2
        r = c.radius(s) * (np.linspace(1, 0.3, 6) if last else SWELL)
        body.tube(p, t, n, r, 1, row_v(row, RINGS), np.stack([np.ones(6), np.full(6, 0.35 + 0.3 * rng.random()), np.zeros(6)], 1), 10 if x < 0.6 else 6, batang=(c.n + 0.5) / 64)
        turn = 0.6 * math.sin(c.n) + math.pi * (i % 2)
        if c.young and i < 11:
            sheath(c, a, a + (b - a) * rng.uniform(0.85, 1.15), turn, False)
        elif i < 7 and rng.random() < 0.1:
            sheath(c, a, a + (b - a) * rng.uniform(0.6, 0.9), turn, True)
        if last or i < 3:
            continue
        o = math.cos(turn) * n[0] + math.sin(turn) * np.cross(t[0], n[0])
        start = p[0] + o * r[0] * 0.8
        if x < 0.24:
            if rng.random() < 0.35:  # short, bare lower branches
                branch_p = np.array([start, start + (o + 0.5 * t[0]) * 0.12, start + (o + 0.35 * t[0]) * rng.uniform(0.22, 0.5)])
                l = skeleton.resample({"pos": branch_p, "r": np.array([0.006, 0.005, 0.002]), "root": True, "gap": 0.1}, 0)
                body.tube(l["p"], l["t"], l["n"], l["r"], 0.3, row_v(3, np.linspace(0.35, 0.5, len(l["p"]))), (0.75, 0.5, 0), 4, batang=(c.n + 0.5) / 64)
            continue
        longest = 0.4 + 1.25 * math.sin(math.pi * min(1, (x - 0.2) / 0.85) ** 0.8)
        branch(c, start, o + 0.75 * t[0], longest * rng.uniform(0.75, 1.1), 0.0085 * (1 - 0.4 * x))
        for k in range(rng.integers(1, 3)):
            fan = unit(o + rng.uniform(-0.9, 0.9) * np.cross(t[0], o))
            branch(c, start, fan + rng.uniform(0.3, 0.9) * t[0], longest * rng.uniform(0.35, 0.65), 0.0055, 1)
    p, t, _ = c.at(c.length)
    for _ in range(3):
        twigs.append((p[0], unit(t[0] + rng.normal(0, 0.35, 3) - UP * 0.2), c.n))

for foot in stumps:  # culms that were cut: hollow, with a pale rim
    h, r = rng.uniform(0.12, 0.5), rng.uniform(0.036, 0.05)
    tilt = unit(UP + 0.1 * unit(foot + 1e-6) + rng.normal(0, 0.04, 3))
    side = unit(np.cross(tilt, [0.3, 1, 0]))
    s = np.linspace(-0.1, h, 6)
    body.tube(foot + s[:, None] * tilt, np.tile(tilt, (6, 1)), np.tile(side, (6, 1)), r * np.array([1.05, 1, 1.0, 1.1, 1, 1]), 1, row_v(3, np.linspace(0, 1.0, 6)), (1, 0.6, 0), 10, batang=0.0)
    rad = r * np.array([1.0, 0.74, 0.7, 0.05])
    deep = np.array([0, 0.0, -0.07, -0.07])
    body.tube(foot + (h + deep)[:, None] * tilt, np.tile(tilt, (4, 1)), np.tile(side, (4, 1)), rad, 1, row_v(5, [0.95, 0.55, 0.3, 0.02]), (1, 0.5, 0), 10, batang=0.0)

# --- shoots and soil ----------------------------------------------------------------------------------------------

shoots = plant.Sheets()
for az, d, h, r in ((-1.25, 1.22, 0.62, 0.062), (-2.1, 1.1, 0.34, 0.055), (-0.45, 1.3, 0.24, 0.046), (2.2, 1.1, 0.45, 0.055)):
    foot = polar(az, d) * [1.1, 0.95, 1]
    tilt = unit(UP + 0.12 * unit(foot))
    side = unit(np.cross(tilt, [0.2, 1, 0]))
    layers = 9
    for k in range(layers):  # overlapping sheaths, each a leaning cone with a small green tongue
        a, b = k / layers, min(1.0, (k + 2.3) / layers)
        x = np.linspace(0, 1, 6)
        z = (a + (b - a) * x) * h - 0.06
        rr = r * (1 - ((a + (b - a) * x)) ** 1.7) * (1.06 + 0.06 * x) + 0.003
        half = np.interp(x, [0, 0.55, 1], [3.1, 2.3, 0.15])
        ang = k * 2.6 + half[:, None] * np.linspace(-1, 1, 9)
        q = foot + z[:, None] * tilt
        other = np.cross(tilt, side)
        P = q[:, None] + (np.cos(ang) * rr[:, None])[..., None] * side + (np.sin(ang) * rr[:, None])[..., None] * other
        UV = np.stack(np.broadcast_arrays(0.5 + ang * 0.14, row_v(4, x * 0.95)[:, None]), -1)
        shoots.grid(P, UV, np.stack([0.42 + 0.4 * x, 0 * x + 0.5, 0 * x], -1)[:, None], 0.03, normals=unit(P - q[:, None] + 0.25 * tilt), batang=0.0)
        end = P[-1, 4]
        out = unit(end - q[-1])
        L = 0.05 + 0.05 * a
        tongue = np.array([[end - other * 0.0 + side * s for s in (-0.004, 0.004)], [end + (tilt * 0.8 + out * 0.6) * L * 0.5 + side * s for s in (-0.006, 0.006)] if False else [end + (tilt * 0.8 + out * 0.6) * L * 0.5 + np.cross(out, tilt) * s for s in (-0.006, 0.006)], [end + (tilt * 0.6 + out) * L + np.cross(out, tilt) * s for s in (-0.0005, 0.0005)]])
        tongue[0] = [end + np.cross(out, tilt) * s for s in (-0.004, 0.004)]
        for flip in (False, True):
            shoots.grid(tongue, np.broadcast_to([0.5, row_v(0, 0.5)], (3, 2, 2)), (0.95, 0.5, 0), 0.004, flip=flip, batang=0.0)

soil_ob = plant.mound("Tanah", 1, 0.17)
height_at = lambda p: 0.17 * np.clip(1 - (np.hypot(p[:, 0] / 1.12, p[:, 1] / 0.95) / 1.62) ** 2.2, 0, 1) + 0.03

# --- leaves -------------------------------------------------------------------------------------------------------

LEAF = np.array([(0, 0.01), (0.16, 0.058), (0.52, 0.064), (1, 0.002)])
place = [(0.12, 1, 0.42), (0.28, -1, 0.5), (0.44, 1, 0.54), (0.6, -1, 0.56), (0.74, 1, 0.54), (0.86, -1, 0.5)]
sprig = [((x, 0.01 * s, 0), (0.85, 0.62 * s, -0.02 * x), (0.05, 0.3 * s, 1), size) for x, s, size in place]
sprig += [((0.93, 0, 0), (1, 0.22, 0), (0, 0.1, 1), 0.5), ((0.93, 0, 0), (1, -0.2, 0.08), (0, -0.1, 1), 0.44)]
twig = plant.sprig("Ranting", LEAF, sprig, 0.004)
base, way, group = np.array([a for a, _, _ in twigs]), np.array([b for _, b, _ in twigs]), np.array([(c + 0.5) / 64 for _, _, c in twigs])
n = len(base)
way = unit(way + rng.normal(0, 0.16, (n, 3)) - UP * 0.18)
roll = unit(UP + rng.normal(0, 0.3, (n, 3)))
up = unit(roll - way * (roll * way).sum(1, keepdims=True))
size = rng.uniform(0.3, 0.46, n)
middle = base + way * (size * 0.6)[:, None] - UP * 0.05
foliage = plant.Foliage(middle, size**2 * 0.3, 0.24)
day = foliage.daylight(middle, 0.42)
axis = middle * [1, 1, 0.35] - np.array([0, 0, 1.6])
mass = unit(0.8 * foliage.facing(middle, 3) + 0.7 * unit(axis) + 0.2 * UP)
skin = np.where((rng.random(n) < 0.03), 11, 0)
leaves = plant.leaf_frames("Daun", base, way, up, size, mass, day, skin, np.clip(0.75 + rng.normal(0, 0.2, n), 0, 1.2), rng, group)

k = 620
a, d, turn = rng.uniform(0, 6.28, k), 2.3 * rng.random(k) ** 0.6, rng.uniform(0, 6.28, k)
at = np.stack([np.cos(a) * d * 1.12, np.sin(a) * d, np.zeros(k)], 1)
at[:, 2] = height_at(at)
fdir = np.stack([np.cos(turn), np.sin(turn), rng.normal(0, 0.06, k)], 1)
fdir = unit(fdir)
fup = unit(UP + rng.normal(0, 0.14, (k, 3)))
fup = unit(fup - fdir * (fup * fdir).sum(1, keepdims=True))
fallen = plant.leaf_frames("Gugur", at, fdir, fup, rng.uniform(0.3, 0.5, k), np.tile(UP, (k, 1)), rng.uniform(0.7, 1, k), rng.integers(12, 14, k), np.zeros(k), rng)

# shade on the culms: less light deep in the clump and under the leaves; the inside of the clump is darkest
P, N = np.concatenate(body.P), np.concatenate(body.N)
light = foliage.daylight(P, 0.3) * 0.5 + 0.5
outward = unit(P * [1, 1, 0] + 1e-6)
rim = np.clip(np.hypot(P[:, 0], P[:, 1]) / 1.1, 0, 1)
air = np.clip(light * (0.52 + 0.3 * rim + 0.3 * np.clip((N * outward).sum(1), -0.3, 1) + 0.03 * P[:, 2]), 0.12, 1)
C = np.concatenate(body.C)
C[:, 0] *= air
C[:, 2] = np.exp(-np.maximum(P[:, 2] - 0.12, 0) / 0.18)
body.C = [C]
culm_ob, shoot_ob = body.build("Batang"), shoots.build("Rebung")

# --- painted surfaces ---------------------------------------------------------------------------------------------


def culm_skin(yellow):
    H, W = 384, 512
    prng = np.random.default_rng(31)
    out = np.zeros((H * ROWS, W, 3))
    for row in range(ROWS):
        v, u = paint.grid(H, W)
        k = np.clip((v - 0.02) / 0.96, 0, 1)
        N = lambda cy, cx: noise(prng, cy, cx, H, W)
        streak, fine, patch, speck = N(2, 46) * 0.6 + N(5, 120) * 0.4, N(40, 240), N(4, 5), N(60, 90)
        if row < 4:
            if yellow:
                img = paint.mix(np.broadcast_to([rgb(214, 178, 62), rgb(206, 172, 70), rgb(196, 164, 78), rgb(186, 158, 92)][row], u.shape + (3,)).copy(), rgb(226, 200, 98), patch * 0.6)
                for _ in range(4 + row % 2):
                    cu, wide = prng.random(), prng.uniform(0.006, 0.035)
                    d = np.abs((u - cu + 0.5) % 1 - 0.5) + (streak - 0.5) * 0.006
                    img = paint.mix(img, rgb(72, 108, 44), (1 - step(wide * 0.7, wide, d)) * 0.9)
            else:
                a, b = [(rgb(88, 122, 58), rgb(112, 144, 72)), (rgb(98, 118, 64), rgb(126, 142, 82)), (rgb(110, 122, 82), rgb(140, 148, 108)), (rgb(140, 138, 84), rgb(166, 158, 104))][row]
                img = paint.mix(np.broadcast_to(a, u.shape + (3,)).copy(), b, step(0.25, 0.8, patch * 0.6 + streak * 0.5))
            img *= (0.86 + 0.2 * streak + 0.08 * fine)[..., None]
            # grey crust on older culms, soot running down from the node, wax below the next node
            crust, tone = cells(prng, 26, 20, u + (patch - 0.5) * 0.06, v + (streak - 0.5) * 0.03)
            img = paint.mix(img, rgb(182, 184, 166), step(0.18, 0.5, crust) * (tone > 0.86 - 0.11 * row) * step(0.35, 0.6, N(3, 4)) * 0.6)
            img = paint.mix(img, rgb(54, 52, 40), step(0.6, 0.85, speck * 0.5 + streak * 0.55) * (0.1 + 0.13 * row) * step(0.2, 0.9, 1 - k + patch * 0.4))
            img = paint.mix(img, rgb(206, 212, 192), step(0.8, 0.94, k + (streak - 0.5) * 0.12) * (1 - step(0.965, 0.98, k)) * (0.72 - 0.12 * row))
            img = paint.mix(img, rgb(58, 52, 36), step(0.968, 0.985, k) * 0.85)
            img = paint.mix(img, rgb(70, 66, 44), (1 - step(0.045, 0.12, k + (streak - 0.5) * 0.03)) * 0.6)
            img = paint.mix(img, rgb(188, 166, 124), (1 - step(0.022, 0.034, k)) * 0.95)
            img = paint.mix(img, rgb(72, 54, 36), (1 - step(0.004, 0.01, k)))
        elif row == 4:  # sheath: straw brown, dark hairs, paler at the tip
            img = paint.mix(np.broadcast_to(rgb(150, 112, 68), u.shape + (3,)).copy(), rgb(196, 162, 108), step(0.2, 0.9, k * 0.7 + patch * 0.4))
            img *= (0.72 + 0.32 * streak + 0.2 * fine)[..., None]
            img = paint.mix(img, rgb(62, 42, 26), step(0.62, 0.8, N(46, 210) * 0.6 + streak * 0.45) * (1 - 0.7 * k) * 0.85)
        else:  # cut end: v runs from the hollow middle to the skin
            img = paint.mix(np.broadcast_to(rgb(58, 44, 30), u.shape + (3,)).copy(), rgb(214, 196, 148), step(0.32, 0.5, k))
            img = paint.mix(img, rgb(150, 122, 78), step(0.55, 0.75, fine) * step(0.5, 0.6, k) * 0.4)
            img = paint.mix(img, rgb(96, 104, 60), step(0.93, 0.98, k))
        out[row * H : row * H + H] = img
    return out


half = lambda x: np.interp(x, LEAF[:, 0], LEAF[:, 1])
GREEN = ((78, 112, 44), (104, 140, 56), (130, 160, 72), (158, 180, 104), (146, 168, 92))
prng = np.random.default_rng(9)
one = lambda kind, c=GREEN: paint.blade(prng, 512, 96, half, c, kind, (0, 0, 0), 5, 0.1)
kinds = [one(k) for k in ["plain"] * 6 + ["burnt", "plain", "plain", "burnt"]] + [one("plain", ((120, 152, 60), (146, 176, 74), (166, 190, 90), (190, 206, 126), (180, 196, 110))), one("yellow")] + [one("dry"), one("dry", ((150, 130, 84),) * 5)]
daun = plant.save_skin(STEM, "daun", paint.atlas(kinds))
hijau = plant.save_skin(STEM, "hijau", culm_skin(False))
plant.save_skin(STEM, "kuning", culm_skin(True))
tanah = plant.save_skin(STEM, "tanah", paint.soil())
plant.export(ARGS[0])
print("TREE culm tris", plant.tris(culm_ob.data), "sprigs", n, "x", plant.tris(twig.data), "top", round(top, 2), "wide", np.abs(P[:, :2]).max())

if len(ARGS) > 1:
    import viewer

    obs = {o.name: o for o in viewer.bpy.data.objects}
    for name, image in (("Batang", hijau), ("Rebung", hijau), ("Tanah", tanah)):
        viewer.skinned(obs[name], image)
    viewer.scatter(obs["Daun"], obs["Ranting"], daun, (10, 7))
    viewer.scatter(obs["Gugur"], obs["Ranting"], daun, (10, 7), 12)
    viewer.bpy.data.objects.remove(obs["Ranting"])
    viewer.stage(ARGS[1], viewer.show, 5, 20)
