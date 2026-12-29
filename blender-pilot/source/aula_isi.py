"""Gedung aula, 4 of 5: wainscot, curtains, ceiling swags, aisle carpet, one covered chair, one chandelier (both are
repeated by the component), buffet, speakers, downlights, indoor AC units.
Run: blender -b --factory-startup -P aula_isi.py -- <files/isi.glb> <out.blend>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from aula import *

OUT, BLEND = plant.start()
rng = np.random.default_rng(231)
M = {}
mesh = lambda n: M.setdefault(n, S.Mesh(n))
WHITE, GREY, BLACK, IRON, STEEL, BRASS, GOLD, DARK, RUBBER, CRYSTAL, GLOW, PORC, FOOD, IVORY, RED = (THING[n] for n in "white grey black iron steel brass gold dark rubber crystal glow porcelain food ivory red".split())
PANEL = WOOD["wainscot"]

# ---- wainscot under the sills ------------------------------------------------------------------------------------------------------
TOP = 0.88
crown = [(0, 0), (0.028, 0.0), (0.034, 0.008), (0.034, 0.02), (0.046, 0.03), (0.046, 0.044), (0.038, 0.052), (0, 0.054)]


def wainscot(m, fr, a, b):
    n = max(1, round((b - a) / 0.78))
    W = dict(kind=PANEL, dirt=0.05)
    fr.wood(m, (a, 0.075, 0.011), (b, 0.075, 0.011), 0.15, 0.022, ink=0.005, every=0.8, **W)
    fr.wood(m, (a, 0.158, 0.008), (b, 0.158, 0.008), 0.018, 0.016, ink=0.002, soft=0.007, every=1.5, **W)
    fr.wood(m, (a, TOP - 0.05, 0.009), (b, TOP - 0.05, 0.009), 0.1, 0.018, ink=0.004, every=0.8, **W)
    fr.wood(m, (a, 0.5, 0.003), (b, 0.5, 0.003), 0.7, 0.006, ink=0, every=0.8, **W)
    w = (b - a) / n
    for i in range(n + 1):
        x = min(max(a + i * w, a + 0.045), b - 0.045)
        fr.wood(m, (x, 0.167, 0.0088), (x, TOP - 0.1, 0.0088), 0.09, 0.0175, ink=0.004, **W)
    for i in range(n):
        x0, x1 = a + i * w + (0.09 if i == 0 else 0.045), a + (i + 1) * w - (0.09 if i == n - 1 else 0.045)
        y0, y1 = 0.167, TOP - 0.1
        for p, q, o in (((x0, y0), (x1, y0), (0, 1)), ((x1, y1), (x0, y1), (0, -1)), ((x0, y1), (x0, y0), (1, 0)), ((x1, y0), (x1, y1), (-1, 0))):
            o = np.array([*o, 0]) * 0.007
            fr.wood(m, np.array([*p, 0.0095]) + o, np.array([*q, 0.0095]) + o, 0.014, 0.013, soft=0.006, ink=0.0016, every=2, **W)
        g, s_ = 0.055, rng.random(2)
        P = np.array([(x0 + 0.018, y0 + 0.018, 0.0062), (x1 - 0.018, y0 + 0.018, 0.0062), (x1 - 0.018, y1 - 0.018, 0.0062), (x0 + 0.018, y1 - 0.018, 0.0062), (x0 + g, y0 + g, 0.014), (x1 - g, y0 + g, 0.014), (x1 - g, y1 - g, 0.014), (x0 + g, y1 - g, 0.014)])
        F = [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)] + [(4, 5, 6, 7)]
        fr.put(m, (P, F, [[(P[k][1] + s_[0], P[k][0] + s_[1]) for k in f] for f in F]), variant=PANEL, sheet=True, ink=0.0016)
    V, F, UV = moulding(crown, (a, TOP, 0), (b, TOP, 0), (0, 0, 1), 1.0)
    fr.put(m, (V, F, [[(v, u) for u, v in f] for f in UV]), variant=PANEL, dirt=0.05, ink=0.004)


e0, e1 = EXIT["z0"] - 0.055, EXIT["z1"] + 0.055
right_ = Frame((XI, FL, 0), (-1, 0, 0))  # x = +z
wainscot(mesh("lambri"), right_, ZI, e0)
wainscot(mesh("lambri"), right_, e1, -0.004)
wainscot(mesh("lambri"), Frame((-XI, FL, 0), (1, 0, 0)), 0.004, -ZI)
wainscot(mesh("lambri"), Frame((0, FL, ZI), (0, 0, 1)), -XI, XI)
for s in (-1, 1):
    a, b = sorted((s * XI, s * (GATE["x"] + 0.02)))
    wainscot(mesh("lambri-depan"), Frame((0, FL, 0), (0, 0, -1)), -b, -a)


# ---- curtains: a gathered pair and a shaped pelmet ------------------------------------------------------------------------------------------
def curtain(cloth, things, fr, r):
    top, low = WIN["y1"] - FL + 0.16, WIN["y0"] - FL - 0.02
    for s in (-1, 1):
        nu, nv = 49, 12
        ph = r.random(4) * 6
        tie = 0.42
        P = np.zeros((nv, nu, 3))
        for i, v in enumerate(np.linspace(0, 1, nv)):
            y = top + (low - top) * v
            pinch = 1 - 0.42 * math.exp(-(((v - 0.62) / 0.16) ** 2))
            for j, u in enumerate(np.linspace(0, 1, nu)):
                f = math.sin(u * math.tau * 5.5 + 0.4 * math.sin(v * 3 + ph[0]) + ph[1])
                f = math.copysign(abs(f) ** 0.75, f)
                x = s * (0.72 - (1 - u) * 0.36 * pinch) if s > 0 else -(0.72 - u * 0.36 * pinch)
                P[i, j] = (x, y, 0.085 + f * (0.02 + 0.012 * v) * pinch)
        fr.put(cloth, grid(P[::-1]), variant=CLOTH["curtain"], dirt=0.04, sheet=True, ink=0.0016)
        y = top + (low - top) * 0.62
        cx = s * (0.72 - 0.36 * 0.58 / 2)
        t = np.linspace(0, math.tau, 13)
        G = np.stack([np.stack([cx + (0.112 + b) * np.cos(t), np.full(13, y + h) + 0.02 * s * np.cos(t), 0.088 + (0.04 + b) * np.sin(t)], 1) for h, b in ((-0.03, 0), (0, 0.006), (0.03, 0))])
        fr.put(cloth, grid(G, flip=True), variant=CLOTH["sash"], sheet=True, ink=0.0016)
    # pelmet with three swags
    nu, nv = 61, 7
    u = np.linspace(-1, 1, nu)
    dip = np.abs(np.cos(u * math.pi * 1.5)) ** 0.7
    P = np.stack([np.stack([u * 0.78, top + 0.06 - v * (0.15 + 0.17 * dip), 0.125 + 0.012 * np.sin(v * 9 + 3 * dip) * dip + 0.01 * v], 1) for v in np.linspace(0, 1, nv)])
    fr.put(cloth, grid(P[::-1]), variant=CLOTH["drape"], sheet=True, ink=0.0022)
    fr.put(cloth, grid(np.stack([P[-1] + [0, dy, 0.003] for dy in (-0.022, 0.008)])), variant=CLOTH["sash"], sheet=True, ink=0.0014)
    fr.put(things, S.box((-0.79, top + 0.045, 0.0), (0.79, top + 0.075, 0.13), 0.006, 2), variant=GOLD, ink=0.003)


for zc in WIN_R:
    curtain(mesh("kain"), mesh("benda-isi"), Frame((XI, FL, zc), (-1, 0, 0)), rng)
for zc in WIN_L:
    curtain(mesh("kain"), mesh("benda-isi"), Frame((-XI, FL, zc), (1, 0, 0)), rng)
for xc in WIN_F:
    curtain(mesh("kain-depan"), mesh("benda-isi-depan"), Frame((xc, FL, 0), (0, 0, -1)), rng)


# ---- white swags across the ceiling, between the trays -------------------------------------------------------------------------------------------
def swag(zc, wide):
    spans, per, nu = 4, 14, 43
    n = spans * per + 1
    P = np.zeros((n, nu, 3))
    ph = rng.random(6) * 6
    for i in range(n):
        t = i / per
        loc = t % 1 if i < n - 1 else 1.0
        x = -XI + 0.03 + (2 * XI - 0.06) * i / (n - 1)
        sag = 0.62 * (1 - (2 * loc - 1) ** 2)
        gather = 0.16 + 0.84 * math.sin(math.pi * loc) ** 0.55
        for j in range(nu):
            u = j / (nu - 1) * 2 - 1
            f = math.sin(u * 13.5 + 0.5 * math.sin(loc * 4 + ph[int(t) % 4]))
            belly = 0.2 * (1 - u * u) * math.sin(math.pi * loc)
            P[i, j] = (x, PLAFON - 0.035 - sag * (0.72 + 0.12 * u * math.sin(ph[4])) - belly - 0.028 * f * (0.5 + 0.5 * gather), zc + u * wide / 2 * gather)
    return P


for zc, w in ((-5.3, 1.05), (-8.9, 0.9)):
    P = swag(zc, w)
    mesh("kain").add(grid(P), variant=CLOTH["drape"], sheet=True, ink=0.0022)
    for e in (0, -1):
        q = P[:, e]
        mesh("kain").add(S.tube(q - [0, 0.004, 0], 0.011, 6), variant=CLOTH["sash"], ink=0.0014)
    for k in range(5):  # gold rosettes where it is gathered
        x = -XI + 0.03 + (2 * XI - 0.06) * k / 4
        x = min(max(x, -XI + 0.1), XI - 0.1)
        a = np.linspace(0, math.tau, 37)
        G = np.stack([np.stack([x + r * np.cos(a), np.full(37, PLAFON - 0.03 - h) - 0.012 * np.cos(a * 9) * r / 0.1, zc + r * np.sin(a)], 1) for r, h in ((0.02, 0.07), (0.07, 0.085), (0.135, 0.045))])
        mesh("kain").add(grid(G, flip=False), variant=CLOTH["sash"], sheet=True, ink=0.0018)
        mesh("benda-isi").add(S.move(S.lathe([(0, -0.02), (0.022, -0.012), (0.026, 0), (0, 0.004)], 14), (x, PLAFON - 0.095, zc)), variant=GOLD, ink=0.002)

# ---- aisle carpet -----------------------------------------------------------------------------------------------------------------------------
kp = mesh("karpet")
CARPET = dict(maroon=0.0, gold=0.5, white=0.25)
for x0, x1, kind, h in ((-0.75, 0.75, "maroon", 0.0075), (-0.7, -0.665, "gold", 0.0083), (-0.645, -0.635, "gold", 0.0083), (0.665, 0.7, "gold", 0.0083), (0.635, 0.645, "gold", 0.0083)):
    zz = np.linspace(-11.15, -0.5, 60)
    xx = np.linspace(x0, x1, 9 if kind == "maroon" else 2)
    lift = lambda x, z: 0.0035 * np.clip(np.sin(z * 2.3 + np.sin(x * 3) * 1.4) - 0.55, 0, 1)
    G = np.stack([np.stack([xx + 0.004 * math.sin(z * 0.9), FL + h + lift(xx, z), np.full(len(xx), z)], 1) for z in zz[::-1]])
    kp.add(grid(G), variant=CARPET[kind], dirt=0.06 if kind == "maroon" else 0.02, sheet=True, ink=0.0)
kp.add(S.box((-0.75, FL + 0.0005, -11.15), (0.75, FL + 0.006, -0.5), 0.002, 1, (1, 1, 8)), variant=CARPET["maroon"], ink=0.0045)


# ---- covered chair (origin on the floor, sitter faces -z) -----------------------------------------------------------------------------------------
def pillow(levels, n, k=3.2):
    """Loft of superellipse rings (y, half width, half depth, z)."""
    a = np.linspace(0, math.tau, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    R = np.stack([np.stack([np.sign(c) * np.abs(c) ** (2 / k) * w, np.full(n, y), z + np.sign(s) * np.abs(s) ** (2 / k) * d], 1) for y, w, d, z in levels])
    V, F, UV = grid(R, wrap=True, flip=True)
    m = len(levels)
    F = F + [tuple(range(n)), tuple(range((m - 1) * n, m * n))[::-1]]
    UV = UV + [[(V[i][0], V[i][2]) for i in f] for f in F[-2:]]
    return V, F, UV


ch = mesh("kursi")
r7 = np.random.default_rng(7)
V, F, UV = skirt(0.45, 0.47, 0.05, 0.006, 0.45, 26, 0.017, rows=8, per=5, flare=0.03, rng=r7)
ch.add((V, F, UV), variant=CLOTH["cover"], dirt=np.clip(0.16 - V[:, 1], 0, 0.16) * 1.6, sheet=True, ink=0.0022)
ch.add(soft_box((-0.23, 0.42, -0.245), (0.23, 0.476, 0.235), 0.024, 3, 0.022, (6, 1, 6)), variant=CLOTH["cover"], ink=0.003)
lean = lambda y: 0.205 + max(0, y - 0.45) * 0.11
lv = [(y, 0.226 - (0.012 * math.sin((y - 0.45) * 5)), 0.036, lean(y)) for y in (0.44, 0.52, 0.6, 0.68, 0.76, 0.82)] + [(0.868, 0.212, 0.036, lean(0.868)), (0.91, 0.188, 0.033, lean(0.91)), (0.938, 0.15, 0.027, lean(0.938)), (0.952, 0.095, 0.017, lean(0.952)), (0.956, 0.04, 0.007, lean(0.956))]
V, F, UV = pillow(lv, 32)
V = V + np.stack([np.zeros(len(V)), np.zeros(len(V)), 0.004 * np.sin(V[:, 0] * 46 + V[:, 1] * 9) * (V[:, 1] < 0.85)], 1)
ch.add((V, F, UV), variant=CLOTH["cover"], ink=0.003)
rows = []
for i, y in enumerate(np.linspace(0.575, 0.735, 9)):  # sash, wrinkled along its length
    b = 0.007 + 0.005 * math.sin(i * 2.4) + (0.0 if 0 < i < 8 else -0.004)
    a = np.linspace(0, math.tau, 40, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    rows.append(np.stack([np.sign(c) * np.abs(c) ** 0.625 * (0.225 + b), y + 0.018 * (1 - np.abs(c)) * np.where(s > 0, -1, 0.3) * (i - 4) / 4, lean(y) + np.sign(s) * np.abs(s) ** 0.625 * (0.039 + b)], 1))
ch.add(grid(np.stack(rows), wrap=True, flip=True), variant=CLOTH["sash"], sheet=True, ink=0.002)
zb = lean(0.65) + 0.052
for s in (-1, 1):  # bow: two full loops and two tails
    L = []
    for t in np.linspace(0, 1, 17):
        ang = t * math.tau
        x = s * 0.092 * (1 - math.cos(ang))
        z = zb + 0.012 + 0.034 * math.sin(ang) + 0.012 * (1 - math.cos(ang))
        w = 0.018 + 0.062 * (0.5 - 0.5 * math.cos(ang)) ** 0.7
        drop = -0.032 * (1 - math.cos(ang)) / 2
        L.append([(x, 0.655 + drop + w * v + 0.004 * math.sin(v * 8 + t * 5), z + 0.006 * math.cos(v * 7) * (0.5 - 0.5 * math.cos(ang))) for v in np.linspace(-1, 1, 7)])
    ch.add(grid(np.array(L)), variant=CLOTH["sash"], sheet=True, ink=0.0018)
    L = []
    for t in np.linspace(0, 1, 11):
        w = 0.016 + 0.043 * t**0.7
        x = s * (0.012 + 0.052 * t + 0.02 * math.sin(t * 5))
        L.append([(x + w * v, 0.65 - 0.4 * t - 0.03 * t * v * s * (t > 0.95), zb + 0.018 + 0.012 * math.sin(v * 4.5 + t * 4) * t**0.5 - 0.012 * t) for v in np.linspace(-1, 1, 8)])
    ch.add(grid(np.array(L)), variant=CLOTH["sash"], sheet=True, ink=0.0018)
ch.add(soft_box((-0.026, 0.622, zb - 0.004), (0.026, 0.69, zb + 0.046), 0.013, 3, 0.004, (3, 4, 2), 2), variant=CLOTH["sash"], ink=0.002)

# ---- chandelier (origin at the ceiling) ---------------------------------------------------------------------------------------------------------------
ld = mesh("lampu-gantung")
ld.add(S.lathe([(0, -0.07), (0.03, -0.068), (0.045, -0.045), (0.09, -0.025), (0.105, -0.008), (0.105, 0), (0, 0)], 24), variant=GOLD, ink=0.004)
for i in range(9):  # chain
    y = -0.09 - i * 0.042
    t = np.linspace(0, math.tau, 13)
    e = np.array([1, 0, 0]) if i % 2 else np.array([0, 0, 1])
    ld.add(S.sweep(S.circle(0.0035, 5), np.outer(0.012 * np.cos(t), e) + np.outer(0.027 * np.sin(t), [0, 1, 0]) + [0, y, 0], np.cross([0, 1, 0], e)), variant=GOLD, ink=0.0014)
ld.add(S.lathe([(0, -1.16), (0.02, -1.15), (0.032, -1.12), (0.02, -1.09), (0.014, -1.05), (0.03, -1.0), (0.05, -0.96), (0.028, -0.9), (0.014, -0.84), (0.014, -0.62), (0.03, -0.58), (0.055, -0.53), (0.03, -0.48), (0.012, -0.45), (0, -0.445)], 18), variant=GOLD, ink=0.003)


def bead(p, r, tall=1.0):
    q = np.array([(0, r * tall, 0), (r, 0, 0), (0, 0, r), (-r, 0, 0), (0, 0, -r), (0, -r * tall, 0)]) + p
    F = [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)]
    return q, F, [[(0, 0), (0.01, 0), (0, 0.01)]] * 8


def hoop(r, y, th=0.012, tall=0.03):
    t = np.linspace(0, math.tau, 49)
    ld.add(S.sweep([(-th / 2, -tall / 2), (th / 2, -tall / 2), (th / 2, tall / 2), (-th / 2, tall / 2)], np.stack([r * np.cos(t), np.full(49, y), r * np.sin(t)], 1), (0, 1, 0)), variant=GOLD, ink=0.003)


R1, Y1 = 0.46, -0.86
hoop(R1, Y1)
hoop(0.2, -0.58, 0.01, 0.02)
NS = 28
for k in range(NS):
    a = k * math.tau / NS
    d = np.array([math.cos(a), 0, math.sin(a)])
    for i, t in enumerate(np.linspace(0.05, 0.95, 11)):  # tent from the small hoop to the big one
        rr, y = 0.2 + (R1 - 0.2) * t, -0.59 + (Y1 + 0.59 + 0.015) * t - 0.075 * math.sin(math.pi * t)
        ld.add(bead(d * rr + [0, y, 0], 0.0095 if i % 3 else 0.012), variant=CRYSTAL, sheet=True, ink=0.0009)
    for i, t in enumerate(np.linspace(0.04, 0.96, 12)):  # bowl under it
        rr, y = R1 * math.cos(t * math.pi / 2), Y1 - 0.02 - 0.3 * math.sin(t * math.pi / 2)
        if k % 2 == 0 or t < 0.7:
            ld.add(bead(d * rr + [0, y, 0], 0.0095 if i % 3 else 0.0125), variant=CRYSTAL, sheet=True, ink=0.0009)
    ld.add(bead(d * (R1 + 0.012) + [0, Y1 - 0.058, 0], 0.012, 2.6), variant=CRYSTAL, sheet=True, ink=0.0013)
for k in range(10):  # arms, cups, candles
    a = (k + 0.5) * math.tau / 10
    d = np.array([math.cos(a), 0, math.sin(a)])
    q = [d * r + [0, y, 0] for r, y in ((0.02, -0.95), (0.18, -1.03), (0.36, -0.98), (0.5, -0.88), (0.58, -0.83), (0.585, -0.79))]
    ld.add(S.tube(S.bend(q, 0.07, 5), 0.008, 8, up=(0, 1, 0)), variant=GOLD, ink=0.0022)
    c = d * 0.585
    ld.add(S.move(S.lathe([(0, 0), (0.014, 0.0), (0.045, 0.02), (0.048, 0.026), (0.016, 0.022), (0, 0.022)], 14), c + [0, -0.795, 0]), variant=GOLD, ink=0.002)
    ld.add(S.move(S.lathe([(0, 0), (0.0125, 0), (0.0125, 0.085), (0, 0.086)], 10), c + [0, -0.775, 0]), variant=IVORY, ink=0.0016)
    ld.add(S.move(S.lathe([(0, 0), (0.01, 0.003), (0.0155, 0.02), (0.011, 0.045), (0, 0.068)], 10), c + [0, -0.69, 0]), variant=GLOW, ink=0.0012)
    for j in range(5):
        b = j * math.tau / 5
        ld.add(bead(c + [0.045 * math.cos(b), -0.8, 0.045 * math.sin(b)], 0.008, 2.4), variant=CRYSTAL, sheet=True, ink=0.0009)
ld.add(bead(np.array([0, -1.215, 0]), 0.03, 1.5), variant=CRYSTAL, sheet=True, ink=0.0016)

# ---- downlights, AC ----------------------------------------------------------------------------------------------------------------------------------
bi = mesh("benda-isi")
for x in (-4.75, -3.15, 3.15, 4.75):
    for z in (-1.2, -3.4, -6.9, -10.6, -12.7):
        bi.add(S.move(S.lathe([(0, -0.004), (0.052, -0.004), (0.056, -0.012), (0.074, -0.01), (0.077, 0), (0, 0)], 20), (x, PLAFON, z)), variant=WHITE, ink=0.0022)
        bi.add(S.move(S.lathe([(0, -0.0065), (0.05, -0.0055), (0, -0.004)], 16), (x, PLAFON, z)), variant=GLOW, ink=0)
for fr in (Frame((-XI, 3.98, -12.45), (1, 0, 0)), Frame((XI, 3.98, -10.75), (-1, 0, 0))):
    fr.put(bi, S.box((-0.45, -0.15, 0), (0.45, 0.15, 0.2), 0.035, 4, (6, 1, 1)), variant=WHITE, dirt=0.05, ink=0.0045)
    fr.put(bi, S.box((-0.41, -0.146, 0.13), (0.41, -0.115, 0.203), 0.006, 2, (5, 1, 1)), variant=GREY, ink=0.0022)
    fr.put(bi, S.box((-0.44, -0.075, 0.1985), (0.44, -0.072, 0.2012)), variant=GREY, ink=0)
    fr.put(bi, S.box((0.32, -0.03, 0.199), (0.36, -0.018, 0.202), 0.001), variant=THING["green"], ink=0)


# ---- buffet -------------------------------------------------------------------------------------------------------------------------------------------------
def chafer(m, at, turn, open_=0.0, r=rng):
    """Roll-top chafing dish 0.56 x 0.36, length along x, front to +z."""
    def put(piece, **kw):
        for p in piece if isinstance(piece, list) else [piece]:
            m.add(S.move(p, at, turn), **kw)
    for sx in (-1, 1):
        for sz in (-1, 1):
            put(S.tube(S.bend([(sx * 0.255, 0.2, sz * 0.15), (sx * 0.262, 0.1, sz * 0.158), (sx * 0.285, 0.004, sz * 0.18)], 0.04, 4), 0.0085, 8), variant=GOLD, ink=0.0022)
    put(S.box((-0.25, 0.04, -0.15), (0.25, 0.05, 0.15), 0.003), variant=STEEL, dirt=0.05, ink=0.0018)
    for sx in (-0.13, 0.13):
        put(S.move(S.lathe([(0, 0), (0.035, 0), (0.035, 0.045), (0.028, 0.05), (0, 0.05)], 14), (sx, 0.05, 0)), variant=STEEL, ink=0.0018)
    put(S.box((-0.275, 0.135, -0.175), (0.275, 0.21, 0.175), 0.016, 3, (3, 1, 2)), variant=STEEL, dirt=0.03, ink=0.0035)
    put(S.box((-0.292, 0.203, -0.192), (0.292, 0.219, 0.192), 0.006, 2, (3, 1, 2)), variant=STEEL, ink=0.0028)
    a0 = open_ * 1.9
    n = 13
    t = np.linspace(0, math.pi, n) + a0
    R_ = 0.172
    cx = np.linspace(-0.268, 0.268, 5)
    G = np.stack([np.stack([np.full(n, x), 0.222 + R_ * np.sin(t) * 0.86, R_ * np.cos(t)], 1) for x in cx])
    keep = G[:, G[0, :, 1] > 0.218]
    put(grid(keep, flip=True), variant=STEEL, sheet=True, ink=0.0035)
    put(grid(keep * [1, 1, 0.985] - [0, 0.003, 0]), variant=GREY, sheet=True, ink=0)
    for x, f in ((-0.268, False), (0.268, True)):
        q = keep[0] * [0, 1, 1] + [x, 0, 0]
        c = np.array([[x, 0.222, 0]])
        P = np.concatenate([c, q])
        put((P, [((0, i, i + 1) if f else (0, i + 1, i)) for i in range(1, len(q))], [[(0, 0), (0.05, 0), (0, 0.05)]] * (len(q) - 1)), variant=STEEL, sheet=True, ink=0.0028)
    h = a0 + 0.42
    c = np.array([0, 0.222 + R_ * 0.86 * math.sin(h), R_ * math.cos(h)])
    o = unit(np.array([0, math.sin(h), math.cos(h)]))
    put(S.tube(S.bend([c + [-0.09, 0, 0], c + o * 0.04 + [-0.09, 0, 0], c + o * 0.04 + [0.09, 0, 0], c + [0.09, 0, 0]], 0.015, 4), 0.0075, 8, up=(0, 1, 0)), variant=GOLD, ink=0.002)
    if open_:
        put(rough(S.box((-0.25, 0.19, -0.155), (0.25, 0.224, 0.155), 0.01, 2, (12, 1, 9)), 0.014, r, 28, (0.3, 1, 0.3)), variant=FOOD, dirt=np.float64(0.1), ink=0.0016)
        put(S.tube(S.bend([(0.1, 0.23, 0.05), (0.2, 0.3, 0.12), (0.27, 0.33, 0.2)], 0.03), 0.006, 8), variant=STEEL, ink=0.0016)


bk, kn = mesh("benda-isi"), mesh("kain")
WY = FL + 0.74
quarter = turn_y(math.pi / 2)  # local x runs along -z, front faces +x
for i, zc in enumerate((-1.68, -3.18)):
    c = np.array([-5.32, 0, zc])
    V, F, UV = skirt(1.44, 0.66, 0.02, FL + 0.01, WY - 0.012, 46, 0.017, rows=8, per=5, flare=0.012, rng=rng)
    kn.add((V @ quarter.T + c, F, UV), variant=CLOTH["cover"], dirt=np.clip(FL + 0.12 - V[:, 1], 0, 0.12), sheet=True, ink=0.0022)
    kn.add(S.box((c[0] - 0.36, WY - 0.02, zc - 0.745), (c[0] + 0.36, WY, zc + 0.745), 0.007, 2, (3, 1, 6)), variant=CLOTH["cover"], ink=0.0035)
    nu = 73  # gold swags along the front edge
    u = np.linspace(0, 1, nu)
    dip = np.abs(np.sin(u * math.pi * 4)) ** 0.75
    G = np.stack([np.stack([np.full(nu, c[0] + 0.362 + 0.012 * v + 0.008 * np.sin(v * 9) * dip), WY + 0.002 - v * (0.05 + 0.15 * dip), zc + 0.745 - 1.49 * u], 1) for v in np.linspace(0, 1, 7)])
    kn.add(grid(G[::-1]), variant=CLOTH["sash"], sheet=True, ink=0.0022)
    kn.add(S.box((c[0] + 0.02, WY + 0.0004, zc - 0.735), (c[0] + 0.366, WY + 0.0035, zc + 0.735), 0.001, 1, (2, 1, 8)), variant=CLOTH["sash"], ink=0.002)
    for j in range(3):
        chafer(bk, (c[0] - 0.05, WY, zc + 0.47 - j * 0.0 - 0.47 * j * 1.0 * 1.0), quarter, 1.0 if (i, j) in ((0, 1), (1, 2)) else 0.0) if False else None
    for j, dz in enumerate((0.38, -0.38) if i == 0 else (0.38, -0.24)):
        chafer(bk, (c[0] - 0.05, WY, zc + dz), quarter, 1.0 if (i, j) == (0, 1) else 0.0)
# plates, spoons, a water dispenser with cups on a table of their own part
for k in range(12):
    p = S.lathe([(0, 0.004), (0.06, 0.004), (0.065, 0), (0.07, 0.004), (0.115, 0.017), (0.116, 0.0195), (0.07, 0.0085), (0, 0.0085)], 24 if k == 11 else 16)
    bk.add(S.move(p, (-5.22 + rng.normal(0, 0.0015), WY + 0.003 + k * 0.0065, -1.68 + rng.normal(0, 0.0015))), variant=PORC, ink=0.0014 if k in (0, 11) else 0.0008)
c = np.array([-5.42, WY, -3.72])
bk.add(S.move(S.lathe([(0, 0), (0.1, 0), (0.105, 0.01), (0.09, 0.03), (0.06, 0.09), (0.11, 0.12), (0.118, 0.13), (0, 0.13)], 24), c), variant=STEEL, ink=0.003)
bk.add(S.move(S.lathe([(0, 0.13), (0.108, 0.13), (0.112, 0.15), (0.112, 0.4), (0.106, 0.42), (0, 0.42)], 24), c), variant=THING["wax"], ink=0.0028)
bk.add(S.move(S.lathe([(0, 0.42), (0.115, 0.42), (0.115, 0.435), (0.06, 0.465), (0.016, 0.475), (0.02, 0.5), (0, 0.51)], 24), c), variant=STEEL, ink=0.0028)
bk.add(S.tube([c + [0.1, 0.165, 0], c + [0.165, 0.165, 0]], 0.011, 10), variant=GOLD, ink=0.002)
bk.add(S.tube([c + [0.155, 0.165, 0], c + [0.155, 0.13, 0]], 0.009, 10), variant=GOLD, ink=0.0018)
bk.add(S.tube([c + [0.14, 0.175, 0], c + [0.14, 0.215, 0]], 0.006, 8), variant=GOLD, ink=0.0016)
for a in range(3):
    for b in range(2):
        bk.add(S.move(S.lathe([(0, 0), (0.026, 0), (0.034, 0.085), (0.031, 0.085), (0.024, 0.008), (0, 0.008)], 14), (-5.2 + b * 0.085, WY + 0.0035, -3.56 - a * 0.085)), variant=CRYSTAL, ink=0.0014)


# ---- speakers --------------------------------------------------------------------------------------------------------------------------------------------------
for s in (-1, 1):
    fr = Frame((s * 4.7, FL, -10.9), unit(np.array([-s * 0.35, 0, 1.0])))
    fr.put(bk, S.tube([(0, 0.42, 0), (0, 1.36, 0)], 0.018, 12), variant=BLACK, ink=0.003)
    for k in range(3):
        a = k * math.tau / 3 + 0.5
        d = np.array([math.cos(a), 0, math.sin(a)])
        fr.put(bk, S.tube([np.array([0, 0.78, 0]) + d * 0.02, np.array([0, 0.03, 0]) + d * 0.46], 0.0105, 8), variant=BLACK, ink=0.0025)
        fr.put(bk, S.tube([np.array([0, 0.42, 0]) + d * 0.02, np.array([0, 0.4, 0]) + d * 0.235], 0.007, 6), variant=BLACK, ink=0.0018)
        fr.put(bk, S.move(S.lathe([(0, 0), (0.017, 0), (0.017, 0.035), (0, 0.04)], 10), np.array([0, 0.0, 0]) + d * 0.465), variant=RUBBER, ink=0.0018)
    fr.put(bk, S.box((-0.19, 1.34, -0.17), (0.19, 1.98, 0.17), 0.022, 3), variant=RUBBER, dirt=0.05, ink=0.0055)
    fr.put(bk, S.box((-0.168, 1.365, 0.165), (0.168, 1.955, 0.182), 0.014, 3), variant=BLACK, ink=0.003)
    for y, r in ((1.55, 0.128), (1.81, 0.058)):
        fr.put(bk, S.move(S.lathe([(r, 0), (r + 0.012, 0.002), (r + 0.012, 0.007), (r - 0.004, 0.008), (r * 0.62, -0.02), (r * 0.3, -0.012), (0, -0.002)], 26), (0, y, 0.183), S.facing((0, 0, 1))), variant=GREY if r < 0.1 else BLACK, sheet=True, ink=0.0025)
    for i in range(12):
        fr.put(bk, S.box((-0.155, 1.385 + i * 0.046, 0.1835), (0.155, 1.3875 + i * 0.046, 0.1865)), variant=DARK, ink=0.0006)
    fr.put(bk, S.box((-0.035, 1.92, 0.182), (0.035, 1.94, 0.1845), 0.001), variant=STEEL, ink=0.001)

near = S.Mesh("near")
near.add(S.box((-HW, FL - 0.1, -LEN), (-XI, WTOP, 0)))
near.add(S.box((XI, FL - 0.1, -LEN), (HW, WTOP, 0)))
near.add(S.box((-HW, FL - 0.1, -LEN), (HW, FL, 0)))
nearF = S.Mesh("nearF")
nearF.add(S.box((-HW, FL - 0.1, 0), (HW, WTOP, T)))
floor_ = S.Mesh("floor")
floor_.add(S.box((-1, -0.1, -1), (1, 0, 1)))
obs = {}
for k, m in M.items():
    if k == "lampu-gantung":
        obs[k] = m.build(reach=0.05, rays=8, sharp=42)
    elif k == "kursi":
        obs[k] = m.build([floor_], reach=0.16, rays=24, sharp=60)
    elif k == "karpet":
        obs[k] = m.build(air=np.ones(m.count))
    else:
        obs[k] = m.build([nearF if "depan" in k else near], reach=0.12, rays=12, sharp=60 if "kain" in k else 42)
cl = ("kain", (0.16, 0.16), (0.95, 0.9, 0.78), 0.8)
w_, c_ = ("kayu", (1.2, 0.3), (0.42, 0.28, 0.2), 0.5), ("cat", (1.2, 1.2), (0.7, 0.7, 0.7), 0.4)
finish(OUT, obs, {k: cl if k.startswith("kain") or k == "kursi" else w_ if "lambri" in k else ("permadani", (0.5, 0.5), (0.4, 0.07, 0.1), 0.9) if k == "karpet" else c_ for k in obs}, BLEND)
