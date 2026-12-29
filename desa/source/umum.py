# bagian: masjid menara wudhu pendopo gilingan warung1 warung2 bengkel pos gapura makam saung warungmakan loket gazebo main gerobak gawang voli
"""Public places of the desa. Every model stands on y = 0 with its front to +z and its middle at the origin."""
import kit
from kit import *
from perabot import *
from bangun import *

mulai()


def kipas_angin(a, y):
    kipas(a, y)


# ---- masjid: 16 x 16 hall under a three-tier tajug roof, serambi in front -----------------------------------------------
def masjid():
    a = Aset("masjid", 101)
    X, z0, z1, H, Y = 8.0, -12.0, 4.0, 5.0, 0.75
    zs = 10.2
    h = H - Y
    # stylobate with steps all round the front
    for i, g in enumerate((0.9, 0.55, 0.2)):
        pelat(a, (-X - g, 0 if i == 0 else Y * i / 3, z0 - g), (X + g, Y * (i + 1) / 3 - (0.02 if i == 2 else 0), zs + g), "granit" if i < 2 else "granit", dirt=0.12)
    lantai(a, -X, X, z0, z1, Y, "kain-hijau"), lantai(a, -X - 0.15, X + 0.15, z1, zs + 0.15, Y, "keramik-putih")
    a.grup("dinding")
    kw = dict(luar="putih", dalam="putih", band=(1.0, "keramik-hijau"), t=0.2, dirt=0.06)
    big = ("krepyak", {"buka": 0.75, "kind": "kusen"})
    jj = [("j", u, 1.6, 2.4, 0.75, *big) for u in (2.0, 4.9)]
    sisi(a, (-X, z1), (X, z1), h, [("p", 8, 2.2, 3.1, 0, "panel", {"buka": 0.85, "angin": 0.6}), ("p", 3.1, 1.6, 2.8, 0, "panel", {"buka": 0.6, "angin": 0.45}), ("p", 12.9, 1.6, 2.8, 0, "panel", {"buka": 0.6, "angin": 0.45})], Y, **kw)
    side = [("j", u, 1.6, 2.4, 0.75, *big) for u in (2.2, 6.0, 10.0, 13.8)]
    sisi(a, (X, z1), (X, z0), h, side, Y, **kw), sisi(a, (-X, z0), (-X, z1), h, side, Y, **kw)
    sisi(a, (X, z0), (-X, z0), h, [("j", 2.4, 1.6, 2.4, 0.75, *big), ("j", 13.6, 1.6, 2.4, 0.75, *big), ("k", 8.0, 2.4, 2.7, 0)], Y, **kw)
    for x, z in [(sx * X, z) for sx in (-1, 1) for z in np.linspace(z0, z1, 5)] + [(x, z0) for x in (-4, 4)]:  # pilasters
        a.box((x - 0.2, Y, z - 0.2), (x + 0.2, H, z + 0.2), "putih", 0.012, ink=0.008, dirt=0.08)
        a.box((x - 0.24, H - 0.22, z - 0.24), (x + 0.24, H - 0.08, z + 0.24), "hijau", 0.01, ink=0.006)
    # mihrab: niche with an arch, tiled, its own little roof
    a.grup("mihrab")
    dinding(a, (1.5, z0 - 1.8), (-1.5, z0 - 1.8), 2.85, Y, 0.18, luar="putih", dalam="keramik-hijau", band=(1.0, "keramik-hijau"))
    dinding(a, (1.5, z0), (1.5, z0 - 1.8), 2.85, Y, 0.18, luar="putih", dalam="keramik-hijau"), dinding(a, (-1.5, z0 - 1.8), (-1.5, z0), 2.85, Y, 0.18, luar="putih", dalam="keramik-hijau")
    pelat(a, (-1.6, 0, z0 - 1.9), (1.6, Y, z0 + 0.05), "granit", "kain-hijau")
    pelat(a, (-1.85, 3.6, z0 - 2.15), (1.85, 3.75, z0 - 0.1), "putih", "beton-tua")
    n = 15
    for i in range(n):  # pointed arch in stone around the niche
        f = lambda q: A(1.2 * math.cos(q) * (1 if abs(math.cos(q)) > 1e-6 else 0), 2.1 + 0.85 * math.sin(q) ** 0.8 if math.sin(q) > 0 else 2.1, 0)
        q0, q1 = math.pi * i / n, math.pi * (i + 1) / n
        a.add(bar(A(0, Y - 0.05, z0 + 0.14) + f(q0), A(0, Y - 0.05, z0 + 0.14) + f(q1), 0.1, 0.2, (0, 1, 0.001)), "kuningan", ink=0.004)
    for s in (-1, 1):
        a.box((s * 1.2 - 0.09, Y, z0 + 0.09), (s * 1.2 + 0.09, Y + 2.08, z0 + 0.19), "kuningan", 0.01, ink=0.004)
    a.grup("rangka")
    for x in (-2.7, 2.7):  # soko guru
        for z in (-6.7, -1.3):
            V, F, UV = S.box((-1, 0, -1), (1, 0.5, 1), 0.03)
            V = V * np.where((V[:, 1] > 0.25)[:, None], A(0.24, 1, 0.24), A(0.34, 1, 0.34))
            a.add((V + A(x, Y, z), F, UV), "batu-gelap", ink=0.008)
            a.add(balok((x, Y + 0.48, z), (x, 9.6, z), 0.34, 0.34, c=0.04), "jati", ink=0.007)
    for y, w in ((7.0, 0.24), (9.5, 0.24)):
        for s in (-1, 1):
            a.add(balok((-3.0, y, -4 + s * 2.7), (3.0, y, -4 + s * 2.7), 0.18, w), "jati", ink=0.005), a.add(balok((s * 2.7, y, -7.0), (s * 2.7, y, -1.0), 0.18, w), "jati", ink=0.005)
    for s in (-1, 1):
        for q in (-1, 1):
            a.add(balok((s * 2.7, 7.0, -4 + q * 2.7), (s * 7.9, 5.0, -4 + q * 7.9), 0.12, 0.2), "jati", ink=0.004)
    a.grup("isi")
    for z in np.arange(z0 + 1.6, z1 - 0.4, 1.2):  # prayer rows woven into the carpet
        a.box((-X + 0.15, Y + 0.002, z - 0.03), (X - 0.15, Y + 0.006, z + 0.03), "kuningan", ink=0)
        for x in np.arange(-X + 0.6, X - 0.3, 0.62):
            a.add(S.move(S.prism([(-0.22, 0.12), (0.22, 0.12), (0.22, 0.7), (0, 0.92), (-0.22, 0.7)], 0, 0.004), (x, Y + 0.004, z + 1.08), np.stack([A(1, 0, 0), A(0, 0, -1), A(0, 1, 0)], 1)), "hijau-muda", ink=0)
            a.add(S.move(S.prism([(-0.175, 0.165), (0.175, 0.165), (0.175, 0.675), (0, 0.85), (-0.175, 0.675)], 0, 0.004), (x, Y + 0.007, z + 1.08), np.stack([A(1, 0, 0), A(0, 0, -1), A(0, 1, 0)], 1)), "kain-hijau", ink=0)
    with a.di((3.0, Y, z0 + 1.0), 0):  # mimbar with steps, canopy
        for i in range(3):
            a.box((-0.6, 0, -0.5 + (2 - i) * 0.32 - 0.3), (0.6, 0.26 * (i + 1), 0.0 + (2 - i) * 0.32), "jati", 0.01, ink=0.006)
        for x in (-0.6, 0.6):
            for z in (-0.75, 0.0):
                a.add(balok((x, 0, z), (x, 2.5, z), 0.09, 0.09), "jati", ink=0.005)
        for p in perisai((-0.75, 0.75, -0.9, 0.15), 2.5, (0, 0, -0.37, -0.37), 3.05):
            a.add(lembar(p[0], p[1], p[2], p[3], 0.6), "jati-tua", ink=0.006, sheet=True)
        a.box((-0.72, 2.44, -0.87), (0.72, 2.52, 0.12), "jati", 0.01, ink=0.006)
        a.lathe([(0, 0), (0.06, 0.03), (0.02, 0.09), (0.05, 0.14), (0, 0.24)], "kuningan", (0, 3.05, -0.37), 12)
        a.box((-0.4, 0.78, -0.35), (0.4, 1.55, -0.3), "jati", 0.01)
    with a.di((-6.6, Y, z0 + 0.45)):
        lemari(a, 2.0, 0.4, 1.4, "jati", isi=True)
        for j in range(3):
            with a.di((-0.9, 0.11 + j * 0.44, 0.1)):
                buku(a, 1.8, 0.24, 0.17, ("hijau", "merah", "kain-biru", "kuningan"))
    for x in (-5, 0, 5):
        for z in (-9.2, -4, 1.2):
            if x or z != -4:
                with a.di((x, 0, z)):
                    kipas(a, H + 0.2 if abs(x) > 1 or z != -4 else 9)
    # chandelier
    with a.di((0, 9.3, -4)):
        a.add(S.tube([(0, 0, 0), (0, -3.2, 0)], 0.018, 8), "kuningan", ink=0.002)
        for R_, y in ((1.15, -3.5), (0.65, -3.2)):
            a.add(S.tube([(math.cos(q) * R_, y, math.sin(q) * R_) for q in np.linspace(0, math.tau, 33)], 0.03, 8), "kuningan", ink=0.003)
            for i in range(int(R_ * 12)):
                q = i / int(R_ * 12) * math.tau
                a.lathe([(0, 0.02), (0.045, 0.05), (0.05, 0.12), (0.02, 0.19), (0, 0.2)], "lampu", (math.cos(q) * R_, y, math.sin(q) * R_), 10, ink=0.002)
                if i % 3 == 0:
                    a.add(S.tube([(math.cos(q) * R_, y, math.sin(q) * R_), (0, -2.3, 0)], 0.006, 5), "kuningan", ink=0.001)
    with a.di((-2.6, Y + 3.1, z0 + 0.11)):
        a.box((-0.6, -0.22, 0), (0.6, 0.22, 0.05), "plastik-hitam", 0.01, ink=0.004)
        p, _ = tulisan("11:52", 0.3, 0.003, wide=0.8)
        a.add(S.move(p, (0, -0.1, 0.051)), "lampu-merah", ink=0, sheet=True)
    # serambi
    a.grup("serambi")
    for x in np.linspace(-X + 0.25, X - 0.25, 7):
        a.box((x - 0.24, Y, zs - 0.44), (x + 0.24, Y + 0.6, zs + 0.04), "granit", 0.015, ink=0.007)
        a.lathe([(0.15, 0), (0.15, 0.06), (0.13, 0.1), (0.13, 2.0), (0.16, 2.06), (0.2, 2.2), (0, 2.2)], "putih", (x, Y + 0.6, zs - 0.2), 20, ink=0.006)
        a.box((x - 0.12, 3.5, zs - 0.31), (x + 0.12, 4.21, zs - 0.09), "putih", 0.004, ink=0.005)
    xs = np.linspace(-X + 0.25, X - 0.25, 7)
    for xa, xb in zip(xs[:-1], xs[1:]):  # arches between the columns
        m, half = (xa + xb) / 2, (xb - xa) / 2
        pts = [(xa, 4.18), *[(m - half * 0.93 * math.cos(q), 3.4 + 0.62 * math.sin(q) ** 0.75) for q in np.linspace(0, math.pi, 17)], (xb, 4.18)]
        P2 = np.array([(x, y) for x, y in pts[1:-1]])
        V = np.concatenate([np.stack([P2[:, 0], P2[:, 1], np.full(17, zs - 0.2 + s * 0.11)], 1) for s in (1, -1)] + [np.stack([P2[:, 0], np.full(17, 4.2), np.full(17, zs - 0.2 + s * 0.11)], 1) for s in (1, -1)])
        F = [(i, i + 1, i + 35, i + 34) for i in range(16)] + [(i + 18, i + 17, i + 51, i + 52) for i in range(16)] + [(i + 1, i, i + 17, i + 18) for i in range(16)]
        a.add((V, F, S.unwrap(V, F)), "putih", ink=0.007, sheet=True, dirt=0.05)
    a.box((-X, 4.2, zs - 0.36), (X, 4.42, zs - 0.04), "hijau", 0.01, ink=0.007)
    with a.di((-6.4, Y, 5.6), 90):  # bedug on its stand, kentongan beside it
        with a.di((0, 1.15, 0)):
            a.add(S.move(S.lathe([(0.42, -0.75), (0.5, -0.7), (0.56, -0.3), (0.57, 0), (0.56, 0.3), (0.5, 0.7), (0.42, 0.75)], 26), turn=S.facing((0, 0, 1))), "jati-tua", ink=0.008)
            for s in (-1, 1):
                a.add(S.move(S.lathe([(0, 0.001), (0.44, 0)] if s < 0 else [(0.44, 0), (0, 0.001)], 26), (0, 0, s * 0.752), S.facing((0, 0, 1))), "krem", ink=0.003)
                for i in range(20):
                    q = i / 20 * math.tau
                    a.lathe([(0, 0), (0.018, 0), (0.012, 0.012), (0, 0.016)], "kuningan", (math.cos(q) * 0.47, math.sin(q) * 0.47, s * 0.72), 6, S.facing((math.cos(q), math.sin(q), s * 0.3)), ink=0.001)
        for z in (-0.5, 0.5):
            for x in (-0.55, 0.55):
                a.add(balok((x * 1.1, 0, z), (x, 1.45, z), 0.1, 0.1), "jati", ink=0.005)
            a.add(balok((-0.7, 0.62, z), (0.7, 0.62, z), 0.09, 0.12), "jati", ink=0.005)
        a.add(S.tube([(0.75, 2.0, -0.7), (0.75, 0.95, -0.7)], 0.11, 14), "jati-tua", ink=0.006)
        a.box((0.835, 1.15, -0.72), (0.866, 1.85, -0.68), "hitam-cat")
    for x in (4.8, 6.6):
        with a.di((x, Y, 4.55)):
            lemari(a, 1.4, 0.35, 0.9, "jati", isi=True)
            for j in range(2):
                for i in range(4):
                    with a.di((-0.5 + i * 0.32, 0.11 + j * 0.41, 0.03)):
                        a.box((-0.09, 0, -0.1), (0.09, 0.07, 0.12), ("hitam-cat", "jati-tua", "kain-biru")[kit.rng.integers(3)], 0.02, ink=0.002)
    with a.di((-2.0, Y - 0.5, zs + 0.75)):
        sandal(a, 6)
    with a.di((1.6, 0, zs + 1.3)):
        sandal(a, 5)
    with a.di((0, 4.24, zs + 0.72)):
        papan_nama(a, ["MASJID AL-IKHLAS"], 5.4, 0.72, "hijau", "kuningan", 0, [1.35])
    a.grup("atap")
    k = "genteng-tua"
    c = -4.0
    T = lambda half, y0, half1, y1: ((-half, half, c - half, c + half), y0, (-half1, half1, c - half1, c + half1), y1)
    for half, y0, h1, y1 in ((X + 1.2, 4.55, 4.75, 7.05), (5.2, 7.55, 2.45, 9.75)):
        lo, _, hi, _ = T(half, y0, h1, y1)
        for p in perisai(lo, y0, hi, y1):
            genteng(a, p, k), kaso(a, p, "jati", usuk=0.55, bawah="jati-tua"), lisplang(a, p[0], p[1], "hijau")
        for p, q in jurai(lo, y0, hi, y1):
            bubungan(a, p, q, k)
        s = h1 - 0.02  # louvred lantern between the tiers
        for p0, p1 in (((-s, c + s), (s, c + s)), ((s, c + s), (s, c - s)), ((s, c - s), (-s, c - s)), ((-s, c - s), (-s, c + s))):
            f = dinding(a, p0, p1, 0.95, y1 - 0.15, 0.08, [(u - 0.42, 0.18, u + 0.42, 0.8) for u in np.linspace(0.75, 2 * s - 0.75, max(2, int(2 * s / 1.35)))], "putih", "putih", ink=0.005)
            for u in np.linspace(0.75, 2 * s - 0.75, max(2, int(2 * s / 1.35))):
                with f.di(u, 0.18):
                    for j in range(5):
                        a.add(bar((-0.42, 0.06 + j * 0.12, -0.04), (0.42, 0.06 + j * 0.12, -0.04), 0.012, 0.11, (0, 1, 0.8)), "hijau", ink=0.0025)
    lo, y0, hi, y1 = (-2.9, 2.9, c - 2.9, c + 2.9), 10.25, (-0.05, 0.05, c - 0.05, c + 0.05), 13.4
    for p in perisai(lo, y0, hi, y1):
        genteng(a, p, k), kaso(a, p, "jati", usuk=0.5, bawah="jati-tua"), lisplang(a, p[0], p[1], "hijau")
    for p, q in jurai(lo, y0, hi, y1):
        bubungan(a, p, q, k)
    a.lathe([(0.34, 0), (0.36, 0.12), (0.2, 0.2), (0.13, 0.32), (0.27, 0.5), (0.3, 0.66), (0.2, 0.84), (0.08, 0.94), (0.06, 1.05), (0.14, 1.16), (0.13, 1.28), (0.04, 1.38), (0.025, 1.7), (0, 1.72)], "kuningan", (0, y1 - 0.02, c), 22, ink=0.005)
    a.add(S.move(S.prism([(0.14 * math.cos(q), 0.14 * math.sin(q)) for q in np.linspace(0.75, math.tau - 0.75 + 0.0, 17)] + [(0.05 + 0.1 * math.cos(q), 0.1 * math.sin(q)) for q in np.linspace(math.tau - 1.15, 1.15, 13)], -0.012, 0.012), (0, y1 + 1.82, c), S.spin(0) @ np.stack([A(0, 1, 0), A(-1, 0, 0), A(0, 0, 1)], 1)), "kuningan", ink=0.003)
    lo, hi = (-X - 0.6, X + 0.6, z1 - 0.0, zs + 0.7), None  # serambi roof
    p = (A(-X - 0.75, 4.2, zs + 0.75), A(X + 0.75, 4.2, zs + 0.75), A(X + 0.75, 5.55, z1 + 0.1), A(-X - 0.75, 5.55, z1 + 0.1))
    genteng(a, p, k), kaso(a, p, "jati", usuk=0.55, bawah="jati-tua"), lisplang(a, p[0], p[1], "hijau")
    for s in (-1, 1):
        a.add(lembar(*[A(s * (X + 0.1), y, z) for z, y in (((zs - 0.2), 4.3), (z1, 4.3), (z1, 5.45), (zs - 0.2, 4.42))][:: s if s > 0 else 1], 0.6), "putih", ink=0.005)
    a.grup("halaman")
    for i, x in enumerate((-7.5, -5.0, 4.2, 7.6)):
        with a.di((x, 0, zs + 1.7)):
            pot(a, 0.22, 0.36, "putih", ("palem", "bunga", "puring", "palem")[i])
    simpan(a, reach=2.4, n_rays=20)


def menara():
    a = Aset("menara-toa", 102)
    w = 1.35
    pelat(a, (-1.8, 0, -1.8), (1.8, 0.35, 1.8), "granit", dirt=0.2)
    lev = (0.35, 5.0, 9.6, 14.0)
    for n, (y0, y1) in enumerate(zip(lev[:-1], lev[1:])):
        s = w - n * 0.12
        for sx in (-1, 1):
            for sz in (-1, 1):
                a.box((sx * s - 0.17, y0, sz * s - 0.17), (sx * s + 0.17, y1, sz * s + 0.17), "putih", 0.015, ink=0.008, dirt=0.12)
        for i, (p0, p1) in enumerate((((-s, s), (s, s)), ((s, s), (s, -s)), ((s, -s), (-s, -s)), ((-s, -s), (-s, s)))):
            hole = [("p", s, 0.8, 2.05, 0, "panel", {})] if n == 0 and i == 0 else []
            f = sisi(a, p0, p1, y1 - y0, hole + [("k", s, 0.7, 2.0, 2.3 if n == 0 else 1.2)], y0, luar="putih", dalam="plester", t=0.14, dirt=0.15)
            with f.di(s, 2.3 if n == 0 else 1.2):
                for j in range(12):
                    a.add(bar((-0.35, 0.08 + j * 0.165, -0.07), (0.35, 0.08 + j * 0.165, -0.07), 0.015, 0.13, (0, 1, 0.8)), "hijau", ink=0.003)
        pelat(a, (-s - 0.45, y1, -s - 0.45), (s + 0.45, y1 + 0.16, s + 0.45), "hijau" if n < 2 else "putih", "beton-tua", dirt=0.15)
    y = lev[-1] + 0.16
    s = w - 0.24
    for q in range(4):
        with a.di((0, y, 0), q * 90):
            for x in np.linspace(-s - 0.3, s + 0.3, 7):
                a.add(bar((x, 0, s + 0.36), (x, 0.9, s + 0.36), 0.03, 0.03), "besi-putih", ink=0.003)
            a.add(bar((-s - 0.36, 0.92, s + 0.36), (s + 0.36, 0.92, s + 0.36), 0.045, 0.045), "besi-putih", ink=0.003)
            a.box((s - 0.15, 0, s - 0.15), (s + 0.12, 2.6, s + 0.12), "putih", 0.012, ink=0.007)
            with a.di((0, 1.75, s + 0.1), turn=S.facing((0, 0, 1))):  # horn speaker
                a.lathe([(0.03, -0.18), (0.07, -0.16), (0.07, -0.02), (0.05, 0.02), (0.06, 0.18), (0.12, 0.36), (0.26, 0.52), (0.27, 0.53), (0.25, 0.51), (0.1, 0.34), (0.03, 0.14), (0, 0.12)], "plastik-abu", sides=24, ink=0.004)
            a.add(bar((-s, 1.55, s - 0.05), (s, 1.55, s - 0.05), 0.05, 0.05), "besi", ink=0.003)
    a.grup("atap")
    lo, hi = (-s - 0.75, s + 0.75, -s - 0.75, s + 0.75), (-0.04, 0.04, -0.04, 0.04)
    for p in perisai(lo, y + 2.45, hi, y + 4.4):
        genteng(a, p, "genteng-tua"), kaso(a, p, "jati"), lisplang(a, p[0], p[1], "hijau")
    for p, q in jurai(lo, y + 2.45, hi, y + 4.4):
        bubungan(a, p, q, "genteng-tua")
    a.lathe([(0.2, 0), (0.12, 0.1), (0.2, 0.28), (0.12, 0.46), (0.04, 0.55), (0.02, 0.95), (0, 0.96)], "kuningan", (0, y + 4.4, 0), 18, ink=0.004)
    simpan(a)


def wudhu():
    a = Aset("tempat-wudhu", 103)
    W, D, H = 10.0, 6.0, 3.0  # long side along x
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.25, "semen", "keramik-hijau")
    h = H - 0.25
    kw = dict(luar="putih", dalam="keramik-putih", band=(1.1, "keramik-hijau"), dirt=0.12)
    a.grup("dinding")
    sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("r", u, 1.0, 0.3, 2.0) for u in (1.5, 4, 6.5, 8.8)], 0.25, **kw)
    sisi(a, (W / 2, D / 2), (W / 2, -D / 2), h, [], 0.25, **kw), sisi(a, (-W / 2, -D / 2), (-W / 2, D / 2), h, [], 0.25, **kw)
    dinding(a, (-0.05, D / 2), (0.05, D / 2), h, 0.25)
    sisi(a, (0, -D / 2), (0, D / 2), h, [], 0.25, luar="keramik-putih", dalam="keramik-putih")
    for s in (-1, 1):  # two toilets at each far end
        sisi(a, (s * 3.3, -D / 2) if s > 0 else (s * 3.3, D / 2 - 2.2), (s * 3.3, D / 2 - 2.2) if s > 0 else (s * 3.3, -D / 2), 2.2, [("p", 1.0, 0.7, 1.95, 0, "panel", {"daun": "plastik-hijau", "buka": 0.3}), ("p", 2.8, 0.7, 1.95, 0, "panel", {"daun": "plastik-hijau"})], 0.25, luar="keramik-putih", dalam="keramik-putih", t=0.1)
        sisi(a, (min(s * 3.3, s * 5), -1.1), (max(s * 3.3, s * 5), -1.1), 2.2, [], 0.25, luar="keramik-putih", dalam="keramik-putih", t=0.1)
        for z in (-2.1, -0.2):
            with a.di((s * 4.2, 0.25, z)):
                kloset(a)
    a.grup("isi")
    for s in (-1, 1):  # taps along a tiled channel
        a.box((s * 0.06, 0.25, -D / 2 + 0.1), (s * 0.5, 0.62, D / 2 - 0.3), "keramik-hijau", 0.01, ink=0.005)
        a.box((s * 0.55, 0.2501, -D / 2 + 0.1), (s * 0.85, 0.252, D / 2 - 0.3), "air", ink=0)
        a.add(S.tube([(s * 0.1, 1.05, -D / 2 + 0.1), (s * 0.1, 1.05, D / 2 - 0.3)], 0.016, 8), "plastik-putih", ink=0.002)
        for z in np.arange(-D / 2 + 0.6, D / 2 - 0.4, 0.75):
            a.add(S.tube(S.bend([(s * 0.1, 1.05, z), (s * 0.28, 1.05, z), (s * 0.3, 0.97, z)], 0.03), 0.013, 8), "krom", ink=0.002)
            a.box((s * 0.18, 1.06, z - 0.02), (s * 0.22, 1.1, z + 0.02), "plastik-biru", ink=0.0015)
    for x in (-W / 2 + 0.1, -2.6, 2.6, W / 2 - 0.1):
        tiang_beton(a, x, D / 2 - 0.1, 0.25, H, 0.2, "putih", False)
    for s, t in ((-1, "PRIA"), (1, "WANITA")):
        with a.di((s * 2.6, 2.45, D / 2 + 0.0)):
            papan_nama(a, ["WUDHU " + t], 1.7, 0.36, "hijau", "putih", 0)
    a.grup("atap")
    pelat(a, (-W / 2 - 0.5, H, -D / 2 - 0.5), (W / 2 + 0.5, H + 0.15, D / 2 + 0.6), "putih", "beton-tua", dirt=0.3)
    for lo, hi in (((-W / 2 - 0.5, H + 0.15, -D / 2 - 0.5), (W / 2 + 0.5, H + 0.4, -D / 2 - 0.38)), ((-W / 2 - 0.5, H + 0.15, D / 2 + 0.48), (W / 2 + 0.5, H + 0.4, D / 2 + 0.6))):
        a.box(lo, hi, "hijau", 0.01, ink=0.007, dirt=0.15)
    for x in (-3.4, -2.2):
        with a.di((x, H + 0.1, -1)):
            toren(a, 0.0, "plastik-oranye")
    simpan(a)


# ---- pendopo: 14 x 14 joglo hall, open on all sides ------------------------------------------------------------------------
def pendopo():
    a = Aset("pendopo", 104)
    R_, H, Y = 7.0, 3.4, 0.6
    for i, g in enumerate((0.75, 0.4, 0.05)):
        pelat(a, (-R_ - g, Y * i / 3, -R_ - g), (R_ + g, Y * (i + 1) / 3 - (0.01 if i == 2 else 0), R_ + g), "batu", dirt=0.2)
    lantai(a, -R_, R_, -R_, R_, Y, "tegel")
    a.grup("rangka")
    g = 2.2
    yt = 6.1
    for x in (-g, g):
        for z in (-g, g):
            soko(a, x, z, Y, yt - 0.4, 0.27, "jati")
    ring2 = [(x, z) for x in (-4.6, -1.55, 1.55, 4.6) for z in (-4.6, -1.55, 1.55, 4.6) if max(abs(x), abs(z)) > 4]
    for x, z in ring2:
        soko(a, x, z, Y, 4.35, 0.17, "jati")
    ring3 = [(x, z) for x in np.linspace(-R_ + 0.25, R_ - 0.25, 6) for z in np.linspace(-R_ + 0.25, R_ - 0.25, 6) if max(abs(x), abs(z)) > R_ - 0.4]
    for x, z in ring3:
        soko(a, x, z, Y, H, 0.15, "jati")
    for q, y, w in ((R_ - 0.25, H + 0.05, 0.12), (4.6, 4.4, 0.13)):
        for s in (-1, 1):
            a.add(balok((-q - 0.2, y, s * q), (q + 0.2, y, s * q), w, w * 1.4), "jati", ink=0.005), a.add(balok((s * q, y, -q - 0.2), (s * q, y, q + 0.2), w, w * 1.4), "jati", ink=0.005)
    for i in range(6):
        k, y = g + 0.35 - 0.24 * i if i > 1 else g + 0.2 - 0.0 * i, yt - 0.35 + i * 0.15
        for s in (-1, 1):
            c = ("jati", "jati-tua", "kuningan")[i % 3] if i % 3 != 2 else "jati"
            a.add(balok((-k - 0.2, y, s * k), (k + 0.2, y, s * k), 0.15, 0.14), c, ink=0.004), a.add(balok((s * k, y, -k - 0.2), (s * k, y, k + 0.2), 0.15, 0.14), c, ink=0.004)
    a.box((-1.35, yt + 0.52, -1.35), (1.35, yt + 0.56, 1.35), "jati", ink=0.004)
    a.grup("isi")
    a.add(S.tube([(0, yt + 0.5, 0), (0, yt - 1.6, 0)], 0.012, 6), "kuningan", ink=0.002)
    a.lathe([(0, 0), (0.08, 0.03), (0.2, 0.2), (0.24, 0.42), (0.17, 0.68), (0.06, 0.8), (0, 0.82)], "lampu", (0, yt - 2.4, 0), 18, ink=0.004)
    a.lathe([(0.24, 0.38), (0.44, 0.48), (0.44, 0.51), (0.22, 0.46)], "kuningan", (0, yt - 2.4, 0), 22, ink=0.004)
    for i in range(8):
        for j in range(3):
            if kit.rng.random() < 0.88:
                with a.di((-3.6 + i * 1.02 + rr(-0.06, 0.06), Y, 1.2 + j * 1.15 + rr(-0.06, 0.06)), 180 + rr(-6, 6)):
                    kursi_plastik(a, "plastik-hijau")
    with a.di((0, Y, -3.4)):
        meja(a, 2.6, 0.8, 0.75)
        a.box((-1.32, 0.2, 0.41), (1.32, 0.77, 0.425), "kain-hijau", ink=0.004), a.box((-1.32, 0.755, -0.42), (1.32, 0.768, 0.425), "kain-hijau", ink=0.003)
        for x in (-0.7, 0, 0.7):
            with a.di((x, 0, -0.7)):
                kursi(a)
        a.add(S.tube(S.bend([(0.1, 0.77, 0), (0.1, 0.95, 0), (0.1, 1.02, 0.1)], 0.05), 0.006, 6), "plastik-hitam", ink=0.001)
        a.lathe([(0, 0), (0.02, 0.01), (0.02, 0.06), (0, 0.07)], "plastik-hitam", (0.1, 1.0, 0.1), 10)
    for x in (-3.0, 3.0):
        with a.di((x, Y, -4.2)):
            pot(a, 0.24, 0.4, "genteng", "palem")
    a.grup("atap")
    k, ov = "genteng-tua", 1.2
    lo, m1, m2, top = (-R_ - ov, R_ + ov) * 2, (-4.9, 4.9) * 2, (-2.75, 2.75) * 2, (-1.1, 1.1, 0, 0)
    y0, y1, y2, y3 = H - 0.33, 4.55, 6.05, H + 6.0
    seq = ((lo, y0, m1, y1), ((m1[0] - 0.1, m1[1] + 0.1) * 2, y1 - 0.0, m2, y2), ((m2[0] - 0.1, m2[1] + 0.1) * 2, y2 - 0.0, top, y3))
    for n, (l, ya, u, yb) in enumerate(seq):
        for p in perisai(l, ya, u, yb):
            genteng(a, p, k), kaso(a, p, "jati", usuk=0.45, bawah="jati-tua")
            if n == 0:
                lisplang(a, p[0], p[1], "jati-tua")
        for p, q in jurai(l, ya, u, yb):
            bubungan(a, p, q, k)
    bubungan(a, (-1.1, y3, 0), (1.1, y3, 0), k)
    for s in (-1, 1):
        a.add(S.move(S.prism([(-0.08, 0), (0.12, 0), (0.17, 0.22), (0.08, 0.16), (0.06, 0.42), (-0.03, 0.24), (-0.12, 0.28)], -0.04, 0.04, 0.012), (s * 1.1, y3 + 0.09, 0), np.diag([s * 1.0, 1, s])), k, ink=0.006)
    simpan(a, reach=2.4, n_rays=20)


# ---- rice mill ---------------------------------------------------------------------------------------------------------------
def gilingan():
    a = Aset("gilingan-padi", 105)
    W, D, H, T = 12.0, 16.0, 5.0, 2.6
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.2, "beton", "semen")
    h = H - 0.2
    a.grup("dinding")
    # gable ends at front and back
    g = dict(puncak=gunungan(h, T, W), rata=h, luar="plester", dalam="plester", band=(1.0, "dinding2"), dirt=0.35)
    sisi(a, (-W / 2, D / 2), (W / 2, D / 2), h + T, [("k", 6, 3.6, 3.8, 0), ("j", 2, 1.4, 1.2, 1.4, "nako", {}), ("r", 6, 1.8, 0.45, h + 0.7)], 0.2, **g)
    sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h + T, [("r", 6, 1.8, 0.45, h + 0.7)], 0.2, **g)
    kw = dict(luar="plester", dalam="plester", band=(1.0, "dinding2"), dirt=0.35)
    sisi(a, (W / 2, D / 2), (W / 2, -D / 2), h, [("k", 5, 2.6, 3.0, 0)] + [("r", u, 1.6, 0.4, 3.9) for u in (2, 8, 11, 14)] + [("j", u, 1.6, 1.0, 2.2, "nako", {}) for u in (9.4, 13)], 0.2, **kw)
    sisi(a, (-W / 2, -D / 2), (-W / 2, D / 2), h, [("r", u, 1.6, 0.4, 3.9) for u in (2, 5, 8, 11, 14)] + [("j", u, 1.6, 1.0, 2.2, "nako", {}) for u in (3, 8, 13)], 0.2, **kw)
    for n, z in enumerate(np.linspace(-D / 2, D / 2, 5)):
        for x in (-W / 2, W / 2):
            a.box((x - 0.16, 0.2, z - 0.16), (x + 0.16, H, z + 0.16), "beton", 0.012, ink=0.008, dirt=0.3)
        if n in (0, 4):
            continue
        for p, q in (((-W / 2, H - 0.05, z), (W / 2, H - 0.05, z)), ((-W / 2, H, z), (0, H + T - 0.12, z)), ((W / 2, H, z), (0, H + T - 0.12, z)), ((0, H, z), (0, H + T - 0.2, z)), ((-W / 4, H, z), (-W / 4, H + T / 2 - 0.1, z)), ((W / 4, H, z), (W / 4, H + T / 2 - 0.1, z))):
            a.add(balok(p, q, 0.1, 0.18, every=2), "jati-tua", ink=0.005)
    a.grup("mesin")
    for i, x in enumerate((-3.6, -1.2)):  # huller and polisher with hoppers, belts and a diesel engine
        with a.di((x, 0.2, -4.0)):
            for sx in (-0.45, 0.45):
                for sz in (-0.35, 0.35):
                    a.add(bar((sx, 0, sz), (sx, 0.9, sz), 0.07, 0.07), "besi-hijau", ink=0.004)
            a.box((-0.55, 0.85, -0.42), (0.55, 1.6, 0.42), "besi-hijau", 0.03, ink=0.008, dirt=0.3)
            V, F, UV = S.box((-1, 0, -1), (1, 0.8, 1), 0.0, 1, (2, 2, 2))
            V = V * np.where((V[:, 1] > 0.4)[:, None], A(0.62, 1, 0.55), A(0.24, 1, 0.22))
            a.add((V + A(0, 1.6, 0), F, UV), "besi-hijau", ink=0.007, dirt=0.2)
            a.box((-0.58, 2.3, -0.5), (0.58, 2.36, 0.5), "bulir", ink=0)
            a.lathe([(0, 0), (0.34, 0), (0.36, 0.02), (0.36, 0.1), (0.34, 0.12), (0, 0.12)], "besi", (0.56, 1.2, 0), 26, S.facing((1, 0, 0)), ink=0.005)
            a.add(balok((0, 1.0, 0.42), (0, 0.7, 0.95), 0.26, 0.06), "galvanis", ink=0.004)
            with a.di((0, 0, 1.15), kit.rng.normal(0, 6)):
                karung(a, "karung", 0.5, 0.6, 0.55)
    with a.di((1.8, 0.2, -4.0)):
        a.box((-0.6, 0.1, -0.45), (0.6, 0.95, 0.45), "besi-merah", 0.05, ink=0.009, dirt=0.4)
        a.lathe([(0, 0), (0.42, 0), (0.44, 0.03), (0.44, 0.12), (0, 0.12)], "besi", (-0.62, 0.65, 0), 28, S.facing((-1, 0, 0)), ink=0.006)
        a.add(S.tube(S.bend([(0.3, 0.9, 0), (0.3, 3.2, 0), (0.3, 3.4, -4.2)], 0.2), 0.06, 10), "besi", ink=0.005, dirt=0.5)
        a.lathe([(0, 0.95), (0.18, 0.95), (0.18, 1.2), (0.05, 1.22), (0, 1.22)], "besi-biru", (-0.2, 0, 0.1), 18, ink=0.005)
    a.add(S.tube([(-3.0, 1.75, -4.0), (1.1, 1.25, -4.0)], 0.03, 6), "karet", ink=0.002), a.add(S.tube([(-3.0, 1.1, -4.0), (1.1, 0.5, -4.0)], 0.03, 6), "karet", ink=0.002)
    a.grup("isi")
    for x, z, nx, ny in ((-5.2, 5.6, 5, 5), (-5.2, 4.2, 5, 4), (2.2, -6.6, 6, 6), (-5.2, 0.8, 3, 5)):
        with a.di((x, 0.2, z)):
            tumpukan(a, nx, ny, ("karung", "karung", "kain-putih"))
    with a.di((3.4, 0.2, 2.0), 20):  # platform scale
        a.box((-0.4, 0.05, -0.3), (0.4, 0.16, 0.3), "besi-biru", 0.02, ink=0.006), a.add(bar((0, 0.1, -0.32), (0, 1.1, -0.32), 0.08, 0.06), "besi-biru", ink=0.004), a.add(bar((-0.35, 1.08, -0.32), (0.35, 1.08, -0.32), 0.03, 0.05), "kuningan", ink=0.003)
    n = 14  # heap of husk behind the mill door
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    y = 1.1 * np.clip(1 - np.hypot(u, v), 0, 1) ** 0.85
    P = np.stack([4.0 + u * 1.7, 0.2 + y, -2.2 + v * 1.6], -1).reshape(-1, 3)
    q = np.arange(n * n).reshape(n, n)
    F = [tuple(f) for f in np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4).tolist()]
    a.add((P, F, S.unwrap(P, F)), "sekam", sheet=True, ink=0.004)
    a.grup("halaman")  # rice drying on tarpaulins
    for i, z in enumerate((-4.0, 1.0, 6.0)):
        a.add(R.rough(S.box((8.0, 0.0, z), (13.6, 0.03, z + 4.2), 0.005, 1, (9, 1, 7)), 0.012, kit.rng, 3), "terpal" if i != 1 else "terpal-oranye", ink=0.004)
        a.add(R.rough(S.box((8.4, 0.01, z + 0.35), (13.2, 0.06, z + 3.85), 0.02, 1, (14, 1, 10)), 0.018, kit.rng, 3), "bulir", ink=0.002)
        for k in range(12):
            x = 8.7 + k * 0.38
            a.add(bar((x, 0.062, z + 0.5), (x, 0.062, z + 3.7), 0.09, 0.03), "bulir", ink=0.0015)
    a.grup("atap")
    with a.di((0, 0, 0)):
        atap_pelana(a, -W / 2, W / 2, -D / 2, D / 2, H, T, 0.8, "seng-karat", lis="jati-tua", arah="z")
    with a.di((0, 3.95, D / 2 + 0.12)):
        papan_nama(a, ["PENGGILINGAN PADI", "SRI REJEKI"], 5.2, 0.95, "kuning", "merah", 0, [1.1, 0.9])
    simpan(a, reach=2.2, n_rays=20)


# ---- warung ------------------------------------------------------------------------------------------------------------------------
def rak_jajan(a, w, rows=4):
    lemari(a, w, 0.35, 0.42 * rows + 0.1, "jati", isi=True)
    for j in range(rows):
        x = -w / 2 + 0.08
        while x < w / 2 - 0.12:
            q = rr(0.08, 0.17)
            k = ("merah", "kuning", "hijau", "oranye", "biru", "kardus", "putih", "pink", "hijau-muda", "biru-muda")[kit.rng.integers(10)]
            y = 0.1 + j * (0.42 * rows / max(2, round((0.42 * rows + 0.1) / 0.4)))
            if kit.rng.random() < 0.3:
                a.lathe([(0, 0), (q * 0.42, 0), (q * 0.45, 0.14), (q * 0.18, 0.2), (q * 0.18, 0.24), (0, 0.24)], k, (x + q / 2, y, 0.05), 10, ink=0.002)
            else:
                a.box((x, y, -0.08), (x + q, y + rr(0.12, 0.28), 0.12), k, 0.008, ink=0.002)
            x += q + 0.012


def renteng(a, x0, x1, y, z, n):
    kinds = ("merah", "kuning", "hijau-muda", "oranye", "biru-muda", "pink", "putih", "hijau")
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        k = kinds[kit.rng.integers(8)]
        for j in range(int(kit.rng.integers(4, 8))):
            a.add(S.move(S.box((-0.042, -0.1, -0.006), (0.042, 0.0, 0.006), 0.004), (x, y - j * 0.104, z + rr(-0.012, 0.012)), S.spin(rr(-0.25, 0.25))), k, ink=0.0012)


def warung(name, seed, kopi):
    a = Aset(name, seed)
    W, D, H, T = 6.0, 5.0, 2.8, 1.2
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.2, "semen", "semen" if kopi else "keramik-putih")
    h, zf = H - 0.2, 0.9
    a.grup("dinding")
    if kopi:
        k = dict(luar="papan", dalam="papan-lapuk", dirt=0.2) if "papan" in KIND else dict(luar="kayu-hijau" if "kayu-hijau" in KIND else "kayu-cat", dalam="papan-lapuk", dirt=0.2)
    else:
        k = dict(band=(0.8, "dinding2"), dirt=0.18)
    sisi(a, (-W / 2, zf), (W / 2, zf), h, [("k", 2.35, 3.7, 1.35, 0.95), ("p", 5.2, 0.85, 2.05, 0, "papan", {"buka": 0.5})], 0.2, **k)
    sisi(a, (W / 2, zf), (W / 2, -D / 2), h, [("j", 1.7, 1.0, 0.9, 1.2, "nako" if not kopi else "krepyak", {} if not kopi else {"buka": 0.6})], 0.2, **k), sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("r", 3, 1.0, 0.28, 1.9)], 0.2, **k), sisi(a, (-W / 2, -D / 2), (-W / 2, zf), h, [], 0.2, **k)
    for s in (-1, 1):  # gables
        P = np.array([(s * W / 2, H, zf), (s * W / 2, H, -D / 2), (s * W / 2, H + T * 0.97, 0.0), (s * W / 2, H + T * 0.6, zf)])
        a.add(lembar(*(P[[0, 1, 2, 3]] if s > 0 else P[[1, 0, 3, 2]]), 0.5), "papan-lapuk", sheet=True, ink=0.005), a.add(lembar(*(P[[1, 0, 3, 2]] if s > 0 else P[[0, 1, 2, 3]]) - A(s * 0.02, 0, 0), 0.5), "papan-lapuk", sheet=True, ink=0)
    a.box((-W / 2 + 0.45, 1.13, zf - 0.25), (W / 2 - 1.7, 1.18, zf + 0.32), "jati", 0.008, ink=0.006)
    with a.di((-0.65, 2.52, zf + 0.09), turn=S.facing((0, 0.6, 1), (0, 1, 0)) if False else np.eye(3)):  # flap propped open
        n = 9
        for i in range(n):
            x = -1.85 + (i + 0.5) * 3.7 / n
            a.add(balok((x, 0, 0), (x, 0.1, 0.95), 0.4, 0.022, (0, 1, 0)), "kayu-biru" if not kopi else "papan-lapuk", ink=0.003, dirt=0.15)
        for x in (-1.6, 1.6):
            a.add(bar((x, -0.9, 0.02), (x, 0.07, 0.8), 0.03, 0.03), "jati-tua", ink=0.002)
    a.grup("isi")
    with a.di((-1.0, 0.2, -2.1)):
        rak_jajan(a, 3.6, 5)
    with a.di((2.6, 0.2, -1.5), -90):
        rak_jajan(a, 1.6, 4)
    renteng(a, -W / 2 + 0.5, W / 2 - 1.8, 2.42, zf - 0.05, 22)
    with a.di((-2.2, 1.18, zf)):
        for i in range(5):
            a.lathe([(0, 0), (0.075, 0), (0.08, 0.02), (0.08, 0.2), (0.06, 0.22), (0, 0.22)], "kaca-buram", (i * 0.2, 0, 0.05), 16, ink=0.002), a.lathe([(0, 0.02), (0.07, 0.02), (0.07, 0.15), (0, 0.16)], ("roti", "kuning", "merah", "putih", "oranye")[i], (i * 0.2, 0, 0.05), 12, ink=0)
            a.lathe([(0, 0.22), (0.066, 0.22), (0.066, 0.26), (0, 0.26)], ("plastik-merah", "plastik-biru", "plastik-hijau")[i % 3], (i * 0.2, 0, 0.05), 16, ink=0.002)
    with a.di((0.0, 1.18, zf)):  # glass case with fried snacks
        a.box((-0.45, 0, -0.18), (0.45, 0.03, 0.22), "jati", ink=0.003)
        for x in (-0.44, 0.44):
            for z in (-0.17, 0.21):
                a.add(bar((x, 0, z), (x, 0.42, z), 0.02, 0.02), "jati", ink=0.002)
        a.box((-0.45, 0.42, -0.18), (0.45, 0.44, 0.22), "jati", ink=0.003), a.box((-0.44, 0.03, 0.205), (0.44, 0.42, 0.208), "kaca", ink=0)
        for i in range(26):
            a.add(S.move(R.rough(S.box((-0.05, 0, -0.025), (0.05, 0.035, 0.025), 0.015), 0.006, kit.rng, 25), (rr(-0.36, 0.36), 0.03 + 0.035 * (i // 13), rr(-0.12, 0.14)), S.spin(rr(0, 3))), "roti", ink=0.0015)
    a.grup("teras")
    for x in (-W / 2 + 0.1, 0, W / 2 - 0.1):
        a.add(balok((x, 0.2, D / 2 - 0.1), (x, H - 0.12, D / 2 - 0.1), 0.1, 0.1), "jati-tua", ink=0.005, dirt=0.15)
    a.add(balok((-W / 2, H - 0.1, D / 2 - 0.1), (W / 2, H - 0.1, D / 2 - 0.1), 0.09, 0.12), "jati-tua", ink=0.004)
    if kopi:
        with a.di((-1.0, 0.2, zf + 0.95)):
            bangku(a, 3.4, "jati-tua", 0.45, 0.3)
        with a.di((1.9, 0.2, D / 2 - 0.65)):
            meja(a, 1.3, 0.7, 0.72, "jati-tua")
            for i in range(4):
                a.lathe([(0, 0.72), (0.035, 0.72), (0.04, 0.82), (0.036, 0.82), (0.03, 0.73), (0, 0.73)], "kaca", (-0.4 + i * 0.25, 0, rr(-0.2, 0.2)), 12, ink=0.0015), a.lathe([(0.03, 0.79), (0, 0.79)], "kopi" if "kopi" in KIND else "tanah-gelap", (-0.4 + i * 0.25, 0, 0), 8, ink=0) if False else None
        with a.di((-2.5, 0.2, D / 2 - 0.5), 10):
            tabung_gas(a)
    else:
        with a.di((-2.3, 0.2, D / 2 - 0.7)):
            for i in range(3):
                with a.di((i * 0.36, 0, 0)):
                    galon(a)
        with a.di((-0.9, 0.2, D / 2 - 0.65)):
            for i in range(4):
                with a.di((i * 0.33, 0, rr(-0.05, 0.05))):
                    tabung_gas(a)
        with a.di((1.0, 0.2, D / 2 - 0.45)):  # bottled petrol on a rack
            for y in (0.35, 0.85):
                a.box((-0.6, y - 0.03, -0.15), (0.6, y, 0.15), "jati-tua", ink=0.003)
                for i in range(6):
                    a.lathe([(0, 0), (0.045, 0), (0.047, 0.2), (0.016, 0.28), (0.016, 0.33), (0, 0.33)], "bunga-kuning" if "bunga-kuning" in KIND else "kuning", (-0.5 + i * 0.2, y, 0), 12, ink=0.002)
            for x in (-0.6, 0.6):
                a.add(bar((x, 0, 0), (x, 1.2, 0), 0.04, 0.04), "jati-tua", ink=0.003)
    with a.di((0, H - 0.02 if False else 2.5, D / 2 + 0.33)):
        pass
    a.add(R.rough(S.box((-2.4, 2.02, D / 2 - 0.02), (2.4, 2.56, D / 2 - 0.01), 0.002, 1, (12, 3, 1)), 0.006, kit.rng, 4), "putih" if not kopi else "kuning", ink=0.004)  # printed banner
    for t, y, s_, c in ((("WARUNG BU TINI", 2.26, 0.24, "merah"), ("Sembako - Gas - Galon - Pulsa", 2.09, 0.13, "biru")) if not kopi else (("WARUNG KOPI PAK NO", 2.26, 0.24, "merah"), ("Kopi - Gorengan - Mie Rebus", 2.09, 0.13, "hijau"))):
        p, _ = tulisan(t, s_, 0.003, wide=4.4)
        a.add(S.move(p, (0, y, D / 2 - 0.002)), c, ink=0, sheet=True)
    with a.di((0, 0, 0)):
        lampu(a, H - 0.05, 0.35)
    a.grup("atap")
    pitch = T / (D / 2)
    atap_pelana(a, -W / 2, W / 2, -D / 2, D / 2, H - 0.02, T, 0.45, "genteng-tua" if kopi else "genteng", lis="jati-tua")
    simpan(a)


def bengkel():
    a = Aset("bengkel", 108)
    W, D, H, T = 7.0, 6.0, 3.2, 1.2
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.15, "beton", "semen", dirt=0.5)
    h = H - 0.15
    kw = dict(band=(1.0, "dinding2"), dirt=0.35)
    a.grup("dinding")
    g = dict(puncak=gunungan(h, T, D), rata=h)
    sisi(a, (-W / 2, D / 2), (W / 2, D / 2), h, [("k", 3.5, 6.2, 2.6, 0)], 0.15, **kw)
    sisi(a, (W / 2, D / 2), (W / 2, -D / 2), h + T, [], 0.15, **kw, **g), sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("r", 3.5, 1.4, 0.35, 2.4)], 0.15, **kw), sisi(a, (-W / 2, -D / 2), (-W / 2, D / 2), h + T, [], 0.15, **kw, **g)
    a.lathe([(0.0, -3.1), (0.14, -3.1), (0.14, 3.1), (0, 3.1)], "galvanis", (0, 2.95, D / 2 - 0.2), 14, S.facing((1, 0, 0)), ink=0.005)
    a.grup("isi")
    for s in (-1, 1):  # tyres on racks, tubes hanging
        for i in range(9):
            with a.di((s * (W / 2 - 0.35), 2.3, -2.4 + i * 0.32), turn=S.facing((0, 0.05, 1))):
                a.add(S.tube([(math.cos(q) * 0.24, rr(-0.004, 0.004), math.sin(q) * 0.24) for q in np.linspace(0, math.tau, 25)], 0.05, 9), "karet", ink=0.004)
        a.add(S.tube([(s * (W / 2 - 0.35), 2.52, -2.7), (s * (W / 2 - 0.35), 2.52, 0.5)], 0.02, 7), "besi", ink=0.002)
    with a.di((-1.4, 0.15, -2.55)):
        meja(a, 2.8, 0.7, 0.85, "jati-tua", 0.08, True)
        a.box((0.7, 0.85, -0.15), (1.0, 0.98, 0.15), "besi-biru", 0.02, ink=0.005), a.box((0.75, 0.98, -0.12), (0.82, 1.1, 0.12), "besi", 0.01, ink=0.004), a.box((0.9, 0.98, -0.12), (0.97, 1.1, 0.12), "besi", 0.01, ink=0.004)
        for i in range(12):
            a.lathe([(0, 0), (0.035, 0), (0.035, 0.14), (0.012, 0.18), (0, 0.18)], ("merah", "kuning", "biru", "hijau")[i % 4], (-1.25 + (i % 6) * 0.1, 0.85, -0.2 + (i // 6) * 0.1), 10, ink=0.002)
    a.box((-2.9, 1.25, -D / 2 + 0.08), (-0.2, 2.25, -D / 2 + 0.1), "papan-lapuk", ink=0.004)
    for i in range(16):  # spanners on the board
        x, L = -2.75 + i * 0.155, 0.16 + 0.018 * i
        a.add(bar((x, 1.35, -D / 2 + 0.115), (x, 1.35 + L, -D / 2 + 0.115), 0.018, 0.008, (0, 0, 1)), "krom", ink=0.0015)
        for y in (1.35, 1.35 + L):
            a.lathe([(0.012, 0), (0.024, 0), (0.024, 0.01), (0.012, 0.01)], "krom", (x, y, -D / 2 + 0.11), 10, S.facing((0, 0, 1)), ink=0.001)
    with a.di((2.2, 0.15, -2.2), -10):  # compressor
        a.add(S.move(S.lathe([(0, -0.5), (0.16, -0.48), (0.2, -0.4), (0.2, 0.4), (0.16, 0.48), (0, 0.5)], 20), (0, 0.42, 0), S.facing((1, 0, 0))), "besi-merah", ink=0.006, dirt=0.3)
        a.box((-0.2, 0.62, -0.12), (0.12, 0.95, 0.12), "besi", 0.02, ink=0.005), a.lathe([(0, 0), (0.16, 0), (0.16, 0.04), (0, 0.04)], "besi", (0.0, 0.8, 0.13), 20, S.facing((0, 0, 1)), ink=0.004)
        for x in (-0.35, 0.35):
            a.lathe([(0, -0.03), (0.1, -0.03), (0.1, 0.03), (0, 0.03)], "karet", (x, 0.1, 0.2), 14, S.facing((0, 0, 1)))
    with a.di((1.2, 0.15, 1.0), 20):  # low stand and drip tray
        a.box((-0.5, 0.0, -0.22), (0.5, 0.22, 0.22), "besi-kuning", 0.02, ink=0.006, dirt=0.4)
    with a.di((2.7, 0.15, 1.6)):
        drum(a, "besi-biru")
    for i in range(5):
        with a.di((-2.9, 0.15 + i * 0.11, 2.0), 0):
            a.add(S.tube([(math.cos(q) * 0.24, 0.055, math.sin(q) * 0.24) for q in np.linspace(0, math.tau, 25)], 0.052, 9), "karet", ink=0.004)
    a.box((-1.2, 0.151, 0.6), (0.1, 0.153, 1.6), "tanah-gelap", ink=0)
    for x in (-1.7, 1.7):
        with a.di((x, H - 0.12, 0)):
            neon(a)
    with a.di((0, H - 0.12, D / 2 + 0.52)):
        papan_nama(a, ["BENGKEL MOTOR JAYA", "Servis - Ganti Oli - Tambal Ban"], 5.6, 0.85, "biru", "kuning", 0, [1.2, 0.7])
    a.grup("atap")
    atap_pelana(a, -W / 2, W / 2, -D / 2, D / 2, H, T, 0.45, "seng-karat", lis="jati-tua")
    simpan(a)


def pos():
    a = Aset("pos-ronda", 109)
    w, H = 1.15, 2.4
    for x in (-w, w):
        for z in (-w, w):
            a.box((x - 0.14, 0, z - 0.14), (x + 0.14, 0.2, z + 0.14), "beton", 0.015, ink=0.006, dirt=0.3), a.add(balok((x, 0.18, z), (x, H + 0.05, z), 0.12, 0.12), "jati-tua", ink=0.006)
    for z in np.linspace(-w, w, 4):
        a.add(balok((-w, 0.52, z), (w, 0.52, z), 0.07, 0.09), "jati-tua", ink=0.003)
    for x in np.arange(-w, w + 0.01, 0.052):
        a.add(bar((x, 0.575, -w - 0.05), (x, 0.575, w + 0.12), 0.045, 0.018), "bambu", ink=0.002, dirt=0.12)
    kw = dict(luar="gedhek", dalam="gedhek", t=0.04, dirt=0.2)
    dinding(a, (w, -w), (-w, -w), 1.55, 0.6, **kw), dinding(a, (-w, -w), (-w, w), 0.75, 0.6, **kw), dinding(a, (w, w), (w, -w), 0.75, 0.6, **kw)
    for s in (-1, 1):
        a.add(bambu((s * w, 1.37, -w), (s * w, 1.37, w), 0.028, 7), "bambu-tua", ink=0.003)
    for p, q in (((-w - 0.1, H, -w), (w + 0.1, H, -w)), ((-w - 0.1, H, w), (w + 0.1, H, w)), ((-w, H, -w - 0.1), (-w, H, w + 0.1)), ((w, H, -w - 0.1), (w, H, w + 0.1))):
        a.add(balok(p, q, 0.08, 0.11), "jati-tua", ink=0.004)
    a.add(S.tube([(0.75, H - 0.1, w + 0.25), (0.75, H - 0.3, w + 0.25)], 0.006, 5), "kain-putih", ink=0.001)
    a.lathe([(0, 0), (0.07, 0.02), (0.085, 0.1), (0.085, 0.62), (0.06, 0.7), (0, 0.72)], "bambu-tua", (0.75, H - 1.02, w + 0.25), 14, ink=0.005), a.box((0.735, H - 0.9, w + 0.325), (0.765, H - 0.45, w + 0.338), "hitam-cat")
    a.box((-0.8, 0.585, -0.75), (0.7, 0.592, 0.8), "kain-batik", ink=0.003)
    a.box((-0.3, 0.592, -0.1), (0.1, 0.61, 0.3), "papan-tulis", 0.004, ink=0.003)
    with a.di((0, 0, 0)):
        lampu(a, H + 0.1, 0.3)
    with a.di((0, H - 0.62, w + 0.13)):
        papan_nama(a, ["POS RONDA RT 03"], 1.7, 0.3, "putih", "merah", 0)
    with a.di((-0.4, 0, w + 0.55)):
        sandal(a, 2)
    a.grup("atap")
    atap_limasan(a, -w, w, -w, w, H + 0.05, 1.15, 0.45, "genteng-tua", lis="jati-tua", usuk=0.4)
    simpan(a)


def gapura():
    a = Aset("gapura", 110)
    s, H = 4.2, 4.3
    for x in (-s, s):
        for i, (w, y0, y1, k) in enumerate(((0.85, 0, 0.4, "batu"), (0.72, 0.4, 0.55, "beton"), (0.58, 0.55, 3.0, "tembok-bata"), (0.68, 3.0, 3.14, "beton"), (0.5, 3.14, 4.2, "tembok-bata"), (0.66, 4.2, 4.36, "beton"))):
            a.box((x - w, y0, -w * 0.75), (x + w, y1, w * 0.75), k, 0.015, ink=0.01, dirt=0.25 if y0 < 1 else 0.12)
        for i in range(3):  # stepped candi top
            w = 0.52 - i * 0.14
            a.box((x - w, 4.36 + i * 0.28, -w * 0.75), (x + w, 4.36 + (i + 1) * 0.28, w * 0.75), "tembok-bata", 0.01, ink=0.008, dirt=0.2), a.box((x - w - 0.05, 4.36 + (i + 1) * 0.28 - 0.06, -w * 0.75 - 0.05), (x + w + 0.05, 4.36 + (i + 1) * 0.28, w * 0.75 + 0.05), "beton", 0.008, ink=0.006)
        a.lathe([(0.12, 0), (0.05, 0.08), (0.13, 0.22), (0.1, 0.34), (0.03, 0.42), (0, 0.62)], "beton", (x, 5.2, 0), 14, ink=0.006)
        for z in (-1, 1):
            a.add(S.move(S.prism([(-0.26, 0), (0, -0.36), (0.26, 0), (0, 0.36)], 0, 0.05, 0.012), (x, 1.75, z * 0.435), np.eye(3) if z > 0 else S.spin(math.pi)), "beton", ink=0.006), a.add(S.move(S.prism([(-0.13, 0), (0, -0.18), (0.13, 0), (0, 0.18)], 0.05, 0.08, 0.008), (x, 1.75, z * 0.435), np.eye(3) if z > 0 else S.spin(math.pi)), "kuningan", ink=0.004)
    a.box((-s + 0.45, 4.36 - 0.02, -0.26), (s - 0.45, 5.15, 0.26), "hijau", 0.02, ink=0.011, dirt=0.12)
    for y in (4.34, 5.15):
        a.box((-s + 0.4, y, -0.32), (s - 0.4, y + 0.09, 0.32), "beton", 0.012, ink=0.008, dirt=0.2)
    for t, tx in ((0, "SELAMAT DATANG"), (math.pi, "SELAMAT JALAN")):
        for txt, y, q in ((tx, 4.84, 0.32), ("DESA SUMBER ASRI", 4.44, 0.46)):
            p, _ = tulisan(txt, q, 0.03, wide=6.0)
            a.add(S.move(p, S.spin(t) @ A(0, y, 0.262), S.spin(t)), "kuningan" if q > 0.25 else "putih", ink=0.004, sheet=True)
    a.grup("atap")
    for p in pelana(-s + 0.2, s - 0.2, -0.75, 0.75, 5.18, 0.62):
        genteng(a, p, "genteng-tua"), kaso(a, p, "jati-tua")
    bubungan(a, (-s + 0.2, 5.8, 0), (s - 0.2, 5.8, 0), "genteng-tua")
    for x in (-s - 1.4, s + 1.4):
        with a.di((x, 0, 0.3)):
            pot(a, 0.26, 0.42, "putih", "bunga")
    simpan(a)


def makam():
    a = Aset("nisan", 111)
    for k in range(4):
        a.grup(f"nisan{k + 1}")
        with a.di((0, 0, 0)):
            if k < 3:  # curb with soil and two headstones
                w, L = 0.42, 0.95
                kk = ("keramik-hijau", "tegel-abu", "keramik-putih")[k]
                for lo, hi in (((-w, 0, -L), (-w + 0.12, 0.3, L)), ((w - 0.12, 0, -L), (w, 0.3, L)), ((-w, 0, -L), (w, 0.3, -L + 0.12)), ((-w, 0, L - 0.12), (w, 0.3, L))):
                    a.box(lo, hi, kk, 0.01, ink=0.006, dirt=0.35)
                a.add(R.rough(S.box((-w + 0.1, 0.05, -L + 0.1), (w - 0.1, 0.27, L - 0.1), 0.04, 1, (3, 1, 7)), 0.02, kit.rng, 8), "tanah", ink=0)
            else:
                a.add(R.rough(S.box((-0.36, -0.1, -0.9), (0.36, 0.26, 0.9), 0.14, 2, (3, 1, 8)), 0.03, kit.rng, 5), "tanah", ink=0.004)
            for z, big in ((-0.8, 1), (0.8, 0.75)):
                a.add(S.move(S.prism([(-0.16, 0), (0.16, 0), (0.17, 0.5), (0.1, 0.62), (0, 0.72), (-0.1, 0.62), (-0.17, 0.5)], -0.035, 0.035, 0.012), (0, 0.2, z), scale=big), ("putih", "batu-gelap", "granit", "jati-tua")[k], ink=0.006, dirt=0.3)
            if k < 2:
                for i in range(16):
                    daun_(a, A(rr(-0.25, 0.25), 0.28, rr(-0.6, 0.6)), unit(kit.rng.normal(0, 1, 3) * A(1, 0.2, 1) + UP * 0.2), 0.06, 0.04, "bunga-merah" if i % 3 else "bunga-putih", 0.2)
    simpan(a, reach=0.8)
    b = Aset("cungkup", 112)
    alas(b, -2.5, 2.5, -2.5, 2.5, 0.25, "batu", "tegel-abu")
    for x in (-2.3, 2.3):
        for z in (-2.3, 2.3):
            tiang_beton(b, x, z, 0.25, 2.8, 0.22, "putih")
        b.box((x - 0.1, 0.25, -2.2), (x + 0.1, 0.95, 2.2), "putih", 0.01, ink=0.007, dirt=0.25)
    b.box((-2.2, 0.25, -2.4), (2.2, 0.95, -2.2), "putih", 0.01, ink=0.007, dirt=0.25)
    for s in (-1, 1):
        with b.di((s * 0.9, 0.25, -0.2)):
            b.box((-0.5, 0, -1.05), (0.5, 0.22, 1.05), "granit", 0.02, ink=0.006), b.box((-0.38, 0.22, -0.92), (0.38, 0.42, 0.92), "granit", 0.02, ink=0.006)
            for z in (-0.82, 0.82):
                b.add(S.move(S.prism([(-0.15, 0), (0.15, 0), (0.16, 0.45), (0, 0.66), (-0.16, 0.45)], -0.035, 0.035, 0.012), (0, 0.42, z)), "batu-gelap", ink=0.005)
    b.grup("atap")
    atap_limasan(b, -2.5, 2.5, -2.5, 2.5, 2.8, 1.8, 0.6, "genteng-tua", lis="jati-tua")
    simpan(b)


def saung():
    a = Aset("saung", 113)
    w, H, Y = 1.35, 2.4, 0.55
    for x in (-w, w):
        for z in (-w, w):
            a.box((x - 0.15, -0.6, z - 0.15), (x + 0.15, 0.12, z + 0.15), "batu", 0.02, ink=0.006, dirt=0.3), a.add(balok((x, 0.1, z), (x, H, z), 0.12, 0.12), "jati-tua", ink=0.005)
    for z in np.linspace(-w, w, 4):
        a.add(balok((-w - 0.1, Y - 0.07, z), (w + 0.1, Y - 0.07, z), 0.07, 0.1), "jati-tua", ink=0.003)
    for z in np.arange(-w - 0.08, w + 0.1, 0.13):
        a.add(balok((-w - 0.12, Y, z), (w + 0.12, Y, z), 0.12, 0.028), "jati", ink=0.0025, dirt=0.1)
    for p0, p1 in (((-w, -w), (w, -w)), ((-w, -w), (-w, w)), ((w, -w), (w, w))):
        for y in (0.45, 0.25):
            a.add(bambu((p0[0], Y + y, p0[1]), (p1[0], Y + y, p1[1]), 0.026, 7), "bambu", ink=0.003)
        for t in np.linspace(0.1, 0.9, 7):
            a.add(bambu((p0[0] + (p1[0] - p0[0]) * t, Y, p0[1] + (p1[1] - p0[1]) * t), (p0[0] + (p1[0] - p0[0]) * t, Y + 0.45, p0[1] + (p1[1] - p0[1]) * t), 0.016, 6), "bambu", ink=0.002)
    a.box((-1.0, Y + 0.014, -0.95), (1.0, Y + 0.02, 0.9), "kain-batik", ink=0.003)
    with a.di((0, Y, 0)):
        meja(a, 1.0, 0.6, 0.32, "jati", 0.05)
        a.lathe([(0, 0.32), (0.04, 0.32), (0.042, 0.45), (0.036, 0.45), (0.034, 0.33), (0, 0.33)], "kaca", (0.2, 0, 0.1), 12, ink=0.0015)
    a.grup("atap")
    # thatch: layers of straw hanging over each other
    for p in pelana(-w - 0.5, w + 0.5, -w - 0.55, w + 0.55, H - 0.42, 1.75):
        o, s, t, n, L, *_ = bidang(*p)
        wide = np.linalg.norm(p[1] - p[0])
        for j in range(11):
            y = j * L / 11
            m = int(wide / 0.021)
            for i in range(m):
                x = (i + kit.rng.random()) * wide / m
                q = o + s * x + t * (y - 0.12 + rr(-0.05, 0.04)) + n * (0.07 + rr(0, 0.02))
                a.add(bar(q, o + s * (x + rr(-0.03, 0.03)) + t * min(L, y + 0.42) + n * 0.05, rr(0.012, 0.03), 0.01, n), "jerami", ink=0.0007)
        for x in np.linspace(0.15, wide - 0.15, 6):
            a.add(bambu(o + s * x, o + s * x + t * L, 0.024, 6), "bambu-tua", ink=0.002)
    a.add(S.tube([(-w - 0.55, H + 1.4, 0), (w + 0.55, H + 1.4, 0)], 0.09, 10), "sabut", ink=0.004)
    simpan(a)


def warung_makan():
    a = Aset("warung-makan", 114)
    W, D, H = 12.0, 8.0, 3.0
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.3, "batu", "tegel")
    for x in np.linspace(-W / 2 + 0.2, W / 2 - 0.2, 5):
        for z in (-D / 2 + 0.2, 0.0, D / 2 - 0.2):
            soko(a, x, z, 0.3, H, 0.15, "jati-tua")
    for z in (-D / 2 + 0.2, 0, D / 2 - 0.2):
        a.add(balok((-W / 2 - 0.2, H + 0.05, z), (W / 2 + 0.2, H + 0.05, z), 0.11, 0.15), "jati-tua", ink=0.005)
    kw = dict(luar="gedhek", dalam="gedhek", t=0.05, dirt=0.15)
    sisi(a, (W / 2, -D / 2 + 0.2), (-W / 2, -D / 2 + 0.2), H - 0.3, [("p", 2, 0.9, 2.0, 0, "papan", {"buka": 0.4})], 0.3, **kw)
    sisi(a, (-W / 2, -1.6), (W / 2 - 4, -1.6), H - 0.3, [("k", 4, 3.0, 1.1, 1.0), ("p", 7.2, 0.9, 2.05, 0, "papan", {"buka": 0.6})], 0.3, **kw)
    for p0, p1 in (((-W / 2 + 0.2, D / 2 - 0.2), (-1.6, D / 2 - 0.2)), ((1.6, D / 2 - 0.2), (W / 2 - 0.2, D / 2 - 0.2)), ((-W / 2 + 0.2, 0), (-W / 2 + 0.2, D / 2 - 0.2)), ((W / 2 - 0.2, 0), (W / 2 - 0.2, D / 2 - 0.2))):
        a.add(bambu((p0[0], 1.05, p0[1]), (p1[0], 1.05, p1[1]), 0.035, 8), "bambu", ink=0.004), a.add(bambu((p0[0], 0.42, p0[1]), (p1[0], 0.42, p1[1]), 0.03, 8), "bambu", ink=0.003)
        L = np.hypot(p1[0] - p0[0], p1[1] - p0[1])
        for t in np.arange(0.1, L, 0.22) / L:
            a.add(bambu((p0[0] + (p1[0] - p0[0]) * t, 0.4, p0[1] + (p1[1] - p0[1]) * t), (p0[0] + (p1[0] - p0[0]) * t, 1.05, p0[1] + (p1[1] - p0[1]) * t), 0.016, 6), "bambu", ink=0.002)
    a.grup("isi")
    for x in (-4.0, -0.2, 3.6):
        for z in (0.7, 2.6):
            with a.di((x, 0.3, z), rr(-3, 3)):
                meja(a, 1.7, 0.75, 0.74, "jati")
                for q in (-0.62, 0.62):
                    with a.di((0, 0, q)):
                        bangku(a, 1.6, "jati")
                with a.di((0.3, 0.74, 0)):
                    for i, k in enumerate(("merah", "hitam-cat", "hijau")):
                        a.lathe([(0, 0), (0.03, 0), (0.03, 0.13), (0.012, 0.17), (0.012, 0.2), (0, 0.2)], k, (i * 0.08, 0, 0), 10, ink=0.002)
                a.lathe([(0, 0), (0.09, 0), (0.12, 0.02), (0.115, 0.022), (0, 0.008)], "keramik-putih", (-0.35, 0.74, 0.15), 18, ink=0.002)
    with a.di((-2.0, 0.3, -3.5)):
        meja(a, 3.0, 0.65, 0.8, "jati-tua", rak=True)
        with a.di((-0.8, 0.8, 0)):
            kompor(a)
        for i in range(3):
            with a.di((0.2 + i * 0.45, 0.8, 0)):
                panci(a, 0.16, 0.18)
    with a.di((4.0, 0.3, -2.4), -90):  # charcoal grill
        a.box((-0.7, 0.5, -0.22), (0.7, 0.72, 0.22), "besi", 0.01, ink=0.006, dirt=0.4)
        for x in (-0.6, 0.6):
            a.add(bar((x, 0, 0), (x, 0.5, 0), 0.05, 0.3), "besi", ink=0.004)
        for i in range(5):
            a.add(S.move(S.lathe([(0, -0.14), (0.02, -0.13), (0.045, 0), (0.035, 0.09), (0.012, 0.13), (0.04, 0.19), (0, 0.18)], 9), (-0.5 + i * 0.24, 0.755, 0), S.facing((0, 0, 1)), scale=0.95), "ikan" if "ikan" in KIND else "roti", ink=0.002)
    a.grup("atap")
    with a.di((0, 2.4, D / 2 + 0.06)):
        papan_nama(a, ["WARUNG IKAN BAKAR"], 4.2, 0.5, "jati-tua", "kuningan", 0)
    atap_limasan(a, -W / 2, W / 2, -D / 2, D / 2, H, 2.2, 0.8, "genteng-tua", lis="jati-tua")
    simpan(a, n_rays=20)


def loket():
    a = Aset("loket", 115)
    W, D, H = 6.0, 4.0, 2.8
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.2, "semen", "keramik-putih")
    h = H - 0.2
    kw = dict(band=(0.9, "dinding2"), dirt=0.15)
    sisi(a, (-W / 2, D / 2), (W / 2, D / 2), h, [("k", 1.4, 1.5, 0.95, 1.0), ("p", 3.7, 0.75, 2.0, 0, "panel", {"daun": "plastik-biru", "buka": 0.4}), ("p", 5.1, 0.75, 2.0, 0, "panel", {"daun": "plastik-biru"})], 0.2, **kw)
    sisi(a, (W / 2, D / 2), (W / 2, -D / 2), h, [("r", 2, 0.8, 0.28, 1.9)], 0.2, **kw), sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("p", 4.8, 0.8, 2.0, 0, "panel", {})], 0.2, **kw), sisi(a, (-W / 2, -D / 2), (-W / 2, D / 2), h, [("j", 2, 1.1, 1.0, 1.0, "nako", {})], 0.2, **kw)
    sisi(a, (-0.1, -D / 2), (-0.1, D / 2), h, [], 0.2, luar="dalam", dalam="dalam"), sisi(a, (1.5, -D / 2), (1.5, D / 2), h, [], 0.2, luar="dalam", dalam="dalam", t=0.1)
    a.box((-W / 2 + 0.55, 1.15, D / 2 - 0.3), (-W / 2 + 2.25, 1.2, D / 2 + 0.3), "jati", 0.008, ink=0.005)
    for x in (0.7, 2.2):
        with a.di((x, 0.2, -0.9)):
            kloset(a)
    with a.di((-1.6, 0.2, 0.9)):
        kursi_plastik(a, "plastik-merah")
    for i in range(7):  # fishing rods for hire
        a.add(S.tube([(-W / 2 - 0.12, 0.05, -0.8 + i * 0.2), (-W / 2 - 0.02 - 0.0, 2.7, -0.7 + i * 0.18)], 0.009, 5), "bambu", ink=0.0015)
    with a.di((-1.6, 2.28, D / 2 + 0.07)):
        papan_nama(a, ["LOKET PEMANCINGAN"], 2.4, 0.34, "biru", "putih", 0)
    a.grup("atap")
    pelat(a, (-W / 2 - 0.4, H, -D / 2 - 0.4), (W / 2 + 0.4, H + 0.14, D / 2 + 0.6), "putih", "beton-tua", dirt=0.3)
    simpan(a)


def gazebo():
    a = Aset("gazebo", 116)
    w, H = 1.9, 2.6
    pelat(a, (-2.25, 0, -2.25), (2.25, 0.3, 2.25), "batu", "tegel-abu", dirt=0.25)
    for x in (-w, w):
        for z in (-w, w):
            soko(a, x, z, 0.3, H, 0.14, "jati")
    for p, q in (((-w, -w), (w, -w)), ((-w, w), (-w, -w)), ((w, -w), (w, w))):
        P0, P1 = A(p[0], 0, p[1]), A(q[0], 0, q[1])
        inn = unit(-(P0 + P1))
        a.add(balok(P0 + UP * 0.72 + inn * 0.12, P1 + UP * 0.72 + inn * 0.12, 0.36, 0.04), "jati", ink=0.005), a.add(balok(P0 + UP * 1.15, P1 + UP * 1.15, 0.06, 0.09), "jati", ink=0.004)
        for t in np.linspace(0.08, 0.92, 9):
            a.add(balok(P0 + (P1 - P0) * t + UP * 0.72, P0 + (P1 - P0) * t + UP * 1.12, 0.05, 0.025), "jati", ink=0.0025)
        for t in (0.25, 0.75):
            c = P0 + (P1 - P0) * t + inn * 0.1
            a.box(c + A(-0.1, 0.3, -0.1), c + A(0.1, 0.7, 0.1), "batu", 0.01, ink=0.004)
    for p, q in (((-w - 0.1, H, -w), (w + 0.1, H, -w)), ((-w - 0.1, H, w), (w + 0.1, H, w)), ((-w, H, -w - 0.1), (-w, H, w + 0.1)), ((w, H, -w - 0.1), (w, H, w + 0.1))):
        a.add(balok(p, q, 0.1, 0.14), "jati", ink=0.004)
    a.grup("atap")
    lo, hi = (-w - 0.6, w + 0.6) * 2, (-0.04, 0.04) * 2
    for p in perisai(lo, H - 0.35, hi, H + 2.15):
        genteng(a, p, "genteng-tua"), kaso(a, p, "jati", usuk=0.45, bawah="jati-tua"), lisplang(a, p[0], p[1], "jati-tua", 0.14)
    for p, q in jurai(lo, H - 0.35, hi, H + 2.15):
        bubungan(a, p, q, "genteng-tua")
    a.lathe([(0.16, 0), (0.1, 0.08), (0.15, 0.2), (0.08, 0.33), (0.02, 0.4), (0, 0.55)], "genteng", (0, H + 2.15, 0), 16, ink=0.004)
    simpan(a)


def main_anak():
    a = Aset("ayunan", 117)
    for x in (-1.9, 1.9):
        for s in (-1, 1):
            a.add(S.tube([(x, 0, s * 0.8), (x, 2.2, 0)], 0.032, 10), "besi-merah", ink=0.004, dirt=0.15)
        a.add(S.tube([(x, 0.7, -0.55), (x, 0.7, 0.55)], 0.022, 8), "besi-merah", ink=0.003)
    a.add(S.tube([(-2.05, 2.22, 0), (2.05, 2.22, 0)], 0.036, 10), "besi-kuning", ink=0.004)
    for x, t in ((-0.95, 0.12), (0.95, -0.22)):
        z = math.sin(t) * 1.7
        y = 2.2 - math.cos(t) * 1.7
        for s in (-0.22, 0.22):
            for i in range(24):
                q = i / 24
                a.add(S.move(S.tube([(math.cos(k) * 0.011, 0, math.sin(k) * 0.022) for k in np.linspace(0, math.tau, 7)], 0.004, 4), (x + s, 2.2 + (y - 2.2) * (q + 0.02), z * (q + 0.02)), S.facing((0, 0, 1)) if i % 2 else S.facing((1, 0, 0))), "galvanis", ink=0.0008)
        a.box((x - 0.26, y - 0.03, z - 0.12), (x + 0.26, y, z + 0.12), "kayu-cat", 0.008, ink=0.005)
    simpan(a)
    b = Aset("perosotan", 118)
    for x in (-0.32, 0.32):
        b.add(S.tube([(x, 0, -1.7), (x, 1.75, -0.95), (x, 2.45, -0.95)], 0.026, 8), "besi-biru", ink=0.004), b.add(S.tube([(x, 0, -0.35), (x, 1.75, -0.4), (x, 2.45, -0.4)], 0.026, 8), "besi-biru", ink=0.004)
        b.add(S.tube([(x, 2.45, -0.95), (x, 2.45, -0.4)], 0.026, 8), "besi-biru", ink=0.003)
    for i in range(6):
        t = (i + 0.5) / 6.3
        b.add(S.tube([(-0.32, 1.75 * t, -1.7 + 0.75 * t), (0.32, 1.75 * t, -1.7 + 0.75 * t)], 0.02, 7), "besi-kuning", ink=0.003)
    b.box((-0.34, 1.72, -0.97), (0.34, 1.76, -0.38), "besi", 0.005, ink=0.005)
    path = S.bend([(0, 1.76, -0.4), (0, 1.66, -0.15), (0, 0.42, 1.35), (0, 0.28, 1.8)], 0.35, 6)
    b.add(S.sweep([(-0.33, 0.16), (-0.3, 0.16), (-0.27, 0.012), (0.27, 0.012), (0.3, 0.16), (0.33, 0.16), (0.3, -0.012), (-0.3, -0.012)], path, UP), "besi-merah", ink=0.006, dirt=0.15)
    b.add(S.tube([(-0.3, 0, 1.55), (-0.3, 0.32, 1.55)], 0.022, 7), "besi-biru"), b.add(S.tube([(0.3, 0, 1.55), (0.3, 0.32, 1.55)], 0.022, 7), "besi-biru")
    simpan(b)
    c = Aset("bangku-taman", 119)
    for x in (-0.7, 0.7):
        c.box((x - 0.06, 0, -0.22), (x + 0.06, 0.4, 0.22), "beton", 0.015, ink=0.006, dirt=0.3), c.add(balok((x, 0.38, -0.2), (x, 0.85, -0.32), 0.1, 0.07, (0, 0, 1)), "beton", ink=0.005, dirt=0.2)
    for z in (-0.14, 0.0, 0.14):
        c.add(balok((-0.95, 0.42, z), (0.95, 0.42, z), 0.12, 0.035), "kayu-hijau" if "kayu-hijau" in KIND else "kayu-cat", ink=0.004)
    for y in (0.58, 0.74):
        c.add(balok((-0.95, y, -0.21 - (y - 0.4) * 0.26), (0.95, y, -0.21 - (y - 0.4) * 0.26), 0.035, 0.12), "kayu-cat", ink=0.004)
    simpan(c)


def roda_sepeda(a, r_=0.33):
    a.add(S.move(S.tube([(math.cos(q) * r_, 0, math.sin(q) * r_) for q in np.linspace(0, math.tau, 33)], 0.02, 8), turn=S.facing((1, 0, 0))), "karet", ink=0.003), a.add(S.move(S.tube([(math.cos(q) * (r_ - 0.026), 0, math.sin(q) * (r_ - 0.026)) for q in np.linspace(0, math.tau, 33)], 0.01, 6), turn=S.facing((1, 0, 0))), "krom", ink=0.001)
    for i in range(18):
        q = i / 18 * math.tau
        a.add(bar((0.02 * (-1) ** i, math.cos(q + 0.5) * 0.02, math.sin(q + 0.5) * 0.02), (0, math.cos(q) * (r_ - 0.03), math.sin(q) * (r_ - 0.03)), 0.003, 0.003), "krom", ink=0.0006)
    a.lathe([(0, -0.05), (0.022, -0.05), (0.022, 0.05), (0, 0.05)], "besi", turn=S.facing((1, 0, 0)), sides=10)


def gerobak():
    """Two vendors' pushcarts: bakso with pots, bowls and lettering, es dawet with jars."""
    for name, seed, body, teks in (("gerobak-bakso", 120, "kayu-biru", ["BAKSO & MIE AYAM", "Pak Slamet"]), ("gerobak-es", 121, "hijau-muda", ["ES DAWET AYU", "Segar - Manis"])):
        a = Aset(name, seed)
        w, d, Y = 0.72, 0.36, 0.55
        for x in (-w, w):
            for z in (-d, d):
                a.add(balok((x, 0.3 if x < 0 else 0.0, z), (x, 1.98, z), 0.045, 0.045), "jati", ink=0.004)
        a.box((-w - 0.03, Y, -d - 0.02), (w + 0.03, Y + 0.42, d + 0.02), body, 0.008, ink=0.007, dirt=0.15), a.box((-w - 0.08, Y + 0.42, -d - 0.06), (w + 0.08, Y + 0.46, d + 0.06), "alumunium", 0.006, ink=0.005)
        for t in (0, 180):
            with a.di((0, 0, 0), t):
                p, _ = tulisan(teks[0], 0.16, 0.004, wide=1.3)
                a.add(S.move(p, (0.1, Y + 0.27, d + 0.022)), "merah" if seed == 120 else "putih", ink=0, sheet=True)
                p, _ = tulisan(teks[1], 0.1, 0.004, wide=1.0)
                a.add(S.move(p, (0.44 if t == 0 else -0.42, Y + 0.1, d + 0.022), scale=0.62), "putih" if seed == 120 else "merah", ink=0, sheet=True)
        for s in (-1, 1):
            with a.di((-0.15, 0.36, s * (d + 0.08)), 90):
                roda_sepeda(a, 0.35)
        a.add(S.tube([(-0.15, 0.36, -d - 0.08), (-0.15, 0.36, d + 0.08)], 0.015, 7), "besi")
        for s in (-1, 1):
            a.add(balok((-w, Y + 0.3, s * d * 0.9), (-w - 0.55, Y + 0.38, s * d * 0.9), 0.045, 0.045), "jati", ink=0.003)
        yc = Y + 0.46
        gx0, gx1 = 0.12, w - 0.02  # glass display
        for z in (-d + 0.02, d - 0.02):
            a.box((gx0, yc, z - 0.003), (gx1, yc + 0.62, z + 0.003), "kaca", ink=0.0015)
        for y in (0.3, 0.6):
            a.box((gx0, yc + y, -d + 0.03), (gx1, yc + y + 0.012, d - 0.03), "kaca-buram", ink=0.002)
        a.add(balok((gx0, yc, d - 0.02), (gx0, yc + 0.64, d - 0.02), 0.03, 0.03), "alumunium", ink=0.002), a.add(balok((gx0, yc, -d + 0.02), (gx0, yc + 0.64, -d + 0.02), 0.03, 0.03), "alumunium", ink=0.002)
        if seed == 120:
            with a.di((-0.34, yc, 0)):
                panci(a, 0.23, 0.3, "alumunium", True)
            for i in range(9):
                a.lathe([(0, 0), (0.045, 0), (0.085, 0.05), (0.08, 0.05), (0.04, 0.006), (0, 0.006)], "keramik-putih", (gx0 + 0.13, yc + 0.02 + i * 0.022, 0.18), 14, ink=0.0015)
            for i in range(22):
                a.lathe([(0, -1), (0.7, -0.7), (1, 0), (0.7, 0.7), (0, 1)], "roti", (gx0 + 0.08 + (i % 6) * 0.075, yc + 0.35, -0.2 + (i // 6) * 0.075), 8, np.eye(3) * 0.033, ink=0.001)
            for i in range(9):
                a.add(R.rough(S.box((-0.05, 0, -0.05), (0.05, 0.05, 0.05), 0.022, 1), 0.012, kit.rng, 25), "bulir", ink=0.001) if False else a.add(S.move(R.rough(S.box((-0.05, 0, -0.05), (0.05, 0.05, 0.05), 0.022, 1), 0.012, kit.rng, 25), (gx0 + 0.1 + (i % 4) * 0.13, yc + 0.615, -0.18 + (i // 4) * 0.14)), "bulir", ink=0.001)
            with a.di((-0.62, 0.0, 0.0), 0):
                pass
        else:
            for i, k in enumerate(("hijau-muda", "merah", "putih")):
                a.lathe([(0, 0), (0.11, 0), (0.13, 0.05), (0.13, 0.3), (0.09, 0.36), (0.1, 0.38), (0, 0.38)], "kaca-buram", (-0.52 + i * 0.27, yc, 0.05), 18, ink=0.003), a.lathe([(0, 0.02), (0.115, 0.03), (0.12, 0.25), (0, 0.25)], k, (-0.52 + i * 0.27, yc, 0.05), 14, ink=0)
            for i in range(12):
                a.lathe([(0, 0), (0.03, 0), (0.036, 0.11), (0.032, 0.11), (0.027, 0.006), (0, 0.006)], "kaca", (gx0 + 0.07 + (i % 6) * 0.085, yc + 0.012 + 0.3 * (i // 6), 0.1), 10, ink=0.001)
        a.grup("atap")
        for p in pelana(-w - 0.16, w + 0.16, -d - 0.2, d + 0.2, 1.98, 0.3):
            gelombang(a, p, "seng-biru" if seed == 120 else "besi-hijau", "seng", 0.05, 0.012, 0.6, 1.0, 0.02, 0.1)
        for s in (-1, 1):
            a.add(S.prism([(-0.55, 0), (0.55, 0), (0, 0.28)], -0.008, 0.008) if False else S.move(S.prism([(-0.5, 0), (0.5, 0), (0, 0.27)], -0.008, 0.008), (s * (w + 0.1), 1.98, 0), S.spin(math.pi / 2)), body, ink=0.004)
        simpan(a, reach=0.9, near=0.12)


def gawang():
    a = Aset("gawang", 122)
    w, H, d = 3.66, 2.44, 1.2  # opening faces +z
    for x in (-w, w):
        a.add(S.tube([(x, 0, 0), (x, H, 0)], 0.055, 12), "besi-putih", ink=0.004, dirt=0.25), a.add(S.tube([(x, H, 0), (x, H * 0.95, -0.5), (x, 0, -d)], 0.028, 8), "besi-putih", ink=0.003)
    a.add(S.tube([(-w - 0.05, H, 0), (w + 0.05, H, 0)], 0.055, 12), "besi-putih", ink=0.004), a.add(S.tube([(-w, 0.03, -d), (w, 0.03, -d)], 0.025, 8), "besi-putih", ink=0.003)
    c = 0.16
    prof = [(0, H), (-0.5, H * 0.95), (-d, 0.02)]
    L = [0, 0.51, 0.51 + math.hypot(d - 0.5, H * 0.95)]
    at = lambda s: A(0, np.interp(s, L, [q[1] for q in prof]) - 0.05 * math.sin(math.pi * s / L[-1]), np.interp(s, L, [q[0] for q in prof]))
    n = int(L[-1] / c)
    for i in range(n + 1):
        p = at(i * L[-1] / n)
        a.add(bar(p + A(-w, 0, 0), p + A(w, 0, 0), 0.004, 0.004), "kain-putih", ink=0.0004)
    for x in np.arange(-w, w + 0.01, c):
        for i in range(0, n, 3):
            a.add(bar(at(i * L[-1] / n) + A(x, 0, 0), at(min(n, i + 3) * L[-1] / n) + A(x, 0, 0), 0.004, 0.004), "kain-putih", ink=0.0004)
    for x in (-w, w):
        for z in np.arange(-0.15, -d, -c):
            hi = np.interp(-z, [0, 0.5, d], [H, H * 0.95, 0])
            a.add(bar((x, 0, z), (x, hi, z), 0.004, 0.004), "kain-putih", ink=0.0004)
        for y in np.arange(0.1, H, c):
            a.add(bar((x, y, 0), (x, y, -np.interp(y, [0, H * 0.95, H], [d, 0.5, 0])), 0.004, 0.004), "kain-putih", ink=0.0004)
    simpan(a, reach=0.6)


def voli():
    a = Aset("net-voli", 123)
    w, H = 4.75, 2.43
    for x in (-w, w):
        a.add(S.tube([(x, 0, 0), (x, H + 0.1, 0)], 0.05, 12), "besi-kuning", ink=0.004, dirt=0.25), a.add(S.tube([(x, H, 0), (x + np.sign(x) * 1.1, 0, 0)], 0.005, 5), "kain-putih", ink=0.0008)
    sag = lambda x: -0.06 * (1 - (x / w) ** 2)
    for y0, r_ in ((H, 0.03), (H - 1.0, 0.012)):
        a.add(S.sweep([(-0.004, -r_), (0.004, -r_), (0.004, r_), (-0.004, r_)], [(x, y0 + sag(x), 0) for x in np.linspace(-w, w, 17)], UP), "kain-putih", ink=0.002)
    for x in np.arange(-w + 0.1, w, 0.1):
        a.add(bar((x, H + sag(x), 0), (x, H - 1 + sag(x), 0), 0.004, 0.004), "hitam-cat", ink=0.0003)
    for y in np.arange(0.1, 1.0, 0.1):
        for q in np.linspace(-w, w, 9)[:-1]:
            x1 = q + 2 * w / 8
            a.add(bar((q, H - y + sag(q), 0), (x1, H - y + sag(x1), 0), 0.004, 0.004), "hitam-cat", ink=0.0003)
    for lo, hi in (((-4.5, -9), (4.5, -8.95)), ((-4.5, 8.95), (4.5, 9)), ((-4.5, -9), (-4.45, 9)), ((4.45, -9), (4.5, 9)), ((-4.5, -3.03), (4.5, -2.97)), ((-4.5, 2.97), (4.5, 3.03))):  # tape lines
        a.box((lo[0], 0.0, lo[1]), (hi[0], 0.055, hi[1]), "terpal", ink=0)
    simpan(a, reach=0.5)


jalankan({"masjid": masjid, "menara": menara, "wudhu": wudhu, "pendopo": pendopo, "gilingan": gilingan, "warung1": lambda: warung("warung-1", 106, False), "warung2": lambda: warung("warung-2", 107, True), "bengkel": bengkel, "pos": pos, "gapura": gapura, "makam": makam, "saung": saung, "warungmakan": warung_makan, "loket": loket, "gazebo": gazebo, "main": main_anak, "gerobak": gerobak, "gawang": gawang, "voli": voli})
