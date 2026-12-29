"""Grass, weeds and rice as single clumps; the videos plant them by the hundred thousand (Lahan.tsx).
Leaves are thin strips lit from both sides, their normals lean upwards so a field reads as one soft surface."""
import kit
from kit import *

mulai()
r = np.random.default_rng(4)


class Rumpun:
    def __init__(self):
        self.P, self.U, self.N, self.S, self.K, self.F, self.n = [], [], [], [], [], [], 0

    def helai(self, base, az, lean, L, w, kind, droop=1.0, seg=4, tone=None, naik=None, base_air=0.35):
        """One blade: starts at `base` leaning `lean` (rad from upright) towards `az` and bends over by `droop`."""
        t = np.linspace(0, 1, seg + 1)
        a = lean + droop * t**1.6
        d = np.stack([np.sin(a) * math.cos(az), np.cos(a), np.sin(a) * math.sin(az)], 1)
        c = np.asarray(base) + np.concatenate([[[0, 0, 0]], np.cumsum((d[1:] + d[:-1]) / 2 * L / seg, 0)])
        side = A(-math.sin(az), 0, math.cos(az))
        wide = w * np.interp(t, [0, 0.25, 0.6, 1], [0.6, 1, 0.8, 0.02])
        l, q = c - side * wide[:, None] / 2, c + side * wide[:, None] / 2
        mid = c + np.cross(side, d) * 0 - A(0, 1, 0) * wide[:, None] * 0.18
        P = np.stack([l, mid, q], 1).reshape(-1, 3)
        up = unit(np.cross(d, side) * np.sign(np.cross(d, side)[:, 1:2] + 1e-6) + A(0, 0.9, 0))
        N = np.repeat(up, 3, 0)
        air = base_air + (1 - base_air) * np.clip(c[:, 1] / (naik or max(c[:, 1].max(), 0.05)), 0, 1) ** 0.8
        tone = r.random() if tone is None else tone
        S_ = np.stack([np.repeat(air, 3), np.full(len(P), tone), np.repeat(np.maximum(0.005, t**1.3), 3), np.zeros(len(P))], 1)
        F = [f for i in range(seg) for j in (0, 1) for f in ((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4), (i * 3 + j, i * 3 + j + 4, i * 3 + j + 3))]
        self.put(P, np.stack([np.repeat(t, 3) * 0.4, np.tile([0.1, 0.2, 0.3], seg + 1)], 1), N, S_, kind, F, both=True)
        return c[-1], d[-1]

    def put(self, P, U, N, S_, kind, F, both=False):
        F = np.asarray(F)
        if both:
            F = np.concatenate([F, F[:, ::-1]])
        self.P.append(P), self.U.append(U), self.N.append(N), self.S.append(S_), self.K.append(np.full(len(P), KIND[kind])), self.F.append(F + self.n)
        self.n += len(P)

    def butir(self, c, rad, kind, air=1.0, z=1.0, sides=5, stretch=1.0, axis=(0, 1, 0)):
        """Small seed or flower head."""
        V, F, UV = S.lathe([(0, -rad * stretch), (rad * 0.8, -rad * 0.5 * stretch), (rad, 0.1 * rad), (rad * 0.6, rad * 0.7 * stretch), (0, rad * stretch)], sides)
        V = V @ S.facing(axis).T
        T = [t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[-1]))[: len(f) - 2]]
        self.put(V + np.asarray(c), V[:, :2], unit(V + 1e-6 + A(0, rad * 0.5, 0)), np.tile([air, r.random(), z, 0], (len(V), 1)), kind, T)

    def jadi(self):
        return tuple(np.concatenate(x) for x in (self.P, self.U, self.N, self.S, self.K, self.F))


def rumput(n, h, spread, w=0.007, seg=4, kind="helai", dry=0.12):
    g = Rumpun()
    for _ in range(n):
        a, q = r.random() * math.tau, spread * math.sqrt(r.random())
        g.helai((math.cos(a) * q, -0.01, math.sin(a) * q), a + r.normal(0, 0.7), abs(r.normal(0.15, 0.2)), h * r.uniform(0.5, 1.1), w * r.uniform(0.7, 1.3), "helai-tua" if r.random() < dry else kind, r.uniform(0.3, 1.5), seg, naik=h * 0.6)
    return g


def daun_lebar(g, base, az, lean, L, w, kind, fold=0.25):
    """Broad leaf on a short stalk."""
    d = A(math.sin(lean) * math.cos(az), math.cos(lean), math.sin(lean) * math.sin(az))
    side = A(-math.sin(az), 0, math.cos(az))
    t = np.linspace(0, 1, 5)
    wide = w * np.array([0.05, 0.8, 1, 0.65, 0.02]) / 2
    c = np.asarray(base) + d * (t * L)[:, None] - A(0, 1, 0) * (t**2 * L * 0.45)[:, None]
    up = unit(np.cross(d, side) * np.sign(np.cross(d, side)[1] + 1e-6) + A(0, 0.5, 0))
    P = np.stack([c - side * wide[:, None] + up * wide[:, None] * fold, c, c + side * wide[:, None] + up * wide[:, None] * fold], 1).reshape(-1, 3)
    S_ = np.stack([np.full(15, 0.5 + 0.5 * min(1, base[1] / 0.25)), np.full(15, r.random()), np.repeat(0.1 + 0.5 * t, 3), np.zeros(15)], 1)
    g.put(P, np.stack([np.repeat(t, 3) * 0.4, np.tile([0.02, 0.2, 0.38], 5)], 1), np.tile(up, (15, 1)), S_, kind, [f for i in range(4) for j in (0, 1) for f in ((i * 3 + j, i * 3 + j + 1, i * 3 + j + 4), (i * 3 + j, i * 3 + j + 4, i * 3 + j + 3))], both=True)


def semak(h, n, bunga=None):
    g = Rumpun()
    for _ in range(n):
        a = r.random() * math.tau
        top, d = g.helai((r.normal(0, 0.03), 0, r.normal(0, 0.03)), a, r.uniform(0.1, 0.7), h * r.uniform(0.6, 1.1), 0.006, "helai-tua", 0.3, 3)
        for k in range(int(r.integers(4, 8))):
            q = r.uniform(0.3, 1.0)
            daun_lebar(g, top * q * A(1, 1, 1), r.random() * math.tau, r.uniform(0.6, 1.4), r.uniform(0.06, 0.12), r.uniform(0.03, 0.06), "daun" if r.random() < 0.6 else "daun-muda")
        if bunga and r.random() < 0.75:
            for _ in range(5):
                g.butir(top + r.normal(0, 0.012, 3) + A(0, 0.012, 0), 0.011, bunga)
    return g


kemas("rumput", {"pendek": rumput(17, 0.19, 0.17).jadi(), "pendek-jauh": rumput(9, 0.2, 0.26, 0.016, 2).jadi(), "tinggi": rumput(26, 0.62, 0.16, 0.011, 5, dry=0.3).jadi(), "tinggi-jauh": rumput(10, 0.62, 0.2, 0.024, 3, dry=0.3).jadi(),
                 "semak": semak(0.36, 9).jadi(), "bunga1": semak(0.3, 8, "bunga-kuning").jadi(), "bunga2": semak(0.26, 8, "bunga-putih").jadi()})


def padi(kind, h, n, seg, w, spread=0.045, malai=0):
    g = Rumpun()
    for i in range(n):
        a = r.random() * math.tau
        g.helai((math.cos(a) * spread * r.random(), -0.02, math.sin(a) * spread * r.random()), a, r.uniform(0.02, 0.32), h * r.uniform(0.75, 1.08), w, kind, r.uniform(0.2, 0.9), seg, naik=h * 0.75, base_air=0.25)
    for i in range(malai):
        a = r.random() * math.tau
        L = h * r.uniform(0.98, 1.1)
        t = np.linspace(0, 1, 12)
        ang = 0.08 + 1.9 * np.clip(t - 0.62, 0, 1) ** 1.0 * 2.2
        d = np.stack([np.sin(ang) * math.cos(a), np.cos(ang), np.sin(ang) * math.sin(a)], 1)
        c = np.concatenate([[[0, 0, 0]], np.cumsum(d[1:] * L / 11, 0)])
        for q in np.linspace(0.62, 1, 9 if seg > 2 else 4):
            p = np.array([np.interp(q, t, c[:, k]) for k in range(3)]) + r.normal(0, 0.006, 3)
            g.butir(p, 0.0075 if seg > 2 else 0.013, "bulir", 1, max(0.3, q), 4, 1.9, unit(np.array([np.interp(q, t, d[:, k]) for k in range(3)])))
    return g


kemas("padi", {"muda": padi("padi-muda", 0.24, 7, 3, 0.007, 0.02).jadi(), "hijau": padi("padi-hijau", 0.66, 22, 4, 0.011).jadi(), "kuning": padi("padi-kuning", 0.72, 18, 4, 0.011, malai=9).jadi(),
               "muda-jauh": padi("padi-muda", 0.26, 4, 2, 0.02, 0.05).jadi(), "hijau-jauh": padi("padi-hijau", 0.66, 11, 2, 0.032, 0.12).jadi(), "kuning-jauh": padi("padi-kuning", 0.72, 9, 2, 0.032, 0.12, malai=5).jadi(),
               "tunggul": padi("padi-kuning", 0.16, 9, 1, 0.012).jadi()})
