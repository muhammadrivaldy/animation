"""Main house, 3 of 5: kusen, casement windows, louvres, glass, teralis, the panel door, AC unit, kWh meter and MCB.
Run: blender -b --factory-startup -P rumah_luar.py -- <files dir> <out.blend>"""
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
rng = np.random.default_rng(41)
# palette positions: woods n/8 (+ .5 = end grain); things in rumah.THING
KUSEN, DOOR_W = 0.25, 0.3125
WHITE, GREY, BLACK, IRON, STEEL, BRASS, GREEN, DARK, RUBBER = (THING[n] for n in "white grey black iron steel brass display dark rubber".split())
kusen, glass, things = S.Mesh("kusen"), S.Mesh("kaca"), S.Mesh("benda-luar")
leaf, fit, tuas = S.Mesh("daun-pintu"), S.Mesh("kunci-pintu"), S.Mesh("tuas")


def window(fr, w, h, y, bars):
    f, zo, zi = 0.055, -0.015, -0.115
    H, a, b, top = h + BOV, -w / 2, w / 2, y + h
    zm, d = (zo + zi) / 2, zo - zi
    W = dict(kind=KUSEN, ink=0.006, dirt=0.05)
    # posts run through, heads and sills are tenoned between them
    for x in (a + f / 2, b - f / 2):
        fr.wood(kusen, (x, y, zm), (x, y + H, zm), f, d, **W)
    for yy, t in ((y + 0.022, 0.044), (top + 0.01, 0.05), (y + H - f / 2, f)):
        fr.wood(kusen, (a + f + 0.0004, yy, zm), (b - f - 0.0004, yy, zm), t, d, **W)
    # rebate stop the sashes close against
    for x in (a + f + 0.005, b - f - 0.005):
        fr.wood(kusen, (x, y + 0.044, -0.088), (x, top - 0.015, -0.088), 0.01, 0.018, **{**W, "ink": 0.002})
    y0, y1, s, zs, th = y + 0.0465, top - 0.0175, 0.05, -0.0565, 0.036
    for lo, hi, hinge in ((a + f + 0.0018, -0.0012, -1), (0.0012, b - f - 0.0018, 1)):
        for x in (lo + s / 2, hi - s / 2):
            fr.wood(kusen, (x, y0, zs), (x, y1, zs), s, th, **{**W, "ink": 0.004})
        for yy, t in ((y0 + 0.034, 0.068), (y1 - s / 2, s)):
            fr.wood(kusen, (lo + s + 0.0003, yy, zs), (hi - s - 0.0003, yy, zs), t, th, **{**W, "ink": 0.004})
        gx, gy = (lo + s, hi - s), (y0 + 0.068, y1 - s)
        # glazing beads, mitred, outside
        for p, q, away in (((gx[0], gy[0]), (gx[1], gy[0]), (0, 1)), ((gx[1], gy[1]), (gx[0], gy[1]), (0, -1)), ((gx[0], gy[1]), (gx[0], gy[0]), (1, 0)), ((gx[1], gy[0]), (gx[1], gy[1]), (-1, 0))):
            t = 0.009
            o = np.array([*away, 0]) * t / 2
            fr.wood(kusen, np.array([*p, zs + 0.0105]) + o, np.array([*q, zs + 0.0105]) + o, t, 0.012, **{**W, "ink": 0.0012, "soft": 0.004})
        fr.put(glass, S.box((gx[0] - 0.004, gy[0] - 0.004, zs - 0.002), (gx[1] + 0.004, gy[1] + 0.004, zs + 0.002), 0, 1, (3, 4, 1)), ink=0)
        # brass butt hinges outside, stay and latch inside
        hx = lo if hinge < 0 else hi
        for yy in (y0 + 0.16, y1 - 0.16):
            fr.put(things, S.tube([(hx, yy - 0.035, zo - 0.004), (hx, yy + 0.035, zo - 0.004)], 0.0045, 8), variant=BRASS, dirt=0.2, ink=0.0014)
            fr.put(things, S.box((hx - 0.016, yy - 0.033, zo - 0.024), (hx + 0.016, yy + 0.033, zo - 0.0055), 0.0008), variant=BRASS, dirt=0.25, ink=0.001)
        mx = hi - s / 2 if hinge < 0 else lo + s / 2
        fr.put(things, S.box((mx - 0.012, y + h * 0.5 - 0.035, zs - th / 2 - 0.003), (mx + 0.012, y + h * 0.5 + 0.035, zs - th / 2), 0.001), variant=STEEL, ink=0.0014)
        fr.put(things, S.tube(S.bend([(mx, y + h * 0.5, zs - th / 2), (mx, y + h * 0.5, zs - th / 2 - 0.03), (mx, y + h * 0.5 - 0.085, zs - th / 2 - 0.034)], 0.012), 0.0048, 8), variant=STEEL, ink=0.0014)
        fr.put(things, S.tube([(lo + 0.1, y0 + 0.012, zs - th / 2 - 0.005), (hi - 0.12, y0 + 0.012, zs - th / 2 - 0.005)], 0.0035, 6), variant=STEEL, ink=0.001)
    # louvres, let into the posts
    lo, hi = top + 0.035, y + H - f
    n = int((hi - lo) / 0.032)
    for i in range(n):
        yy = lo + (i + 0.5) * (hi - lo) / n
        fr.wood(kusen, (a + f - 0.003, yy, zm), (b - f + 0.003, yy, zm), 0.008, 0.066, kind=KUSEN, up=(0, -0.72, 0.69), ink=0.0022, dirt=0.18)
    if bars:  # square bars through two flats, each second one with a forged knot; a ring frieze on top
        zb = -0.006
        k = max(3, round((w - 2 * f) / 0.115))
        xs = [a + f + (w - 2 * f) * (i + 0.5) / k for i in range(k)]
        flat = (y + 0.044 + 0.12, top - 0.015 - 0.2, top - 0.015 - 0.06)
        for yy in flat:
            fr.put(things, S.box((a + f - 0.004, yy - 0.0095, zb - 0.003), (b - f + 0.004, yy + 0.0095, zb + 0.003), 0.0008, 1, (6, 1, 1)), variant=IRON, dirt=0.12, ink=0.003)
        for i, x in enumerate(xs):
            fr.put(things, S.box((x - 0.006, y + 0.044, zb - 0.006), (x + 0.006, flat[1], zb + 0.006), 0.0012), variant=IRON, dirt=0.1, ink=0.003)
            m = (flat[0] + flat[1]) / 2 + (0.09 if i % 2 else -0.09)
            fr.put(things, S.lathe([(0, m - 0.026), (0.0095, m - 0.024), (0.0095, m - 0.017), (0.015, m - 0.008), (0.015, m + 0.008), (0.0095, m + 0.017), (0.0095, m + 0.024), (0, m + 0.026)], 10), variant=IRON, dirt=0.1, ink=0.0022) if False else fr.put(things, S.move(S.lathe([(0, -0.026), (0.0095, -0.024), (0.0095, -0.017), (0.015, -0.008), (0.015, 0.008), (0.0095, 0.017), (0.0095, 0.024), (0, 0.026)], 10), (x, m, zb)), variant=IRON, dirt=0.1, ink=0.0022)
        for x0, x1 in zip(xs, xs[1:]):
            r = 0.058
            c_ = np.array([(x0 + x1) / 2, (flat[1] + flat[2]) / 2, zb])
            t = np.linspace(0, math.tau, 25)
            fr.put(things, S.sweep([(-0.003, -0.005), (0.003, -0.005), (0.003, 0.005), (-0.003, 0.005)], np.stack([c_[0] + r * np.cos(t), c_[1] + r * np.sin(t), np.full(25, zb)], 1), (0, 0, 1)), variant=IRON, dirt=0.1, ink=0.0022)
        for x in (a + f, b - f):
            for yy in flat[::2]:
                fr.put(things, S.box((x - 0.018, yy - 0.014, zb - 0.0085), (x + 0.018, yy + 0.014, zb - 0.0032), 0.0008), variant=IRON, ink=0.0018)


window(Frame((X1, 0, (WIN_R["z0"] + WIN_R["z1"]) / 2), (1, 0, 0)), WIN_R["z1"] - WIN_R["z0"], WIN_R["y1"] - WIN_R["y0"], WIN_R["y0"], True)
window(Frame(((WIN_B["x0"] + WIN_B["x1"]) / 2, 0, Z0), (0, 0, -1)), WIN_B["x1"] - WIN_B["x0"], WIN_B["y1"] - WIN_B["y0"], WIN_B["y0"], False)

# ---- door ---------------------------------------------------------------------------------------------------------------------
dw, H, f = DOOR["z1"] - DOOR["z0"], DOOR["y1"] - FL, 0.055
fr = Frame((X1, FL, (DOOR["z0"] + DOOR["z1"]) / 2), (1, 0, 0))
W = dict(kind=KUSEN, ink=0.006, dirt=0.05)
for x in (-dw / 2 + f / 2, dw / 2 - f / 2):
    fr.wood(kusen, (x, 0.0, -0.0685), (x, H, -0.0685), f, 0.113, **W)
    s = 1 if x < 0 else -1
    fr.wood(kusen, (x + s * (f / 2 + 0.006), 0, -0.088), (x + s * (f / 2 + 0.006), H - f, -0.088), 0.012, 0.074, **{**W, "ink": 0.003})
fr.wood(kusen, (-dw / 2 + f, H - f / 2, -0.0685), (dw / 2 - f, H - f / 2, -0.0685), f, 0.113, **W)
fr.wood(kusen, (-dw / 2 + f, H - f - 0.006, -0.088), (dw / 2 - f, H - f - 0.006, -0.088), 0.012, 0.074, **{**W, "ink": 0.003})

# leaf: hinge edge x = 0, outside = +z; stiles, three rails, a muntin and four raised panels, both faces
LW, LH, TH = dw - 2 * f - 0.004, H - f - 0.004, 0.036
own = Frame((0, 0, 0), (0, 0, 1))
D = dict(kind=DOOR_W, ink=0.006)
st, mid, zc = 0.112, 0.09, -TH / 2
for x in (st / 2, LW - st / 2):
    own.wood(leaf, (x, 0.007, zc), (x, LH, zc), st, TH, **D)
rails = [(0.007, 0.2), (0.88, 1.06), (LH - 0.125, LH)]
for a, b in rails:
    own.wood(leaf, (st + 0.0003, (a + b) / 2, zc), (LW - st - 0.0003, (a + b) / 2, zc), b - a, TH, **D)
fields = [(rails[0][1], rails[1][0]), (rails[1][1], rails[2][0])]
pw = (LW - 2 * st - mid) / 2
for a, b in fields:
    own.wood(leaf, (LW / 2, a, zc), (LW / 2, b, zc), mid, TH, **D)
    for cx in (st + pw / 2, LW - st - pw / 2):
        x0, x1 = cx - pw / 2, cx + pw / 2
        own.wood(leaf, (cx, a, zc), (cx, b, zc), pw, 0.012, kind=DOOR_W, ink=0, dirt=0.12)
        for side in (-1, 1):
            zf = zc + side * TH / 2
            # ovolo moulding round the field
            for p, q, away in (((x0, a), (x1, a), (0, 1)), ((x1, b), (x0, b), (0, -1)), ((x0, b), (x0, a), (1, 0)), ((x1, a), (x1, b), (-1, 0))):
                o = np.array([*away, 0]) * 0.0065
                own.wood(leaf, np.array([*p, zf - side * 0.0062]) + o, np.array([*q, zf - side * 0.0062]) + o, 0.013, 0.012, kind=DOOR_W, ink=0.0016, soft=0.0055)
            # raised panel: a sloping border up to a flat middle
            rings = [(0.016, 0.0065), (0.05, 0.0125), (0.052, 0.0145)]
            P = np.array([(sx, sy, zc + side * z) for m_, z in rings for sx, sy in ((x0 + m_, a + m_), (x1 - m_, a + m_), (x1 - m_, b - m_), (x0 + m_, b - m_))])
            F = [(r * 4 + j, r * 4 + (j + 1) % 4, r * 4 + 4 + (j + 1) % 4, r * 4 + 4 + j) for r in range(2) for j in range(4)] + [(8, 9, 10, 11)]
            if side < 0:
                F = [q[::-1] for q in F]
            s_ = rng.random(2) * 1.2
            leaf.add((P, F, [[(P[i][1] + s_[0], P[i][0] + s_[1]) for i in q] for q in F]), variant=DOOR_W, sheet=True, ink=0.0016)
for side in (-1, 1):
    hx, hy, zf = LW - 0.06, 1.0, zc + side * TH / 2
    z = lambda d: zf + side * d
    lo, hi = sorted((z(0), z(0.007)))
    fit.add(S.box((hx - 0.021, hy - 0.115, lo), (hx + 0.021, hy + 0.105, hi), 0.0045, 3), variant=STEEL, dirt=0.08, ink=0.0028)
    fit.add(S.move(S.lathe([(0, 0.006), (0.0155, 0.006), (0.0155, 0.014), (0.0105, 0.018), (0.0105, 0.034), (0, 0.034)], 16), (hx, hy + 0.05, zf), S.facing((0, 0, side))), variant=STEEL, ink=0.002)
    fit.add(S.tube(S.bend([(hx, hy + 0.05, z(0.028)), (hx, hy + 0.05, z(0.05)), (hx - 0.06, hy + 0.052, z(0.052)), (hx - 0.125, hy + 0.047, z(0.046))], 0.016, 6), 0.0092, 12), variant=STEEL, dirt=0.05, ink=0.0028)
    fit.add(S.move(S.lathe([(0, 0.007), (0.0085, 0.007), (0.0085, 0.0095), (0, 0.0095)], 14), (hx, hy - 0.045, zf), S.facing((0, 0, side))), variant=BRASS, ink=0.0014)
    fit.add(S.box((hx - 0.0014, hy - 0.052, min(z(0.0094), z(0.0099))), (hx + 0.0014, hy - 0.038, max(z(0.0094), z(0.0099)))), variant=RUBBER, ink=0)
    for yy in (hy - 0.1, hy + 0.09):
        fit.add([S.move(S.lathe([(0, 0.0068), (0.004, 0.0068), (0.0034, 0.0084), (0, 0.0088)], 10), (hx, yy, zf), S.facing((0, 0, side)))], variant=STEEL, dirt=0.3, ink=0.001)
for yy in (0.22, 1.02, LH - 0.2):
    fit.add(S.tube([(-0.002, yy - 0.05, 0.005), (-0.002, yy + 0.05, 0.005)], 0.0062, 10), variant=BRASS, dirt=0.25, ink=0.002)
    fit.add(S.box((-0.003, yy - 0.048, -0.02), (0.022, yy + 0.048, 0.0016), 0.0008), variant=BRASS, dirt=0.25, ink=0.0014)

# ---- AC outdoor unit: 78 x 55 x 28 cm on angle brackets ----------------------------------------------------------------------------
ac = Frame((X1 + 0.08, 0.6, -5.35), (1, 0, 0))
P_ = dict(dirt=0.14, ink=0.006, variant=WHITE)
cx, cy_, R_, front = -0.09, 0.285, 0.205, 0.28
# casing: body behind, front panel with a round opening in it
ac.put(things, S.box((-0.39, 0.012, 0.0), (0.39, 0.55, front - 0.016), 0.012, 3), **P_)
rings = 40
ang = np.linspace(0, math.tau, rings, endpoint=False) + math.pi / rings
for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)):  # a point exactly on every corner keeps the panel flat
    t = math.atan2(sy * 0.255, sx * (0.245 if sx > 0 else 0.288)) % math.tau
    ang[np.argmin(np.abs(ang - t))] = t
sq = []
for t in ang:  # rectangle point in the same direction
    d = np.array([math.cos(t), math.sin(t)])
    k = min((0.245 if d[0] > 0 else 0.288) / abs(d[0]) if abs(d[0]) > 1e-9 else 9, 0.255 / abs(d[1]) if abs(d[1]) > 1e-9 else 9)
    sq.append(d * k)
sq = np.array(sq)
circ = np.stack([np.cos(ang), np.sin(ang)], 1)
loops = [(sq, front - 0.016), (sq, front - 0.004), (sq * 0.985, front), (circ * (R_ + 0.014), front), (circ * (R_ + 0.004), front + 0.005), (circ * R_, front + 0.004), (circ * (R_ - 0.004), front - 0.014), (circ * 0.001, front - 0.0145)]
V = np.array([(cx + p[0], cy_ + p[1], z) for l, z in loops for p in l])
F = [(g * rings + j, g * rings + (j + 1) % rings, (g + 1) * rings + (j + 1) % rings, (g + 1) * rings + j) for g in range(len(loops) - 1) for j in range(rings)]
ac.put(things, (V[: 6 * rings], F[: 5 * rings], S.unwrap(V, F[: 5 * rings])), sheet=True, **P_)
ac.put(things, (V[5 * rings :], [tuple(i - 5 * rings for i in q) for q in F[5 * rings :]], S.unwrap(V, F[5 * rings :])), sheet=True, variant=RUBBER, ink=0)
ac.put(things, S.box((0.157, 0.03, front - 0.016), (0.39, 0.54, front - 0.001), 0.006, 2), **P_)
for i in range(3):  # fan blades
    t0 = i * math.tau / 3
    pts = []
    for r, a0, a1, lift in ((0.035, 0, 0.7, 0.4), (0.09, 0.02, 0.98, 1.0), (0.15, 0.12, 1.2, 1.25), (0.19, 0.32, 1.3, 1.2)):
        for k in np.linspace(0, 1, 6):
            t = t0 + a0 + (a1 - a0) * k
            pts.append((cx + r * math.cos(t), cy_ + r * math.sin(t), front - 0.0135 + 0.011 * k * lift))
    pts = np.array(pts)
    F = [(g * 6 + j, g * 6 + 6 + j, g * 6 + 7 + j, g * 6 + 1 + j) for g in range(3) for j in range(5)]
    ac.put(things, (pts, F, S.unwrap(pts, F)), sheet=True, variant=GREY, dirt=0.2, ink=0)
hub = lambda z0, z1, r: S.move(S.lathe([(0, z0), (r, z0), (r, z1 - 0.004), (r * 0.8, z1), (0, z1)], 20), (cx, cy_, 0), S.facing((0, 0, 1)))
ac.put(things, hub(front - 0.014, front + 0.0, 0.034), variant=GREY, ink=0.0015)
for r in np.linspace(0.05, R_ - 0.012, 8):  # wire guard
    t = np.linspace(0, math.tau, 41)
    ac.put(things, S.sweep(S.circle(0.0017, 5), np.stack([cx + r * np.cos(t), cy_ + r * np.sin(t), np.full(41, front + 0.009)], 1), (0, 0, 1)), variant=GREY, ink=0.0008)
for k in range(8):
    t = k * math.tau / 8 + 0.2
    ac.put(things, S.tube([(cx + 0.03 * math.cos(t), cy_ + 0.03 * math.sin(t), front + 0.012), (cx + (R_ + 0.006) * math.cos(t), cy_ + (R_ + 0.006) * math.sin(t), front + 0.0055)], 0.0021, 6), variant=GREY, ink=0.0009)
ac.put(things, hub(front + 0.006, front + 0.016, 0.036), variant=GREY, ink=0.0016)
for i in range(9):  # louvres pressed in the side panel
    yy = 0.09 + i * 0.042
    ac.put(things, S.move(S.prism([(0, 0), (0.009, 0.002), (0.0, 0.017)], -0.085, 0.085, 0.001), (0.274, yy, front - 0.0015), np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], float)), variant=WHITE, dirt=0.25, ink=0.0014)
ac.put(things, S.box((0.2, 0.485, front - 0.001), (0.35, 0.515, front + 0.0004), 0.0002), variant=DARK, ink=0)
for x in (-0.33, 0.33):
    ac.put(things, S.box((x - 0.02, 0.0, 0.02), (x + 0.02, 0.013, 0.25), 0.002), variant=RUBBER, ink=0.002)
    ang_ = S.fold([(-0.02, -0.04), (-0.02, 0), (0.02, 0)], 0.004)
    ac.put(things, S.sweep(ang_, [(x, 0, -0.043), (x, 0, 0.1), (x, 0, 0.34)], (0, 1, 0)), variant=IRON, dirt=0.2, ink=0.003)
    ac.put(things, S.sweep(ang_, [(x, 0.0, -0.043), (x, -0.2, -0.043), (x, -0.36, -0.043)], (0, 0, 1)), variant=IRON, dirt=0.2, ink=0.003)
    ac.put(things, S.box((x - 0.016, -0.02, 0), (x - 0.012, 0.02, 0.44), 0.0005)[0:3] if False else S.tube([(x - 0.012, -0.33, -0.036), (x - 0.012, -0.03, 0.29)], 0.009, 8), variant=IRON, dirt=0.2, ink=0.0026)
    for yy in (-0.08, -0.3):
        ac.put(things, [S.move(q, (x + 0.004, yy, -0.041), S.facing((0, 0, 1))) for q in S.bolt(0.009, 0.007, 0.014, 0.008, 0.005)], variant=STEEL, dirt=0.3, ink=0.0014)
# insulated pipes, taped together, with a drip loop up into the wall
for i, (yy, r) in enumerate(((0.07, 0.0155), (0.12, 0.012))):
    pts = [(0.385, yy, 0.13), (0.43, yy, 0.13), (0.47 - i * 0.006, yy + 0.05, 0.06 + i * 0.022), (0.47 - i * 0.006, 0.8 + i * 0.03, -0.045 + i * 0.024), (0.47 - i * 0.006, 0.93 + i * 0.02, -0.06 + i * 0.01), (0.47 - i * 0.006, 0.94 + i * 0.02, -0.13)]
    run = S.bend(pts, 0.04, 6, 0.03)
    ac.put(things, S.tube(run, r, 10, up=(0.2, 0.1, 1), wave=1 + 0.05 * np.sin(np.arange(len(run)) * 1.9)), variant=WHITE, dirt=0.22, ink=0.003)
    ac.put(things, S.box((0.388, yy - 0.02, 0.115), (0.402, yy + 0.02, 0.145), 0.003), variant=BRASS, ink=0.0015)
ac.put(things, S.move(S.lathe([(0, 0), (0.04, 0), (0.036, 0.008), (0.026, 0.01), (0, 0.01)], 20), (0.468, 0.95, -0.081), S.facing((0, 0, 1))), variant=WHITE, dirt=0.15, ink=0.002)
for yy in (0.35, 0.62):
    ac.put(things, S.box((0.44, yy, -0.081), (0.492, yy + 0.016, 0.03 - (yy - 0.3) * 0.13), 0.002), variant=GREY, ink=0.0016)

# ---- kWh meter: grey back box, clear dome, prepaid keypad --------------------------------------------------------------------------------
m = Frame((X1, 1.45, -0.8), (1, 0, 0))
m.put(things, S.box((-0.15, 0, 0.0), (0.15, 0.4, 0.055), 0.012, 3), variant=GREY, dirt=0.18, ink=0.005)
m.put(things, S.box((-0.135, 0.015, 0.05), (0.135, 0.385, 0.112), 0.016, 3), variant=WHITE, dirt=0.12, ink=0.004)
m.put(things, S.box((-0.11, 0.2, 0.108), (0.11, 0.365, 0.1235), 0.006, 2), variant=DARK, ink=0.003)
m.put(things, S.box((-0.06, 0.285, 0.1232), (0.06, 0.335, 0.1245), 0.0004), variant=GREEN, ink=0.001)
for i in range(4):
    for j in range(3):
        m.put(things, S.box((-0.052 + j * 0.036, 0.055 + i * 0.028, 0.11), (-0.02 + j * 0.036, 0.077 + i * 0.028, 0.1165), 0.002, 2), variant=GREY if (i, j) != (0, 2) else GREEN, ink=0.001)
for x, y in ((-0.118, 0.03), (0.118, 0.03), (-0.118, 0.37), (0.118, 0.37)):
    m.put(things, [S.move(q, (x, y, 0.111), S.facing((0, 0, 1))) for q in S.screw(0.005)][1:], variant=STEEL, ink=0.0008)
m.put(things, S.tube(S.bend([(0, 0.395, 0.03), (0, 0.6, 0.026), (0, 1.36, 0.024), (0, 1.41, -0.02)], 0.02, 5, 0.12), 0.0105, 10, up=(0, 0, 1)), variant=BLACK, dirt=0.15, ink=0.003)
for y in (0.55, 0.85, 1.15):
    m.put(things, S.tube([(0, y - 0.006, 0.026), (0, y + 0.006, 0.026)], 0.0125, 10, up=(0, 0, 1)), variant=GREY, ink=0.001)
    m.put(things, S.box((-0.02, y - 0.006, 0), (0.02, y + 0.006, 0.018), 0.002), variant=GREY, ink=0.001)
# MCB box beside it
q = Frame((X1, 1.5, -0.5), (1, 0, 0))
q.put(things, S.box((-0.1, 0, 0), (0.1, 0.26, 0.074), 0.01, 3), variant=WHITE, dirt=0.12, ink=0.004)
q.put(things, S.box((-0.092, 0.008, 0.07), (0.092, 0.252, 0.086), 0.008, 3), variant=WHITE, dirt=0.08, ink=0.0025)
q.put(things, S.box((-0.064, 0.075, 0.085), (0.064, 0.205, 0.0915), 0.002, 1), variant=RUBBER, ink=0.002)
q.put(things, S.box((-0.038, 0.085, 0.0905), (0.038, 0.195, 0.096), 0.0015, 1), variant=WHITE, ink=0.0015)
q.put(things, S.tube(S.bend([(0.0, 0.13, 0.02), (0.17, 0.13, 0.02), (0.24, 0.13, 0.02)], 0.01), 0.009, 8), variant=BLACK, ink=0.002)
q.put(things, S.tube([(-0.098, 0.03, 0.03), (-0.106, 0.03, 0.03)], 0.012, 10), variant=GREY, ink=0.001)
# lever, middle of its travel at y = 0 (the component slides and tips it)
tuas.add(S.box((0, -0.0135, -0.03), (0.036, 0.0135, 0.03), 0.004, 3), ink=0.0022)

# ---- the front wall: two barred windows, a lamp between them, a row of terracotta roster in the gable ------------------------------------------
back = (kusen, glass, things)
kusen, glass, things = kusenF, glassF, thingsF = S.Mesh("kusen-depan"), S.Mesh("kaca-depan"), S.Mesh("benda-depan")
for w in WIN_F:
    window(Frame(((w["x0"] + w["x1"]) / 2, 0, T), (0, 0, 1)), w["x1"] - w["x0"], w["y1"] - w["y0"], w["y0"], True)
fr = Frame((0, 0, T), (0, 0, 1))
CLAY, GLOBE = THING["terracotta"], THING["ceramic"]
y, R_ = 1.95, S.facing((0, 0, 1))
fr.put(thingsF, S.move(S.lathe([(0, 0), (0.055, 0), (0.055, 0.008), (0.046, 0.017), (0.02, 0.022), (0, 0.022)], 24), (0, y, 0), R_), variant=IRON, dirt=0.15, ink=0.003)
fr.put(thingsF, S.tube(S.bend([(0, y, 0.015), (0, y, 0.07), (0, y + 0.13, 0.11), (0, y + 0.15, 0.17), (0, y + 0.085, 0.185)], 0.03, 6), 0.0075, 10), variant=IRON, dirt=0.1, ink=0.0028)
fr.put(thingsF, S.move(S.lathe([(0, 0.1), (0.02, 0.1), (0.026, 0.085), (0.034, 0.066), (0.07, 0.045), (0.105, 0.016), (0.112, 0.004), (0.108, 0.002), (0.066, 0.036), (0.0, 0.05)][::-1], 28), (0, y - 0.005, 0.185)), variant=IRON, dirt=0.12, ink=0.003)
fr.put(thingsF, S.move(S.lathe([(0, -0.052), (0.03, -0.045), (0.047, -0.022), (0.049, 0.0), (0.04, 0.025), (0.022, 0.044), (0, 0.046)], 22), (0, y - 0.005, 0.185)), variant=GLOBE, dirt=0.05, ink=0.002)
for i in range(3):  # 20 x 20 blocks: a frame, a diamond and a ring, open behind
    cx, cy, h = (i - 1) * 0.215, 3.74, 0.1
    fr.put(thingsF, S.box((cx - h + 0.004, cy - h + 0.004, -0.002), (cx + h - 0.004, cy + h - 0.004, 0.0015)), variant=RUBBER, ink=0)
    for a, b in (((-h, -h), (h, -h + 0.022)), ((-h, h - 0.022), (h, h)), ((-h, -h + 0.022), (-h + 0.022, h - 0.022)), ((h - 0.022, -h + 0.022), (h, h - 0.022))):
        fr.put(thingsF, S.box((cx + a[0], cy + a[1], 0), (cx + b[0], cy + b[1], 0.03), 0.004, 2, (3, 3, 1)), variant=CLAY, dirt=0.3, ink=0.0028)
    q = h - 0.018
    ring = [(q, 0), (0, q), (-q, 0), (0, -q)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        fr.put(thingsF, S.sweep([(-0.0065, -0.0115), (0.0065, -0.0115), (0.0065, 0.0115), (-0.0065, 0.0115)], [(cx + a[0], cy + a[1], 0.0125), (cx + (a[0] + b[0]) / 2, cy + (a[1] + b[1]) / 2, 0.0125), (cx + b[0], cy + b[1], 0.0125)], (0, 0, 1)), variant=CLAY, dirt=0.3, ink=0.0022)
    t = np.linspace(0, math.tau, 25)
    fr.put(thingsF, S.sweep([(-0.006, -0.0115), (0.006, -0.0115), (0.006, 0.0115), (-0.006, 0.0115)], np.stack([cx + 0.03 * np.cos(t), cy + 0.03 * np.sin(t), np.full(25, 0.0125)], 1), (0, 0, 1)), variant=CLAY, dirt=0.3, ink=0.0022)
for a, b in (((-0.355, 3.606), (0.355, 3.634)), ((-0.355, 3.846), (0.355, 3.874)), ((-0.355, 3.634), (-0.327, 3.846)), ((0.327, 3.634), (0.355, 3.846))):  # plaster rim
    fr.put(thingsF, S.box((*a, -0.002), (*b, 0.022), 0.004, 2, (5, 2, 1)), variant=WHITE, dirt=0.3, ink=0.0035)
kusen, glass, things = back

obs = {
    "kusen-depan": kusenF.build([thingsF], reach=0.07, rays=16),
    "kaca-depan": glassF.build(air=np.ones(glassF.count)),
    "benda-depan": thingsF.build(reach=0.06, rays=12, sharp=42),
    "kusen": kusen.build([things], reach=0.07, rays=16),
    "kaca": glass.build(air=np.ones(glass.count)),
    "benda": things.build(reach=0.06, rays=12, sharp=42),
    "daun": leaf.build([fit], reach=0.03, rays=16),
    "kunci": fit.build([leaf], reach=0.03, rays=12, sharp=45),
    "tuas": tuas.build(air=np.ones(tuas.count)),
}
plant.export(f"{DIR}/luar.glb")
report(obs)
for k, o in obs.items():
    name, tile, tint = {"kusen": ("kayu", (1.2, 0.3), (0.45, 0.32, 0.25)), "daun": ("kayu", (1.2, 0.3), (0.5, 0.32, 0.22))}.get(k.replace("-depan", ""), ("cat", (1.2, 1.2), (0.8, 0.8, 0.8)))
    S.look(o, bpy.data.images.load(f"{DIR}/{name}.jpg", check_existing=True), tile, 0.5, 0, tint)
for k in ("daun", "kunci"):
    obs[k].location = (X1 - 0.012, -(DOOR["z1"] - f), FL)
    obs[k].rotation_euler = (0, 0, math.pi / 2)
import viewer

viewer.stage(BLEND, viewer.show, 3.0, 13)
