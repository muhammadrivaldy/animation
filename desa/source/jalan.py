# bagian: basket tiang pagar pagar2 halaman kampung papan sepeda
"""Things along the roads and in the yards: poles, fences, gates, flags, wells, coops, washing, signs, bicycles."""
import kit
from kit import *
from perabot import *
from bangun import *

mulai()


def isolator(a, x, y, z):
    a.lathe([(0, 0), (0.035, 0), (0.05, 0.02), (0.03, 0.035), (0.045, 0.055), (0.028, 0.07), (0.036, 0.09), (0.015, 0.11), (0, 0.11)], "keramik-putih", (x, y, z), 14, ink=0.0025)


def tiang():
    for name, seed, trafo, lamp in (("tiang-listrik", 401, False, True), ("tiang-listrik-2", 402, False, False), ("tiang-trafo", 403, True, True)):
        a = Aset(name, seed)  # wires leave along x at y = 8.55 (z = -0.62, 0, 0.62) and 7.55
        H = 9.0
        a.add(R.rough(S.lathe([(0, 0), (0.17, 0), (0.165, 0.5), (0.1, H), (0, H)], 20), 0.0, kit.rng, 3), "beton", ink=0.008, dirt=0.15)
        a.lathe([(0.17, 0), (0.24, 0.02), (0.22, 0.12), (0.165, 0.16)], "semen", sides=18, ink=0.006, dirt=0.3)
        a.add(balok((0, 8.45, -0.8), (0, 8.45, 0.8), 0.09, 0.09), "besi", ink=0.005)
        for s in (-1, 1):
            a.add(bar((0, 8.0, 0), (0, 8.42, s * 0.55), 0.03, 0.03), "besi", ink=0.003)
        for z in (-0.62, 0.0, 0.62):
            isolator(a, 0.0 if z else 0.0, 8.5 if z else H, z)
        for i in range(3):
            a.lathe([(0, 0), (0.03, 0), (0.035, 0.05), (0, 0.06)], "keramik-putih", (0.12, 7.45 + i * 0.12, 0), 12, S.facing((1, 0, 0)), ink=0.002)
        a.add(S.tube([(0.1, 7.3, 0), (0.15, 5.5, 0.0), (0.17, 2.6, 0)], 0.012, 6), "plastik-hitam", ink=0.0015)
        for k in range(4):  # loose loops of phone and internet cable
            c = A(0.0, 6.3 - k * 0.1, 0.0)
            R0 = rr(0.17, 0.28)
            a.add(S.tube([c + A(math.cos(q) * (R0 * 0.6) + 0.1, math.sin(q) * R0 - R0 * 0.8, 0.12 + rr(0, 0.02)) for q in np.linspace(0, math.tau, 19)], 0.007, 5), "plastik-hitam", ink=0.0012)
        a.box((-0.15, 5.9, 0.1), (0.15, 6.35, 0.24), "plastik-abu", 0.02, ink=0.004, dirt=0.2)
        a.box((-0.13, 1.9, 0.135), (0.13, 2.28, 0.165), "kuning", 0.003, ink=0.003), a.add(S.prism([(-0.02, 1.98), (0.05, 2.1), (0.0, 2.1), (0.03, 2.22), (-0.06, 2.08), (-0.005, 2.08)], 0.165, 0.17), "hitam-cat", ink=0)
        for y, w, k in ((1.45, 0.24, "putih"), (1.2, 0.18, "krem")):  # stuck-on notices
            a.box((-w / 2, y, 0.155), (w / 2, y + 0.2, 0.162), k, ink=0.0015, dirt=0.2)
            p, _ = tulisan("SEDOT WC" if y > 1.3 else "KOST PUTRI", 0.06, 0.001, wide=w - 0.03)
            a.add(S.move(p, (0, y + 0.1, 0.162)), "merah" if y > 1.3 else "biru", ink=0, sheet=True)
        if lamp:
            a.add(S.tube(S.bend([(0, 6.9, 0.05), (0, 7.5, 0.5), (0, 7.62, 1.7)], 0.5, 8), 0.03, 10), "galvanis", ink=0.004)
            a.add(S.move(S.box((-0.11, -0.05, -0.05), (0.11, 0.05, 0.42), 0.035, 2), (0, 7.62, 1.65)), "plastik-abu", ink=0.004), a.box((-0.085, 7.555, 1.68), (0.085, 7.572, 2.0), "lampu", 0.004, ink=0.001)
        if trafo:
            for s in (-1, 1):
                a.add(balok((-0.55, 5.0, s * 0.16), (0.9, 5.0, s * 0.16), 0.08, 0.1), "besi", ink=0.004)
            with a.di((0.48, 5.05, 0)):
                a.box((-0.32, 0, -0.26), (0.32, 0.95, 0.26), "plastik-abu", 0.03, ink=0.008, dirt=0.2)
                for s in (-1, 1):
                    for i in range(9):
                        a.box((-0.28 + i * 0.067, 0.12, s * 0.26), (-0.265 + i * 0.067, 0.8, s * 0.36), "plastik-abu", ink=0.002)
                a.box((-0.36, 0.95, -0.3), (0.36, 1.0, 0.3), "plastik-abu", 0.01, ink=0.005)
                for x in (-0.2, 0, 0.2):
                    a.lathe([(0, 0), (0.05, 0), (0.06, 0.03), (0.035, 0.05), (0.055, 0.08), (0.032, 0.1), (0.048, 0.13), (0.028, 0.15), (0.02, 0.24), (0, 0.24)], "keramik-merah", (x, 1.0, 0), 14, ink=0.003)
                    a.add(S.tube(S.bend([(x, 1.24, 0), (x - 0.1, 1.9, 0.0), (-0.42, 2.9, x * 3.1)], 0.3, 6), 0.007, 5), "plastik-hitam", ink=0.001)
            a.box((-0.2, 1.6, 0.15), (0.22, 2.4, 0.4), "plastik-abu", 0.01, ink=0.006, dirt=0.25) if False else None
        simpan(a, reach=0.8, n_rays=20)
    a = Aset("tiang-bendera", 404)
    bendera(a, 8.0, 1.8)
    simpan(a, reach=0.6)
    a = Aset("umbul-umbul", 405)
    p = [(0, 0, 0), (0.02, 2.0, 0), (0.15, 3.6, 0), (0.7, 4.7, 0)]
    a.add(S.tube(S.bend(p, 1.0, 8), 0.022, 7), "bambu", ink=0.003)
    n = 15
    for j, k in enumerate(("kain-merah", "kain-putih", "kain-merah")):
        v = np.linspace(j / 3, (j + 1) / 3, 6)
        y = 4.5 - v * 3.0
        X = np.interp(y, [2.0, 3.6, 4.7], [0.02, 0.15, 0.7])
        P = np.stack([np.stack([X + q * 0.42, y, 0.03 * np.sin(q * 3 + v * 14)], -1) for q in (0.02, 0.35, 0.7, 1.0)], 1).reshape(-1, 3)
        g = np.arange(24).reshape(6, 4)
        F = [tuple(f) for f in np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4).tolist()]
        a.add((P, F, S.unwrap(P, F)), k, ink=0.002, sheet=True, dirt=0.3), a.add((P, [f[::-1] for f in F], S.unwrap(P, F)), k, ink=0.002, sheet=True, dirt=0.3)
    simpan(a, reach=0.4)


def dinding_pagar(a, h, kind="dinding2", topi="beton", L=2.0, pilar=True, cincin=0.0):
    pelat(a, (-L / 2 - 0.05, 0, -0.07), (L / 2 + 0.05, h, 0.07), kind, dirt=0.35)
    a.box((-L / 2 - 0.05, h, -0.1), (L / 2 + 0.05, h + 0.06, 0.1), topi, 0.008, ink=0.006, dirt=0.3)
    if pilar:
        a.box((-L / 2 - 0.13, 0, -0.13), (-L / 2 + 0.13, cincin or h + 0.18, 0.13), kind, 0.01, ink=0.007, dirt=0.3), a.box((-L / 2 - 0.17, cincin or h + 0.18, -0.17), (-L / 2 + 0.17, (cincin or h + 0.18) + 0.07, 0.17), topi, 0.01, ink=0.006, dirt=0.3)


def pagar():
    """Fence panels 2 m long along x, post at their left end, outside to +z."""
    a = Aset("pagar-sekolah", 411)
    dinding_pagar(a, 0.6, cincin=1.6)
    for y in (0.78, 1.38):
        a.add(bar((-0.95, y, 0), (1.0, y, 0), 0.03, 0.03), "besi-biru", ink=0.003)
    for x in np.arange(-0.8, 0.98, 0.125):
        a.add(bar((x, 0.66, 0), (x, 1.5, 0), 0.016, 0.016), "besi-biru", ink=0.002), a.lathe([(0, 0), (0.014, 0.01), (0, 0.055)], "kuningan", (x, 1.5, 0), 6, ink=0.001)
    simpan(a, reach=0.7)
    a = Aset("pagar-tembok", 412)  # pierced blocks between brick posts
    dinding_pagar(a, 0.45, "dinding", cincin=1.02)
    with a.di((0.08, 0.51, 0)):
        roster(a, 1.86, 0.36, "putih", n=6, t=0.09)
    a.box((-0.86, 0.87, -0.09), (1.05, 0.93, 0.09), "beton", 0.008, ink=0.005, dirt=0.3)
    simpan(a, reach=0.7)
    a = Aset("pagar-makam", 413)
    dinding_pagar(a, 0.6, "tembok-bata", cincin=0.78)
    simpan(a, reach=0.6)
    for k in (1, 2):
        a = Aset(f"pagar-bambu-{k}", 413 + k)
        for x in (-1.0, 0.0):
            a.add(bambu((x, -0.1, 0), (x + rr(-0.03, 0.03), 1.0 + rr(0, 0.1), rr(-0.02, 0.02)), 0.032, 8), "bambu-tua", ink=0.004, dirt=0.2)
        for y in (0.28, 0.74):
            a.add(bambu((-1.05, y + rr(-0.02, 0.02), 0.035), (1.08, y + rr(-0.02, 0.02), 0.035), 0.02, 7), "bambu-tua", ink=0.003)
        x = -0.96
        while x < 0.98:
            if kit.rng.random() > 0.06:
                w = rr(0.035, 0.05)
                a.add(bar((x, 0.03, 0.062), (x + rr(-0.03, 0.03), rr(0.78, 0.98), 0.062 + rr(-0.01, 0.01)), w, 0.011, (0, 0, 1)), ("bambu", "bambu-tua", "bambu")[kit.rng.integers(3)], ink=0.002, dirt=0.25)
            x += rr(0.055, 0.085)
        simpan(a, reach=0.5)


def pagar2():
    a = Aset("pagar-kawat", 421)  # concrete posts with wire mesh
    a.box((-1.05, -0.2, -0.05), (-0.95, 1.55, 0.05), "beton", 0.008, ink=0.005, dirt=0.3)
    for y in (0.15, 0.75, 1.42):
        a.add(bar((-1.05, y, 0.055), (1.05, y, 0.055), 0.006, 0.006), "galvanis", ink=0.0012)
    for x in np.arange(-1.7, 1.02, 0.09):
        for s in (-1, 1):
            x0, y0, x1, y1 = x, 0.12, x + 1.32 * 0.62, 1.44
            if s < 0:
                x0, x1 = x1, x0
            lo, hi = max(min(x0, x1), -1.0), min(max(x0, x1), 1.0)
            if hi - lo > 0.05:
                f = lambda q: y0 + (y1 - y0) * (q - x0) / (x1 - x0)
                a.add(bar((lo, f(lo), 0.055), (hi, f(hi), 0.055), 0.003, 0.003), "galvanis", ink=0.0004)
    simpan(a, reach=0.4)
    a = Aset("pagar-hidup", 422)  # clipped hedge of teh-tehan
    for x in np.arange(-0.9, 1.0, 0.22):
        a.add(S.tube([(x, -0.02, rr(-0.05, 0.05)), (x + rr(-0.05, 0.05), 0.55, rr(-0.05, 0.05))], 0.012, 5), "batang", ink=0.002)
    a.add(R.rough(S.box((-1.08, 0.2, -0.11), (1.08, 0.76, 0.11), 0.06, 4), 0.04, kit.rng, 9), "daun-tua" if "daun-tua" in kit.KIND else "daun", ink=0)
    for i in range(2000):
        x, y, z = rr(-1.05, 1.05), 0.12 + 0.75 * kit.rng.random() ** 0.8, rr(-1, 1)
        half = 0.17 + 0.05 * math.sin(x * 3 + 1)
        side = np.sign(z) if abs(z) > 0.45 else 0
        p = A(x, y if side else 0.86 + rr(-0.05, 0.05), side * half + rr(-0.05, 0.05) if side else z * half)
        d = unit(A(rr(-0.7, 0.7), rr(-0.1, 0.7) + (0.4 if not side else 0), side + rr(-0.5, 0.5)))
        daun_(a, p, d, rr(0.07, 0.11), rr(0.045, 0.065), "daun" if kit.rng.random() < 0.72 else "daun-muda", 0.25)
    simpan(a, reach=0.3, near=0.1, n_rays=12)
    for name, seed, kind, wide, h in (("gerbang-besi", 423, "besi-biru", 2.4, 1.5), ("gerbang-kecil", 424, "besi-hijau", 1.5, 1.05)):
        a = Aset(name, seed)  # one leaf, hinge at the origin, to +x
        for x in (0.03, wide):
            a.add(bar((x, 0.06, 0), (x, h, 0), 0.04, 0.04), kind, ink=0.004)
        for y in (0.08, h * 0.45, h - 0.12):
            a.add(bar((0.03, y, 0), (wide, y, 0), 0.035, 0.03), kind, ink=0.003)
        for x in np.arange(0.14, wide, 0.11):
            a.add(bar((x, 0.08, 0), (x, h + 0.1 * math.sin(x / wide * math.pi), 0), 0.014, 0.014), kind, ink=0.0018), a.lathe([(0, 0), (0.013, 0.01), (0, 0.05)], "kuningan", (x, h + 0.1 * math.sin(x / wide * math.pi), 0), 6, ink=0.001)
        a.box((0.1, 0.12, -0.004), (wide - 0.06, h * 0.45 - 0.04, 0.004), kind, ink=0.002, dirt=0.2)
        simpan(a, reach=0.4)
    a = Aset("pilar-gerbang", 425)
    a.box((-0.2, 0, -0.2), (0.2, 1.75, 0.2), "dinding2", 0.012, ink=0.009, dirt=0.25), a.box((-0.24, 0, -0.24), (0.24, 0.25, 0.24), "batu", 0.012, ink=0.007, dirt=0.3)
    a.box((-0.26, 1.75, -0.26), (0.26, 1.84, 0.26), "beton", 0.012, ink=0.007, dirt=0.3)
    a.lathe([(0, 0), (0.07, 0), (0.07, 0.03), (0.1, 0.05), (0.12, 0.14), (0.09, 0.23), (0, 0.27)], "lampu", (0, 1.84, 0), 18, ink=0.004)
    simpan(a, reach=0.7)


def halaman():
    for k in (1, 2, 3):
        a = Aset(f"jemuran-{k}", 430 + k)
        jemuran(a, 2.6 + k * 0.4, 9)
        simpan(a, reach=0.5)
    a = Aset("sumur", 434)
    for i in range(3):
        a.lathe([(0.42, i * 0.3), (0.52, i * 0.3), (0.525, i * 0.3 + 0.28), (0.42, i * 0.3 + 0.28)], "semen", sides=30, ink=0.007, dirt=0.35)
    a.lathe([(0.0, 0.12), (0.42, 0.12)][::-1], "air", sides=24, ink=0)
    a.add(R.rough(S.lathe([(0.5, 0.0), (1.25, 0.0), (1.25, 0.06), (0.5, 0.08)], 28), 0.008, kit.rng, 3), "semen", ink=0.005, dirt=0.5)
    for s in (-1, 1):
        a.add(balok((s * 0.62, 0, 0), (s * 0.62, 2.05, 0), 0.1, 0.1), "jati-tua", ink=0.005, dirt=0.2)
    a.add(balok((-0.75, 2.05, 0), (0.75, 2.05, 0), 0.09, 0.11), "jati-tua", ink=0.004)
    a.lathe([(0, -0.03), (0.12, -0.03), (0.09, 0), (0.12, 0.03), (0, 0.03)], "besi", (0, 1.88, 0), 20, S.facing((0, 0, 1)), ink=0.003), a.add(bar((0, 1.9, 0), (0, 2.0, 0), 0.03, 0.05), "besi", ink=0.002)
    a.add(S.tube([(0.115, 1.88, 0), (0.115, 1.25, 0)], 0.008, 6), "kain-putih", ink=0.001), a.add(S.tube([(-0.115, 1.88, 0), (-0.2, 1.3, 0.2), (-0.45, 0.92, 0.3)], 0.008, 6), "kain-putih", ink=0.001)
    with a.di((0.115, 0.98, 0)):
        ember(a, "plastik-hitam", 0.11, 0.22)
    with a.di((0.95, 0.07, 0.4)):
        ember(a, "plastik-biru")
    simpan(a, reach=0.8)
    a = Aset("kandang-kecil", 435)  # backyard coop on legs
    for x in (-0.7, 0.7):
        for z in (-0.45, 0.45):
            a.add(bambu((x, 0, z), (x, 1.35 if z > 0 else 1.15, z), 0.03, 7), "bambu-tua", ink=0.004)
    for z in np.arange(-0.45, 0.5, 0.05):
        a.add(bar((-0.74, 0.45, z), (0.74, 0.45, z), 0.034, 0.014), "bambu", ink=0.0018, dirt=0.3)
    for p0, p1 in (((-0.7, 0.45), (0.7, 0.45)), ((0.7, 0.45), (0.7, -0.45)), ((0.7, -0.45), (-0.7, -0.45)), ((-0.7, -0.45), (-0.7, 0.45))):
        n = int(np.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.075)
        for i in range(n):
            t = (i + 0.5) / n
            x, z = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t
            a.add(bar((x, 0.45, z), (x, 1.2, z), 0.024, 0.024), "bambu", ink=0.0018, dirt=0.15)
        for y in (0.7, 1.0):
            a.add(bar((p0[0], y, p0[1]), (p1[0], y, p1[1]), 0.022, 0.03), "bambu-tua", ink=0.002)
    gelombang(a, (A(0.95, 1.08, -0.7), A(-0.95, 1.08, -0.7), A(-0.95, 1.42, 0.72), A(0.95, 1.42, 0.72)), "seng-karat", "seng-karat")
    a.add(bar((0.3, 0.0, 0.95), (0.3, 0.46, 0.46), 0.2, 0.02), "papan-lapuk", ink=0.003)
    simpan(a, reach=0.6)
    a = Aset("tumpukan-kayu", 436)
    kayu_bakar(a, 1.8, 0.9, 0.5)
    for x in (-0.95, 0.95):
        a.add(bambu((x, 0, 0), (x, 1.05, 0), 0.025, 7), "bambu-tua", ink=0.003)
    simpan(a, reach=0.5)
    a = Aset("lincak", 437)
    for x in (-0.85, 0.85):
        for z in (-0.35, 0.35):
            a.add(bambu((x, 0, z), (x, 0.42, z), 0.03, 8), "bambu-tua", ink=0.004)
        a.add(bambu((x, 0.36, -0.42), (x, 0.36, 0.42), 0.026, 8), "bambu-tua", ink=0.003)
    for z in np.arange(-0.4, 0.41, 0.052):
        a.add(bar((-1.0, 0.41, z), (1.0, 0.41, z), 0.046, 0.016), "bambu", ink=0.002, dirt=0.15)
    simpan(a, reach=0.5)


def kampung():
    a = Aset("gubuk-sawah", 441)
    for x in (-1.1, 1.1):
        for z in (-0.9, 0.9):
            a.add(bambu((x, -0.3, z), (x, 2.3, z), 0.045, 8), "bambu-tua", ink=0.004)
    for z in np.arange(-0.9, 0.92, 0.07):
        a.add(bar((-1.2, 0.72, z), (1.2, 0.72, z), 0.06, 0.02), "bambu", ink=0.002, dirt=0.2)
    dinding(a, (1.1, -0.9), (-1.1, -0.9), 0.8, 0.74, 0.03, luar="gedhek", dalam="gedhek", dirt=0.2)
    for p in pelana(-1.6, 1.6, -1.4, 1.4, 1.95, 1.0):
        o, s, t, n, L, *_ = bidang(*p)
        wide = np.linalg.norm(p[1] - p[0])
        for j in range(8):
            for i in range(int(wide / 0.026)):
                x = rr(0, wide)
                q = o + s * x + t * (j * L / 8 - 0.1 + rr(-0.05, 0.04)) + n * (0.05 + rr(0, 0.02))
                a.add(bar(q, o + s * (x + rr(-0.03, 0.03)) + t * min(L, j * L / 8 + 0.4) + n * 0.035, rr(0.014, 0.032), 0.01, n), "jerami", ink=0.0008)
    a.add(S.tube([(-1.62, 2.97, 0), (1.62, 2.97, 0)], 0.07, 8), "sabut", ink=0.004)
    with a.di((0.5, 0.73, 0)):
        gentong(a, 0.1, 0.22)
    simpan(a, reach=0.9, n_rays=18)
    a = Aset("orang-orangan", 442)
    a.add(bambu((0, -0.2, 0), (0, 1.85, 0), 0.025, 7), "bambu-tua", ink=0.003), a.add(bambu((-0.75, 1.35, 0), (0.75, 1.35, 0), 0.02, 7), "bambu-tua", ink=0.003)
    kain(a, -0.33, 0.33, 1.38, 0.75, "kain-merah", "baju")
    for s in (-1, 1):
        kain(a, min(s * 0.3, s * 0.68), max(s * 0.3, s * 0.68), 1.38, 0.24, "kain-merah")
    a.lathe([(0, 0), (0.09, 0.02), (0.12, 0.11), (0.1, 0.2), (0, 0.25)], "karung", (0, 1.52, 0), 14, ink=0.004)
    a.lathe([(0.34, 0), (0.18, 0.09), (0.05, 0.2), (0, 0.22), (0, 0.2), (0.17, 0.075), (0.33, -0.012)], "gedhek", (0, 1.7, 0), 24, ink=0.004)
    simpan(a, reach=0.4)
    a = Aset("tumpukan-bata", 443)
    for y in range(9):
        for i in range(8 - y // 4):
            for j in range(3):
                with a.di((-0.9 + i * 0.235 + rr(-0.01, 0.01), 0.055 + y * 0.055, -0.25 + j * 0.24 + rr(-0.012, 0.012)), rr(-3, 3) + (90 if y % 2 and False else 0)):
                    a.box((-0.11, -0.026, -0.055 * 2), (0.11, 0.026, 0.055 * 1.8), "bata", 0.003, ink=0.0025, dirt=0.15)
    simpan(a, reach=0.4)
    a = Aset("tumpukan-pasir", 444)
    n = 22
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    y = 0.75 * np.clip(1 - np.hypot(u, v), 0, 1) ** 0.9 * (1 + 0.12 * np.sin(u * 5) * np.cos(v * 4)) - 0.02
    P = np.stack([u * 1.5, y, v * 1.25], -1).reshape(-1, 3)
    q = np.arange(n * n).reshape(n, n)
    F = [tuple(f) for f in np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4).tolist()]
    a.add((P, F, S.unwrap(P, F)), "pasir", sheet=True, ink=0)
    a.add(S.tube([(0.35, 0.35, 0.3), (0.95, 1.25, 0.65)], 0.017, 8), "jati", ink=0.002)
    a.add(S.move(S.box((-0.11, -0.16, -0.006), (0.11, 0.14, 0.006), 0.004), (0.3, 0.3, 0.27), S.spin(0.8)), "besi", ink=0.003)
    simpan(a, reach=0.5)
    a = Aset("tong-sampah", 445)
    for i, (k, t) in enumerate((("plastik-hijau", "ORGANIK"), ("plastik-kuning", "ANORGANIK"))):
        with a.di((-0.32 + i * 0.64, 0, 0)):
            a.lathe([(0, 0.12), (0.2, 0.12), (0.25, 0.78), (0.265, 0.78), (0.265, 0.82), (0.24, 0.82), (0.19, 0.16), (0, 0.16)], k, sides=26, ink=0.005, dirt=0.2)
            a.lathe([(0.27, 0.82), (0.27, 0.85), (0.2, 0.95), (0, 0.98)], k, sides=26, ink=0.004)
            p, _ = tulisan(t, 0.09, 0.003, wide=0.3)
            V = p[0]
            a.add((np.stack([V[:, 0], V[:, 1] + 0.5, np.sqrt(np.maximum(0.236**2 - V[:, 0] ** 2, 0)) + V[:, 2] * 0.5 + 0.002], 1), p[1], p[2]), "putih", ink=0, sheet=True)
    for x in (-0.62, 0.62):
        a.add(S.tube([(x, 0, 0), (x, 0.62, 0)], 0.022, 8), "besi", ink=0.003)
    a.add(S.tube([(-0.62, 0.62, 0.0), (0.62, 0.62, 0.0)], 0.018, 8), "besi", ink=0.002)
    simpan(a, reach=0.5)


def papan():
    for name, seed, teks, w, h, k, c, size in (
        ("papan-sd", 451, ["PEMERINTAH KABUPATEN KLATEN", "SD NEGERI 1 SUMBER ASRI", "Jalan Desa No. 12"], 3.4, 1.3, "biru", "putih", [0.8, 1.4, 0.7]),
        ("papan-smp", 452, ["PEMERINTAH KABUPATEN KLATEN", "SMP NEGERI 2 SUMBER ASRI", "Jalan Desa No. 40"], 3.8, 1.4, "biru", "putih", [0.8, 1.4, 0.7]),
        ("papan-balai", 453, ["PEMERINTAH DESA SUMBER ASRI", "KANTOR KEPALA DESA", "Jalan Desa No. 25"], 3.6, 1.4, "putih", "hitam-cat", [0.9, 1.3, 0.7]),
        ("papan-pancing", 454, ["PEMANCINGAN TIRTA ASRI", "Lele - Nila - Gurame"], 3.2, 1.0, "hijau", "kuning", [1.2, 0.8]),
        ("papan-ayam", 455, ["PETERNAKAN AYAM", "Dilarang masuk tanpa izin"], 2.4, 0.9, "kuning", "hitam-cat", [1.2, 0.8]),
        ("papan-sapi", 456, ["KELOMPOK TERNAK SAPI", "NGUDI MULYO"], 2.4, 0.9, "hijau", "putih", [1, 1.1]),
        ("papan-kambing", 457, ["TERNAK KAMBING BAROKAH", "Aqiqah & Qurban"], 2.4, 0.9, "biru", "kuning", [1.1, 0.8]),
        ("papan-makam", 458, ["MAKAM UMUM", "DESA SUMBER ASRI"], 2.0, 0.7, "hijau", "putih", [1.1, 0.8]),
    ):
        a = Aset(name, seed)
        papan_nama(a, teks, w, h, k, c, 0.9, size)
        for x in (-w / 2 + 0.15, w / 2 - 0.15):
            a.box((x - 0.16, 0, -0.16), (x + 0.16, 0.12, 0.16), "semen", 0.02, ink=0.005, dirt=0.3)
        with a.di((0, 0, 0)):
            a.box((-w / 2, 0.9, 0.022), (w / 2, 0.9 + h, 0.03), k, ink=0.002)
        simpan(a, reach=0.7)
    for name, seed, kind in (("rambu-sekolah", 461, "anak"), ("rambu-hati", 462, "seru"), ("rambu-jalan", 463, "nama")):
        a = Aset(name, seed)
        a.add(S.tube([(0, 0, 0), (0, 2.5, 0)], 0.03, 12), "galvanis", ink=0.004, dirt=0.2)
        a.box((-0.13, 0, -0.13), (0.13, 0.08, 0.13), "semen", 0.02, ink=0.005, dirt=0.3)
        if kind == "nama":
            for t, y, s in (("JL. DESA", 2.2, 1), ("GG. MELATI", 2.42, -1)):
                with a.di((0, y, 0), 0 if s > 0 else 80):
                    a.box((-0.05, 0, 0.032), (0.75, 0.18, 0.042), "hijau", 0.003, ink=0.003)
                    p, _ = tulisan(t, 0.13, 0.002, wide=0.68)
                    a.add(S.move(p, (0.35, 0.045, 0.042)), "putih", ink=0, sheet=True), a.add(S.move(p, (0.35, 0.045, 0.032), S.spin(math.pi)), "putih", ink=0, sheet=True)
        else:
            q = 0.36
            dia = [(0, -q), (q, 0), (0, q), (-q, 0)]
            a.add(S.move(S.prism(dia, 0.032, 0.04, 0.003), (0, 2.25, 0)), "kuning", ink=0.004), a.add(S.move(S.prism([(x * 0.93, y * 0.93) for x, y in dia], 0.04, 0.042), (0, 2.25, 0)), "hitam-cat", ink=0), a.add(S.move(S.prism([(x * 0.88, y * 0.88) for x, y in dia], 0.042, 0.0435), (0, 2.25, 0)), "kuning", ink=0)
            if kind == "seru":
                a.add(S.move(S.prism([(-0.025, -0.05), (0.025, -0.05), (0.035, 0.18), (-0.035, 0.18)], 0.0435, 0.045), (0, 2.25, 0)), "hitam-cat", ink=0), a.add(S.move(S.prism([(0.032 * math.cos(t), -0.11 + 0.032 * math.sin(t)) for t in np.linspace(0, math.tau, 13)[:-1]], 0.0435, 0.045), (0, 2.25, 0)), "hitam-cat", ink=0)
            else:  # two children walking
                for x, k in ((-0.08, 1.0), (0.09, 0.82)):
                    T = lambda pts: S.move(S.prism([(x + px * k, py * k - 0.02) for px, py in pts], 0.0435, 0.045), (0, 2.25, 0))
                    a.add(T([(0.03 * math.cos(t), 0.15 + 0.03 * math.sin(t)) for t in np.linspace(0, math.tau, 13)[:-1]]), "hitam-cat", ink=0)
                    a.add(T([(-0.035, 0.0), (0.035, 0.0), (0.03, 0.11), (-0.03, 0.11)]), "hitam-cat", ink=0)
                    a.add(T([(-0.03, 0.0), (0.0, 0.0), (-0.035, -0.13), (-0.06, -0.12)]), "hitam-cat", ink=0), a.add(T([(0.0, 0.0), (0.03, 0.0), (0.06, -0.12), (0.035, -0.13)]), "hitam-cat", ink=0)
                    a.add(T([(0.025, 0.1), (0.035, 0.085), (0.085, 0.03), (0.07, 0.02)]), "hitam-cat", ink=0)
        simpan(a, reach=0.4)


def sepeda():
    from kit import Aset as _A
    for name, seed, kind in (("sepeda-1", 471, "besi-biru"), ("sepeda-2", 472, "besi-merah")):
        a = _A(name, seed)  # old roadster, along z, front to +z
        rw = 0.34
        for z in (-0.54, 0.54):
            with a.di((0, rw, z)):
                T = S.facing((1, 0, 0))
                ring = lambda r_, w, k, i: a.add(S.move(S.tube([(math.cos(q) * r_, 0, math.sin(q) * r_) for q in np.linspace(0, math.tau, 41)], w, 8), turn=T), k, ink=i)
                ring(rw - 0.018, 0.018, "karet", 0.0025), ring(rw - 0.042, 0.009, "krom", 0.001)
                for i in range(28):
                    q = i / 28 * math.tau
                    a.add(bar((0.03 * (-1) ** i, math.cos(q + 0.7 * (-1) ** (i // 2)) * 0.02, math.sin(q + 0.7 * (-1) ** (i // 2)) * 0.02), (0, math.cos(q) * (rw - 0.045), math.sin(q) * (rw - 0.045)), 0.0024, 0.0024), "krom", ink=0.0004)
                a.add(S.move(S.lathe([(0, -0.05), (0.02, -0.05), (0.02, 0.05), (0, 0.05)], 12), turn=T), "krom", ink=0.0015)
                n = 22
                q0 = np.radians(np.linspace(-95 if z < 0 else -110, 60 if z < 0 else 30, n))
                a.add(S.sweep([(-0.028, -0.01), (-0.02, 0.0), (0.02, 0.0), (0.028, -0.01), (0.02, 0.003), (-0.02, 0.003)], [(0, math.cos(q) * (rw + 0.022), math.sin(q) * (rw + 0.022)) for q in q0], (0, 1, 0.01)), kind, ink=0.002)
        bb, sd, hd, hl = A(0, 0.3, -0.08), A(0, 0.74, -0.26), A(0, 0.82, 0.32), A(0, 0.6, 0.38)
        back, front = A(0, rw, -0.54), A(0, rw, 0.54)
        for p, q, w in ((bb, sd, 0.015), (sd, hd, 0.014), (bb, hl, 0.017), (hl, hd + A(0, 0.06, -0.016), 0.019)):
            a.add(S.tube([p, q], w, 10), kind, ink=0.0022)
        for s in (-1, 1):
            o = A(s * 0.045, 0, 0)
            a.add(S.tube([bb + o * 0.6, back + o], 0.009, 8), kind, ink=0.0016), a.add(S.tube([sd + o * 0.4, back + o], 0.008, 8), kind, ink=0.0016)
            a.add(S.tube(S.bend([hl + o * 0.8, hl + o * 0.9 + A(0, -0.15, 0.05), front + o], 0.08), 0.01, 8), kind, ink=0.0016)
            a.add(S.tube(S.bend([(0, 0.95, 0.27), (s * 0.13, 0.99, 0.3), (s * 0.26, 0.98, 0.16)], 0.06), 0.011, 10), "krom", ink=0.0018), a.add(S.tube([(s * 0.262, 0.98, 0.17), (s * 0.27, 0.975, 0.06)], 0.016, 10), "karet", ink=0.002)
            a.add(bar(bb + o * 1.6, bb + o * 1.6 + A(0, -s * 0.16, s * 0.05), 0.012, 0.018), "krom", ink=0.0015), a.box(bb + o * 1.6 + A(-0.0, -s * 0.16 - 0.012, s * 0.05 - 0.035), bb + o * 1.6 + A(s * 0.08, -s * 0.16 + 0.012, s * 0.05 + 0.035), "karet", 0.004, ink=0.0018)
        a.add(S.tube([(0, 0.82, 0.32), (0, 0.96, 0.27)], 0.012, 10), "krom", ink=0.0015), a.add(S.tube([sd, sd + A(0, 0.11, -0.04)], 0.012, 10), "krom", ink=0.0015)
        a.add(R.rough(S.move(S.box((-0.085, 0, -0.13), (0.085, 0.05, 0.13), 0.024, 2), sd + A(0, 0.11, -0.05)), 0.003, kit.rng, 7), "jok", ink=0.003)
        a.add(S.move(S.lathe([(0, -0.003), (0.085, -0.003), (0.085, 0.003), (0, 0.003)], 30), bb + A(-0.05, 0, 0), S.facing((1, 0, 0))), "krom", ink=0.0018)
        for dy in (0.082, -0.082):
            a.add(bar(bb + A(-0.05, dy, 0), back + A(-0.05, dy * 0.35, 0), 0.006, 0.008), "besi", ink=0.001)
        for x in (-0.06, 0.0, 0.06):  # luggage rack
            a.add(S.tube([(x, 0.745, -0.36), (x, 0.745, -0.78)], 0.006, 6), "besi", ink=0.0012)
        for z in (-0.4, -0.76):
            a.add(S.tube([(-0.07, 0.745, z), (0.07, 0.745, z)], 0.006, 6), "besi", ink=0.0012)
        for s in (-1, 1):
            a.add(S.tube([(s * 0.06, 0.745, -0.7), (s * 0.045, rw, -0.54)], 0.006, 6), "besi", ink=0.0012)
        a.add(S.tube([(0.03, 0.3, -0.12), (0.17, 0.0, -0.16)], 0.008, 7), "besi", ink=0.0015)
        a.lathe([(0, 0), (0.035, 0), (0.045, 0.03), (0.03, 0.07), (0, 0.08)], "krom", (0, 0.86, 0.36), 18, S.facing((0, 0, -1)), ink=0.002)
        if seed == 471:  # basket
            for i in range(24):
                q = i / 24 * math.tau
                a.add(bar((math.cos(q) * 0.12, 0.72, 0.5 + math.sin(q) * 0.09), (math.cos(q) * 0.17, 0.93, 0.5 + math.sin(q) * 0.13), 0.004, 0.004), "besi", ink=0.0006)
            for y, k in ((0.72, 0.12), (0.79, 0.137), (0.86, 0.153), (0.93, 0.17)):
                a.add(S.tube([(math.cos(q) * k, y, 0.5 + math.sin(q) * k * 0.76) for q in np.linspace(0, math.tau, 25)], 0.004, 5), "besi", ink=0.0008)
        simpan(a, reach=0.3, near=0.05)


def basket():
    a = Aset("ring-basket", 481)  # post behind, hoop 1.2 m in front of it, facing +z, rim at 3.05 m
    a.add(S.tube(S.bend([(0, 0, -1.2), (0, 2.7, -1.2), (0, 3.35, -0.1)], 0.5, 8), 0.055, 14), "besi-biru", ink=0.005, dirt=0.2)
    a.add(S.tube([(0, 2.35, -1.2), (0, 2.95, -0.08)], 0.03, 10), "besi-biru", ink=0.003)
    a.box((-0.3, 0, -1.5), (0.3, 0.12, -0.9), "semen", 0.02, ink=0.006, dirt=0.3)
    a.box((-0.9, 2.9, -0.06), (0.9, 3.95, -0.02), "putih", 0.004, ink=0.006, dirt=0.25)
    for x0, y0, x1, y1 in ((-0.9, 2.9, 0.9, 2.95), (-0.9, 3.9, 0.9, 3.95), (-0.9, 2.9, -0.85, 3.95), (0.85, 2.9, 0.9, 3.95), (-0.3, 3.06, 0.3, 3.11), (-0.3, 3.46, 0.3, 3.51), (-0.3, 3.06, -0.25, 3.51), (0.25, 3.06, 0.3, 3.51)):
        a.box((x0, y0, -0.02), (x1, y1, -0.016), "merah", ink=0)
    ring = [(0.225 * math.cos(t), 3.05, 0.35 + 0.225 * math.sin(t)) for t in np.linspace(0, math.tau, 33)]
    a.add(S.tube(ring, 0.009, 8), "besi-merah", ink=0.0025), a.box((-0.06, 3.0, -0.02), (0.06, 3.07, 0.13), "besi-merah", 0.004, ink=0.002)
    for i in range(12):  # net
        for s in (-1, 1):
            p = []
            for k in range(5):
                q, R0 = (i + s * k * 0.5) / 12 * math.tau, 0.222 - 0.02 * k - 0.012 * (k > 2)
                p.append((R0 * math.cos(q), 3.045 - 0.1 * k, 0.35 + R0 * math.sin(q)))
            a.add(S.tube(p, 0.004, 4), "kain-putih", ink=0.0008)
    simpan(a, reach=0.5)


jalankan({"basket": basket, "tiang": tiang, "pagar": pagar, "pagar2": pagar2, "halaman": halaman, "kampung": kampung, "papan": papan, "sepeda": sepeda})
