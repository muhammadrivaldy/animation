"""Pohon pisang, 3.4 m tall, with tandan, jantung, klaras and three anakan.

    blender -b --factory-startup -P source/pohon_pisang.py -- models/pohon-pisang.glb [file.blend]

    Batang  pelepah, petioles, midribs, the cut stump    Helai  leaf blades, cut into strips
    Tandan  rachis, sisir and jantung                    Tanah  soil
    _bagian  0 main plant, 1-3 anakan, 4 dry leaves (klaras)
    _sobek   how far a vertex moves when its leaf is torn to shreds; the mesh itself is the whole leaf
    _lambai, _fase  how a strip flaps;  _tepi  outwards at a strip's edges, for the ink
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
from bark import noise, rgb, step
from skeleton import UP, unit

ARGS = plant.start()
STEM = os.path.splitext(ARGS[0])[0]
rng = np.random.default_rng(21)
STEM_ROWS, LEAF_ROWS = 6, 5
polar = lambda az, r=1.0: np.array([math.cos(az) * r, math.sin(az) * r, 0.0])
in_row = lambda row, k, rows: (row + 0.02 + 0.96 * np.asarray(k)) / rows
smooth = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
BUNCH = -0.72  # where the tandan hangs, in front and to the right
stem_r = lambda z: 0.128 - 0.032 * np.clip(np.asarray(z, float), 0, 1.7) + 0.035 * np.exp(-np.maximum(z, 0) / 0.1)
bent = lambda p, seed: 0.03 * np.sin(p * 1.7 + seed)  # nothing in a plant is quite straight


class Banana:
    def __init__(self):
        self.stem, self.leaf = plant.Sheets(), plant.Sheets()

    def channel(self, c, side, R, phi, thick, row, v, dry=0.0, **data):
        """Pelepah, petiole and midrib are one thing: an arc, open towards the stem, that narrows and thickens."""
        t = unit(np.gradient(c, axis=0))
        o = unit(np.cross(side, t))
        a_out, a_in = np.linspace(-1, 1, 15), np.linspace(1, -1, 9)
        k = np.concatenate([a_out, a_in, [-1]])
        r = np.concatenate([np.ones(15), np.zeros(9), [1]])
        ang = phi[:, None] * k
        rad = R[:, None] - thick[:, None] * (1 - r)
        P = c[:, None] + (np.cos(ang) * rad)[..., None] * o[:, None] + (np.sin(ang) * rad)[..., None] * side
        UV = np.stack(np.broadcast_arrays(0.5 + 0.48 * k * np.clip(phi[:, None] * R[:, None] / 0.25, 0.12, 1), in_row(row, v, STEM_ROWS)[:, None]), -1)
        state = np.broadcast_to(np.array([1, 0.5, 0.0]), P.shape).copy()
        state[..., 0] = np.where(r > 0.5, 1, 0.8)
        self.stem.grid(P, UV, state, np.broadcast_to(R[:, None], P.shape[:2]) * 0.8, wrap=True, **data)

    def blade(self, m, side, size, wide, rib, row, torn, fold=0.26, strips=0.085, ground=False):
        """A blade along the midrib m (points), cut into strips that can hang down. torn 0..1: how far they do."""
        t = unit(np.gradient(m, axis=0))
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(m, axis=0), axis=1))])
        full = s[-1]
        at = lambda A, x: np.stack([np.interp(x, s, A[:, i]) for i in range(3)], -1)
        half = lambda x: wide * np.interp(x / full, [0, 0.05, 0.16, 0.4, 0.7, 0.88, 0.96, 1], [0.05, 0.5, 0.84, 1, 0.95, 0.68, 0.36, 0.03])
        V = np.array([0, 0.14, 0.32, 0.52, 0.72, 0.89, 1.0])
        for sign in (-1, 1):
            a = 0.0
            while a < full - 1e-6:
                b = a + strips * rng.choice([0.35, 0.7, 1.0, 1.7, 2.6], p=[0.2, 0.25, 0.25, 0.2, 0.1]) * rng.uniform(0.8, 1.2)
                b = full if full - b < 0.05 else b
                x = np.linspace(a, b, max(3, int((b - a) / 0.05) + 2))
                mid = (a + b) / 2
                M, T, L = at(m, x), unit(at(t, x)), half(x)
                O = unit(np.cross(side, T))
                edge = 1 + 0.02 * np.sin(x * 60 + sign) + 0.015 * np.sin(x * 23)
                reach = (L * edge)[:, None] * V
                lift = fold * reach - 0.62 * reach**2 / wide + 0.012 * np.sin(x * 26 + sign)[:, None] * V**2
                root = M + sign * side * (rib(x / full) * 0.7)[:, None]
                whole = root[:, None] + sign * side * (reach * 0.96)[..., None] - O[:, None] * lift[..., None] + T[:, None] * (0.16 * reach)[..., None]
                # the same strip, hanging: it bends towards the ground along its length, twists and narrows
                t0, o0 = unit(at(t, mid)), unit(np.cross(side, unit(at(t, mid))))
                d0 = unit(sign * side * 0.96 - o0 * fold * 0.8 + t0 * 0.16)
                droop, twist = torn * rng.uniform(0.25, 1.25), torn * rng.normal(0, 0.75)
                q = np.clip(droop * V**0.8, 0, 0.93)[:, None]
                d = unit(d0 * (1 - q) - UP * q + t0 * rng.normal(0, 0.12) * V[:, None])
                long = float(half(mid)) * rng.uniform(0.84, 1.0)
                path = np.concatenate([np.zeros((1, 3)), np.cumsum((d[1:] + d[:-1]) / 2 * np.diff(V)[:, None] * long, 0)])
                turn = (twist * V)[:, None]
                across = (t0 * np.cos(turn) + np.cross(d, t0) * np.sin(turn)) * (1 - 0.3 * torn * V[:, None])
                hang = root[:, None] + path + (x - mid)[:, None, None] * (across - t0)
                if ground:
                    for A in (whole, hang):
                        A[..., 2] = np.maximum(A[..., 2], 0.012 + 0.02 * rng.random())
                shape = whole + 0.7 * (hang - whole)
                N = unit(np.cross(np.gradient(shape, axis=1), np.gradient(shape, axis=0)))
                out = np.zeros_like(whole)
                out[0] -= T[0]
                out[-1] += T[-1]
                out[:, -1] += d[-1]
                out[:, 0] = 0
                rim = np.zeros(whole.shape[:2])
                rim[0], rim[-1] = 0.75, 0.75
                rim[:, -1] = 1
                rim *= V**0.5
                wave = -sign * N * (0.05 * wide / 0.27 * V**1.5)[None, :, None] * (not ground)
                fase = rng.uniform(0, 6.28) + x[:, None] * 2 + V * 0.9
                for under in (False, True):
                    UV = np.stack(np.broadcast_arrays(0.01 + 0.98 * (x / full)[:, None], in_row(2 if under and row != 3 else row, V, LEAF_ROWS)[None]), -1)
                    state = np.stack([np.full(rim.shape, 0.9 if under else 1.0), rim, 0 * rim], -1)
                    self.leaf.grid(whole, UV, state, 0.0 if under else 0.02, normals=N, flip=(sign > 0) != under, sobek=hang - whole, tepi=unit(out + 1e-9) * (np.abs(out).sum(-1, keepdims=True) > 0), lambai=wave, fase=fase)
                a = b

    def frond(self, az, rank, exit_z, tilt0, tilt1, long, wide, row, torn, low=0.0, dry=False, power=1.4):
        h, side = polar(az), np.cross(UP, polar(az))
        petiole = 0.24 if dry else 0.34
        s = np.concatenate([np.linspace(low - exit_z, 0, 12)[:-1], np.linspace(0, petiole, 12)[:-1], np.linspace(petiole, petiole + long, 34)])
        k = np.clip(s / (petiole + long), 0, 1)
        tilt = np.where(s > 0, tilt0 * smooth(0, 0.12, s) + (tilt1 - tilt0) * k**power, 0)
        step_ = np.diff(s)[:, None]
        way = np.sin(tilt)[:, None] * h + np.cos(tilt)[:, None] * UP + side * (0.1 * math.sin(rank * 5) * k**2)[:, None]
        c = UP * low + np.concatenate([[np.zeros(3)], np.cumsum((way[1:] + way[:-1]) / 2 * step_, 0)])
        rs = stem_r(low + s - s[0]) + 0.0035 * rank
        rs = np.where(s > 0, stem_r(exit_z) + 0.0035 * rank, rs)
        thin = np.interp(s, [0, petiole, petiole + long], [0.029, 0.021, 0.0025]) * (0.6 if dry else 1)
        R = rs + (thin - rs) * smooth(-0.22 if dry else -0.05, petiole * 0.85, s)
        c = c + h * np.where(s > 0, rs - R, rs - R)[:, None]
        c[:, 0] += bent(c[:, 2], 0) - bent(0, 0)
        phi = np.interp(s, [-0.1, petiole * 0.8, petiole, petiole + long * 0.4], [2.25, 2.1, 1.75, 1.6])
        if dry:  # what is left of an old pelepah: a strip, with the green stem showing beside it
            phi = np.where(s < 0, 0.34 + 0.14 * smooth(low - exit_z, 0, s) + 0.07 * np.sin(s * 11 + rank * 3), phi * smooth(-0.3, 0.1, s) + 0.48 * (1 - smooth(-0.3, 0.1, s)))
        thick = np.interp(s, [-0.1, petiole * 0.8, petiole, petiole + long], [0.007, 0.013, 0.014, 0.0015]) * (0.6 if dry else 1)
        cut = 11 + 8
        part = 4.0 if dry else 0.0
        self.channel(c[: cut + 1], side, R[: cut + 1], phi[: cut + 1], thick[: cut + 1], 1 if dry else 0, np.clip((c[: cut + 1, 2]) / 1.85, 0, 1), bagian=part)
        self.channel(c[cut:], side, R[cut:], phi[cut:], thick[cut:], 1 if dry else 2, np.linspace(0.05, 0.95, len(s) - cut), bagian=part)
        j = 22
        begin = len(self.leaf.P)
        rib = lambda x: np.interp(x * long + petiole, s, R)
        self.blade(c[j:], side, long, wide, rib, row, torn, strips=0.06 if dry else 0.085)
        for part_list in range(begin, len(self.leaf.P)):
            self.leaf.data.setdefault("bagian", []).append(np.full(len(self.leaf.P[part_list]), part))

    def peel(self, az, height, half, lift, row=1):
        """An old pelepah, cut or rotted off, coming loose at the top."""
        k = np.linspace(0, 1, 9)
        col = np.linspace(-1, 1, 11)
        ragged = 1 - 0.3 * np.abs(col) ** 2 - 0.12 * rng.random(11)
        z = height * k[:, None] * ragged - 0.03
        ang = az + half * col * (1 - 0.25 * k[:, None] ** 2)
        r = stem_r(z) + 0.045 + lift * k[:, None] ** 3
        P = np.stack([np.cos(ang) * r + bent(z, 0) - bent(0, 0), np.sin(ang) * r, z], -1)
        N = unit(P * [1, 1, 0])
        UV = np.stack(np.broadcast_arrays(0.5 + 0.45 * col * half / 1.4 + 0.1 * math.sin(az * 7), in_row(row, 0.02 + 0.9 * k, STEM_ROWS)[:, None]), -1)
        self.stem.grid(P, UV, (1, 0.5, 0), 0.05, normals=N, bagian=0.0)
        self.stem.grid(P - N * 0.004, UV, (0.55, 0.5, 0), 0.0, normals=N, flip=True, bagian=0.0)

    def grown(self, leaves, wide=0.33, torn=1.0, peels=6, turn=0.0, clear=None):
        z = np.linspace(-0.05, 1.55, 14)
        p = np.stack([bent(z, 0) - bent(0, 0), 0 * z, z], 1)
        self.stem.tube(p, np.tile(UP, (14, 1)), np.tile([1.0, 0, 0], (14, 1)), stem_r(z) * np.append(np.ones(13), 0.5), 1, in_row(0, np.clip(z / 1.85, 0, 1), STEM_ROWS), (0.9, 0.5, 0), 20, bagian=0.0)
        for i in range(leaves):  # youngest first, in a spiral
            age = i / (leaves - 1)
            az = turn + i * 2.42 + rng.normal(0, 0.12)
            if clear is not None and age > 0.3:
                off = (az - clear + math.pi) % math.tau - math.pi
                if abs(off) < 0.62:
                    az += math.copysign(0.62, off) - off
            self.frond(az, 1 + 9 * age, 1.62 - 0.34 * age, math.radians(3 + 30 * age + rng.normal(0, 3)), math.radians(24 + 108 * age + rng.normal(0, 8)),
                       rng.uniform(1.6, 1.85) * (0.86 + 0.14 * age), wide * rng.uniform(0.92, 1.08) * (0.8 + 0.2 * min(1, age * 4)),
                       4 if age < 0.12 else 1 if age > 0.66 else 0, torn * min(1, 0.12 + 1.25 * age), low=0.0 if age > 0.45 else 0.7)
        # pucuk: the next leaf, still rolled up
        k = np.linspace(0, 1, 16)
        q = np.stack([0.02 + 0.05 * k**2, 0.03 * np.sin(k * 3), 1.4 + 1.62 * k], 1)
        self.stem.tube(q, unit(np.gradient(q, axis=0)), np.tile([1.0, 0, 0], (16, 1)), np.interp(k, [0, 0.35, 0.6, 0.9, 1], [0.03, 0.026, 0.03, 0.014, 0.002]), 0.6, in_row(2, k * 0.9 + 0.05, STEM_ROWS), (1, 0.5, 0), 9, bagian=0.0)
        for i in range(peels):
            self.peel(turn + i * 2.4 + rng.normal(0, 0.2), rng.uniform(0.25, 0.85), rng.uniform(0.4, 1.0), rng.uniform(0.0, 0.05))


stem, leaf = plant.Sheets(), plant.Sheets()


def put(one, part, foot, size, turn):
    c, s = math.cos(turn), math.sin(turn)
    spin = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
    for src, dst in ((one.stem, stem), (one.leaf, leaf)):
        dst.F += [f + dst.count for f in src.F]
        dst.P += [p @ spin * size + foot for p in src.P]
        dst.N += [n @ spin for n in src.N]
        dst.UV += src.UV
        dst.C += src.C
        for k, xs in src.data.items():
            grow = size if k in ("sobek", "lambai", "r") else 1
            dst.data.setdefault(k, []).extend([(x @ spin if x.ndim == 2 else x) * grow + (part if k == "bagian" and part else 0) for x in xs])
        dst.count += src.count


main = Banana()
main.grown(12, turn=0.5, clear=BUNCH)
for i, az in enumerate((2.6, -2.35, 0.75, 1.75, -1.75)):  # klaras: dead leaves folded down against the stem
    main.frond(az, 11 + i * 0.4, 1.12 + 0.06 * i, math.radians(38), math.radians(178), rng.uniform(0.85, 1.1), 0.15, 3, 1.0, low=0.0, dry=True, power=0.42)
put(main, 0, np.zeros(3), 1, 0)
for part, az, far, size, n, wide in ((1, -2.55, 0.62, 0.52, 7, 0.24), (2, 0.35, 0.66, 0.36, 5, 0.2), (3, 2.0, 0.6, 0.66, 8, 0.28)):
    young = Banana()
    young.grown(n, wide=wide, torn=0.55, peels=3, turn=az)
    put(young, part, polar(az, far), size, az)

# one dead leaf on the ground
lying = Banana()
k = np.linspace(0, 1, 24)
m = np.stack([-0.25 + 1.25 * k, -0.78 - 0.32 * np.sin(k * 2.2), 0.05 + 0.02 * np.sin(k * 9)], 1)
side = unit(np.cross(UP, unit(m[-1] - m[0]) * [1, 1, 0]))
lying.blade(m, side, 1.2, 0.17, lambda x: 0.012 - 0.01 * np.asarray(x), 3, 0.7, ground=True)
lying.channel(m, side, np.linspace(0.013, 0.003, 24), np.full(24, 1.6), np.linspace(0.01, 0.002, 24), 1, k, bagian=4.0)
lying.leaf.data["bagian"] = [np.full(len(p), 4.0) for p in lying.leaf.P]
put(lying, 0, np.zeros(3), 1, 0)

# a plant that already fruited, cut down
cut, h, r = np.array([0.36, -0.5, 0]), 0.19, 0.088
z = np.linspace(-0.05, h, 7)
turnless = np.tile([1.0, 0, 0], (7, 1))
stem.tube(cut + z[:, None] * UP, np.tile(UP, (7, 1)), turnless, r * (1 + 0.25 * np.exp(-np.maximum(z, 0) / 0.05)), 1, in_row(1, 0.1 + 2 * np.maximum(z, 0), STEM_ROWS), (1, 0.5, 0), 22, bagian=0.0)
tops = np.array([1, 0.98, 0.7, 0.4, 0.02])
stem.tube(cut + (h + np.array([0, 0.004, 0.0, 0.012, 0.02]))[:, None] * UP, np.tile(UP, (5, 1)), turnless[:5], r * tops, 1, in_row(5, 1 - tops, STEM_ROWS), (1, 0.5, 0), 22, bagian=0.0)

# --- tandan -------------------------------------------------------------------------------------------------------

fruit = plant.Sheets()
fruit_row = lambda row, k: in_row(row, k, 8)
h, across = polar(BUNCH), np.cross(UP, polar(BUNCH))
way = np.array([(0, 1.35), (0.0, 1.66), (0.07, 1.92), (0.23, 2.04), (0.38, 1.95), (0.45, 1.72), (0.47, 1.35), (0.475, 1.0), (0.48, 0.74)])
stalk = skeleton.resample({"pos": way[:, :1] * h + way[:, 1:] * UP, "r": np.array([0.034, 0.034, 0.033, 0.032, 0.031, 0.028, 0.022, 0.016, 0.013]), "root": True, "gap": 0.04}, 0)
n = len(stalk["p"])
knob = 1 + 0.06 * np.sin(np.arange(n) * 2.1)
fruit.tube(stalk["p"], stalk["t"], stalk["n"], stalk["r"] * knob, 0.6, fruit_row(0, np.linspace(0, 1, n)), (1, 0, 0), 10)
F_LEN = np.linspace(0, 1, 11)
F_R = np.array([0.42, 0.44, 0.62, 0.92, 1.0, 1.02, 1.0, 0.9, 0.62, 0.32, 0.26])
five = 1 + 0.045 * np.cos(5 * np.linspace(0, math.tau, 11))


def finger(base, out, long, r, order):
    """Starts sideways, then turns up towards the light."""
    p, d = [base], unit(out)
    for i in range(10):
        d = unit(d + UP * (0.05 + 0.2 * F_LEN[i]))
        p.append(p[-1] + d * long / 10)
    p = np.array(p)
    t = unit(np.gradient(p, axis=0))
    side = unit(np.cross(t, UP) + 1e-6)
    side = unit(side - t * (side * t).sum(1, keepdims=True))
    fruit.tube(p, t, side, r * F_R, 1, fruit_row(1, F_LEN), (1, order, 0), 10, shape=five)


down = [i for i in range(n) if stalk["p"][i][2] < 1.78 and stalk["t"][i][2] < -0.6]
HANDS = 8
for k in range(HANDS):
    x = k / (HANDS - 1)
    zc = 1.7 - 0.66 * x**0.95
    i = min(down, key=lambda i: abs(stalk["p"][i][2] - zc))
    c, facing = stalk["p"][i], BUNCH + 0.4 + k * 2.5
    count, big = round(16 - 5 * x), 1.08 - 0.34 * x
    for j in range(count):
        row = j % 2
        a = facing + (j / (count - 1) - 0.5) * 3.3 + rng.normal(0, 0.03)
        out = polar(a) - UP * (0.12 if row else -0.12) + rng.normal(0, 0.03, 3)
        base = c + polar(a) * stalk["r"][i] * 0.7 + UP * (0.012 if row else -0.012) - UP * 0.01 * abs(j / count - 0.5)
        finger(base, out, 0.185 * big * rng.uniform(0.93, 1.05), 0.0195 * big, x)

# jantung: bracts folded over each other, the outer one lifted off a row of flowers
end, axis = stalk["p"][-1], unit(stalk["t"][-1])
e1 = unit(np.cross(axis, [0.3, 1, 0.1]))
e2 = np.cross(axis, e1)
BUD, fat = 0.23, lambda k: 0.058 * np.sin(np.pi * np.clip(k, 0, 1) ** 0.72) ** 0.8 + 0.001
k = np.linspace(0, 1, 14)
fruit.tube(end + (k * BUD - 0.01)[:, None] * axis, np.tile(axis, (14, 1)), np.tile(e1, (14, 1)), fat(k) * 0.98, 1, fruit_row(2, k), (0.9, 0, 0), 16)


def bract(turn, a, b, half, off, lift=0.0):
    k, col = np.linspace(0, 1, 12), np.linspace(-1, 1, 11)
    x = a + (b - a) * k
    wide = half * np.sin(np.pi * np.clip(0.18 + 0.8 * k, 0, 1)) ** 0.6
    ang = turn + wide[:, None] * col
    rad = (fat(x) + off)[:, None] * np.ones(11)
    axial = x * BUD - 0.01
    P = end + axial[:, None, None] * axis + (np.cos(ang) * rad)[..., None] * e1 + (np.sin(ang) * rad)[..., None] * e2
    if lift:
        o = math.cos(turn) * e1 + math.sin(turn) * e2
        hinge = P[0, 5]
        th = lift * smooth(0, 0.5, k)[:, None, None]
        v = P - hinge
        va, vo = (v @ axis)[..., None], (v @ o)[..., None]
        P = P + axis * (va * np.cos(th) - vo * np.sin(th) - va) + o * (va * np.sin(th) + vo * np.cos(th) - vo)
    UV = np.stack(np.broadcast_arrays(0.5 + 0.4 * col, fruit_row(2, 0.04 + 0.92 * k)[:, None]), -1)
    # columns run around the bud, rows down along it: the front has to be the outside
    N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
    o = P - (end + ((P - end) @ axis)[..., None] * axis)
    out = (N * o).sum() > 0
    fruit.grid(P, UV, (1, 0, 0), 0.03, normals=N, flip=not out)
    fruit.grid(P - (N if out else -N) * 0.002, UV + [0, 0.125], (0.85, 0, 0), 0.0, normals=N, flip=out)


for j in range(5):
    bract(j * 2.4 + 0.6, 0.03 * j, 1.0 - 0.025 * j, 1.25, 0.0025 + 0.0022 * j)
bract(BUNCH + 2.2, 0.0, 0.72, 1.0, 0.016, lift=1.05)
lifted = math.cos(BUNCH + 2.2) * e1 + math.sin(BUNCH + 2.2) * e2
for j in range(9):  # flowers
    a = BUNCH + 2.2 + (j - 4) * 0.2
    o = math.cos(a) * e1 + math.sin(a) * e2
    b = end + axis * 0.012 + o * 0.03
    p = np.array([b + (o * 0.8 + axis * 0.9) * s for s in (0, 0.014, 0.028, 0.04)])
    fruit.tube(p, np.tile(unit(o * 0.8 + axis * 0.9), (4, 1)), np.tile(np.cross(unit(o * 0.8 + axis * 0.9), unit(np.cross(o, axis))), (4, 1)), np.array([0.003, 0.0045, 0.0055, 0.002]), 0.2, fruit_row(1, [0.02, 0.3, 0.5, 0.9]), (1, 0, 0), 5)

# --- light in the folds -------------------------------------------------------------------------------------------

sets, body, faces, count = (stem, leaf, fruit), [], [], 0
for s in sets:
    P = np.concatenate(s.P)
    if "sobek" in s.data:
        P = P + 0.7 * np.concatenate(s.data["sobek"])
    body.append(P)
    faces.append(np.concatenate(s.F) + count)
    count += len(P)
for s, P in zip(sets, body):
    air = plant.open_air(np.concatenate(body), np.concatenate(faces), P, np.concatenate(s.N), 0.34, np.random.default_rng(1), 9)
    C = np.concatenate(s.C)
    C[:, 0] *= np.clip(0.16 + 1.0 * air**0.8, 0.15, 1)
    if s is stem:
        C[:, 2] = np.exp(-np.maximum(P[:, 2] - 0.05, 0) / 0.12)
    s.C = [C]
objects = [s.build(name) for s, name in zip(sets, ("Batang", "Helai", "Tandan"))]
soil = plant.mound("Tanah", 0.62, 0.075)

# --- painted surfaces ---------------------------------------------------------------------------------------------


def stem_skin():
    H, W = 320, 640
    prng = np.random.default_rng(8)
    out = np.zeros((H * STEM_ROWS, W, 3))
    for row in range(STEM_ROWS):
        v, u = paint.grid(H, W)
        k = np.clip((v - 0.02) / 0.96, 0, 1)
        N = lambda cy, cx: noise(prng, cy, cx, H, W)
        fibre, fine, patch = N(3, 90) * 0.6 + N(7, 200) * 0.4, N(24, 300), N(5, 6)
        flat = lambda *c: np.broadcast_to(rgb(*c), u.shape + (3,)).copy()
        if row == 0:  # pelepah: green, sooty blotches, brown and dry towards the ground and along the rims
            img = paint.mix(flat(134, 148, 74), rgb(168, 182, 98), step(0.25, 0.85, k * 0.75 + patch * 0.4))
            img *= (0.84 + 0.26 * fibre + 0.06 * fine)[..., None]
            blot = N(9, 26) * 0.7 + N(26, 70) * 0.35
            img = paint.mix(img, rgb(74, 52, 34), step(0.6, 0.74, blot + 0.1 * (0.5 - k)) * 0.78)
            img = paint.mix(img, rgb(128, 90, 54), (1 - step(0.02, 0.42, k + (fibre - 0.5) * 0.36)) * 0.85)
            rim = np.minimum(u, 1 - u)
            img = paint.mix(img, rgb(112, 72, 44), (1 - step(0.02, 0.07, rim + (fine - 0.5) * 0.03)) * 0.85)
        elif row == 1:  # dry and papery
            img = paint.mix(flat(128, 92, 58), rgb(182, 146, 100), step(0.25, 0.8, fibre * 0.7 + patch * 0.4))
            img *= (0.76 + 0.3 * fibre + 0.14 * fine)[..., None]
            img = paint.mix(img, rgb(66, 46, 32), step(0.62, 0.8, N(6, 60)) * 0.7)
        elif row == 2:  # petiole and midrib: pale waxy green, yellowish at the tip
            img = paint.mix(flat(158, 176, 92), rgb(204, 208, 134), step(0.1, 0.9, k))
            img *= (0.92 + 0.12 * fibre)[..., None]
            img = paint.mix(img, rgb(120, 84, 52), step(0.68, 0.8, N(20, 24)) * (1 - step(0.1, 0.5, k)) * 0.7)
        elif row == 5:  # cut through: rings of pelepah, each one a sponge of air cells
            ring = (k * 7 + 0.12 * np.sin(u * 6.28 * 3 + 1)) % 1
            img = paint.mix(flat(214, 200, 154), rgb(150, 120, 78), step(0.86, 0.96, ring) + (1 - step(0.02, 0.1, ring)) * 0.8)
            img = paint.mix(img, rgb(170, 146, 98), step(0.55, 0.7, N(30, 120)) * 0.5)
            img = paint.mix(img, rgb(118, 82, 50), step(0.5, 0.8, patch) * 0.45)
        else:
            img = flat(128, 128, 90)
        out[row * H : row * H + H] = img
    return out


def leaf_skin():
    """u along the leaf, v from the midrib to the edge."""
    H, W = 200, 1792
    prng = np.random.default_rng(17)
    out = np.zeros((H * LEAF_ROWS, W, 3))
    looks = [((62, 104, 38), (92, 140, 52)), ((82, 114, 42), (118, 146, 58)), ((126, 160, 92), (152, 182, 112)), ((120, 86, 50), (170, 132, 84)), ((116, 162, 62), (142, 184, 82))]
    for row, (a, b) in enumerate(looks):
        v, u = paint.grid(H, W)
        k = np.clip((v - 0.02) / 0.96, 0, 1)
        N = lambda cy, cx: noise(prng, cy, cx, H, W)
        vein = N(2, 420) * 0.55 + N(3, 170) * 0.45
        patch, spots = N(3, 14), N(26, 200)
        img = paint.mix(np.broadcast_to(rgb(*a), u.shape + (3,)).copy(), rgb(*b), step(0.2, 0.85, patch * 0.5 + vein * 0.55))
        line = np.abs(((u + 0.03 * k * k) * 150 + (N(2, 60) - 0.5) * 0.5) % 1 - 0.5)
        img *= (0.9 + 0.16 * vein - 0.12 * (1 - step(0.02, 0.12, line)))[..., None]
        if row != 3:
            img = paint.mix(img, rgb(206, 212, 138), (1 - step(0.0, 0.05, k)) * 0.95)  # midrib
            img = paint.mix(img, img * [1.15, 1.12, 0.95], (1 - step(0.03, 0.3, k)) * 0.6)
            old = {0: 0.18, 1: 0.6, 2: 0.2, 4: 0.0}[row]
            edge = k + (N(4, 90) - 0.5) * 0.35 + (patch - 0.5) * 0.3
            img = paint.mix(img, rgb(196, 176, 66), step(0.8 - 0.22 * old, 1.0 - 0.1 * old, edge) * old * 0.85)
            img = paint.mix(img, rgb(126, 84, 44), step(0.92 - 0.14 * old, 1.02 - 0.12 * old, edge) * min(1, old * 1.6))
            img = paint.mix(img, rgb(104, 74, 40), step(0.77, 0.86, spots) * (0.1 + 0.45 * old) * (row != 4))  # sigatoka flecks
        else:
            img *= (0.8 + 0.34 * N(5, 260))[..., None]
            img = paint.mix(img, rgb(74, 52, 34), step(0.6, 0.85, N(6, 50)) * 0.6)
            img = paint.mix(img, rgb(200, 168, 116), step(0.62, 0.8, N(4, 130)) * 0.5)
        out[row * H : row * H + H] = img
    return out


def fruit_skin():
    """Lower half: rachis, green fingers, jantung, the bracts' inner side. Upper half: the same, ripe."""
    H, W = 256, 512
    prng = np.random.default_rng(5)
    out = np.zeros((H * 8, W, 3))
    v, u = paint.grid(H, W)
    k = np.clip((v - 0.02) / 0.96, 0, 1)
    for ripe in (0, 1):
        N = lambda cy, cx: noise(prng, cy, cx, H, W)
        flat = lambda *c: np.broadcast_to(rgb(*c), u.shape + (3,)).copy()
        fibre, patch, speck = N(4, 70), N(5, 5), N(70, 120)
        # rachis with the scars of fallen bracts
        img = paint.mix(flat(128, 142, 70), rgb(160, 170, 92), fibre)
        scar = np.abs((k * 26 + 0.25 * np.sin(u * 6.28)) % 1 - 0.5)
        img = paint.mix(img, rgb(96, 70, 44), (1 - step(0.02, 0.1, scar)) * step(0.45, 0.6, k) * 0.8 + step(0.7, 0.85, speck) * 0.4)
        out[ripe * 4 * H : ripe * 4 * H + H] = img
        # fingers: ribs, black flecks, a dry black tip
        rib = np.abs((u * 5 + 0.0) % 1 - 0.5) * 2
        if ripe:
            img = paint.mix(flat(222, 178, 40), rgb(242, 208, 74), step(0.2, 0.8, patch * 0.6 + rib * 0.3))
            img = paint.mix(img, rgb(150, 168, 62), (1 - step(0.06, 0.3, k)) * 0.8 + step(0.84, 0.95, k) * 0.5)
            img = paint.mix(img, rgb(96, 58, 26), step(0.78, 0.86, speck) * 0.7 + step(0.74, 0.84, N(18, 26)) * 0.25)
        else:
            img = paint.mix(flat(88, 122, 44), rgb(126, 156, 66), step(0.2, 0.8, patch * 0.5 + rib * 0.4 + k * 0.1))
            img = paint.mix(img, rgb(156, 172, 92), (1 - step(0.04, 0.22, k)) * 0.7)
            img = paint.mix(img, rgb(62, 58, 32), step(0.76, 0.85, speck) * 0.6)
        img = paint.mix(img, img * 0.72, (1 - step(0.03, 0.2, rib)) * 0.6 * step(0.12, 0.3, k) * (1 - step(0.8, 0.9, k)))
        img = paint.mix(img, rgb(48, 36, 26), step(0.915, 0.95, k + (speck - 0.5) * 0.03))
        out[(ripe * 4 + 1) * H : (ripe * 4 + 2) * H] = img
        # jantung: maroon under grey wax; inside of a bract: bright red
        img = paint.mix(flat(104, 34, 50), rgb(140, 52, 62), step(0.2, 0.8, fibre * 0.6 + k * 0.4))
        img = paint.mix(img, rgb(158, 118, 138), step(0.5, 0.85, N(3, 60) * 0.5 + patch * 0.5) * 0.5)
        img = paint.mix(img, rgb(72, 62, 42), step(0.93, 1.0, k) * 0.8)
        out[(ripe * 4 + 2) * H : (ripe * 4 + 3) * H] = img * (0.86 + 0.2 * fibre)[..., None]
        out[(ripe * 4 + 3) * H : (ripe * 4 + 4) * H] = paint.mix(flat(170, 58, 58), rgb(206, 110, 88), fibre * 0.7)
    return out


batang = plant.save_skin(STEM, "batang", stem_skin())
daun = plant.save_skin(STEM, "daun", leaf_skin())
tandan = plant.save_skin(STEM, "tandan", fruit_skin())
tanah = plant.save_skin(STEM, "tanah", paint.soil())
plant.export(ARGS[0])
print("TREE tris", [plant.tris(o.data) for o in objects], "top", round(max(p[:, 2].max() for p in body), 2), "wide", round(np.abs(body[1][:, :2]).max(), 2))

if len(ARGS) > 1:
    import viewer

    for ob, image in zip(objects + [soil], (batang, daun, tandan, tanah)):
        viewer.skinned(ob, image)
    viewer.stage(ARGS[1], viewer.show, 1.7, 7.5)
