# bagian: beat nmax
"""The two scooters of the desa at real size, facing +z, standing on their centre stand's height with wheels on y = 0.
Groups: badan, setang (turns about the steering head), roda-depan, roda-belakang (turn about their axles; see MOTOR in susunan.ts)."""
import kit
from kit import *

mulai()


def cr(P, m):
    """Catmull-Rom through rows of numbers, m steps between rows."""
    P = np.asarray(P, float)
    q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    t = np.linspace(0, 1, m, endpoint=False)[:, None]
    out = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - 3 * c + d - a) * t**3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]
    return np.concatenate(out + [P[-1:]])


def loft(rows, n=28, m=7, x=0.0, bias=0.0):
    """Body panel. rows: (y, z, half width, half thickness, squareness 2 = round .. 5 = boxy) along its spine in the side view.
    bias: moves the widest point towards one side of the spine."""
    R_ = cr(rows, m)
    c = np.stack([np.zeros(len(R_)), R_[:, 0], R_[:, 1]], 1)
    T = unit(np.gradient(c, axis=0))
    N = np.stack([np.zeros(len(R_)), -T[:, 2], T[:, 1]], 1)
    a = np.linspace(0, math.tau, n, endpoint=False)
    p = 2 / np.maximum(R_[:, 4:5], 1.2)
    ca, sa = np.cos(a)[None], np.sin(a)[None]
    X = np.maximum(R_[:, 2:3], 0.002) * np.sign(ca) * np.abs(ca) ** p * (1 + bias * sa)
    Y = np.maximum(R_[:, 3:4], 0.002) * np.sign(sa) * np.abs(sa) ** p
    V = c[:, None] + N[:, None] * Y[..., None]
    V[..., 0] += X + x
    k = len(R_)
    V = V.reshape(-1, 3)
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)]
    F += [tuple(range(n))[::-1], tuple((k - 1) * n + j for j in range(n))]
    return V, F, S.unwrap(V, F)


def samping(poly, x0, x1, round_=0.004):
    """Flat part cut from the side view: poly (z, y), between x0 and x1."""
    p = S.prism([(z, y) for z, y in poly], min(x0, x1), max(x0, x1), round_)
    return S.move(p, turn=np.stack([A(0, 0, 1), A(0, 1, 0), A(1, 0, 0)], 1))


AX = lambda: S.facing((1, 0, 0))


def tempel(a, body, poly, arah, lift, kind, ink=0.002, sheet=False, cermin=True, dalam=0.006, step=0.012):
    """Lays a shaped panel on a body so that it follows its curves. poly: (x, y) seen from the front for arah "z", (z, y) seen
    from the side for arah "x". cermin: the same again on the other side (a front panel that starts at x = 0 becomes one)."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import delaunay_2d_cdt
    tree = BVHTree.FromPolygons([tuple(p) for p in body[0]], [tuple(f) for f in body[1]])
    if arah == "z" and cermin and min(abs(p[0]) for p in poly) < 1e-6:
        right = list(poly)
        poly, cermin = right + [(-x, y) for x, y in right[::-1] if x > 1e-6], False
    P = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        k = max(1, int(np.hypot(q[0] - p[0], q[1] - p[1]) / step))
        P += [(p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k) for i in range(k)]
    P = np.array(P)
    if np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]) < 0:
        P = P[::-1]
    m = len(P)
    gx, gy = np.meshgrid(np.arange(P[:, 0].min(), P[:, 0].max(), step), np.arange(P[:, 1].min(), P[:, 1].max(), step))
    pts = [Vector(p) for p in P.tolist()] + [Vector((x, y)) for x, y in zip(gx.ravel().tolist(), gy.ravel().tolist())]
    vs, _, fs, src, *_ = delaunay_2d_cdt(pts, [], [list(range(m))], 1, 1e-7)
    vs = np.array([tuple(v) for v in vs])
    rim = {o: i for i, os_ in enumerate(src) for o in os_ if o < m}
    for s in ((1, -1) if cermin else (1,)):
        top, low = [], []
        for u, y in vs:
            o, d = (Vector((u * s, y, 2)), Vector((0, 0, -1))) if arah == "z" else (Vector((2 * s, y, u)), Vector((-s, 0, 0)))
            hit, n, *_ = tree.ray_cast(o, d)
            if hit is None:
                hit, n, *_ = tree.find_nearest(o + d * 1.7)
            if n.dot(d) > 0:
                n = -n
            top.append(np.array(hit) + np.array(n) * lift), low.append(np.array(hit) - np.array(n) * dalam)
        V = np.array(top + low)
        k = len(vs)
        F = [tuple(f) for f in fs] + [(rim[i], rim[i] + k, rim[(i + 1) % m] + k, rim[(i + 1) % m]) for i in range(m)]
        t = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][2]] - V[F[0][0]])
        if (t[2] if arah == "z" else t[0] * s) < 0:
            F = [f[::-1] for f in F]
        a.add((V, F, S.unwrap(V, F)), kind, ink=ink, sheet=True)


def roda(a, r_out, r_rim, w, spokes, disc=True, kind="besi", split=True):
    """Tyre with tread, alloy rim, hub and disc, centred on the origin, axle along x."""
    t = r_out - r_rim
    prof = [(r_rim - 0.004, -w * 0.32), (r_rim + t * 0.25, -w * 0.47), (r_rim + t * 0.6, -w * 0.49), (r_out - t * 0.14, -w * 0.36), (r_out - t * 0.03, -w * 0.18), (r_out, 0)]
    prof = prof + [(q, -z) for q, z in prof[-2::-1]]
    a.add(S.move(S.lathe(prof + [(r_rim - 0.004, w * 0.3), (r_rim - 0.004, -w * 0.3)], 56), turn=AX()), "karet", ink=0.004, sheet=False)
    for i in range(40):  # tread cuts
        q = i / 40 * math.tau
        for s in (-1, 1):
            c = lambda ang, x: A(x, math.cos(ang) * (r_out + 0.0008 - t * 0.5 * (abs(x) / (w * 0.5)) ** 2.6), math.sin(ang) * (r_out + 0.0008 - t * 0.5 * (abs(x) / (w * 0.5)) ** 2.6))
            a.add(bar(c(q + 0.04 * s, s * w * 0.07), c(q + 0.04 * s + 0.09, s * w * 0.34), 0.0045, 0.002, (0, math.cos(q), math.sin(q))), "plastik-hitam", ink=0)
    rim = [(r_rim - 0.016, -w * 0.3), (r_rim + 0.004, -w * 0.34), (r_rim + 0.006, -w * 0.29), (r_rim - 0.008, -w * 0.2), (r_rim - 0.012, 0)]
    a.add(S.move(S.lathe(rim + [(q, -z) for q, z in rim[-2::-1]] + [(r_rim - 0.024, w * 0.2), (r_rim - 0.024, -w * 0.2)], 48), turn=AX()), kind, ink=0.003)
    for i in range(spokes):
        q = i / spokes * math.tau
        for da in ((-0.17, 0.17) if split else (0,)):
            p0, p1 = A(0, math.cos(q), math.sin(q)) * 0.03, A(0, math.cos(q + da), math.sin(q + da)) * (r_rim - 0.014)
            a.add(balok(p0, p1, w * 0.26, 0.017 if split else 0.026, (1, 0, 0) if False else (0, -math.sin(q), math.cos(q)), 0.003), kind, ink=0.0025)
    a.add(S.move(S.lathe([(0, -w * 0.42), (0.03, -w * 0.42), (0.034, -w * 0.3), (0.034, w * 0.3), (0.03, w * 0.42), (0, w * 0.42)], 20), turn=AX()), kind, ink=0.003)
    if disc:
        x = -w * 0.5 - 0.012
        a.add(S.move(S.lathe([(0.055, -0.002), (0.095, -0.002), (0.095, 0.002), (0.055, 0.002)], 40), (x, 0, 0), AX()), "krom", ink=0.002)
        for i in range(5):
            q = i / 5 * math.tau
            a.add(bar((x, math.cos(q) * 0.025, math.sin(q) * 0.025), (x, math.cos(q + 0.3) * 0.06, math.sin(q + 0.3) * 0.06), 0.004, 0.012, (0, 1, 0)), "besi", ink=0.0015)
        for i in range(24):
            q = i / 24 * math.tau
            a.add(S.move(S.lathe([(0, -0.0026), (0.0035, -0.0026), (0.0035, 0.0026), (0, 0.0026)], 6), (x, math.cos(q) * (0.07 + 0.012 * (i % 3)), math.sin(q) * (0.07 + 0.012 * (i % 3))), AX()), "plastik-hitam", ink=0)


def spion(a, x, y, z, s):
    a.add(S.tube(S.bend([(x, y, z), (x + s * 0.03, y + 0.06, z + 0.01), (x + s * 0.075, y + 0.115, z + 0.0)], 0.03), 0.0055, 8), "plastik-hitam", ink=0.002)
    with a.di((x + s * 0.085, y + 0.155, z), turn=S.spin(math.radians(-8 * s))):
        V, F, UV = S.box((-0.062, -0.043, -0.02), (0.062, 0.043, 0.018), 0.017, 3)
        V = V * (1 + 0.25 * (V[:, :1] * s > 0) * np.abs(V[:, 1:2]) * A(0, 1, 0) * 3)
        a.add((V, F, UV), "plastik-hitam", ink=0.003)
        a.box((-0.052, -0.035, -0.0215), (0.052, 0.035, -0.0195), "krom", 0.0008, ink=0)


def tangan(a, y, z, x0, x1):
    """Grips with bar ends, levers, switches and hoses."""
    for s in (-1, 1):
        a.add(S.tube([(s * x0, y, z), (s * x1, y - 0.012, z - 0.035)], 0.011, 12), "besi", ink=0.002)
        d = unit(A(s * (x1 - x0), -0.012, -0.035))
        p = A(s * (x1 - 0.115), 0, 0) + A(0, y - 0.0075, z - 0.022)
        prof = [(0.0165, 0)] + [(0.0165 + 0.0018 * (i % 2), 0.008 + i * 0.0085) for i in range(12)] + [(0.0195, 0.112), (0.0195, 0.118), (0, 0.118)]
        a.add(S.move(S.lathe([(0, 0)] + prof, 18), p, S.facing(d)), "karet", ink=0.0025)
        a.add(S.move(S.lathe([(0, 0), (0.0155, 0), (0.0155, 0.016), (0.011, 0.024), (0, 0.024)], 16), p + d * 0.118, S.facing(d)), "besi", ink=0.002)
        a.add(S.move(S.box((-0.03, -0.021, -0.02), (0.02, 0.02, 0.022), 0.009, 2), p + d * -0.028, S.facing(UP)), "plastik-hitam", ink=0.0025)
        for i, k in enumerate(("plastik-merah" if s < 0 else "plastik-oranye", "plastik-abu")):
            a.box(p + d * -0.03 + A(-0.007, -0.012 + i * 0.016, -0.026), p + d * -0.03 + A(0.007, -0.002 + i * 0.016, -0.018), k, 0.002, ink=0.001)
        a.add(S.sweep([(-0.0035, -0.007), (0.0035, -0.007), (0.0035, 0.007), (-0.0035, 0.007)], S.bend([p + d * -0.02 + A(0, 0, 0.03), p + d * 0.03 + A(0, 0.0, 0.05), p + d * 0.13 + A(0, -0.004, 0.035)], 0.03), UP), "alumunium", ink=0.0018)
        a.lathe([(0, 0), (0.019, 0), (0.019, 0.022), (0, 0.022)], "plastik-hitam", p + d * -0.05 + A(0, 0.012, 0.028), 14, ink=0.002) if s < 0 else None
        a.add(S.tube(S.bend([p + d * -0.045 + A(0, 0, 0.03), A(s * 0.09, y + 0.01, z + 0.085), A(s * 0.05, y - 0.13, z + 0.045)], 0.05, 6), 0.0035, 6), "plastik-hitam", ink=0.0012)


def lampu_led(a, pts, w, kind="lampu", ink=0.0015):
    a.add(S.tube(cr(pts, 4), w, 8), kind, ink=ink)


def plat(a, y, z, miring, teks="AD 2145 KL"):
    with a.di((0, y, z), turn=np.stack([A(-1, 0, 0), A(0, math.cos(miring), math.sin(miring)), A(0, math.sin(miring), -math.cos(miring))], 1) if z < 0 else np.eye(3)):
        a.box((-0.125, -0.05, 0), (0.125, 0.05, 0.003), "putih", 0.001, ink=0.0025)
        p, _ = tulisan(teks, 0.066, 0.001, wide=0.215)
        a.add(S.move(p, (0, -0.012, 0.003)), "hitam-cat", ink=0, sheet=True)
        p, _ = tulisan("05.29", 0.026, 0.001, wide=0.08)
        a.add(S.move(p, (0, -0.042, 0.003)), "hitam-cat", ink=0, sheet=True)


def mesin(a, zb, r, w):
    """Swing-arm engine: finned cylinder, CVT cover on the left (+x seen from the front is its left), exhaust on the right."""
    L = 1  # rider's left = +x
    rows = [(0.262, zb + 0.335, 0.03, 0.045, 3), (0.27, zb + 0.28, 0.044, 0.085, 3), (0.275, zb + 0.15, 0.046, 0.085, 3), (r + 0.02, zb + 0.02, 0.044, 0.075, 2.6), (r + 0.015, zb - 0.07, 0.03, 0.04, 2.4)]
    a.add(loft(rows, 24, 6, x=0.135), "plastik-abu", ink=0.004)
    a.add(loft([(y, z, q * 0.5, t * 0.8, p) for y, z, q, t, p in rows], 24, 6, x=0.172), "plastik-hitam", ink=0.003)
    for i in range(6):
        a.add(bar((0.196, 0.24 + i * 0.012, zb + 0.13 + i * 0.012), (0.196, 0.24 + i * 0.012, zb + 0.25 - i * 0.004), 0.004, 0.005), "plastik-abu", ink=0.001)
    a.lathe([(0, 0), (0.028, 0), (0.028, 0.012), (0.02, 0.018), (0, 0.018)], "besi", (0.188, r + 0.02, zb + 0.02), 20, AX(), ink=0.002)
    a.box((-0.11, 0.2, zb + 0.16), (0.1, 0.35, zb + 0.36), "besi", 0.03, ink=0.004)
    for i in range(9):
        a.box((-0.07, 0.235, zb + 0.365 + i * 0.012), (0.07, 0.345, zb + 0.37 + i * 0.012), "alumunium", 0.002, ink=0.0015)
    a.lathe([(0, 0), (0.075, 0), (0.08, 0.01), (0.08, 0.03), (0.06, 0.04), (0, 0.042)], "plastik-hitam", (-0.105, 0.285, zb + 0.27), 26, S.facing((-1, 0, 0)), ink=0.003)
    for i in range(10):
        q = i / 10 * math.tau
        a.add(bar((-0.148, 0.285 + math.cos(q) * 0.018, zb + 0.27 + math.sin(q) * 0.018), (-0.148, 0.285 + math.cos(q) * 0.055, zb + 0.27 + math.sin(q) * 0.055), 0.003, 0.004), "besi", ink=0.0008)
    # exhaust
    a.add(S.tube(cr([(-0.03, 0.22, zb + 0.4), (-0.07, 0.17, zb + 0.36), (-0.1, 0.17, zb + 0.22), (-0.125, 0.215, zb + 0.1)], 5), 0.014, 12), "besi", ink=0.0025)
    d = unit(A(-0.02, 0.105, -0.34))
    with a.di((-0.135, 0.225, zb + 0.1), turn=S.facing(d)):
        a.lathe([(0, 0), (0.024, 0), (0.05, 0.05), (0.057, 0.1), (0.057, 0.33), (0.05, 0.36), (0.02, 0.37), (0.02, 0.35), (0, 0.35)], "plastik-hitam", sides=26, ink=0.004)
        a.lathe([(0.0, 0.36), (0.019, 0.36), (0.019, 0.392), (0.014, 0.392), (0.014, 0.365), (0, 0.365)], "krom", sides=16, ink=0.002)
    V, F, UV = loft([(0.245, zb + 0.06, 0.012, 0.035, 2.5), (0.275, zb - 0.02, 0.016, 0.045, 3), (0.31, zb - 0.13, 0.014, 0.042, 3), (0.325, zb - 0.19, 0.008, 0.025, 2.5)], 18, 5, x=-0.2)
    a.add((V, F, UV), "krom", ink=0.0025)
    for z in (0.0, -0.13):
        a.lathe([(0, 0), (0.006, 0), (0.006, 0.004), (0, 0.005)], "besi", (-0.215, 0.275 - z * 0.25, zb + z), 8, S.facing((-1, 0, 0)), ink=0.0008)


def pegas(a, p0, p1, r=0.028, w=0.0055, turns=9, tabung=None):
    p0, p1 = A(*p0), A(*p1)
    d = unit(p1 - p0)
    L = np.linalg.norm(p1 - p0)
    a.add(S.tube([p0, p1], 0.012, 12), "krom", ink=0.002), a.add(S.tube([p0, p0 + d * L * 0.42], 0.017, 12), "plastik-hitam", ink=0.002)
    u = unit(np.cross(d, A(0.2, 0.1, 1)))
    v = np.cross(d, u)
    n = turns * 14
    t = np.linspace(0, 1, n + 1)
    a.add(S.tube([p0 + d * L * (0.2 + 0.68 * q) + (u * math.cos(q * turns * math.tau) + v * math.sin(q * turns * math.tau)) * r for q in t], w, 7), tabung or "besi-merah", ink=0.0018)


def garpu(a, axle, top, w, r=0.0155):
    for s in (-1, 1):
        lo, hi = A(s * w, *axle), A(s * w * 0.95, *top)
        m = lo + (hi - lo) * 0.52
        a.add(S.tube([lo - unit(hi - lo) * 0.02, m], r * 1.35, 14), "plastik-hitam", ink=0.003), a.add(S.tube([m, hi], r * 0.95, 14), "krom", ink=0.002)
        a.lathe([(0, -0.012), (0.014, -0.012), (0.014, 0.012), (0, 0.012)], "besi", lo + A(s * 0.018, 0, 0), 6, AX(), ink=0.0015)
    a.box((-w - 0.02, top[0] - 0.03, top[1] - 0.025), (w + 0.02, top[0] + 0.01, top[1] + 0.03), "plastik-hitam", 0.01, ink=0.003)


def spakbor(a, c, R_, a0, a1, w, kind, t=0.006, taper=0.75):
    """Mudguard arc about the wheel centre c = (y, z), angles from straight up towards the front."""
    n = 26
    q = np.linspace(math.radians(a0), math.radians(a1), n)
    k = 9
    u = np.linspace(-1, 1, k)
    wide = w * (taper + (1 - taper) * np.sin(np.linspace(0.15, 0.85, n) * math.pi))
    P = np.zeros((2, n, k, 3))
    for side, off in ((0, t), (1, 0)):
        rad = R_ + off - 0.032 * np.abs(u) ** 2.6
        P[side, ..., 0] = u[None] * (wide[:, None] + (off if side == 0 else 0))
        P[side, ..., 1] = c[0] + np.cos(q)[:, None] * rad[None]
        P[side, ..., 2] = c[1] + np.sin(q)[:, None] * rad[None]
    V = P.reshape(-1, 3)
    i = lambda s, x, y: s * n * k + x * k + y
    F = [(i(0, x, y), i(0, x, y + 1), i(0, x + 1, y + 1), i(0, x + 1, y)) for x in range(n - 1) for y in range(k - 1)] + [(i(1, x, y), i(1, x + 1, y), i(1, x + 1, y + 1), i(1, x, y + 1)) for x in range(n - 1) for y in range(k - 1)]
    F += [(i(0, x, 0), i(0, x + 1, 0), i(1, x + 1, 0), i(1, x, 0)) for x in range(n - 1)] + [(i(0, x + 1, k - 1), i(0, x, k - 1), i(1, x, k - 1), i(1, x + 1, k - 1)) for x in range(n - 1)]
    F += [(i(0, 0, y + 1), i(0, 0, y), i(1, 0, y), i(1, 0, y + 1)) for y in range(k - 1)] + [(i(0, n - 1, y), i(0, n - 1, y + 1), i(1, n - 1, y + 1), i(1, n - 1, y)) for y in range(k - 1)]
    a.add((V, F, S.unwrap(V, F)), kind, ink=0.0035)


def standar(a, z):
    a.add(S.tube(S.bend([(0.09, 0.2, z), (0.13, 0.03, z - 0.05), (0.15, 0.015, z - 0.09)], 0.03), 0.009, 10), "besi", ink=0.002)
    for s in (-1, 1):
        a.add(S.tube([(s * 0.05, 0.19, z - 0.1), (s * 0.11, 0.06, z - 0.21), (s * 0.14, 0.055, z - 0.25)], 0.01, 10), "besi", ink=0.002)


def beat():
    a = Aset("motor-beat", 301)
    zf, zb = 0.655, -0.601
    rf, rb = 0.25, 0.259
    # lower frame, floor and tunnel
    a.add(loft([(0.245, 0.34, 0.05, 0.02, 3), (0.215, 0.24, 0.11, 0.035, 3.4), (0.215, 0.05, 0.13, 0.04, 3.6), (0.24, -0.12, 0.12, 0.05, 3)], 26, 7), "plastik-hitam", ink=0.004)
    V, F, UV = S.box((-0.165, 0.282, -0.14), (0.165, 0.312, 0.3), 0.012, 2)
    a.add((V, F, UV), "plastik-hitam", ink=0.004)
    for i in range(9):  # grip ribs in the floor
        a.box((-0.135, 0.312, -0.09 + i * 0.04), (0.135, 0.3165, -0.076 + i * 0.04), "karet", 0.0015, ink=0.0008)
    for s in (-1, 1):  # coloured floor sides
        a.add(loft([(0.3, 0.33, 0.012, 0.028, 3), (0.287, 0.2, 0.013, 0.03, 3), (0.29, 0.0, 0.013, 0.032, 3), (0.33, -0.15, 0.014, 0.045, 3)], 16, 6, x=s * 0.168), "cat-motor", ink=0.0035)
    # front apron: narrow nose, sharp shoulders, headlight in it
    muka = loft([(0.935, 0.335, 0.06, 0.03, 2.4), (0.89, 0.385, 0.125, 0.052, 2.5), (0.81, 0.44, 0.185, 0.07, 2.3), (0.71, 0.468, 0.205, 0.078, 2.2), (0.58, 0.43, 0.176, 0.062, 2.3), (0.44, 0.37, 0.145, 0.045, 2.6), (0.3, 0.325, 0.125, 0.03, 3)], 44, 9)
    a.add(muka, "cat-motor", ink=0.0045)
    a.add(loft([(0.905, 0.30, 0.085, 0.022, 3), (0.78, 0.352, 0.168, 0.03, 3.4), (0.62, 0.362, 0.176, 0.03, 3.4), (0.45, 0.325, 0.158, 0.026, 3.4), (0.315, 0.275, 0.15, 0.02, 3.4)], 28, 7), "plastik-hitam", ink=0.004)
    a.box((-0.11, 0.56, 0.305), (0.11, 0.66, 0.33), "plastik-abu", 0.012, ink=0.0025)  # front pocket
    a.box((-0.1, 0.6, 0.302), (0.1, 0.645, 0.306), "plastik-hitam", 0.004, ink=0.001)
    a.lathe([(0, 0), (0.02, 0), (0.02, 0.006), (0.012, 0.012), (0, 0.012)], "krom", (0.09, 0.74, 0.318), 16, S.facing((0, 0.2, -1)), ink=0.0015)
    a.box((-0.012, 0.7, 0.29), (0.012, 0.745, 0.325), "besi", 0.004, ink=0.0015)
    # face: a wide V of a headlight between dark brows, indicators at its tips, sharp coloured wings below
    tempel(a, muka, [(0, 0.845), (0.07, 0.85), (0.15, 0.872), (0.176, 0.845), (0.172, 0.775), (0.12, 0.7), (0.05, 0.66), (0, 0.655)], "z", 0.003, "plastik-hitam")
    tempel(a, muka, [(0, 0.822), (0.06, 0.826), (0.128, 0.842), (0.13, 0.785), (0.09, 0.722), (0.035, 0.688), (0, 0.684)], "z", 0.007, "lampu")
    tempel(a, muka, [(0.0, 0.76), (0.012, 0.76), (0.012, 0.822), (0.0, 0.822)], "z", 0.0085, "plastik-hitam", 0.001)
    tempel(a, muka, [(0.138, 0.848), (0.156, 0.855), (0.168, 0.84), (0.166, 0.785), (0.143, 0.752), (0.138, 0.782)], "z", 0.008, "lampu-oranye", 0.0015)
    tempel(a, muka, [(0.03, 0.676), (0.095, 0.705), (0.128, 0.75), (0.122, 0.754), (0.09, 0.713), (0.03, 0.686)], "z", 0.0085, "putih", 0.0008)
    tempel(a, muka, [(0, 0.63), (0.05, 0.635), (0.085, 0.57), (0.066, 0.42), (0.03, 0.36), (0, 0.355)], "z", 0.004, "plastik-hitam")
    for i in range(5):
        tempel(a, muka, [(0, 0.58 - i * 0.035), (0.055 - i * 0.004, 0.588 - i * 0.035), (0.055 - i * 0.004, 0.58 - i * 0.035), (0, 0.572 - i * 0.035)], "z", 0.0085, "plastik-abu", 0.0008)
    tempel(a, muka, [(0.095, 0.655), (0.165, 0.735), (0.186, 0.72), (0.16, 0.6), (0.13, 0.47), (0.105, 0.4), (0.098, 0.44), (0.112, 0.57)], "z", 0.005, "cat-motor2", 0.0022)
    tempel(a, muka, [(0.118, 0.655), (0.165, 0.708), (0.172, 0.695), (0.128, 0.53), (0.122, 0.55)], "z", 0.0085, "putih", 0.0012)
    p, _ = tulisan("BeAT", 0.03, 0.001, wide=0.07)
    a.add(S.move(p, (0, 0.6, 0.512), np.stack([A(1, 0, 0), unit(A(0, 1, 0.22)), unit(A(0, -0.22, 1))], 1)), "krom", ink=0, sheet=True)
    # body under the seat
    a.add(loft([(0.3, -0.13, 0.12, 0.06, 3), (0.46, -0.12, 0.125, 0.07, 3), (0.6, -0.1, 0.12, 0.075, 3), (0.695, -0.09, 0.1, 0.07, 2.8)], 30, 6), "plastik-hitam", ink=0.004)
    badan = loft([(0.42, -0.11, 0.1, 0.05, 2.6), (0.5, -0.19, 0.14, 0.1, 2.5), (0.585, -0.34, 0.165, 0.125, 2.4), (0.65, -0.53, 0.168, 0.1, 2.3), (0.722, -0.72, 0.135, 0.07, 2.3), (0.785, -0.88, 0.08, 0.04, 2.2), (0.81, -0.965, 0.035, 0.015, 2.1)], 40, 9)
    a.add(badan, "cat-motor", ink=0.0045)
    # flank: dark wedge below, a slash of colour, white edge
    tempel(a, badan, [(-0.12, 0.4), (-0.2, 0.44), (-0.4, 0.545), (-0.66, 0.645), (-0.86, 0.745), (-0.7, 0.665), (-0.44, 0.5), (-0.3, 0.43), (-0.2, 0.395)], "x", 0.005, "plastik-hitam", 0.0025)
    tempel(a, badan, [(-0.15, 0.51), (-0.26, 0.565), (-0.42, 0.6), (-0.62, 0.67), (-0.8, 0.765), (-0.62, 0.7), (-0.42, 0.645), (-0.26, 0.61)], "x", 0.004, "cat-motor2", 0.002)
    tempel(a, badan, [(-0.18, 0.505), (-0.32, 0.553), (-0.56, 0.625), (-0.56, 0.633), (-0.32, 0.563)], "x", 0.0065, "putih", 0.0008)
    for s in (-1, 1):
        p, _ = tulisan("BeAT", 0.06, 0.002, wide=0.15)
        with a.di((s * 0.1745, 0.545, -0.4), turn=S.spin(s * math.pi / 2) @ np.array([[math.cos(0.3 * s), -math.sin(0.3 * s), 0], [math.sin(0.3 * s), math.cos(0.3 * s), 0], [0, 0, 1.0]])):
            a.add(p, "putih", ink=0, sheet=True)
    a.add(loft([(0.44, -0.3, 0.12, 0.05, 3), (0.5, -0.5, 0.125, 0.045, 3), (0.6, -0.72, 0.09, 0.035, 3)], 24, 6), "plastik-hitam", ink=0.003)
    # seat: one step, stitched edge
    a.add(loft([(0.735, -0.02, 0.06, 0.02, 2.6), (0.738, -0.09, 0.11, 0.04, 2.8), (0.728, -0.3, 0.145, 0.045, 2.8), (0.74, -0.44, 0.145, 0.042, 2.8), (0.785, -0.56, 0.132, 0.042, 2.8), (0.805, -0.72, 0.11, 0.036, 2.7), (0.815, -0.83, 0.07, 0.02, 2.4)], 30, 8), "jok", ink=0.0045)
    for s in (-1, 1):  # grab rail
        a.add(S.tube(cr([(s * 0.12, 0.745, -0.62), (s * 0.155, 0.775, -0.74), (s * 0.125, 0.815, -0.9), (s * 0.05, 0.825, -0.955), (0, 0.826, -0.965)], 5), 0.0115, 12), "besi", ink=0.0028)
    # tail: light, signals, plate holder, hugger
    a.add(loft([(0.74, -0.93, 0.07, 0.022, 2.6), (0.71, -0.945, 0.09, 0.026, 2.6), (0.675, -0.935, 0.06, 0.018, 2.4)], 24, 6), "lampu-merah", ink=0.0028)
    for s in (-1, 1):
        a.add(S.move(S.box((-0.036, -0.014, -0.016), (0.036, 0.014, 0.016), 0.008, 2), (s * 0.115, 0.695, -0.905), S.spin(s * -0.7)), "lampu-oranye", ink=0.002)
    a.add(loft([(0.73, -0.84, 0.065, 0.02, 3), (0.65, -0.905, 0.06, 0.016, 3), (0.55, -0.96, 0.055, 0.01, 3), (0.42, -1.0, 0.06, 0.007, 3)], 20, 5), "plastik-hitam", ink=0.003)
    plat(a, 0.56, -0.988, 0.35)
    a.box((-0.03, 0.47, -1.012), (0.03, 0.49, -1.0), "lampu-merah", 0.003, ink=0.0015)
    spakbor(a, (rb, zb), rb + 0.022, 20, 95, 0.062, "plastik-hitam")
    mesin(a, zb, rb, 0.09)
    pegas(a, (0.12, 0.29, zb - 0.03), (0.125, 0.56, zb + 0.06))
    standar(a, -0.05)
    a.box((0.03, 0.26, zb + 0.1), (0.075, 0.38, zb + 0.24), "plastik-hitam", 0.015, ink=0.0025)
    a.grup("setang")
    # handlebar cover with the instrument
    a.add(loft([(0.955, 0.36, 0.07, 0.035, 2.8), (0.985, 0.345, 0.15, 0.05, 2.8), (1.015, 0.31, 0.13, 0.04, 2.8), (1.025, 0.265, 0.07, 0.018, 2.6)], 30, 6), "cat-motor", ink=0.004)
    a.add(loft([(0.965, 0.3, 0.135, 0.035, 2.8), (1.0, 0.27, 0.125, 0.03, 2.8), (1.015, 0.25, 0.09, 0.015, 2.6)], 26, 5), "plastik-hitam", ink=0.003)
    with a.di((0, 1.032, 0.272), turn=np.stack([A(-1, 0, 0), unit(A(0, 0.55, 0.83)), unit(A(0, 0.83, -0.55))], 1)):
        a.box((-0.09, -0.037, -0.01), (0.09, 0.037, 0.004), "plastik-hitam", 0.012, ink=0.002)
        a.lathe([(0, 0.004), (0.031, 0.004), (0.031, 0.006), (0, 0.006)], "putih", (-0.025, 0, 0), 26, S.facing((0, 0, 1)), ink=0.001)
        for i in range(9):
            q = -2.2 + i * 0.55
            a.add(bar((-0.025 + math.sin(q) * 0.023, math.cos(q) * 0.023, 0.0065), (-0.025 + math.sin(q) * 0.029, math.cos(q) * 0.029, 0.0065), 0.0016, 0.001, (0, 0, 1)), "hitam-cat", ink=0)
        a.add(bar((-0.025, 0, 0.0075), (-0.041, -0.013, 0.0075), 0.002, 0.001, (0, 0, 1)), "merah", ink=0)
        a.box((0.02, -0.02, 0.004), (0.07, 0.016, 0.006), "hijau-muda", 0.001, ink=0.001)
    tangan(a, 0.99, 0.31, 0.12, 0.32)
    for s in (-1, 1):
        spion(a, s * 0.19, 1.0, 0.315, s)
    garpu(a, (rf, zf), (0.6, 0.475), 0.062)
    a.add(S.tube([(0, 0.58, 0.485), (0, 0.97, 0.315)], 0.02, 14), "besi", ink=0.002)
    spakbor(a, (rf, zf), rf + 0.02, -100, 40, 0.066, "cat-motor", 0.007, 0.7)
    a.box((-0.088, 0.29, zf - 0.105), (-0.062, 0.36, zf - 0.05), "besi-merah", 0.008, ink=0.002)  # caliper
    a.add(S.tube(cr([(-0.075, 0.35, zf - 0.08), (-0.09, 0.5, zf - 0.12), (-0.05, 0.62, zf - 0.17)], 5), 0.004, 6), "plastik-hitam", ink=0.001)
    a.grup("roda-depan")
    with a.di((0, rf, zf)):
        roda(a, rf, 0.178, 0.08, 6)
    a.grup("roda-belakang")
    with a.di((0, rb, zb)):
        roda(a, rb, 0.178, 0.09, 6, disc=False)
        a.add(S.move(S.lathe([(0, -0.05), (0.066, -0.05), (0.07, -0.02), (0.07, 0.02), (0, 0.02)], 26), turn=AX()), "besi", ink=0.002)
    simpan(a, reach=0.35, near=0.05, n_rays=26)


def nmax():
    a = Aset("motor-nmax", 302)
    zf, zb = 0.68, -0.66
    rf, rb = 0.242, 0.256
    # big spine between the foot boards
    punggung = loft([(0.53, 0.4, 0.1, 0.12, 2.8), (0.49, 0.24, 0.092, 0.125, 2.8), (0.5, 0.06, 0.09, 0.13, 2.8), (0.565, -0.08, 0.105, 0.14, 2.8), (0.62, -0.18, 0.12, 0.13, 2.8)], 34, 8)
    a.add(punggung, "cat-motor2", ink=0.0045)
    a.add(loft([(0.672, 0.34, 0.045, 0.006, 3), (0.624, 0.22, 0.052, 0.008, 3), (0.632, 0.06, 0.055, 0.009, 3), (0.672, -0.03, 0.045, 0.006, 3)], 18, 6), "plastik-abu", ink=0.0025)
    a.box((-0.02, 0.632, 0.13), (0.02, 0.645, 0.17), "krom", 0.003, ink=0.0015)
    a.add(loft([(0.23, 0.42, 0.07, 0.03, 3), (0.2, 0.28, 0.14, 0.045, 3.4), (0.2, 0.05, 0.16, 0.05, 3.6), (0.24, -0.2, 0.14, 0.06, 3)], 28, 7), "plastik-hitam", ink=0.004)
    for s in (-1, 1):  # foot boards rising at the front, rubber mats, coloured skirts
        a.add(loft([(0.5, 0.445, 0.05, 0.012, 4), (0.42, 0.4, 0.064, 0.014, 4), (0.325, 0.33, 0.07, 0.016, 4), (0.3, 0.2, 0.072, 0.016, 4), (0.3, -0.05, 0.072, 0.016, 4), (0.325, -0.2, 0.06, 0.014, 4)], 20, 7, x=s * 0.158), "plastik-hitam", ink=0.0035)
        for i in range(8):
            a.box((s * 0.158 - 0.05, 0.317, -0.03 + i * 0.03), (s * 0.158 + 0.05, 0.3215, -0.018 + i * 0.03), "karet", 0.0015, ink=0.0008)
        a.add(loft([(0.46, 0.44, 0.012, 0.04, 2.8), (0.33, 0.355, 0.016, 0.045, 2.8), (0.285, 0.2, 0.018, 0.045, 2.8), (0.285, 0.0, 0.018, 0.045, 2.8), (0.315, -0.18, 0.018, 0.05, 2.8), (0.39, -0.32, 0.012, 0.04, 2.6)], 20, 8, x=s * 0.215), "cat-motor", ink=0.004)
        a.add(loft([(0.262, 0.32, 0.01, 0.018, 2.8), (0.232, 0.2, 0.012, 0.02, 2.8), (0.235, 0.0, 0.012, 0.02, 2.8), (0.27, -0.2, 0.01, 0.016, 2.8)], 16, 7, x=s * 0.2), "plastik-hitam", ink=0.003)
    # front: wide face
    muka = loft([(1.02, 0.36, 0.09, 0.025, 2.6), (0.96, 0.42, 0.165, 0.058, 2.5), (0.86, 0.485, 0.225, 0.086, 2.3), (0.74, 0.515, 0.24, 0.09, 2.2), (0.6, 0.49, 0.205, 0.075, 2.3), (0.45, 0.43, 0.16, 0.052, 2.6), (0.33, 0.39, 0.12, 0.028, 3)], 46, 9)
    a.add(muka, "cat-motor", ink=0.005)
    a.add(loft([(0.99, 0.325, 0.12, 0.025, 3), (0.86, 0.385, 0.215, 0.04, 3.4), (0.68, 0.4, 0.222, 0.04, 3.4), (0.5, 0.375, 0.185, 0.035, 3.4)], 30, 7), "plastik-hitam", ink=0.004)
    for s in (-1, 1):
        a.box((s * 0.105 - 0.055, 0.7, 0.348), (s * 0.105 + 0.055, 0.8, 0.366), "plastik-abu", 0.012, ink=0.0025)
    # face: two narrow slanted lamps in one dark mask, light bars under them, a deep dark chin and silver cheek blades
    tempel(a, muka, [(0, 0.915), (0.05, 0.92), (0.14, 0.945), (0.205, 0.95), (0.215, 0.885), (0.17, 0.8), (0.11, 0.745), (0.05, 0.735), (0.03, 0.69), (0, 0.685)], "z", 0.003, "plastik-hitam", 0.0025)
    tempel(a, muka, [(0.036, 0.848), (0.1, 0.872), (0.182, 0.922), (0.19, 0.885), (0.15, 0.825), (0.1, 0.795), (0.046, 0.795)], "z", 0.007, "lampu", 0.002)
    tempel(a, muka, [(0.098, 0.8), (0.106, 0.8), (0.112, 0.876), (0.104, 0.872)], "z", 0.0085, "plastik-hitam", 0.0008)
    tempel(a, muka, [(0.04, 0.765), (0.108, 0.768), (0.165, 0.815), (0.202, 0.88), (0.196, 0.88), (0.158, 0.822), (0.104, 0.779), (0.04, 0.777)], "z", 0.009, "putih", 0.0008)
    tempel(a, muka, [(0.0, 0.66), (0.03, 0.665), (0.085, 0.71), (0.12, 0.66), (0.1, 0.55), (0.055, 0.43), (0, 0.405)], "z", 0.004, "plastik-hitam", 0.0025)
    for i in range(6):
        tempel(a, muka, [(0, 0.63 - i * 0.036), (0.072 - i * 0.006, 0.642 - i * 0.036), (0.072 - i * 0.006, 0.634 - i * 0.036), (0, 0.621 - i * 0.036)], "z", 0.009, "plastik-abu", 0.0008)
    tempel(a, muka, [(0.135, 0.7), (0.205, 0.8), (0.226, 0.77), (0.205, 0.65), (0.16, 0.52), (0.122, 0.44), (0.118, 0.48), (0.145, 0.6)], "z", 0.005, "cat-motor2", 0.0022)
    tempel(a, muka, [(0.15, 0.69), (0.205, 0.772), (0.212, 0.755), (0.175, 0.64), (0.158, 0.6)], "z", 0.0085, "krom", 0.0012)
    tempel(a, muka, [(0.168, 0.655), (0.205, 0.725), (0.208, 0.7), (0.19, 0.645)], "z", 0.012, "lampu-oranye", 0.0015)
    a.lathe([(0, 0), (0.026, 0), (0.026, 0.004), (0.02, 0.007), (0, 0.007)], "krom", (0, 0.955, 0.488), 24, S.facing((0, 0.45, 1)), ink=0.0015)
    # windscreen: smoked, curved, leaning back
    n, m = 13, 8
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(0, 1, m))
    P = np.stack([u * (0.15 + 0.035 * np.sin(v * 2.4) - 0.05 * v**3), 0.975 + 0.25 * v - 0.05 * v * u**2, 0.462 - 0.13 * v - 0.075 * u**2 * (1 - 0.3 * v)], -1).reshape(-1, 3)
    q = np.arange(n * m).reshape(m, n)
    F = [tuple(f) for f in np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4).tolist()]
    a.add((P, F, S.unwrap(P, F)), "kaca", ink=0.0025, sheet=True), a.add((P - A(0, 0, 0.004), [f[::-1] for f in F], S.unwrap(P, F)), "kaca", ink=0.0025, sheet=True)
    for x in (-0.1, 0.1):
        a.lathe([(0, 0), (0.008, 0), (0.008, 0.004), (0, 0.006)], "besi", (x, 0.985, 0.42 + 0.005), 10, S.facing((0, 0.4, 1)), ink=0.001)
    # rear body: broad, rising to a sharp tail
    badan = loft([(0.44, -0.14, 0.12, 0.05, 2.6), (0.53, -0.22, 0.165, 0.12, 2.5), (0.61, -0.38, 0.188, 0.145, 2.4), (0.685, -0.58, 0.19, 0.115, 2.3), (0.765, -0.78, 0.15, 0.075, 2.3), (0.83, -0.94, 0.09, 0.042, 2.2), (0.855, -1.015, 0.045, 0.018, 2.1)], 42, 9)
    a.add(badan, "cat-motor", ink=0.005)
    # flank: the boomerang, dark lower half, silver line
    tempel(a, badan, [(-0.15, 0.4), (-0.24, 0.41), (-0.38, 0.475), (-0.58, 0.575), (-0.8, 0.7), (-0.95, 0.8), (-0.72, 0.715), (-0.5, 0.62), (-0.34, 0.55), (-0.22, 0.5)], "x", 0.005, "plastik-hitam", 0.0025)
    tempel(a, badan, [(-0.13, 0.5), (-0.2, 0.545), (-0.36, 0.6), (-0.56, 0.68), (-0.78, 0.775), (-0.56, 0.735), (-0.34, 0.665), (-0.2, 0.61)], "x", 0.006, "cat-motor2", 0.0022)
    tempel(a, badan, [(-0.17, 0.527), (-0.34, 0.583), (-0.55, 0.668), (-0.55, 0.677), (-0.34, 0.594)], "x", 0.0085, "krom", 0.0008)
    for s in (-1, 1):
        p, _ = tulisan("NMAX", 0.055, 0.002, wide=0.17)
        with a.di((s * 0.2015, 0.625, -0.42), turn=S.spin(s * math.pi / 2) @ np.array([[math.cos(0.33 * s), -math.sin(0.33 * s), 0], [math.sin(0.33 * s), math.cos(0.33 * s), 0], [0, 0, 1.0]])):
            a.add(p, "krom", ink=0, sheet=True)
    # long stepped seat
    a.add(loft([(0.725, -0.04, 0.07, 0.025, 2.6), (0.75, -0.12, 0.125, 0.045, 2.8), (0.752, -0.28, 0.165, 0.052, 2.8), (0.765, -0.42, 0.165, 0.052, 2.8), (0.835, -0.52, 0.15, 0.055, 2.8), (0.858, -0.7, 0.135, 0.048, 2.8), (0.87, -0.88, 0.1, 0.028, 2.5)], 32, 8), "jok", ink=0.005)
    for s in (-1, 1):
        a.add(loft([(0.79, -0.62, 0.011, 0.013, 2.6), (0.825, -0.75, 0.013, 0.015, 2.6), (0.875, -0.93, 0.013, 0.014, 2.6), (0.9, -1.0, 0.01, 0.01, 2.4)], 14, 6, x=s * 0.162), "besi", ink=0.0028)
    a.add(loft([(0.795, -0.975, 0.055, 0.018, 2.6), (0.765, -0.985, 0.085, 0.022, 2.6), (0.725, -0.965, 0.05, 0.014, 2.4)], 24, 6), "lampu-merah", ink=0.0028)
    for s in (-1, 1):
        lampu_led(a, [(s * 0.04, 0.8, -0.997), (s * 0.11, 0.79, -0.96), (s * 0.145, 0.765, -0.9)], 0.007, "lampu-merah")
        a.add(S.move(S.box((-0.034, -0.011, -0.014), (0.034, 0.011, 0.014), 0.007, 2), (s * 0.12, 0.7, -0.955), S.spin(s * -0.7)), "lampu-oranye", ink=0.002)
    a.add(loft([(0.78, -0.87, 0.075, 0.022, 3), (0.7, -0.95, 0.072, 0.018, 3), (0.6, -1.0, 0.065, 0.011, 3), (0.44, -1.045, 0.07, 0.008, 3)], 20, 5), "plastik-hitam", ink=0.003)
    plat(a, 0.6, -1.03, 0.33, "AD 6703 RV")
    spakbor(a, (rb, zb), rb + 0.024, 10, 100, 0.082, "plastik-hitam")
    mesin(a, zb, rb, 0.13)
    for s in (-1, 1):  # twin shocks with gas cans
        pegas(a, (s * 0.15, 0.3, zb - 0.02), (s * 0.15, 0.6, zb + 0.07), 0.029, 0.006, 9, "besi-kuning")
        a.lathe([(0, 0), (0.018, 0), (0.018, 0.1), (0, 0.104)], "kuningan", (s * 0.15, 0.47, zb - 0.02), 14, S.facing(unit(A(0, 0.95, 0.3))), ink=0.0018)
    standar(a, -0.08)
    a.add(loft([(0.36, -0.36, 0.13, 0.05, 3), (0.42, -0.5, 0.13, 0.05, 3)], 20, 5), "plastik-hitam", ink=0.003)
    a.grup("setang")
    a.add(loft([(1.0, 0.33, 0.06, 0.03, 2.8), (1.03, 0.3, 0.1, 0.034, 2.8), (1.045, 0.25, 0.07, 0.018, 2.6)], 26, 6), "plastik-hitam", ink=0.0035)
    with a.di((0, 1.06, 0.29), turn=np.stack([A(-1, 0, 0), unit(A(0, 0.6, 0.8)), unit(A(0, 0.8, -0.6))], 1)):
        a.box((-0.07, -0.05, -0.01), (0.07, 0.05, 0.006), "plastik-hitam", 0.012, ink=0.002), a.box((-0.055, -0.036, 0.006), (0.055, 0.036, 0.0075), "biru-muda", 0.001, ink=0.001)
        p, _ = tulisan("42", 0.045, 0.0006, wide=0.05)
        a.add(S.move(p, (0, -0.012, 0.0076)), "hitam-cat", ink=0, sheet=True)
    tangan(a, 1.045, 0.29, 0.06, 0.355)
    for s in (-1, 1):
        spion(a, s * 0.2, 1.045, 0.29, s)
        a.add(S.tube(cr([(0, 1.0, 0.31), (s * 0.06, 1.04, 0.3), (s * 0.13, 1.055, 0.29), (s * 0.24, 1.043, 0.275)], 4), 0.0115, 12), "besi", ink=0.002)
    garpu(a, (rf, zf), (0.63, 0.5), 0.082, 0.0175)
    a.add(S.tube([(0, 0.6, 0.51), (0, 1.01, 0.32)], 0.022, 14), "besi", ink=0.002)
    spakbor(a, (rf, zf), rf + 0.022, -105, 38, 0.084, "cat-motor", 0.008, 0.72)
    a.box((-0.108, 0.27, zf - 0.115), (-0.076, 0.35, zf - 0.055), "besi", 0.009, ink=0.002)
    a.add(S.tube(cr([(-0.092, 0.34, zf - 0.09), (-0.11, 0.5, zf - 0.12), (-0.06, 0.64, zf - 0.17)], 5), 0.004, 6), "plastik-hitam", ink=0.001)
    a.grup("roda-depan")
    with a.di((0, rf, zf)):
        roda(a, rf, 0.165, 0.11, 5)
    a.grup("roda-belakang")
    with a.di((0, rb, zb)):
        roda(a, rb, 0.165, 0.13, 5)
    simpan(a, reach=0.35, near=0.05, n_rays=26)


jalankan({"beat": beat, "nmax": nmax})
