"""Rooftop water tank on an angle-steel stand. Same places, sizes and moving parts as toren-detail@2.
The stand is modelled 2.6 m high; `_at`.y says how much each vertex follows the height, so bolts keep their size.
Tank parts are in tank space (underside at y = 0).
Run: blender -b --factory-startup -P toren.py -- <files dir> <out.blend>"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
import surfaces
from bark import step
from skeleton import unit

DIR, BLEND = plant.start()
rng = np.random.default_rng(21)
D = math.pi / 180
HREF, LEG, TL, WALL_TOP, PR = 2.6, 0.52, 0.01, 1.1, 0.02
polar = lambda phi, r, y: np.array([r * math.sin(phi), y, r * math.cos(phi)])
IN, OUT, OV = -60 * D, 120 * D, -95 * D

# ---- tank profile (as v2) ------------------------------------------------------------------------------------------
ribs = lambda y: sum(0.008 * (1 + math.cos(math.pi * abs(y - c) / 0.03)) if abs(y - c) < 0.03 else 0 for c in (0.2, 0.32, 0.92, 1.02))
prof = [(0, 0), (0.25, 0), (0.49, 0)]
prof += [(0.49 + 0.05 * math.cos(a), 0.05 + 0.05 * math.sin(a)) for a in (-math.pi / 2 + i / 6 * math.pi / 2 for i in range(1, 7))]
prof += [(0.54 + ribs(y), y) for y in np.arange(0.06, WALL_TOP - 0.001, 0.01)]
B = [np.array(p) for p in ((0.54, WALL_TOP), (0.54, 1.23), (0.36, 1.3), (0.22, 1.3))]
prof += [tuple((1 - t) ** 3 * B[0] + 3 * t * (1 - t) ** 2 * B[1] + 3 * t * t * (1 - t) * B[2] + t**3 * B[3]) for t in np.linspace(0, 1, 19)]
prof += [(0.2, 1.3), (0.2, 1.335), (0.2, 1.37)]
prof = np.array(prof)
seg = np.diff(prof, axis=0)
sn = unit(np.stack([seg[:, 1], -seg[:, 0]], 1))
pn = unit(np.concatenate([sn[:1], sn[:-1] + sn[1:], sn[-1:]]))
off = lambda d: np.stack([np.maximum(0, prof[:, 0] + pn[:, 0] * d), prof[:, 1] + pn[:, 1] * d], 1)

# around: even steps plus two thin mould seams at the sides
SEAM = (138 * D, 318 * D)  # clear of the sticker, the outlet and the overflow
ang = sorted({round(a, 6) for a in np.linspace(0, math.tau, 96, endpoint=False)} | {round(s + e, 6) for s in SEAM for e in (-0.007, -0.003, 0.003, 0.007)})
ang = np.array(ang)


def shell(d, flip, wobble=True):
    o = off(d)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))])
    a = np.append(ang, math.tau)
    r = np.repeat(o[:, :1], len(a), 1)
    y = np.repeat(o[:, 1:], len(a), 1)
    if wobble:
        seam = np.max([1 - step(0.003, 0.007, np.abs(a - s)) for s in SEAM], 0)
        body = (o[:, 1] > 0.05) * (o[:, 1] < 1.29)
        r += 0.0022 * seam * body[:, None]
        # radial stiffeners on the shoulder, and a hand-made unevenness of a millimetre or two
        web = np.maximum(0, 1 - np.abs((a * 8 / math.tau) % 1 - 0.5) / 0.055) * (step(1.13, 1.17, o[:, 1]) * (1 - step(1.275, 1.292, o[:, 1])))[:, None]
        y += 0.011 * np.clip(web * 1.6, 0, 1)
        r += 0.004 * np.clip(web * 1.6, 0, 1)
        r += 0.0016 * (np.sin(a * 3 + 1) * np.sin(y * 5) + 0.6 * np.sin(a * 5 + y * 7)) * body[:, None]
    P = np.stack([r * np.sin(a), y, r * np.cos(a)], -1)
    m, n = r.shape
    V = P[:, :-1].reshape(-1, 3)
    idx = lambda i, j: i * (n - 1) + j % (n - 1)
    F, UV = [], []
    for i in range(m - 1):
        if o[i, 0] < 1e-6 and o[i + 1, 0] < 1e-6:
            continue
        for j in range(n - 1):
            q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
            if o[i, 0] < 1e-6:
                q = [(i, 0), *q[2:]]
            if flip:
                q = q[::-1]
            F.append(tuple(idx(*k) for k in q))
            UV.append([(a[k[1]] * 0.54, run[k[0]]) for k in q])
    return V, F, UV


class Loose(S.Mesh):
    """For open shells: faces are already the right way round."""

    def add(self, piece, **kw):
        keep, S.right_way_out = S.right_way_out, lambda V, F, UV: (np.asarray(V, float), F, UV)
        try:
            return super().add(piece, **kw)
        finally:
            S.right_way_out = keep


kulit = Loose("kulit")
sh = shell(0, False)
V = sh[0]
phi, rad = np.arctan2(V[:, 0], V[:, 2]), np.hypot(V[:, 0], V[:, 2])
near = lambda c, w: np.clip(1 - np.abs((phi - c + math.pi) % math.tau - math.pi) / w, 0, 1)
flat = step(1.12, 1.29, V[:, 1])
ledge = np.max([np.clip(1 - np.abs(V[:, 1] - c - 0.022) / 0.02, 0, 1) for c in (0.2, 0.32, 0.92, 1.02)], 0)
dust = np.clip(0.5 * flat + 0.4 * ledge + 0.55 * (1 - step(0.0, 0.14, V[:, 1])), 0, 1)
# algae and lime below the overflow and round the outlet
stain = np.clip(near(OV, 0.11) * step(1.04, 0.98, V[:, 1]) * step(0.0, 0.75, V[:, 1]) + near(OUT, 0.1) * step(0.16, 0.02, V[:, 1]) * 0.8 + near(IN, 0.12) * step(1.32, 1.2, V[:, 1]) * step(0.62, 1.1, V[:, 1]) * 0.45, 0, 1)
kulit.add(sh, variant=stain, dirt=dust, ink=0.0042)
dalam = Loose("dalam")
sh = shell(-3 * TL, True, False)
dalam.add(sh, dirt=np.clip(0.3 - sh[0][:, 1] * 2.5, 0, 1), ink=0)

# cut face: three layers in the plane x = radius, y = height
potong = S.Mesh("potongan")
rings = [off(-k * TL) for k in range(4)]
for k in range(3):
    a, b = rings[k], rings[k + 1]
    for i in range(len(a) - 1):
        quad = np.array([a[i], a[i + 1], b[i + 1], b[i]])
        V = np.concatenate([np.c_[quad, np.full(4, z)] for z in (-0.0008, 0.0008)])
        F = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)]
        potong.add((V, F, S.unwrap(V, F, (0, 0))), variant=k / 2, ink=0.0)

# ---- lid ------------------------------------------------------------------------------------------------------------
tutup = S.Mesh("tutup")
o = [(0, 1.33), (0.223, 1.33), (0.2275, 1.334), (0.2275, 1.394), (0.222, 1.401), (0.205, 1.4035), (0.198, 1.399), (0.16, 1.399), (0.154, 1.405), (0.07, 1.411), (0, 1.412)]
lid = S.lathe(o, 72)
tutup.add(lid, dirt=np.clip((lid[0][:, 1] - 1.38) * 22, 0, 1) * 0.55, ink=0.0036)
for i in range(30):  # grips
    a = i / 30 * math.tau
    g = S.box((-0.0055, 1.337, 0.224), (0.0055, 1.391, 0.2335), 0.0022, 1)
    tutup.add(S.move(g, (0, 0, 0), S.spin(a)), dirt=0.12, ink=0.0016)
for i in range(6):  # stiffeners on top
    a = i / 6 * math.tau
    tutup.add(S.move(S.box((-0.004, 1.398, 0.062), (0.004, 1.4125, 0.156), 0.002, 1), (0, 0, 0), S.spin(a)), dirt=0.4, ink=0.0012)
vent = [(0, 1.405), (0.034, 1.405), (0.034, 1.432), (0.026, 1.434), (0.026, 1.442), (0.058, 1.4385), (0.0605, 1.443), (0.052, 1.456), (0.028, 1.466), (0, 1.468)]
tutup.add(S.lathe(vent, 28), dirt=0.2, ink=0.0026)
for i in range(14):
    a = i / 14 * math.tau
    tutup.add(S.move(S.box((-0.0022, 1.433, 0.024), (0.0022, 1.4435, 0.036), 0), (0, 0, 0), S.spin(a)), dirt=0.5, ink=0)

# ---- pipes ----------------------------------------------------------------------------------------------------------
# aAt.y = 1: belongs to the ground end and drops with the stand's height
pvc = S.Mesh("pipa")
G = -(HREF + 0.06)
low, high = dict(at=(0, 1, 0)), dict(at=(0, 0, 0))


def pipe(a, b, r=PR, n=None, **kw):
    a, b = np.array(a, float), np.array(b, float)
    pts = a + (b - a) * np.linspace(0, 1, n or max(2, int(np.linalg.norm(b - a) / 0.12) + 1))[:, None]
    pvc.add(S.tube(pts, r, 18), ink=0.0026, **{**high, **kw})


def socket(pos, d, long=0.034, r=PR * 1.26, **kw):
    """Collar round the pipe with a rounded lip, centred on `pos`."""
    o = [(PR * 0.98, 0), (r - 0.0012, 0), (r, 0.0014), (r, long - 0.0014), (r - 0.0012, long), (PR * 0.98, long)]
    ring = S.lathe([(0, 0), *o[1:-1], (0, long)], 20)
    d = unit(np.array(d, float))
    pvc.add(S.move(ring, np.array(pos, float) - d * long / 2, S.facing(d)), ink=0.002, **{**high, **kw})


def elbow(pos, a, b, **kw):
    """Moulded 90° elbow at a corner; a and b point along the two pipes."""
    pos, a, b = np.array(pos, float), unit(np.array(a, float)), unit(np.array(b, float))
    R = PR * 1.2
    path = S.bend([pos + a * 0.034, pos, pos + b * 0.034], 0.027, 8)
    pvc.add(S.tube(path, R, 18), ink=0.0022, **{**high, **kw})
    for d in (a, b):
        socket(pos + d * 0.041, d, 0.022, PR * 1.34, **kw)
    if rng.random() < 0.8:  # a dribble of glue
        pvc.add(S.move(S.lathe([(0, 0), (PR * 1.08, 0), (PR * 1.03, 0.005), (0, 0.005)], 16), pos + a * 0.052, S.facing(a)), variant=1, ink=0.0, **{**high, **kw})


def riser(phi, r, top, foot=G):
    """Upright from the ground: only the plain length between the two joints changes with the stand."""
    p = lambda y: polar(phi, r, y)
    path = np.array([p(foot), p(foot + 0.12), p(foot + 0.24), p(-0.3), p(-0.15), p(top)])
    piece = S.tube(path, PR, 18, up=(0, 0, 1))
    where = np.zeros((len(piece[0]), 3))
    where[: 3 * 18, 1] = 1
    dirt = np.clip(0.5 - (piece[0][:, 1] - foot) * 3, 0, 1)
    pvc.add(piece, dirt=dirt, ink=0.0026, at=where)


y_ = np.array([0, 1.0, 0])
rad_in, rad_out, rad_ov = polar(IN, 1, 0), polar(OUT, 1, 0), polar(OV, 1, 0)
riser(IN, 0.78, 1.45)
elbow(polar(IN, 0.78, 1.48), -y_, -rad_in)
pipe(polar(IN, 0.745, 1.48), polar(IN, 0.335, 1.48))
elbow(polar(IN, 0.3, 1.48), rad_in, -y_)
pipe(polar(IN, 0.3, 1.45), polar(IN, 0.3, 1.0))
socket(polar(IN, 0.3, 1.292), y_, 0.03, PR * 1.7)
socket(polar(IN, 0.3, 1.262), y_, 0.02, PR * 1.9)
socket(polar(IN, 0.78, 0.62), y_, 0.062)
socket(polar(IN, 0.78, G + 0.2), y_, 0.05, **low)
# outlet
pipe(polar(OUT, 0.46, 0.09), polar(OUT, 0.76, 0.09))
elbow(polar(OUT, 0.79, 0.09), -rad_out, -y_)
riser(OUT, 0.79, 0.06)
socket(polar(OUT, 0.79, G + 0.2), y_, 0.05, **low)
for r, long, big in ((0.556, 0.018, 1.95), (0.575, 0.02, 1.6)):
    socket(polar(OUT, r, 0.09), rad_out, long, PR * big)
# overflow with a down-turned end, cut slanting
pipe(polar(OV, 0.48, 1.02), polar(OV, 0.67, 1.02))
elbow(polar(OV, 0.7, 1.02), -rad_ov, -y_)
V, F, UV = S.tube([polar(OV, 0.7, y) for y in (0.985, 0.9, 0.8, 0.7, 0.62)], PR, 18, up=(0, 0, 1))
pvc.add((V, F, UV), ink=0.0026, **high)
for r, long, big in ((0.556, 0.018, 1.95), (0.575, 0.02, 1.6)):
    socket(polar(OV, r, 1.02), rad_ov, long, PR * big)
mulut = S.Mesh("mulut-pipa")
mulut.add(S.move(S.lathe([(0, 0), (PR * 0.8, 0), (PR * 0.8, 0.0012), (0, 0.0012)], 18), polar(OV, 0.7, 0.6192)), ink=0)

# ---- brass: float valve body (origin P), arm along +x, stop kran along +z, its handle -------------------------------
hexa = lambda r, y0, y1, c=0.0015: S.lathe([(0, y0), (r - c, y0), (r, y0 + c), (r, y1 - c), (r - c, y1), (0, y1)], 6)
apung = S.Mesh("pelampung-badan")
apung.add([hexa(0.031, 0.028, 0.05), S.lathe([(0, -0.03), (0.02, -0.03), (0.0245, -0.022), (0.0245, 0.022), (0.021, 0.03), (0, 0.03)], 20), S.lathe([(0, -0.058), (0.012, -0.058), (0.0145, -0.054), (0.013, -0.03), (0, -0.03)], 14)], ink=0.0018)
for z in (-0.009, 0.009):
    apung.add(S.box((-0.004, -0.012, z - 0.002), (0.03, 0.012, z + 0.002), 0.001), ink=0.0012)
lengan = S.Mesh("pelampung-lengan")
arm = np.array([(0.0, 0, 0), (0.05, 0.0, 0), (0.12, 0.004, 0), (0.22, 0.004, 0), (0.335, 0, 0)])
lengan.add(S.tube(arm, 0.0048, 10), ink=0.0014)
lengan.add([S.move(hexa(0.0105, 0, 0.012, 0.001), (0.312, 0, 0), S.facing((1, 0, 0)))], ink=0.001)
bola = S.Mesh("pelampung-bola")
t = np.linspace(-math.pi / 2, math.pi / 2, 21)
o = [(0.07 * math.cos(a) + (0.0022 if abs(a) < 0.06 else 0), 0.07 * math.sin(a)) for a in t]
o[0], o[-1] = (0, -0.07), (0, 0.07)
bola.add(S.move(S.lathe(o, 36), (0.32 + 0.049, 0, 0)), ink=0.0026)
kran = S.Mesh("kran")
to_z = S.facing((0, 0, 1))
for a, b in ((-0.047, -0.026), (0.026, 0.047)):
    kran.add(S.move(S.lathe([(0, a), (0.0285, a), (0.0305, a + 0.002), (0.0305, b - 0.002), (0.0285, b), (0, b)], 8), (0, 0, 0), to_z), ink=0.002)
kran.add(S.move(S.lathe([(0, -0.028), (0.0225, -0.028), (0.03, -0.016), (0.0325, 0), (0.03, 0.016), (0.0225, 0.028), (0, 0.028)], 24), (0, 0, 0), to_z), ink=0.002)
kran.add([S.lathe([(0, 0.026), (0.0125, 0.026), (0.0125, 0.042), (0.0105, 0.044), (0, 0.044)], 14), hexa(0.0095, 0.044, 0.05, 0.001), S.lathe([(0, 0.05), (0.0045, 0.05), (0.0045, 0.0665), (0, 0.0668)], 10)], ink=0.0014)
tuas = S.Mesh("kran-tuas")
bar = np.array([(0, 0, -0.012), (0, 0, 0.018), (0, 0.004, 0.032), (0, 0.011, 0.044), (0, 0.0125, 0.06), (0, 0.0125, 0.112)])
w = np.array([1.05, 1.05, 0.9, 0.85, 1.0, 1.05])
tuas.add(S.sweep([(-0.011, -0.0014), (0.011, -0.0014), (0.011, 0.0014), (-0.011, 0.0014)], bar[:4], (0, 1, 0), wave=w[:4]), variant=1, ink=0.0014)
sleeve = [(0.0128 * math.cos(a), 0.0046 * math.sin(a)) for a in np.linspace(0, math.tau, 14, endpoint=False)]
tuas.add(S.sweep(sleeve, S.bend([bar[2], bar[3], bar[4], bar[5]], 0.01, 4), (0, 1, 0)), ink=0.0018)
tuas.add(hexa(0.0085, 0.0016, 0.0075, 0.001), variant=1, ink=0.0012)

# ---- sticker: a curved sheet, uv 0..1 -------------------------------------------------------------------------------
stiker = Loose("stiker")
a, y = np.linspace(52 * D, 104 * D, 27), np.linspace(0.44, 0.83, 5)
V = np.array([polar(p, 0.5424, q) for q in y for p in a])
F, UV = [], []
for i in range(4):
    for j in range(26):
        q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
        F.append(tuple(r * 27 + c for r, c in q))
        UV.append([(c / 26, r / 4) for r, c in q])
stiker.add((V, F, UV), ink=0)

# ---- stand ----------------------------------------------------------------------------------------------------------
besi, rung = S.Mesh("rangka-toren"), S.Mesh("anak-tangga")
O = LEG + 0.025  # outer face of the legs
Ls = lambda a, t: [(0, 0), (a, 0), (a, t), (t, t), (t, a), (0, a)]  # angle section, corner at the origin
levels = [(0, 0.12), (1 / 3, 0.0), (2 / 3, 0.0), (1, -0.04)]
at_y = lambda lv: lv[0] * HREF + lv[1]


def frame(piece, frac, **kw):
    """frac: how much of the stand's height each vertex follows (one number, or one per vertex)."""
    f = np.broadcast_to(np.asarray(frac, float), len(piece[0]))
    besi.add(piece, at=np.stack([f * 0, f, f * 0], 1), **{"ink": 0.0024, **kw})


for sx in (-1, 1):
    for sz in (-1, 1):
        sec = np.array(Ls(0.05, 0.005))
        ys = np.linspace(0.012, HREF, 25)
        V, F, UV = S.sweep(np.stack([sec[:, 0], sec[:, 1]], 1), np.stack([np.zeros(25), ys, np.zeros(25)], 1), up=(0, 0, 1))
        side = V[:, [0, 2]]
        side = np.abs(side)  # corner outwards on both axes
        V = np.stack([sx * (O - side[:, 0]), V[:, 1], sz * (O - side[:, 1])], 1)
        rust = np.clip(0.9 - (V[:, 1]) * 5, 0, 1)
        frame((V, F, UV), (V[:, 1] - 0.012) / (HREF - 0.012), variant=rust)
        c = (sx * LEG, 0, sz * LEG)
        frame(S.box((c[0] - 0.07, 0, c[2] - 0.07), (c[0] + 0.07, 0.012, c[2] + 0.07), 0.0015, 1, (3, 1, 3)), 0, variant=0.42, dirt=0.35, ink=0.0032)
        for bx in (-1, 1):
            for bz in (-1, 1):
                for q in S.bolt(0.0105, 0.009, 0.015, 0.017, 0.0055):
                    frame(S.move(q, (c[0] + bx * 0.05, 0.012, c[2] + bz * 0.05), S.spin(rng.random())), 0, variant=0.7, dirt=0.2, ink=0.0014)
        # weld between leg and base plate
        frame(S.tube(S.bend([(sx * (O - 0.05), 0.013, sz * (O + 0.001)), (sx * (O + 0.001), 0.013, sz * (O + 0.001)), (sx * (O + 0.001), 0.013, sz * (O - 0.05))], 0.003, 3, 0.006), 0.0035, 6), 0, variant=0.8, ink=0.001)

# ring angles behind the leg flanges
for f, dy in levels[1:3]:
    for axis in (0, 1):
        for s in (-1, 1):
            sec = np.array(Ls(0.04, 0.004))
            xs = np.linspace(-O + 0.006, O - 0.006, 9)
            V, F, UV = S.sweep(sec, np.stack([xs, xs * 0, xs * 0], 1), up=(0, 1, 0))
            h, z = V[:, 1], np.abs(V[:, 2])
            V = np.stack([V[:, 0], h + f * HREF, s * (O - 0.0055 - z)], 1)
            if axis:
                V = V[:, [2, 1, 0]]
            frame((V, F, UV), f, variant=0.12)


def plate_on(face, a, y, w, h, f, shape=0):
    """Gusset on the outside of a leg. face = (axis, side); a = place along the face; shape: which way it reaches."""
    t = 0.005
    k = np.sign(a)
    pts = [(0, -h / 2), (0, h / 2), (-k * w * 0.45, h / 2), (-k * w, h * 0.16), (-k * w, -h * 0.16), (-k * w * 0.45, -h / 2)]
    if k > 0:
        pts = pts[::-1]
    V, F, UV = S.prism(pts, 0, t, 0.0008)
    put(V + [a, y, 0], F, UV, face, f, 0.2)
    for u, v in ((0.022, 0.0), (0.05, 0.0), (0.082, 0.012), (0.082, -0.012)):
        for q in S.bolt(0.0072, 0.0058, 0.0098, 0.004, 0.004):
            Q, F2, U2 = S.move(q, (0, 0, 0), S.facing((0, 0, 1)) @ S.spin(rng.random()))
            put(Q + [a - k * u, y + v, t + (0.005 if u > 0.03 else 0)], F2, U2, face, f, 0.45, ink=0.0011)


def put(V, F, UV, face, f, variant=0.0, ink=0.002):
    """From a face's own axes (along, up, outwards) to the stand."""
    axis, s = face
    V = np.asarray(V, float)
    if axis == "z":
        W = np.stack([s * V[:, 0], V[:, 1], s * (O + V[:, 2])], 1)
    else:
        W = np.stack([s * (O + V[:, 2]), V[:, 1], -s * V[:, 0]], 1)
    frame((W, F, UV), f, variant=variant, ink=ink)


FACES = (("z", 1), ("x", 1), ("x", -1))
for face in FACES:
    for f, dy in levels:
        for a in (-O, O):
            plate_on(face, a * 0.999, f * HREF + dy, 0.105, 0.12 if 0 < f < 1 else 0.09, f)
    for i in range(3):
        (f0, d0), (f1, d1) = levels[i], levels[i + 1]
        e0, e1 = 0.03 if i else 0.012, -0.03 if i < 2 else -0.012
        for k, sgn in enumerate((1, -1)):
            p0 = np.array([-sgn * (O - 0.055), f0 * HREF + d0 + e0, 0.0])
            p1 = np.array([sgn * (O - 0.055), f1 * HREF + d1 + e1, 0.0])
            d = unit(p1 - p0)
            path = p0 + (p1 - p0) * np.linspace(0, 1, 13)[:, None]
            z0 = 0.0052 + 0.0052 * k
            V, F, UV = S.sweep([(-0.015, 0), (0.015, 0), (0.015, 0.005), (-0.015, 0.005)], path, up=(0, 0, 1))
            V[:, 2] += z0 - V[:, 2].min()
            along = np.clip(((V - p0) @ d) / np.linalg.norm(p1 - p0), 0, 1)
            put(V, F, UV, face, f0 + (f1 - f0) * along, 0.08)
        for q in S.bolt(0.0078, 0.006, 0.0105, 0.004, 0.0045):
            Q, F2, U2 = S.move(q, (0, 0, 0), S.facing((0, 0, 1)))
            put(Q + [0, (f0 * HREF + d0 + e0 + f1 * HREF + d1 + e1) / 2, 0.0156], F2, U2, face, (f0 + f1) / 2, 0.45, ink=0.0011)

# ladder stiles, their ties to the ring angles, and one rung
for x in (-0.18, 0.18):
    ys = np.linspace(0, HREF + 0.5, 20)
    V, F, UV = S.box((x - 0.016, 0, -LEG - 0.1), (x + 0.016, HREF + 0.5, -LEG - 0.07), 0.002, 1, (1, 16, 1))
    frame((V, F, UV), np.clip(V[:, 1] / HREF, 0, 1), variant=np.clip(0.7 - V[:, 1] * 3, 0, 1))
    for f in (1 / 3, 2 / 3, 1):
        y = f * HREF - (0.03 if f == 1 else -0.012)
        frame(S.box((x - 0.012, y - 0.0025, -LEG - 0.072), (x + 0.012, y + 0.0025, -LEG + (0.02 if f == 1 else 0.0)), 0.0008), f, variant=0.3, ink=0.0016)
rung.add(S.tube([(-0.166, 0, 0), (-0.08, 0, 0), (0.08, 0, 0), (0.166, 0, 0)], 0.0095, 10), variant=0.25, ink=0.0022)
for s in (-1, 1):
    rung.add(S.move(S.lathe([(0, 0), (0.0135, 0), (0.0105, 0.006), (0, 0.006)], 10), (s * 0.1655, 0, 0), S.facing((-s, 0, 0))), variant=0.8, ink=0.001)

# pipe brackets: a flat arm from the leg and a half clamp round the riser
for phi, r in ((IN, 0.78), (OUT, 0.79)):
    c = polar(phi, r, 0)
    leg = np.array([np.sign(c[0]) * O, 0, np.sign(c[2]) * (O - 0.03)])
    d = unit(leg - c)
    for f, dy in ((0.5, 0), (1, -0.16)):
        y = f * HREF + dy
        arm = S.sweep([(-0.011, -0.0018), (0.011, -0.0018), (0.011, 0.0018), (-0.011, 0.0018)], [c + d * (PR + 0.001) + [0, y, 0], leg + [0, y, 0]], up=np.cross(d, y_))
        frame(arm, f, variant=0.25, ink=0.0014)
        frame(S.move(S.lathe([(0, -0.009), (PR + 0.0024, -0.009), (PR + 0.003, 0), (PR + 0.0024, 0.009), (0, 0.009)], 20), c + [0, y, 0]), f, variant=0.2, ink=0.0014)

# platform: channel frame, cross beams and chequer plate, all at the top
alas = S.Mesh("alas")
U = [(0, 0), (0.026, 0), (0.026, 0.005), (0.005, 0.005), (0.005, 0.04), (0.026, 0.04), (0.026, 0.045), (0, 0.045)]
for axis in (0, 1):
    for s in (-1, 1):
        xs = np.linspace(-0.62, 0.62, 9)
        V, F, UV = S.sweep(U, np.stack([xs, xs * 0, xs * 0], 1), up=(0, 1, 0))
        V = np.stack([V[:, 0] * (1 if not axis else 0.957), V[:, 1], s * (0.62 - np.abs(V[:, 2]))], 1)
        alas.add((V[:, [2, 1, 0]] if axis else V, F, UV), variant=0.1, ink=0.003)
for x in (-0.36, -0.12, 0.12, 0.36):
    alas.add(S.box((x - 0.02, 0.002, -0.594), (x + 0.02, 0.0445, 0.594), 0.002, 1, (1, 1, 6)), variant=0.15, ink=0.0024)
bordes = S.Mesh("bordes")
bordes.add(S.box((-0.608, 0.045, -0.608), (0.608, 0.06, 0.608), 0.002, 1, (22, 1, 22), shift=(0, 0)), variant=0.1, dirt=0.2, ink=0.003)

obs = {}
tank = (kulit, tutup)
obs["kulit"] = kulit.build(reach=0.06, rays=14, sharp=60)
V = dalam.points()
obs["dalam"] = dalam.build(air=np.clip(0.62 + 0.3 * step(0.0, 0.5, V[:, 1]) - 0.35 * step(1.1, 1.3, V[:, 1]), 0, 1), sharp=60)
obs["potong"] = potong.build(air=np.ones(potong.count))
obs["tutup"] = tutup.build(around=(kulit,), reach=0.05)
obs["pipa"] = pvc.build(reach=0.05, rays=12)
obs["mulut"] = mulut.build(air=np.zeros(mulut.count))
for k, m in (("apung", apung), ("lengan", lengan), ("bola", bola), ("kran", kran), ("tuas", tuas), ("rung", rung)):
    obs[k] = m.build(reach=0.03)
obs["stiker"] = stiker.build(air=np.ones(stiker.count))
obs["besi"] = besi.build(reach=0.09, rays=12)
obs["alas"] = alas.build(around=(bordes,), reach=0.08)
# contact shade where the tank stands
V = bordes.points()
r = np.hypot(V[:, 0], V[:, 2])
obs["bordes"] = bordes.build(air=np.where(V[:, 1] > 0.05, 0.25 + 0.75 * step(0.5, 0.66, r), 0.5))

data, rel = surfaces.plastic(6, (1.131, 1.0))
S.save(DIR, "plastik", data), S.save(DIR, "plastik-relief", rel)
col, rel = surfaces.painted_steel(8, (0.8, 0.8))
cat = S.save(DIR, "cat-besi", col)
S.save(DIR, "cat-besi-relief", rel)
S.save(DIR, "bordes-relief", surfaces.chequer())
S.save(DIR, "air-relief", surfaces.water())
plant.export(f"{DIR}/toren.glb")
print("TREE toren:", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in bpy.data.objects})
for k, o in obs.items():
    tint, metal = {"kulit": ((0.8, 0.26, 0.05), 0), "tutup": ((0.75, 0.24, 0.05), 0), "besi": ((1, 1, 1), 0.3), "alas": ((1, 1, 1), 0.3), "bordes": ((1, 1, 1), 0.3), "rung": ((1, 1, 1), 0.3), "tuas": ((0.7, 0.03, 0.04), 0)}.get(k, ((0.75, 0.74, 0.7) if k not in ("apung", "lengan", "kran") else (0.7, 0.5, 0.15), 0 if k not in ("apung", "lengan", "kran") else 1))
    if metal and k in ("besi", "alas", "bordes", "rung"):
        S.look(o, cat, (0.8, 0.8), 0.6, metal)
    else:
        m = bpy.data.materials.new(k)
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = (*tint, 1), 0.4, metal
        o.data.materials.append(m)
    if k in ("kulit", "dalam", "tutup", "pipa", "mulut", "stiker"):
        o.location.z = HREF + 0.06
    if k in ("alas", "bordes"):
        o.location.z = HREF
for k, w in (("kran", polar(OUT, 0.66, HREF + 0.15)), ("tuas", polar(OUT, 0.66, HREF + 0.208)), ("apung", polar(IN, 0.3, HREF + 1.11)), ("lengan", polar(IN, 0.3, HREF + 1.11)), ("bola", polar(IN, 0.3, HREF + 1.11))):
    obs[k].location = (w[0], -w[2], w[1])
obs["potong"].hide_set(True)
for i in range(10):
    o = bpy.data.objects.new(f"anak-tangga {i}", obs["rung"].data)
    o.location = (0, LEG + 0.085, 0.3 + i * 0.3)
    bpy.context.scene.collection.objects.link(o)
obs["rung"].hide_set(True)
import viewer
viewer.stage(BLEND, viewer.show, 2, 7)
