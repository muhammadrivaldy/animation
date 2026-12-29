# bagian: kelapa1 kelapa2 ketapang1 ketapang2 flamboyan mahoni
"""Trees the desa still lacked: coconut palms and shade trees. Every leaf is its own small folded blade; far away a lighter
version with fewer, larger leaves stands in (name + "-jauh")."""
import kit
from kit import *

mulai()


class Tajuk:
    """Leaves and wood as plain arrays: points, uv, normals, state, kind, triangles."""

    def __init__(self):
        self.x, self.n = [], 0

    def put(self, P, U, N, S_, K, F):
        self.x.append((P, U, N, S_, K, np.asarray(F) + self.n))
        self.n += len(P)

    def daun(self, base, d, up, L, w, kind, mass, air, sway, droop=0.2, fold=0.18, wide_at=0.45, ink=0.12):
        """All leaves at once: base, direction, up (n,3); L, w, air, sway (n). mass: the way its part of the crown faces."""
        n = len(base)
        L, w, air, sway = (np.broadcast_to(np.asarray(q, float), n) for q in (L, w, air, sway))
        side = unit(np.cross(d, up))
        top = unit(np.cross(side, d))
        dr = np.broadcast_to(np.asarray(droop, float), n)
        at = lambda t, s: base + d * (t * L)[:, None] + side * (s * w / 2)[:, None] - UP * (dr * t * t * L)[:, None] + top * (abs(s) * w * fold)[:, None]
        m2 = min(0.93, wide_at + 0.33)
        V = np.stack([at(0, 0), at(wide_at, -1), at(wide_at, 0), at(wide_at, 1), at(m2, -0.62), at(m2, 0), at(m2, 0.62), at(1.0, 0)], 1)
        F = np.array([(0, 1, 2), (0, 2, 3), (1, 4, 5), (1, 5, 2), (2, 5, 6), (2, 6, 3), (4, 7, 5), (5, 7, 6)])
        u = np.array([0, wide_at, wide_at, wide_at, m2, m2, m2, 1])
        vv = np.array([0.5, 0.05, 0.5, 0.95, 0.2, 0.5, 0.8, 0.5])
        U = np.stack([u[None] * L[:, None], vv[None] * w[:, None]], -1) + rng2.random((n, 1, 2)) * 0.8
        out = np.stack([-d * 0.6, -side, side * 0, side, -side * 0.7 + d * 0.5, side * 0, side * 0.7 + d * 0.5, d], 1)
        tone = rng2.random(n)
        k = np.broadcast_to(np.array([KIND[q] for q in kind]) if not isinstance(kind, str) else KIND[kind], n)
        for flip in (1, -1):
            N = unit(mass * 0.9 + top * 0.5 * flip)
            S_ = np.stack([np.repeat(air[:, None], 8, 1), np.repeat(tone[:, None], 8, 1), sway[:, None] * (0.4 + 0.6 * u[None]), np.full((n, 8), ink)], -1)
            f = F if flip > 0 else F[:, ::-1]
            self.put(V.reshape(-1, 3) , U.reshape(-1, 2), np.repeat(N[:, None], 8, 1).reshape(-1, 3), S_.reshape(-1, 4), np.repeat(k, 8), (f[None] + (np.arange(n) * 8)[:, None, None]).reshape(-1, 3))
            self.x[-1] = (*self.x[-1], out.reshape(-1, 3))

    def kayu(self, path, r, sides, kind="batang", air=0.8, rough=0.0, ink=0.35, sway=0.0, shape=None):
        """Tapering limb along a path; r per ring."""
        path, r = np.asarray(path, float), np.broadcast_to(np.asarray(r, float), len(path))
        t = unit(np.gradient(path, axis=0))
        s = unit(np.cross(t[0], [0.3, 0.2, 0.9]))
        ring, side = [], []
        for q in t:
            s = unit(s - q * s.dot(q))
            side.append(s)
        side = np.array(side)
        b = np.cross(t, side)
        a = np.linspace(0, math.tau, sides + 1)
        c, z = np.cos(a), np.sin(a)
        N = side[:, None] * c[None, :, None] + b[:, None] * z[None, :, None]
        k = np.ones((len(path), sides + 1)) if shape is None else shape(path, a)
        if rough:
            j = rng2.normal(0, rough, (len(path), sides + 1))
            j[:, -1] = j[:, 0]
            k = k * (1 + j)
        V = path[:, None] + N * (r[:, None] * k)[..., None]
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
        U = np.stack([np.broadcast_to(a[None] / math.tau * max(0.3, round(r[0] * 6.3 / 0.6, 1)) * 0.6, k.shape), np.broadcast_to(along[:, None], k.shape)], -1)
        m = sides + 1
        F = [f for i in range(len(path) - 1) for q in range(sides) for f in ((i * m + q, i * m + q + 1, (i + 1) * m + q + 1), (i * m + q, (i + 1) * m + q + 1, (i + 1) * m + q))]
        f = np.array(F)
        if np.einsum("ij,ij->", np.cross(V.reshape(-1, 3)[f[:, 1]] - V.reshape(-1, 3)[f[:, 0]], V.reshape(-1, 3)[f[:, 2]] - V.reshape(-1, 3)[f[:, 0]]), N.reshape(-1, 3)[f[:, 0]]) < 0:
            f = f[:, ::-1]
        air = np.broadcast_to(np.asarray(air, float), len(path))
        S_ = np.stack([np.repeat(air[:, None], m, 1), np.full(k.shape, rng2.random()), np.full(k.shape, sway), np.full(k.shape, ink)], -1)
        self.put(V.reshape(-1, 3), U.reshape(-1, 2), N.reshape(-1, 3), S_.reshape(-1, 4), np.full(V.size // 3, KIND[kind]), f)

    def benda(self, piece, kind, at, air=0.8, ink=0.25, sway=0.0):
        V, F, UV = piece
        T = np.array([t for f in F for t in [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]])
        N = unit(V - V.mean(0) + 1e-6)
        self.put(V + np.asarray(at), V[:, :2] * 1.0, N, np.tile([air, rng2.random(), sway, ink], (len(V), 1)), np.full(len(V), KIND[kind]), T)

    def simpan(self, name):
        P, U, N, S_, K, F = (np.concatenate([x[i] for x in self.x]) for i in range(6))
        out = np.concatenate([x[6] if len(x) > 6 else x[2] for x in self.x])
        kemas(name, {"badan": (P, U, N, S_, K, F, out)})


def lengkung(points, n):
    """Smooth curve through the points."""
    p = np.asarray(points, float)
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = q[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - 3 * c + d - a) * t**3))
    return np.array(out + [p[-1]])


def kelapa(name, seed, H, lean, far=False):
    global rng2
    rng2 = np.random.default_rng(seed)
    r = rng2
    t = Tajuk()
    az = r.random() * math.tau
    o = A(math.cos(az), 0, math.sin(az))
    trunk = lengkung([(0, -0.25, 0), o * 0.08 + UP * 0.5, o * lean * 0.45 + UP * H * 0.4, o * lean * 0.85 + UP * H * 0.75, o * lean + UP * H], 7 if far else 24)
    h = trunk[:, 1]
    rad = 0.115 + 0.1 * np.exp(-np.maximum(h, 0) / 0.35) + 0.03 * np.exp(-np.maximum(h, 0) / 3)
    if not far:
        rad = rad * (1 + 0.035 * np.where(np.arange(len(h)) % 2, 1, -1))  # leaf scars ring the stem
    t.kayu(trunk, rad, 8 if far else 18, air=np.clip(0.55 + h * 0.3, 0, 0.95), rough=0.0 if far else 0.03)
    top = trunk[-1]
    if not far:  # fibre and old leaf stalks below the crown
        for i in range(16):
            a = i * 2.4
            d = unit(A(math.cos(a), 1.1, math.sin(a)))
            p = top + A(math.cos(a) * 0.09, -0.5 + i * 0.035, math.sin(a) * 0.09)
            t.kayu([p, p + d * 0.16, p + d * rr2(0.26, 0.42)], [0.05, 0.035, 0.022], 6, "sabut" if i % 2 else "batang", 0.6)
    n = 26
    for i in range(n):
        old = i / (n - 1)  # 0 = the spear in the middle, 1 = lowest
        a = i * 2.39996 + r.normal(0, 0.12)
        d = A(math.cos(a), 0, math.sin(a))
        L = (3.6 + 1.0 * math.sin(min(1, old * 1.6 + 0.15) * math.pi / 2)) * r.uniform(0.88, 1.08)
        up0 = math.radians(80 - 92 * old**0.9 + r.normal(0, 5))
        s = np.linspace(0, 1, 9 if far else 20)
        ang = up0 - (0.75 + 0.75 * old) * s**1.35 * 1.25
        step = np.stack([np.cos(ang)[:, None] * d + np.sin(ang)[:, None] * UP], 0)[0]
        spine = top + UP * (0.05 - 0.3 * old) + d * 0.08 + np.concatenate([[[0, 0, 0]], np.cumsum((step[1:] + step[:-1]) / 2 * (L / (len(s) - 1)), 0)])
        dead = old > 0.93
        t.kayu(spine, 0.034 * (1 - s) ** 0.8 + 0.005, 4 if far else 6, "daun-kering" if dead else "daun-muda", 0.75, ink=0.2, sway=0.25)
        m = 26 if far else 96
        q = np.linspace(0.14, 0.995, m)
        C = np.stack([np.interp(q, s, spine[:, k]) for k in range(3)], 1)
        T = unit(np.stack([np.interp(q, s, step[:, k]) for k in range(3)], 1))
        side = unit(np.cross(T, UP) + 1e-6)
        nor = unit(np.cross(side, T))
        long = (0.35 + 0.62 * np.sin(np.clip(q * 1.15, 0, 1) * math.pi) ** 0.6) * r.uniform(0.9, 1.1, m) * (1.0 if L > 3 else 0.8)
        for sg in (-1, 1):
            dd = unit(side * sg + T * (0.55 + 0.7 * q[:, None] ** 3) - nor * 0.1 + r.normal(0, 0.05, (m, 3)) - UP * (0.12 + 0.3 * old))
            air = np.clip(0.5 + 0.45 * (1 - old) + 0.25 * q, 0, 1)
            kinds = "daun-kering" if dead else ["daun-muda" if (old < 0.15 or r.random() < 0.18) else "daun" for _ in range(m)]
            t.daun(C, dd, nor, long, 0.13 if far else 0.046, kinds, unit(UP * 0.8 + d * 0.5), air, 0.3 + 0.5 * q, droop=0.3 + 0.35 * old, fold=0.35, ink=0.0 if far or dead else 0.06)
    for b in range(4):  # bunches between the leaf stalks
        a = b * 1.9 + 0.6
        d = A(math.cos(a), 0, math.sin(a))
        stalk = lengkung([top + d * 0.1 - UP * 0.1, top + d * 0.35 + UP * 0.02, top + d * 0.5 - UP * 0.32], 4)
        t.kayu(stalk, 0.02, 5, "daun-muda", 0.6)
        for i in range(3 if far else 6):
            q = a + r.normal(0, 0.5)
            at = top + A(math.cos(q), 0, math.sin(q)) * r.uniform(0.3, 0.52) - UP * r.uniform(0.25, 0.62)
            V, F, UV = S.lathe([(0, -0.13), (0.07, -0.105), (0.107, -0.02), (0.1, 0.06), (0.05, 0.12), (0, 0.13)], 7 if far else 12)
            V = V * (1 + 0.05 * np.cos(3 * np.arctan2(V[:, 2], V[:, 0]))[:, None])
            t.benda((V @ S.spin(q).T, F, UV), "kelapa" if b < 3 else "daun-kering", at)
    t.simpan(name + ("-jauh" if far else ""))


rr2 = lambda lo, hi: lo + (hi - lo) * rng2.random()


def ranting(p, d, L, r0, depth, r, out, spread, lift, wob=0.16, kids=(3, 5)):
    """Grows a limb and its side branches: out = [(path, radii, depth)]."""
    n = 4
    path, way = [p], d
    for i in range(n):
        way = unit(way + r.normal(0, wob, 3) + UP * lift * (0.5 if depth else 1))
        path.append(path[-1] + way * L / n)
    path = np.array(path)
    out.append((path, np.linspace(r0, r0 * 0.55, n + 1), depth, way))
    if depth == 0:
        return
    m = int(r.integers(kids[0], kids[1] + 1))
    a0 = r.random() * math.tau
    for i in range(m):
        t = 0.45 + 0.55 * (i + 0.5) / m
        at = np.array([np.interp(t * n, range(n + 1), path[:, k]) for k in range(3)])
        side = unit(np.cross(way, r.normal(size=3)))
        a = a0 + i * 2.4
        q = unit(np.cross(way, side))
        dd = unit(way * (1 - spread) + (side * math.cos(a) + q * math.sin(a)) * spread + UP * lift)
        ranting(at, dd, L * r.uniform(0.6, 0.82), r0 * 0.55, depth - 1, r, out, spread, lift, wob, kids)
    ranting(path[-1], way, L * 0.72, r0 * 0.55, depth - 1, r, out, spread, lift, wob, kids)


def pohon(name, seed, H, jenis, far=False):
    global rng2
    rng2 = np.random.default_rng(seed)
    r = np.random.default_rng(seed + 100)
    t = Tajuk()
    limbs = []
    if jenis == "ketapang":  # tiers of level branches around a straight stem
        stem = lengkung([(0, -0.2, 0), (0.05, H * 0.3, 0.02), (-0.04, H * 0.65, 0.05), (0.0, H * 0.96, 0)], 8)
        r0 = 0.15
        tiers = np.linspace(0.42, 0.95, 6)
        for k, q in enumerate(tiers):
            at = np.array([np.interp(q, np.linspace(0, 1, len(stem)), stem[:, c]) for c in range(3)])
            m = 5 if k < 5 else 4
            for i in range(m):
                a = i / m * math.tau + k * 0.7 + r.normal(0, 0.12)
                ranting(at, unit(A(math.cos(a), 0.22 + 0.5 * (k == 5), math.sin(a))), H * 0.27 * (1.05 - 0.75 * (q - 0.34)), 0.055 * (1.2 - q * 0.6), 2, r, limbs, 0.62, 0.03, 0.1, (2, 3))
        leaf, w, per, kinds = 0.31, 0.17, 34, (("daun", 0.72), ("daun-muda", 0.2), ("bunga-merah", 0.05), ("daun-kering", 0.03))
        flat = 0.6
    elif jenis == "flamboyan":  # umbrella crown, feathery leaves, red flowers
        fork = H * 0.36
        stem = lengkung([(0, -0.2, 0), (0.1, fork * 0.5, 0.04), (0.02, fork, 0)], 7)
        r0 = 0.2
        for i in range(5):
            a = i / 5 * math.tau + r.normal(0, 0.15)
            ranting(stem[-1] - UP * 0.1 * i, unit(A(math.cos(a), 0.85, math.sin(a))), H * 0.36, 0.095, 3, r, limbs, 0.6, 0.02, 0.13, (2, 3))
        leaf, w, per, kinds = 0.33, 0.13, 30, (("daun", 0.55), ("daun-muda", 0.45))
        flat = 0.9
    else:  # mahoni: dense rounded crown
        stem = lengkung([(0, -0.2, 0), (0.04, H * 0.25, 0.03), (-0.05, H * 0.5, 0), (0.0, H * 0.8, 0.04)], 8)
        r0 = 0.17
        for i in range(13):
            q = 0.42 + 0.58 * i / 12
            at = np.array([np.interp(q, np.linspace(0, 1, len(stem)), stem[:, c]) for c in range(3)])
            a = i * 2.4
            ranting(at, unit(A(math.cos(a), 0.45 + 0.7 * q, math.sin(a))), H * (0.3 - 0.13 * (q - 0.4)), 0.06, 2, r, limbs, 0.6, 0.08, 0.14, (2, 4))
        leaf, w, per, kinds = 0.24, 0.11, 58, (("daun", 0.82), ("daun-muda", 0.18))
        flat = 0.5
    rad = np.linspace(r0, r0 * 0.45, len(stem)) + 0.12 * np.exp(-np.maximum(stem[:, 1], 0) / 0.25)
    ribs = lambda path, a: 1 + 0.16 * np.exp(-np.maximum(path[:, 1], 0) / 0.5)[:, None] * np.sin(a * 5 + 1)[None] + 0.03 * np.sin(a * 3)[None]
    t.kayu(stem, rad, 8 if far else 20, air=np.clip(0.5 + stem[:, 1] * 0.25, 0, 0.85), rough=0 if far else 0.025, shape=ribs)
    ends = []
    for path, rr_, depth, way in limbs:
        if not (far and depth == 0):
            t.kayu(path, rr_, (3 if depth < 2 else 5) if far else (4, 6, 9, 12)[min(3, depth)], air=0.55, ink=0.2, sway=0.12 * (3 - min(3, depth)))
        if depth == 0:
            ends.append((path[-1], way, path[2]))
    E = np.array([e[0] for e in ends])
    c = E.mean(0)
    size = np.maximum(np.abs(E - c).max(0), 0.5)
    B, D, Up, K, L_ = [], [], [], [], []
    names, share = [k for k, _ in kinds], np.array([q for _, q in kinds])
    m = max(4, per // 5) if far else per
    for p, way, mid in ends:
        u = unit(np.cross(way, A(0.3, 0.5, 0.81)))
        v = np.cross(way, u)
        for i in range(m):
            old = i / m
            a = i * 2.4 + r.random()
            lift = math.radians(35 + 60 * old)
            d = unit(way * math.cos(lift) + (u * math.cos(a) + v * math.sin(a)) * math.sin(lift) + A(0, 0.0, 0) - UP * 0.25 * old)
            if flat > 0.55:
                d = unit(d * A(1, 1 - 0.55 * flat, 1))
            B.append(p + (mid - p) * old * 1.25 + r.normal(0, 0.09, 3)), D.append(d), Up.append(unit(UP + r.normal(0, 0.25, 3))), K.append(names[r.choice(len(names), p=share / share.sum())]), L_.append(leaf * r.uniform(0.75, 1.2) * (2.1 if far else 1))
    B, D, Up, L_ = np.array(B), np.array(D), np.array(Up), np.array(L_)
    rel = (B - c) / size
    reach = np.linalg.norm(rel, axis=1)
    light = np.clip(0.3 + 0.5 * reach + 0.28 * rel[:, 1] + r.normal(0, 0.06, len(B)), 0.18, 1)
    mass = unit(unit(rel * A(1, 1.2, 1)) + UP * 0.5)
    t.daun(B, D, Up, L_, L_ * w / leaf * (1.15 if far else 1), K, mass, light, 0.5, droop=0.22, wide_at=0.6 if jenis == "ketapang" else 0.4, ink=0 if far else 0.22)
    if jenis == "flamboyan":
        pick = [i for i, e in enumerate(ends) if (e[0][1] - c[1]) / size[1] > -0.25 and r.random() < 0.75]
        b, d = [], []
        for i in pick:
            for k in range(7 if far else 34):
                a, q = r.random() * math.tau, r.random()
                b.append(ends[i][0] + r.normal(0, 0.17, 3) * A(1, 0.4, 1) + UP * 0.14), d.append(unit(A(math.cos(a), 0.35 + 0.6 * q, math.sin(a))))
        b, d = np.array(b), np.array(d)
        t.daun(b, d, np.tile(UP, (len(b), 1)) + r.normal(0, 0.2, (len(b), 3)), 0.16 if far else 0.085, 0.13 if far else 0.062, "bunga-merah", np.tile(unit(UP), (len(b), 1)), 0.95, 0.5, droop=0.2, ink=0.0 if far else 0.12)
    if not far:  # litter under the crown
        n = 60
        a, q = r.random(n) * math.tau, np.sqrt(r.random(n)) * size[0]
        t.daun(np.stack([np.cos(a) * q, np.full(n, 0.025), np.sin(a) * q], 1), unit(np.stack([np.cos(a * 7), r.uniform(0, 0.15, n), np.sin(a * 7)], 1)), np.tile(UP, (n, 1)), leaf * 0.8, w * 0.8, "daun-kering" if jenis != "flamboyan" else ["bunga-merah" if i % 2 else "daun-kering" for i in range(n)], np.tile(UP, (n, 1)), 0.9, 0.0, droop=0.02, ink=0.05)
    t.simpan(name + ("-jauh" if far else ""))


both = lambda f, *q: (lambda: (f(*q), f(*q, far=True)))
jalankan({
    "kelapa1": both(kelapa, "kelapa-1", 201, 11.0, 1.1), "kelapa2": both(kelapa, "kelapa-2", 202, 9.4, 2.3),
    "ketapang1": both(pohon, "ketapang-1", 203, 7.2, "ketapang"), "ketapang2": both(pohon, "ketapang-2", 204, 6.4, "ketapang"),
    "flamboyan": both(pohon, "flamboyan", 205, 6.6, "flamboyan"), "mahoni": both(pohon, "mahoni", 206, 7.6, "mahoni"),
})
