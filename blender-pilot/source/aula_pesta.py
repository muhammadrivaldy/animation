"""Gedung aula, 5 of 5: the wedding. Pelaminan (stage, arched backdrop, carved seats), flower stands, floor lamps, penjor
of janur, papan bunga. Flowers and leaves are single models; the nodes `*-di` hold one triangle per flower, with `_part`
telling its corners: 0 = foot, 1 = foot + facing * size, 2 = foot + side * size. The component plants them.
Run: blender -b --factory-startup -P aula_pesta.py -- <files/pesta.glb> <out.blend>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from aula import *

OUT, BLEND = plant.start()
rng = np.random.default_rng(241)
M = {}
mesh = lambda n: M.setdefault(n, S.Mesh(n))
C = THING
WHITE, GOLD, IVORY, GLOW, BAMBOO = (C[n] for n in "white gold ivory glow bamboo".split())
YS = FL + 0.4
st, kn = mesh("panggung"), mesh("kain-panggung")

# ---- flowers -----------------------------------------------------------------------------------------------------------------------
def cup(R, h, turn, n=5, per=4, open_=1.0):
    """One ring of petals: a bowl that rises steeply, its lips rolled outwards over the ring outside it."""
    a = np.linspace(0, math.tau, n * per, endpoint=False)
    lobe = np.abs(np.sin(a * n / 2)) ** 5  # 1 where two petals meet
    twist = 0.05 * R * np.cos(a * n / 2 + 0.6)  # one edge of a petal lies over the next
    G = []
    for r, y, k in ((0.25, 0.0, 0), (0.78, 0.22, 0.1), (0.96, 0.62, 0.3), (1.0, 0.9, 0.7), (1.0 + 0.2 * open_, 1.0, 1), (1.0 + 0.36 * open_, 0.93, 1)):
        q = R * r * (1 - 0.1 * lobe * k) + twist * k
        G.append(np.stack([q * np.cos(a + turn), h * (y - 0.13 * lobe * k), q * np.sin(a + turn)], 1))
    return grid(np.stack(G), wrap=True)


rose = mesh("mawar")  # radius about 1, opens towards +y
for k, (R, h, n, o) in enumerate(((0.74, 0.5, 5, 1.0), (0.56, 0.68, 5, 0.95), (0.4, 0.82, 5, 0.85), (0.26, 0.92, 4, 0.7), (0.13, 0.97, 3, 0.5))):
    rose.add(cup(R, h, k * 0.66, n, 4 if k < 4 else 3, o), variant=k / 8, sheet=True, ink=0.03 if k == 0 else 0.011)
rose.add(S.lathe([(0, 0.7), (0.07, 0.8), (0.05, 0.92), (0, 0.95)], 6), variant=5 / 8, ink=0)
mum = mesh("krisan")
for k, (n, r, h, up) in enumerate(((13, 1.0, 0.12, 0.12), (12, 0.82, 0.2, 0.28), (10, 0.58, 0.27, 0.42))):
    for i in range(n):
        a = (i + 0.5 * (k % 2)) * math.tau / n
        d, s = np.array([math.cos(a), 0, math.sin(a)]), np.array([-math.sin(a), 0, math.cos(a)])
        w = 2.4 * r / n
        G = np.array([[d * r * t + s * w * b * e + [0, h + up * math.sin(t * 2.4) * r - 0.05 * abs(b) , 0] for b in (-1, 0, 1)] for t, e in ((0.12, 0.35), (0.55, 0.95), (0.88, 0.75), (1.0, 0.2))])
        mum.add(grid(G), variant=k / 8, sheet=True, ink=0.022)
mum.add(S.lathe([(0, 0.3), (0.2, 0.36), (0.2, 0.44), (0.1, 0.52), (0, 0.54)], 10), variant=7 / 8, ink=0.015)
lf = mesh("daun-bunga")  # length 1 along +y, face towards +z
G = np.array([[(b * w, t, 0.16 * math.sin(t * 2.6) - 0.1 * abs(b) * w * 4 * 0.5) for b in (-1, -0.5, 0, 0.5, 1)] for t, w in ((0, 0.02), (0.15, 0.16), (0.4, 0.25), (0.65, 0.2), (0.85, 0.1), (1, 0.01))])
lf.add(grid(G), sheet=True, ink=0)


class Bed:
    """Where flowers and leaves go."""

    def __init__(self, suffix=""):
        self.m = {k: mesh(f"{k}-di{suffix}") for k in ("mawar", "krisan", "daun-bunga")}

    def one(self, kind, at, face, size, colour, dark, r):
        face = unit(np.asarray(face, float))
        side = np.cross(face, r.normal(size=3))
        side = unit(side)
        at = np.asarray(at, float)
        self.m[kind].add((np.array([at, at + face * size, at + side * size]), [(0, 1, 2)], [[(0, 0), (1, 0), (0, 1)]]), variant=C[colour], dirt=dark, sheet=True, ink=0, part=[0, 1, 2])

    def cloud(self, centres, radii, n, r, colours, front=(0, 0.25, 1), size=(0.045, 0.085), leaves=1.4, mums=0.15, spread=1.0):
        """n flowers packed on blobs that follow `centres` (points of a path), leaves poking out between them."""
        centres, radii = np.asarray(centres, float), np.asarray(radii, float)
        L = np.linspace(0, len(centres) - 1, 400)
        pick = lambda: (lambda t: (np.array([np.interp(t, range(len(centres)), centres[:, k]) for k in range(3)]), np.interp(t, range(len(radii)), radii)))(r.random() * (len(centres) - 1))
        put, front = [], unit(np.asarray(front, float))
        for _ in range(n * 14):
            c, R = pick()
            d = unit(r.normal(size=3) + front * 0.9)
            if d @ front < -0.25:
                continue
            s = r.uniform(*size) * (0.8 + 0.4 * r.random())
            p = c + d * (R - s * 0.45) * [1, 0.92, 1]
            if all(np.linalg.norm(p - q) > (s + t) * 0.66 for q, t in put):
                put.append((p, s))
                self.one("krisan" if r.random() < mums else "mawar", p - d * s * 0.3, unit(d + front * 0.25 + r.normal(size=3) * 0.12), s, r.choice(colours), 0.0, r)
            if len(put) >= n:
                break
        for _ in range(int(n * leaves)):
            c, R = pick()
            d = unit(r.normal(size=3) + front * 0.55)
            t = unit(np.cross(d, r.normal(size=3)))
            s = r.uniform(0.09, 0.17) * (size[1] / 0.085) ** 0.6 * spread
            self.one("daun-bunga", c + d * R * 0.78, unit(d * r.uniform(0.25, 1.0) + t), s, r.choice(["leaf", "leaf", "leaf_pale"]), r.random() * 0.4, r)


SOFT = ["rose_white"] * 5 + ["rose_peach"] * 3 + ["rose_pink"] * 2
WARM = ["rose_white"] * 3 + ["rose_pink"] * 3 + ["rose_red"] + ["rose_peach"] * 2
bed = Bed()

# ---- the stage ---------------------------------------------------------------------------------------------------------------------------
kp = mesh("karpet-panggung")
kp.add(S.box((-3.6, FL + 0.02, ZI), (3.6, YS, -11.53), 0.004, 1, (12, 1, 4)), variant=0.25, ink=0.004)
kp.add(S.box((-1.25, FL + 0.005, -11.53), (1.25, FL + 0.2, -11.15), 0.01, 2, (5, 1, 1)), variant=0.25, dirt=0.05, ink=0.005)
st.add(S.box((-3.62, YS - 0.035, -11.55), (3.62, YS + 0.004, -11.5), 0.008, 3, (12, 1, 1)), variant=GOLD, ink=0.004)
st.add(S.box((-1.26, FL + 0.175, -11.165), (1.26, FL + 0.204, -11.135), 0.006, 3, (5, 1, 1)), variant=GOLD, ink=0.003)
for x0, x1 in ((-3.6, -1.26), (1.26, 3.6)):  # pleated skirt of the stage
    nu = 150
    u = np.linspace(0, 1, nu)
    f = np.sin(u * 32 * math.tau)
    f = np.sign(f) * np.abs(f) ** 0.8
    G = np.stack([np.stack([x0 + (x1 - x0) * u, np.full(nu, YS - 0.035 + (FL + 0.008 - YS + 0.035) * v), -11.505 + f * (0.004 + 0.012 * v) + 0.012 * v], 1) for v in (0, 0.3, 0.65, 1)])
    kn.add(grid(G[::-1]), variant=CLOTH["cream"], sheet=True, ink=0.002)

# back cloth: pleated, full width
nu = 330
u = np.linspace(0, 1, nu)
for x0, x1, z, top, col in ((-4.3, 4.3, -13.7, YS + 3.62, "drape"),):
    f = np.sin(u * 58 * math.tau + 1.2 * np.sin(u * 40))
    f = np.sign(f) * np.abs(f) ** 0.8
    G = np.stack([np.stack([x0 + (x1 - x0) * u, np.full(nu, top + ((YS if True else FL) - top) * v), z + f * 0.022], 1) for v in np.linspace(0, 1, 6)])
    kn.add(grid(G[::-1]), variant=CLOTH[col], sheet=True, ink=0.0016)
    st.add(S.box((x0, top - 0.02, z - 0.04), (x1, top + 0.06, z + 0.06), 0.012, 2, (10, 1, 1)), variant=GOLD, ink=0.004)
for s in (-1, 1):  # floor-length part beside the stage
    x0, x1 = sorted((s * 3.6, s * 4.3))
    u2 = np.linspace(0, 1, 30)
    G = np.stack([np.stack([x0 + (x1 - x0) * u2, np.full(30, y), -13.7 + 0.022 * np.sin(u2 * 29)], 1) for y in (FL + 0.01, YS)])
    kn.add(grid(G), variant=CLOTH["drape"], sheet=True, ink=0.0016)
    # swagged side curtains, tied half way up
    nv, nu_ = 15, 45
    P = np.zeros((nv, nu_, 3))
    for i, v in enumerate(np.linspace(0, 1, nv)):
        pinch = 1 - 0.62 * math.exp(-(((v - 0.6) / 0.17) ** 2))
        for j, q in enumerate(np.linspace(0, 1, nu_)):
            f = math.sin(q * math.tau * 6 + 0.5 * math.sin(v * 4))
            P[i, j] = (s * (4.3 - q * 1.0 * pinch), YS + 3.6 - (3.6 + 0.38) * v, -13.55 + 0.035 * f * pinch)
    kn.add(grid(P[::-1], flip=s > 0), variant=CLOTH["cream"], sheet=True, ink=0.0022)
    y = YS + 3.6 - 3.98 * 0.6
    t = np.linspace(0, math.tau, 15)
    G = np.stack([np.stack([s * 4.11 + (0.2 + b) * np.cos(t), y + h + 0.03 * s * np.cos(t), -13.55 + (0.055 + b) * np.sin(t)], 1) for h, b in ((-0.04, 0), (0, 0.01), (0.04, 0))])
    kn.add(grid(G, flip=True), variant=CLOTH["sash"], sheet=True, ink=0.002)


def arch(cx, half, spring, y0, n=17):
    a = np.linspace(math.pi, 0, n)
    pts = [(cx - half, y0)] + [(cx - half, y0 + (spring - y0) * k) for k in (0.33, 0.66)] + [(cx + half * math.cos(t), spring + half * math.sin(t)) for t in a] + [(cx + half, y0 + (spring - y0) * k) for k in (0.66, 0.33)] + [(cx + half, y0)]
    return np.array(pts)


def frame_(pts, z, wide, deep, col, beads_=True):
    path = np.stack([pts[:, 0], pts[:, 1], np.full(len(pts), z)], 1)
    w, d = wide / 2, deep
    prof = [(-w, 0), (w, 0), (w, d * 0.55), (w * 0.72, d * 0.8), (w * 0.55, d * 0.62), (0, d), (-w * 0.55, d * 0.62), (-w * 0.72, d * 0.8), (-w, d * 0.55)]
    st.add(S.sweep(prof, path, (0, 0, 1)), variant=col, ink=0.004)
    if beads_:
        c = path[:, :2].mean(0)
        t = np.gradient(path, axis=0)
        n = unit(np.stack([-t[:, 1], t[:, 0], 0 * t[:, 0]], 1))
        for k in (-1, 1):
            st.add(S.tube(path + n * k * (w * 0.98) + [0, 0, d * 0.5], 0.011, 8, up=(0, 0, 1)), variant=GOLD, ink=0.002)


def scroll(at, size, turn, mirror=1, thick=0.012, mat=GOLD, z=0.0):
    """Carved acanthus scroll: a tapering spiral with a leaf tail."""
    t = np.linspace(0, 1, 30)
    r = size * (0.06 + 0.94 * t**1.35)
    a = turn + mirror * (1 - t) * 8.2
    c = np.asarray(at, float)
    p = np.stack([c[0] + r * np.cos(a) * mirror, c[1] + r * np.sin(a), np.full(30, c[2]) + 0.006 * np.sin(t * 3)], 1)
    w = 0.45 + 0.75 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) ** 0.7
    st.add(S.tube(p, thick, 8, up=(0, 0, 1), wave=w), variant=mat, ink=0.0022)
    st.add(S.move(S.lathe([(0, 0), (thick * 1.7, thick * 0.4), (thick * 1.5, thick * 1.5), (0, thick * 2)], 10), c, S.facing((0, 0, 1))), variant=mat, ink=0.002)


def leafy(at, d, size, mat=GOLD, width=0.3):
    """Carved leaf standing on a panel."""
    d = unit(np.array([*d, 0.0]))
    s = np.array([-d[1], d[0], 0])
    G = np.array([[np.asarray(at) + d * size * v + s * size * width * w * b + [0, 0, 0.012 + 0.12 * size * math.sin(v * 2.8) * (1 - 0.5 * abs(b))] for b in (-1, -0.5, 0, 0.5, 1)] for v, w in ((0, 0.2), (0.2, 0.75), (0.45, 1), (0.7, 0.62), (0.9, 0.25), (1, 0.04))])
    st.add(grid(G, flip=True), variant=mat, sheet=True, ink=0.0022)


zb = -13.6


def tendril(cx, dx, y):
    """Thin carved stalk from the middle stem out to a leaf or scroll."""
    if abs(dx) < 0.06:
        return
    t = np.linspace(0, 1, 9)
    p = np.stack([cx + dx * t**0.8, YS + y - (0.1 + abs(dx) * 0.45) * (1 - t) ** 1.8, np.full(9, zb + 0.058)], 1)
    st.add(S.tube(p, 0.0065, 7, up=(0, 0, 1), wave=1.25 - 0.45 * t), variant=GOLD, ink=0.0018)


# centre arch: sunk niche of cream pleats under a heavy white and gold frame
NICHE = arch(0, 1.22, YS + 2.05, YS)
nu = 74
xs = np.linspace(-1.2, 1.2, nu)
topy = YS + 2.05 + np.sqrt(np.maximum(1.2**2 - xs**2, 0))
fold = np.sin(np.linspace(0, 1, nu) * math.tau * 15)
G = np.stack([np.stack([xs, YS + (topy - YS) * v, zb + 0.05 + 0.02 * fold], 1) for v in np.linspace(0, 1, 7)])
kn.add(grid(G), variant=CLOTH["cream"], sheet=True, ink=0.0016)
frame_(NICHE, zb + 0.05, 0.24, 0.13, WHITE)
frame_(arch(0, 1.42, YS + 2.05, YS), zb + 0.03, 0.12, 0.09, WHITE)
for s in (-1, 1):  # wings: white boards with arched gold mouldings
    cx = s * 2.52
    half, y1 = 0.82, YS + 2.35
    pts = arch(cx, half, y1, YS)
    st.add(S.prism([(x, y) for x, y in pts][::-1], zb - 0.02, zb + 0.05, 0.004), variant=IVORY, ink=0.005)
    frame_(pts, zb + 0.05, 0.15, 0.085, WHITE)
    frame_(arch(cx, half - 0.24, y1 - 0.02, YS + 0.95), zb + 0.05, 0.05, 0.03, GOLD, False)
    st.add(S.box((cx - half + 0.2, YS + 0.89, zb + 0.05), (cx + half - 0.2, YS + 0.95, zb + 0.085), 0.008, 2), variant=GOLD, ink=0.003)
    for p, q in (((-half + 0.22, 0.2), (half - 0.22, 0.24)), ((-half + 0.22, 0.74), (half - 0.22, 0.78)), ((-half + 0.22, 0.2), (-half + 0.26, 0.78)), ((half - 0.26, 0.2), (half - 0.22, 0.78))):
        st.add(S.box((cx + p[0], YS + p[1], zb + 0.05), (cx + q[0], YS + q[1], zb + 0.078), 0.008, 2), variant=GOLD, ink=0.0028)
    for m_ in (-1, 1):  # carving in the lower and the upper field
        for a, y, sz, tn in ((0.16, 0.49, 0.125, 0.4), (0.33, 0.45, 0.07, 2.6), (0.17, 1.45, 0.16, 0.9), (0.2, 1.95, 0.13, -0.7), (0.32, 1.7, 0.075, 2.4), (0.13, 2.4, 0.1, 0.7)):
            scroll((cx + m_ * a, YS + y, zb + 0.062), sz, tn, m_)
            tendril(cx, m_ * (a - sz * 0.75), y - sz * 0.5)
        for a, y, dx, dy, sz in ((0.03, 0.49, 0.6, 1, 0.14), (0.03, 0.49, 0.6, -1, 0.14), (0.04, 1.1, 0.9, 1, 0.22), (0.05, 1.6, 0.8, 1, 0.24), (0.05, 2.1, 0.7, 1, 0.22), (0.3, 1.25, 0.4, 1, 0.16), (0.28, 2.15, 0.3, 1, 0.16)):
            leafy((cx + m_ * a, YS + y, zb + 0.05), (m_ * dx, dy), sz)
            tendril(cx, m_ * a, y)
    leafy((cx, YS + 2.45, zb + 0.05), (0, 1), 0.34)
    leafy((cx, YS + 1.2, zb + 0.05), (0, 1), 0.3)
    st.add(S.tube(S.bend([(cx, YS + 1.0, zb + 0.06), (cx, YS + 2.5, zb + 0.06)], 0.01, 3, 0.4), 0.008, 8, up=(0, 0, 1)), variant=GOLD, ink=0.0022)
    # fluted columns with gold capitals between the parts
    for xk in (1.63, 3.42):
        a = np.linspace(0, math.tau, 48, endpoint=False)
        prof = []
        for y, r in ((0.32, 0.098), (0.5, 0.1), (1.4, 0.096), (2.52, 0.088)):
            rr = r * (1 - 0.07 * np.abs(np.sin(a * 6)) ** 0.7)
            prof.append(np.stack([s * xk + rr * np.cos(a), np.full(48, YS + y), zb + 0.16 + rr * np.sin(a)], 1))
        st.add(grid(np.stack(prof), wrap=True, flip=True), variant=WHITE, sheet=True, ink=0.004)
        at = (s * xk, YS, zb + 0.16)
        st.add(S.box((s * xk - 0.15, YS, zb), (s * xk + 0.15, YS + 0.2, zb + 0.31), 0.008, 2), variant=WHITE, ink=0.004)
        st.add(S.move(S.lathe([(0, 0.2), (0.14, 0.2), (0.146, 0.22), (0.135, 0.245), (0.112, 0.25), (0.118, 0.275), (0.128, 0.29), (0.118, 0.31), (0.1, 0.325), (0, 0.325)], 28), at), variant=GOLD, ink=0.003)
        st.add(S.move(S.lathe([(0, 2.5), (0.092, 2.5), (0.1, 2.52), (0.092, 2.54), (0.1, 2.62), (0.15, 2.74), (0.155, 2.76), (0, 2.76)], 28), at), variant=GOLD, ink=0.003)
        for k in range(8):
            b = k * math.tau / 8
            d, sd = np.array([math.cos(b), 0, math.sin(b)]), np.array([-math.sin(b), 0, math.cos(b)])
            G = np.array([[np.array(at) + d * (0.1 + o) + sd * w * q + [0, 2.55 + h, 0] for q in (-1, 0, 1)] for h, o, w in ((0, 0, 0.03), (0.08, 0.012, 0.045), (0.15, 0.04, 0.035), (0.165, 0.075, 0.018), (0.145, 0.088, 0.006))])
            st.add(grid(G, flip=True), variant=GOLD, sheet=True, ink=0.002)
        st.add(S.box((s * xk - 0.165, YS + 2.76, zb), (s * xk + 0.165, YS + 2.82, zb + 0.325), 0.01, 2), variant=WHITE, ink=0.004)
        st.add(S.move(S.lathe([(0, 0), (0.06, 0.0), (0.05, 0.03), (0.075, 0.07), (0.12, 0.15), (0.13, 0.18), (0, 0.17)], 20), (s * xk, YS + 2.82, zb + 0.16)), variant=GOLD, ink=0.003)
        c = np.array([s * xk, YS + 3.06, zb + 0.16])
        bed.cloud([c, c + [0, 0.09, 0]], [0.17, 0.12], 17, rng, SOFT, (0, 0.5, 1))
# crest over the centre arch
cr = np.array([0, YS + 3.42, zb + 0.12])
for m_ in (-1, 1):
    scroll(cr + [m_ * 0.17, 0.0, 0], 0.14, 0.5, m_, 0.018)
    scroll(cr + [m_ * 0.4, -0.09, 0], 0.09, 0.9, m_, 0.014)
    for dx, dy, sz in ((0.35, 1, 0.3), (0.9, 0.7, 0.26), (1, 0.05, 0.24)):
        leafy(cr + [m_ * 0.02, 0.03, 0.01], (m_ * dx, dy), sz)
leafy(cr + [0, 0.02, 0.02], (0, 1), 0.38, width=0.24)

# flowers of the backdrop: asymmetric garland over the arch, mounds at its feet and along the stage
A_ = arch(0, 1.42, YS + 2.05, YS, 41)
arc3 = np.stack([A_[:, 0], A_[:, 1], np.full(len(A_), zb + 0.14)], 1)
k = np.arange(3, 26)
bed.cloud(arc3[k], np.interp(k, [3, 9, 15, 21, 25], [0.09, 0.21, 0.27, 0.16, 0.07]), 150, rng, SOFT, (0, 0.2, 1), leaves=1.5)
k = np.arange(33, 46)
bed.cloud(arc3[k], np.interp(k, [33, 38, 42, 45], [0.06, 0.18, 0.2, 0.12]), 64, rng, SOFT, (0, 0.2, 1), leaves=1.5)
for s in (-1, 1):
    bed.cloud([(s * 1.05, YS + 0.05, -13.2), (s * 1.6, YS + 0.12, -13.15), (s * 2.2, YS + 0.05, -13.2)], [0.13, 0.25, 0.12], 58, rng, WARM, (0, 0.6, 1), leaves=1.3)
    bed.cloud([(s * 3.05, YS + 0.04, -13.2), (s * 3.45, YS + 0.1, -13.15)], [0.12, 0.22], 30, rng, WARM, (0, 0.6, 1), leaves=1.3)
    bed.cloud([(s * 1.42, YS + 0.02, -11.62), (s * 2.0, YS + 0.05, -11.62), (s * 2.8, YS + 0.03, -11.64), (s * 3.5, YS + 0.06, -11.66)], [0.14, 0.1, 0.09, 0.15], 82, rng, WARM, (0, 0.7, 1), leaves=1.5)


# ---- carved seats -----------------------------------------------------------------------------------------------------------------------------
def seat(at, W, seats):
    """White-gold settee, front towards +z, floor at y = 0."""
    at = np.asarray(at, float)
    a_ = lambda m, piece, **kw: [m.add((np.asarray(p[0]) + at, p[1], p[2]), **kw) for p in (piece if isinstance(piece, list) else [piece])]
    D, h = 0.6, W / 2
    for sx in (-1, 1):
        for sz, z in ((1, D / 2 - 0.05), (-1, -D / 2 + 0.05)):
            p = S.bend([(sx * (h - 0.06), 0.34, z), (sx * (h - 0.015), 0.27, z + sz * 0.035), (sx * (h - 0.06), 0.1, z + sz * 0.01), (sx * (h - 0.03), 0.02, z + sz * 0.045)], 0.07, 6, 0.03)
            t = np.linspace(0, 1, len(p))
            a_(st, S.tube(p, 0.024, 10, up=(0, 0, 1), wave=1.5 - 1.0 * t + 0.35 * np.exp(-(((t - 1) / 0.08) ** 2))), variant=GOLD, ink=0.003)
            a_(st, S.move(S.lathe([(0, 0), (0.026, 0.004), (0.03, 0.02), (0.018, 0.038), (0, 0.04)], 12), (sx * (h - 0.03), 0, z + sz * 0.045)), variant=GOLD, ink=0.002)
    n = 25
    x = np.linspace(-h + 0.03, h - 0.03, n)  # scalloped seat rail
    low = 0.3 - 0.035 * np.abs(np.cos(x / (h - 0.03) * math.pi * (1 if seats == 1 else 2))) + 0.02
    out = [(p, q) for p, q in zip(x, low)] + [(p, 0.4) for p in x[::-1]]
    a_(st, S.prism(out, D / 2 - 0.035, D / 2 + 0.005, 0.006, 2), variant=GOLD, ink=0.0035)
    a_(st, S.box((-h + 0.03, 0.31, -D / 2), (h - 0.03, 0.39, D / 2 - 0.03), 0.01, 2), variant=GOLD, ink=0.003)
    for i in range(seats):
        x0, x1 = -h + 0.05 + (2 * h - 0.1) * i / seats, -h + 0.05 + (2 * h - 0.1) * (i + 1) / seats
        a_(kn, soft_box((x0 + 0.003, 0.385, -D / 2 + 0.06), (x1 - 0.003, 0.485, D / 2 - 0.005), 0.035, 4, 0.03, (7, 1, 6)), variant=CLOTH["cream"], ink=0.003)
        r_ = [(x0 + 0.02, 0.47, D / 2 - 0.008), (x1 - 0.02, 0.47, D / 2 - 0.008)]
        a_(kn, S.tube([r_[0], (np.array(r_[0]) + r_[1]) / 2, r_[1]], 0.005, 6), variant=CLOTH["sash"], ink=0.001)
    hb = h - 0.05
    crest = lambda q: 1.02 + (0.16 * np.cos(q / hb * math.pi / 2) ** 1.2 if seats == 1 else 0.05 * np.cos(q / hb * math.pi) + 0.1 * np.cos(q / hb * math.pi / 2)) - 0.1 * np.abs(q / hb) ** 6
    lean = lambda y: -D / 2 + 0.05 - (y - 0.45) * 0.14
    nu, nv = 14 * seats + 13, 17
    gx, gv = np.meshgrid(np.linspace(-hb + 0.02, hb - 0.02, nu), np.linspace(0, 1, nv))
    gy = 0.46 + (crest(gx) - 0.03 - 0.46) * gv
    puff = 0.055 * np.clip(np.minimum((hb - np.abs(gx)) / 0.09, np.minimum(gv, 1 - gv) / 0.12), 0, 1) ** 0.6
    sx, sy = 0.15, 0.13
    tuft = []
    for r in range(4):
        for c in range(-8, 9):
            tx, ty = (c + 0.5 * (r % 2)) * sx, 0.6 + r * sy
            if abs(tx) < hb - 0.07 and ty < crest(tx) - 0.1:
                tuft.append((tx, ty))
                puff = puff - 0.04 * np.exp(-(((gx - tx) ** 2 + (gy - ty) ** 2) / 0.03**2))
    G = np.stack([gx, gy, lean(gy) + 0.012 + puff], -1)
    a_(kn, grid(G), variant=CLOTH["cream"], sheet=True, ink=0.002)
    for tx, ty in tuft:
        a_(kn, S.move(S.lathe([(0, 0), (0.009, 0.001), (0.008, 0.006), (0, 0.008)], 8), (tx, ty, lean(ty) + 0.028), S.facing((0, 0, 1))), variant=CLOTH["sash"], ink=0.0008)
    q = np.linspace(-hb, hb, 35)
    top = np.stack([q, crest(q), lean(crest(q)) + 0.02], 1)
    ring_ = np.concatenate([[(-hb, 0.4, lean(0.4)), (-hb, 0.62, lean(0.62) + 0.01), (-hb, 0.8, lean(0.8) + 0.02)], top, [(hb, 0.8, lean(0.8) + 0.02), (hb, 0.62, lean(0.62) + 0.01), (hb, 0.4, lean(0.4))]])
    a_(st, S.sweep([(-0.024, -0.03), (0.024, -0.03), (0.03, 0.0), (0.02, 0.026), (0, 0.034), (-0.02, 0.026), (-0.03, 0.0)], ring_, (0, 0, 1)), variant=GOLD, ink=0.0035)
    a_(st, S.prism([(p, y) for p, y in zip(q, np.full(35, 0.42))] + [(p, crest(p) - 0.01) for p in q[::-1]], 0, 0.014), variant=IVORY, ink=0.003) if False else None
    for m_ in (-1, 1):
        for dx, dy, sz, tn in ((0.075, 0.035, 0.06, 0.6), (0.19, 0.01, 0.042, 1.1)):
            p = np.array([m_ * dx, crest(m_ * dx) + dy, lean(1.1) + 0.045]) + at
            scroll(p, sz, tn, m_, 0.0085)
        for dx, dy, sz in ((0.3, 1, 0.13), (0.95, 0.6, 0.12)):
            leafy(np.array([0, crest(0) + 0.005, lean(1.1) + 0.04]) + at, (m_ * dx, dy), sz)
    for sx_ in (-1, 1):  # arms
        p = S.bend([(sx_ * (h - 0.04), 0.74, -D / 2 + 0.02), (sx_ * (h - 0.01), 0.735, 0.05), (sx_ * h, 0.69, D / 2 - 0.07), (sx_ * h, 0.615, D / 2 - 0.05), (sx_ * (h - 0.005), 0.62, D / 2 - 0.115)], 0.035, 6, 0.06)
        a_(st, S.tube(p, 0.023, 10, up=(1, 0, 0)), variant=GOLD, ink=0.003)
        a_(kn, soft_box((sx_ * (h - 0.025) - 0.03, 0.745, -0.15), (sx_ * (h - 0.025) + 0.03, 0.782, 0.1), 0.015, 3, 0.008, (2, 1, 4)), variant=CLOTH["cream"], ink=0.0022)
        p = S.bend([(sx_ * (h - 0.015), 0.69, D / 2 - 0.13), (sx_ * (h + 0.01), 0.58, D / 2 - 0.2), (sx_ * (h - 0.03), 0.48, D / 2 - 0.1), (sx_ * (h - 0.05), 0.38, D / 2 - 0.05)], 0.05, 6, 0.04)
        a_(st, S.tube(p, 0.02, 10, up=(1, 0, 0)), variant=GOLD, ink=0.0028)


seat((0, YS, -12.7), 1.45, 2)
for x in (-2.75, -2.0, 2.0, 2.75):
    seat((x, YS, -12.55), 0.62, 1)
for s, c in ((-1, "sash"), (1, "sash")):  # two cushions on the settee
    V, F, UV = soft_box((-0.17, -0.17, -0.05), (0.17, 0.17, 0.05), 0.045, 4, 0.045, (6, 6, 1), 2)
    a = 0.12 * s
    V = V @ np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1]])
    kn.add((V @ np.array([[1, 0, 0], [0, 0.97, -0.24], [0, 0.24, 0.97]]) + [s * 0.47, YS + 0.665, -12.8], F, UV), variant=CLOTH[c], ink=0.003)

# ---- flower stands and floor lamps ------------------------------------------------------------------------------------------------------------------
def stand(x, z, y, tall, n, who, r):
    st.add(S.move(S.lathe([(0, 0), (0.17, 0), (0.17, 0.03), (0.15, 0.05), (0.1, 0.07), (0.07, 0.11), (0.052, 0.2), (0.045, tall * 0.55), (0.055, tall - 0.12), (0.085, tall - 0.06), (0.12, tall - 0.03), (0.125, tall), (0, tall)], 24), (x, y, z)), variant=WHITE, ink=0.004)
    for h, q in ((0.115, 0.074), (tall * 0.55, 0.05), (tall - 0.115, 0.062)):
        st.add(S.move(S.lathe([(q - 0.01, -0.012), (q + 0.004, -0.01), (q + 0.009, 0), (q + 0.004, 0.01), (q - 0.01, 0.012)], 20), (x, y + h, z)), variant=GOLD, sheet=True, ink=0.0022)
    c = np.array([x, y + tall + 0.17, z])
    who.cloud([c - [0, 0.03, 0], c + [0, 0.05, 0]], [0.25, 0.24], n, r, WARM, (0, 0.55, 0.5), leaves=1.1, size=(0.05, 0.09))
    who.cloud([c - [0, 0.2, 0.0], c - [0.0, 0.12, 0.0]], [0.13, 0.2], 7, r, WARM, (0, -0.2, 0.5), leaves=3.2, mums=0.4)


for s in (-1, 1):
    stand(s * 3.35, -12.0, YS, 0.95, 44, bed, rng)
    stand(s * 1.62, -11.05, FL, 0.95, 44, bed, rng)
    stand(s * 1.15, -2.0, FL, 0.9, 44, bed, rng)
    at = (s * 1.42, YS, -12.95)  # floor lamp with a pleated shade
    st.add(S.move(S.lathe([(0, 0), (0.14, 0), (0.145, 0.015), (0.09, 0.035), (0.03, 0.06), (0.016, 0.1), (0.013, 0.7), (0.03, 0.74), (0.013, 0.78), (0.011, 1.32), (0, 1.32)], 20), at), variant=GOLD, ink=0.0035)
    a = np.linspace(0, math.tau, 48, endpoint=False)
    rr = lambda r: r * (1 + 0.02 * np.cos(a * 24))
    G = np.stack([np.stack([at[0] + rr(r) * np.cos(a), np.full(48, YS + y), at[2] + rr(r) * np.sin(a)], 1) for y, r in ((1.24, 0.19), (1.36, 0.155), (1.52, 0.11))])
    st.add(grid(G, wrap=True, flip=True), variant=C["wax"], sheet=True, ink=0.0032)
c = np.array([-5.45, FL + 0.74, -1.02])  # on the buffet
st.add(S.move(S.lathe([(0, 0), (0.055, 0), (0.07, 0.03), (0.075, 0.09), (0.05, 0.15), (0.06, 0.17), (0, 0.17)], 18), c), variant=WHITE, ink=0.003)
bed.cloud([c + [0, 0.25, 0], c + [0, 0.3, 0]], [0.15, 0.14], 24, rng, WARM, (0.6, 0.6, 0.2), size=(0.035, 0.06), leaves=1.5)


# ---- penjor: a bent bamboo pole dressed in young coconut leaf ----------------------------------------------------------------------------------------------
def strip(m, base, out, length, wide, droop, col, r, curl=0.0, steps=6):
    """One leaf strip: leaves its base along `out`, then hangs."""
    out = unit(np.asarray(out, float))
    d, p, P = out.copy(), np.asarray(base, float), []
    side = unit(np.cross(out, [0, 1, 0]) + 1e-6)
    for i in range(steps):
        t = i / (steps - 1)
        w = wide * (1 - 0.85 * t**2.5) / 2
        up = np.cross(side, d)
        P.append([p - side * w - up * w * 0.35, p + up * 0.0, p + side * w - up * w * 0.35])
        d = unit(d + np.array([0, -droop, 0]) * (1.0 if curl == 0 else 1 - 2.2 * curl * t))
        p = p + d * length / (steps - 1)
    m.add(grid(np.array(P)), variant=C[col], sheet=True, ink=0.0018, dirt=np.repeat(np.linspace(0, 0.12, steps), 3) * r.random())


def penjor(m, at, turn, r, tall=4.2, reach=1.35):
    """Foot at `at`, the tip bends over towards turn * x."""
    T3 = turn_y(turn)
    W = lambda p: np.asarray(p, float) @ T3.T + np.asarray(at, float)
    D = lambda d: np.asarray(d, float) @ T3.T
    t = np.linspace(0, 1, 40)
    y = tall * (np.sin(np.minimum(t / 0.78, 1) * math.pi / 2) ** 0.92)
    bend_ = np.clip((t - 0.42) / 0.58, 0, 1)
    x = reach * bend_**1.9
    y = tall * np.interp(t, np.linspace(0, 1, 9), [0, 0.17, 0.34, 0.505, 0.66, 0.8, 0.915, 0.985, 0.965])
    path = np.stack([x, y, 0 * t], 1)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    knots = np.arange(0.28, run[-1], 0.36)
    s_ = np.unique(np.concatenate([np.linspace(0, run[-1], 34), *[[k - 0.012, k, k + 0.012] for k in knots]]))
    P = np.stack([np.interp(s_, run, path[:, k]) for k in range(3)], 1)
    rad = 1 - 0.72 * s_ / run[-1]
    bump = 1 + 0.14 * np.exp(-((np.min(np.abs(s_[:, None] - knots[None]), 1) / 0.008) ** 2))
    m.add(S.tube(W(P), 0.034, 12, up=D((0, 0, 1)), wave=rad * bump), variant=BAMBOO, dirt=np.repeat(np.clip(0.3 - s_ * 0.4, 0.05, 0.3), 12), ink=0.0035)
    where = lambda s: np.array([np.interp(s, run, path[:, k]) for k in range(3)])
    total = run[-1]
    k = 0
    for s in np.arange(0.8, total * 0.72, 0.19):  # skirts of strips round the pole
        c = where(s)
        n = 15
        long_ = 0.42 - 0.18 * s / total
        for i in range(n):
            a = (i + 0.5 * (k % 2)) * math.tau / n + r.normal(0, 0.06)
            o = np.array([math.cos(a), 0.55 if k % 3 else 0.2, math.sin(a)])
            strip(m, W(c + np.array([math.cos(a), 0, math.sin(a)]) * 0.026), D(o), long_ * r.uniform(0.85, 1.12), 0.046, 0.8 + 0.25 * r.random(), "janur" if r.random() > 0.2 else r.choice(["janur_dry", "janur_green"]), r)
        m.add(S.tube(W([c - [0, 0.03, 0], c + [0, 0.045, 0]]), 0.04 * (1 - 0.6 * s / total) + 0.008, 12, up=D((0, 0, 1))), variant=C[("rose_red", "ivory", "gold")[k % 3]], ink=0.0022)
        k += 1
    for s in np.linspace(total * 0.7, total * 0.985, 11):  # curled strips and woven charms hanging from the arch
        c = where(s)
        for q in (-1, 1):
            for j in range(2):
                strip(m, W(c + [0, 0, q * 0.012]), D((r.normal(0, 0.25), 0.5 - 0.5 * j, q * (1 - 0.3 * j))), (0.42 - 0.12 * j) * r.uniform(0.85, 1.15), 0.03, 0.55, r.choice(["janur", "janur", "janur", "janur_green"]), r)
        L = r.uniform(0.16, 0.32)
        m.add(S.tube(W([c, c - [0, L / 2, 0], c - [0, L, 0]]), 0.0022, 5, up=D((0, 0, 1))), variant=C["janur_dry"], ink=0.001)
        h = 0.045
        e = c - [0, L + h, 0]
        q8 = np.array([(0, h, 0), (h * 0.8, 0, h * 0.35), (0, 0, h * 0.55), (-h * 0.8, 0, h * 0.35), (-h * 0.8, 0, -h * 0.35), (0, 0, -h * 0.55), (h * 0.8, 0, -h * 0.35), (0, -h, 0)]) + e
        F = [(0, 1 + (i + 1) % 6, 1 + i) for i in range(6)] + [(7, 1 + i, 1 + (i + 1) % 6) for i in range(6)]
        m.add((W(q8), F, [[(0, 0), (0.05, 0), (0, 0.05)]] * 12), variant=C[r.choice(["janur", "janur_green"])], ink=0.002)
        for q in (-1, 0, 1):
            strip(m, W(e - [0, h * 0.8, 0]), D((q * 0.4, -1, r.normal(0, 0.3))), 0.13, 0.014, 0.2, "janur", r, steps=4)
    # the sampian at the tip: a ring, a bell of strips, a long fringe
    c = where(total) - [0, 0.2, 0]
    m.add(S.tube(W([where(total), where(total) - [0, 0.1, 0], c]), 0.003, 6, up=D((0, 0, 1))), variant=C["janur_dry"], ink=0.0012)
    for ring_n, rr, L, drop, col in ((12, 0.035, 0.3, 0.6, "janur"), (12, 0.03, 0.2, 0.75, "janur_green"), (10, 0.02, 0.26, 0.2, "janur")):
        for i in range(ring_n):
            a = i * math.tau / ring_n + r.random() * 0.2
            strip(m, W(c + np.array([math.cos(a) * rr, 0, math.sin(a) * rr])), D((math.cos(a), 0.7, math.sin(a))), L, 0.03, drop, col, r)
    for i in range(16):
        a = i * math.tau / 16
        q = r.uniform(0.42, 0.68)
        strip(m, W(c + np.array([math.cos(a) * 0.03, -0.02, math.sin(a) * 0.03])), D((math.cos(a) * 0.22, -1, math.sin(a) * 0.22)), q, 0.02, 0.12, r.choice(["janur", "janur", "janur_dry"]), r, steps=5)
    for i in range(5):  # stay and pegs at the foot
        a = i * math.tau / 5
        m.add(S.tube(W([(0.09 * math.cos(a), -0.05, 0.09 * math.sin(a)), (0.045 * math.cos(a), 0.3, 0.045 * math.sin(a))]), 0.011, 7), variant=BAMBOO, dirt=0.3, ink=0.002)
    m.add(S.tube(W([(0, 0.17, 0), (0, 0.235, 0)]), 0.052, 12, up=D((0, 0, 1))), variant=C["rubber"], ink=0.0022)


rj = np.random.default_rng(242)
penjor(mesh("janur"), (HW + 2.1, 0, EXIT["z1"] + 0.9), 0.15, rj)
penjor(mesh("janur"), (HW + 2.1, 0, EXIT["z0"] - 0.9), -0.15, rj)
penjor(mesh("janur-depan"), (-3.15, 0, 3.75), -math.pi / 2 + 0.35, rj, 4.0)
penjor(mesh("janur-depan"), (3.15, 0, 3.75), -math.pi / 2 - 0.35, rj, 4.0)

# ---- papan bunga (own origin on the ground, front towards +z) ----------------------------------------------------------------------------------------------------
pb, pk = mesh("papan-bunga"), mesh("kain-papan")
r = np.random.default_rng(243)
BW, B0, B1 = 1.02, 0.78, 1.98
for s in (-1, 1):
    pb.add(S.tube([(s * 0.8, 0, 0.0), (s * 0.79, 1.0, -0.05), (s * 0.78, 2.0, -0.09)], 0.027, 10), variant=BAMBOO, dirt=0.15, ink=0.003)
    pb.add(S.tube([(s * 0.62, 0, -0.75), (s * 0.7, 0.9, -0.42), (s * 0.77, 1.75, -0.1)], 0.024, 10), variant=BAMBOO, dirt=0.2, ink=0.003)
for y, z in ((0.45, -0.03), (1.0, -0.075), (1.8, -0.105)):
    pb.add(S.tube([(-0.95, y, z), (0, y, z), (0.95, y, z)], 0.02, 9), variant=BAMBOO, dirt=0.12, ink=0.0028)
pb.add(S.box((-BW, B0, -0.055), (BW, B1, -0.012), 0.006, 2, (4, 3, 1)), variant=WHITE, dirt=0.06, ink=0.004)
G = np.stack([np.stack([np.linspace(-BW + 0.01, BW - 0.01, 21), np.full(21, y), -0.0105 + 0.0015 * np.sin(np.arange(21) * 2.1 + y * 9)], 1) for y in np.linspace(B0 + 0.01, B1 - 0.01, 9)])
pk.add(grid(G), variant=CLOTH["maroon"], sheet=True, ink=0)


def styro(body, size, y, col, font="NimbusSans-Bold.otf", depth=0.026, limit=1.66):
    V, F, UV = writing(body, size, depth, FONT + font, 0.0015, 1.02, steps=4)
    x0, x1 = V[:, 0].min(), V[:, 0].max()
    V[:, 0] = (V[:, 0] - (x0 + x1) / 2) * min(1, limit / (x1 - x0))
    pb.add((V + [0, y, -0.0095], F, UV), variant=C[col], sheet=True, ink=0.0028)


styro("SELAMAT MENEMPUH", 0.162, 1.665, "white")
styro("HIDUP BARU", 0.162, 1.5, "white")
styro("Fajar & Sari", 0.27, 1.235, "flower_yellow", "P052-BoldItalic.otf", 0.032)
styro("dari Keluarga Besar RT 05", 0.093, 1.045, "white")
pb.add(S.box((-0.62, 1.165, -0.0095), (0.62, 1.173, -0.002), 0.001), variant=C["flower_yellow"], ink=0.0012)


def rosette(x, y, R, col, z=0.0):
    a = np.linspace(0, math.tau, 29)
    G = np.stack([np.stack([x + q * np.cos(a), y + q * np.sin(a), z + h + 0.008 * np.cos(a * 14) * q / R], 1) for q, h in ((0.008, 0.026), (R * 0.55, 0.018), (R, 0.0))])
    pb.add(grid(G, flip=True), variant=C[col], sheet=True, ink=0.0022)
    pb.add(S.move(S.lathe([(0, 0), (R * 0.26, 0), (R * 0.2, 0.014), (0, 0.018)], 10), (x, y, z + 0.024), S.facing((0, 0, 1))), variant=C["flower_yellow" if col != "flower_yellow" else "rose_red"], ink=0.0014)


edge = [(x, B0) for x in np.linspace(-BW, BW, 16)] + [(BW, y) for y in np.linspace(B0, B1, 10)[1:-1]] + [(x, B1) for x in np.linspace(BW, -BW, 16)] + [(-BW, y) for y in np.linspace(B1, B0, 10)[1:-1]]
for i, (x, y) in enumerate(edge):
    rosette(x, y, 0.078, ("flower_yellow", "rose_white", "rose_red", "rose_white")[i % 4], 0.002 + 0.004 * (i % 2))
yard = Bed("-luar")
MIX = ["flower_yellow"] * 3 + ["rose_red"] * 2 + ["rose_white"] * 3 + ["rose_pink"] * 2
yard.cloud([(-0.55, 2.02, 0.03), (-0.25, 2.12, 0.05), (0, 2.18, 0.06), (0.25, 2.12, 0.05), (0.55, 2.02, 0.03)], [0.09, 0.2, 0.28, 0.2, 0.09], 105, r, MIX, (0, 0.35, 1), leaves=1.5, mums=0.55, size=(0.045, 0.085))
yard.cloud([(-0.45, 0.7, 0.05), (0, 0.63, 0.08), (0.45, 0.7, 0.05)], [0.1, 0.2, 0.1], 58, r, MIX, (0, 0.2, 1), leaves=1.8, mums=0.55)
for s in (-1, 1):
    yard.cloud([(s * 0.93, 0.86, 0.05), (s * 1.0, 0.98, 0.05)], [0.13, 0.09], 15, r, MIX, (0, 0.2, 1), leaves=1.5, mums=0.5)

near = S.Mesh("near")
near.add(S.box((-4.4, FL, ZI), (4.4, YS, -11.53)))
near.add(S.box((-4.4, YS, -13.9), (4.4, 4.4, -13.72)))
one = lambda m: np.ones(m.count)
obs = {}
for k, m in M.items():
    if "-di" in k:
        obs[k] = m.build(air=one(m))
    elif k in ("mawar", "krisan"):
        obs[k] = m.build(reach=0.7, rays=30, sharp=80)
    elif k == "daun-bunga":
        obs[k] = m.build(air=one(m), sharp=80)
    elif k.startswith("janur"):
        obs[k] = m.build(reach=0.16, rays=9, sharp=60)
    else:
        obs[k] = m.build([near, kn] if k == "panggung" else [near, st] if k == "kain-panggung" else [pb] if k == "kain-papan" else [], reach=0.14, rays=12, sharp=55)
cl, c_ = ("kain", (0.16, 0.16), (0.95, 0.9, 0.78), 0.8), ("cat", (1.2, 1.2), (0.85, 0.75, 0.5), 0.4)
finish(OUT, obs, {k: cl if k.startswith("kain") else c_ for k in obs if "-di" not in k}, BLEND, hidden=[k for k in obs if "-di" in k])
