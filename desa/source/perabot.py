"""Things people use: furniture, kitchen, yard. Every function draws in the asset's current frame, y = 0 is the floor."""
import kit
from kit import *

rr = lambda lo, hi: kit.rng.uniform(lo, hi)


def meja(a, w=1.2, d=0.7, h=0.75, kind="jati", kaki=0.055, rak=False):
    a.box((-w / 2, h - 0.03, -d / 2), (w / 2, h, d / 2), kind, 0.008, ink=0.005)
    for x in (-1, 1):
        for z in (-1, 1):
            a.add(balok((x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06)), (x * (w / 2 - 0.06), h - 0.03, z * (d / 2 - 0.06)), kaki, kaki), kind, ink=0.004, dirt=0.1)
    for z in (-1, 1):
        a.box((-w / 2 + 0.07, h - 0.12, z * (d / 2 - 0.07) - 0.011), (w / 2 - 0.07, h - 0.03, z * (d / 2 - 0.07) + 0.011), kind, 0.003)
    for x in (-1, 1):
        a.box((x * (w / 2 - 0.07) - 0.011, h - 0.12, -d / 2 + 0.07), (x * (w / 2 - 0.07) + 0.011, h - 0.03, d / 2 - 0.07), kind, 0.003)
    if rak:
        a.box((-w / 2 + 0.05, 0.18, -d / 2 + 0.05), (w / 2 - 0.05, 0.2, d / 2 - 0.05), kind, 0.004)


def kursi(a, kind="jati", h=0.44, w=0.42):
    a.box((-w / 2, h - 0.025, -w / 2), (w / 2, h, w / 2), kind, 0.008, ink=0.004)
    for x in (-1, 1):
        a.add(balok((x * (w / 2 - 0.025), 0, w / 2 - 0.03), (x * (w / 2 - 0.025), h - 0.02, w / 2 - 0.03), 0.038, 0.038), kind)
        a.add(balok((x * (w / 2 - 0.025), 0, -w / 2 + 0.03), (x * (w / 2 - 0.025), 0.88, -w / 2 - 0.03), 0.038, 0.038), kind)
        a.add(balok((x * (w / 2 - 0.025), 0.2, w / 2 - 0.03), (x * (w / 2 - 0.025), 0.2, -w / 2 + 0.02), 0.025, 0.025), kind)
    for y in (0.6, 0.72, 0.83):
        a.box((-w / 2 + 0.02, y - 0.03, -w / 2 - 0.012 - (y - 0.5) * 0.06), (w / 2 - 0.02, y + 0.03, -w / 2 + 0.004 - (y - 0.5) * 0.06), kind, 0.004)
    a.box((-w / 2 + 0.03, h - 0.09, w / 2 - 0.045), (w / 2 - 0.03, h - 0.025, w / 2 - 0.025), kind, 0.003)


def kursi_plastik(a, kind="plastik-hijau"):
    """Stacking plastic chair with arms, ribs in the back."""
    a.box((-0.2, 0.41, -0.19), (0.2, 0.435, 0.22), kind, 0.01, ink=0.004)
    for x in (-1, 1):
        a.add(S.tube(S.bend([(x * 0.23, 0, 0.23), (x * 0.215, 0.42, 0.2), (x * 0.235, 0.64, 0.16), (x * 0.23, 0.66, -0.16), (x * 0.2, 0.8, -0.25)], 0.05), 0.018, 7), kind, ink=0.003)
        a.add(S.tube([(x * 0.23, 0, -0.25), (x * 0.2, 0.42, -0.2), (x * 0.19, 0.8, -0.26)], 0.018, 7), kind, ink=0.003)
    for x in np.linspace(-0.13, 0.13, 5):
        a.add(balok((x, 0.43, -0.2), (x, 0.79, -0.265), 0.035, 0.012, (0, 0, 1)), kind, ink=0.002)
    a.add(S.tube(S.bend([(-0.19, 0.78, -0.255), (-0.1, 0.835, -0.27), (0.1, 0.835, -0.27), (0.19, 0.78, -0.255)], 0.04), 0.02, 7), kind, ink=0.003)


def bangku(a, L=1.4, kind="jati-tua", h=0.45, d=0.28):
    a.box((-L / 2, h - 0.035, -d / 2), (L / 2, h, d / 2), kind, 0.008, ink=0.005)
    for x in (-1, 1):
        for z in (-1, 1):
            a.add(balok((x * (L / 2 - 0.12), 0, z * d * 0.5), (x * (L / 2 - 0.16), h - 0.03, z * d * 0.32), 0.05, 0.05), kind, dirt=0.2)
        a.add(balok((x * (L / 2 - 0.13), 0.15, -d * 0.42), (x * (L / 2 - 0.13), 0.15, d * 0.42), 0.03, 0.04), kind)
    a.add(balok((-L / 2 + 0.13, 0.15, 0), (L / 2 - 0.13, 0.15, 0), 0.03, 0.04), kind)


def sofa(a, w=1.8, kind="sofa"):
    for x in (-1, 1):
        a.box((x * w / 2, 0.08, -0.4), (x * (w / 2 - 0.18), 0.6, 0.4), kind, 0.06, ink=0.006)
        for z in (-0.33, 0.33):
            a.box((x * (w / 2 - 0.06) - 0.025, 0, z - 0.025), (x * (w / 2 - 0.06) + 0.025, 0.09, z + 0.025), "jati-tua")
    a.box((-w / 2 + 0.15, 0.08, -0.38), (w / 2 - 0.15, 0.3, 0.36), kind, 0.03, ink=0.006)
    n = max(1, round((w - 0.36) / 0.65))
    q = (w - 0.36) / n
    for i in range(n):
        x = -w / 2 + 0.18 + i * q
        a.box((x + 0.004, 0.29, -0.22), (x + q - 0.004, 0.45, 0.4), kind, 0.05, ink=0.005)
        with a.di((x + q / 2, 0.42, -0.24), turn=S.facing((0, 1, -0.22), (0, 0, -1)) if False else np.eye(3)):
            a.box((-q / 2 + 0.004, 0, -0.14), (q / 2 - 0.004, 0.46, 0.05), kind, 0.06, ink=0.005)


def dipan(a, w=1.6, L=2.0, seprai="kain-batik", kind="jati"):
    for x in (-1, 1):
        for z, h in ((-1, 1.05), (1, 0.55)):
            a.box((x * w / 2 - 0.035, 0, z * L / 2 - 0.035), (x * w / 2 + 0.035, h, z * L / 2 + 0.035), kind, 0.01, ink=0.005)
        a.box((x * w / 2 - 0.016, 0.22, -L / 2), (x * w / 2 + 0.016, 0.38, L / 2), kind, 0.004, ink=0.004)
    a.box((-w / 2, 0.3, -L / 2 - 0.015), (w / 2, 0.98, -L / 2 + 0.015), kind, 0.008, ink=0.005)
    a.box((-w / 2, 0.2, L / 2 - 0.015), (w / 2, 0.5, L / 2 + 0.015), kind, 0.008, ink=0.005)
    a.add(R.rough(S.box((-w / 2 + 0.03, 0.34, -L / 2 + 0.03), (w / 2 - 0.03, 0.55, L / 2 - 0.03), 0.05, 2), 0.01, kit.rng, 4), seprai, ink=0.005)
    n = 2 if w > 1.2 else 1
    for i in range(n):
        x = (i - (n - 1) / 2) * w * 0.46
        a.add(R.rough(S.box((x - 0.3, 0.54, -L / 2 + 0.08), (x + 0.3, 0.68, -L / 2 + 0.46), 0.065, 2), 0.012, kit.rng, 7), "kain-putih", ink=0.005)
    a.add(S.move(R.rough(S.box((-0.12, -0.12, -0.42), (0.12, 0.12, 0.42), 0.1, 2), 0.01, kit.rng, 6), (w * 0.28, 0.66, 0.1), S.spin(0.4)), "kain-biru", ink=0.005)


def lemari(a, w=1.2, d=0.5, h=1.9, kind="jati", kaca=False, isi=False):
    if isi:
        a.box((-w / 2, 0.08, -d / 2), (w / 2, h, -d / 2 + 0.02), kind)
        for x in (-1, 1):
            a.box((x * w / 2, 0, -d / 2), (x * (w / 2 - 0.022), h, d / 2), kind, 0.003, ink=0.005)
        n = max(2, round(h / 0.4))
        for i in range(n + 1):
            y = 0.08 + i * (h - 0.1) / n
            a.box((-w / 2 + 0.02, y, -d / 2 + 0.02), (w / 2 - 0.02, y + 0.02, d / 2), kind, 0.003)
        return
    a.box((-w / 2, 0.08, -d / 2), (w / 2, h, d / 2 - 0.02), kind, 0.006, ink=0.006)
    a.box((-w / 2 - 0.02, h, -d / 2), (w / 2 + 0.02, h + 0.04, d / 2 + 0.02), kind, 0.01, ink=0.005)
    a.box((-w / 2 + 0.03, 0, -d / 2 + 0.03), (w / 2 - 0.03, 0.08, d / 2 - 0.05), "jati-tua")
    n = max(1, round(w / 0.55))
    for i in range(n):
        x0, x1 = -w / 2 + i * w / n + 0.006, -w / 2 + (i + 1) * w / n - 0.006
        with a.di((x0, 0.1, d / 2 - 0.004)):
            daun_panel(a, x1 - x0, h - 0.12, kind, 0.028, 0.07, (0.5, 1.0), kaca)
        kx = x1 - 0.04 if i % 2 == 0 else x0 + 0.04
        a.lathe([(0, 0), (0.008, 0), (0.008, 0.02), (0.016, 0.025), (0.014, 0.036), (0, 0.04)], "kuningan", (kx, h * 0.5, d / 2 + 0.01), 8, S.facing((0, 0, 1)), ink=0.002)


def buku(a, w, h=0.24, d=0.17, kinds=("kain-merah", "biru", "hijau", "kuning", "kertas", "kain-batik")):
    """A row of books standing on y = 0 from x = 0."""
    x = 0
    while x < w - 0.04:
        t = rr(0.012, 0.04)
        q = h * rr(0.7, 1.0)
        if kit.rng.random() < 0.08:
            x += rr(0.03, 0.1)
            continue
        a.box((x, 0, -d), (x + t - 0.0015, q, 0), kinds[kit.rng.integers(len(kinds))], ink=0.0015)
        x += t


def tv(a, w=1.0):
    h = w * 0.58
    a.box((-w / 2, 0.09, -0.03), (w / 2, 0.09 + h, 0.012), "plastik-hitam", 0.006, ink=0.005)
    a.box((-w / 2 + 0.015, 0.115, 0.012), (w / 2 - 0.015, 0.075 + h, 0.014), "kaca", ink=0.001)
    a.box((-0.2, 0, -0.1), (0.2, 0.012, 0.1), "plastik-hitam", 0.004)
    a.box((-0.03, 0, -0.03), (0.03, 0.12, -0.01), "plastik-hitam")


def kompor(a):
    a.box((-0.35, 0.03, -0.2), (0.35, 0.13, 0.2), "alumunium", 0.01, ink=0.005)
    for x in (-0.18, 0.18):
        a.lathe([(0.045, 0), (0.05, 0.02), (0.02, 0.026), (0, 0.026)], "besi", (x, 0.13, -0.01), 14)
        for q in range(4):
            c, s = math.cos(q * math.pi / 2 + 0.78), math.sin(q * math.pi / 2 + 0.78)
            a.add(bar((x + c * 0.05, 0.165, s * 0.05 - 0.01), (x + c * 0.12, 0.165, s * 0.12 - 0.01), 0.008, 0.02), "besi", ink=0.0015)
            a.add(bar((x + c * 0.12, 0.13, s * 0.12 - 0.01), (x + c * 0.12, 0.175, s * 0.12 - 0.01), 0.008, 0.008), "besi", ink=0.0015)
        a.add(S.tube([(x + math.cos(q) * 0.12, 0.137, math.sin(q) * 0.12 - 0.01) for q in np.linspace(0, math.tau, 19)], 0.006, 5), "besi", ink=0.0015)
        a.lathe([(0, 0), (0.024, 0), (0.02, 0.022), (0, 0.022)], "plastik-hitam", (x, 0.08, 0.2), 10, S.facing((0, 0, 1)))


def panci(a, r_=0.12, h=0.12, kind="alumunium", tutup=True):
    a.lathe([(0, 0), (r_ * 0.94, 0), (r_, 0.012), (r_, h), (r_ + 0.008, h + 0.004), (r_ - 0.004, h + 0.004), (r_ - 0.006, 0.01), (0, 0.008)], kind, sides=20, ink=0.003)
    for s in (-1, 1):
        a.add(S.tube(S.bend([(s * r_, h * 0.75, -0.03), (s * (r_ + 0.04), h * 0.75, -0.03), (s * (r_ + 0.04), h * 0.75, 0.03), (s * r_, h * 0.75, 0.03)], 0.012), 0.005, 6), kind, ink=0.0015)
    if tutup:
        a.lathe([(r_ + 0.004, h + 0.004), (r_ * 0.7, h + 0.02), (0.02, h + 0.03), (0.02, h + 0.04), (0.012, h + 0.055), (0, h + 0.057)], kind, sides=20, ink=0.003)


def wajan(a, r_=0.19):
    a.lathe([(0, 0), (r_ * 0.45, 0.012), (r_ * 0.8, 0.045), (r_, 0.09), (r_ + 0.006, 0.09), (r_ * 0.8, 0.036), (r_ * 0.45, 0.002), (0, -0.01)], "besi", sides=22, ink=0.003)
    for s in (-1, 1):
        a.add(S.tube(S.bend([(s * r_ * 0.98, 0.088, -0.03), (s * (r_ + 0.035), 0.1, -0.03), (s * (r_ + 0.035), 0.1, 0.03), (s * r_ * 0.98, 0.088, 0.03)], 0.01), 0.005, 6), "besi", ink=0.0015)


def tabung_gas(a, kind="hijau-muda"):
    a.lathe([(0, 0.02), (0.11, 0.02), (0.14, 0.06), (0.145, 0.1), (0.145, 0.19), (0.13, 0.24), (0.05, 0.27), (0.022, 0.275), (0.022, 0.32), (0, 0.32)], kind, sides=20, ink=0.004)
    a.lathe([(0.1, 0), (0.105, 0), (0.105, 0.04), (0.1, 0.04)], kind, sides=16)
    a.add(S.tube([(math.cos(q) * 0.085, 0.36, math.sin(q) * 0.085) for q in np.linspace(0, math.tau, 17)], 0.008, 6), kind, ink=0.002)
    for q in range(3):
        c, s = math.cos(q * 2.09), math.sin(q * 2.09)
        a.add(bar((c * 0.085, 0.24, s * 0.085), (c * 0.085, 0.36, s * 0.085), 0.03, 0.005, (c, 0, s)), kind, ink=0.0015)


def galon(a, dispenser=False):
    y = 0.0
    if dispenser:
        a.box((-0.15, 0, -0.15), (0.15, 0.9, 0.15), "plastik-putih", 0.02, ink=0.005)
        a.box((-0.1, 0.62, 0.15), (0.1, 0.78, 0.153), "plastik-abu")
        for x in (-0.05, 0.05):
            a.box((x - 0.012, 0.7, 0.15), (x + 0.012, 0.76, 0.19), "plastik-merah" if x < 0 else "plastik-biru", 0.004, ink=0.002)
        y = 0.92
    a.lathe([(0, y), (0.03, y), (0.03, y + 0.06), (0.125, y + 0.12), *[(0.13 + 0.006 * (i % 2), y + 0.14 + i * 0.03) for i in range(8)], (0.12, y + 0.42), (0, y + 0.42)] if dispenser else [(0, 0), (0.125, 0), *[(0.13 + 0.006 * (i % 2), 0.02 + i * 0.03) for i in range(9)], (0.12, 0.29), (0.03, 0.35), (0.03, 0.4), (0, 0.4)], "kaca", sides=20, ink=0.003)
    if not dispenser:
        a.lathe([(0, 0.4), (0.034, 0.4), (0.034, 0.43), (0, 0.43)], "plastik-biru", sides=12)


def ember(a, kind="plastik-biru", r_=0.14, h=0.27, isi=None):
    a.lathe([(0, 0), (r_ * 0.76, 0), (r_ * 0.97, h - 0.02), (r_ * 1.04, h - 0.02), (r_ * 1.04, h), (r_ * 0.93, h), (r_ * 0.72, 0.01), (0, 0.01)], kind, sides=20, ink=0.0035)
    a.add(S.tube([(math.cos(q) * r_, h - 0.01 + math.sin(q) * r_ * 0.35 * -1 + 0 * q, math.sin(q) * r_ * 1.0) for q in np.linspace(0, math.pi, 13)], 0.003, 5), "galvanis", ink=0.001)
    if isi:
        a.lathe([(r_ * 0.9, h * 0.8), (0, h * 0.82)], isi, sides=16, ink=0)


def drum(a, kind="plastik-biru", isi=None):
    a.lathe([(0, 0), (0.27, 0), (0.285, 0.02), (0.285, 0.28), (0.297, 0.3), (0.285, 0.32), (0.285, 0.58), (0.297, 0.6), (0.285, 0.62), (0.285, 0.86), (0.295, 0.88), (0.27, 0.88), (0.265, 0.8), (0, 0.78)] if isi else [(0, 0), (0.27, 0), (0.285, 0.02), (0.285, 0.28), (0.297, 0.3), (0.285, 0.32), (0.285, 0.58), (0.297, 0.6), (0.285, 0.62), (0.285, 0.86), (0.295, 0.88), (0.26, 0.885), (0, 0.875)], kind, sides=24, ink=0.005, dirt=0.25)
    if isi:
        a.lathe([(0.27, 0.8), (0, 0.8)], isi, sides=20, ink=0)


def sapu(a, lidi=False):
    if lidi:
        for _ in range(40):
            q = A(kit.rng.normal(0, 0.012), 0.9, kit.rng.normal(0, 0.012))
            a.add(bar(q, A(q[0] * 7, 0.0, q[2] * 5), 0.003, 0.003), "jerami", ink=0.0006)
        a.add(S.tube([(0, 0.78, 0), (0, 0.86, 0)], 0.022, 8), "plastik-merah", ink=0.002)
        return
    a.add(S.tube([(0, 0.25, 0), (0.01, 1.2, 0.0)], 0.012, 7), "kayu-cat", ink=0.002)
    a.add(R.rough(S.sweep([(-0.13, -0.02), (0.13, -0.02), (0.13, 0.02), (-0.13, 0.02)], [(0, 0.0, 0), (0, 0.15, 0), (0, 0.3, 0)], (0, 0, 1), wave=[1.0, 0.85, 0.2]), 0.006, kit.rng, 30), "sabut", ink=0.003)


def pot(a, r_=0.14, h=0.22, kind="genteng", tanaman="lidah"):
    """Potted plant: lidah (sansevieria), bunga (bougainvillea-like shrub), puring (croton), palem."""
    a.lathe([(0, 0), (r_ * 0.7, 0), (r_ * 0.95, h - 0.04), (r_ * 1.08, h - 0.04), (r_ * 1.08, h), (r_ * 0.95, h), (r_ * 0.88, h - 0.03), (0, h - 0.025)], kind, sides=18, ink=0.004, dirt=0.25)
    a.lathe([(r_ * 0.9, h - 0.028), (0, h - 0.018)], "tanah-gelap", sides=12, ink=0)
    n = {"lidah": 9, "bunga": 60, "puring": 34, "palem": 9}[tanaman]
    for i in range(n):
        az, k = kit.rng.random() * math.tau, kit.rng.random()
        d = A(math.cos(az), 0, math.sin(az))
        if tanaman == "lidah":
            daun_(a, d * r_ * 0.4 * k + UP * h, unit(UP + d * 0.22), rr(0.3, 0.55), 0.05, "daun", 0.15, d)
        elif tanaman == "palem":
            L = rr(0.5, 0.8)
            p = S.bend([UP * h, UP * (h + L * 0.6) + d * 0.12, UP * (h + L * 0.75) + d * L * 0.6], 0.2, 5)
            a.add(S.tube(p, 0.006, 5), "daun", ink=0.0015)
            t = unit(np.gradient(p, axis=0))
            for q in range(len(p) // 3, len(p)):
                for s in (-1, 1):
                    side = unit(np.cross(t[q], UP)) * s
                    daun_(a, p[q], unit(side + t[q] * 0.7), 0.2 * (1.15 - q / len(p)), 0.02, "daun", 0.3)
        else:
            H = 0.45 if tanaman == "bunga" else 0.4
            c = UP * (h + H * (0.25 + 0.75 * k)) + d * r_ * rr(0.2, 1.5) * (1.2 - 0.6 * k)
            if i % 5 == 0:
                a.add(S.tube([UP * h, UP * (h + H * 0.25) + d * 0.03, c], 0.006, 5), "batang", ink=0.0015)
            if tanaman == "bunga" and i % 3 == 0:
                for q in range(3):
                    daun_(a, c + d * 0.02, unit(d + UP * 0.6 + kit.rng.normal(0, 0.6, 3)), 0.05, 0.045, "bunga-merah", 0.1)
            else:
                daun_(a, c, unit(d + UP * rr(-0.2, 0.9)), 0.09 if tanaman == "bunga" else 0.17, 0.05, "daun-muda" if tanaman == "bunga" and k > 0.6 else ("bunga-merah", "bunga-kuning", "daun")[i % 3] if tanaman == "puring" else "daun", 0.25)


def daun_(a, p, d, L, w, kind, droop=0.25, muka=None):
    """Simple leaf from p along d, both sides visible."""
    p, d = np.asarray(p, float), unit(np.asarray(d, float))
    side = np.cross(d, UP) if muka is None else np.cross(d, muka)
    side = unit(side) if np.linalg.norm(side) > 0.05 else A(1, 0, 0)
    n = unit(np.cross(side, d))
    t = np.array([0, 0.3, 0.65, 1.0])
    wide = w * np.array([0.25, 1, 0.85, 0.04]) / 2
    c = p + d * (t * L)[:, None] - UP * (t**2 * L * droop)[:, None]
    P = np.stack([c - side * wide[:, None], c - n * (w * 0.1), c + side * wide[:, None]], 1).reshape(-1, 3)
    F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(3) for j in (0, 1)]
    uv = S.unwrap(P, F)
    a.add((P, F, uv), kind, ink=0.0015, sheet=True)
    a.add((P - n * 0.0015, [f[::-1] for f in F], [u[::-1] for u in uv]), kind, ink=0, sheet=True)


def karung(a, kind="karung", w=0.55, d=0.85, h=0.22):
    P = S.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), 0.085, 3, (5, 2, 7))
    a.add(R.rough(P, 0.022, kit.rng, 5), kind, ink=0.005, dirt=0.25)
    for s in (-1, 1):
        a.add(R.rough(S.box((-w / 2 + 0.05, h * 0.38, s * d / 2 - 0.01), (w / 2 - 0.05, h * 0.5, s * (d / 2 + 0.055)), 0.008, 1, (5, 1, 1)), 0.01, kit.rng, 9), kind, ink=0.003)


def tumpukan(a, nx, ny, kinds=("karung",)):
    """Stack of sacks: courses laid across each other."""
    for y in range(ny):
        for i in range(nx - (y > 0 and y % 3 == 2)):
            with a.di((i * 0.58 + kit.rng.normal(0, 0.02), y * 0.205, kit.rng.normal(0, 0.03)), 90 * 0 + kit.rng.normal(0, 3)):
                karung(a, kinds[kit.rng.integers(len(kinds))])


def lampu(a, y, kabel=0.35, kind="lampu"):
    """Bulb on its cord below the ceiling at height y."""
    a.add(S.tube([(0, y, 0), (0.004, y - kabel, 0)], 0.004, 5), "plastik-hitam", ink=0.001)
    a.lathe([(0, 0.055), (0.018, 0.055), (0.02, 0.0), (0.0, 0.0)], "plastik-hitam", (0.004, y - kabel - 0.05, 0), 10)
    a.lathe([(0, -0.1), (0.022, -0.092), (0.034, -0.065), (0.03, -0.035), (0.014, 0.0), (0, 0)], kind, (0.004, y - kabel - 0.05, 0), 14, ink=0.002)


def neon(a, L=1.2):
    """Tube light under a ceiling at y = 0, along x."""
    a.box((-L / 2, -0.05, -0.035), (L / 2, 0, 0.035), "plastik-putih", 0.004, ink=0.003)
    a.add(S.tube([(-L / 2 + 0.03, -0.075, 0), (L / 2 - 0.03, -0.075, 0)], 0.014, 8), "lampu", ink=0.001)


def kipas(a, y):
    """Ceiling fan."""
    a.add(S.tube([(0, y, 0), (0, y - 0.35, 0)], 0.012, 8), "putih", ink=0.002)
    a.lathe([(0, 0), (0.09, 0.01), (0.1, 0.05), (0.07, 0.1), (0, 0.11)], "putih", (0, y - 0.46, 0), 16, ink=0.003)
    for i in range(3):
        with a.di((0, y - 0.42, 0), i * 120 + 17):
            a.add(balok((0.09, 0, 0), (0.62, 0.0, 0), 0.13, 0.008, (0, 1, 0.12)), "putih", ink=0.003)


def bingkai(a, w=0.4, h=0.5, isi="kertas", kind="jati"):
    """Picture on a wall, back at z = 0, centre at the origin."""
    a.box((-w / 2, -h / 2, 0), (w / 2, h / 2, 0.012), isi, ink=0.002)
    for lo, hi in (((-w / 2 - 0.025, -h / 2 - 0.025), (w / 2 + 0.025, -h / 2)), ((-w / 2 - 0.025, h / 2), (w / 2 + 0.025, h / 2 + 0.025)), ((-w / 2 - 0.025, -h / 2), (-w / 2, h / 2)), ((w / 2, -h / 2), (w / 2 + 0.025, h / 2))):
        a.box((*lo, 0), (*hi, 0.022), kind, 0.003, ink=0.003)


def kalender(a):
    a.box((-0.17, -0.24, 0), (0.17, 0.24, 0.004), "kertas", ink=0.002)
    a.box((-0.16, 0.02, 0.004), (0.16, 0.22, 0.005), "biru-muda", ink=0)
    for i in range(7):
        for j in range(5):
            a.box((-0.145 + i * 0.044, -0.05 - j * 0.036, 0.004), (-0.125 + i * 0.044, -0.03 - j * 0.036, 0.005), "merah" if i == 0 else "hitam-cat", ink=0)


def jam(a, r_=0.15):
    a.lathe([(0, 0), (r_, 0), (r_, 0.03), (r_ - 0.015, 0.035), (r_ - 0.015, 0.02), (0, 0.02)], "plastik-hitam", turn=S.facing((0, 0, 1)), sides=28, ink=0.003)
    a.lathe([(r_ - 0.015, 0.021), (0, 0.021)], "kertas", turn=S.facing((0, 0, 1)), sides=28, ink=0)
    for i in range(12):
        c, s = math.sin(i * math.tau / 12), math.cos(i * math.tau / 12)
        a.add(bar((c * r_ * 0.68, s * r_ * 0.68, 0.0235), (c * r_ * 0.8, s * r_ * 0.8, 0.0235), 0.006, 0.002, (0, 0, 1)), "hitam-cat", ink=0)
    for ang, L in ((0.9, 0.45), (4.2, 0.66)):
        a.add(bar((0, 0, 0.026), (math.sin(ang) * r_ * L, math.cos(ang) * r_ * L, 0.026), 0.007, 0.002, (0, 0, 1)), "hitam-cat", ink=0)


def kloset(a):
    """Squat toilet on its step with a water tub and dipper beside it."""
    a.box((-0.45, 0, -0.45), (0.45, 0.16, 0.4), "keramik-putih", 0.008, ink=0.005)
    a.lathe([(0.17, 0.163), (0.15, 0.167), (0.12, 0.13), (0.05, 0.1), (0, 0.1)], "plastik-putih", (0, 0, -0.02), 22)
    for x in (-0.24, 0.24):
        a.box((x - 0.05, 0.16, -0.12), (x + 0.05, 0.185, 0.16), "plastik-putih", 0.012)


def bak_mandi(a, w=0.8, d=0.8, h=0.75, kind="keramik-hijau"):
    for lo, hi in (((-w / 2, 0, -d / 2), (w / 2, h, -d / 2 + 0.08)), ((-w / 2, 0, d / 2 - 0.08), (w / 2, h, d / 2)), ((-w / 2, 0, -d / 2 + 0.08), (-w / 2 + 0.08, h, d / 2 - 0.08)), ((w / 2 - 0.08, 0, -d / 2 + 0.08), (w / 2, h, d / 2 - 0.08))):
        a.box(lo, hi, kind, 0.006, ink=0.006, dirt=0.15)
    lantai(a, -w / 2 + 0.08, w / 2 - 0.08, -d / 2 + 0.08, d / 2 - 0.08, h - 0.12, "air")
    a.add(S.tube(S.bend([(0, h + 0.3, -d / 2 - 0.02), (0, h + 0.3, -d / 2 + 0.12), (0, h + 0.22, -d / 2 + 0.14)], 0.03), 0.011, 8), "krom", ink=0.002)
    with a.di((w / 2 - 0.2, h, d / 2 - 0.05), 30):
        gayung(a)


def gayung(a, kind="plastik-merah"):
    a.lathe([(0, 0), (0.06, 0), (0.075, 0.1), (0.07, 0.1), (0.056, 0.006), (0, 0.006)], kind, sides=16, ink=0.003)
    a.add(balok((0.07, 0.085, 0), (0.25, 0.095, 0), 0.025, 0.012), kind, ink=0.002)


def jemuran(a, L=3.0, n=7):
    """Bamboo drying line with washing."""
    for x in (-L / 2, L / 2):
        for s in (-1, 1):
            a.add(bambu((x + s * 0.03, 0, s * 0.42), (x - s * 0.03, 1.72, -s * 0.05), 0.022, 7), "bambu-tua", ink=0.003, dirt=0.2)
    a.add(bambu((-L / 2 - 0.25, 1.62, 0), (L / 2 + 0.25, 1.62, 0), 0.02, 7), "bambu-tua", ink=0.003)
    kinds = ["kain-merah", "kain-putih", "kain-biru", "kain-hijau", "kain-batik", "kain-kuning"]
    x = -L / 2 + 0.12
    for i in range(n):
        w = rr(0.24, 0.62)
        if x + w > L / 2 - 0.1:
            break
        kain(a, x, x + w, 1.62, rr(0.45, 1.0), kinds[kit.rng.integers(6)], bentuk=("baju", "sarung", "handuk")[kit.rng.integers(3)])
        x += w + rr(0.03, 0.16)


def kain(a, x0, x1, y, drop, kind, bentuk="handuk"):
    """Cloth folded over a pole at height y, swaying at its hem."""
    nu, nv = 9, 8
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv))
    f0 = kit.rng.random() * 6
    for s, long in ((1, 1.0), (-1, rr(0.4, 0.95))):
        w = 1 - 0.03 * v
        X = x0 + (x1 - x0) * (0.5 + (u - 0.5) * w)
        if bentuk == "baju" and s == 1:
            X = x0 + (x1 - x0) * (0.5 + (u - 0.5) * np.where(v < 0.3, 1.25, 0.86))
        Z = s * (0.024 + 0.018 * v + 0.028 * np.sin(u * 13 + f0) * v ** 0.6)
        Y = y + 0.02 * (1 - v) - drop * long * v + 0.012 * np.sin(u * 5 + f0) * v
        P = np.stack([X, Y, Z], -1).reshape(-1, 3)
        q = np.arange(nu * nv).reshape(nv, nu)
        F = np.stack([q[1:, :-1], q[1:, 1:], q[:-1, 1:], q[:-1, :-1]], -1).reshape(-1, 4)
        F = [tuple(k) for k in (F if s > 0 else F[:, ::-1]).tolist()]
        uv = S.unwrap(P, F)
        a.add((P, F, uv), kind, tone=0.4, ink=0.004, sheet=True)
        a.add((P - A(0, 0, s * 0.003), [f[::-1] for f in F], [k[::-1] for k in uv]), kind, tone=0.4, ink=0, sheet=True)


def bendera(a, h=7.0, w=1.35):
    """Flagpole on a stepped base with the red and white."""
    for i, q in enumerate((0.9, 0.62, 0.36)):
        a.box((-q, i * 0.15, -q), (q, (i + 1) * 0.15, q), "keramik-merah" if i == 1 else "beton", 0.01, ink=0.006, dirt=0.15)
    a.add(S.tube([(0, 0.4, 0), (0, h * 0.62, 0)], 0.045, 14), "besi-putih", ink=0.004)
    a.add(S.tube([(0, h * 0.6, 0), (0, h, 0)], 0.032, 14), "besi-putih", ink=0.004)
    a.lathe([(0, -0.05), (0.04, -0.04), (0.055, 0), (0.04, 0.04), (0, 0.05)], "kuningan", (0, h + 0.04, 0), 12)
    a.add(S.tube([(0.055, 0.95, 0), (0.05, h - 0.1, 0)], 0.004, 5), "kain-putih", ink=0.001)
    a.box((0.04, 0.9, -0.05), (0.07, 0.94, 0.05), "galvanis")
    ht = w * 2 / 3
    for k, (lo, hi) in (("kain-putih", (0, 0.5)), ("kain-merah", (0.5, 1))):
        nu, nv = 25, 7
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(lo, hi, nv))
        X = 0.055 + u * w * 0.94
        Y = h - 0.1 - ht + v * ht - 0.13 * u ** 1.6 + 0.02 * np.sin(u * 9 + 1)
        Z = 0.11 * u ** 0.7 * np.sin(u * 9 - v * 1.1)
        P = np.stack([X, Y, Z], -1).reshape(-1, 3)
        q = np.arange(nu * nv).reshape(nv, nu)
        F = [tuple(f) for f in np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4).tolist()]
        uv = S.unwrap(P, F)
        a.add((P, F, uv), k, tone=0.5, ink=0.004, sheet=True)
        a.add((P - A(0, 0, 0.002), [f[::-1] for f in F], [t[::-1] for t in uv]), k, tone=0.5, ink=0, sheet=True)


def papan_nama(a, teks, w=2.0, h=0.7, kind="hijau", huruf="putih", tiang=1.2, size=None):
    """Name board on two posts; teks: lines."""
    if tiang:
        for x in (-w / 2 + 0.15, w / 2 - 0.15):
            a.add(S.tube([(x, 0, 0), (x, tiang + h, 0)], 0.03, 10), "besi", ink=0.004, dirt=0.2)
    a.box((-w / 2, tiang, 0.03), (w / 2, tiang + h, 0.06), kind, 0.005, ink=0.006)
    for lo, hi in (((-w / 2, tiang), (w / 2, tiang + 0.03)), ((-w / 2, tiang + h - 0.03), (w / 2, tiang + h)), ((-w / 2, tiang), (-w / 2 + 0.03, tiang + h)), ((w / 2 - 0.03, tiang), (w / 2, tiang + h))):
        a.box((*lo, 0.055), (*hi, 0.072), "besi", ink=0.002)
    n = len(teks)
    size = size or [1.0] * n
    tot = sum(size)
    y = tiang + h - 0.07
    for t, q in zip(teks, size):
        row = (h - 0.14) * q / tot
        y -= row
        p, _ = tulisan(t, row * 0.95, 0.004, wide=w - 0.2)
        a.add(S.move(p, (0, y + row * 0.16, 0.06)), huruf, ink=0, sheet=True)


def talang(a, p, q, r_=0.07, kind="galvanis"):
    """Half-round gutter under an eave with brackets."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    prof = [(math.cos(t) * r_, math.sin(t) * r_) for t in np.linspace(math.pi, math.tau, 9)]
    prof += [(x * 0.95, y * 0.95 + 0.003) for x, y in prof[::-1]]
    a.add(S.sweep(prof, [p, q], UP), kind, ink=0.004, dirt=0.2)


def tangga_bambu(a, h=3.0, w=0.4):
    for x in (-w / 2, w / 2):
        a.add(bambu((x, 0, 0.0), (x * 0.85, h, 0), 0.028, 7), "bambu-tua", ink=0.003)
    for y in np.arange(0.3, h - 0.1, 0.32):
        a.add(bambu((-w / 2 - 0.05, y, 0), (w / 2 + 0.05, y, 0), 0.017, 6), "bambu-tua", ink=0.002)


def kayu_bakar(a, w=1.2, h=0.7, d=0.45):
    y = 0.05
    while y < h:
        x = -w / 2 + rr(0, 0.05)
        while x < w / 2:
            q = rr(0.025, 0.055)
            a.add(S.move(R.rough(S.lathe([(0, -d / 2), (q, -d / 2), (q * 0.95, d / 2), (0, d / 2)], 7), 0.006, kit.rng, 12), (x, y + kit.rng.normal(0, 0.01), kit.rng.normal(0, 0.03)), S.facing((0, 0, 1))), "batang" if kit.rng.random() < 0.7 else "kayu-muda", ink=0.003, dirt=0.15)
            x += q * 2
        y += 0.08


def gentong(a, r_=0.24, h=0.5):
    a.lathe([(0, 0), (r_ * 0.6, 0), (r_ * 0.95, h * 0.3), (r_, h * 0.55), (r_ * 0.8, h * 0.85), (r_ * 0.72, h * 0.92), (r_ * 0.82, h), (r_ * 0.7, h), (r_ * 0.66, h * 0.88), (0, h * 0.86)], "genteng-tua", sides=24, ink=0.005, dirt=0.3)
    a.lathe([(r_ * 0.7, h * 0.885), (0, h * 0.885)], "air", sides=18, ink=0)


def stopkontak(a, saklar=False):
    a.box((-0.04, -0.04, 0), (0.04, 0.04, 0.012), "plastik-putih", 0.005, ink=0.002)
    if saklar:
        a.box((-0.018, -0.028, 0.012), (0.018, 0.028, 0.018), "plastik-putih", 0.003, ink=0.0015)


def meteran(a):
    a.box((-0.1, 0, 0), (0.1, 0.3, 0.09), "plastik-abu", 0.012, ink=0.004)
    a.box((-0.07, 0.14, 0.09), (0.07, 0.25, 0.095), "kaca-buram", 0.004, ink=0.002)
    a.box((-0.05, 0.05, 0.09), (0.05, 0.11, 0.1), "plastik-hitam", 0.004, ink=0.002)
