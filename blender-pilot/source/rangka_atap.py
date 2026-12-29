"""Baja ringan roof frame for main-house: C75 trusses, reng, nok, bracing strap and angkur, with every screw.
Same planes and positions as rangka-atap-baja-ringan@1.
Run: blender -b --factory-startup -P rangka_atap.py -- <files dir> <out.blend>"""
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
rng = np.random.default_rng(9)
X0, X1, Z0, WT, WALL_T = -2.5, 2.5, -6.1, 3.0, 0.15
PITCH = math.pi / 6
TAN = math.tan(PITCH)
TIE, EAVE, ZB = WT + 0.12, X1 + 0.6, Z0 - 0.45
TRUSS_Z = [-5.82, -4.86, -3.9, -2.94, -1.98, -1.02, -0.22]
topl = lambda x: TIE + (X1 - abs(x)) * TAN + 0.12 + 0.07  # top of the top chord
C, FL, LIP, T, R_H = 0.075, 0.034, 0.009, 0.0012, 0.03
Zt = (0.0, 0.0, 1.0)


def c75(open_way):
    """Lipped C: back on z = 0, open towards open_way; two stiffening grooves pressed into the back. (height, depth)"""
    h, w = C / 2, open_way
    g = 0.0024 * w
    back = [(-h, 0), (-0.021, 0), (-0.016, g), (-0.011, 0), (0.011, 0), (0.016, g), (0.021, 0), (h, 0)]
    pts = [(-h + LIP, FL * w), (-h, FL * w), *back, (h, FL * w), (h - LIP, FL * w)]
    return S.fold(pts, T)


def member(a, b, way, ends=(None, None), every=0.13):
    """C75 from a to b in the truss plane. ends: x of a plumb cut, or None for a square cut."""
    a, b = np.array([*a, 0.0]), np.array([*b, 0.0])
    d = unit(b - a)
    n = max(2, int(np.linalg.norm(b - a) / every))
    path = a + (b - a) * np.linspace(0, 1, n + 1)[:, None]
    prof = c75(way)
    V, F, UV = S.sweep(np.stack([prof[:, 1], prof[:, 0]], 1), path, up=np.cross(Zt, d))
    if way * V[:, 2].sum() < 0:  # the C opens towards `way`
        V = V * [1, 1, -1]
    m = len(prof)
    for ring, x in ((slice(0, m), ends[0]), (slice(-m, None), ends[1])):
        if x is not None:
            V[ring] += d * ((x - V[ring][:, :1]) / d[0])
    return V, F, UV


# ---- one truss, members in assembly order (as v1) ------------------------------------------------------------------
yb = WT + C / 2
mid = lambda x: topl(x) - C / 2 / math.cos(PITCH)  # chord centre line, so its top lies on topl
under = lambda x: topl(x) - C / math.cos(PITCH)
heel = 2.33  # leaves the wall's centre line free for the angkur
members = [((X0, yb), (X1, yb), -1, (None, None), [])]
for s in (-1, 1):
    members.append(((s * 0.0015, mid(0)), (s * EAVE, mid(EAVE)), -1, (s * 0.0015, s * EAVE), []))
lap = 0.058  # webs run over the chords
for s in (-1, 1):
    members.append(((s * heel, WT + 0.006), (s * heel, topl(heel) - 0.034), 1, (None, None), []))
members.append(((0, WT + 0.006), (0, topl(0) - 0.033), 1, (None, None), []))


def web(xa, xb):
    """Diagonal lapped over both chords."""
    a, b = np.array([xa, WT + C]), np.array([xb, under(xb)])
    d = unit(b - a)
    return tuple(a - d * lap), tuple(b + d * lap)


for s in (-1, 1):
    for x in (0.85, 1.7):
        members.append(((s * x, WT + 0.006), (s * x, topl(x) - 0.022), 1, (None, None), []))
    for xa, xb in ((0.75, 0.15), (1.59, 0.97), (2.2, 1.84)):
        a, b = web(s * xa, s * xb)
        members.append((a, b, 1, (None, None), []))

truss, screws = S.Mesh("kuda-kuda"), S.Mesh("sekrup")
at_screws = []
for i, (a, b, way, ends, _) in enumerate(members):
    piece = member(a, b, way, ends)
    L = np.linalg.norm(np.subtract(b, a))
    if way > 0:  # laid on the chords' backs
        piece = S.move(piece, (0, 0, T))
    truss.add(piece, part=i, variant=0.33 if way < 0 else 0.0, dirt=0.06, ink=0.0032)
    if way > 0:  # three screws through each lap, in a triangle
        d = unit(np.subtract(b, a))
        n = np.array([-d[1], d[0]])
        for end, sign in ((np.array(a), 1), (np.array(b), -1)):
            for u, v in ((0.018, -0.0265), (0.018, 0.0265), (0.046, 0.0)):
                at_screws.append((*(end + d * sign * u + n * v + rng.normal(0, 0.0009, 2)), T * 1.5, 1))
order = sorted(range(len(at_screws)), key=lambda k: at_screws[k][0])
to_front = S.facing((0, 0, 1))
for rank, k in enumerate(order):
    x, y, z, _ = at_screws[k]
    piece = [S.move(p, (x, y, z), to_front @ S.spin(rng.random() * 3)) for p in S.screw(0.0058)]
    screws.add(piece, part=rank / len(order), variant=(1, 0.67), ink=0.0009, at=(x, y, z))

# ---- reng: hat channel, square to the slope ------------------------------------------------------------------------
reng, reng_screws = S.Mesh("reng"), S.Mesh("sekrup-reng")
hat = S.fold([(-0.029, 0.0006), (-0.0165, 0.0006), (-0.0115, R_H * math.cos(PITCH)), (0.0115, R_H * math.cos(PITCH)), (0.0165, 0.0006), (0.029, 0.0006)], 0.0009, 0.0016)
us, u = [], EAVE - 0.08
while u > 0.1:
    us.append(u)
    u -= 0.3
n = len(us)
zs = np.arange(ZB, 0.0001, 0.4)
zs = np.append(zs[:-1], 0.0) if 0 - zs[-1] < 0.05 else np.append(zs, 0.0)
for s in (-1, 1):
    up = np.array([s * math.sin(PITCH), math.cos(PITCH), 0])
    along_x = np.array([math.cos(PITCH), -s * math.sin(PITCH), 0])
    for k, u in enumerate(us):
        o = np.array([s * u, topl(u), 0])
        path = np.stack([np.full(len(zs), o[0]), np.full(len(zs), o[1]), zs], 1)
        V, F, UV = S.sweep(hat, path, up)
        reng.add((V, F, UV), part=k, dirt=0.05, ink=0.0022, at=(s * u, topl(u), 0))
        for z in TRUSS_Z:
            for d in (-0.0228, 0.0228):
                p = o + along_x * d + up * 0.0011 + [0, 0, z - 0.017 + rng.normal(0, 0.002)]
                reng_screws.add([S.move(q, p, S.facing(up)) for q in S.screw(0.0052)], part=k, variant=(1, 0.67), ink=0.0008, at=p)

# ---- nok: C75 on its back along the ridge ---------------------------------------------------------------------------
nok = S.Mesh("nok")
wn = 0.035
prof = S.fold([(-wn + LIP, 0.0), (-wn, 0.0), (-wn, 0.0785), (-0.016, 0.0785), (-0.011, 0.0765), (0.011, 0.0765), (0.016, 0.0785), (wn, 0.0785), (wn, 0.0), (wn - LIP, 0.0)], T)
path = np.stack([np.zeros(len(zs)), np.full(len(zs), topl(0) - 0.0095), zs], 1)
nok.add(S.sweep(prof, path, (0, 1, 0)), variant=0.33, dirt=0.05, ink=0.003)
for z in TRUSS_Z:
    for s in (-1, 1):
        nok.add([S.move(q, (s * (wn + T / 2), topl(0) + 0.018, z - 0.017), S.facing((s, 0, 0))) for q in S.screw(0.0055)], variant=(1, 0.67), ink=0.0009)

# ---- bracing strap: unit length along +x, drawn out by the animation; the ends keep their size -----------------------
strap = S.Mesh("bracing")
strap.add(S.box((0, 0, -0.0125), (1, 0.0011, 0.0125), 0, 1, (24, 1, 1), shift=(0, 0)), ink=0.0016)
pads = S.Mesh("bracing-ujung")
pads.add(S.box((-0.022, 0.001, -0.021), (0.03, 0.0024, 0.021), 0.0004), ink=0.0014)
for x, z in ((-0.008, -0.011), (-0.008, 0.011), (0.015, -0.011), (0.015, 0.011)):
    pads.add([S.move(q, (x, 0.0024, z)) for q in S.screw(0.0052)], variant=(1, 0.67), ink=0.0008)

# ---- angkur: bent bracket, dynabolt into the ring balok, screws into the truss. Origin on the balok, under the truss --
angkur = S.Mesh("angkur")
TH = 0.0022
foot = S.box((-0.05, 0.0, 0.0), (0.05, TH, 0.058), 0.0007, 1, (4, 1, 3))
leg = S.box((-0.05, 0.0, 0.0), (0.05, 0.105, TH), 0.0007, 1, (4, 4, 1))
angkur.add(foot, dirt=0.15, ink=0.0022)
angkur.add(leg, dirt=0.08, ink=0.0022)
for s in (-1, 1):  # pressed gussets in the corner
    angkur.add(S.move(S.prism([(0, 0), (0.02, 0), (0, 0.02)], -0.003, 0.003, 0.0008), (s * 0.02, TH * 0.6, TH * 0.6), np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], float)), dirt=0.1, ink=0.0012)
angkur.add([S.move(q, (0, TH, 0.034), S.spin(0.3)) for q in S.bolt(0.0105, 0.0095, 0.0155, 0.014, 0.0055)], variant=0.67, dirt=0.1, ink=0.0015)
for x, y in ((-0.034, 0.045), (0.034, 0.045), (-0.034, 0.082), (0.034, 0.082)):
    angkur.add([S.move(q, (x, y, TH), S.facing((0, 0, 1))) for q in S.screw(0.0055)], variant=(1, 0.67), ink=0.0009)

obs = {
    "truss": truss.build(reach=0.07, rays=16, sharp=28),
    "screws": screws.build(air=np.full(screws.count, 0.95)),
    "reng": reng.build(reach=0.03, rays=12, sharp=28),
    "rs": reng_screws.build(air=np.full(reng_screws.count, 0.95)),
    "nok": nok.build(reach=0.05, rays=12, sharp=28),
    "strap": strap.build(air=np.ones(strap.count)),
    "pads": pads.build(reach=0.02),
    "ang": angkur.build(reach=0.05),
}
col, rel = surfaces.zinc(3, (0.6, 0.6))
pic = S.save(DIR, "galvalum", col)
S.save(DIR, "galvalum-relief", rel)
plant.export(f"{DIR}/rangka-atap.glb")
print("TREE rangka:", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in bpy.data.objects}, "reng", n, "screws", len(at_screws))
print("TREE z range", {k: (np.round(m.points().min(0), 3).tolist(), np.round(m.points().max(0), 3).tolist()) for k, m in (("truss", truss), ("reng", reng), ("nok", nok), ("ang", angkur))})
for o in obs.values():
    S.look(o, pic, (0.6, 0.6), 0.35, 0.85)
for z in TRUSS_Z:
    for k in ("truss", "screws"):
        o = bpy.data.objects.new(f"{obs[k].name} {z}", obs[k].data)
        o.location = (0, -z, 0)
        bpy.context.scene.collection.objects.link(o)
for k in ("truss", "screws"):
    obs[k].hide_set(True)
import viewer
viewer.stage(BLEND, viewer.show, 3.5, 11)
