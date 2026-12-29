"""Drains beside the roads with their covers, the stone irrigation canal, and the bridge over the kali. World axes."""
import json

import kit
from kit import *

mulai()
D = json.load(open(f"{HERE}/tata.json"))
runs = np.load(f"{HERE}/got.npy", allow_pickle=True)
world = lambda p, at: A(p["x"] + at[0] * math.cos(math.radians(p["rot"])) + at[1] * math.sin(math.radians(p["rot"])), p["z"] - at[0] * math.sin(math.radians(p["rot"])) + at[1] * math.cos(math.radians(p["rot"])))
a = Aset("saluran", 5)
r = np.random.default_rng(6)
PROF = [(-0.31, -0.62), (0.31, -0.62), (0.31, 0.05), (0.2, 0.055), (0.17, -0.5), (-0.17, -0.5), (-0.2, 0.055), (-0.31, 0.05)]


def alur(prof, L, y, kind, dirt, rough=0.012, ink=0.008, tone=0.5):
    path = np.stack([L[:, 0], np.full(len(L), y) + r.normal(0, 0.006, len(L)), L[:, 1]], 1)
    V, F, UV = R.rough(S.sweep(prof, path), rough, r, 2.6)
    a.add((V, F, UV), kind, tone=tone, dirt=dirt(V), ink=ink)


for n, L in enumerate(runs):
    L = np.asarray(L, float)
    for k in range(0, len(L) - 1, 24):
        q = L[k : k + 25]
        if len(q) < 2:
            continue
        a.grup(f"got_{n}_{k}")
        alur(PROF, q, 0.0, "beton-tua", lambda V: np.clip(0.15 - V[:, 1] * 1.3, 0, 0.9))
        a.add(S.sweep([(-0.16, 0), (0.16, 0), (0.16, 0.01), (-0.16, 0.01)], np.stack([q[:, 0], np.full(len(q), -0.47), q[:, 1]], 1)), "air", ink=0, tone=0.5)
        for _ in range(int(len(q) * 0.7)):  # litter
            i = r.integers(0, len(q))
            p = A(q[i, 0] + r.normal(0, 0.1), -0.455, q[i, 1] + r.normal(0, 0.1))
            w = r.uniform(0.02, 0.05)
            t = S.spin(r.random() * 6.3)
            a.add(S.move(lembar((-w, 0, w * 0.5), (w, 0.01, w * 0.5), (w, 0, -w * 0.5), (-w, 0.01, -w * 0.5), 1), p, t), "daun-kering", sheet=True, ink=0)

# covers: concrete at the yards, planks and bamboo at the footpaths
# headwalls: every run ends against a block of concrete, a little wider than the drain
for n, L in enumerate(runs):
    L = np.asarray(L, float)
    for e, d in ((L[0], unit(L[0] - L[1])), (L[-1], unit(L[-1] - L[-2]))):
        a.grup(f"kepala_{int(e[0] // 60)}_{int(e[1] // 60)}")
        with a.di((e[0], 0, e[1]), turn=np.stack([A(d[0], 0, d[1]), UP, np.cross(A(d[0], 0, d[1]), UP)], 1)):
            a.box((-0.02, -0.7, -0.4), (0.4, 0.06, 0.4), "beton-tua", 0.015, dirt=0.5, ink=0.006)

allp = np.concatenate([np.asarray(L, float) for L in runs])
dirs = np.concatenate([unit(np.gradient(np.asarray(L, float), axis=0)) for L in runs])


def tutup(at, wide, kind):
    d = np.hypot(allp[:, 0] - at[0], allp[:, 1] - at[1])
    i = int(np.argmin(d))
    if d[i] > 7:
        return
    t = dirs[i]
    turn = np.stack([A(t[0], 0, t[1]), UP, np.cross(A(t[0], 0, t[1]), UP)], 1)
    a.grup(f"tutup_{int(allp[i][0] // 40)}_{int(allp[i][1] // 40)}")
    with a.di((allp[i][0], 0.055, allp[i][1]), turn=turn):
        if kind == "beton":
            n = max(2, round(wide / 0.6))
            for j in range(n):
                x = (j - n / 2) * wide / n
                a.box((x + 0.012, r.uniform(0, 0.006), -0.42 + r.normal(0, 0.01)), (x + wide / n - 0.012, 0.075 + r.uniform(0, 0.006), 0.42), "beton", 0.008, dirt=0.3, ink=0.006)
        else:
            for j in range(int(wide / 0.13)):
                x = -wide / 2 + j * 0.13
                a.add(balok((x, 0.02, -0.5 + r.normal(0, 0.04)), (x, 0.02, 0.5 + r.normal(0, 0.04)), 0.115, 0.035), "papan-lapuk", dirt=0.3, ink=0.004)


for p in D["places"]:
    if p.get("path"):
        continue
    for wx in ([0] if p["w"] < 45 else [0, -p["w"] * 0.3]):
        tutup(world(p, (wx, p["d"] / 2 + 0.8)), 3.2 if p["kind"] == "rumah" else 5.0 if p["w"] > 25 else 3.0, "beton")
for l in D["paths"]:
    tutup(l[-1], 1.3, "kayu")

# irrigation: river stones set in mortar, a flat concrete lip
L = np.asarray(D["irigasi"]["line"], float)
roads = [(np.asarray(q["line"], float), q["w"]) for q in D["roads"]]
ok = np.ones(len(L), bool)
for q, w in roads:
    ok &= np.min(np.hypot(L[:, None, 0] - q[None, :, 0], L[:, None, 1] - q[None, :, 1]), 1) > w / 2 + 0.2
edge = [i for i in range(len(L)) if ok[i]]
parts, cur = [], []
for i in range(len(L)):
    if ok[i]:
        cur.append(L[i])
    elif cur:
        parts.append(np.array(cur)), cur.clear() if False else None
        cur = []
parts.append(np.array(cur))
for n, q in enumerate(parts):
    for k in range(0, len(q) - 1, 20):
        s = q[k : k + 21]
        if len(s) < 2 or abs(s[0][1]) > 260:
            continue
        a.grup(f"irigasi_{n}_{k}")
        for side in (-1, 1):
            alur([(side * 0.75 * 1, -1.0), (side * 1.02, -1.0), (side * 1.02, 0.02), (side * 0.75, 0.02)][:: side], s, 0.0, "batu", lambda V: np.clip(-V[:, 1] * 0.8, 0, 0.7), 0.05)
            alur([(side * 0.72, 0.02), (side * 1.06, 0.02), (side * 1.06, 0.1), (side * 0.72, 0.1)][:: side], s, 0.0, "beton-tua", lambda V: 0.25 + 0 * V[:, 1], 0.012)
        alur([(-0.8, -0.95), (0.8, -0.95), (0.8, -0.86), (-0.8, -0.86)], s, 0.0, "tanah-gelap", lambda V: 0 * V[:, 1])
        a.add(S.sweep([(-0.76, 0), (0.76, 0), (0.76, 0.01), (-0.76, 0.01)], np.stack([s[:, 0], np.full(len(s), -0.4), s[:, 1]], 1)), "air", ink=0, tone=0.5)
for q in (parts[0][-1], *(x for p_ in parts[1:] for x in (p_[0],))):  # head walls of the culverts
    a.grup("gorong")
    i = int(np.argmin(np.hypot(*(L - q).T)))
    t = unit(L[min(i + 1, len(L) - 1)] - L[max(i - 1, 0)])
    with a.di((q[0], 0, q[1]), turn=np.stack([np.cross(UP, A(t[0], 0, t[1])), UP, A(t[0], 0, t[1])], 1)):
        a.box((-1.5, -1.0, -0.12), (1.5, 0.42, 0.12), "batu", 0.03, dirt=0.3, ink=0.012)
        a.box((-1.6, 0.42, -0.17), (1.6, 0.52, 0.17), "beton-tua", 0.015, dirt=0.3, ink=0.01)

# bridge: stone abutments, four concrete girders, deck, pipe railings with painted posts
B = D["jembatan"]
a.grup("jembatan")
with a.di((B["x"], 0, B["z"]), turn=S.spin(math.radians(B["rot"]))):
    half, W2 = B["length"] / 2, B["w"] / 2
    for s in (-1, 1):
        a.add(R.rough(S.box((-W2 - 0.3, -2.7, s * (half - 1.3)), (W2 + 0.3, -0.62, s * (half + 0.9)) if s > 0 else (W2 + 0.3, -0.62, s * (half - 1.3)), 0.04, 1, (12, 6, 5)) if s > 0 else S.box((-W2 - 0.3, -2.7, -half - 0.9), (W2 + 0.3, -0.62, -half + 1.3), 0.04, 1, (12, 6, 5)), 0.05, r, 2.4), "batu", dirt=0.35, ink=0.015)
        for w in (-1, 1):  # wing walls along the banks
            a.add(R.rough(S.box((min(w * W2, w * (W2 + 2.6)), -2.6, min(s * (half - 0.2), s * (half + 0.35))), (max(w * W2, w * (W2 + 2.6)), -0.12, max(s * (half - 0.2), s * (half + 0.35))), 0.03, 1, (7, 6, 1)), 0.05, r, 2.4), "batu", dirt=0.4, ink=0.015)
    for x in np.linspace(-W2 + 0.45, W2 - 0.45, 4):
        a.box((x - 0.17, -0.72, -half), (x + 0.17, -0.2, half), "beton-tua", 0.02, dirt=0.2, ink=0.012)
    pelat(a, (-W2 - 0.25, -0.22, -half - 0.6), (W2 + 0.25, -0.045, half + 0.6), "beton-tua", every=0.6)
    for s in (-1, 1):
        x = s * (W2 - 0.02)
        a.box((x - 0.14, -0.05, -half - 0.6), (x + 0.14, 0.2, half + 0.6), "beton", 0.02, dirt=0.25, ink=0.01)
        for z in np.linspace(-half - 0.3, half + 0.3, 8):
            end = abs(z) > half
            q = 0.13 if end else 0.09
            a.box((x - q, 0.2, z - q), (x + q, 1.22 if end else 1.08, z + q), "putih", 0.015, dirt=0.25, ink=0.008)
            for y in (0.42, 0.72):
                a.box((x - q - 0.002, y, z - q - 0.002), (x + q + 0.002, y + 0.14, z + q + 0.002), "merah" if end else "hitam-cat", 0.015, ink=0)
            if end:
                a.box((x - q - 0.04, 1.22, z - q - 0.04), (x + q + 0.04, 1.3, z + q + 0.04), "putih", 0.02, dirt=0.2, ink=0.008)
        for y in (0.55, 0.95):
            a.tube([(x, y, -half - 0.3), (x, y, half + 0.3)], 0.038, "besi-putih", 10, dirt=0.2, ink=0.006)
# rocks in the kali and on its banks
K = np.asarray(D["kali"]["line"], float)
for i in range(230):
    j = r.integers(150, len(K) - 150)
    t = unit(K[j + 1] - K[j - 1])
    u = r.choice([-1, 1]) * r.uniform(1.5, 5.2)
    p = K[j] + A(-t[1], t[0]) * u
    s = 0.12 + 0.5 * r.random() ** 3
    y = -2.35 + max(0, abs(u) - 2.6) * 0.62
    bm = __import__("bmesh").new()
    __import__("bmesh").ops.create_icosphere(bm, subdivisions=2 if s < 0.3 else 3, radius=1)
    V, F, UV = S.from_bmesh(bm)
    V = V * A(s * r.uniform(0.8, 1.4), s * r.uniform(0.5, 0.8), s * r.uniform(0.8, 1.2))
    V = V * (1 + 0.28 * plant.lumps(V / s + r.random(3) * 40, 1.3, 1.3, 1.3))[:, None]
    a.grup(f"batu_{int(p[0] // 60)}")
    a.add((V + A(p[0], y + s * 0.3, p[1]), F, S.unwrap(V, F)), "batu" if r.random() < 0.6 else "batu-gelap", dirt=np.clip(-V[:, 1] / s * 0.4, 0, 1), ink=0.01)
simpan(a, tanah=False, reach=1.0, n_rays=20)
