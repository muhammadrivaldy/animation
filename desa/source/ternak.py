"""The three farms: broiler houses on posts, a tie-stall barn for cattle, a raised goat house, and their sheds.
Barn floors at y = 0 at the lot, front (door side) to +z."""
# bagian: ayam sapi kambing kompos g1 g2 g3
import kit
from kit import *
from perabot import *

mulai()


def tiang(a, x, z, y0, y1, w=0.14, kind="jati-tua", umpak=True):
    if umpak:
        a.add(S.box((x - 0.17, 0, z - 0.17), (x + 0.17, 0.28, z + 0.17), 0.03), "beton-tua", dirt=0.3, ink=0.007)
    a.add(balok((x, y0, z), (x, y1, z), w, w, bow=0.006), kind, dirt=0.15, ink=0.006)


def sekur(a, p, q, w=0.07, kind="jati-tua"):
    a.add(balok(p, q, w, w * 1.3), kind, ink=0.004)


def kawat(a, p0, p1, h, y0, cell=0.09):
    """Netting between two points: real wires, crossed."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    L = np.linalg.norm(p1 - p0)
    d = (p1 - p0) / L
    for s in (-1, 1):
        for u in np.arange(-h, L + h, cell * 2):
            u0, u1 = u, u + s * h
            t0, t1 = sorted([(0 - u0) / (u1 - u0), (L - u0) / (u1 - u0)])
            t0, t1 = max(0, t0), min(1, t1)
            if t1 - t0 < 0.02:
                continue
            f = lambda t: A(p0[0] + d[0] * (u0 + (u1 - u0) * t), y0 + h * t, p0[1] + d[1] * (u0 + (u1 - u0) * t))
            a.add(bar(f(t0), f(t1), 0.0035, 0.0035), "galvanis", ink=0.0008)


# ---- broiler house: 8 x 40, raised 1.6 m on concrete posts, slatted floor, netting and roll curtains --------------------
def kandang_ayam():
    a = Aset("kandang-ayam", 21)
    W, D, Y, H = 8.0, 40.0, 1.55, 2.0
    zs = np.linspace(-D / 2 + 0.15, D / 2 - 0.15, 14)
    xs = (-W / 2 + 0.15, -W / 6, W / 6, W / 2 - 0.15)
    a.grup("rangka")
    for z in zs:
        for x in xs:
            a.box((x - 0.2, -0.15, z - 0.2), (x + 0.2, 0.16, z + 0.2), "beton-tua", 0.015, dirt=0.35, ink=0.006)
            a.box((x - 0.1, 0.1, z - 0.1), (x + 0.1, Y - 0.34, z + 0.1), "beton", 0.012, dirt=0.3, ink=0.006)
        a.add(balok((-W / 2, Y - 0.25, z), (W / 2, Y - 0.25, z), 0.12, 0.18), "jati-tua", ink=0.005)
        for x in (xs[0], xs[-1]):
            a.add(balok((x, Y - 0.16, z), (x, Y + H, z), 0.12, 0.12), "jati-tua", ink=0.005)
        for x in xs[1:3]:
            a.add(balok((x, Y - 0.16, z), (x, Y + H + 1.1, z), 0.11, 0.11), "jati-tua", ink=0.005)
        a.add(balok((-W / 2 - 0.6, Y + H - 0.02, z), (W / 2 + 0.6, Y + H - 0.02, z), 0.08, 0.14), "jati-tua", ink=0.004)
        for s in (-1, 1):
            a.add(balok((s * (W / 2 + 0.75), Y + H - 0.22, z), (0, Y + H + 1.75, z), 0.07, 0.13), "jati-tua", ink=0.004)
            sekur(a, (s * xs[-1], Y + H - 0.6, z), (s * (xs[-1] - 0.6), Y + H - 0.05, z))
    for x in xs:
        a.add(balok((x, Y - 0.1, -D / 2), (x, Y - 0.1, D / 2), 0.1, 0.13), "jati-tua", ink=0.004)
    for x in (xs[0], xs[-1]):
        a.add(balok((x, Y + H + 0.07, -D / 2 - 0.3), (x, Y + H + 0.07, D / 2 + 0.3), 0.1, 0.12), "jati-tua", ink=0.004)
    # slatted floor of split bamboo, over its joists
    a.grup("lantai")
    for z in np.arange(-D / 2 + 0.3, D / 2, 0.6):
        a.add(bar((-W / 2, Y - 0.03, z), (W / 2, Y - 0.03, z), 0.05, 0.07), "jati-tua", ink=0.002)
    for x in np.arange(-W / 2 + 0.025, W / 2, 0.052):
        for k in range(10):
            z0 = -D / 2 + k * D / 10
            a.add(bar((x + kit.rng.normal(0, 0.003), Y + 0.012, z0), (x + kit.rng.normal(0, 0.003), Y + 0.012, z0 + D / 10), 0.038, 0.016), "bambu-tua", ink=0.0012, dirt=0.25)
    # side: low bamboo rail, netting above, a blue curtain rolled up under the eave
    a.grup("dinding")
    for x in (-W / 2, W / 2):
        kawat(a, (x, -D / 2), (x, D / 2), H - 0.15, Y + 0.05, 0.1)
        for y in (0.2, 0.42, H - 0.1):
            for k in range(8):
                a.add(bambu((x, Y + y, -D / 2 + k * D / 8), (x, Y + y, -D / 2 + (k + 1) * D / 8 + 0.1), 0.024, 6), "bambu-tua", ink=0.002)
        for k in range(5):
            z0 = -D / 2 + 0.2 + k * D / 5
            s = np.sign(x)
            y = Y + H - 0.28 - (0.45 if k == 3 else 0)
            a.add(R.rough(S.tube([(x + s * 0.12, y, z0), (x + s * 0.12, y - 0.02, z0 + D / 10), (x + s * 0.12, y, z0 + D / 5 - 0.4)], 0.085, 9), 0.012, kit.rng, 5), "terpal", ink=0.004, dirt=0.2)
            a.add(lembar(*[(x + s * 0.13, q, z) for q, z in ((y, z0 + (D / 5 - 0.4) * (s < 0)), (y, z0 + (D / 5 - 0.4) * (s > 0)), (Y + H + 0.02, z0 + (D / 5 - 0.4) * (s > 0)), (Y + H + 0.02, z0 + (D / 5 - 0.4) * (s < 0)))][::1], 0.4, bumpy=0.01), "terpal", ink=0.003, dirt=0.15)
    for z, s in ((-D / 2, -1), (D / 2, 1)):
        for i, x in enumerate(np.arange(-W / 2, W / 2, 0.2)):
            if s > 0 and abs(x + 0.1) < 0.62:
                continue
            a.add(balok((x + 0.1, Y - 0.05, z), (x + 0.1, Y + H, z), 0.19, 0.022), "papan-lapuk", ink=0.003, dirt=0.25)
        for x in np.arange(-W / 2 + 0.1, W / 2, 0.26):
            top = Y + H + 1.62 - abs(x) * 0.41
            if top > Y + H + 0.25:
                a.add(balok((x, Y + H, z), (x, top, z), 0.13, 0.02), "papan-lapuk", ink=0.003, dirt=0.2)
    with a.di((0, Y, D / 2 + 0.02)):
        pintu(a, 1.24, 2.0, "papan", "jati-tua", buka=0.0, daun="papan-lapuk")
    # stairs, landing and feet bath at the door
    a.grup("tangga")
    pelat(a, (-0.9, Y - 0.12, D / 2 + 0.02), (0.9, Y, D / 2 + 1.3), "beton-tua", dirt=0.25)
    for x in (-0.75, 0.75):
        a.box((x - 0.08, 0, D / 2 + 1.05), (x + 0.08, Y - 0.12, D / 2 + 1.21), "beton-tua", 0.01, dirt=0.3)
    for i in range(8):
        a.box((-0.7, i * Y / 9, D / 2 + 1.3 + (7 - i) * 0.27), (0.7, (i + 1) * Y / 9, D / 2 + 1.3 + (8 - i) * 0.27), "beton-tua", 0.01, dirt=0.3, ink=0.006)
    for x in (-0.86, 0.86):
        a.add(S.tube(S.bend([(x, 0.1, D / 2 + 3.4), (x, 0.95, D / 2 + 3.4), (x, Y + 0.9, D / 2 + 1.25), (x, Y + 0.9, D / 2 + 0.1)], 0.08), 0.022, 8), "besi", ink=0.003)
    # inside: rows of feeders and drinkers, brooder lamps, chicken all over the floor are placed by the scene
    a.grup("isi")
    for x in (-2.6, 0, 2.6):
        a.add(S.tube([(x + 0.55, Y + 0.32, -D / 2 + 0.6), (x + 0.55, Y + 0.32, D / 2 - 1)], 0.014, 7), "plastik-putih", ink=0.001)
        for i, z in enumerate(np.arange(-D / 2 + 1.2, D / 2 - 1.2, 1.5)):
            a.add(S.tube([(x, Y + H - 0.05, z), (x, Y + 0.4, z)], 0.003, 4), "kain-putih", ink=0.0005)
            a.lathe([(0, 0.06), (0.17, 0.05), (0.19, 0.09), (0.185, 0.09), (0.16, 0.06), (0.075, 0.07), (0.1, 0.16), (0.1, 0.36), (0.07, 0.38), (0, 0.38)], "plastik-merah", (x, Y + 0.04, z), 12, ink=0.003)
            a.lathe([(0.165, 0.078), (0.08, 0.085)], "sekam", (x, Y + 0.04, z), 10, ink=0)
            a.add(S.tube([(x + 0.55, Y + 0.3, z), (x + 0.55, Y + 0.24, z)], 0.008, 6), "plastik-oranye", ink=0.001)
            if i % 4 == 1:
                a.add(S.tube([(x - 0.9, Y + H, z), (x - 0.9, Y + 1.35, z)], 0.005, 5), "plastik-hitam", ink=0.0008)
                a.lathe([(0, 0.15), (0.03, 0.15), (0.045, 0.1), (0.17, 0.0), (0.165, 0.0), (0.04, 0.09), (0, 0.1)], "alumunium", (x - 0.9, Y + 1.2, z), 14, ink=0.002)
                a.lathe([(0, 0), (0.028, 0.02), (0.03, 0.05), (0, 0.09)], "lampu", (x - 0.9, Y + 1.19, z), 10, ink=0.001)
    a.grup("atap")
    for p in pelana(-0.0 - D / 2 - 0.7, D / 2 + 0.7, -W / 2 - 1.0, W / 2 + 1.0, Y + H - 0.2, 2.05):
        q = [A(v[2], v[1], -v[0]) for v in p]
        gelombang(a, q, "asbes", None, 0.15, 0.045, 0.98, 1.8, 0.1, 0.3)
        o, s, t, n, L, *_ = bidang(*q)
        for y in np.linspace(0.15, L - 0.15, 5):
            a.add(balok(o + t * y + n * 0.03, o + t * y + n * 0.03 + s * np.linalg.norm(q[1] - q[0]), 0.05, 0.08, n, every=3), "jati-tua", ink=0.002)
    a.add(S.sweep([(-0.24, -0.09), (0, 0.0), (0.24, -0.09), (0.24, -0.07), (0, 0.025), (-0.24, -0.07)], [(0, Y + H + 1.99, z) for z in np.linspace(-D / 2 - 0.7, D / 2 + 0.7, 30)], UP), "asbes", ink=0.006, dirt=0.3)
    # tank and pipe
    a.grup("tandon")
    with a.di((-W / 2 - 1.6, 0, D / 2 - 2)):
        for x in (-0.5, 0.5):
            for z in (-0.5, 0.5):
                a.add(balok((x, 0, z), (x, 2.4, z), 0.09, 0.09), "jati-tua", ink=0.004)
        a.box((-0.65, 2.4, -0.65), (0.65, 2.48, 0.65), "papan-lapuk", ink=0.005)
        a.lathe([(0, 2.48), (0.5, 2.48), *[(0.52 + 0.012 * (i % 2), 2.52 + i * 0.09) for i in range(11)], (0.4, 3.6), (0.18, 3.68), (0.18, 3.74), (0, 3.76)], "plastik-oranye", sides=28, ink=0.006, dirt=0.15)
        a.add(S.tube(S.bend([(0.4, 2.44, 0), (0.4, 2.2, 0), (1.55, 2.2, 0), (1.55, 1.9, 0)], 0.05), 0.02, 8), "plastik-putih", ink=0.002)
    simpan(a, reach=2.2, n_rays=20)


# ---- cattle barn 26 x 9.5: two rows with a feed alley in the middle ------------------------------------------------------
def kandang_sapi():
    a = Aset("kandang-sapi", 22)
    W, D, H = 26.0, 9.5, 3.2
    a.grup("lantai")
    pelat(a, (-W / 2, 0, -D / 2), (W / 2, 0.16, D / 2), "beton-tua", dirt=0.5)
    pelat(a, (-W / 2, 0.16, -0.95), (W / 2, 0.34, 0.95), "beton", dirt=0.25)
    for s in (-1, 1):  # gutters behind the cows
        a.box((-W / 2, 0.161, s * 3.75), (W / 2, 0.165, s * 4.05), "tanah-gelap", ink=0)
        # feed troughs
        z0, z1 = s * 0.95, s * 1.55
        for lo, hi in (((-W / 2, 0.16, min(z0, z0 + s * 0.1)), (W / 2, 0.55, max(z0, z0 + s * 0.1))), ((-W / 2, 0.16, min(z1, z1 - s * 0.12)), (W / 2, 0.72, max(z1, z1 - s * 0.12)))):
            pelat(a, lo, hi, "beton", dirt=0.3)
        lantai(a, -W / 2, W / 2, min(z0, z1) + 0.1, max(z0, z1) - 0.1, 0.3, "beton-tua", dirt=0.4)
        for x in np.linspace(-W / 2, W / 2, 14):
            a.box((x - 0.05, 0.16, min(z0, z1)), (x + 0.05, 0.72, max(z0, z1)), "beton", 0.01, dirt=0.3)
    a.grup("rangka")
    xs = np.linspace(-W / 2 + 0.2, W / 2 - 0.2, 9)
    for x in xs:
        for z in (-D / 2 + 0.2, -1.62, 1.62, D / 2 - 0.2):
            hi = H if abs(z) > 2 else H + 1.35
            a.box((x - 0.18, 0.1, z - 0.18), (x + 0.18, 0.75, z + 0.18), "beton", 0.02, dirt=0.35, ink=0.007)
            a.add(balok((x, 0.7, z), (x, hi, z), 0.14, 0.14), "jati-tua", ink=0.006, dirt=0.1)
        a.add(balok((x, H + 0.02, -D / 2 - 0.5), (x, H + 0.02, D / 2 + 0.5), 0.1, 0.16), "jati-tua", ink=0.005)
        for s in (-1, 1):
            a.add(balok((x, H - 0.2, s * (D / 2 + 0.8)), (x, H + 1.95, 0), 0.08, 0.14), "jati-tua", ink=0.004)
            sekur(a, (x, H - 0.7, s * (D / 2 - 0.2)), (x, H - 0.02, s * (D / 2 - 0.9)))
    for z in (-D / 2 + 0.2, D / 2 - 0.2):
        a.add(balok((-W / 2 - 0.4, H + 0.14, z), (W / 2 + 0.4, H + 0.14, z), 0.1, 0.14, every=2), "jati-tua", ink=0.004)
    for z in (-1.62, 1.62):  # head rail with the ropes
        for y in (1.05, 1.5):
            a.add(S.tube([(-W / 2 + 0.2, y, z), (W / 2 - 0.2, y, z)], 0.032, 9), "besi", ink=0.003, dirt=0.3)
    a.grup("dinding")
    for z, n in ((-D / 2 + 0.05, 1),):
        for x0, x1 in zip(xs[:-1], xs[1:]):
            dinding(a, (x1, z), (x0, z), 1.15, 0.12, 0.11, luar="plester", dalam="plester", dirt=0.35)
    for s in (-1, 1):
        dinding(a, (s * (W / 2 - 0.02), s * (D / 2 - 0.1)), (s * (W / 2 - 0.02), s * 1.4), 1.15, 0.12, 0.11, luar="plester", dalam="plester", dirt=0.35)
        dinding(a, (s * (W / 2 - 0.02), -s * 1.4), (s * (W / 2 - 0.02), -s * (D / 2 - 0.1)), 1.15, 0.12, 0.11, luar="plester", dalam="plester", dirt=0.35)
    a.grup("isi")
    for s in (-1, 1):  # hay and cut elephant grass in the troughs
        for i in range(1500):
            x, z = rr(-W / 2 + 0.3, W / 2 - 0.3), s * rr(1.03, 1.43)
            if math.sin(x * 0.9 + s) < -0.45:
                continue
            q = kit.rng.random() * 3.1
            L = rr(0.25, 0.5)
            p = A(x, rr(0.32, 0.62) - abs(abs(z) - 1.23) * 0.5, z)
            v = A(math.cos(q) * L / 2, kit.rng.normal(0, 0.05), math.sin(q) * L * 0.25)
            a.add(balok(p - v, p + v + A(0, 0.02, 0), 0.02, 0.004, every=9, bow=0.02), "rumput-potong" if kit.rng.random() < 0.8 else "jerami", ink=0.0012)
        with a.di((s * 9.5, 0.34, 0), 40):
            ember(a, "plastik-hitam", 0.2, 0.3, "sekam")
    for i in range(16):
        with a.di((-11 + (i % 4) * 0.5 + rr(-0.1, 0.1), 0.34 + (i // 4) * 0.24, rr(-0.3, 0.3)), 90 + kit.rng.normal(0, 8)):
            ikat_rumput(a)
    with a.di((11.5, 0.16, -0.0), -60):
        gerobak_sorong(a)
    for x in xs[1::2]:
        with a.di((x, 0, 0)):
            neon_gantung(a, H + 0.75)
    a.add(S.tube([(-W / 2 + 0.3, 2.3, D / 2 - 0.12), (W / 2 - 0.3, 2.3, D / 2 - 0.12)], 0.013, 7), "plastik-putih", ink=0.0015)
    a.grup("atap")
    for i, p in enumerate(pelana(-W / 2 - 0.8, W / 2 + 0.8, -D / 2 - 1.0, D / 2 + 1.0, H - 0.18, 2.25)):
        genteng(a, p, "genteng-tua", dirt=0.2), kaso(a, p, "jati-tua", usuk=0.6, alas=True), lisplang(a, p[0], p[1], "jati-tua")
    bubungan(a, (-W / 2 - 0.8, H + 2.07, 0), (W / 2 + 0.8, H + 2.07, 0), "genteng-tua")
    for s in (-1, 1):  # boarded gables
        for z in np.arange(-D / 2 + 0.1, D / 2, 0.21):
            top = H + 2.0 - abs(z) * 2.25 / (D / 2 + 1.0)
            if top > H + 0.2:
                a.add(balok((s * (W / 2 + 0.1), H + 0.1, z), (s * (W / 2 + 0.1), top, z), 0.2, 0.02, (1, 0, 0)), "papan-lapuk", ink=0.003, dirt=0.15)
    simpan(a, reach=2.0, n_rays=22)


def neon_gantung(a, y):
    lampu(a, y, 1.0)


def ikat_rumput(a):
    """Bundle of cut grass tied in the middle, along z."""
    for _ in range(38):
        ang, q = kit.rng.random() * math.tau, 0.1 * math.sqrt(kit.rng.random())
        c, s = math.cos(ang) * q, math.sin(ang) * q
        a.add(balok((c * 1.2, 0.12 + s * 1.2, -0.45 + rr(-0.05, 0.05)), (c * 1.9, 0.12 + s * 1.7, 0.55 + rr(-0.1, 0.1)), 0.016, 0.004, every=0.5, bow=0.02), "rumput-potong", ink=0.001)
    a.add(S.tube([(math.cos(q) * 0.115, 0.12 + math.sin(q) * 0.115, -0.05) for q in np.linspace(0, math.tau, 15)], 0.008, 5), "bambu", ink=0.0015)


def gerobak_sorong(a):
    """Wheelbarrow, handles to -z."""
    V, F, UV = S.box((-0.3, 0, -0.42), (0.3, 0.26, 0.42), 0.02, 1, (2, 2, 2))
    V = V * np.where((V[:, 1] < 0.13)[:, None], A(0.72, 1, 0.75), A(1, 1, 1))
    a.add((V + A(0, 0.32, 0.05), F, UV), "besi-merah", ink=0.006, dirt=0.3)
    a.box((-0.27, 0.575, -0.33), (0.27, 0.585, 0.42), "kompos", ink=0)
    for s in (-1, 1):
        a.add(S.tube(S.bend([(s * 0.05, 0.2, 0.72), (s * 0.2, 0.34, 0.3), (s * 0.24, 0.42, -0.4), (s * 0.27, 0.55, -0.95)], 0.05), 0.017, 7), "besi", ink=0.003)
        a.add(S.tube(S.bend([(s * 0.22, 0.38, -0.2), (s * 0.24, 0.02, -0.28), (s * 0.22, 0.02, -0.4), (s * 0.23, 0.4, -0.45)], 0.03), 0.013, 7), "besi", ink=0.002)
        a.add(S.tube([(s * 0.263, 0.54, -0.83), (s * 0.272, 0.557, -0.97)], 0.023, 8), "karet", ink=0.002)
    a.lathe([(0.1, -0.035), (0.17, -0.04), (0.19, -0.02), (0.19, 0.02), (0.17, 0.04), (0.1, 0.035)], "karet", (0, 0.19, 0.72), 22, S.facing((1, 0, 0)), ink=0.004)
    a.lathe([(0, -0.03), (0.11, -0.02), (0.11, 0.02), (0, 0.03)], "besi", (0, 0.19, 0.72), 14, S.facing((1, 0, 0)))


# ---- goat house 14 x 5.2 on stilts: slats, split-bamboo walls, manger outside --------------------------------------------
def kandang_kambing():
    a = Aset("kandang-kambing", 23)
    W, D, Y, H = 14.0, 4.2, 0.95, 1.75
    xs = np.linspace(-W / 2 + 0.1, W / 2 - 0.1, 8)
    a.grup("rangka")
    for x in xs:
        for z in (-D / 2, D / 2):
            tiang(a, x, z, 0.24, Y + H + 0.1, 0.13)
        a.add(balok((x, Y - 0.14, -D / 2 - 0.15), (x, Y - 0.14, D / 2 + 0.15), 0.09, 0.14), "jati-tua", ink=0.004)
        a.add(balok((x, Y + H + 0.1, -D / 2 - 0.9), (x, Y + H + 0.1, D / 2 + 1.1), 0.08, 0.12), "jati-tua", ink=0.004)
        a.add(balok((x, Y + H + 0.1, 0), (x, Y + H + 1.3, 0), 0.09, 0.09), "jati-tua", ink=0.004)
    for z in (-D / 2, 0, D / 2):
        a.add(balok((-W / 2, Y - 0.03, z), (W / 2, Y - 0.03, z), 0.08, 0.1, every=2), "jati-tua", ink=0.004)
    for z in (-D / 2, D / 2):
        a.add(balok((-W / 2 - 0.4, Y + H + 0.21, z), (W / 2 + 0.4, Y + H + 0.21, z), 0.09, 0.12, every=2), "jati-tua", ink=0.004)
    a.grup("lantai")
    for z in np.arange(-D / 2 + 0.03, D / 2, 0.075):
        for x0, x1 in zip(xs[:-1], xs[1:]):
            a.add(bar((x0, Y + 0.035, z + kit.rng.normal(0, 0.003)), (x1, Y + 0.035, z + kit.rng.normal(0, 0.003)), 0.055, 0.03), "jati-tua", ink=0.0018, dirt=0.35)
    a.grup("dinding")
    for z in (-D / 2, D / 2):
        for x0, x1 in zip(xs[:-1], xs[1:]):
            if z > 0:  # front: vertical bars with gaps for the heads
                for x in np.arange(x0 + 0.24, x1 - 0.1, 0.24):
                    a.add(bambu((x, Y + 0.05, z + 0.05), (x + kit.rng.normal(0, 0.01), Y + 1.25, z + 0.05), 0.022, 7), "bambu-tua", ink=0.0025)
                a.add(bambu((x0, Y + 1.22, z + 0.02), (x1, Y + 1.22, z + 0.02), 0.03, 8), "bambu-tua", ink=0.003)
            else:
                for y in np.arange(Y + 0.12, Y + H - 0.3, 0.13):
                    a.add(balok((x0, y, z), (x1, y + kit.rng.normal(0, 0.008), z), 0.02, 0.095, bow=0.004), "papan-lapuk", ink=0.0025, dirt=0.2)
    for x in xs[1:-1:2]:
        for y in np.arange(Y + 0.12, Y + 1.25, 0.16):
            a.add(balok((x, y, -D / 2), (x, y, D / 2), 0.02, 0.09), "papan-lapuk", ink=0.0025, dirt=0.2)
    for x in (-W / 2, W / 2):
        for y in np.arange(Y + 0.12, Y + H - 0.1, 0.13):
            a.add(balok((x, y, -D / 2), (x, y, D / 2), 0.02, 0.095), "papan-lapuk", ink=0.0025, dirt=0.2)
    # manger along the front, full of leaves
    a.grup("palung")
    z0, z1 = D / 2 + 0.08, D / 2 + 0.62
    a.add(lembar((-W / 2, Y + 0.12, z0), (W / 2, Y + 0.12, z0), (W / 2, Y + 0.08, z0 + 0.3), (-W / 2, Y + 0.08, z0 + 0.3), 0.6), "papan-lapuk", sheet=False)
    for y0, y1, za, zb in ((0.08, 0.08, z0, z0 + 0.3),):
        for i in range(3):
            a.add(balok((-W / 2, Y + 0.07, z0 + 0.05 + i * 0.1), (W / 2, Y + 0.07, z0 + 0.05 + i * 0.1), 0.095, 0.02, every=2), "papan-lapuk", ink=0.003)
    for i in range(4):
        a.add(balok((-W / 2, Y + 0.12 + i * 0.1, z0 + 0.33 + i * 0.06), (W / 2, Y + 0.12 + i * 0.1, z0 + 0.33 + i * 0.06), 0.02, 0.095, (0, 0.86, 0.5), every=2), "papan-lapuk", ink=0.003, dirt=0.15)
    for x in xs:
        a.add(balok((x, Y + 0.02, D / 2), (x, Y + 0.02, z1), 0.06, 0.07), "jati-tua"), a.add(balok((x, Y, z0 + 0.33), (x, Y + 0.55, z1), 0.05, 0.05), "jati-tua")
    for i in range(520):
        x = rr(-W / 2 + 0.15, W / 2 - 0.15)
        p = A(x, Y + rr(0.14, 0.42), z0 + rr(0.08, 0.42))
        daun_(a, p, unit(kit.rng.normal(0, 1, 3) * A(1, 0.45, 1) + UP * 0.15), rr(0.1, 0.24), rr(0.03, 0.07), "daun" if kit.rng.random() < 0.7 else "daun-muda", 0.3)
        if i % 6 == 0:
            a.add(S.tube([p, p + A(rr(-0.3, 0.3), 0.08, rr(-0.1, 0.1))], 0.006, 5), "batang", ink=0.001)
    # ramp and droppings under the floor
    a.grup("tangga")
    with a.di((W / 2, 0, 0), 90):
        a.add(balok((0, 0.02, 2.0), (0, Y + 0.02, 0.05), 0.9, 0.045), "papan-lapuk", ink=0.006, dirt=0.25)
        for q in np.linspace(0.12, 0.92, 8):
            p = A(0, 0.06 + (Y - 0.02) * q, 2.0 - 1.95 * q)
            a.add(balok(p - A(0.42, 0, 0), p + A(0.42, 0, 0), 0.04, 0.035), "jati-tua", ink=0.002)
        a.add(S.tube([(0.5, 0.3, 1.9), (0.5, Y + 0.85, 0.1)], 0.025, 7), "bambu-tua")
    a.grup("kotoran")
    for i in range(6):
        x = -W / 2 + 1.2 + i * 2.3
        m = S.box((x - 1.1, -0.25, -1.4), (x + 1.1, 0.16, 1.3), 0.12, 2, (6, 1, 7))
        a.add(R.rough(m, 0.07, kit.rng, 2.4), "kompos", ink=0, dirt=0.2)
    a.grup("atap")
    for p in pelana(-W / 2 - 0.6, W / 2 + 0.6, -D / 2 - 1.0, D / 2 + 1.2, Y + H - 0.12, 1.55):
        genteng(a, p, "genteng-tua", dirt=0.25), kaso(a, p, "jati-tua", usuk=0.6, alas=True), lisplang(a, p[0], p[1], "jati-tua", h=0.15)
    bubungan(a, (-W / 2 - 0.6, Y + H + 1.43, 0.1), (W / 2 + 0.6, Y + H + 1.43, 0.1), "genteng-tua")
    simpan(a, reach=1.8, n_rays=22)


# ---- sheds ---------------------------------------------------------------------------------------------------------------
def gudang(name, W, D, H, seed, isi="pakan", atap="seng-karat"):
    """Store of brick below and boards above, sacks inside, door open."""
    a = Aset(name, seed)
    pelat(a, (-W / 2 - 0.15, 0, -D / 2 - 0.15), (W / 2 + 0.15, 0.15, D / 2 + 0.15), "beton-tua", dirt=0.35)
    top = 1.1
    walls = (((-W / 2, D / 2), (W / 2, D / 2), [(W / 2 - 0.9, 0, W / 2 + 0.9, top)]), ((W / 2, D / 2), (W / 2, -D / 2), []), ((W / 2, -D / 2), (-W / 2, -D / 2), []), ((-W / 2, -D / 2), (-W / 2, D / 2), []))
    for p0, p1, holes in walls:
        dinding(a, p0, p1, 1.1, 0.15, 0.12, holes, "tembok-bata", "tembok-bata", dirt=0.3)
        L = np.hypot(p1[0] - p0[0], p1[1] - p0[1])
        d = (np.array(p1) - p0) / L
        gable = p0[0] == p1[0]
        for u in np.arange(0.1, L, 0.2):
            if holes and abs(u - L / 2) < 0.95:
                continue
            q = np.array(p0) + d * u
            hi = H + (1.35 * (1 - abs(q[1]) / (D / 2)) if gable else 0)
            a.add(balok((q[0], 1.25, q[1]), (q[0], hi, q[1]), 0.195, 0.022, (d[0], 0, d[1]) if False else (d[1], 0, -d[0])), "papan-lapuk", ink=0.003, dirt=0.2)
    for x in (-W / 2, 0, W / 2):
        for z in (-D / 2, D / 2):
            if x == 0 and z > 0:
                continue
            a.add(balok((x, 0.15, z), (x, H, z), 0.13, 0.13), "jati-tua", ink=0.005)
        a.add(balok((x, H, -D / 2 - 0.5), (x, H, D / 2 + 0.5), 0.08, 0.14), "jati-tua")
        a.add(balok((x, H, 0), (x, H + 1.3, 0), 0.1, 0.1), "jati-tua")
    a.grup("pintu")
    for s in (-1, 1):
        with a.di((s * 0.9, 0.17, D / 2 + 0.03), -s * (118 if s > 0 else 96)):
            for i in range(5):
                a.add(balok((-s * (i * 0.18 + 0.09), 0, 0), (-s * (i * 0.18 + 0.09), 2.3, 0), 0.024, 0.174, (1, 0, 0), 0.003), "kayu-biru", ink=0.003, dirt=0.2)
            for y in (0.25, 1.15, 2.05):
                a.box((0, y, -0.035), (-s * 0.88, y + 0.1, -0.012), "kayu-biru", 0.003, ink=0.003)
    a.add(balok((-0.95, 2.5, D / 2), (0.95, 2.5, D / 2), 0.12, 0.1), "jati-tua")
    a.grup("isi")
    if isi == "pakan":
        with a.di((-W / 2 + 0.7, 0.15, -D / 2 + 0.75)):
            tumpukan(a, max(3, int((W - 1.6) / 0.58)), 6, ("karung", "karung", "plastik-putih"))
        with a.di((-W / 2 + 0.75, 0.15, 0.4)):
            tumpukan(a, 2, 4, ("karung", "kain-biru"))
        with a.di((W / 2 - 0.6, 0.15, 0.2), 200):
            drum(a, "plastik-biru", "sekam")
        with a.di((W / 2 - 0.55, 0.15, 1.0), 30):
            ember(a, "plastik-hitam", 0.17, 0.3, "sekam")
        with a.di((W / 2 - 0.12, 0.15, 1.6)):
            sapu(a, True)
    else:
        for i in range(26):
            with a.di((rr(-W / 2 + 0.6, W / 2 - 0.6), 0.15 + (i // 9) * 0.24, rr(-D / 2 + 0.6, 0.4)), rr(0, 180)):
                ikat_rumput(a)
        with a.di((W / 2 - 0.8, 0.15, 0.6), 160):
            gerobak_sorong(a)
    lampu(a, H - 0.05, 0.4)
    a.grup("atap")
    for p in pelana(-W / 2 - 0.55, W / 2 + 0.55, -D / 2 - 0.7, D / 2 + 0.9, H - 0.18, 1.55):
        gelombang(a, p, atap, "seng")
        o, s, t, n, L, *_ = bidang(*p)
        for y in np.linspace(0.12, L - 0.12, 4):
            a.add(balok(o + t * y, o + t * y + s * (W + 1.1), 0.05, 0.07, n, every=2), "jati-tua", ink=0.002)
    a.add(S.sweep([(-0.22, -0.1), (0, 0.0), (0.22, -0.1), (0.22, -0.085), (0, 0.02), (-0.22, -0.085)], [(-W / 2 - 0.55, H + 1.45, 0.1), (0, H + 1.45, 0.1), (W / 2 + 0.55, H + 1.45, 0.1)], UP), atap, ink=0.005, dirt=0.2)
    simpan(a)


def kompos():
    a = Aset("tempat-kompos", 26)
    for x in (-3, 0, 3):
        dinding(a, (x, 2.3), (x, -2.5), 1.1, 0, 0.15, luar="tembok-bata", dalam="tembok-bata", dirt=0.45)
    dinding(a, (3.05, -2.5), (-3.05, -2.5), 1.1, 0, 0.15, luar="tembok-bata", dalam="tembok-bata", dirt=0.45)
    for x, h, k in ((-1.5, 0.75, "kompos"), (1.5, 0.45, "tanah-gelap")):
        n = 16
        u, v = np.meshgrid(np.linspace(-1.4, 1.4, n), np.linspace(-2.4, 2.4, n))
        y = h * np.clip(1.15 - (v + 2.4) / 4.8 * 1.2, 0, 1) * (0.9 + 0.1 * np.cos(u * 1.1))
        P = np.stack([u + x, y - 0.01, v], -1).reshape(-1, 3)
        P[:, 1] += plant.lumps(P + x, 2.5, 2.5, 2.5) * 0.09 * (P[:, 1] > 0.02)
        q = np.arange(n * n).reshape(n, n)
        F = [tuple(f) for f in np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4).tolist()]
        a.add((P, F, S.unwrap(P, F)), k, sheet=True, ink=0.004)
        for _ in range(60):
            i = kit.rng.integers(len(P))
            daun_(a, P[i] + UP * 0.02, unit(kit.rng.normal(0, 1, 3) * A(1, 0.2, 1)), 0.13, 0.03, "jerami", 0.2)
    with a.di((1.9, 0.0, 2.0), 20):
        sekop(a)
    for x in (-2.95, 2.95):
        for z, h in ((-2.4, 2.3), (2.3, 2.7)):
            a.add(balok((x, 0, z), (x, h, z), 0.1, 0.1), "jati-tua", ink=0.004, dirt=0.2)
    a.grup("atap")
    p = (A(-3.4, 2.75, 2.9), A(3.4, 2.75, 2.9), A(3.4, 2.25, -2.9), A(-3.4, 2.25, -2.9))
    gelombang(a, p, "seng-karat", "seng")
    for z, y in ((-2.4, 2.27), (0, 2.47), (2.3, 2.67)):
        a.add(balok((-3.3, y, z), (3.3, y, z), 0.06, 0.09), "jati-tua", ink=0.003)
    simpan(a)


def sekop(a):
    a.add(S.tube([(0, 0.35, 0.1), (0, 1.25, -0.1)], 0.018, 8), "kayu-muda", ink=0.002)
    a.box((-0.12, 0.0, 0.1), (0.12, 0.34, 0.125), "besi", 0.01, ink=0.004, dirt=0.4)
    a.add(bar((-0.07, 1.25, -0.1), (0.07, 1.25, -0.1), 0.03, 0.03), "kayu-muda")


jalankan({"ayam": kandang_ayam, "sapi": kandang_sapi, "kambing": kandang_kambing, "kompos": kompos,
          "g1": lambda: gudang("gudang-ayam", 7, 5, 2.7, 27), "g2": lambda: gudang("gudang-sapi", 6, 8.6, 2.9, 28, "rumput"), "g3": lambda: gudang("gudang-kambing", 4, 3.4, 2.5, 29)})
