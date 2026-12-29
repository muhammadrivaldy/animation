# bagian: sd4 sd2 guru toilet kantin smp1 smp2 pustaka parkir satpam kantordesa posyandu
"""Schools, village office and other long buildings: rooms in a row behind a colonnade, one or two storeys."""
import kit
from kit import *
from perabot import *
from bangun import *

mulai()
Y0 = 0.35


def meja_murid(a, kind="kayu-cat"):
    """Double school desk with two chairs behind it (pupils look to -z)."""
    meja(a, 1.15, 0.5, 0.7, "kayu-muda", 0.04)
    for x in (-0.29, 0.29):
        with a.di((x, 0, 0.42), 180 + kit.rng.normal(0, 5)):
            kursi(a, "kayu-muda", 0.4, 0.36)
        if kit.rng.random() < 0.4:
            a.box((x - 0.09, 0.7, -0.1), (x + 0.09, 0.715, 0.13), ("biru", "merah", "kuning", "kertas")[kit.rng.integers(4)], ink=0.002)


def garuda(a):
    """Emblem: a golden bird with spread wings and a shield, carved in relief."""
    for s in (-1, 1):
        for i in range(7):
            t = 0.35 + i * 0.2
            q = A(s * math.sin(t) * 0.24, 0.1 - math.cos(t) * 0.14 + 0.05, 0.012)
            a.add(bar((s * 0.03, 0.05, 0.01), q, 0.028, 0.012, (0, 0, 1)), "kuningan", ink=0.002)
    a.add(S.prism([(-0.05, -0.05), (0, -0.11), (0.05, -0.05), (0.05, 0.05), (-0.05, 0.05)], 0, 0.03, 0.004), "merah", ink=0.002)
    a.add(S.prism([(-0.02, 0.05), (0.02, 0.05), (0.03, 0.13), (-0.035, 0.12)], 0, 0.03, 0.006), "kuningan", ink=0.002)
    a.add(S.prism([(-0.05, -0.11), (0.05, -0.11), (0.07, -0.2), (-0.07, -0.2)], 0, 0.016, 0.004), "kuningan", ink=0.002)
    a.box((-0.14, -0.235, 0), (0.14, -0.2, 0.02), "putih", 0.004, ink=0.002)


def isi_kelas(a, w, d, h, lebih=True):
    """Classroom w x d with its board on the -x wall; children sit in rows facing it."""
    with a.di((-w / 2 + 0.07, 1.0, 0), 90):
        a.box((-1.8, 0, 0), (1.8, 1.2, 0.03), "papan-tulis" if kit.rng.random() < 0.5 else "putih", ink=0.004)
        for lo, hi in (((-1.84, -0.04), (1.84, 0)), ((-1.84, 1.2), (1.84, 1.24)), ((-1.84, 0), (-1.8, 1.2)), ((1.8, 0), (1.84, 1.2))):
            a.box((*lo, 0), (*hi, 0.05), "jati", ink=0.003)
        a.box((-0.6, -0.04, 0.03), (0.6, -0.02, 0.12), "jati", ink=0.002)
        for i in range(4):  # some sums on the board
            p, _ = tulisan(("7 x 8 = 56", "24 : 6 = 4", "Senin, 12 Mei", "a + b = c")[i], 0.16, 0.002, wide=1.3)
            a.add(S.move(p, (-0.95 + 1.9 * (i % 2), 0.78 - 0.42 * (i // 2), 0.031)), "kapur" if False else ("putih" if a.g[a.now].n % 2 else "biru"), ink=0, sheet=True)
        with a.di((0, 1.62, 0)):
            garuda(a)
        for x in (-0.5, 0.5):
            with a.di((x, 1.6, 0)):
                bingkai(a, 0.24, 0.32, "kain-biru", "kuningan")
    with a.di((-w / 2 + 1.5, 0, d * 0.28), 90):
        meja(a, 1.2, 0.6, 0.75)
        with a.di((0, 0, -0.55)):
            kursi(a)
        with a.di((-0.35, 0.75, 0)):
            buku(a, 0.3, 0.22)
    nx, nz = max(2, int((w - 3.4) / 1.25)), max(2, int((d - 1.0) / 1.65))
    for i in range(nx):
        for j in range(nz):
            with a.di((-w / 2 + 3.2 + i * 1.25, 0, (j - (nz - 1) / 2) * 1.65), 90 + kit.rng.normal(0, 1.5)):
                meja_murid(a)
    with a.di((w / 2 - 0.3, 0, -d / 2 + 0.8), -90):
        lemari(a, 1.2, 0.45, 1.6, "kayu-cat", True)
    with a.di((w / 2 - 0.07, 1.6, 0.4), -90):
        for i, k in enumerate(("kain-hijau", "kertas", "biru-muda", "krem")):
            with a.di((-1.2 + i * 0.8, 0, 0)):
                bingkai(a, 0.55, 0.7, k, "jati")
    for x in (-w / 4, w / 4):
        with a.di((x, h - 0.05, 0)):
            neon(a)
    if lebih:
        with a.di((w / 2 - 0.35, 0, d / 2 - 0.4)):
            ember(a, "plastik-biru", 0.15, 0.32)
        with a.di((w / 2 - 0.15, 0, d / 2 - 0.8)):
            sapu(a)


def isi_kantor(a, w, d, h):
    for i in range(max(1, int((w - 0.6) / 2.0))):
        for z, t in ((-d / 2 + 1.3, 0), (d / 2 - 1.5, 180)):
            x = -w / 2 + 1.2 + i * 2.0
            with a.di((x, 0, z), t):
                meja(a, 1.3, 0.65, 0.75)
                with a.di((0, 0, -0.55)):
                    kursi(a)
                with a.di((-0.45, 0.75, -0.1)):
                    buku(a, 0.4, 0.26)
                if (i + (t > 0)) % 2 == 0:
                    with a.di((0.2, 0.75, 0.05), 180):
                        a.box((-0.24, 0.1, -0.02), (0.24, 0.42, 0.01), "plastik-hitam", 0.004, ink=0.003)
                        a.box((-0.22, 0.12, 0.01), (0.22, 0.4, 0.012), "kaca", ink=0)
                        a.box((-0.1, 0, -0.06), (0.1, 0.1, 0.02), "plastik-hitam", 0.004)
                        a.box((-0.2, 0, 0.1), (0.2, 0.02, 0.24), "plastik-hitam", 0.004, ink=0.002)
    for i in range(3):
        with a.di((-w / 2 + 0.28, 0, -d / 2 + 1.2 + i * 1.3), 90):
            lemari(a, 1.2, 0.42, 1.8, ("besi-hijau" if False else "plastik-abu"), i == 1)
    with a.di((w / 2 - 0.07, 1.85, 0), -90):
        garuda(a)
    with a.di((w / 2 - 0.35, 0, -d / 2 + 0.5)):
        galon(a, True)
    for x in (-w / 4, w / 4):
        with a.di((x, h - 0.05, 0)):
            neon(a)


def isi_pustaka(a, w, d, h):
    k = ("kain-merah", "biru", "hijau", "kuning", "kertas", "oranye", "kain-batik")
    for i in range(int((w - 2.5) / 1.7)):
        for t in (0, 180):
            with a.di((-w / 2 + 1.0 + i * 1.7, 0, -d / 2 + 2.4), 90 + t):
                with a.di((0, 0, 0.18)):
                    lemari(a, 2.8, 0.32, 1.7, "jati", isi=True)
                    for j in range(4):
                        with a.di((-1.35, 0.1 + j * 0.4, 0.1)):
                            buku(a, 2.7, 0.26, 0.2, k)
    for i in range(max(1, int(w / 3.4))):
        with a.di((-w / 2 + 1.9 + i * 3.2, 0, d / 2 - 1.9)):
            meja(a, 1.9, 0.9, 0.72)
            for x in (-0.5, 0.5):
                for z, t in ((0.65, 180), (-0.65, 0)):
                    with a.di((x, 0, z), t):
                        kursi(a, "kayu-cat")
            a.box((-0.5, 0.72, -0.1), (-0.25, 0.75, 0.1), "biru", ink=0.002)
    for x in (-w / 4, w / 4):
        with a.di((x, h - 0.05, 0)):
            neon(a)


def isi_lab(a, w, d, h):
    for i in range(int((w - 2) / 1.7)):
        for j in range(3):
            with a.di((-w / 2 + 2.4 + i * 1.7, 0, (j - 1) * 2.0), 90):
                meja(a, 1.7, 0.7, 0.8, "putih")
                for x in (-0.4, 0.4):
                    with a.di((x, 0, 0.6)):
                        a.lathe([(0, 0.52), (0.15, 0.52), (0.15, 0.56), (0, 0.56)], "jati", sides=14, ink=0.003)
                        for q in range(4):
                            c, s = math.cos(q * 1.571 + 0.7), math.sin(q * 1.571 + 0.7)
                            a.add(balok((c * 0.16, 0, s * 0.16), (c * 0.1, 0.52, s * 0.1), 0.03, 0.03), "jati")
                for x, k in ((-0.5, "kaca"), (0.1, "kain-biru"), (0.45, "kaca")):
                    a.lathe([(0, 0.8), (0.05, 0.8), (0.055, 0.82), (0.018, 0.9), (0.018, 0.96), (0, 0.96)], k, (x, 0, 0), 12, ink=0.002)
    isi_dinding = [(-w / 2 + 0.07, 90)]
    for x, t in isi_dinding:
        with a.di((x, 1.0, 0), t):
            a.box((-1.6, 0, 0), (1.6, 1.2, 0.03), "putih", ink=0.005)
    for x in (-w / 4, w / 4):
        with a.di((x, h - 0.05, 0)):
            neon(a)


ISI = {"kelas": isi_kelas, "kantor": isi_kantor, "pustaka": isi_pustaka, "lab": isi_lab}


def deret(name, seed, W, D, H, ruang, papan, roofH, over=1.0, lantai_=1, selasar=2.0, genteng_="genteng", jendela_="krepyak"):
    """Row of rooms along x with a colonnade in front (+z). ruang: per storey a list of (kind, share of the width)."""
    a = Aset(name, seed)
    T = H / lantai_  # storey height
    z0, z1, zf = -D / 2, D / 2 - selasar, D / 2
    alas(a, -W / 2, W / 2, z0, zf - 0.12, Y0, "semen", "keramik-putih")
    for x in np.arange(-W / 2 + 2, W / 2, 8):
        a.box((x - 1.2, 0, zf), (x + 1.2, 0.17, zf + 0.4), "semen", 0.01, dirt=0.3, ink=0.007)
    for n in range(lantai_):
        base = Y0 if n == 0 else T * n + 0.12
        h = T * (n + 1) - base - (0 if n == lantai_ - 1 else 0.12)
        rooms = ruang[n]
        tot = sum(q for _, q in rooms)
        x = -W / 2
        cuts = []
        front, back = [], []
        a.grup(f"isi{n + 1}")
        for i, (kind, q) in enumerate(rooms):
            w = W * q / tot
            cx = x + w / 2
            with a.di((cx, base, (z0 + z1) / 2)):
                ISI[kind](a, w - 0.15, D - selasar - 0.15, h)
            u = x + W / 2
            front.append(("p", u + 1.0, 1.05, 2.45, 0, "panel", {"buka": (0.6, 0.0, 0.35, 0.8)[(i + n) % 4], "angin": 0.32}))
            k = max(1, int((w - 2.2) / 1.75))
            for j in range(k):
                c = u + 2.0 + (w - 2.3) * (j + 0.5) / k
                front.append(("j", c, 1.45, 1.45, 1.0, jendela_, {"buka": 0.55 if (j + i) % 3 else 0.0, **({"angin": 0.35} if jendela_ == "kaca" else {})}))
            kb = max(2, int((w - 0.8) / 1.85))
            for j in range(kb):
                c = u + 0.4 + (w - 0.8) * (j + 0.5) / kb
                back.append(("j", W - c, 1.45, 1.35, 1.05, "kaca" if jendela_ != "nako" else "nako", {"buka": 0.4 if (j + i) % 2 else 0.0} if jendela_ != "nako" else {}))
            with a.di((cx - w / 2 + 1.0, base + 2.62, z1 + 0.07)):  # sign over the door
                a.box((-0.42, 0, 0), (0.42, 0.17, 0.015), "hijau", 0.003, ink=0.003)
                txt = papan[n][i]
                p, _ = tulisan(txt, 0.12, 0.003, wide=0.76)
                a.add(S.move(p, (0, 0.042, 0.015)), "putih", ink=0, sheet=True)
            x += w
            if i < len(rooms) - 1:
                cuts.append(x)
        a.grup(f"dinding{n + 1}")
        kw = dict(band=(0.9, "dinding2"), dirt=0.12)
        sisi(a, (-W / 2, z1), (W / 2, z1), h, front, base, **kw)
        sisi(a, (W / 2, z1), (W / 2, z0), h, [], base, **kw)
        sisi(a, (W / 2, z0), (-W / 2, z0), h, back, base, **kw)
        sisi(a, (-W / 2, z0), (-W / 2, z1), h, [], base, **kw)
        for c in cuts:
            sisi(a, (c, z0), (c, z1), h, [], base, luar="dalam", dalam="dalam", t=0.13, dirt=0.05)
        # colonnade
        a.grup(f"selasar{n + 1}")
        k = max(2, round(W / 4.0))
        for i in range(k + 1):
            px = -W / 2 + 0.15 + (W - 0.3) * i / k
            tiang_beton(a, px, zf - 0.2, base, T * (n + 1) - (0.0 if n == lantai_ - 1 else 0.1), 0.26, "dinding")
        a.box((-W / 2, T * (n + 1) - 0.32, zf - 0.3), (W / 2, T * (n + 1) + 0.0, zf - 0.1), "dinding2", 0.01, ink=0.008, dirt=0.1)
        if n < lantai_ - 1:  # floor slab above
            pelat(a, (-W / 2 - 0.05, T * (n + 1), z0 - 0.05), (W / 2 + 0.05, T * (n + 1) + 0.12, zf + 0.02), "dinding", "keramik-putih", dirt=0.15)
        if n > 0:  # railing
            for i in range(k):
                xa, xb = -W / 2 + 0.3 + (W - 0.3) * i / k, -W / 2 + (W - 0.3) * (i + 1) / k
                for y in (0.35, 0.62, 0.95):
                    a.add(S.tube([(xa, base + y, zf - 0.2), (xb, base + y, zf - 0.2)], 0.022, 8), "besi-putih", ink=0.003)
                for q in np.linspace(xa, xb, 5)[1:-1]:
                    a.add(bar((q, base, zf - 0.2), (q, base + 0.95, zf - 0.2), 0.03, 0.03), "besi-putih", ink=0.003)
        for i in range(k):
            px = -W / 2 + 0.15 + (W - 0.3) * (i + 0.5) / k
            if n == 0 and i % 2:
                with a.di((px, base, z1 + 0.35)):
                    bangku(a, 1.8, "kayu-muda", 0.42, 0.32)
            if n == 0 and i % 2 == 0:
                with a.di((px, 0, zf + 0.55), kit.rng.random() * 360):
                    pot(a, 0.2, 0.32, ("semen", "genteng", "putih")[i % 3], ("bunga", "puring", "palem")[(i // 2) % 3])
        langit(a, -W / 2, W / 2, z0, zf, T * (n + 1) - 0.06)
    if lantai_ == 2:  # open stairs at the left end
        a.grup("tangga")
        N = 20
        for i in range(N):
            y = Y0 + (T + 0.12 - Y0) * (i + 1) / N
            a.box((-W / 2 - 1.55, y - 0.18, z1 + 1.9 - 0.28 * (N - i) + 0.0), (-W / 2 - 0.12, y, z1 + 1.9 - 0.28 * (N - i - 1)), "beton", 0.006, ink=0.006, dirt=0.25)
        for sx in (-1.55, -0.14):
            a.add(S.tube([(-W / 2 + sx, Y0 + 1.0, z1 + 1.9 - 0.28 * N), (-W / 2 + sx, T + 1.1, z1 + 1.9)], 0.026, 8), "besi-putih", ink=0.003)
            for i in range(0, N, 3):
                y = Y0 + (T + 0.12 - Y0) * (i + 1) / N
                z = z1 + 1.9 - 0.28 * (N - i - 0.5)
                a.add(bar((-W / 2 + sx, y, z), (-W / 2 + sx, y + 0.92, z), 0.025, 0.025), "besi-putih", ink=0.003)
        for q in (0.35, 0.75):
            z = z1 + 1.9 - 0.28 * N * q
            yb = Y0 + (T - Y0) * (1 - q) - 0.1
            a.box((-W / 2 - 1.45, 0, z - 0.12), (-W / 2 - 1.2, yb, z + 0.12), "beton", 0.01, ink=0.006, dirt=0.2)
        pelat(a, (-W / 2 - 1.6, T, z1 + 1.88 - 0.0), (-W / 2 + 0.05, T + 0.12, zf + 0.02) if zf > z1 + 1.95 else (-W / 2 + 0.05, T + 0.12, z1 + 2.6), "dinding", "keramik-putih")
    a.grup("atap")
    atap_limasan(a, -W / 2, W / 2, z0, zf, H, roofH, over, genteng_, lis="putih", usuk=0.7)
    simpan(a, reach=2.0, n_rays=18)


def toilet():
    a = Aset("sekolah-toilet", 95)
    W, D, H = 7.0, 4.0, 2.8  # along x, front +z
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.2, "semen", "keramik-hijau")
    h = H - 0.2
    a.grup("dinding")
    kw = dict(band=(1.2, "keramik-hijau"), dirt=0.2)
    zf = D / 2 - 1.2
    n = 5
    sisi(a, (-W / 2, zf), (W / 2, zf), h, [("p", (i + 0.5) * W / n, 0.75, 2.0, 0, "panel", {"buka": (0, 0.5, 0, 0.2, 0.8)[i], "daun": "plastik-biru"}) for i in range(n)] + [("r", (i + 0.5) * W / n, 0.6, 0.22, 2.15) for i in range(n)], 0.2, **kw)
    sisi(a, (W / 2, zf), (W / 2, -D / 2), h, [], 0.2, **kw), sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("r", (i + 0.5) * W / n, 0.6, 0.25, 1.9) for i in range(n)], 0.2, **kw), sisi(a, (-W / 2, -D / 2), (-W / 2, zf), h, [], 0.2, **kw)
    for i in range(1, n):
        sisi(a, (-W / 2 + i * W / n, -D / 2), (-W / 2 + i * W / n, zf), h - 0.3, [], 0.2, luar="keramik-hijau", dalam="keramik-hijau", t=0.1, dirt=0.1)
    a.grup("isi")
    for i in range(n):
        with a.di((-W / 2 + (i + 0.35) * W / n, 0.2, -D / 2 + 1.0)):
            kloset(a)
        with a.di((-W / 2 + (i + 0.76) * W / n, 0.2, -D / 2 + 0.5)):
            bak_mandi(a, 0.5, 0.7, 0.7, "keramik-putih")
    a.box((-W / 2, 0.75, D / 2 - 0.62), (W / 2 - 3.4, 0.86, D / 2 - 0.18), "keramik-putih", 0.01, ink=0.006)  # wash basin
    a.box((-W / 2 + 0.1, 0.2, D / 2 - 0.55), (-W / 2 + 0.22, 0.75, D / 2 - 0.25), "keramik-putih")
    a.box((W / 2 - 3.65, 0.2, D / 2 - 0.55), (W / 2 - 3.52, 0.75, D / 2 - 0.25), "keramik-putih")
    a.add(S.tube([(-W / 2 + 0.05, 1.15, D / 2 - 0.2), (W / 2 - 3.5, 1.15, D / 2 - 0.2)], 0.014, 8), "plastik-putih", ink=0.002)
    for x in np.linspace(-W / 2 + 0.4, W / 2 - 3.8, 4):
        a.add(S.tube(S.bend([(x, 1.15, D / 2 - 0.2), (x, 1.15, D / 2 - 0.36), (x, 1.06, D / 2 - 0.38)], 0.03), 0.012, 8), "krom", ink=0.002)
    for x in (-W / 2 + 0.12, 0, W / 2 - 0.12):
        a.add(balok((x, 0.2, D / 2 - 0.12), (x, H - 0.05, D / 2 - 0.12), 0.1, 0.1), "besi-hijau", ink=0.005)
    a.grup("atap")
    atap_sandar(a, -W / 2, W / 2, -D / 2 - 0.4, D / 2 + 0.4, H + 0.55, H - 0.05, "seng-biru", lis="putih")
    for x in (-W / 2 + 0.06, W / 2 - 0.06):
        a.box((x - 0.06, H - 0.02, -D / 2), (x + 0.06, H + 0.2, zf), "dinding", ink=0.004)
    with a.di((-W / 2 - 0.8, 0, -0.8)):
        toren(a, 2.8)
    simpan(a)


def kantin():
    a = Aset("sekolah-kantin", 96)
    W, D, H = 8.0, 5.0, 2.7
    alas(a, -W / 2, W / 2, -D / 2, D / 2, 0.2, "semen", "semen")
    h, zf = H - 0.2, 0.3
    kw = dict(band=(0.9, "dinding2"), dirt=0.2)
    a.grup("dinding")
    dinding(a, (-W / 2, zf), (W / 2, zf), 0.95, 0.2, luar="keramik-putih", dalam="dalam")
    a.box((-W / 2, 1.13, zf - 0.25), (W / 2, 1.18, zf + 0.25), "keramik-putih", 0.01, ink=0.006)
    sisi(a, (W / 2, zf), (W / 2, -D / 2), h, [("p", 1.8, 0.8, 2.0, 0, "papan", {"buka": 0.3})], 0.2, **kw), sisi(a, (W / 2, -D / 2), (-W / 2, -D / 2), h, [("r", 2, 0.9, 0.3, 1.8), ("r", 6, 0.9, 0.3, 1.8)], 0.2, **kw), sisi(a, (-W / 2, -D / 2), (-W / 2, zf), h, [], 0.2, **kw)
    sisi(a, (0, -D / 2), (0, zf), h, [], 0.2, luar="dalam", dalam="dalam", dirt=0.05)
    for x in (-W / 2 + 0.1, 0, W / 2 - 0.1):
        for z in (zf, D / 2 - 0.15):
            a.add(balok((x, 0.2, z), (x, H, z), 0.12, 0.12), "jati", ink=0.005)
        a.add(balok((x, H + 0.03, -D / 2), (x, H + 0.03, D / 2 + 0.3), 0.08, 0.12), "jati", ink=0.004)
    a.grup("isi")
    for s in (-1, 1):
        with a.di((s * 2, 0.2, -1.9)):
            lemari(a, 2.6, 0.4, 1.8, "jati", isi=True)
            for j in range(4):
                for i in range(12):
                    a.box((-1.2 + i * 0.2, 0.12 + j * 0.42, -0.05), (-1.04 + i * 0.2, 0.12 + j * 0.42 + rr(0.14, 0.3), 0.15), ("merah", "kuning", "hijau", "oranye", "biru", "kardus")[kit.rng.integers(6)], 0.01, ink=0.002)
        with a.di((s * 2 - 0.8, 1.18, zf)):
            for i in range(5):
                a.lathe([(0, 0), (0.07, 0), (0.075, 0.2), (0.05, 0.21), (0, 0.21)], "kaca-buram", (i * 0.19, 0, 0), 14, ink=0.002)
                a.lathe([(0, 0.21), (0.06, 0.21), (0.06, 0.24), (0, 0.24)], ("plastik-merah", "plastik-kuning", "plastik-hijau")[i % 3], (i * 0.19, 0, 0), 14, ink=0.002)
        with a.di((s * 2.0, 0.2, 1.5)):
            meja(a, 2.0, 0.7, 0.74, "kayu-biru")
            for z in (-0.55, 0.55):
                with a.di((0, 0, z)):
                    bangku(a, 1.9, "kayu-biru")
    for i in range(14):  # sachets hanging in strips
        x = -W / 2 + 0.4 + i * 0.55
        for j in range(5):
            a.box((x - 0.045, H - 0.35 - j * 0.12, zf + 0.02), (x + 0.045, H - 0.24 - j * 0.12, zf + 0.03), ("merah", "kuning", "hijau-muda", "oranye", "biru-muda")[(i * 3) % 5], ink=0.0015)
    a.grup("atap")
    atap_pelana(a, -W / 2, W / 2, -D / 2, D / 2, H, 1.2, 0.6, "genteng", lis="jati-tua")
    simpan(a)


def parkir():
    a = Aset("sekolah-parkir", 97)
    W, D, H = 18.0, 5.0, 2.4
    pelat(a, (-W / 2, 0, -D / 2), (W / 2, 0.1, D / 2), "beton", dirt=0.35)
    for x in np.linspace(-W / 2 + 0.3, W / 2 - 0.3, 6):
        a.add(S.tube([(x, 0.1, -D / 2 + 0.6), (x, H + 0.05, -D / 2 + 0.6)], 0.045, 10), "besi-biru", ink=0.004)
        a.add(S.tube([(x, 0.1, D / 2 - 0.8), (x, H + 0.3, D / 2 - 0.8)], 0.045, 10), "besi-biru", ink=0.004)
        a.add(bar((x, H - 0.0, -D / 2 + 0.1), (x, H + 0.42, D / 2 - 0.1), 0.05, 0.09), "besi-biru", ink=0.004)
        a.add(bar((x, H - 0.55, -D / 2 + 0.6), (x, H + 0.08, -D / 2 + 1.3), 0.035, 0.035), "besi-biru", ink=0.003)
    a.add(S.tube([(-W / 2 + 0.3, 0.42, -D / 2 + 0.9), (W / 2 - 0.3, 0.42, -D / 2 + 0.9)], 0.025, 8), "besi-kuning", ink=0.003)
    a.grup("atap")
    q = (A(W / 2 + 0.2, H + 0.02, -D / 2 - 0.1), A(-W / 2 - 0.2, H + 0.02, -D / 2 - 0.1), A(-W / 2 - 0.2, H + 0.45, D / 2 + 0.1), A(W / 2 + 0.2, H + 0.45, D / 2 + 0.1))
    gelombang(a, q, "seng-biru", "seng")
    simpan(a)


def satpam():
    a = Aset("pos-satpam", 98)
    W, H = 2.5, 2.8
    alas(a, -W / 2, W / 2, -W / 2, W / 2, 0.2, "semen", "keramik-putih")
    kw = dict(band=(0.9, "dinding2"), dirt=0.12)
    h = H - 0.2
    j = ("j", 1.25, 1.5, 1.1, 1.0, "alum", {"buka": 0.4})
    sisi(a, (-W / 2, W / 2), (W / 2, W / 2), h, [j], 0.2, **kw), sisi(a, (W / 2, W / 2), (W / 2, -W / 2), h, [("p", 1.25, 0.8, 2.05, 0, "panel", {"buka": 0.6})], 0.2, **kw), sisi(a, (W / 2, -W / 2), (-W / 2, -W / 2), h, [], 0.2, **kw), sisi(a, (-W / 2, -W / 2), (-W / 2, W / 2), h, [j], 0.2, **kw)
    a.grup("isi")
    with a.di((0, 0.2, 0.6)):
        meja(a, 1.2, 0.5)
    with a.di((0, 0.2, -0.1), 0):
        kursi_plastik(a, "plastik-biru")
    a.grup("atap")
    pelat(a, (-W / 2 - 0.45, H, -W / 2 - 0.45), (W / 2 + 0.45, H + 0.14, W / 2 + 0.45), "putih", "beton-tua", dirt=0.25)
    simpan(a)


def posyandu():
    a = Aset("posyandu", 99)
    x0, x1, z0, z1, H = -4.5, 4.5, -4.0, 4.0, 3.2
    alas(a, x0, x1, z0, z1, 0.3, "semen", "keramik-putih")
    h, zf = H - 0.3, 2.0
    kw = dict(band=(0.8, "dinding2"), dirt=0.12)
    a.grup("dinding")
    win = ("kaca", {"buka": 0.5, "angin": 0.3})
    sisi(a, (x0, zf), (x1, zf), h, [("j", 1.6, 1.4, 1.45, 0.85, *win), ("p", 4.5, 1.4, 2.35, 0, "panel", {"buka": 0.7, "angin": 0.3}), ("j", 7.4, 1.4, 1.45, 0.85, *win)], 0.3, **kw)
    sisi(a, (x1, zf), (x1, z0), h, [("j", 3.0, 1.4, 1.4, 0.9, *win)], 0.3, **kw), sisi(a, (x1, z0), (x0, z0), h, [("j", 2.2, 1.2, 1.1, 1.1, "nako", {}), ("j", 6.8, 1.2, 1.1, 1.1, "nako", {})], 0.3, **kw), sisi(a, (x0, z0), (x0, zf), h, [("j", 3.0, 1.4, 1.4, 0.9, *win)], 0.3, **kw)
    sisi(a, (1.4, z0), (1.4, zf), h, [("p", 4.6, 0.85, 2.1, 0, "panel", {"buka": 0.4})], 0.3, luar="dalam", dalam="dalam", dirt=0.04)
    a.grup("isi")
    with a.di((-2.8, 0.3, -3.0)):
        meja(a, 1.5, 0.7)
        with a.di((-0.5, 0.75, 0)):
            buku(a, 0.4, 0.25)
        with a.di((0, 0, -0.55)):
            kursi(a)
    for i in range(5):
        with a.di((-4.0 + i * 0.75, 0.3, 1.2), 180 + rr(-8, 8)):
            kursi_plastik(a, ("plastik-merah", "plastik-biru", "plastik-hijau")[i % 3])
    # hanging baby scale (dacin) on a tripod
    with a.di((-0.3, 0.3, -1.4)):
        for q in range(3):
            c, s = math.cos(q * 2.09), math.sin(q * 2.09)
            a.add(bambu((c * 0.75, 0, s * 0.75), (0, 1.95, 0), 0.02, 7), "bambu", ink=0.003)
        a.add(bar((-0.35, 1.55, 0), (0.35, 1.6, 0), 0.018, 0.03), "kuningan", ink=0.002)
        a.add(S.tube([(0, 1.9, 0), (0, 1.58, 0)], 0.005, 5), "besi", ink=0.001)
        for s in (-1, 1):
            a.add(S.tube([(-0.33, 1.55, 0), (-0.33 + s * 0.14, 0.95, 0)], 0.005, 5), "kain-putih", ink=0.001)
        a.add(R.rough(S.box((-0.5, 0.72, -0.13), (-0.16, 0.97, 0.13), 0.07, 2), 0.01, kit.rng, 7), "kain-biru", ink=0.004)
        a.lathe([(0, 1.36), (0.05, 1.36), (0.05, 1.46), (0, 1.48)], "kuningan", (0.25, 0, 0), 12)
    with a.di((3.0, 0.3, -2.8), 90):
        a.box((-1.0, 0.62, -0.35), (1.0, 0.7, 0.35), "kasur", 0.02, ink=0.004)
        for x in (-0.9, 0.9):
            for z in (-0.3, 0.3):
                a.add(S.tube([(x, 0, z), (x, 0.62, z)], 0.02, 8), "besi-putih", ink=0.003)
        a.add(R.rough(S.box((-0.95, 0.7, -0.22), (-0.6, 0.78, 0.22), 0.04, 2), 0.01, kit.rng, 7), "kain-putih", ink=0.003)
    with a.di((4.1, 0.3, 0.6), -90):
        lemari(a, 1.2, 0.42, 1.7, "putih", True)
    for i, k in enumerate(("hijau-muda", "biru-muda", "krem")):
        with a.di((-3.4 + i * 1.0, 2.0, z0 + 0.075)):
            if i != 1:
                bingkai(a, 0.6, 0.8, k)
    a.grup("teras")
    for x in (x0 + 0.2, -1.4, 1.4, x1 - 0.2):
        tiang_beton(a, x, z1 - 0.15, 0.3, H, 0.22)
    a.box((x0, H - 0.28, z1 - 0.26), (x1, H - 0.02, z1 - 0.04), "dinding2", 0.01, ink=0.007)
    with a.di((-3.0, 0.3, 2.5)):
        bangku(a, 1.8)
    with a.di((0, H + 0.0, z1 + 0.52)):
        papan_nama(a, ["POSYANDU MELATI", "Desa Sumber Asri"], 3.4, 0.75, "hijau", "putih", 0, [1.3, 0.8]) if False else None
    with a.di((0, 2.35, z1 - 0.02)):
        papan_nama(a, ["POSYANDU MELATI"], 3.0, 0.42, "hijau", "putih", 0)
    a.grup("halaman")
    for i in range(6):
        with a.di((-4 + i * 1.6 + (0.6 if i > 2 else -0.3), 0, z1 + 0.5)):
            pot(a, 0.16, 0.26, "putih", ("bunga", "puring", "lidah")[i % 3])
    a.grup("atap")
    langit(a, x0, x1, z0, z1, H - 0.05)
    atap_limasan(a, x0, x1, z0, z1, H, 2.2, 0.8, "genteng", lis="putih")
    simpan(a)


kls = lambda *t: [("kelas", 1)] * len(t)
jalankan({
    "sd4": lambda: deret("sd-kelas-4", 81, 36, 9, 3.5, [kls(1, 2, 3, 4)], [["KELAS 1", "KELAS 2", "KELAS 3", "KELAS 4"]], 2.8),
    "sd2": lambda: deret("sd-kelas-2", 82, 20, 9, 3.5, [kls(1, 2)], [["KELAS 5", "KELAS 6"]], 2.6, 0.9),
    "guru": lambda: deret("sd-kantor", 83, 18, 9, 3.5, [[("kantor", 1.4), ("kantor", 0.8), ("pustaka", 1.2)]], [["RUANG GURU", "KEPALA SEKOLAH", "PERPUSTAKAAN"]], 2.6, 0.9),
    "toilet": toilet, "kantin": kantin, "parkir": parkir, "satpam": satpam, "posyandu": posyandu,
    "smp1": lambda: deret("smp-kelas-7", 84, 56, 10, 7.4, [kls(*range(7)), kls(*range(7))], [["VII A", "VII B", "VII C", "VII D", "VIII A", "VIII B", "VIII C"], ["VIII D", "IX A", "IX B", "IX C", "IX D", "MUSIK", "OSIS"]], 3, 1.0, 2, 2.1, "genteng", "kaca"),
    "smp2": lambda: deret("smp-lab", 85, 30, 10, 7.4, [[("lab", 1.2), ("lab", 1.2), ("kelas", 1)], kls(1, 2, 3)], [["LAB IPA", "LAB KOMPUTER", "VII E"], ["VII F", "VIII E", "IX E"]], 3, 1.0, 2, 2.1, "genteng", "kaca"),
    "pustaka": lambda: deret("smp-pustaka", 86, 24, 12, 3.8, [[("pustaka", 1.4), ("kantor", 1.2), ("kantor", 0.8)]], [["PERPUSTAKAAN", "RUANG GURU", "KEPALA SEKOLAH"]], 3, 1.0, 1, 2.2, "genteng", "kaca"),
    "kantordesa": lambda: deret("kantor-desa", 87, 28, 8, 3.6, [[("kantor", 1), ("kantor", 1.2), ("kantor", 1), ("pustaka", 0.8)]], [["PELAYANAN", "SEKRETARIAT", "KEPALA DESA", "ARSIP"]], 3, 0.9, 1, 2.0, "genteng-tua"),
})
