"""The land of the desa from the layout (tata.json): ground with the kali, ponds and yards, road surfaces, drains (got),
irrigation, rice fields with their bunds, and where grass grows. Writes model/lahan.bin, model/saluran.bin, model/rumput-titik.bin
and the ground maps kulit/lahan-a.png, lahan-b.png. World axes: x east, y up, z south, metres."""
import json
import math

import bpy
import numpy as np

import kit
from kit import *

mulai()
D = json.load(open(f"{HERE}/tata.json"))
r0 = np.random.default_rng(8)

# ---- maps: one pixel is 12 cm -------------------------------------------------------------------------------------------
X0, X1, Z0, Z1 = -226.0, 254.0, -176.0, 184.0
W, H = 4096, 3072
PX, PZ = (X1 - X0) / W, (Z1 - Z0) / H
gx, gz = X0 + (np.arange(W) + 0.5) * PX, Z0 + (np.arange(H) + 0.5) * PZ


def ruas(line, step=0.4):
    """The line with a point every `step`, its directions and the distance along it."""
    P = np.asarray(line, float)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
    q = np.linspace(0, s[-1], max(2, int(s[-1] / step) + 1))
    L = np.stack([np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])], 1)
    d = unit(np.gradient(L, axis=0))
    return L, d, q


def cap(out, x, z, R, f):
    """Lowers `out` near (x, z) to f(dx, dz) within R metres."""
    i0, i1 = np.searchsorted(gx, (x - R, x + R))
    j0, j1 = np.searchsorted(gz, (z - R, z + R))
    if i0 < i1 and j0 < j1:
        w = out[j0:j1, i0:i1]
        np.minimum(w, f(gx[None, i0:i1] - x, gz[j0:j1, None] - z), out=w)


def dekat(lines, R):
    out = np.full((H, W), R, np.float32)
    for l in lines:
        for x, z in ruas(l, 0.5)[0]:
            cap(out, x, z, R, lambda a, b: np.hypot(a, b))
    return out


def kotak(rects, R, corner=0.0):
    """Signed distance to the nearest of (x, z, w, d, rot)."""
    out = np.full((H, W), R, np.float32)
    for x, z, w, d, rot in rects:
        s, c = math.sin(math.radians(rot)), math.cos(math.radians(rot))

        def f(a, b):
            lx, lz = np.abs(a * c - b * s) - w / 2 + corner, np.abs(a * s + b * c) - d / 2 + corner
            return np.hypot(np.maximum(lx, 0), np.maximum(lz, 0)) + np.minimum(np.maximum(lx, lz), 0) - corner

        cap(out, x, z, math.hypot(w, d) / 2 + R, f)
    return out


def derau(cell, seed):
    """Smooth noise 0..1 over the map with features of about `cell` metres."""
    q = np.random.default_rng(seed)
    a, b = int((Z1 - Z0) / cell) + 3, int((X1 - X0) / cell) + 3
    g = q.random((a, b)).astype(np.float32)
    y, x = (gz - Z0) / cell, (gx - X0) / cell
    yi, xi = y.astype(int), x.astype(int)
    e = lambda t: t * t * (3 - 2 * t)
    fy, fx = e(y - yi)[:, None].astype(np.float32), e(x - xi)[None].astype(np.float32)
    p = lambda i, j: g[np.ix_(yi + i, xi + j)]
    return (p(0, 0) * (1 - fx) + p(0, 1) * fx) * (1 - fy) + (p(1, 0) * (1 - fx) + p(1, 1) * fx) * fy


S_ = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
roads = D["roads"]
world = lambda p, at: (p["x"] + at[0] * math.cos(math.radians(p["rot"])) + at[1] * math.sin(math.radians(p["rot"])), p["z"] - at[0] * math.sin(math.radians(p["rot"])) + at[1] * math.cos(math.radians(p["rot"])))
n1, n2, n3, n4 = derau(7, 1), derau(2.2, 2), derau(0.7, 3), derau(0.26, 4)
ragged = (n2 - 0.5) * 1.1 + (n3 - 0.5) * 0.7 + (n4 - 0.5) * 0.35

road_d = {r["id"]: dekat([r["line"]], 9.0) for r in roads}
hard = np.minimum.reduce([road_d[r["id"]] - r["w"] / 2 for r in roads if r["surface"] != "tanah"])
soft = np.minimum.reduce([road_d[r["id"]] - r["w"] / 2 for r in roads if r["surface"] == "tanah"])
path_d = dekat(D["paths"], 4.0)
kali_d = dekat([D["kali"]["line"]], 14.0)
iri_d = dekat([D["irigasi"]["line"]], 4.0)
rect = lambda p: (p["x"], p["z"], p["w"], p["d"], p["rot"])
lots = kotak([rect(p) for p in D["places"]], 4.0)
yard = kotak([rect(p) for p in D["places"] if p["kind"] == "rumah" or p["id"].startswith(("posyandu", "bengkel", "warung", "pos-", "peternakan", "penggilingan"))], 4.0, 4.5)
parts = [(*world(p, q["at"]), q["size"][0], q["size"][2], p["rot"] + q.get("rot", 0)) for p in D["places"] for q in p["parts"]]
part_d = kotak(parts, 4.0)
patch = lambda kinds: [(*world(p, q["at"]), *q["size"], p["rot"]) for p in D["places"] for q in p.get("patches", []) if q["kind"] in kinds]
bare = kotak(patch(["tanah"]), 4.0, 2.5)
paved = kotak(patch(["paving"]), 3.0)
sand = kotak(patch(["pasir"]), 3.0, 0.8)
pond = kotak(patch(["kolam"]), 6.0, 5.0) + (n1 - 0.5) * 1.6 + (n2 - 0.5) * 0.7
pitch = [p for p in D["places"] if p["id"] == "lapangan"][0]
field = kotak([rect(pitch)], 4.0)
tree_d = np.full((H, W), 5.0, np.float32)
for t in D["trees"]:
    k = D["treeSize"][t["kind"]][1] * t["size"]
    cap(tree_d, t["x"], t["z"], k + 1, lambda a, b: np.hypot(a, b) / k)
print("maps", round(time.time() - T0), flush=True)

# ---- drains beside the roads ---------------------------------------------------------------------------------------------
got = []  # (points, side facing the lots)
lines = {r["id"]: np.asarray(r["line"], float) for r in roads}
for r in roads:
    if not r["got"]:
        continue
    L, d, s = ruas(r["line"], 1.0)
    for side in (-1, 1):
        P = L + np.stack([-d[:, 1], d[:, 0]], 1) * side * (r["w"] / 2 + 0.34)
        ok = np.ones(len(P), bool)
        for q in roads:
            if q is not r:
                ok &= np.min(np.hypot(P[:, None, 0] - lines[q["id"]][None, :, 0], P[:, None, 1] - lines[q["id"]][None, :, 1]), 1) > q["w"] / 2 + 0.55
        for st, w in ((D["kali"], 7.5), (D["irigasi"], 1.6)):
            q = np.asarray(st["line"])
            ok &= np.min(np.hypot(P[:, None, 0] - q[None, :, 0], P[:, None, 1] - q[None, :, 1]), 1) > w
        ok &= (P[:, 0] > -218) & (P[:, 0] < 246)
        run = []
        for p, o in zip(P, ok):
            if o:
                run.append(p)
            elif run:
                got.append(np.array(run)) if len(run) > 3 else None
                run = []
        got.append(np.array(run)) if len(run) > 3 else None
print(len(got), "runs of got,", round(sum(len(g) for g in got)), "m")
got_d = dekat([g for g in got], 2.0)
drain = np.minimum(got_d - 0.27, iri_d - 0.95)
for r in roads:  # roads run over the irrigation
    drain = np.maximum(drain, np.where(iri_d < 2.5, -(road_d[r["id"]] - r["w"] / 2 - 0.35), -9))

# ---- what covers the ground ------------------------------------------------------------------------------------------------
soil = 1 - S_(0.1, 0.9, hard + ragged)  # dusty shoulder
soil = np.maximum(soil, 1 - S_(0.0, 0.5, got_d - 0.45 + ragged * 0.5))
soil = np.maximum(soil, 1 - S_(-0.1, 0.5, soft + ragged * 0.8))
strip = np.minimum.reduce([road_d[r["id"]] for r in roads if r["id"] in ("sawah", "makam", "buntu-timur", "buntu-tenggara")])
soil = np.where(strip < 0.45 + ragged * 0.3, soil * S_(0.1, 0.5, n2), soil)  # grass between the wheel tracks
soil = np.maximum(soil, 1 - S_(0.25, 0.75, path_d + ragged * 0.6))
soil = np.maximum(soil, (1 - S_(-3.4, 0.2, yard + ragged * 2.6 + (n1 - 0.5) * 3.5)) * (0.55 + 0.45 * S_(0.3, 0.5, n1)))
soil = np.maximum(soil, 1 - S_(0.2, 1.5, part_d + ragged))
soil = np.maximum(soil, 1 - S_(-0.6, 0.4, bare + ragged * 1.4))
soil = np.maximum(soil, 1 - S_(0.0, 0.7, np.minimum(paved, sand) + ragged * 0.6))
soil = np.maximum(soil, (1 - S_(0.35, 0.8, tree_d + ragged * 0.25)) * 0.8)
soil = np.maximum(soil, 1 - S_(0.6, 1.6, pond + ragged))
soil = np.maximum(soil, S_(-6.6, -5.0, -(kali_d + ragged * 0.8)) * 0.9)
# worn mouths of the goals and the middle of the pitch
for at, a, b in (((-24.5, 0), 3.0, 5.0), ((24.5, 0), 3.0, 5.0), ((0, 0), 5.5, 3.5), ((-14, 5), 2.5, 2.0), ((12, -6), 3.0, 1.6)):
    x, z = world(pitch, at)
    e = np.hypot((gx[None] - x) / a, (gz[:, None] - z) / b)
    soil = np.maximum(soil, (1 - S_(0.55, 1.1, e + ragged * 0.35)) * 0.85)
soil = np.clip(soil, 0, 1)
damp = np.clip(1 - S_(0.0, 1.8, pond), 0, 1) * 0.8 + np.clip(1 - S_(3.6, 5.6, kali_d + ragged), 0, 1) + (1 - S_(0.0, 0.5, got_d - 0.4)) * 0.35 + S_(0.72, 0.85, n1) * 0.35
mown = 1 - S_(-0.5, 0.8, field + ragged)
shade = 1 - S_(0.5, 1.1, tree_d)

# rice fields as a mask, so no grass stands in them
rice = np.zeros((H, W), bool)
for q in D["sawah"]:
    A_, B_ = np.asarray(q["top"]), np.asarray(q["bottom"])
    if A_[:, 0].max() < X0 or A_[:, 0].min() > X1 or A_[:, 1].min() > Z1 or B_[:, 1].max() < Z0:
        continue
    ring = np.concatenate([A_, B_[::-1]])
    i0, i1 = np.searchsorted(gx, (ring[:, 0].min(), ring[:, 0].max()))
    j0, j1 = np.searchsorted(gz, (ring[:, 1].min(), ring[:, 1].max()))
    x, z = np.meshgrid(gx[i0:i1], gz[j0:j1])
    inside = np.zeros(x.shape, bool)
    for a, b in zip(ring, np.roll(ring, -1, 0)):
        inside ^= ((a[1] > z) != (b[1] > z)) & (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    rice[j0:j1, i0:i1] |= inside


def png(name, *ch):
    img = bpy.data.images.new(name, W, H, float_buffer=False)
    img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.dstack([*(np.clip(c, 0, 1).astype(np.float32) for c in ch), np.ones((H, W), np.float32)]).ravel())
    img.filepath_raw = f"{HERE}/../kulit/{name}.png"
    img.file_format = "PNG"
    img.save()


png("lahan-a", soil, 0.5 + drain / 2, damp)
png("lahan-b", mown, shade, np.where(rice, 1.0, 0.0))
json.dump(dict(x0=X0, x1=X1, z0=Z0, z1=Z1), open(f"{HERE}/../lahan.json", "w"))
print("pictures", round(time.time() - T0), flush=True)


# ---- height of the ground --------------------------------------------------------------------------------------------------
def pick(m, x, z, far):
    i, j = ((x - X0) / PX).astype(int), ((z - Z0) / PZ).astype(int)
    ok = (i >= 0) & (i < W) & (j >= 0) & (j < H)
    out = np.full(x.shape, far, float)
    out[ok] = m[j[ok], i[ok]]
    return out


KL = np.asarray(D["kali"]["line"])


def kali_far(x, z):
    out = np.full(x.shape, 99.0)
    f = x.ravel(), z.ravel()
    near = KL[(KL[:, 0] > f[0].min() - 20) & (KL[:, 0] < f[0].max() + 20) & (KL[:, 1] > f[1].min() - 20) & (KL[:, 1] < f[1].max() + 20)]
    if len(near):
        for s in range(0, len(f[0]), 20000):
            out.ravel()[s : s + 20000] = np.min(np.hypot(f[0][s : s + 20000, None] - near[None, :, 0], f[1][s : s + 20000, None] - near[None, :, 1]), 1)
    return out


bump = np.random.default_rng(5).random((64, 64))


def lumpy(x, z, cell):
    x, z = x / cell, z / cell
    xi, zi = np.floor(x).astype(int), np.floor(z).astype(int)
    fx, fz = x - xi, z - zi
    fx, fz = fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)
    p = lambda a, b: bump[(zi + a) % 64, (xi + b) % 64]
    return (p(0, 0) * (1 - fx) + p(0, 1) * fx) * (1 - fz) + (p(1, 0) * (1 - fx) + p(1, 1) * fx) * fz


ANY, CALM = np.minimum(hard, soft), np.minimum(lots, path_d)
TRACK = np.minimum.reduce([np.abs(road_d[r["id"]] - r["w"] * 0.32) for r in roads if r["surface"] == "tanah"])


def tinggi(x, z):
    e = pick(ANY, x, z, 9.0)
    lot = pick(CALM, x, z, 4.0)
    calm = np.clip(np.minimum(e - 0.6, lot) / 2.5, 0, 1)
    y = calm * ((lumpy(x, z, 6) - 0.45) * 0.16 + (lumpy(x, z, 1.7) - 0.5) * 0.07)
    y = y - 0.02 + 0.03 * (lumpy(x, z, 1.1) - 0.5)
    # hard roads lie on their bed; wheels have worn the dirt ones
    y = np.where(e < 0.3, np.minimum(y, -0.02 - 0.05 * np.clip((0.3 - pick(hard, x, z, 9.0)) / 0.3, 0, 1)), y)
    t = pick(TRACK, x, z, 9.0)
    y = y - 0.05 * np.exp(-((t / 0.22) ** 2))
    k = pick(kali_d, x, z, 99.0) if x.min() > X0 + 1 and x.max() < X1 - 1 else kali_far(x, z) + (lumpy(x, z, 3.1) - 0.5) * 1.3
    s = np.clip((6.7 - k) / 3.9, 0, 1)
    y = y + 0.18 * np.exp(-(((k - 7.4) / 0.9) ** 2)) - 2.4 * s * s * (3 - 2 * s) * (0.94 + 0.12 * lumpy(x, z, 2.3)) + (s > 0) * (lumpy(x, z, 0.8) - 0.5) * 0.16
    p = pick(pond, x, z, 6.0)
    q = np.clip((0.3 - p) / 1.9, 0, 1)
    y = y + 0.14 * np.exp(-(((p - 0.8) / 0.5) ** 2)) - 1.15 * q * q * (3 - 2 * q)
    return y


groups = {}


def petakan(x0, z0, size, step):
    n = int(round(size / step))
    u = np.arange(-1, n + 2) * step
    x, z = np.meshgrid(x0 + u, z0 + u)
    y = tinggi(x, z)
    gxx, gzz = np.gradient(y, step)[1], np.gradient(y, step)[0]
    N = unit(np.stack([-gxx, np.ones_like(y), -gzz], -1))[1:-1, 1:-1].reshape(-1, 3)
    P = np.stack([x, y, z], -1)[1:-1, 1:-1].reshape(-1, 3)
    deep = np.clip(-P[:, 1] / 2.4, 0, 1)
    q = np.arange((n + 1) ** 2).reshape(n + 1, n + 1)
    a, b, c, d = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel(), q[1:, :-1].ravel()
    idx = np.concatenate([np.stack([a, d, c], 1), np.stack([a, c, b], 1)])
    state = np.stack([1 - 0.35 * deep, np.zeros(len(P)), np.zeros(len(P)), np.zeros(len(P))], 1)
    groups[f"tanah_{int(x0)}_{int(z0)}"] = (P, P[:, [0, 2]], N, state, 0, idx)


C = 40
for x0 in range(-440, 440, C):
    for z0 in range(-360, 360, C):
        inside = -240 < x0 + C / 2 < 260 and -140 < z0 + C / 2 < 180
        river = np.min(np.hypot(KL[:, 0] - x0 - C / 2, KL[:, 1] - z0 - C / 2)) < 38
        petakan(x0, z0, C, 0.5 if inside else 0.8 if river else 5.0)
print("ground", round(time.time() - T0), flush=True)

# water of the kali and the ponds
def air(name, P, F, flow):
    P = np.asarray(P, float)
    groups[name] = (P, flow, np.tile([0, 1, 0], (len(P), 1)), np.tile([1, 0, 0, 0], (len(P), 1)), 9, F)


L, d, s = ruas(D["kali"]["line"], 2.0)
for k in range(0, len(L) - 1, 40):
    a, dd, ss = L[k : k + 41], d[k : k + 41], s[k : k + 41]
    u = np.linspace(-5.4, 5.4, 7)
    P = np.stack([a[:, None, 0] - dd[:, None, 1] * u, np.full((len(a), 7), -1.5), a[:, None, 1] + dd[:, None, 0] * u], -1).reshape(-1, 3)
    q = np.arange(len(a) * 7).reshape(len(a), 7)
    A_, B_, C_, D_ = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel(), q[1:, :-1].ravel()
    air(f"kali_{k}", P, np.concatenate([np.stack([A_, B_, C_], 1), np.stack([A_, C_, D_], 1)]), np.stack([np.repeat(ss, 7), np.tile(u, len(a))], 1))
for i, (x, z, w, dd, rot) in enumerate(patch(["kolam"])):
    c, s_ = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    q = [(-w / 2 - 1, -dd / 2 - 1), (w / 2 + 1, -dd / 2 - 1), (w / 2 + 1, dd / 2 + 1), (-w / 2 - 1, dd / 2 + 1)]
    P = np.array([(x + a * c + b * s_, -0.42, z - a * s_ + b * c) for a, b in q])
    air(f"kolam_{i}", P, [(0, 2, 1), (0, 3, 2)], P[:, [0, 2]])

# ---- road surfaces ------------------------------------------------------------------------------------------------------------
KINDR = {"aspal": 4, "beton": 5, "paving": 6}
order = ["desa", "utara", "jembatan", "masjid", "selatan", "timur", "kopdes", "smp"]
BUMP = {"desa": (-118, -64), "masjid": (-54.5,), "utara": ()}  # x of the speed bumps
for r in roads:
    if r["surface"] == "tanah":
        continue
    L, dd, s = ruas(r["line"], 0.5)
    keep = (L[:, 0] > -430) & (L[:, 0] < 430)
    L, dd, s = L[keep], dd[keep], s[keep]
    w, lift = r["w"], 0.012 * (len(order) - order.index(r["id"]))
    m = max(5, int(round(w / 0.4)))
    u = np.linspace(-1, 1, m + 1)
    seed = np.random.default_rng(len(r["id"]) * 7)
    e = lambda f: np.interp(s, np.arange(0, s[-1] + f, f), seed.normal(0, 1, len(np.arange(0, s[-1] + f, f))))
    rag = 0.05 if r["surface"] == "aspal" else 0.015
    eL, eR = (e(1.3) + e(0.5) * 0.7) * rag, (e(1.3) + e(0.5) * 0.7) * rag
    half = w / 2 + np.where(u[None] < 0, eL[:, None], eR[:, None])
    U = u[None] * half
    crown = {"aspal": 0.022, "beton": 0.01, "paving": 0.015}[r["surface"]]
    y = lift - 0.01 + crown * w / 2 * (1 - u[None] ** 2) + e(9)[:, None] * 0.006 + (np.abs(u[None]) > 0.99) * -0.05
    hump = np.zeros(len(s))
    if r["id"] in BUMP:
        for bx_ in BUMP[r["id"]]:
            if r["id"] == "masjid":
                i = np.argmin(np.hypot(L[:, 0] - bx_, L[:, 1] - 8))
            else:
                i = np.argmin(np.abs(L[:, 0] - bx_))
            hump = np.maximum(hump, np.clip(1 - ((s - s[i]) / 0.5) ** 2, 0, 1))
    y = y + hump[:, None] * 0.075
    nx, nz = -dd[:, 1], dd[:, 0]
    P = np.stack([L[:, None, 0] + nx[:, None] * U, y + 0 * U, L[:, None, 1] + nz[:, None] * U], -1)
    N = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
    N = N * np.sign(N[..., 1:2])
    uv = np.stack([np.broadcast_to(s[:, None], U.shape), U], -1)
    st = np.stack([np.ones_like(U), np.full_like(U, order.index(r["id"]) / 10), np.broadcast_to(np.maximum(hump, 0)[:, None], U.shape), np.full_like(U, w / 10)], -1)
    kind = 3 if r["id"] == "desa" else KINDR[r["surface"]]
    k = 80
    for a in range(0, len(L) - 1, k):
        p, n_ = P[a : a + k + 1], N[a : a + k + 1]
        q = np.arange(p.shape[0] * (m + 1)).reshape(p.shape[0], m + 1)
        A_, B_, C_, D_ = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, 1:].ravel(), q[1:, :-1].ravel()
        idx = np.concatenate([np.stack([A_, B_, C_], 1), np.stack([A_, C_, D_], 1)])
        t = p.reshape(-1, 3)[idx[0]]
        if np.cross(t[1] - t[0], t[2] - t[0])[1] < 0:
            idx = idx[:, ::-1]
        groups[f"jalan_{r['id']}_{a}"] = (p.reshape(-1, 3), uv[a : a + k + 1].reshape(-1, 2), n_.reshape(-1, 3), st[a : a + k + 1].reshape(-1, 4), kind, idx)

# ---- rice fields -----------------------------------------------------------------------------------------------------------------
bins = {}
for q in D["sawah"]:
    A_, B_ = np.asarray(q["top"]), np.asarray(q["bottom"])
    fine = lambda l: ruas(l, 1.5)[0] if -260 < l[0][0] < 290 and -220 < l[0][1] < 230 else np.asarray(l)
    A_ = fine(A_)
    B_ = np.stack([np.interp(np.linspace(0, 1, len(A_)), np.linspace(0, 1, len(B_)), B_[:, k]) for k in (0, 1)], 1)
    n = len(A_)
    lvl = 0.02 + 0.05 * q["tone"]
    key = (int(np.floor(A_[0, 0] / 80)), int(np.floor(A_[0, 1] / 80)))
    b = bins.setdefault(key, dict(P=[], N=[], S=[], K=[], F=[], n=0))

    def put(P, N, S, K, F):
        b["P"].append(P), b["N"].append(N), b["S"].append(S), b["K"].append(np.full(len(P), K)), b["F"].append(np.asarray(F) + b["n"])
        b["n"] += len(P)

    P = np.concatenate([np.insert(A_, 1, lvl, 1), np.insert(B_, 1, lvl, 1)])
    F = [t for i in range(n - 1) for t in ((i, i + n, i + n + 1), (i, i + n + 1, i + 1))]
    put(P, np.tile([0, 1, 0], (2 * n, 1)), np.tile([1, q["tone"], 0, 0], (2 * n, 1)), 1, F)
    ring = np.concatenate([A_, ruas([A_[-1], B_[-1]], 1.6)[0][1:-1], B_[::-1], ruas([B_[0], A_[0]], 1.6)[0][1:-1]])
    t = unit(np.roll(ring, -1, 0) - np.roll(ring, 1, 0) + 1e-9)
    o = np.stack([t[:, 1], -t[:, 0]], 1)
    if np.mean(np.einsum("ij,ij->i", o, ring - ring.mean(0))) < 0:
        o = -o
    m = len(ring)
    rows = []
    for off, y in ((-0.06, lvl - 0.03), (0.05, lvl + 0.13), (0.2, lvl + 0.17), (0.38, lvl + 0.15), (0.62, -0.05)):
        w = off + r0.normal(0, 0.025, m)
        rows.append(np.stack([ring[:, 0] + o[:, 0] * w, y + r0.normal(0, 0.014, m), ring[:, 1] + o[:, 1] * w], 1))
    R_ = np.stack(rows)
    N = unit(np.cross(np.roll(R_, -1, 1) - np.roll(R_, 1, 1), np.gradient(R_, axis=0)))
    N = N * np.sign(N[..., 1:2] + 1e-9)
    F = []
    for a in range(4):
        i = np.arange(m)
        j = (i + 1) % m
        F += [np.stack([a * m + i, (a + 1) * m + i, (a + 1) * m + j], 1), np.stack([a * m + i, (a + 1) * m + j, a * m + j], 1)]
    F = np.concatenate(F)
    V = R_.reshape(-1, 3)
    c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])[:, 1]
    F = np.where((c < 0)[:, None], F[:, ::-1], F)
    put(V, N.reshape(-1, 3), np.tile([1, q["tone"], 0, 0], (len(V), 1)), 2, F)
for (i, j), b in bins.items():
    P = np.concatenate(b["P"])
    groups[f"sawah_{i}_{j}"] = (P, P[:, [0, 2]], np.concatenate(b["N"]), np.concatenate(b["S"]), np.concatenate(b["K"]), np.concatenate(b["F"]))
kemas("lahan", groups)

# ---- where grass and weeds stand ------------------------------------------------------------------------------------------------------
step = 0.31
x, z = np.meshgrid(np.arange(-215, 246, step), np.arange(-150, 178, step))
x, z = (x + r0.uniform(-0.16, 0.16, x.shape)).ravel(), (z + r0.uniform(-0.16, 0.16, z.shape)).ravel()
g = lambda m, far: pick(m, x, z, far)
ok = (g(soil, 1) < 0.42 + r0.normal(0, 0.1, len(x))) & (g(drain, -1) > 0.16) & (g(hard, -1) > 0.12) & (g(part_d, -1) > 0.1) & (g(paved, -1) > 0.05) & (g(sand, -1) > 0) & ~(g(rice.astype(float), 1) > 0.5) & (g(pond, -1) > 0.2) & (g(kali_d, 0) > 5.0)
ok &= r0.random(len(x)) < 0.55 + 0.45 * g(S_(0.3, 0.6, n2), 0)
x, z = x[ok], z[ok]
m_ = g(mown, 0)
wild = np.clip(g(np.minimum(lots, np.minimum(hard, path_d)), 0) / 3.0, 0, 1) * (1 - m_)
near_water = (g(kali_d, 99) < 9) | (g(iri_d, 99) < 2.6)
kind = np.where(r0.random(len(x)) < 0.02 + 0.07 * wild + 0.2 * near_water, 1, 0)  # tall grass
kind = np.where((r0.random(len(x)) < 0.035 * wild + 0.008) & (m_ < 0.5), 2 + r0.integers(0, 3, len(x)), kind)  # weeds and flowers
size = np.where(kind == 0, (0.75 + 0.75 * wild * r0.random(len(x)) + 0.35 * r0.random(len(x))) * (1 - 0.6 * m_), 0.7 + 0.6 * r0.random(len(x)))
y = tinggi(x, z)
cell = np.floor((x + 440) / 20).astype(int) * 1000 + np.floor((z + 360) / 20).astype(int)
order_ = np.lexsort((r0.random(len(x)), cell))
data = np.stack([x, y, z, size, r0.random(len(x)) * math.tau, kind], 1)[order_].astype(np.float32)
data.tofile(f"{HERE}/../model/rumput-titik.bin")
print("MODEL grass points", len(data), np.bincount(kind.astype(int)), flush=True)
np.save(f"{HERE}/got.npy", np.array(got, dtype=object), allow_pickle=True)
