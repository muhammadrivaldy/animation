"""Main house, 2 of 5: the roof. Wooden kuda-kuda, gording, usuk, reng, genteng plentong, bubungan, listplang, soffit,
talang, plafon and the termites' tunnels. `_part` = the order in which members come and go (0 = last to leave).
Run: blender -b --factory-startup -P rumah_atap.py -- <files dir> <out.blend>"""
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
rng = np.random.default_rng(31)
TRUSS_Z = [-0.32, -2.2, -4.1, -5.95]
GORDING_U = [0.12, 1.25, 2.38]
ROW, LAP = 0.3, 0.075
rf = np.random.default_rng(32)  # the part over the front wall
c, s_ = math.cos(PITCH), math.sin(PITCH)
slope = lambda s: np.array([s * c, -s_, 0])  # down the slope
rise = lambda s: np.array([s * s_, c, 0])  # out of the slope


def on_slope(mesh, s, ua, ub, off, h, w, z, kind, **kw):
    """Member lying in the roof plane from |x| = ua to ub with plumb ends; its underside is `off` (measured upright) above yc."""
    p = lambda u: np.array([s * u, yc(u) + off + h / 2, z])
    timber(mesh, p(ua), p(ub), w, h * c, kind, up=rise(s), ends=(s * ua, s * ub), **kw)


# ---- kuda-kuda -----------------------------------------------------------------------------------------------------------
kuda, plat = S.Mesh("kuda-kuda"), S.Mesh("plat")


def plate(mesh, x, y, w, h, z, side, part, turn=0.0, bolts=((-1, -1), (1, 1))):
    """Steel gusset on one face of the truss with hex bolts."""
    R = np.array([[math.cos(turn), -math.sin(turn), 0], [math.sin(turn), math.cos(turn), 0], [0, 0, 1]])
    face = np.diag([1.0, 1, side]) @ np.eye(3)
    V, F, UV = S.box((-w / 2, -h / 2, 0), (w / 2, h / 2, 0.0035), 0.001, 1, (3, 3, 1))
    mesh.add((V @ R.T * [1, 1, side] + [x, y, z + side * 0.04], F, UV), part=part, dirt=0.25, ink=0.0035)
    for bx, by in bolts:
        p = R @ np.array([bx * w * 0.29, by * h * 0.29, 0]) + [x, y, z + side * 0.0432]
        for q in S.bolt(0.0105, 0.008, 0.0165, 0.006, 0.0055):
            mesh.add(S.move(q, p, S.facing((0, 0, side))), part=part, variant=0.5, dirt=0.35, ink=0.0016)


for i, z in enumerate(TRUSS_Z):
    k = len(TRUSS_Z) - 1 - i
    W = dict(part=k, rng=rng, bow=0.0025, ink=0.009)
    timber(kuda, (X0 - 0.05, WT + 0.06, z), (X1 + 0.05, WT + 0.06, z), 0.08, 0.12, 0, **W)
    for s in (-1, 1):
        on_slope(kuda, s, 0.0005, X1 + 0.05, -0.13, 0.13, 0.08, z, 0, **W)
        a, b = np.array([0, TIE + 0.25, z]), np.array([s * 1.3, yc(1.3) - 0.13, z])
        d = unit(b - a)
        timber(kuda, a + d * 0.045, b, 0.07, 0.08, 0, **W)
        timber(kuda, (s * 1.3, TIE, z), (s * 1.3, yc(1.3) - 0.14, z), 0.07, 0.07, 0, **W)
    timber(kuda, (0, TIE - 0.002, z), (0, yc(0) - 0.05, z), 0.08, 0.1, 0, up=(1, 0, 0), **W)
    # strap that carries the tie beam from the king post, plates at ridge, struts and heels
    for side in (-1, 1):
        plate(plat, 0, TIE + 0.05, 0.05, 0.3, z, side, k, 0, ((0, -1.2), (0, 0.2), (0, 1.2)))
        plate(plat, 0, yc(0) - 0.16, 0.2, 0.15, z, side, k, 0, ((-1, 0.4), (1, 0.4), (0, -1)))
        for s in (-1, 1):
            plate(plat, s * 1.3, yc(1.3) - 0.12, 0.2, 0.11, z, side, k, -s * PITCH, ((-1, 0.5), (1, 0.5), (0, -0.9)))
            plate(plat, s * (X1 - 0.17), WT + 0.115, 0.24, 0.12, z, side, k, -s * PITCH * 0.5, ((-1, -0.6), (1, 0.6), (-1, 0.8), (1, -0.8)))
            plate(plat, s * 1.3, TIE + 0.015, 0.05, 0.15, z, side, k, 0, ((0, -1.1), (0, 1.1)))
    for s in (-1, 1):  # strap that ties the truss to the wall
        x = s * (X1 - T / 2)
        V, F, UV = S.box((x - 0.018, WT - 0.12, z + 0.0405), (x + 0.018, WT + 0.1, z + 0.043), 0.0006, 1, (1, 5, 1))
        plat.add((V, F, UV), part=k, dirt=0.3, ink=0.003)

# ---- gording, nok, usuk, reng ------------------------------------------------------------------------------------------------
gording, usuk, reng, nails = S.Mesh("gording"), S.Mesh("usuk"), S.Mesh("reng"), S.Mesh("paku")
for j, u in enumerate(GORDING_U):
    k = len(GORDING_U) - 1 - j
    for s in (-1, 1):
        at = lambda z: np.array([s * u, yc(u) + G_H / 2, z])
        timber(gording, at(ZB + 0.1), at(ZF - 0.1), 0.1 * 0.94, G_H * c, 0, up=rise(s), part=k, rng=rng, bow=0.004, ink=0.009)
        for z in TRUSS_Z:  # cleat (klos) that stops the gording from sliding
            p = np.array([s * (u + 0.095), yc(u + 0.095) + 0.03, z])
            timber(gording, p - [0, 0, 0.045], p + [0, 0, 0.045], 0.07, 0.06, 0, up=rise(s), part=k, ink=0.006)
timber(gording, (0, yc(0) + 0.06, ZB), (0, yc(0) + 0.06, ZF), 0.08, 0.16, 0, part=len(GORDING_U), rng=rng, bow=0.003, ink=0.009)
USUK_Z = list(np.arange(-0.06, ZB + 0.05, -0.5))
for i, z in enumerate(USUK_Z):
    for s in (-1, 1):
        on_slope(usuk, s, 0.02, EAVE, G_H, U_H, 0.05, z, 0, part=len(USUK_Z) - 1 - i, rng=rng, bow=0.0045, ink=0.007)
usukF = S.Mesh("usuk-depan")
for s in (-1, 1):
    on_slope(usukF, s, 0.02, EAVE, G_H, U_H, 0.05, 0.44, 0, part=len(USUK_Z) - 1, rng=rf, bow=0.0045, ink=0.007)
rows, ub = [], EAVE + 0.05
while ub > 0.001:
    ua = max(0.0, ub - ROW)
    rows.append((ua, ub))
    ub = ua
RENG_U = sorted([a - LAP + 0.02 for a, _ in rows if a > 0.05] + [EAVE - 0.06], reverse=True)
for k, u in enumerate(RENG_U):
    for s in (-1, 1):
        joint = -float(rng.choice([2.06, 3.06, 4.06])) - 0.5 * (k % 2)
        for a, b in ((ZB, joint - 0.002), (joint + 0.002, ZF)):  # two lengths, butted over an usuk
            at = lambda z: np.array([s * u, yc(u) + G_H + U_H + R_H / 2, z])
            timber(reng, at(a), at(b), 0.04 * 0.94, R_H * c, 0, up=rise(s), part=k, rng=rng, bow=0.002, soft=0.002, ink=0.005)
        for z in [0.44, *USUK_Z]:
            p = np.array([s * u, yc(u) + G_H + U_H + R_H, z + rng.normal(0, 0.006)])
            nails.add(S.move(S.lathe([(0, 0), (0.0035, 0.0002), (0.0032, 0.0014), (0, 0.0016)], 6), p, S.facing(rise(s))), part=k, variant=0.5, ink=0.0008)

# ---- genteng plentong: two thirds pan, one third roll; the roll laps the next one's edge -------------------------------------------
genteng = S.Mesh("genteng")
TH = 0.0125


def section(n_roll=9):
    """Upper outline across one tile, from the open edge to the far side of the roll. (across, height)"""
    W = PIN + 0.03
    r = 0.041
    pan = W - 2 * r - 0.004
    pts = [(0.0, 0.0125), (0.006, 0.0125), (0.011, 0.003), (0.03, 0.0005), (pan * 0.42, -0.001), (pan * 0.5, 0.0055), (pan * 0.58, -0.001), (pan - 0.012, 0.0008), (pan, 0.004)]
    for a in np.linspace(math.radians(165), math.radians(-2), n_roll):
        pts.append((pan + r + r * math.cos(a), 0.004 + r * 1.02 * math.sin(a)))
    return np.array(pts) - [W / 2, 0]


SEC = section()
flat_n = np.stack([-np.gradient(SEC[:, 1]), np.gradient(SEC[:, 0])], 1)
flat_n /= np.linalg.norm(flat_n, axis=1, keepdims=True)


def tile(length, chip=0.0):
    """One tile: across = x, up = y, head at z = 0, exposed tail at z = length."""
    n = len(SEC)
    along = [0.0, length * 0.42, length * 0.8, length - 0.013, length - 0.002]
    top, bot = [], []
    for z in along:
        end = z > length - 0.01
        lift = 0.0015 * (z / length) ** 2
        o = SEC + flat_n * (-0.0035 if end else 0.0)
        pts = np.column_stack([o[:, 0], o[:, 1] + lift, np.full(n, z)])
        # the pan's tail is drawn into a soft tongue
        if z > length * 0.9:
            pts[:, 2] += 0.007 * np.exp(-(((SEC[:, 0] + 0.03) / 0.05) ** 2))
        top.append(pts)
    nose = np.exp(-(((SEC[:, 0] + 0.03) / 0.075) ** 2)) * 0.007  # drip edge under the tail
    for z in (0.0, length * 0.8, length - 0.004):
        o = SEC - flat_n * TH
        pts = np.column_stack([o[:, 0], o[:, 1] - (nose if z > length * 0.9 else 0), np.full(n, z)])
        if z > length * 0.9:
            pts[:, 2] += 0.007 * np.exp(-(((SEC[:, 0] + 0.03) / 0.05) ** 2))
        bot.append(pts)
    if chip:
        for g in (top[-1], top[-2], bot[-1]):
            g[:, 2] -= np.clip(1 - np.abs(np.arange(n) - (2 if chip < 0 else n - 3)) / 3, 0, 1) * abs(chip)
    P = np.concatenate(top + bot)
    F = []
    q = lambda a, j: a * n + j
    for a in range(len(along) - 1):
        F += [(q(a, j), q(a + 1, j), q(a + 1, j + 1), q(a, j + 1)) for j in range(n - 1)]
    B0 = len(along)
    for a in range(B0, B0 + 2):
        F += [(q(a, j), q(a, j + 1), q(a + 1, j + 1), q(a + 1, j)) for j in range(n - 1)]
    L_, M_ = len(along) - 1, B0 + 2
    F += [(q(L_, j), q(M_, j), q(M_, j + 1), q(L_, j + 1)) for j in range(n - 1)]  # tail
    F += [(q(0, j), q(0, j + 1), q(B0, j + 1), q(B0, j)) for j in range(n - 1)]  # head
    for j, turn in ((0, 1), (n - 1, -1)):  # long edges
        ring = [q(a, j) for a in range(len(along))] + [q(M_, j), q(B0 + 1, j), q(B0, j)]
        F.append(tuple(ring if turn < 0 else ring[::-1]))
    return P, F


gentengF = S.Mesh("genteng-depan")


def lay(mesh, k, ua, ub, s, js, rng):
    """One course on one side: tiles js along the ridge (0 = the one behind the section plane, -1 the next in front)."""
    if True:
        ut = max(0.0, ua - LAP)
        head = np.array([s * ut, yc(ut) + BASE, 0])
        tail = np.array([s * ub, yc(ub) + BASE + 0.026, 0])
        D = tail - head
        length = np.linalg.norm(D)
        D = D / length
        N = np.array([-D[1], D[0], 0]) * (1 if s > 0 else -1)
        A = np.cross(N, D)  # across
        for j in js:
            chip = rng.choice([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.012, -0.012, 0.02])
            V, F = tile(length + rng.normal(0, 0.002), chip)
            tilt = rng.normal(0, 0.006, 3)
            R = np.array([[1, -tilt[2], tilt[1]], [tilt[2], 1, -tilt[0]], [-tilt[1], tilt[0], 1]])
            V = V @ R.T
            zc = -PIN * (j + 0.5) + rng.normal(0, 0.0014)
            x = V[:, 0]
            uv0 = rng.random(2) * 0.5
            UV = [[(V[i, 0] + uv0[0], V[i, 2] + (0 if f[0] < 90 else 0.2) + uv0[1]) for i in f] for f in F]
            W_ = head + A * x[:, None] + N * (V[:, 1:2] + rng.uniform(0, 0.002) + 0.012) + D * V[:, 2:3] + [0, 0, zc]
            W_[:, 2] = np.clip(W_[:, 2], ROOF_END, FRONT_END)
            age = np.clip((V[:, 2] / length - 0.35) / 0.65, 0, 1)
            mesh.add((W_, F, UV), part=k, variant=rng.random(), dirt=0.1 + 0.32 * age * rng.uniform(0.5, 1.2), ink=0.0032)


for k, (ua, ub) in enumerate(rows):
    for s in (-1, 1):
        lay(genteng, k, ua, ub, s, range(COUNT), rng)
        lay(gentengF, k, ua, ub, s, (-1, -2, -3), rf)

# ---- bubungan on a mortar bed ----------------------------------------------------------------------------------------------------
ridge, mortar = S.Mesh("bubungan"), S.Mesh("adukan")
ridgeF, mortarF = S.Mesh("bubungan-depan"), S.Mesh("adukan-depan")
n = math.ceil(-ROOF_END / 0.36)
sp = -ROOF_END / n
RY = yc(0) + BASE + 0.012
arch = lambda r, y0: np.array([(r * 1.18 * math.sin(a), y0 + r * (math.cos(a) ** 0.9 if math.cos(a) > 0 else 0)) for a in np.linspace(-math.pi / 2, math.pi / 2, 15)])
for i in range(-2, n):
    front, rng_ = i < 0, rf if i < 0 else rng
    z0, ln = -i * sp, sp + (0.045 if i < n - 1 else 0)
    if i == -2:
        z0, ln = FRONT_END, FRONT_END - sp + 0.045
    # wide end (with a raised collar) towards the camera laps the narrow end behind it
    st = [(0.0, 0.128), (0.012, 0.131), (0.04, 0.131), (0.05, 0.125), (ln * 0.55, 0.12), (ln, 0.114)]
    a = [np.column_stack([arch(r, 0), np.full(15, -z)]) for z, r in st]
    b = [np.column_stack([arch(r - 0.013, 0), np.full(15, -z)]) for z, r in (st[0], st[4], st[5])]
    P = np.concatenate(a + b)
    q = lambda g, j: g * 15 + j
    F = [(q(g, j), q(g, j + 1), q(g + 1, j + 1), q(g + 1, j)) for g in range(5) for j in range(14)]
    F += [(q(g, j), q(g + 1, j), q(g + 1, j + 1), q(g, j + 1)) for g in (6, 7) for j in range(14)]
    F += [(q(0, j), q(6, j), q(6, j + 1), q(0, j + 1)) for j in range(14)] + [(q(5, j), q(5, j + 1), q(8, j + 1), q(8, j)) for j in range(14)]
    F += [(q(0, j), q(1, j), q(2, j), q(3, j), q(4, j), q(5, j), q(8, j), q(7, j), q(6, j))[:: 1 if j else -1] for j in (0, 14)]
    a_ = rng_.normal(0, 0.008)
    P = P + [rng_.normal(0, 0.002), RY + rng_.normal(0, 0.002), z0]
    P[:, 0] += (P[:, 2] - z0) * a_
    P[:, 2] = np.clip(P[:, 2], ROOF_END, FRONT_END if front else 0)
    (ridgeF if front else ridge).add((P, F, S.unwrap(P, F)), variant=rng_.random(), dirt=np.clip(0.28 - (P[:, 1] - RY) * 1.2, 0.08, 0.4), ink=0.007)
for s in (-1, 1):
    m = 165
    zz = np.linspace(ROOF_END + 0.002, FRONT_END - 0.002, m)
    wob = lambda f: np.array([plant.lumps(np.array([[z, s * 3.3, f]]), 14, 1, 1)[0] for z in zz])
    w1, w2 = wob(0.3), wob(5.1)
    prof = []
    for t in range(m):
        o = 0.185 + 0.018 * w1[t]
        roll = 0.022 * max(0.0, math.sin((zz[t] / PIN) * math.tau))  # fills the pans, climbs the rolls
        prof.append([(s * 0.09, RY - 0.035), (s * o, yc(o) + BASE - 0.005), (s * (o - 0.012), yc(o) + BASE + 0.034 + roll * 0.6 + 0.004 * w2[t]), (s * 0.135, RY + 0.012 + 0.006 * w2[t]), (s * 0.09, RY + 0.02)])
    P = np.array([(x, y, z) for z, ps in zip(zz, prof) for x, y in ps])
    F = [(i * 5 + j, i * 5 + (j + 1) % 5, (i + 1) * 5 + (j + 1) % 5, (i + 1) * 5 + j) for i in range(m - 1) for j in range(5)]
    F += [tuple(range(5))[::-1], tuple((m - 1) * 5 + j for j in range(5))]
    mortar.add((P, F, S.unwrap(P, F)), variant=0.25, dirt=0.25, ink=0.004)
mortar.add(S.prism([(-0.1, RY - 0.02), (0.1, RY - 0.02), (0.085, RY + 0.055), (0.0, RY + 0.095), (-0.085, RY + 0.055)], -0.05, -0.004, 0.006), variant=0.25, ink=0.003)
mortarF.add(S.prism([(-0.1, RY - 0.02), (0.1, RY - 0.02), (0.085, RY + 0.055), (0.0, RY + 0.095), (-0.085, RY + 0.055)], FRONT_END - 0.06, FRONT_END - 0.012, 0.006), variant=0.25, ink=0.003)

# ---- listplang, verge boards, soffit -----------------------------------------------------------------------------------------------
board, boardF = S.Mesh("listplang"), S.Mesh("listplang-depan")
y0, y1 = SOFFIT - 0.03, yc(EAVE) + BASE + 0.02
for s in (-1, 1):
    prof = [(0, y0), (0.0, y1), (0.025, y1), (0.025, y0 + 0.058), (0.021, y0 + 0.054), (0.021, y0 + 0.046), (0.025, y0 + 0.042), (0.025, y0 + 0.004), (0.021, y0)]
    for a, b in ((ZB - 0.06, -3.202), (-3.198, ZF + 0.06)):
        zz = np.linspace(a, b, 9)
        V, F, UV = S.sweep(prof, np.stack([np.zeros(9), np.zeros(9), zz], 1), (0, 1, 0))
        V[:, 0] = s * (EAVE + np.abs(V[:, 0]))
        sides, caps = split_caps((V, F, UV))
        board.add(sides, variant=0.125, dirt=np.clip(0.5 - (sides[0][:, 1] - y0) * 5, 0.1, 0.5), sheet=True, ink=0.009)
        for q in caps:
            board.add(q, variant=0.5, sheet=True, ink=0.004)
    # verge board up the gable, let into the slope
    for mesh, z, wall in ((board, ZB - 0.0725, Z0), (boardF, ZF + 0.0725, T)):
        a, b = np.array([0, yc(0) + G_H + 0.09, z]), np.array([s * (EAVE + 0.025), yc(EAVE + 0.025) + G_H + 0.09, z])
        timber(mesh, a, b, 0.025, 0.3 * c, 0.125, up=rise(s), ends=(s * 0.0005, s * (EAVE + 0.025)), dirt=0.2, ink=0.009)
        # the eave box is shut where it runs past the gable: a triangle in front, a board along its inner side
        e = 1 if z > 0 else -1
        x = X1 - 0.02
        z0_, z1_ = sorted((z - e * 0.0135, z - e * 0.0285))
        tri = [(s * x, SOFFIT), (s * EAVE, SOFFIT), (s * EAVE, yc(EAVE) + 0.12), (s * x, yc(x) + 0.12)]
        mesh.add(S.prism(tri if s > 0 else tri[::-1], z0_, z1_, 0.002), variant=0.125, dirt=0.15, ink=0.005)
        z0_, z1_ = sorted((wall, z - e * 0.029))
        p = sorted((s * x, s * (x + 0.018)))
        mesh.add(S.box((p[0], SOFFIT, z0_), (p[1], yc(x) + 0.115, z1_), 0.002, 1, (1, 3, 4)), variant=0.125, dirt=0.15, ink=0.004)
soffit = S.Mesh("soffit")
for s in (-1, 1):
    for i in range(6):  # lambersering: tongue and groove boards with a V joint
        a, b = X1 + 0.1 * i, X1 + 0.1 * (i + 1)
        if i == 5:
            b -= 0.001
        x = sorted((s * (a + 0.0004), s * (b - 0.0004)))
        timber(soffit, ((x[0] + x[1]) / 2, SOFFIT + 0.006, ZB - 0.06), ((x[0] + x[1]) / 2, SOFFIT + 0.006, ZF + 0.045), x[1] - x[0], 0.012, 0.375, soft=0.0035, rng=rng, every=0.4, ink=0.004)

# ---- talang ---------------------------------------------------------------------------------------------------------------------------
pvc, pvcF = S.Mesh("talang"), S.Mesh("talang-depan")
GY = yc(EAVE) + 0.1
half = lambda r, k=14: [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(math.pi, math.tau, k)]
for s in (-1, 1):
    gx = s * (EAVE + 0.09)
    outer, inner = half(0.066), half(0.0628)
    prof = outer + [(0.071, 0.004), (0.069, 0.0085), (0.0628, 0.006)] + inner[::-1] + [(-0.0628, 0.01), (-0.066, 0.01)]
    prof = [(s * x, y) for x, y in prof][:: 1 if s > 0 else -1]
    zz = np.linspace(ZB - 0.08, ZF + 0.08, 24)
    V, F, UV = S.sweep(prof, np.stack([np.zeros(24), np.zeros(24), zz], 1), (0, 1, 0), shift=(0, 0))
    if V[np.argmax(V[:, 1]), 0] * s < 0 and False:
        V[:, 0] *= -1
    pvc.add((V + [gx, GY, 0], F, UV), dirt=np.where(V[:, 1] < -0.03, 0.3, 0.12), ink=0.006)
    cap = [(0.0665 * math.cos(a), 0.0665 * math.sin(a)) for a in np.linspace(math.pi, math.tau, 15)]
    pvc.add(S.move(S.prism(cap, ZB - 0.085, ZB - 0.079), (gx, GY, 0)), dirt=0.2, ink=0.005)
    pvcF.add(S.move(S.prism(cap, ZF + 0.079, ZF + 0.085), (gx, GY, 0)), dirt=0.2, ink=0.005)
    pvc.add(S.move(S.prism([(1.03 * x, 1.03 * y) for x, y in cap], -3.03, -2.97), (gx, GY - 0.0015, 0)), dirt=0.2, ink=0.004)  # coupling
    for z in np.arange(0.32, ZB, -0.62):  # brackets
        hook = [(0.069 * math.cos(a), 0.069 * math.sin(a)) for a in np.linspace(math.pi, math.tau, 11)]
        hook = [(-0.069, 0.05), *hook, (0.074, 0.012)]
        V, F, UV = S.sweep([(-0.009, -0.0012), (0.009, -0.0012), (0.009, 0.0012), (-0.009, 0.0012)], [(s * x, y, 0) for x, y in hook], (0, 0, 1) if False else (0, 1, 0.0001))
        (pvcF if z > 0 else pvc).add((V + [gx, GY, z], F, UV), variant=0.5, dirt=0.15, ink=0.0025)
    # outlet, two bends and the downpipe with its clamps
    zp, xw = Z0 + 0.15, s * (X1 + 0.085)
    pvc.add(S.lathe([(0.03, 0), (0.046, 0), (0.046, 0.05), (0.03, 0.05)], 20)[0:0] or S.move(S.lathe([(0.0, -0.13), (0.043, -0.13), (0.043, -0.06), (0.05, -0.052), (0.0, -0.052)], 20), (gx, GY, zp)), dirt=0.15, ink=0.004)
    run = S.bend([(gx, GY - 0.1, zp), (gx, GY - 0.19, zp), (xw, GY - 0.42, zp), (xw, 0.21, zp), (s * (X1 + 0.23), 0.07, zp)], 0.075, 7, 0.4)
    pvc.add(S.tube(run, 0.0385, 18, up=(0, 0, 1)), dirt=np.repeat(np.clip(0.4 - run[:, 1], 0.08, 0.4), 18), ink=0.007)
    for a, b in (((gx, GY - 0.13, zp), (gx, GY - 0.175, zp)), ((xw, GY - 0.45, zp), (xw, GY - 0.52, zp)), ((xw, 0.24, zp), (xw, 0.31, zp)), ((xw, 1.42, zp), (xw, 1.5, zp))):
        pvc.add(S.tube([a, b], 0.0432, 18, up=(0, 0, 1)), dirt=0.12, ink=0.004)
    for y in (0.85, 1.95):
        pvc.add(S.tube([(xw, y - 0.012, zp), (xw, y + 0.012, zp)], 0.0415, 18, up=(0, 0, 1)), variant=0.5, dirt=0.1, ink=0.003)
        lo, hi = sorted((s * X1, xw))
        pvc.add(S.box((lo, y - 0.008, zp - 0.012), (hi, y + 0.008, zp + 0.012)), variant=0.5, dirt=0.1, ink=0.003)

# ---- plafon: boards with their battens, and the list profil --------------------------------------------------------------------------------
plafon, lath, trim = S.Mesh("plafon"), S.Mesh("rangka-plafon"), S.Mesh("list-profil")
xs, zs = [X0 + T, -1.2, 0, 1.2, X1 - T], [0, -1.2, -2.4, -3.6, -4.8, Z0 + T]
total = (len(xs) - 1) * (len(zs) - 1)
cy = WT - 0.0625
for j in range(len(zs) - 1):
    for i in range(len(xs) - 1):
        k = total - 1 - (j * (len(xs) - 1) + i)
        a, b = (xs[i], WT - 0.07, zs[j + 1]), (xs[i + 1], WT - 0.061, zs[j])
        mid = np.array([(a[0] + b[0]) / 2, cy, (a[2] + b[2]) / 2])
        plafon.add(S.box(a, b, 0, 1, (6, 1, 6), shift=(0, 0)), part=k, at=mid, ink=0.0013)
        for z in (a[2] + 0.03, mid[2], b[2] - 0.03):
            timber(lath, (a[0] + 0.004, WT - 0.0305, z), (b[0] - 0.004, WT - 0.0305, z), 0.04, 0.058, 0, part=k, at=mid, ink=0.004)
prof = [(0, 0), (0, -0.075), (0.008, -0.075), (0.012, -0.066), (0.014, -0.05), (0.024, -0.034), (0.036, -0.024), (0.042, -0.014), (0.05, -0.012), (0.05, 0)]
for a, b, n_ in (((X0 + T, Z0 + T), (X1 - T, Z0 + T), (0, 1)), ((X0 + T, 0), (X0 + T, Z0 + T), (1, 0)), ((X1 - T, 0), (X1 - T, Z0 + T), (-1, 0))):
    pts = np.linspace(0, 1, 14)[:, None] * (np.array(b) - np.array(a)) + np.array(a)
    P = np.array([(x + n_[0] * d, WT - 0.07 + y, z + n_[1] * d) for x, z in pts for d, y in prof])
    m = len(prof)
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(13) for j in range(m)] + [tuple(range(m))[::-1], tuple(13 * m + j for j in range(m))]
    trim.add((P, F, S.unwrap(P, F, (0, 0))), variant=0.75, ink=0.004)

trimF = S.Mesh("list-profil-depan")
pts = np.linspace(X0 + T, X1 - T, 14)
P = np.array([(x, WT - 0.07 + y, -d) for x in pts for d, y in prof])
m = len(prof)
F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(13) for j in range(m)] + [tuple(range(m))[::-1], tuple(13 * m + j for j in range(m))]
trimF.add((P, F, S.unwrap(P, F, (0, 0))), variant=0.75, ink=0.004)

# ---- termites on the front truss: mud tunnels that creep along the wood, and their holes ------------------------------------------------------
rayap = S.Mesh("rayap")
rnd = random32(31)
zf = TRUSS_Z[0] + 0.0405


def along(a, b, n, amp):
    return [(a[0] + (b[0] - a[0]) * i / n + (rnd() - 0.5) * amp, a[1] + (b[1] - a[1]) * i / n + (rnd() - 0.5) * amp, zf) for i in range(n + 1)]


trails = [
    along((X0 + 0.1, WT + 0.05), (X0 + 1.6, WT + 0.08), 14, 0.05),
    along((X1 - 0.2, WT + 0.04), (X1 - 1.3, WT + 0.07), 11, 0.05),
    along((-0.6, WT + 0.06), (0.7, WT + 0.05), 12, 0.05),
]
for s in (-1, 1):
    a, b = s * (X1 - 0.1), s * (X1 - 1.4)
    trails.append(along((a, yc(a) - 0.07), (b, yc(b) - 0.07), 12, 0.045))
trails.append(along((0, TIE + 0.25), (0, TIE + 0.95), 9, 0.04))


def tunnel(pts, t0, t1, r):
    P = np.asarray(S.bend(pts, 0.03, 4, 0.012))
    m = len(P)
    k = np.linspace(0, 1, m)
    fat = r * (0.75 + 0.35 * rng.random(m)) * np.clip(np.minimum(k, 1 - k) * 12, 0.35, 1)
    prof = [(math.cos(a), math.sin(a)) for a in np.linspace(0, math.pi, 7)] + [(-0.9, -0.3), (0.9, -0.3)]
    V, F, UV = S.sweep(prof, P, (0, 0, 1), wave=fat)
    V = V + rng.normal(0, 0.0006, V.shape)
    rayap.add((V, F, UV), part=np.repeat(t0 + (t1 - t0) * k, len(prof)), ink=0.0018)


for i, t in enumerate(trails):
    t0 = i * 0.06 / 1.4
    t1 = min(1.0, (1 + i * 0.06) / 1.4)
    tunnel(t, t0, t1, 0.0085)
    for q in range(2):
        j = int(rng.integers(3, len(t) - 2))
        a = np.array(t[j])
        d = np.array([rng.normal(0, 1), rng.normal(0, 0.7), 0])
        b = a + unit(d) * rng.uniform(0.04, 0.075)
        tt = t0 + (t1 - t0) * j / len(t)
        tunnel([a, (a + b) / 2 + rng.normal(0, 0.006, 3) * [1, 1, 0], b], tt, min(1, tt + 0.2), 0.0055)
rnd = random32(37)
for i in range(18):  # emergence holes with a rim of frass
    p = np.array([X0 + 0.2 + rnd() * (X1 - X0 - 0.4), WT + 0.02 + rnd() * 0.08, zf])
    r = 0.007 + (i % 3) * 0.0035
    t = 0.25 + i / 18 * 0.6
    rayap.add(S.move(S.lathe([(0, 0.0004), (r, 0.0004), (r, 0.0009), (0, 0.0009)], 10), p, S.facing((0, 0, 1))), part=t, variant=1.0, ink=0)
    rim = [(r * 1.0, 0), (r * 1.7, 0.0002), (r * 1.35, 0.0028), (r * 1.02, 0.0018)]
    rayap.add(S.move(S.lathe([*rim, rim[0]], 10), p, S.facing((0, 0, 1))), part=t, ink=0.001)

obs = {
    "kuda": kuda.build([gording, plat], reach=0.16, rays=16),
    "plat": plat.build(reach=0.02, rays=8),
    "gording": gording.build([kuda, usuk], reach=0.14, rays=16),
    "usuk": usuk.build([reng, genteng], reach=0.12, rays=12),
    "reng": reng.build([genteng], reach=0.09, rays=10),
    "paku": nails.build(air=np.full(nails.count, 0.9)),
    "genteng": genteng.build([ridge, mortar], reach=0.06, rays=9, sharp=42),
    "bubungan": ridge.build([mortar, genteng], reach=0.06, rays=12, sharp=50),
    "adukan": mortar.build([ridge, genteng], reach=0.07, rays=12, sharp=60),
    "list": board.build([soffit, genteng, pvc], reach=0.12, rays=14),
    "soffit": soffit.build([board], reach=0.12, rays=14),
    "talang": pvc.build([board], reach=0.06, rays=12, sharp=45),
    "plafon": plafon.build([trim], reach=0.12, rays=14),
    "lath": lath.build([plafon], reach=0.08, rays=8),
    "trim": trim.build([plafon], reach=0.08, rays=12, sharp=30),
    "rayap": rayap.build([kuda], reach=0.02, rays=10, sharp=60),
    "usuk-depan": usukF.build([reng, gentengF], reach=0.12, rays=12),
    "genteng-depan": gentengF.build([ridgeF, mortar, boardF], reach=0.06, rays=9, sharp=42),
    "bubungan-depan": ridgeF.build([mortar, gentengF], reach=0.06, rays=12, sharp=50),
    "adukan-depan": mortarF.build([ridgeF], reach=0.07, rays=12, sharp=60),
    "list-depan": boardF.build([soffit, gentengF, pvcF], reach=0.12, rays=14),
    "talang-depan": pvcF.build([pvc], reach=0.06, rays=12, sharp=45),
    "trim-depan": trimF.build(reach=0.08, rays=12, sharp=30),
}
plant.export(f"{DIR}/atap.glb")
report(obs)
print("TREE rows", len(rows), "reng", len(RENG_U), "usuk", len(USUK_Z), "panels", total)
for k, o in obs.items():
    name, tile_, tint = {"genteng": ("genteng", (0.5, 0.5), (0.75, 0.3, 0.18)), "bubungan": ("genteng", (0.5, 0.5), (0.75, 0.3, 0.18)), "talang": ("cat", (1.2, 1.2), (1, 1, 1)), "plafon": ("cat", (1.2, 1.2), (1, 1, 1)), "trim": ("cat", (1.2, 1.2), (1, 1, 1)), "adukan": ("beton", (1, 1), (1, 1, 1)), "list": ("cat", (1.2, 1.2), (1, 1, 1)), "plat": ("beton", (1, 1), (0.8, 0.85, 0.9))}.get(k.replace("-depan", ""), ("kayu", (1.2, 0.3), (1, 1, 1)))
    S.look(o, bpy.data.images.load(f"{DIR}/{name}.jpg", check_existing=True), tile_, 0.7, 0, tint)
import viewer

viewer.stage(BLEND, viewer.show, 4.0, 13)
