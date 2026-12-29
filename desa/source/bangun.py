"""Building blocks above the kit: whole sides with their windows and doors, floors, ceilings and roofs."""
import kit
from kit import *
from perabot import *


def sisi(a, p0, p1, H, bukaan=(), y0=0.3, **kw):
    """Wall with everything in it. bukaan: (kind, u centre, width, height, sill, style, options); kind j window, p door,
    r pierced blocks, k just a hole."""
    holes = [(u - w / 2, v, u + w / 2, v + h) for _, u, w, h, v, *_ in bukaan]
    f = dinding(a, p0, p1, H, y0, lubang=holes, **kw)
    for t, u, w, h, v, *rest in bukaan:
        gaya, opt = (rest + [None, {}])[0], (rest[1] if len(rest) > 1 else {})
        with f.di(u, v):
            if t == "j":
                jendela(a, w, h, gaya or "kaca", **opt)
            elif t == "p":
                pintu(a, w, h, gaya or "panel", **opt)
            elif t == "r":
                roster(a, w, h, t=0.12)
    return f


def alas(a, x0, x1, z0, z1, y=0.3, kind="semen", lantai_="keramik-putih", grow=0.12, dirt=0.3):
    """Raised floor with its plinth."""
    pelat(a, (x0 - grow, 0, z0 - grow), (x1 + grow, y - 0.02, z1 + grow), kind, dirt=dirt)
    a.add(lembar((x0 - grow, 0.01, z0 - grow), (x1 + grow, 0.01, z0 - grow), (x1 + grow, 0.01, z1 + grow), (x0 - grow, 0.01, z1 + grow), 3), kind, sheet=True, ink=0)
    lantai(a, x0 - 0.02, x1 + 0.02, z0 - 0.02, z1 + 0.02, y, lantai_)


def langit(a, x0, x1, z0, z1, y, kind="plafon"):
    a.add(lembar((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), 0.6), kind, sheet=True, ink=0)


def atap_limasan(a, x0, x1, z0, z1, H, tinggi, over=0.8, kind="genteng", kayu="jati-tua", lis="kusen", usuk=0.55, sel=None):
    """Hip roof over a rectangle; the ridge runs along the longer side."""
    w, d = x1 - x0, z1 - z0
    half = min(w, d) / 2
    pitch = tinggi / half
    y0, y1 = H + 0.03 - over * pitch, H + 0.03 + tinggi
    lo = (x0 - over, x1 + over, z0 - over, z1 + over)
    m = 0.0
    hi = (x0 + half - m, x1 - half + m, (z0 + z1) / 2, (z0 + z1) / 2) if w >= d else ((x0 + x1) / 2, (x0 + x1) / 2, z0 + half, z1 - half)
    if sel:
        hi = sel
    for p in perisai(lo, y0, hi, y1):
        genteng(a, p, kind), kaso(a, p, kayu, usuk=usuk), lisplang(a, p[0], p[1], lis)
    for p, q in jurai(lo, y0, hi, y1):
        bubungan(a, p, q, kind)
    if np.hypot(hi[1] - hi[0], hi[3] - hi[2]) > 0.3:
        bubungan(a, (hi[0], y1, hi[2]), (hi[1], y1, hi[3]), kind)
    return y0, y1


def atap_pelana(a, x0, x1, z0, z1, H, tinggi, over=0.7, kind="genteng", kayu="jati-tua", lis="kusen", usuk=0.55, sisi_=0.45, arah="x"):
    """Gable roof with its ridge along x (arah "z": turned)."""
    if arah == "z":
        with a.di(((x0 + x1) / 2, 0, (z0 + z1) / 2), 90):
            return atap_pelana(a, -(z1 - z0) / 2, (z1 - z0) / 2, -(x1 - x0) / 2, (x1 - x0) / 2, H, tinggi, over, kind, kayu, lis, usuk, sisi_)
    pitch = tinggi / ((z1 - z0) / 2)
    y0 = H + 0.03 - over * pitch
    for p in pelana(x0 - sisi_, x1 + sisi_, z0 - over, z1 + over, y0, tinggi + over * pitch):
        genteng(a, p, kind) if kind.startswith("genteng") else gelombang(a, p, kind)
        kaso(a, p, kayu, usuk=usuk, alas=kind.startswith("genteng"), reng=0.25 if kind.startswith("genteng") else 0), lisplang(a, p[0], p[1], lis)
        for q0, q1 in ((p[0], p[3]), (p[1], p[2])):  # barge boards
            s = -1 if q0[0] < (x0 + x1) / 2 else 1
            up = unit(np.cross(q1 - q0, A(1, 0, 0)))
            up = up if up[1] > 0 else -up
            a.add(S.sweep([(-0.012, -0.12), (0.012, -0.12), (0.012, 0.09), (-0.012, 0.09)], [q0 + A(s * 0.015, 0, 0), q1 + A(s * 0.015, 0, 0)], up), lis, ink=0.005, dirt=0.15)
    if kind.startswith("genteng"):
        bubungan(a, (x0 - sisi_, H + 0.03 + tinggi, (z0 + z1) / 2), (x1 + sisi_, H + 0.03 + tinggi, (z0 + z1) / 2), kind)
    else:
        a.add(S.sweep([(-0.24, -0.12), (0, 0), (0.24, -0.12), (0.24, -0.1), (0, 0.025), (-0.24, -0.1)], [(x0 - sisi_, H + 0.09 + tinggi, (z0 + z1) / 2), (x1 + sisi_, H + 0.09 + tinggi, (z0 + z1) / 2)], UP), kind, ink=0.005, dirt=0.2)
    return y0


def atap_sandar(a, x0, x1, z0, z1, y_belakang, y_depan, kind="genteng", kayu="jati-tua", lis="kusen", sisi_=0.25, usuk=0.55):
    """Lean-to: high at z0 (the wall), low at z1."""
    p = (A(x0 - sisi_, y_depan, z1), A(x1 + sisi_, y_depan, z1), A(x1 + sisi_, y_belakang, z0), A(x0 - sisi_, y_belakang, z0))
    if kind.startswith("genteng"):
        genteng(a, p, kind), kaso(a, p, kayu, usuk=usuk)
    else:
        gelombang(a, p, kind), kaso(a, p, kayu, usuk=0.8, reng=0, alas=False)
    lisplang(a, p[0], p[1], lis)
    for q0, q1, s in ((p[0], p[3], -1), (p[1], p[2], 1)):
        up = unit(np.cross(q1 - q0, A(1, 0, 0)))
        up = up if up[1] > 0 else -up
        a.add(S.sweep([(-0.012, -0.1), (0.012, -0.1), (0.012, 0.1), (-0.012, 0.1)], [q0 + A(s * 0.015, 0, 0), q1 + A(s * 0.015, 0, 0)], up), lis, ink=0.005, dirt=0.15)


def gunungan(H, tinggi, D):
    """Gable outline for `dinding`: height above y0 along the wall, for a wall of length D."""
    return lambda u: H + tinggi * (1 - abs(u - D / 2) / (D / 2)) - 0.02


def soko(a, x, z, y0, y1, w=0.13, kind="jati", umpak="batu-gelap"):
    """Wooden post on a tapered stone base."""
    if umpak:
        V, F, UV = S.box((-1, 0, -1), (1, 0.24, 1), 0.02)
        V = V * np.where((V[:, 1] > 0.12)[:, None], A(w * 0.72, 1, w * 0.72), A(w * 1.05, 1, w * 1.05))
        a.add((V + A(x, y0, z), F, UV), umpak, ink=0.006, dirt=0.25)
        y0 += 0.23
    a.add(balok((x, y0, z), (x, y1, z), w, w, c=0.012, every=0.6), kind, ink=0.006, dirt=0.08)


def tiang_beton(a, x, z, y0, y1, w=0.2, kind="dinding", kaki=True):
    a.box((x - w / 2, y0, z - w / 2), (x + w / 2, y1, z + w / 2), kind, 0.012, ink=0.008, dirt=0.12)
    if kaki:
        a.box((x - w / 2 - 0.03, y0, z - w / 2 - 0.03), (x + w / 2 + 0.03, y0 + 0.32, z + w / 2 + 0.03), "dinding2", 0.01, ink=0.006, dirt=0.25)
        a.box((x - w / 2 - 0.03, y1 - 0.1, z - w / 2 - 0.03), (x + w / 2 + 0.03, y1, z + w / 2 + 0.03), "dinding2", 0.01, ink=0.006)


def rangka_bata(a, x0, x1, z0, z1, y0, H, extra=()):
    """Bare concrete frame around exposed brick: corner columns, ground beam and ring beam."""
    for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1), *extra):
        a.box((x - 0.09, y0, z - 0.09), (x + 0.09, H, z + 0.09), "beton", 0.006, ink=0.006, dirt=0.2)
    for y, h in ((y0, 0.16), (H - 0.18, 0.18)):
        for p, q in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))):
            a.box((min(p[0], q[0]) - 0.085, y, min(p[1], q[1]) - 0.085), (max(p[0], q[0]) + 0.085, y + h, max(p[1], q[1]) + 0.085), "beton", 0.006, ink=0.006, dirt=0.2)


def sandal(a, n=2):
    for i in range(n):
        c = ("plastik-hitam", "plastik-biru", "plastik-hijau", "plastik-merah")[kit.rng.integers(4)]
        for s in (0, 0.12):
            with a.di((i * 0.33 + s, 0, kit.rng.normal(0, 0.05)), kit.rng.normal(0, 14)):
                a.add(S.move(S.prism([(-0.04, -0.12), (0.04, -0.12), (0.045, 0.05), (0.03, 0.13), (-0.02, 0.13), (-0.045, 0.05)], 0, 0.018), (0, 0.018, 0), np.stack([A(1, 0, 0), A(0, 0, 1), A(0, -1, 0)], 1)), c, ink=0.002)
                a.add(S.tube(S.bend([(-0.04, 0.02, 0.0), (0, 0.045, 0.05), (0.04, 0.02, 0.0)], 0.02), 0.006, 5), "plastik-putih", ink=0.001)


def parabola(a, h=0.9):
    a.add(S.tube([(0, 0, 0), (0, h, 0)], 0.028, 8), "besi", ink=0.003)
    t = np.linspace(0, 1, 8)
    turn = S.facing((0.3, 0.75, 0.6))
    out = [(x * 0.75, 0.3 * x * x) for x in t]
    a.add(S.move(S.lathe(out[::-1] + [(x, y - 0.012) for x, y in out], 28), (0, h + 0.05, 0), turn), "besi-putih", ink=0.004, dirt=0.15)
    for i in range(3):
        c, s = math.cos(i * 2.09), math.sin(i * 2.09)
        a.add(S.move(S.tube([(c * 0.7, 0.27, s * 0.7), (0, 0.5, 0)], 0.008, 5), (0, h + 0.05, 0), turn), "besi", ink=0.0015)
    a.add(S.move(S.lathe([(0, 0.45), (0.035, 0.45), (0.035, 0.58), (0, 0.58)], 10), (0, h + 0.05, 0), turn), "plastik-putih", ink=0.002)


def toren(a, h=0.0, kind="plastik-oranye"):
    """1000 litre tank standing at height h on a steel frame."""
    if h:
        for x in (-0.45, 0.45):
            for z in (-0.45, 0.45):
                a.add(bar((x * 1.15, 0, z * 1.15), (x, h, z), 0.05, 0.05), "besi", ink=0.004, dirt=0.25)
        for y in np.arange(0.9, h, 1.1):
            for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
                a.add(bar((p[0] * 0.49, y, p[1] * 0.49), (q[0] * 0.49, y, q[1] * 0.49), 0.035, 0.035), "besi", ink=0.003, dirt=0.25)
        a.box((-0.55, h, -0.55), (0.55, h + 0.05, 0.55), "papan-lapuk", ink=0.005)
        a.add(S.tube(S.bend([(0.4, h + 0.02, 0.1), (0.62, h - 0.05, 0.1), (0.62, 0.05, 0.1)], 0.06), 0.016, 8), "plastik-putih", ink=0.002)
    y = h + 0.05
    a.lathe([(0, y), (0.46, y), *[(0.49 + 0.012 * (i % 2), y + 0.04 + i * 0.075) for i in range(14)], (0.4, y + 1.14), (0.2, y + 1.22), (0.2, y + 1.28), (0, y + 1.3)], kind, sides=30, ink=0.006, dirt=0.12)
