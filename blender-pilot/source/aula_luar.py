"""Gedung aula, 3 of 5: tall casement windows that open outwards, the exit double door with its panic bar, the front entrance doors, raised
letters, lamps, exit sign, extinguisher, AC condensers, meter.
Leaves are in leaf space: hinge edge x = 0, leaf along +x, outside face z = 0, foot y = 0 (the component hangs them).
Run: blender -b --factory-startup -P aula_luar.py -- <files/luar.glb> <out.blend>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
from aula import *

OUT, BLEND = plant.start()
rng = np.random.default_rng(221)
M = {}
mesh = lambda n: M.setdefault(n, S.Mesh(n))
KUSEN, DOORW, GATEW = WOOD["kusen"], WOOD["door"], WOOD["gate"]
WHITE, GREY, BLACK, IRON, STEEL, BRASS, GOLD, GREEN, DARK, RUBBER, RED, GLOW = (THING[n] for n in "white grey black iron steel brass gold green dark rubber red glow".split())
Z = (0, 0, 1)


def bar(fr, m, a, b, r, sides=10, **kw):
    fr.put(m, S.tube([a, b], r, sides), **kw)


def beads(fr, m, x0, y0, x1, y1, zc, th, kind, t=0.012, both=True, **kw):
    for side in (1, -1) if both else (1,):
        z = zc + side * (th / 2 - 0.005)
        for p, q, away in (((x0, y0), (x1, y0), (0, 1)), ((x1, y1), (x0, y1), (0, -1)), ((x0, y1), (x0, y0), (1, 0)), ((x1, y0), (x1, y1), (-1, 0))):
            o = np.array([*away, 0]) * t / 2
            fr.wood(m, np.array([*p, z]) + o, np.array([*q, z]) + o, t, 0.012, kind=kind, ink=0.0014, soft=0.005, dirt=0.05, **kw)


def hinge(fr, m, x, y, z, side=1):
    bar(fr, m, (x, y - 0.05, z), (x, y + 0.05, z), 0.0062, 10, variant=BRASS, dirt=0.2, ink=0.0016)
    for dy in (-0.053, 0.053):
        fr.put(m, S.move(S.lathe([(0, -0.004), (0.0055, -0.003), (0.0075, 0), (0.0055, 0.003), (0, 0.004)], 10), (x, y + dy, z)), variant=BRASS, ink=0.001)
    fr.put(m, S.box((x - 0.028, y - 0.048, z - 0.006 - 0.002), (x + 0.028, y + 0.048, z - 0.006), 0.0008), variant=BRASS, dirt=0.25, ink=0.0012)


# ---- windows -------------------------------------------------------------------------------------------------------------------
STAY_A, STAY_B = 0.08, 0.20  # casement stay: sash arm and link arm (the component moves them, same numbers there)


def window(fr, wood, glass, things, sash, pane, metal):
    """1.2 x 2.5 m: two casements that open outwards, a fixed light on top. No bars. The sashes turn on casement stays
    (engsel casement): steel arms on a track inside the frame, at foot and head, out of sight from outside.
    sash, pane, metal: the parts that move. `_at` = the pivot; `_part` = +-1 sash, +-2 link arm, +-3 shoe (only slides);
    + for the left sash, - for the right one."""
    w, y, y1 = WIN["w"], WIN["y0"], WIN["y1"]
    f, zo, zi = 0.06, -0.03, -0.15
    a, b, top = -w / 2, w / 2, y + 1.78
    zm, d = (zo + zi) / 2, zo - zi
    W = dict(kind=KUSEN, ink=0.006, dirt=0.05)
    for x in (a + f / 2, b - f / 2):
        fr.wood(wood, (x, y, zm), (x, y1, zm), f, d, **W)
    for yy, t in ((y + 0.025, 0.05), (top + 0.03, 0.06), (y1 - f / 2, f)):
        fr.wood(wood, (a + f + 0.0004, yy, zm), (b - f - 0.0004, yy, zm), t, d, **W)
    s, zs, th = 0.06, -0.062, 0.038
    sill, gap = y + 0.05, 0.014  # room for the stays above and below the sash
    y0_, yt_ = sill + gap, top - gap
    # stop the sashes close against, inside; it covers the stays from the room
    zt, tt = zs - th / 2 - 0.013, 0.022
    for x in (a + f + 0.006, b - f - 0.006):
        fr.wood(wood, (x, sill, zt), (x, top, zt), 0.012, tt, **{**W, "ink": 0.003})
    for yy in (sill + 0.01, top - 0.01):
        fr.wood(wood, (a + f + 0.0123, yy, zt), (b - f - 0.0123, yy, zt), 0.02, tt, **{**W, "ink": 0.003})
    world = lambda *q: fr.R @ np.array(q, float) + fr.at
    for lo, hi, way in ((a + f + 0.002, -0.0012, 1), (0.0012, b - f - 0.002, -1)):
        edge = lo if way > 0 else hi
        px = edge + way * 0.035
        own_ = dict(at=world(px, 0, zs), part=way)
        SW = {**W, "ink": 0.0045, **own_}
        for x in (lo + s / 2, hi - s / 2):
            fr.wood(sash, (x, y0_, zs), (x, yt_, zs), s, th, **SW)
        for yy, t in ((y0_ + 0.045, 0.09), (yt_ - s / 2, s)):
            fr.wood(sash, (lo + s + 0.0003, yy, zs), (hi - s - 0.0003, yy, zs), t, th, **SW)
        for yy in (y0_ - (gap - 0.002) / 2, yt_ + (gap - 0.002) / 2):  # weather lip over the stays
            fr.wood(sash, (lo, yy, zs + th / 2 - 0.005), (hi, yy, zs + th / 2 - 0.005), gap - 0.002, 0.01, **{**SW, "ink": 0.002, "soft": 0.0015})
        gx, gy = (lo + s, hi - s), (y0_ + 0.09, yt_ - s)
        beads(fr, sash, gx[0], gy[0], gx[1], gy[1], zs, th, KUSEN, **own_)
        m_ = gy[0] + (gy[1] - gy[0]) * 0.64
        fr.wood(sash, (gx[0], m_, zs), (gx[1], m_, zs), 0.026, 0.03, **{**SW, "ink": 0.003})
        fr.put(pane, S.box((gx[0] - 0.004, gy[0] - 0.004, zs - 0.002), (gx[1] + 0.004, gy[1] + 0.004, zs + 0.002), 0, 1, (3, 6, 1)), ink=0, **own_)
        # lever handle on the room side
        mx = hi - s / 2 if way > 0 else lo + s / 2
        ym = y0_ + 0.75
        fr.put(metal, S.box((mx - 0.013, ym - 0.05, zs - th / 2 - 0.004), (mx + 0.013, ym + 0.05, zs - th / 2), 0.0015), variant=STEEL, ink=0.0016, **own_)
        fr.put(metal, S.tube(S.bend([(mx, ym, zs - th / 2), (mx, ym, zs - th / 2 - 0.035), (mx, ym - 0.1, zs - th / 2 - 0.04)], 0.014), 0.0058, 8), variant=STEEL, ink=0.0016, **own_)
        # stays: track on the frame, shoe, link arm, sash arm, rivets
        fx = px + way * (STAY_A + STAY_B)
        for y_, up in ((sill, 1), (top, -1)):
            Y = lambda q0, q1: sorted((y_ + up * q0, y_ + up * q1))

            def plate(m, x0, x1, q0, q1, hw, soft=0.0006, **kw):
                (xa, xb), (ya, yb_) = sorted((x0, x1)), Y(q0, q1)
                fr.put(m, S.box((xa, ya, zs - hw), (xb, yb_, zs + hw), soft, 1), variant=STEEL, dirt=0.12, **{"ink": 0.0012, **kw})

            plate(things, edge + way * 0.004, fx + way * 0.03, 0.0, 0.0018, 0.0085)
            for z_ in (-0.0085, 0.0073):
                ya, yb_ = Y(0.0015, 0.0045)
                x_ = sorted((edge + way * 0.004, fx + way * 0.03))
                fr.put(things, S.box((x_[0], ya, zs + z_), (x_[1], yb_, zs + z_ + 0.0012), 0), variant=STEEL, ink=0.0008)
            plate(metal, px - way * 0.018, px + way * 0.018, 0.002, 0.0052, 0.0068, at=world(px, 0, zs), part=way * 3)
            plate(metal, fx + way * 0.008, px + way * (STAY_A - 0.008), 0.0055, 0.0078, 0.0065, at=world(fx, 0, zs), part=way * 2)
            plate(metal, px - way * 0.02, px + way * 0.3, 0.0088, 0.0118, 0.0065, **own_)
            for x_, who in ((px, own_), (px + way * STAY_A, own_), (fx, dict(at=world(fx, 0, zs), part=way * 2))):
                q = S.lathe([(0, 0), (0.0045, 0), (0.0045, 0.0085), (0.003, 0.0095), (0, 0.0095)], 10)
                fr.put(metal, S.move(q, (x_, y_ + up * 0.0035, zs), S.facing((0, up, 0))), variant=BRASS, ink=0.0008, **who)
    # fixed light on top with two upright glazing bars
    gx, gy = (a + f, b - f), (top + 0.06, y1 - f)
    beads(fr, wood, gx[0], gy[0], gx[1], gy[1], zs, th, KUSEN)
    for k in (1, 2):
        x = gx[0] + (gx[1] - gx[0]) * k / 3
        fr.wood(wood, (x, gy[0], zs), (x, gy[1], zs), 0.026, 0.03, **{**W, "ink": 0.003})
    fr.put(glass, S.box((gx[0] - 0.004, gy[0] - 0.004, zs - 0.002), (gx[1] + 0.004, gy[1] + 0.004, zs + 0.002), 0, 1, (3, 2, 1)), ink=0)


for zc in WIN_R:
    window(Frame((HW, 0, zc), (1, 0, 0)), mesh("kusen"), mesh("kaca"), mesh("benda-luar"), mesh("jendela"), mesh("kaca-jendela"), mesh("alat-jendela"))
for zc in WIN_L:
    window(Frame((-HW, 0, zc), (-1, 0, 0)), mesh("kusen"), mesh("kaca"), mesh("benda-luar"), mesh("jendela"), mesh("kaca-jendela"), mesh("alat-jendela"))
for xc in WIN_F:
    window(Frame((xc, 0, T), (0, 0, 1)), mesh("kusen-depan"), mesh("kaca-depan"), mesh("benda-depan"), mesh("jendela-depan"), mesh("kaca-jendela-depan"), mesh("alat-jendela-depan"))

# ---- panelled leaf ----------------------------------------------------------------------------------------------------------------
own = Frame((0, 0, 0), (0, 0, 1))


def leaf(fr, wood, glass, LW, LH, TH, kind, x0=0.0, flip=1, low=0.86, zf=0.0, bars_=2):
    """Stiles and rails, a raised panel below, a tall real opening with glass above."""
    X = lambda x: x0 + flip * x
    D = dict(kind=kind, ink=0.0055, dirt=0.04)
    st, zc = 0.125, zf - TH / 2
    W = lambda a, b, *k, **kw: fr.wood(wood, (X(a[0]), a[1], a[2]), (X(b[0]), b[1], b[2]), *k, **{**D, **kw})
    for x in (st / 2, LW - st / 2):
        W((x, 0.008, zc), (x, LH, zc), st, TH)
    rails = [(0.008, 0.24), (low, low + 0.2), (LH - 0.14, LH)]
    for a, b in rails:
        W((st + 0.0003, (a + b) / 2, zc), (LW - st - 0.0003, (a + b) / 2, zc), b - a, TH)
    a, b = rails[0][1], rails[1][0]
    p0, p1 = sorted((X(st), X(LW - st)))
    W((LW / 2, a, zc), (LW / 2, b, zc), LW - 2 * st, 0.014, ink=0, dirt=0.12)
    beads(fr, wood, p0, a, p1, b, zc, TH - 0.002, kind, 0.015)
    for side in (-1, 1):  # raised panel
        ring_ = [(0.019, 0.0075), (0.06, 0.0135), (0.062, 0.0165)]
        P = np.array([(sx, sy, zc + side * z) for m_, z in ring_ for sx, sy in ((p0 + m_, a + m_), (p1 - m_, a + m_), (p1 - m_, b - m_), (p0 + m_, b - m_))])
        F = [(r * 4 + j, r * 4 + (j + 1) % 4, r * 4 + 4 + (j + 1) % 4, r * 4 + 4 + j) for r in range(2) for j in range(4)] + [(8, 9, 10, 11)]
        if side < 0:
            F = [q[::-1] for q in F]
        s_ = rng.random(2) * 1.2
        fr.put(wood, (P, F, [[(P[i][1] + s_[0], P[i][0] + s_[1]) for i in q] for q in F]), variant=kind, sheet=True, ink=0.0018)
    a, b = rails[1][1], rails[2][0]
    beads(fr, wood, p0, a, p1, b, zc, TH - 0.002, kind, 0.015)
    fr.put(glass, S.box((p0 - 0.004, a - 0.004, zc - 0.003), (p1 + 0.004, b + 0.004, zc + 0.003), 0, 1, (3, 5, 1)), ink=0)
    for k in range(1, bars_ + 1):
        y = a + (b - a) * k / (bars_ + 1)
        W((st, y, zc), (LW - st, y, zc), 0.026, 0.034, ink=0.003)
    return rails


# ---- exit door ----------------------------------------------------------------------------------------------------------------------
KF, LTH = 0.05, 0.045
LW, LH = (EXIT["z1"] - EXIT["z0"] - 2 * KF) / 2 - 0.004, EXIT["h"] - KF - 0.012
fr = Frame((HW, FL, EXIT["zc"]), (1, 0, 0))
w2, H = (EXIT["z1"] - EXIT["z0"]) / 2, EXIT["h"]
W = dict(kind=KUSEN, ink=0.006, dirt=0.06)
for s in (-1, 1):
    fr.wood(mesh("kusen"), (s * (w2 - KF / 2), 0.0, -T / 2), (s * (w2 - KF / 2), H, -T / 2), KF, T + 0.012, **W)
    fr.wood(mesh("kusen"), (s * (w2 - KF - 0.006), 0.006, -T / 2), (s * (w2 - KF - 0.006), H - KF, -T / 2), 0.012, 0.094, **{**W, "ink": 0.003})
fr.wood(mesh("kusen"), (-w2 + KF, H - KF / 2, -T / 2), (w2 - KF, H - KF / 2, -T / 2), KF, T + 0.012, **W)
fr.wood(mesh("kusen"), (-w2 + KF + 0.012, H - KF - 0.006, -T / 2), (w2 - KF - 0.012, H - KF - 0.006, -T / 2), 0.012, 0.094, **{**W, "ink": 0.003})
for z, o in ((0.002, 1), (-T - 0.002, -1)):  # architraves
    for s in (-1, 1):
        fr.wood(mesh("kusen"), (s * (w2 + 0.022), 0.0 if o > 0 else 0.0, z + o * 0.008), (s * (w2 + 0.022), H + 0.055, z + o * 0.008), 0.06, 0.018, **{**W, "ink": 0.004, "soft": 0.007})
    fr.wood(mesh("kusen"), (-w2 + 0.008, H + 0.022, z + o * 0.0075), (w2 - 0.008, H + 0.022, z + o * 0.0075), 0.06, 0.018, **{**W, "ink": 0.004, "soft": 0.007})

leaf(own, mesh("daun"), mesh("kaca-daun"), LW, LH, LTH, DOORW)
g = mesh("gagang")  # on the leaf, both ways it can open
own.put(g, S.box((0.022, 0.03, 0.0), (LW - 0.022, 0.215, 0.0016), 0.0004, 1, (3, 1, 1)), variant=STEEL, dirt=0.3, ink=0.0025)
own.put(g, S.box((0.022, 0.03, -LTH - 0.0016), (LW - 0.022, 0.215, -LTH), 0.0004, 1, (3, 1, 1)), variant=STEEL, dirt=0.3, ink=0.0025)
for x in (0.04, LW / 2, LW - 0.04):
    for y in (0.045, 0.2):
        for z, o in ((0.0016, 1), (-LTH - 0.0016, -1)):
            own.put(g, S.move(S.lathe([(0.0045, 0), (0.004, 0.0012), (0, 0.0016)], 8), (x, y, z), S.facing((0, 0, o))), variant=STEEL, ink=0.0008, sheet=True)


def pull(m, z, o, x=LW - 0.063, y0=0.95, y1=1.4):
    pts = S.bend([(x, y0, z), (x, y0, z + o * 0.06), (x, y1, z + o * 0.06), (x, y1, z)], 0.03, 6, 0.1)
    own.put(m, S.tube(pts, 0.0125, 14, up=(1, 0, 0)), variant=STEEL, dirt=0.1, ink=0.0032)
    for y in (y0, y1):
        own.put(m, S.move(S.lathe([(0, 0), (0.026, 0), (0.026, 0.004), (0.019, 0.007), (0.0125, 0.008), (0, 0.008)], 18), (x, y, z), S.facing((0, 0, o))), variant=STEEL, dirt=0.12, ink=0.0018)


pull(g, 0.0, 1)
pull(mesh("gagang-dalam"), -LTH, -1)
own.put(g, S.move(S.lathe([(0, 0), (0.021, 0), (0.021, 0.006), (0.016, 0.009), (0, 0.009)], 18), (LW - 0.063, 0.84, 0.0), S.facing(Z)), variant=BRASS, dirt=0.15, ink=0.0016)
own.put(g, S.box((LW - 0.0645, 0.833, 0.0085), (LW - 0.0615, 0.847, 0.0094)), variant=BLACK, ink=0)
# panic hardware on the inside (z < -LTH)
pk, zi = mesh("panik"), -LTH
HOUSE = [(-0.03, 0.0), (0.03, 0.0), (0.0305, 0.035), (0.024, 0.062), (0.012, 0.072), (-0.012, 0.072), (-0.024, 0.062), (-0.0305, 0.035)]
yb = 1.02
for x0, x1 in ((0.055, 0.16), (LW - 0.165, LW - 0.03)):  # end housings, rounded over
    n = 7
    V, F, UV = S.box((x0, yb - 0.05, -0.078), (x1, yb + 0.05, 0.0), 0.014, 4)
    own.put(pk, (V + [0, 0, zi], F, UV), variant=BLACK, dirt=0.1, ink=0.0035)
    own.put(pk, S.box((x0 + 0.008, yb - 0.026, zi - 0.0795), (x1 - 0.008, yb + 0.026, zi - 0.0775), 0.0008), variant=STEEL, dirt=0.1, ink=0.0014)
rail = [(-0.034, 0), (0.034, 0), (0.034, 0.03), (0.0315, 0.03), (0.0315, 0.0025), (-0.0315, 0.0025), (-0.0315, 0.03), (-0.034, 0.03)]
V, F, UV = S.sweep(rail, [(0.16, 0, 0), (LW / 2, 0, 0), (LW - 0.165, 0, 0)], (0, 0, -1))
own.put(pk, (V + [0, yb, zi], F, UV), variant=GREY, dirt=0.12, ink=0.0022)
V, F, UV = S.box((0.1615, yb - 0.0305, -0.066), (LW - 0.1665, yb + 0.0305, -0.022), 0.008, 3, (5, 1, 1))
own.put(mesh("palang"), (V + [0, 0, zi], F, UV), variant=STEEL, dirt=0.06, ink=0.0032)
for i in range(3):  # grip lines pressed into the bar
    own.put(mesh("palang"), S.box((0.19, yb - 0.0155 + i * 0.014, zi - 0.0672), (LW - 0.195, yb - 0.0125 + i * 0.014, zi - 0.0655), 0.0006), variant=GREY, ink=0.0008)
xr = LW - 0.0975  # surface rods to the latches at head and foot
for ya, yb_ in ((yb + 0.05, LH - 0.1), (0.13, yb - 0.05)):
    bar(own, pk, (xr, ya, zi - 0.026), (xr, yb_, zi - 0.026), 0.0068, 10, variant=STEEL, dirt=0.15, ink=0.0022)
for y0, y1 in ((LH - 0.115, LH - 0.006), (0.02, 0.135)):
    own.put(pk, S.box((xr - 0.03, y0, zi - 0.045), (xr + 0.03, y1, zi), 0.007, 3), variant=BLACK, dirt=0.12, ink=0.003)
bar(own, pk, (xr, LH - 0.03, zi - 0.024), (xr, LH + 0.008, zi - 0.024), 0.008, 10, variant=STEEL, ink=0.0016)
for y in (0.55, 1.6):
    own.put(pk, S.box((xr - 0.02, y - 0.013, zi - 0.036), (xr + 0.02, y + 0.013, zi), 0.003, 2), variant=BLACK, ink=0.002)

# ---- front entrance: panelled pair under a fixed light -------------------------------------------------------------------------------
gx, gh, gt = GATE["x"], GATE["h"], GATE["top"] - FL
fr = Frame((0, FL, T), (0, 0, 1))
kf, gf, bf = mesh("kusen-depan"), mesh("kaca-depan"), mesh("benda-depan")
W = dict(kind=KUSEN, ink=0.006, dirt=0.06)
f, zm, d = 0.07, -0.09, 0.14
for s in (-1, 1):
    fr.wood(kf, (s * (gx - f / 2), 0.006, zm), (s * (gx - f / 2), gt, zm), f, d, **W)
fr.wood(kf, (-gx + f, gt - f / 2, zm), (gx - f, gt - f / 2, zm), f, d, **W)
fr.wood(kf, (-gx + f, gh + 0.035, zm), (gx - f, gh + 0.035, zm), 0.07, d, **W)
glw = gx - f - 0.003
for s in (-1, 1):
    leaf(fr, kf, gf, glw, gh - 0.004, 0.045, GATEW, x0=-s * (gx - f - 0.0015), flip=s, zf=-0.045)
    x = -s * 0.075
    pts = S.bend([(x, 0.85, -0.045), (x, 0.85, 0.02), (x, 1.45, 0.02), (x, 1.45, -0.045)], 0.03, 6, 0.1)
    fr.put(bf, S.tube(pts, 0.014, 14, up=(1, 0, 0)), variant=BRASS, dirt=0.12, ink=0.0032)
    for y in (0.85, 1.45):
        fr.put(bf, S.move(S.lathe([(0, 0), (0.028, 0), (0.028, 0.004), (0.02, 0.008), (0, 0.008)], 18), (x, y, -0.045), S.facing(Z)), variant=BRASS, dirt=0.15, ink=0.0018)
    fr.put(bf, S.box((min(-s * 0.02, -s * (glw - 0.02)), 0.03, -0.045), (max(-s * 0.02, -s * (glw - 0.02)), 0.215, -0.0434), 0.0004, 1, (3, 1, 1)), variant=BRASS, dirt=0.3, ink=0.0025)
    for y in (0.3, 1.2, 2.1):
        hinge(fr, bf, -s * (gx - f), y, -0.039)
beads(fr, kf, -gx + f, gh + 0.07, gx - f, gt - f, zm + 0.03, 0.04, KUSEN)
for k in range(1, 6):
    x = -gx + f + (2 * gx - 2 * f) * k / 6
    fr.wood(kf, (x, gh + 0.07, zm + 0.03), (x, gt - f, zm + 0.03), 0.026, 0.03, **{**W, "ink": 0.003})
fr.put(gf, S.box((-gx + f - 0.004, gh + 0.066, zm + 0.028), (gx - f + 0.004, gt - f + 0.004, zm + 0.032), 0, 1, (5, 2, 1)), ink=0)
# moulded plaster surround
rim = [(0, 0.0), (0.03, 0), (0.036, 0.006), (0.036, 0.05), (0.046, 0.06), (0.046, 0.1), (0.036, 0.11), (0, 0.11)]
for s in (-1, 1):
    fr.put(bf, S.box((min(s * gx, s * (gx + 0.11)), 0, 0), (max(s * gx, s * (gx + 0.11)), gt + 0.0, 0.036), 0.007, 2, (1, 9, 1)), variant=WHITE, dirt=0.15, ink=0.005)
    fr.put(bf, S.box((min(s * (gx + 0.03), s * (gx + 0.08)), 0.18, 0.03), (max(s * (gx + 0.03), s * (gx + 0.08)), gt - 0.02, 0.046), 0.006, 2, (1, 9, 1)), variant=WHITE, dirt=0.12, ink=0.003)
fr.put(bf, S.box((-gx - 0.11, gt, 0), (gx + 0.11, gt + 0.11, 0.036), 0.007, 2, (8, 1, 1)), variant=WHITE, dirt=0.15, ink=0.005)
fr.put(bf, S.box((-gx - 0.15, gt + 0.11, 0), (gx + 0.15, gt + 0.16, 0.075), 0.012, 3, (8, 1, 1)), variant=WHITE, dirt=0.2, ink=0.005)


# ---- letters: brass-gold sheet, standing off the wall on pins ---------------------------------------------------------------------------
def letters(m, fr, body, size, wide, y, depth, font="NimbusRoman-Bold.otf"):
    V, F, UV = writing(body, size, depth, FONT + font, 0.004, 1.06, steps=5)
    x0, x1 = V[:, 0].min(), V[:, 0].max()
    V[:, 0] = (V[:, 0] - (x0 + x1) / 2) * wide / (x1 - x0)
    fr.put(m, (V + [0, y, 0.034], F, UV), variant=GOLD, dirt=0.08, ink=0.0045, sheet=True)


letters(bf, Frame((0, 0, T), (0, 0, 1)), "GEDUNG SERBAGUNA", 0.62, 5.7, 5.66, 0.045)
letters(mesh("benda-luar"), Frame((HW, 0, -2.45), (1, 0, 0)), "GEDUNG SERBAGUNA", 0.38, 3.15, FL + 3.24, 0.035)


# ---- lamps, sign, extinguisher ------------------------------------------------------------------------------------------------------------
def lantern(m, fr, x, y):
    P = lambda *q: (x + q[0], y + q[1], q[2])
    fr.put(m, S.box(P(-0.045, -0.09, 0), P(0.045, 0.09, 0.014), 0.005, 2), variant=IRON, dirt=0.15, ink=0.003)
    fr.put(m, S.tube(S.bend([P(0, 0.05, 0.01), P(0, 0.12, 0.05), P(0, 0.15, 0.13), P(0, 0.11, 0.13)], 0.04, 6), 0.008, 10, up=(1, 0, 0)), variant=IRON, dirt=0.1, ink=0.0025)
    fr.put(m, S.move(S.lathe([(0, 0.112), (0.012, 0.11), (0.02, 0.09), (0.075, 0.05), (0.078, 0.04), (0.0, 0.04)], 6), P(0, 0, 0.13)), variant=IRON, dirt=0.12, ink=0.0028)
    fr.put(m, S.move(S.lathe([(0, -0.13), (0.034, -0.128), (0.036, -0.118), (0.058, 0.04), (0, 0.04)], 6), P(0, 0, 0.13)), variant=GLOW, dirt=0.03, ink=0.002)
    for k in range(6):
        a = k * math.tau / 6
        fr.put(m, S.tube([P(0.036 * math.cos(a), -0.122, 0.13 + 0.036 * math.sin(a)), P(0.0585 * math.cos(a), 0.042, 0.13 + 0.0585 * math.sin(a))], 0.0032, 6), variant=IRON, ink=0.0016)
    fr.put(m, S.move(S.lathe([(0, -0.155), (0.012, -0.15), (0.014, -0.14), (0.038, -0.132), (0.04, -0.122), (0, -0.12)], 6), P(0, 0, 0.13)), variant=IRON, ink=0.002)


for s in (-1, 1):
    lantern(bf, Frame((0, 0, T), (0, 0, 1)), s * 1.48, FL + 1.95)
    lantern(mesh("benda-luar"), Frame((HW, 0, EXIT["zc"]), (1, 0, 0)), s * 1.07, FL + 1.95)


def disc_lamp(m, x, y, z, r=0.16):
    m.add(S.move(S.lathe([(0, -0.055), (r * 0.6, -0.052), (r * 0.88, -0.04), (r * 0.93, -0.022), (0, -0.022)], 28), (x, y, z)), variant=GLOW, ink=0.002)
    m.add(S.move(S.lathe([(0, -0.03), (r * 0.93, -0.03), (r, -0.026), (r, 0.0), (0, 0.0)], 28), (x, y, z)), variant=WHITE, dirt=0.1, ink=0.003)


disc_lamp(mesh("benda-luar"), HW + 0.7, FL + 2.75, EXIT["zc"])
disc_lamp(bf, 0.0, PORCH["beam0"] + 0.05, 1.3, 0.2)

fr = Frame((XI, FL + H, EXIT["zc"]), (-1, 0, 0))
sg = mesh("tanda")
fr.put(sg, S.box((-0.33, 0.19, 0.0), (0.33, 0.47, 0.07), 0.012, 3), variant=WHITE, dirt=0.06, ink=0.004)
fr.put(sg, S.box((-0.31, 0.21, 0.066), (0.31, 0.45, 0.0735), 0.004, 2), variant=GREEN, ink=0.0022)
V, F, UV = writing("KELUAR", 0.125, 0.002, FONT + "NimbusSans-Bold.otf", 0, 1.05, steps=4)
fr.put(sg, (V + [0.07, 0.288, 0.0735], F, UV), variant=GLOW, ink=0, sheet=True)
for poly in ([(-0.235, 0.255), (-0.18, 0.32), (-0.215, 0.32), (-0.215, 0.405), (-0.255, 0.405), (-0.255, 0.32), (-0.29, 0.32)],):
    fr.put(sg, S.prism(poly, 0.0735, 0.0755), variant=GLOW, ink=0)

fr = Frame((XI, FL, EXIT["z0"] - 0.42), (-1, 0, 0))  # APAR beside the exit
ap = mesh("benda-luar")
fr.put(ap, S.move(S.lathe([(0, 0), (0.07, 0.0), (0.0775, 0.008), (0.0775, 0.36), (0.07, 0.4), (0.045, 0.43), (0.024, 0.445), (0.022, 0.47), (0, 0.47)], 24), (0, 0.68, 0.1)), variant=RED, dirt=0.08, ink=0.0045)
fr.put(ap, S.move(S.lathe([(0.0782, 0.12), (0.0785, 0.121), (0.0785, 0.29), (0.0782, 0.291)], 24), (0, 0.68, 0.1)), variant=WHITE, ink=0.0, sheet=True)
fr.put(ap, S.box((-0.022, 1.145, 0.075), (0.022, 1.185, 0.13), 0.006, 2), variant=BRASS, ink=0.002)
for dy, a in ((0.0, 0.16), (0.03, -0.1)):
    fr.put(ap, S.tube(S.bend([(0, 1.18 + dy, 0.09), (0, 1.195 + dy, 0.13), (0, 1.195 + dy - a * 0.2, 0.21)], 0.01), 0.0075, 8, up=(1, 0, 0)), variant=BLACK, ink=0.002)
fr.put(ap, S.tube(S.bend([(0.02, 1.165, 0.1), (0.1, 1.17, 0.1), (0.125, 1.08, 0.11), (0.105, 0.86, 0.12), (0.095, 0.74, 0.12)], 0.05, 6, 0.05), 0.0105, 10, up=(0, 0, 1)), variant=BLACK, dirt=0.05, ink=0.0025)
fr.put(ap, S.move(S.lathe([(0, 0), (0.017, 0), (0.011, 0.09), (0, 0.09)], 12), (0.094, 0.66, 0.12)), variant=BLACK, ink=0.002)
for y in (0.78, 1.0):
    t = np.linspace(-0.4, math.pi + 0.4, 15)
    fr.put(ap, S.sweep([(-0.0012, -0.012), (0.0012, -0.012), (0.0012, 0.012), (-0.0012, 0.012)], [(-0.079 * math.cos(a), y, 0.1 + 0.079 * math.sin(a)) for a in t], (0, 1, 0)), variant=STEEL, ink=0.0014)
fr.put(ap, S.box((-0.05, 0.72, 0), (0.05, 1.1, 0.014), 0.002), variant=STEEL, dirt=0.1, ink=0.002)
fr.put(ap, S.box((-0.13, 1.48, 0), (0.13, 1.74, 0.006), 0.002), variant=RED, ink=0.003)
V, F, UV = writing("APAR", 0.085, 0.0015, FONT + "NimbusSans-Bold.otf", 0, 1.0, steps=3)
fr.put(ap, (V + [0, 1.585, 0.006], F, UV), variant=WHITE, ink=0, sheet=True)

# ---- AC condensers and meter on the back half of the walls -------------------------------------------------------------------------------------
def condenser(fr):
    m = ap
    w, h, dp = 0.42, 0.29, 0.29
    fr.put(m, S.box((-w, -h, 0.09), (w, h, 0.09 + dp), 0.014, 3), variant=WHITE, dirt=0.25, ink=0.005)
    c, z = (-0.12, 0.0), 0.09 + dp
    fr.put(m, S.move(S.lathe([(0, 0.0005), (0.235, 0.0005), (0.235, 0.002), (0, 0.002)], 32), (*c, z), S.facing(Z)), variant=DARK, ink=0)
    for k in range(9):
        r = 0.03 + k * 0.0255
        t = np.linspace(0, math.tau, 33)
        fr.put(m, S.sweep(S.circle(0.0024, 5), np.stack([c[0] + r * np.cos(t), c[1] + r * np.sin(t), np.full(33, z + 0.014)], 1), (0, 0, 1)), variant=GREY, dirt=0.15, ink=0.001)
    for k in range(6):
        a = k * math.tau / 6
        bar(fr, m, (c[0] + 0.02 * math.cos(a), c[1] + 0.02 * math.sin(a), z + 0.014), (c[0] + 0.24 * math.cos(a), c[1] + 0.24 * math.sin(a), z + 0.008), 0.0028, 6, variant=GREY, ink=0.001)
    fr.put(m, S.move(S.lathe([(0, 0), (0.03, 0), (0.028, 0.008), (0, 0.01)], 16), (*c, z + 0.012), S.facing(Z)), variant=GREY, ink=0.0014)
    for k in range(7):
        fr.put(m, S.box((0.19, 0.14 - k * 0.022, z - 0.002), (0.36, 0.148 - k * 0.022, z + 0.004), 0.001), variant=GREY, ink=0.001)
    for s in (-1, 1):  # brackets
        q = S.bend([(s * 0.28, -h - 0.35, 0.02), (s * 0.28, -h - 0.02, 0.02), (s * 0.28, -h - 0.02, 0.4)], 0.004)
        fr.put(m, S.sweep([(-0.02, -0.004), (0.02, -0.004), (0.02, 0.004), (-0.02, 0.004)], q, (0, 0, 1) if False else (0, 1, 1)), variant=IRON, dirt=0.3, ink=0.0025)
        bar(fr, m, (s * 0.28, -h - 0.3, 0.02), (s * 0.28, -h - 0.03, 0.34), 0.008, 8, variant=IRON, dirt=0.3, ink=0.002)
    run = S.bend([(w - 0.01, -0.16, 0.2), (w + 0.07, -0.16, 0.2), (w + 0.1, -0.05, 0.05), (w + 0.1, h + 0.5, 0.035), (w + 0.1, h + 0.55, -0.02)], 0.05, 6, 0.08)
    fr.put(m, S.tube(run, 0.022, 10, up=(0, 0, 1), wave=1 + 0.06 * np.sin(np.arange(len(run)) * 1.9)), variant=WHITE, dirt=0.25, ink=0.003)


condenser(Frame((-HW, 2.0, -12.45), (-1, 0, 0)))
condenser(Frame((-HW, 2.9, -12.45), (-1, 0, 0)))
condenser(Frame((HW, 2.2, -10.75), (1, 0, 0)) if False else Frame((-3.6, 2.2, -LEN), (0, 0, -1)))
m = Frame((HW, 1.5, -5.35), (1, 0, 0))
m.put(ap, S.box((-0.17, 0, 0.0), (0.17, 0.46, 0.06), 0.012, 3), variant=GREY, dirt=0.18, ink=0.005)
m.put(ap, S.box((-0.15, 0.018, 0.055), (0.15, 0.44, 0.12), 0.016, 3), variant=WHITE, dirt=0.12, ink=0.004)
m.put(ap, S.box((-0.12, 0.24, 0.116), (0.12, 0.41, 0.1315), 0.006, 2), variant=DARK, ink=0.003)
for i in range(4):
    for j in range(3):
        m.put(ap, S.box((-0.055 + j * 0.038, 0.06 + i * 0.03, 0.118), (-0.021 + j * 0.038, 0.084 + i * 0.03, 0.1245), 0.002, 2), variant=GREY, ink=0.001)
m.put(ap, S.tube(S.bend([(0, 0.45, 0.03), (0, 0.6, 0.026), (0, 3.2, 0.024), (0, 3.25, -0.02)], 0.02, 5, 0.3), 0.012, 10, up=(0, 0, 1)), variant=GREY, dirt=0.15, ink=0.003)

near, nearF = S.Mesh("near"), S.Mesh("nearF")
for s in (-1, 1):
    near.add(S.box((min(s * XI, s * HW), 0, -LEN), (max(s * XI, s * HW), FL + 0.9, 0)))
nearF.add(S.box((-HW, 3.2, T), (HW, 3.3, 2.6)))
obs = {}
for k, mm in M.items():
    if "kaca" in k:
        obs[k] = mm.build(air=np.ones(mm.count))
    elif k in ("palang", "tanda", "gagang-dalam"):
        obs[k] = mm.build(air=np.ones(mm.count), sharp=45)
    elif k.startswith("jendela"):
        obs[k] = mm.build([mesh("kusen-depan" if "depan" in k else "kusen")], reach=0.05, rays=12)
    elif k.startswith("kusen") or k == "daun":
        obs[k] = mm.build([mesh("benda-depan" if "depan" in k else "benda-luar")] if k != "daun" else [], reach=0.08, rays=12)
    else:
        obs[k] = mm.build(reach=0.06, rays=10, sharp=42)
w_, c_ = ("kayu", (1.2, 0.3), (0.42, 0.28, 0.2), 0.5), ("cat", (1.2, 1.2), (0.7, 0.7, 0.7), 0.5)
finish(OUT, obs, {k: w_ if k.startswith(("kusen", "jendela")) or k == "daun" else c_ for k in obs}, BLEND)
