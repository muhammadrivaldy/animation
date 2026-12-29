"""AC outdoor unit (split, about 1 PK), 78 x 54 x 28 cm, finished on every side.
x right, y up from the bottom of the feet, z out of the wall (wall face at z = 0, back of the unit 8 cm off it). Metres.
Run: blender -b --factory-startup -P ac_outdoor.py -- <ac.glb> <out.blend>"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import ac as AC
import plant
import rumah as R
import solid as S

OUT, BLEND = plant.start()
C = {n: i / 16 for i, n in enumerate("white grey rubber dark iron steel brass coil plate".split())}  # palette places
fr = R.Frame((0, 0, 0.08), (0, 0, 1))
body, fan, siku, pipa = (S.Mesh(n) for n in ("badan", "kipas", "siku", "pipa"))
CX, CY, RAD, FRONT = -0.09, 0.285, 0.205, 0.28  # middle and radius of the fan opening, front face
LO, HI = np.array([-0.39, 0.012]), np.array([0.39, 0.55])
WHITE = dict(variant=C["white"], dirt=0.1, ink=0.005)


def put(piece, **kw):
    fr.put(body, piece, **kw)


def rect(inset, r=0.014, n=5):
    """Rounded outline of the casing, pulled in by `inset`."""
    lo, hi, r = LO + inset, HI - inset, max(r - inset * 0.5, 0.004)
    out = []
    for (x, y), a in (((hi[0] - r, hi[1] - r), 0), ((lo[0] + r, hi[1] - r), 1), ((lo[0] + r, lo[1] + r), 2), ((hi[0] - r, lo[1] + r), 3)):
        out += [(x + r * math.cos(t), y + r * math.sin(t)) for t in (a + np.linspace(0, 1, n)) * math.pi / 2]
    # points along the straight sides, so shade and stains can change over them
    fine = []
    for a, b in zip(out, out[1:] + out[:1]):
        k = max(1, round(math.dist(a, b) / 0.06))
        fine += [np.array(a) + (np.array(b) - a) * i / k for i in range(k)]
    return np.array(fine)


def loft(loops, **kw):
    n = len(loops[0][0])
    V = np.array([(p[0], p[1], z) for l, z in loops for p in l])
    F = [(g * n + j, g * n + (j + 1) % n, (g + 1) * n + (j + 1) % n, (g + 1) * n + j) for g in range(len(loops) - 1) for j in range(n)]
    put((V, F, S.unwrap(V, F)), sheet=True, **kw)


# ---- casing: one folded sheet round the sides, open at the back where the coil sits ----------------------------------------------
base = rect(0)
pull = lambda inset: np.clip(base, LO + inset, HI - inset)
loft([(pull(0.026), 0.016), (pull(0.026), 0.0), (pull(0.005), 0.0), (base, 0.005), *[(base, z) for z in np.linspace(0.06, 0.2, 4)], (base, FRONT - 0.022), (pull(0.005), FRONT - 0.016), (pull(0.03), FRONT - 0.016)], **WHITE)
put(R.sheet("z", 0.015, -1, (LO[0] + 0.02, HI[0] - 0.02), (LO[1] + 0.02, HI[1] - 0.02), every=0.08), sheet=True, variant=C["coil"], dirt=0.15, ink=0)
for x in np.linspace(LO[0] + 0.07, HI[0] - 0.07, 13):  # guard over the coil
    put(S.tube([(x, LO[1] + 0.018, 0.004), (x, HI[1] - 0.018, 0.004)], 0.0016, 6), variant=C["grey"], ink=0.0008)
for y in np.linspace(LO[1] + 0.07, HI[1] - 0.07, 5):
    put(S.tube([(LO[0] + 0.018, y, 0.0015), (HI[0] - 0.018, y, 0.0015)], 0.0019, 6, up=(0, 1, 0)), variant=C["grey"], ink=0.0008)

# ---- front: pressed panel with the fan opening, a real cavity behind it -----------------------------------------------------------
n = 64
ang = np.linspace(0, math.tau, n, endpoint=False) + math.pi / n
RX, LX, UP = 0.245, 0.288, 0.255
for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):  # a point exactly on every corner keeps the panel flat
    t = math.atan2(sy * UP, sx * (RX if sx > 0 else LX)) % math.tau
    ang[np.argmin(np.abs(ang - t))] = t
circ = np.stack([np.cos(ang), np.sin(ang)], 1)
sq = np.array([d * min((RX if d[0] > 0 else LX) / max(abs(d[0]), 1e-9), UP / max(abs(d[1]), 1e-9)) for d in circ])
mid = np.array([CX, CY])
ringed = lambda k: circ * k + mid
panel = [(sq + mid, FRONT - 0.017), (sq + mid, FRONT - 0.004), (sq * 0.987 + mid, FRONT), (ringed(RAD + 0.024), FRONT), (ringed(RAD + 0.018), FRONT - 0.003), (ringed(RAD + 0.010), FRONT - 0.002), (ringed(RAD + 0.004), FRONT + 0.006), (ringed(RAD), FRONT + 0.005), (ringed(RAD - 0.004), FRONT - 0.012)]
loft(panel, **WHITE)
loft([panel[-1], (ringed(RAD - 0.006), FRONT - 0.05), (ringed(RAD - 0.006), FRONT - 0.105), (ringed(0.1), FRONT - 0.106), (ringed(0.001), FRONT - 0.106)], variant=C["rubber"], ink=0)
at_front = lambda piece, z=0.0: S.move(piece, (CX, CY, z), S.facing((0, 0, 1)))
for a in (math.pi / 6, math.pi * 5 / 6, -math.pi / 2):  # motor and its three arms
    put(S.tube([(CX, CY, FRONT - 0.092), (CX + RAD * 0.98 * math.cos(a), CY + RAD * 0.98 * math.sin(a), FRONT - 0.092)], 0.007, 8), variant=C["dark"], ink=0.0012)
put(at_front(S.lathe([(0, FRONT - 0.104), (0.05, FRONT - 0.104), (0.05, FRONT - 0.082), (0.044, FRONT - 0.076), (0, FRONT - 0.076)], 24)), variant=C["dark"], ink=0.0012)
put(S.box((0.135, 0.03, FRONT - 0.03), (0.175, 0.54, FRONT - 0.0165)), variant=C["rubber"], ink=0)  # behind the seam
put(S.box((0.157, 0.03, FRONT - 0.0165), (0.378, 0.54, FRONT - 0.001), 0.006, 2, (3, 6, 1)), **WHITE)
# wire guard: rings on twelve bowed spokes
bow = lambda r: FRONT + 0.0165 - 0.0105 * (r / RAD) ** 2
t = np.linspace(0, math.tau, 65)
for r in np.linspace(0.048, RAD - 0.004, 13):
    put(S.sweep(S.circle(0.0015, 6), np.stack([CX + r * np.cos(t), CY + r * np.sin(t), np.full(65, bow(r))], 1), (0, 0, 1), caps=False), variant=C["grey"], ink=0.0007)
for k in range(12):
    a = k * math.tau / 12 + 0.13
    put(S.tube([(CX + r * math.cos(a), CY + r * math.sin(a), bow(r) + 0.0026 - (0.006 if r > RAD else 0)) for r in (0.03, 0.09, 0.15, RAD - 0.006, RAD + 0.009)], 0.0019, 6), variant=C["grey"], ink=0.0008)
put(at_front(S.lathe([(0, FRONT + 0.012), (0.034, FRONT + 0.012), (0.036, FRONT + 0.016), (0.033, FRONT + 0.0215), (0.02, FRONT + 0.024), (0, FRONT + 0.0245)], 28)), variant=C["grey"], ink=0.0014)
for i in range(9):  # louvres pressed in the service panel
    put(S.move(S.prism([(0, 0), (0.009, 0.002), (0.0, 0.017)], -0.08, 0.08, 0.001), (0.268, 0.09 + i * 0.042, FRONT - 0.0015), np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], float)), **{**WHITE, "dirt": 0.25, "ink": 0.0014})
put(S.box((0.195, 0.486, FRONT - 0.002), (0.34, 0.514, FRONT + 0.0006), 0.0005), variant=C["dark"], ink=0)
for x, y in ((-0.362, 0.046), (-0.362, 0.524), (0.139, 0.046), (0.139, 0.524), (0.172, 0.05), (0.362, 0.05), (0.362, 0.524)):
    put([S.move(q, (x, y, FRONT - 0.0012), S.facing((0, 0, 1)), 0.75) for q in S.screw(0.0052)], variant=C["steel"], dirt=0.35, ink=0.0009)

# ---- sides, top, underside --------------------------------------------------------------------------------------------------------
for j in range(3):  # slots over the coil's bend, left side
    for i in range(15):
        y, z = 0.085 + i * 0.027, 0.045 + j * 0.062
        put(S.box((LO[0] - 0.0012, y, z), (LO[0] + 0.004, y + 0.012, z + 0.05), 0.001), variant=C["rubber"], ink=0)
put(S.box((HI[0] - 0.004, 0.035, 0.055), (HI[0] + 0.005, 0.205, 0.205), 0.004, 2), **{**WHITE, "ink": 0.0025})  # valve plate
put(S.box((HI[0] - 0.004, 0.40, 0.09), (HI[0] + 0.0012, 0.425, 0.19), 0.001), variant=C["rubber"], ink=0)  # hand hold
put(S.box((HI[0] - 0.004, 0.393, 0.085), (HI[0] + 0.006, 0.40, 0.195), 0.002, 2), **{**WHITE, "ink": 0.0014})
put(S.box((HI[0] - 0.004, 0.245, 0.09), (HI[0] + 0.0012, 0.345, 0.19), 0.0005), variant=C["plate"], ink=0.001)  # rating plate
for i, w in enumerate((0.075, 0.05, 0.08, 0.062, 0.07, 0.04)):
    put(S.box((HI[0], 0.327 - i * 0.014, 0.182 - w), (HI[0] + 0.0018, 0.332 - i * 0.014, 0.182)), variant=C["dark"], ink=0)
for y, z in ((0.05, 0.075), (0.05, 0.185), (0.19, 0.075), (0.19, 0.185)):
    put([S.move(q, (HI[0] + 0.0045, y, z), S.facing((1, 0, 0), (0, 1, 0)), 0.75) for q in S.screw(0.0052)], variant=C["steel"], dirt=0.35, ink=0.0009)
for yy, r in ((0.07, 0.0125), (0.12, 0.0105)):  # brass valves with their caps
    side = S.facing((1, 0, 0), (0, 1, 0))
    put(S.move(S.lathe([(0, 0), (r, 0), (r, 0.012), (r * 1.25, 0.0125), (r * 1.25, 0.024), (r * 0.8, 0.026), (0, 0.026)], 6), (HI[0] + 0.004, yy, 0.13), side), variant=C["brass"], ink=0.0014)
    put(S.move(S.lathe([(0, 0), (r * 0.7, 0), (r * 0.7, 0.012), (r * 0.95, 0.013), (r * 0.95, 0.026), (r * 0.7, 0.028), (0, 0.028)], 6), (HI[0] + 0.012, yy, 0.139), S.facing((0, 0, 1))), variant=C["brass"], ink=0.0012)
put(R.sheet("y", LO[1] + 0.0005, -1, (LO[0] + 0.01, HI[0] - 0.01), (0.01, FRONT - 0.02), every=0.1), sheet=True, variant=C["white"], dirt=0.3, ink=0)
put(S.move(S.lathe([(0, -0.03), (0.009, -0.03), (0.009, -0.006), (0.016, -0.005), (0.016, 0.004), (0, 0.004)], 14), (-0.12, LO[1], 0.12)), variant=C["grey"], ink=0.0015)  # drain nipple
for x in (-0.33, 0.33):  # pressed feet, bolted down front and back, with a rib along the middle
    put(S.box((x - 0.026, 0.0, -0.034), (x + 0.026, 0.0045, FRONT + 0.05), 0.0015), variant=C["grey"], dirt=0.25, ink=0.0022)
    put(S.box((x - 0.017, 0.0, 0.01), (x + 0.017, 0.0135, FRONT - 0.01), 0.003, 2), variant=C["grey"], dirt=0.25, ink=0.0018)
    for z in (-0.02, FRONT + 0.034):
        put([S.move(q, (x, 0.0045, z)) for q in S.bolt(0.0075, 0.006, 0.011, 0.007, 0.004)], variant=C["steel"], dirt=0.3, ink=0.0012)
AC.brackets(siku, fr, C)
AC.pipes(pipa, fr, C)

# ---- fan: its own object, turning about z, middle at the origin --------------------------------------------------------------------
spokes = [(0.036, -0.1, 0.62, 0.021), (0.07, -0.08, 0.86, 0.022), (0.105, 0.0, 1.06, 0.021), (0.14, 0.13, 1.24, 0.019), (0.17, 0.28, 1.38, 0.017), (0.186, 0.42, 1.42, 0.015), (0.192, 0.6, 1.36, 0.012)]
for i in range(3):
    pts, m = [], 10
    for r, a0, a1, rise in spokes:
        for k in np.linspace(0, 1, m):
            a = i * math.tau / 3 + a0 + (a1 - a0) * k
            pts.append((r * math.cos(a), r * math.sin(a), rise * (1.5 * k - 0.75 + 0.35 * math.sin(math.pi * k))))
    pts = np.array(pts)
    F = [(g * m + j, g * m + m + j, g * m + m + 1 + j, g * m + 1 + j) for g in range(len(spokes) - 1) for j in range(m - 1)]
    a, b, c_ = (pts[F[0][k]] for k in (0, 1, 2))
    if np.cross(b - a, c_ - a)[2] < 0:
        F = [f[::-1] for f in F]
    fan.add((pts, F, S.unwrap(pts, F)), sheet=True, variant=C["grey"], dirt=0.15, ink=0)
    back = [f[::-1] for f in F]
    fan.add((pts - [0, 0, 0.0025], back, S.unwrap(pts, back)), sheet=True, variant=C["grey"], dirt=0.25, ink=0)
fan.add(S.move(S.lathe([(0, -0.018), (0.04, -0.018), (0.041, 0.014), (0.036, 0.021), (0.015, 0.024), (0, 0.024)], 28), turn=S.facing((0, 0, 1))), variant=C["grey"], dirt=0.1, ink=0.001)

obs = {
    "badan": body.build(reach=0.07, rays=20, sharp=42),
    "kipas": fan.build(reach=0.05, rays=16, sharp=42),
    "siku": siku.build([body], reach=0.06, rays=16, sharp=42),
    "pipa": pipa.build([body], reach=0.05, rays=16, sharp=42),
}
plant.export(OUT)
R.report(obs)

# ---- file to look at in Blender -----------------------------------------------------------------------------------------------------
TINT = {"badan": (0.88, 0.87, 0.83), "kipas": (0.5, 0.52, 0.52), "siku": (0.03, 0.03, 0.035), "pipa": (0.85, 0.84, 0.8)}
for k, o in obs.items():
    S.look(o, bpy.data.images.load(f"{os.path.dirname(OUT)}/cat.jpg", check_existing=True), (1.2, 1.2), 0.45, 0, TINT[k])
obs["kipas"].location = (CX, -(FRONT + 0.08 - 0.045), CY)
import viewer

viewer.stage(BLEND, viewer.show, 0.3, 2.2)
