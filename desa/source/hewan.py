"""Animals of the desa: cows (PO and Simmental cross), goats, chickens, ducks. Each stands on y = 0 and looks to +z.
Bodies are built from lofted parts melted into one skin; ears, horns, eyes, hoofs, ropes and feathers are added after."""
import kit
from kit import *

mulai()
r = np.random.default_rng(12)


def loft(rings, sides=16, flat=0.0):
    """rings: (z, y, half width, up, down[, x]). Closed tube along them. flat: 0 round .. 1 boxy."""
    rings = [(*q, 0.0)[:6] if len(q) < 6 else q for q in rings]
    C = np.array([(q[5], q[1], q[0]) for q in rings], float)
    t = unit(np.gradient(C, axis=0))
    side = np.tile(A(1, 0, 0), (len(C), 1))
    up = unit(np.cross(t, side))
    up *= np.sign(up[:, 1:2] + 0.3 * up[:, 2:3] + 1e-9)
    ang = np.linspace(0, math.tau, sides, endpoint=False)
    c, s = np.cos(ang), np.sin(ang)
    if flat:
        k = (np.abs(c) ** (2 + 2 * flat) + np.abs(s) ** (2 + 2 * flat)) ** (-1 / (2 + 2 * flat))
        c, s = c * k, s * k
    V = np.concatenate([C[i] + side[i] * (c * rings[i][2])[:, None] + up[i] * (np.where(s > 0, s * rings[i][3], s * rings[i][4]))[:, None] for i in range(len(C))])
    F = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(len(C) - 1) for j in range(sides)]
    F += [tuple(range(sides))[::-1], tuple((len(C) - 1) * sides + j for j in range(sides))]
    if volume(V, F) < 0:
        F = [f[::-1] for f in F]
    return V, F


def limb(pts, sides=10):
    """pts: (x, y, z, r[, rz]). A leg or tail."""
    P = np.array([p[:3] for p in pts], float)
    R_ = np.array([p[3] for p in pts], float)
    Z = np.array([p[4] if len(p) > 4 else p[3] for p in pts], float)
    ang = np.linspace(0, math.tau, sides, endpoint=False)
    _, t, a, b = S.frames(P, (0, 0, 1) if abs(P[-1] - P[0])[1] > abs(P[-1] - P[0])[2] else (0, 1, 0))
    V = np.concatenate([P[i] + a[i] * (np.cos(ang) * R_[i])[:, None] + b[i] * (np.sin(ang) * Z[i])[:, None] for i in range(len(P))])
    F = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(len(P) - 1) for j in range(sides)]
    F += [tuple(range(sides))[::-1], tuple((len(P) - 1) * sides + j for j in range(sides))]
    if volume(V, F) < 0:
        F = [f[::-1] for f in F]
    return V, F


def bola(c, rad, n=10):
    V, F, _ = S.lathe([(math.sin(a), -math.cos(a)) for a in np.linspace(0, math.pi, n // 2 + 2)], n)
    V[np.abs(V) < 1e-9] = 0
    return V * np.asarray(rad) + np.asarray(c), F


def kulit(a, parts, voxel, kind, smooth=5, keep=0.45, tone=0.5, dirt=lambda P: 0 * P[:, 0], bumps=None, uv=lambda V: np.stack([V[:, 2] * 1.0, V[:, 1] * 0.8 + V[:, 0] * 0.5], 1)):
    """Melts the parts and adds the skin; kind: a name, or a function of the face centres giving names."""
    V, F = plant.fuse([(np.asarray(v), f) for v, f in parts], voxel, smooth, bumps, keep)
    if volume(V, F.tolist()) < 0:
        F = F[:, ::-1]
    mid = V[F].mean(1)
    names = np.array([kind] * len(F)) if isinstance(kind, str) else np.asarray(kind(mid))
    for n in np.unique(names):
        G = F[names == n]
        used, back = np.unique(G, return_inverse=True)
        W = V[used]
        U = uv(W)
        G = back.reshape(-1, 3)
        a.add((W, [tuple(q) for q in G.tolist()], [U[list(q)] for q in G.tolist()]), str(n), tone=tone, dirt=np.clip(dirt(W), 0, 1), ink=0.005, sheet=True)
    return V


def telinga(a, at, out, L, w, kind, droop=0.3, dalam="moncong"):
    """Ear: a cupped leaf pointing `out`, hanging by `droop`."""
    out = unit(np.asarray(out, float))
    side = unit(np.cross(out, A(0, 0.35, 1)))
    n = np.cross(side, out)
    t = np.linspace(0, 1, 7)
    wide = w * np.array([0.35, 0.8, 1.0, 0.95, 0.75, 0.45, 0.05]) / 2
    c = np.asarray(at) + out * (t * L)[:, None] - UP * (t**1.7 * L * droop)[:, None]
    rows = []
    for u, dip in ((-1, 0.0), (-0.5, -0.35), (0, -0.5), (0.5, -0.35), (1, 0.0)):
        rows.append(c + side * (wide * u)[:, None] + n * (wide * dip * 0.9)[:, None])
    P = np.stack(rows, 1).reshape(-1, 3)
    q = np.arange(35).reshape(7, 5)
    F = [tuple(f) for f in np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4).tolist()]
    for off, k, G in ((n * 0.0, dalam, F), (-n * 0.006, kind, [f[::-1] for f in F])):
        a.add((P + off, G, S.unwrap(P, G)), k, tone=0.5, ink=0.003, sheet=True)


def mata(a, at, rad, putih=False):
    for s in (-1, 1):
        a.add(S.move(S.lathe([(math.sin(q), -math.cos(q)) for q in np.linspace(0, math.pi, 7)], 10), (s * at[0], at[1], at[2]), scale=rad), "mata", ink=0.002)


def kepala_sapi(y, z, pitch, kecil=1.0):
    """Points of the head: from the poll (y, z) along the nose, pitched down by `pitch` radians."""
    d = A(0, -math.sin(pitch), math.cos(pitch))
    rows = [(-0.02, 0.095, 0.10, 0.12), (0.07, 0.105, 0.105, 0.135), (0.16, 0.092, 0.095, 0.125), (0.27, 0.068, 0.08, 0.10), (0.36, 0.064, 0.072, 0.082), (0.42, 0.072, 0.07, 0.07), (0.46, 0.05, 0.045, 0.05)]
    return [(z + d[2] * s * kecil, y + d[1] * s * kecil, w * kecil, u * kecil, q * kecil) for s, w, u, q in rows], d


def sapi(name, ras="po", pose="berdiri", tone=0.5):
    a = asetnya
    a.grup(name)
    turun = {"berbaring": 0.6}.get(pose, 0.0)
    B = lambda y: y - turun
    po = ras == "po"
    besar = 1.0 if po else 1.06
    badan = [(-0.80, 1.16, 0.09, 0.10, 0.16), (-0.73, 1.14, 0.19, 0.17, 0.26), (-0.55, 1.08, 0.27, 0.24, 0.33), (-0.28, 1.0, 0.31 * besar, 0.28, 0.36), (0.02, 0.97, 0.33 * besar, 0.29, 0.38), (0.3, 0.99, 0.29 * besar, 0.29, 0.38), (0.5, 1.05, 0.23, 0.25, 0.40), (0.62, 1.1, 0.17, 0.2, 0.34)]
    badan = [(z, B(y), w, u, d) for z, y, w, u, d in badan]
    if pose == "makan":
        leher = [(0.45, 1.1, 0.17, 0.2, 0.3), (0.68, 1.02, 0.12, 0.16, 0.22), (0.88, 0.86, 0.10, 0.13, 0.17), (1.02, 0.7, 0.095, 0.12, 0.13)]
        kep, d = kepala_sapi(0.68, 1.02, 1.12)
    else:
        leher = [(0.45, B(1.12), 0.17, 0.2, 0.32), (0.68, B(1.22), 0.125, 0.17, 0.27), (0.86, B(1.33), 0.10, 0.13, 0.2), (0.98, B(1.4), 0.09, 0.11, 0.13)]
        kep, d = kepala_sapi(B(1.42), 0.97, 0.62)
    P = [loft(badan, 20, 0.15), loft(leher, 16), loft(kep, 16, 0.25)]
    # shoulder blades, hip bones, belly
    for s in (-1, 1):
        P += [bola((s * 0.17, B(1.08), 0.42), (0.11, 0.25, 0.16)), bola((s * 0.17, B(1.12), -0.5), (0.13, 0.2, 0.2)), bola((s * 0.2, B(1.27), -0.52), (0.05, 0.045, 0.06))]
    if po:
        P.append(bola((0, B(1.38), 0.4), (0.085, 0.16, 0.16)))
    # dewlap
    if pose != "makan":
        P.append(loft([(0.5, B(0.72), 0.03, 0.2, 0.04), (0.66, B(0.82), 0.025, 0.22, 0.05), (0.84, B(1.06), 0.02, 0.18, 0.04), (0.97, B(1.24), 0.018, 0.1, 0.02)] if po else [(0.5, B(0.8), 0.03, 0.2, 0.03), (0.66, B(0.92), 0.02, 0.18, 0.03), (0.86, B(1.16), 0.018, 0.1, 0.02)], 10))
    kaki = []
    if pose == "berbaring":
        for s in (-1, 1):
            P += [limb([(s * 0.2, 0.32, 0.4, 0.11), (s * 0.24, 0.13, 0.52, 0.075), (s * 0.24, 0.07, 0.72, 0.055), (s * 0.23, 0.055, 0.55, 0.042), (s * 0.2, 0.05, 0.36, 0.045)]), limb([(s * 0.24, 0.38, -0.5, 0.17), (s * 0.34, 0.2, -0.3, 0.13), (s * 0.38, 0.09, -0.12, 0.075), (s * 0.4, 0.06, -0.36, 0.05), (s * 0.4, 0.05, -0.55, 0.045)])]
            kaki += [((s * 0.2, 0.05, 0.31), 1.4), ((s * 0.4, 0.05, -0.62), 1.4)]
    else:
        maju = {"berdiri": (0.05, -0.04, 0.03, -0.05), "makan": (0.09, -0.06, 0.0, 0.07)}[pose]
        for i, s in enumerate((-1, 1)):
            f, h = maju[i], maju[2 + i]
            P.append(limb([(s * 0.17, 0.95, 0.42, 0.10, 0.14), (s * 0.17, 0.72, 0.42 + f * 0.3, 0.075, 0.1), (s * 0.165, 0.5, 0.42 + f * 0.7, 0.056, 0.06), (s * 0.165, 0.43, 0.425 + f * 0.8, 0.06, 0.062), (s * 0.165, 0.36, 0.42 + f * 0.9, 0.045, 0.047), (s * 0.165, 0.17, 0.41 + f, 0.036, 0.04), (s * 0.165, 0.1, 0.42 + f, 0.047, 0.052), (s * 0.165, 0.05, 0.43 + f, 0.05, 0.058)]))
            P.append(limb([(s * 0.18, 1.0, -0.52, 0.12, 0.2), (s * 0.19, 0.78, -0.5 + h * 0.2, 0.095, 0.15), (s * 0.18, 0.62, -0.58 + h * 0.4, 0.065, 0.09), (s * 0.175, 0.5, -0.66 + h * 0.7, 0.05, 0.066), (s * 0.175, 0.42, -0.655 + h * 0.8, 0.045, 0.055), (s * 0.175, 0.17, -0.61 + h, 0.038, 0.042), (s * 0.175, 0.1, -0.6 + h, 0.048, 0.054), (s * 0.175, 0.05, -0.58 + h, 0.05, 0.058)]))
            kaki += [((s * 0.165, 0, 0.44 + f), 0), ((s * 0.175, 0, -0.57 + h), 0)]
            P.append(bola((s * 0.04, 0.6, -0.36), (0.075, 0.075, 0.11)))
    nose = A(0, kep[-2][1], kep[-2][0])
    poll = A(0, kep[0][1], kep[0][0])
    noise = lambda V: 0.006 * plant.lumps(V, 3.2, 3.2, 3.2) + 0.0025 * plant.lumps(V, 11, 11, 11)

    def warna(M):
        L = np.linalg.norm(M - nose, axis=1)
        if po:
            return np.where(L < 0.075, "tanduk", np.where(M[:, 1] < 0.075 * (turun == 0), "tanduk", "sapi-putih"))
        blaze = (M[:, 2] > poll[2] - 0.06) & ((M - poll) @ d > 0.02) & (np.abs(M[:, 0]) + 0.015 * plant.lumps(M, 9, 9, 9) < 0.115)
        white = (blaze & (L > 0.07)) | ((M[:, 1] < B(0.42) + 0.05 * plant.lumps(M, 6, 6, 6)) & (turun == 0) & (M[:, 1] > 0.09)) | ((M[:, 1] < B(0.72)) & (np.abs(M[:, 0]) < 0.14) & (np.abs(M[:, 2]) < 0.35) & (turun == 0))
        return np.where(L < 0.07, "moncong", np.where(white, "sapi-putih", "sapi"))

    dirt = (lambda V: 0.34 * np.clip(1 - np.linalg.norm((V - A(0, B(1.32), 0.5)) / A(0.4, 0.34, 0.34), axis=1), 0, 1) + 0.5 * np.clip((0.5 - V[:, 1]) / 0.5, 0, 1) + 0.4 * np.clip((-0.5 - V[:, 2]) * 2, 0, 1) * (V[:, 1] < B(1.0))) if po else (lambda V: 0.55 * np.clip((0.45 - V[:, 1]) / 0.45, 0, 1) + 0.3 * np.clip((-0.55 - V[:, 2]) * 2, 0, 1))
    kulit(a, P, 0.02, warna, 4, 0.55, tone, dirt, noise)
    c = "sapi-putih" if po else "sapi"
    up = unit(np.cross(d, A(1, 0, 0)))
    up = up if up[1] > 0 else -up
    for s in (-1, 1):
        telinga(a, poll + A(s * 0.085, 0, 0) + d * 0.04 + up * 0.02, (s, 0.05, -0.15), 0.2, 0.11, c, 0.35 if po else 0.2)
        if po or pose != "makan":
            b = poll + A(s * 0.055, 0, 0) + up * 0.085
            h = 0.17 if po else 0.09
            a.add(S.sweep(S.circle(0.024, 8), np.array([b, b + A(s * 0.05, 0, 0) + up * h * 0.35, b + A(s * 0.09, 0, 0) + up * h * 0.75 + d * 0.02, b + A(s * 0.085, 0, 0) + up * h * 1.15 + d * 0.04]), d, wave=[1, 0.85, 0.55, 0.12]), "tanduk", tone=0.4, ink=0.003)
        a.add(S.move(S.lathe([(0, -1), (0.8, -0.6), (1, 0), (0.8, 0.6), (0, 1)], 8), nose + A(s * 0.036, 0, 0) + d * 0.045 + up * 0.03, scale=0.011), "mata", ink=0)
    e = poll + d * 0.13 + up * 0.05
    mata(a, (0.091, e[1], e[2]), 0.019)
    for (x, y, z), flat_ in kaki:  # hoofs, split in two
        for q in (-1, 1):
            V, F, U = S.lathe([(0, 0), (0.036, 0), (0.034, 0.03), (0.026, 0.07), (0, 0.075)], 9)
            V = V * A(0.75, 1, 1.35) + A(q * 0.022, 0, 0.012)
            if flat_:
                V = V @ S.facing((0, 0.1, 1)).T
            a.add((V + A(x, max(0.0, y - 0.02), z), F, U), "tanduk", tone=0.3, dirt=0.4, ink=0.003)
    # tail with its tuft
    t0 = A(0, B(1.24), -0.8)
    pts = [t0, t0 + A(0, 0.0, -0.05), t0 + A(0.01, -0.2, -0.09), t0 + A(0.03, -0.42, -0.07), t0 + A(0.05, -0.6 if turun == 0 else -0.58, -0.06 if turun == 0 else -0.2)]
    a.add(S.sweep(S.circle(0.02, 8), S.bend(pts, 0.1, 5), (1, 0, 0), wave=np.linspace(1.3, 0.6, len(S.bend(pts, 0.1, 5)))), c, tone=tone, dirt=0.3, ink=0.004)
    if turun == 0:
        for _ in range(26):
            q = pts[-1] + r.normal(0, 0.008, 3)
            a.add(S.sweep(S.circle(0.006, 4), [q, q + A(r.normal(0, 0.012), -0.12, r.normal(0, 0.012)), q + A(r.normal(0, 0.03), -0.27 + r.uniform(0, 0.08), r.normal(0, 0.03))], (1, 0, 0), wave=[1, 1.1, 0.2]), "mata" if po else "sapi-putih", ink=0.001, dirt=0.3)
    # rope halter
    for s_ in (0.3, 0.05):
        q = poll + d * s_ + up * (-0.012)
        w, hh = (0.072, 0.09) if s_ > 0.2 else (0.108, 0.125)
        ang = np.linspace(0, math.tau, 17)
        a.add(S.tube([q + A(math.cos(t) * w, 0, 0) + up * math.sin(t) * hh for t in ang], 0.0075, 5), "plastik-biru", ink=0.002)
    return a


def kambing(name, warna="kambing", pose="berdiri", s_=1.0, tone=0.5):
    a = asetnya
    a.grup(name)
    makan = pose == "makan"
    baring = 0.36 if pose == "berbaring" else 0
    B = lambda y: y - baring
    badan = [(z, B(y), w, u, d) for z, y, w, u, d in [(-0.42, 0.62, 0.05, 0.06, 0.07), (-0.37, 0.61, 0.1, 0.09, 0.12), (-0.22, 0.57, 0.135, 0.12, 0.15), (0.0, 0.54, 0.155, 0.135, 0.17), (0.18, 0.555, 0.135, 0.13, 0.17), (0.3, 0.6, 0.09, 0.11, 0.15)]]
    if makan:
        leher = [(0.2, 0.61, 0.085, 0.1, 0.13), (0.34, 0.58, 0.06, 0.075, 0.09), (0.46, 0.48, 0.05, 0.06, 0.07)]
        py, pz, pitch = 0.46, 0.48, 1.1
    else:
        leher = [(0.2, B(0.62), 0.085, 0.1, 0.14), (0.33, B(0.72), 0.06, 0.075, 0.1), (0.41, B(0.83), 0.05, 0.06, 0.075)]
        py, pz, pitch = B(0.87), 0.42, 0.62
    d = A(0, -math.sin(pitch), math.cos(pitch))
    up = unit(np.cross(d, A(1, 0, 0)))
    up = up if up[1] > 0 else -up
    kep = [(pz + d[2] * q, py + d[1] * q, w, u, e) for q, w, u, e in [(-0.03, 0.042, 0.05, 0.05), (0.04, 0.054, 0.056, 0.062), (0.1, 0.046, 0.045, 0.055), (0.17, 0.031, 0.034, 0.042), (0.22, 0.029, 0.03, 0.032), (0.245, 0.018, 0.018, 0.018)]]
    P = [loft(badan, 16), loft(leher, 12), loft(kep, 14, 0.2)]
    for s in (-1, 1):
        P += [bola((s * 0.075, B(0.58), 0.21), (0.055, 0.12, 0.08)), bola((s * 0.08, B(0.6), -0.25), (0.065, 0.1, 0.1))]
        if baring:
            P += [limb([(s * 0.09, 0.2, 0.2, 0.05), (s * 0.11, 0.06, 0.27, 0.035), (s * 0.11, 0.035, 0.37, 0.024), (s * 0.1, 0.028, 0.22, 0.02)], 8), limb([(s * 0.11, 0.22, -0.22, 0.075), (s * 0.16, 0.1, -0.1, 0.05), (s * 0.17, 0.04, -0.02, 0.03), (s * 0.17, 0.03, -0.2, 0.022)], 8)]
        else:
            f, h = (0.03, -0.02)[(s + 1) // 2], (-0.02, 0.03)[(s + 1) // 2]
            P += [limb([(s * 0.08, 0.52, 0.2, 0.048, 0.07), (s * 0.08, 0.36, 0.2 + f * 0.5, 0.034, 0.04), (s * 0.078, 0.24, 0.205 + f * 0.8, 0.027), (s * 0.078, 0.2, 0.2 + f * 0.9, 0.021), (s * 0.078, 0.07, 0.195 + f, 0.018), (s * 0.078, 0.035, 0.2 + f, 0.024)], 8),
                  limb([(s * 0.085, 0.54, -0.25, 0.06, 0.1), (s * 0.085, 0.4, -0.26 + h * 0.3, 0.043, 0.065), (s * 0.083, 0.27, -0.33 + h * 0.7, 0.026, 0.033), (s * 0.083, 0.2, -0.32 + h * 0.8, 0.021), (s * 0.083, 0.07, -0.3 + h, 0.018), (s * 0.083, 0.035, -0.295 + h, 0.024)], 8)]
    c2 = {"kambing": "kambing-coklat", "kambing-coklat": "kambing"}[warna]
    nose = A(0, kep[-1][1], kep[-1][0])

    def pola(M):
        q = plant.lumps(M + tone * 9, 2.6, 2.6, 2.6)
        face = (M[:, 2] > pz - 0.02) & ((M - A(0, py, pz)) @ d > -0.06)
        return np.where(np.linalg.norm(M - nose, axis=1) < 0.022, "moncong", np.where((face & (q > -0.5)) | (q > 0.28) & (M[:, 2] > 0.02), c2, warna) if warna == "kambing" else np.where(q > 0.42, c2, warna))

    kulit(a, P, 0.011, pola, 3, 0.5, tone, lambda V: 0.5 * np.clip((0.3 - V[:, 1]) / 0.3, 0, 1) + 0.2, lambda V: 0.006 * plant.lumps(V, 9, 5, 9) + 0.003 * plant.lumps(V, 26, 12, 26))
    poll = A(0, py, pz)
    for s in (-1, 1):
        telinga(a, poll + A(s * 0.045, 0, 0) + up * 0.02, (s * 0.8, -0.35, 0.1), 0.17, 0.065, c2 if warna == "kambing" else warna, 0.75)
        b = poll + A(s * 0.022, 0, 0) + up * 0.045 + d * 0.01
        a.add(S.sweep(S.circle(0.013, 6), [b, b + up * 0.05 - d * 0.02 + A(s * 0.01, 0, 0), b + up * 0.085 - d * 0.06 + A(s * 0.02, 0, 0), b + up * 0.095 - d * 0.11 + A(s * 0.034, 0, 0)], d, wave=[1, 0.85, 0.6, 0.15]), "tanduk", ink=0.002)
        for z in ((0.2 + (0.03, -0.02)[(s + 1) // 2], 0.078), (-0.293 + (-0.02, 0.03)[(s + 1) // 2], 0.083)) if not baring else ():
            for q in (-1, 1):
                V, F, U = S.lathe([(0, 0), (0.016, 0), (0.014, 0.03), (0, 0.034)], 7)
                a.add((V * A(0.8, 1, 1.4) + A(s * z[1] + q * 0.011, 0, z[0] + 0.006), F, U), "tanduk", dirt=0.4, ink=0.002)
    e = poll + d * 0.055 + up * 0.018
    mata(a, (0.05, e[1], e[2]), 0.0105)
    for k in range(7):  # beard
        q = poll + d * 0.2 - up * 0.035
        a.add(S.sweep(S.circle(0.004, 4), [q + r.normal(0, 0.006, 3), q + A(r.normal(0, 0.006), -0.05, 0), q + A(r.normal(0, 0.01), -0.1 + r.uniform(0, 0.03), 0.01)], (1, 0, 0), wave=[1, 0.9, 0.2]), warna, ink=0.0005)
    t = A(0, B(0.66), -0.42)
    a.add(S.sweep(S.circle(0.018, 7), [t, t + A(0, 0.05, -0.04), t + A(0, 0.06, -0.09), t + A(0, 0.03, -0.12)], (1, 0, 0), wave=[1, 1, 0.8, 0.2]), warna, tone=tone, ink=0.002)


def permukaan(badan, y, z):
    """Point on the right flank of a lofted body at height y and depth z, and the way it faces."""
    b = np.array(badan, float)
    b = b[np.argsort(b[:, 0])]
    yc, w, u, d = (np.interp(z, b[:, 0], b[:, k]) for k in (1, 2, 3, 4))
    k = np.clip((y - yc) / (u if y > yc else d), -0.97, 0.97)
    x = w * math.sqrt(1 - k * k)
    return A(x, yc + k * (u if y > yc else d), z), unit(A(x / w**2, k / (u if y > yc else d), 0))


def bulu_sayap(a, badan, s, z0, L, y, h, kind, n=8, tone=0.4):
    """Folded wing lying on the flank: long quills below, two rows of coverts over them."""
    m = A(s, 1, 1)
    for row, (up, long, wide, lift) in enumerate(((-0.35, 0.62, 0.24, 0.004), (0.05, 0.42, 0.24, 0.008), (0.42, 0.3, 0.26, 0.012))):
        for i in range(n - row):
            u = i / (n - 1)
            zb = z0 - L * (0.62 - row * 0.08) * u
            yb = y + h * (up + 0.16 * (1 - (2 * u - 1) ** 2) + 0.12 * u)
            b, nb = permukaan(badan, yb, zb)
            e, ne = permukaan(badan, yb - h * 0.1 + h * 0.18 * u, zb - L * long)
            a.add(lembar_bulu((b + nb * lift) * m, (e + ne * (lift + 0.005)) * m, L * wide * 0.55, nb * m), kind, tone=float(np.clip(tone - 0.12 * (row == 0) + r.normal(0, 0.1), 0, 1)), ink=0.0011)


def bulu_badan(a, badan, kind, z0, z1, panjang, rows=11, cols=6, tone=0.5):
    """Small feathers laid like shingles from tail to neck."""
    for i in range(rows):
        z = z0 + (z1 - z0) * i / (rows - 1)
        for j in range(cols):
            for s in (-1, 1):
                k = -0.75 + 1.7 * (j + 0.5 * (i % 2)) / cols
                b = np.array(badan, float)
                b = b[np.argsort(b[:, 0])]
                yc, up, dn = (np.interp(z, b[:, 0], b[:, q]) for q in (1, 3, 4))
                p, n = permukaan(badan, yc + k * (up if k > 0 else dn), z)
                q, nq = permukaan(badan, p[1] - 0.004 + (np.interp(z - panjang, b[:, 0], b[:, 1]) - yc), z - panjang)
                m = A(s, 1, 1)
                a.add(lembar_bulu((p + n * 0.0005) * m, (q + nq * 0.006) * m, panjang * 0.62, n * m), kind, tone=float(np.clip(tone + r.normal(0, 0.14), 0, 1)), ink=0.0008)


def lembar_bulu(p, q, w, n):
    """One feather from p to q, thin and closed, facing n."""
    d = unit(q - p)
    side = unit(np.cross(n, d))
    n = unit(np.cross(d, side))
    t = np.array([0, 0.3, 0.7, 0.92, 1.0])
    wide = w * np.array([0.3, 0.9, 1.0, 0.7, 0.15]) / 2
    c = p + (q - p) * t[:, None]
    top = np.stack([c - side * wide[:, None], c + n * w * 0.09, c + side * wide[:, None]], 1).reshape(-1, 3)
    V = np.concatenate([top, top - n * w * 0.08])
    F = []
    for i in range(4):
        for j in (0, 1):
            f = (i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3)
            F += [f, tuple(x + 15 for x in f[::-1])]
        F += [(i * 3, i * 3 + 3, i * 3 + 18, i * 3 + 15), (i * 3 + 2, i * 3 + 17, i * 3 + 20, i * 3 + 5)]
    F += [(0, 15, 16, 1), (1, 16, 17, 2), (12, 13, 28, 27), (13, 14, 29, 28)]
    return V, F, S.unwrap(V, F)


def ayam(name, kind, pose="berdiri", jago=False, rinci=True, warna2=None, s_=1.0):
    a = asetnya
    a.grup(name)
    k2 = warna2 or kind
    with a.di((0, 0, 0), turn=np.eye(3) * s_):
        y0 = 0.178 if pose != "duduk" else 0.09
        badan = [(-0.125, y0 + 0.055, 0.018, 0.02, 0.03), (-0.09, y0 + 0.035, 0.048, 0.045, 0.055), (-0.03, y0 + 0.005, 0.07, 0.06, 0.072), (0.035, y0, 0.072, 0.062, 0.072), (0.09, y0 + 0.02, 0.055, 0.05, 0.06), (0.12, y0 + 0.04, 0.03, 0.03, 0.035)]
        if pose == "makan":
            head, neck = A(0, 0.05, 0.215), [(0.07, y0 + 0.03, 0.046, 0.042, 0.05), (0.13, y0 - 0.015, 0.031, 0.03, 0.034), (0.175, y0 - 0.075, 0.022, 0.022, 0.024), (0.2, y0 - 0.13, 0.019, 0.019, 0.02)]
            fwd = unit(A(0, -0.85, 0.5))
        else:
            top = 0.165 if jago else 0.135
            head, neck = A(0, y0 + top, 0.145), [(0.06, y0 + 0.03, 0.05, 0.046, 0.055), (0.105, y0 + 0.07, 0.035, 0.034, 0.038), (0.125, y0 + top * 0.72, 0.023, 0.024, 0.026), (0.138, y0 + top * 0.93, 0.02, 0.02, 0.021)]
            fwd = unit(A(0, -0.12, 1))
        P = [loft(badan, 14), loft(neck, 12), bola(head, (0.021, 0.024, 0.027))]
        for s in (-1, 1):
            if pose != "duduk":
                P.append(bola((s * 0.036, y0 - 0.05, -0.005), (0.027, 0.045, 0.036)))
        kulit(a, P, 0.0075 if rinci else 0.012, lambda M: np.where((M[:, 2] > 0.07) & (M[:, 1] > y0 + 0.02), k2, kind), 3, 0.6 if rinci else 0.3, 0.5, lambda V: 0.35 * np.clip((y0 - V[:, 1]) / 0.08, 0, 1), (lambda V: 0.003 * plant.lumps(V, 40, 40, 22)) if rinci else None, lambda V: np.stack([V[:, 2] * 2, V[:, 1] * 2 + V[:, 0]], 1))
        upv = unit(np.cross(fwd, A(1, 0, 0)))
        upv = upv if upv[1] + upv[2] * 0.3 > 0 else -upv
        # beak, comb, wattles, eyes
        for w, dy in ((0.0085, 0.001), (0.007, -0.006)):
            a.add(S.move(S.lathe([(0, 0), (w, 0), (w * 0.7, 0.012), (0, 0.026)], 7), head + fwd * 0.021 + upv * dy, S.facing(fwd + upv * (-0.25 if dy > 0 else 0))), "paruh", ink=0.001)
        big = 1.7 if jago else 0.85
        comb = [(-0.022, 0.012), (0.018, 0.012), (0.021, 0.02), (0.014, 0.022 + 0.008 * big), (0.009, 0.02 + 0.003 * big), (0.004, 0.024 + 0.013 * big), (-0.002, 0.021 + 0.004 * big), (-0.008, 0.024 + 0.013 * big), (-0.013, 0.02 + 0.003 * big), (-0.021, 0.022 + 0.01 * big)]
        turn = np.stack([fwd, upv, np.cross(fwd, upv)], 1)
        a.add(S.move(S.prism(comb, -0.0028, 0.0028), head, turn), "jengger", ink=0.0012)
        for s in (-1, 1):
            a.add(S.move(S.lathe([(0, -0.5), (0.35, -0.42), (0.5, 0), (0.25, 0.5), (0, 0.55)], 7), head + fwd * 0.017 - upv * (0.02 + 0.006 * big) + A(s * 0.007, 0, 0), S.facing(upv), 0.013 * big), "jengger", ink=0.001)
            a.add(S.move(S.lathe([(0, -1), (0.8, -0.5), (1, 0), (0.8, 0.5), (0, 1)], 7), head + A(s * 0.0195, 0, 0) + fwd * 0.007 + upv * 0.004, scale=0.0042), "mata", ink=0)
            bulu_sayap(a, badan, s, 0.075, 0.2, y0 + 0.012, 0.075, kind, 8 if rinci else 4)
            if pose != "duduk":
                x = s * 0.036
                a.add(S.tube([(x, y0 - 0.09, -0.004), (x, 0.045, -0.012), (x, 0.012, 0.0)], 0.0062, 6), "paruh", ink=0.001)
                for w in (-0.55, 0, 0.55, math.pi):
                    L = 0.045 if w != math.pi else 0.022
                    a.add(S.sweep(S.circle(0.0045, 5), [(x, 0.012, 0), (x + math.sin(w) * L * 0.6, 0.008, math.cos(w) * L * 0.6), (x + math.sin(w) * L, 0.002, math.cos(w) * L)], wave=[1, 0.9, 0.3]), "paruh", ink=0.0008)
        if rinci:
            bulu_badan(a, badan, kind, -0.085, 0.1, 0.04)
            bulu_badan(a, neck, k2, neck[0][0] + 0.008, neck[-1][0] - 0.004, 0.028, 7, 4)
        # tail
        n = (17 if jago else 9) if rinci else 5
        for i in range(n):
            q = (i - (n - 1) / 2) / n
            base = A(q * 0.03, y0 + 0.06, -0.11)
            if jago:
                h, L = r.uniform(0.09, 0.16), r.uniform(0.12, 0.2)
                w = q * 0.35 + r.normal(0, 0.03)
                path = S.bend([base, base + A(w * 0.08, h * 0.8, -L * 0.18), base + A(w * 0.3, h * 1.05, -L * 0.6), base + A(w * 0.6, h * 0.45, -L), base + A(w * 0.75, -h * 0.15, -L * 1.08)], 0.08, 5)
                k = np.linspace(0, 1, len(path))
                a.add(S.sweep([(-0.002, -0.011), (0.002, -0.011), (0.003, 0), (0.002, 0.011), (-0.002, 0.011), (-0.003, 0)], path, (1, 0, 0.01), wave=np.interp(k, [0, 0.2, 0.7, 1], [0.6, 1, 0.9, 0.1])), "ayam-hitam", tone=r.random(), ink=0.0012)
            else:
                a.add(lembar_bulu(base, base + A(q * 0.09, 0.055 - abs(q) * 0.05, -0.075), 0.026, A(q * 2, 1, 0.6)), k2 if i % 2 else kind, tone=r.uniform(0.2, 0.7), ink=0.001)


def bebek(name):
    a = asetnya
    a.grup(name)
    y = 0.17
    BB = [(-0.2, y + 0.06, 0.012, 0.012, 0.012), (-0.15, y + 0.03, 0.045, 0.035, 0.045), (-0.05, y, 0.075, 0.06, 0.07), (0.06, y, 0.075, 0.06, 0.07), (0.12, y + 0.02, 0.05, 0.05, 0.055)]
    P = [loft(BB, 14),
         loft([(0.08, y + 0.03, 0.045, 0.04, 0.05), (0.13, y + 0.1, 0.03, 0.03, 0.032), (0.14, y + 0.18, 0.025, 0.024, 0.026), (0.147, y + 0.25, 0.025, 0.023, 0.025)], 12), bola((0, y + 0.265, 0.16), (0.026, 0.027, 0.036))]
    kulit(a, P, 0.0065, "ayam-merah", 2, 0.6, 0.2, lambda V: 0.35 + 0 * V[:, 0], lambda V: 0.003 * plant.lumps(V, 40, 40, 22), lambda V: np.stack([V[:, 2] * 2, V[:, 1] * 2 + V[:, 0]], 1))
    a.add(S.prism([(-0.015, 0), (0.015, 0), (0.017, 0.045), (0, 0.055), (-0.017, 0.045)], -0.005, 0.005, 0.003), "paruh") if False else a.add(S.move(S.prism([(-0.013, 0), (0.013, 0), (0.017, 0.045), (0, 0.055), (-0.017, 0.045)], -0.006, 0.006, 0.003), (0, y + 0.258, 0.188), np.stack([A(1, 0, 0), A(0, -0.15, 1), A(0, 1, 0.15)], 1)), "tanduk", ink=0.001)
    bulu_badan(a, BB, "ayam-merah", -0.12, 0.1, 0.045, tone=0.2)
    for s in (-1, 1):
        a.add(S.move(S.lathe([(0, -1), (0.8, -0.5), (1, 0), (0.8, 0.5), (0, 1)], 7), (s * 0.024, y + 0.275, 0.17), scale=0.0042), "mata", ink=0)
        bulu_sayap(a, BB, s, 0.085, 0.24, y + 0.015, 0.08, "ayam-merah", 8, 0.15)
        a.add(S.tube([(s * 0.035, y - 0.06, -0.01), (s * 0.035, 0.012, 0.0)], 0.007, 6), "paruh", ink=0.001)
        a.add(S.move(S.prism([(0, -0.01), (0.03, 0.05), (0.012, 0.045), (0, 0.055), (-0.012, 0.045), (-0.03, 0.05)], 0, 0.004), (s * 0.035, 0.002, 0.0), np.stack([A(1, 0, 0), A(0, 0, 1), A(0, 1, 0)], 1)), "paruh", ink=0.001)


import sys as _s

asetnya = Aset("sapi", 3)
sapi("po-berdiri"), sapi("po-makan", pose="makan"), sapi("po-baring", pose="berbaring"), sapi("simmental-berdiri", "simmental"), sapi("simmental-makan", "simmental", "makan"), sapi("simmental-baring", "simmental", "berbaring")
SENDIRI = dict(reach=0.6, near=0.1, n_rays=22)


def pisah(prefix, **kw):
    """Every animal is its own model for the shade, so they do not darken each other."""
    global asetnya
    all_ = asetnya.g
    for name, g in all_.items():
        b = Aset(f"{prefix}-{name}" if prefix else name)
        b.g = {"badan": g}
        simpan(b, **{**SENDIRI, **kw})


pisah("sapi")
asetnya = Aset("kambing", 4)
kambing("putih-berdiri"), kambing("putih-makan", pose="makan"), kambing("coklat-berdiri", "kambing-coklat", tone=0.3), kambing("coklat-makan", "kambing-coklat", "makan", tone=0.7), kambing("putih-baring", pose="berbaring", tone=0.8), kambing("coklat-baring", "kambing-coklat", "berbaring")
pisah("kambing", reach=0.35, near=0.06)
asetnya = Aset("ayam", 5)
ayam("jago", "ayam-merah", jago=True, warna2="paruh", s_=1.15), ayam("babon", "ayam-merah"), ayam("babon-makan", "ayam-merah", "makan"), ayam("hitam", "ayam-hitam", "makan")
ayam("putih", "ayam-putih", rinci=False), ayam("putih-makan", "ayam-putih", "makan", rinci=False), ayam("putih-duduk", "ayam-putih", "duduk", rinci=False)
pisah("ayam", reach=0.12, near=0.03)
asetnya = Aset("bebek", 6)
bebek("bebek")
pisah("", reach=0.12, near=0.03)
