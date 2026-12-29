"""Koperasi Desa/Kelurahan Merah Putih (KDKMP), the standard 30 x 20 m building, at real size.
Sizes: docs/kopdes-merah-putih.md (official DED sheets; finished buildings where they differ).
x right along the front (grid 1..9), y up from the ground, z towards the road (grid E..A). Metres.
Run: blender -b --factory-startup -P kopdes.py -- <kopdes.glb> <out.blend>"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import plant
import rumah as R
import solid as S

OUT, BLEND = plant.start()
FILES = os.path.dirname(OUT)
rng = np.random.default_rng(17)

FL = 0.40  # shop floor above the ground
H = lambda level: level + FL  # level as written in the drawings
G = lambda metres: metres - 15.0  # metres from grid 1
GRID = [G(g) for g in (0, 3.5, 7, 10.5, 14, 17.5, 21, 25, 30)]
ROWS = [10.0, 5.0, 0.0, -5.0, -10.0]  # A..E
X0, X1, ZA, ZE = GRID[0], GRID[-1], 10.0, -10.0
TAN = 3.4 / 10
COS, SIN = math.cos(math.atan(TAN)), math.sin(math.atan(TAN))
truss = lambda z: H(8.40) - abs(z) * TAN  # top of the trusses
roof = lambda z: truss(z) + 0.135  # flat of the roof sheets
GABLE, EAVE = 0.98, 1.15
XL, XR, ZF = X0 - GABLE, X1 + GABLE, ZA + EAVE
FASCIA = (H(4.62), H(5.17))
TOP = H(4.0)  # top of the front wall
SIDE = H(2.0)  # plaster of the side and back walls

# places in the palettes of the component (variant = n / 8 for paint, n / 32 for things)
PAINT = {n: i / 8 for i, n in enumerate("white grey inside ceiling cement red".split())}
SHEET = {n: i / 4 for i, n in enumerate("red under zinc".split())}
THING = {n: i / 32 for i, n in enumerate("""white signred signwhite dark alu steel black pvc lamp grey red green blue yellow orange
sack pallet brown cream teal purple copper""".split())}

wall, cor, tile, steel, net = (S.Mesh(n) for n in ("tembok", "beton", "keramik", "besi", "jaring"))
roofing, things, glass, yard, shop = (S.Mesh(n) for n in ("seng", "benda", "kaca", "halaman", "isi"))


# ---- pieces --------------------------------------------------------------------------------------------------------
def slab(mesh, lo, hi, every=0.3, skip="", shift=(0, 0), **kw):
    """Box made of fine sheets, so shade and dirt can change over a wall. skip: faces left out (x X y Y z Z)."""
    for k, ax in enumerate("xyz"):
        a, b = {"x": (2, 1), "z": (0, 1), "y": (0, 2)}[ax]
        for out, at in ((-1, lo[k]), (1, hi[k])):
            if (ax if out < 0 else ax.upper()) in skip:
                continue
            mesh.add(R.sheet(ax, at, out, (lo[a], hi[a]), (lo[b], hi[b]), every=every, shift=shift), sheet=True, **kw)


CUBE = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


def bx(lo, hi):
    V = np.array([(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])], float)
    return V, CUBE, S.unwrap(V, CUBE)


def bar(a, b, w, h, up=(0, 1, 0)):
    """Straight square tube, w wide and h high (towards `up`)."""
    d = np.asarray(b, float) - np.asarray(a, float)
    if abs(S.unit(d) @ np.asarray(up, float)) > 0.95:
        up = (0, 0, 1)
    x, y = w / 2, h / 2
    return S.sweep([(-x, -y), (x, -y), (x, y), (-x, y)], [a, b], up)


WAVE = [(0.0, 0.0), (0.068, 0.0), (0.084, 0.026), (0.116, 0.026), (0.132, 0.0)]  # one rib of spandek, 200 mm wide


def spandek(mesh, at, across, along, out, width, t0, t1, rows=6, colours=(0, 0), dent=0.0, t=0.0012, deep=1.0, **kw):
    """Ribbed sheet: ribs run along `along`, from t0(s) to t1(s). Closed, with its two sides in their own colour."""
    at, across, along, out = (np.asarray(v, float) for v in (at, across, along, out))
    s, h = [], []
    k = 0
    while k * 0.2 < width - 1e-6:
        for a, b in WAVE:
            if k * 0.2 + a < width - 0.004:
                s.append(k * 0.2 + a), h.append(b * deep)
        k += 1
    s.append(width), h.append(0.0)
    s, h = np.array(s), np.array(h)
    f0, f1 = (f if callable(f) else (lambda q, f=f: np.full_like(q, f)) for f in (t0, t1))
    lo, hi = f0(s), f1(s)
    k = np.linspace(0, 1, rows + 1)[:, None]
    T = lo + (hi - lo) * k
    P = at + across * s[None, :, None] + along * T[..., None] + out * h[None, :, None]
    if dent:
        flat = P.reshape(-1, 3)
        P = P + out * (plant.lumps(flat + rng.random(3) * 40, 1.7, 1.7, 1.7) * dent).reshape(P.shape[:2])[..., None]
    n, m = len(s), rows + 1
    idx = np.arange(m * n).reshape(m, n)
    quads = [(idx[i, j], idx[i, j + 1], idx[i + 1, j + 1], idx[i + 1, j]) for i in range(m - 1) for j in range(n - 1)]
    q = quads[0]
    F0 = P.reshape(-1, 3)
    if np.cross(F0[q[1]] - F0[q[0]], F0[q[3]] - F0[q[0]]) @ out < 0:
        quads = [f[::-1] for f in quads]
    shift = rng.random(2)
    uv = lambda f: [(T.ravel()[i] + shift[0], s[i % n] + shift[1]) for i in f]
    back = F0 - out * t
    mesh.add((F0, quads, [uv(f) for f in quads]), variant=colours[0], sheet=True, **kw)
    turned = [f[::-1] for f in quads]
    mesh.add((back, turned, [uv(f) for f in turned]), variant=colours[1], sheet=True, **kw)
    rim = [*idx[0], *idx[1:, -1], *idx[-1, -2::-1], *idx[-2:0:-1, 0]]
    V = np.concatenate([F0[rim], back[rim]])
    c = len(rim)
    mid = F0.mean(0)
    F = []
    for i in range(c):
        j = (i + 1) % c
        f = (i, j, j + c, i + c)
        nrm = np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]])
        F.append(f if nrm @ (V[i] - mid) > 0 else f[::-1])
    mesh.add((V, F, S.unwrap(V, F)), variant=colours[1], sheet=True, **kw)


def text(body, size, deep, font="/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", spacing=1.0, fat=0.0):
    """Solid letters standing on y = 0 from x = 0, front at z = deep. Returns (piece, width)."""
    cu = bpy.data.curves.new("huruf", "FONT")
    cu.body, cu.size, cu.extrude, cu.resolution_u, cu.space_character, cu.offset = body, size, deep / 2, 4, spacing, fat
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    ob = bpy.data.objects.new("huruf", cu)
    bpy.context.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    V = np.array([v.co for v in me.vertices]) + [0, 0, deep / 2]
    F = [tuple(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    wide = V[:, 0].max()
    return (V, F, S.unwrap(V, F)), wide


def rounded(points, r, steps=5):
    """Closed outline with its corners rounded; r may be one number or one per corner."""
    P = [np.array(p, float) for p in points]
    out = []
    for i, b in enumerate(P):
        a, c = P[i - 1], P[(i + 1) % len(P)]
        q = min(r[i] if hasattr(r, "__len__") else r, np.linalg.norm(b - a) * 0.48, np.linalg.norm(c - b) * 0.48)
        if q < 1e-6:
            out.append(b)
            continue
        p0, p1 = b + S.unit(a - b) * q, b + S.unit(c - b) * q
        out += [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1 for t in np.linspace(0, 1, steps)]
    return out


# ---- walls ---------------------------------------------------------------------------------------------------------
W, IN, GREY, CEM, CEIL = PAINT["white"], PAINT["inside"], PAINT["grey"], PAINT["cement"], PAINT["ceiling"]
FACE, COL = ZA + 0.07, ZA + 0.15  # front of the wall and of its columns
K = dict(ink=0.014, every=0.25)
for i in range(6):  # shop bays: sill, lintel and the wall above the canopy
    a, b = GRID[i] + 0.15, GRID[i + 1] - 0.15
    slab(wall, (a, 0, ZA - 0.10), (b, H(0.0), FACE), variant=W, dirt=0.25, **K)
    slab(wall, (a, H(2.50), ZA - 0.10), (b, TOP, FACE), variant=W, dirt=0.1, **K)
for i in range(7):  # columns stand a little proud of the wall and a little above it
    x = GRID[i]
    slab(wall, (x - (0.14 if i else 0.16), 0, ZA - 0.15), (x + 0.15, TOP + 0.07, COL), variant=W, dirt=0.15, **K)
slab(wall, (GRID[6] + 0.15, 0, ZA - 0.10), (GRID[7] - 0.2, TOP + 0.02, FACE + 0.02), variant=GREY, dirt=0.12, **K)  # sign wall
slab(wall, (GRID[7] - 0.2, 0, ZA - 0.2), (GRID[7] + 0.2, TOP + 0.05, COL), variant=W, dirt=0.15, **K)
slab(wall, (X1 - 0.18, 0, ZA - 0.2), (X1 + 0.15, TOP + 0.05, COL), variant=W, dirt=0.15, **K)
slab(wall, (GRID[7] + 0.2, H(3.62), ZA - 0.15), (X1 - 0.18, TOP + 0.03, COL - 0.012), variant=W, dirt=0.05, **K)  # beam of the loading bay
slab(wall, (GRID[7] + 0.1, H(3.76), ROWS[1] + 0.08), (X1 - 0.1, H(3.80), ZA - 0.15), variant=CEIL, skip="xXzZ", **K)

for sx, x in ((-1, X0), (1, X1)):  # side walls with their columns; the inside is the warehouse
    lo, hi = sorted((x - sx * 0.08, x + sx * 0.07))
    slab(wall, (lo, 0, ZE), (hi, SIDE, ZA - 0.15), variant=W, dirt=0.35, **K)
    for z in ROWS[1:4]:
        lo, hi = sorted((x - sx * 0.14, x + sx * 0.10))
        slab(wall, (lo, 0, z - 0.14), (hi, SIDE + 0.02, z + 0.14), variant=W, dirt=0.35, **K)
slab(wall, (X1 - 0.09, 0.1, ROWS[1] + 0.075), (X1 + 0.02, H(3.80), ZA - 0.15), variant=W, dirt=0.05, skip="X", **{**K, "ink": 0})  # bay, inside face
slab(wall, (X0 + 0.08, 0, ZE - 0.07), (X1 - 0.08, SIDE, ZE + 0.08), variant=W, dirt=0.35, **K)
for x in GRID:
    slab(wall, (x - 0.15, 0, ZE - 0.11), (x + 0.15, SIDE + 0.02, ZE + 0.14), variant=W, dirt=0.35, **K)

# inside walls (plan sheet 1)
T = 0.065
I = dict(variant=IN, dirt=0.08, ink=0.01, every=0.35)
RT, SHOPZ = H(2.95), 4.0
slab(wall, (GRID[1] - T, FL, ROWS[2]), (GRID[1] + T, RT, ZA - 0.1), **I)
slab(wall, (GRID[1] + T, FL, SHOPZ - T), (GRID[6] - T, RT, SHOPZ + T), **I)
slab(wall, (GRID[6] - T, FL, SHOPZ - T), (GRID[6] + T, RT, ZA - 0.1), **I)
for z in (ROWS[1], ROWS[2]):
    slab(wall, (X0 + 0.08, FL, z - T), (GRID[1] - T, RT, z + T), **I)
slab(wall, (GRID[6] + T, FL, ROWS[1] - T), (GRID[7] - 0.1, RT, ROWS[1] + T), **I)
for a, b in (((X0 + 0.08, ZE + 0.08), (X0 + 2.4, ZE + 0.0801)), ((X0 + 0.08, -7.9), (X0 + 2.4, -7.77)), ((X0 + 1.2, -9.92), (X0 + 1.33, -7.9)), ((X0 + 2.4, -9.92), (X0 + 2.53, -7.77))):  # toilets
    slab(wall, (a[0], FL - 0.1, a[1]), (b[0], H(2.6), b[1]), **I)
slab(wall, (X0 + 0.08, H(2.6), -9.92), (X0 + 2.6, H(2.7), -7.7), **I)
CE = dict(variant=CEIL, ink=0.006, every=0.5)
for a, b, z0 in ((X0 + 0.08, GRID[1] - T, ROWS[2] + T), (GRID[1] + T, GRID[6] - T, SHOPZ + T), (GRID[6] + T, GRID[7] - 0.1, ROWS[1] + T)):
    slab(wall, (a, H(2.55), z0), (b, H(2.60), ZA - 0.1), **CE)
# red line along the shop walls
for lo, hi in (((GRID[1] + T, H(1.25), SHOPZ + T), (GRID[6] - T, H(1.45), SHOPZ + T + 0.004)), ((GRID[1] + T, H(1.25), SHOPZ + T), (GRID[1] + T + 0.004, H(1.45), ZA - 0.2)), ((GRID[6] - T - 0.004, H(1.25), SHOPZ + T), (GRID[6] - T, H(1.45), ZA - 0.2))):
    slab(wall, lo, hi, every=1.5, variant=PAINT["red"], ink=0)

# loading bay: wall with window and door on the left, gate wall at the back
bx0, bx1 = GRID[7] - 0.1, GRID[7] + 0.1
WZ, WY, DZ = (6.75, 9.15), (H(0.95), H(2.30)), (5.45, 6.40)
B = dict(variant=W, dirt=0.12, **K)
slab(wall, (bx0, 0, WZ[1]), (bx1, H(3.8), ZA - 0.2), **B)
slab(wall, (bx0, 0, WZ[0]), (bx1, WY[0], WZ[1]), **B)
slab(wall, (bx0, WY[1], DZ[0]), (bx1, H(3.8), WZ[1]), **B)
slab(wall, (bx0, 0, DZ[1]), (bx1, WY[1], WZ[0]), **B)
slab(wall, (bx0, 0, ROWS[1] - 0.075), (bx1, H(3.8), DZ[0]), **B)
GX, GY = (G(25.78), G(29.78)), (H(-0.10), H(3.60))
slab(wall, (bx1, 0, ROWS[1] - 0.075), (GX[0], H(3.8), ROWS[1] + 0.075), **B)
slab(wall, (GX[1], 0, ROWS[1] - 0.075), (X1 - 0.08, H(3.8), ROWS[1] + 0.075), **B)
slab(wall, (GX[0], GY[1], ROWS[1] - 0.075), (GX[1], H(3.8), ROWS[1] + 0.075), **B)
for x0_, x1_ in ((GRID[6], X1),):  # wall of the bay seen from the warehouse
    slab(wall, (x0_ - T, H(2.95), ROWS[1] - 0.074), (GRID[7] - 0.1, H(3.8), ROWS[1] + T), **I)

# ---- floors, steps, plinth ------------------------------------------------------------------------------------------
C = dict(every=0.3, ink=0.012)
slab(cor, (X0 - 0.5, 0, ZA + 0.15), (GRID[6] + 0.15, H(-0.05), ZA + 1.05), variant=0, dirt=0.3, **C)  # terrace
slab(cor, (X0 - 0.5, 0, ZA + 1.05), (GRID[6] + 0.15, H(-0.22), ZA + 1.38), variant=0, dirt=0.4, **C)
slab(cor, (X0 - 0.42, 0, ZE - 0.45), (X0 - 0.07, 0.2, ZA + 0.15), variant=0, dirt=0.5, **C)  # foundation ledge
slab(cor, (X1 + 0.07, 0, ZE - 0.45), (X1 + 0.42, 0.2, ZA + 0.15), variant=0, dirt=0.5, **C)
slab(cor, (X0 - 0.42, 0, ZE - 0.45), (X1 + 0.42, 0.2, ZE - 0.07), variant=0, dirt=0.5, **C)
slab(cor, (GRID[6] + 0.15, 0, FACE + 0.02), (GRID[7] - 0.2, 0.16, FACE + 0.32), variant=0, dirt=0.35, **C)
cor.add(R.sheet("y", H(-0.10), 1, (X0 + 0.08, X1 - 0.08), (ZE + 0.08, ROWS[1]), every=0.5), sheet=True, variant=0.5, dirt=0.15, ink=0)  # warehouse
cor.add(R.sheet("y", H(-0.099), 1, (GRID[1], GRID[6]), (SHOPZ, ROWS[1] + 0.2), every=0.5), sheet=True, variant=0.5, ink=0)
fall = lambda x, z: H(-0.10) - 0.2 * np.clip((z - ROWS[1]) / (COL - ROWS[1]), 0, 1)
cor.add(R.sheet("y", fall, 1, (bx1, X1 - 0.08), (ROWS[1], COL), every=0.3), sheet=True, variant=0.5, dirt=0.2, ink=0)  # ramp in the bay
slab(cor, (GRID[7] + 0.2, 0, COL - 0.02), (X1 - 0.18, 0.1, COL), skip="yY", variant=0.5, ink=0.01, every=0.3)
GAP = 0.004
for a, b, z0 in ((X0 + 0.08, GRID[1] - T, ROWS[2] + T), (GRID[1] + T, GRID[6] - T, SHOPZ + T), (GRID[6] + T, GRID[7] - 0.1, ROWS[1] + T)):
    tile.add(R.sheet("y", FL, 1, (a, b), (z0, ZA - 0.1), every=0.4), sheet=True, ink=0)

# ---- steel: trusses, lattice beams, purlins, brackets ----------------------------------------------------------------
INK = dict(ink=0.006, dirt=0.05)
DEEP = 0.86  # truss depth, upright
P0 = [0.02, *[1.16 * i for i in range(1, 9)], 10.0]
for gi, x in enumerate(GRID):
    top = lambda z: truss(z) - 0.02
    low = lambda z: truss(z) - DEEP
    for s in (-1, 1):
        steel.add(bar((x, top(0), 0), (x, top(10.9), s * 10.9), 0.05, 0.05), **INK)
        steel.add(bar((x, low(0.35), s * 0.35), (x, low(10), s * 10), 0.05, 0.05), **INK)
        for a, b in zip(P0, P0[1:]):
            steel.add(bar((x, low(max(b, 0.35)), s * b), (x, top(b), s * b), 0.04, 0.04, (0, 0, 1)), **INK)
            steel.add(bar((x, low(max(a, 0.35)), s * a), (x, top(b), s * b), 0.04, 0.04), **INK)
        # column head 2C 200 and the strut that carries the eave
        steel.add(bx((x - 0.075, (TOP if s > 0 else SIDE), s * 10 - 0.1), (x + 0.075, H(5.0), s * 10 + 0.1)), **INK)
        steel.add(bar((x, H(4.12), s * 10.1), (x, H(4.72), s * 11.02), 0.04, 0.04), **INK)
        steel.add(bar((x, H(4.72), s * 10.1), (x, H(4.72), s * 11.1), 0.04, 0.04), **INK)
        steel.add(bar((x, H(4.72), s * 11.1), (x, H(5.10), s * 11.1), 0.04, 0.04, (0, 0, 1)), **INK)
    steel.add(bar((x, low(0.35), -0.35), (x, low(0.35), 0.35), 0.05, 0.05), **INK)
    steel.add(bar((x, low(0.35), 0), (x, top(0), 0), 0.05, 0.05, (0, 0, 1)), **INK)
for z in (ZA, ZE, 0.0):  # lattice beams along the grid lines
    up, dn = (H(4.95), H(4.08)) if z else (truss(0) - 0.08, truss(0) - 0.80)
    for y in (up, dn):
        steel.add(bar((X0, y, z), (X1, y, z), 0.085, 0.045), **INK)
    for a, b in zip(GRID, GRID[1:]):
        n = 2 * round((b - a) / 0.62)
        q = np.linspace(a + 0.08, b - 0.08, n + 1)
        for i in range(n):
            steel.add(S.tube([(q[i], dn if i % 2 else up, z), (q[i + 1], up if i % 2 else dn, z)], 0.011, 5, up=(0, 0, 1)), **INK)
CEE = [(-0.025, -0.05), (0.025, -0.05), (0.025, -0.03), (0.021, -0.03), (0.021, -0.046), (-0.021, -0.046), (-0.021, 0.046), (0.021, 0.046), (0.021, 0.03), (0.025, 0.03), (0.025, 0.05), (-0.025, 0.05)]
for s in (-1, 1):  # purlins C 100 run out to the gable trim, 1.20 apart down the slope
    n = np.array([0, COS, s * SIN])
    for d in [0.16, *[0.16 + 1.2 * i for i in range(1, 9)], 10.75, 11.28]:
        z = d * COS
        c = np.array([0, truss(z), s * z]) + n * 0.052
        path = [c + [x, 0, 0] for x in np.linspace(XL + 0.03, XR - 0.03, 17)]
        steel.add(S.sweep(CEE, path, n), **INK)
for sx, x in ((-1, X0), (1, X1)):  # gable posts and rails behind the cladding
    for z in (-7.5, -5, -2.5, 0, 2.5, 5, 7.5):
        steel.add(bx((x - 0.05, SIDE if not (sx > 0 and z > 5) else H(3.8), z - 0.06), (x + 0.05, truss(z) - 0.03, z + 0.06)), **INK)
    for y in (H(2.12), H(3.4), H(4.7), H(6.0), H(7.2)):
        far = min(9.9, (truss(0) - y) / TAN - 0.15)
        for a, b in ((-far, ROWS[1] if sx > 0 and y < H(3.8) else far),):
            steel.add(bar((x, y, a), (x, y, b), 0.05, 0.09), **INK)
for y in (H(2.12), H(3.4)):
    steel.add(bar((X0, y, ZE), (X1, y, ZE), 0.05, 0.09), **INK)
for z in (ZA - 0.055,):  # wire mesh in the open band
    net.add(R.sheet("z", z, 1, (X0 + 0.02, X1 - 0.02), (TOP + 0.02, H(5.02)), every=0.5), sheet=True, ink=0)
    net.add(R.sheet("z", z - 0.002, -1, (X0 + 0.02, X1 - 0.02), (TOP + 0.02, H(5.02)), every=0.5), sheet=True, ink=0)

# canopy over the shop: hollow frame, red sheets, ribbed zinc trim
CZ, CY0, CY1 = ZA + 1.86, H(2.88), H(3.42)  # outer edge; sheet height there and at the wall
cslope = (CY1 - CY0) / (CZ - FACE)
cy = lambda z: CY1 - (z - FACE) * cslope
CX0, CX1 = X0 - 0.42, GRID[6] + 0.13
for x in [*GRID[:6], GRID[6] - 0.05]:
    steel.add(bar((x, H(2.74), COL), (x, H(2.74), CZ - 0.03), 0.04, 0.06), **INK)
    steel.add(bar((x, cy(COL) - 0.07, COL), (x, cy(CZ) - 0.07, CZ - 0.03), 0.04, 0.05), **INK)
    steel.add(bar((x, H(2.74), COL + 0.02), (x, cy(COL) - 0.07, COL + 0.02), 0.04, 0.04, (0, 0, 1)), **INK)
    steel.add(bar((x, H(2.76), COL + 0.05), (x, cy(ZA + 1.0) - 0.08, ZA + 1.0), 0.03, 0.03), **INK)
for z in (FACE + 0.06, ZA + 0.7, ZA + 1.28, CZ - 0.04):
    steel.add(bar((CX0 + 0.02, cy(z) - 0.03, z), (CX1 - 0.02, cy(z) - 0.03, z), 0.05, 0.045), **INK)

# ---- roof ------------------------------------------------------------------------------------------------------------
RED, UNDER, ZINC = SHEET["red"], SHEET["under"], SHEET["zinc"]
LAST = 64.0  # sheets 0..63 come first, then the ridge, then the trim (`part` = order)
n_sheet = 32
wide = (XR - XL) / n_sheet
for s in (1, -1):
    down, n = np.array([0, -SIN, s * COS]), np.array([0, COS, s * SIN])
    for i in range(n_sheet):
        x = XL + i * wide
        lift = 0.0014 * (i % 2)
        spandek(roofing, (x, roof(0) + lift, 0), (1, 0, 0), down, n, wide + (0.0 if i == n_sheet - 1 else 0.034), 0.07, (ZA + 0.80) / COS + rng.normal(0, 0.006), rows=9, colours=(RED, UNDER), dent=0.0035, part=float(i + (n_sheet if s < 0 else 0)), dirt=0.1, ink=0)
for i in range(16):  # ridge cap in 2 m lengths, each lapping the last
    a, b = XL + i * 2 * wide - 0.02, XL + (i + 1) * 2 * wide + 0.03
    d, y = 0.24, roof(0) + 0.036 + 0.0016 * (i % 2)
    prof = [(-d, -d * TAN - 0.012), (-d + 0.012, -d * TAN + 0.002), (-0.03, -0.004), (0, 0.004), (0.03, -0.004), (d - 0.012, -d * TAN + 0.002), (d, -d * TAN - 0.012)]
    prof = prof + [(p, q - 0.0022) for p, q in prof[::-1]]
    roofing.add(S.sweep([(-p, q) for p, q in prof][::-1], [(a, y, 0), ((a + b) / 2, y, 0), (b, y, 0)]), variant=RED, part=LAST, dirt=0.1, ink=0.007)


V_ = [(0.2, -0.2 * TAN), (0, 0), (-0.2, -0.2 * TAN), (-0.2, -0.2 * TAN - 0.003), (0, -0.003), (0.2, -0.2 * TAN - 0.003)]  # closes the ridge from below
roofing.add(S.sweep(V_, [(x, roof(0) - 0.004, 0) for x in np.linspace(XL + 0.03, XR - 0.03, 9)]), variant=UNDER, part=LAST, ink=0)


def trim(at, across, out, width, lo, hi, **kw):
    """Row of ribbed zinc sheets, 2 m each, hammered into place on site, so a little dented."""
    n = max(1, round(width / 2.0))
    w = width / n
    for i in range(n):
        off = i * w
        spandek(roofing, np.asarray(at, float) + np.asarray(across, float) * off + np.asarray(out, float) * 0.0015 * (i % 2), across, (0, 1, 0), out, w + (0.02 if i < n - 1 else 0), (lambda s, off=off: lo(s + off)) if callable(lo) else lo, (lambda s, off=off: hi(s + off)) if callable(hi) else hi, colours=(ZINC, UNDER), **{**dict(rows=3, dent=0.006, part=LAST + 1, dirt=0.2, ink=0, deep=0.8, t=0.004), **kw})


for s in (1, -1):
    trim((XL, 0, s * ZF), (1, 0, 0), (0, 0, s), XR - XL, *FASCIA)
    # box gutter behind the trim
    U = [(-0.19, 0.14), (-0.19, -0.14), (0.19, -0.14), (0.19, 0.14), (0.187, 0.14), (0.187, -0.137), (-0.187, -0.137), (-0.187, 0.14)]
    roofing.add(S.sweep(U, [(x, H(4.86), s * (ZF - 0.21)) for x in np.linspace(XL + 0.02, XR - 0.02, 9)]), variant=ZINC, part=LAST + 1, dirt=0.3, ink=0.006)
FLATZ = ZA + 0.02  # from here to the corner the gable trim runs level, past the gutter
for sx, x in ((-1, XL), (1, XR)):
    for s in (1, -1):
        edge = lambda d: roof(0) + 0.075 - d * TAN
        hi = lambda d: np.maximum(edge(d), FASCIA[1])
        lo = lambda d: np.maximum(edge(d) - 0.55, FASCIA[0])
        trim((x, 0, 0), (0, 0, s), (sx, 0, 0), ZF, lo, hi)
for sx, x in ((-1, X0 - 0.075), (1, X1 + 0.075)):  # side cladding, 1 m sheets up to the rake
    for i in range(20):
        z = ZE - 0.02 + i * 1.002
        spandek(roofing, (x + sx * 0.0015 * (i % 2), 0, z), (0, 0, 1), (0, 1, 0), (sx, 0, 0), 1.03 if i < 19 else 1.0, SIDE - 0.10 + rng.normal(0, 0.004), lambda s, z=z: roof(0) - 0.03 - np.abs(z + s) * TAN, rows=7, colours=(ZINC, UNDER), dent=0.006, part=-1 - rng.random(), dirt=0.12, ink=0)
    for z in (ZE - 0.05, ZA + 0.03):  # corner flashing
        roofing.add(bx((x - 0.03 + sx * 0.012, SIDE - 0.1, z - 0.035), (x + 0.03 + sx * 0.012, roof(z) - 0.06, z + 0.035)), variant=ZINC, part=-1.5, dirt=0.15, ink=0.007)
for i in range(30):
    spandek(roofing, (X0 - 0.05 + i * 1.0033, 0, ZE - 0.115 - 0.0015 * (i % 2)), (1, 0, 0), (0, 1, 0), (0, 0, -1), 1.03 if i < 29 else 1.0, SIDE - 0.10 + rng.normal(0, 0.004), H(5.02), rows=5, colours=(ZINC, UNDER), dent=0.005, part=-1 - rng.random(), dirt=0.12, ink=0)
# canopy sheets and trim
cd = S.unit(np.array([0, -cslope, 1.0]))
cn = np.array([0, cd[2], -cd[1]])
run = (CZ - FACE - 0.01) / cd[2]
nc = 22
for i in range(nc):
    w = (CX1 - CX0) / nc
    spandek(roofing, (CX0 + i * w, CY1 + 0.0014 * (i % 2), FACE + 0.005), (1, 0, 0), cd, cn, w + (0.03 if i < nc - 1 else 0), 0.0, run + 0.05 + rng.normal(0, 0.004), rows=5, colours=(RED, UNDER), dent=0.002, part=-1 - rng.random(), dirt=0.12, ink=0)
trim((CX0, 0, CZ), (1, 0, 0), (0, 0, 1), CX1 - CX0, H(2.68), CY0 - 0.01, part=-1.4, dent=0.004)
for sx, x in ((-1, CX0), (1, CX1)):
    trim((x, 0, FACE + 0.01), (0, 0, 1), (sx, 0, 0), CZ - FACE - 0.01, H(2.68), lambda d: CY1 - 0.01 - d * cslope, part=-1.4, dent=0.003, rows=4)

# ---- shop fronts (DED sheets 12 and 13) --------------------------------------------------------------------------------
Q = {k: THING[k] for k in THING}
ALU = dict(variant=Q["alu"], ink=0.004, dirt=0.05)
GZ = ZA - 0.06


def frame(x0, x1, y0, y1, w=0.05, d=0.10, z=GZ, **kw):
    for lo, hi in (((x0, y0), (x0 + w, y1)), ((x1 - w, y0), (x1, y1)), ((x0 + w, y1 - w), (x1 - w, y1)), ((x0 + w, y0), (x1 - w, y0 + w))):
        things.add(bx((*lo, z - d / 2), (*hi, z + d / 2)), **{**ALU, **kw})


def pane(x0, x1, y0, y1, z=GZ):
    glass.add(S.box((x0, y0, z - 0.004), (x1, y1, z + 0.004), 0, 1, (3, 4, 1)), ink=0)


def stripe(x0, x1, z=GZ + 0.006):  # red and white sticker across the glass
    things.add(bx((x0, H(1.13), z), (x1, H(1.27), z + 0.002)), variant=Q["signred"], ink=0)
    things.add(bx((x0, H(0.97), z), (x1, H(1.13), z + 0.002)), variant=Q["signwhite"], ink=0)


for i in range(6):
    a, b = GRID[i] + 0.15, GRID[i + 1] - 0.15
    y0, y1, tr = H(0.0), H(2.5), H(2.12)
    frame(a, b, y0, y1)
    things.add(bx((a + 0.05, tr, GZ - 0.05), (b - 0.05, tr + 0.05, GZ + 0.05)), **ALU)
    c = (a + b) / 2
    if i in (0, 5):  # PJ-1: two fixed sides and a pair of doors
        for x in (c - 0.85, c + 0.80):
            things.add(bx((x, y0, GZ - 0.05), (x + 0.05, y1 - 0.05, GZ + 0.05)), **ALU)
        things.add(bx((c - 0.025, tr + 0.05, GZ - 0.05), (c + 0.025, y1 - 0.05, GZ + 0.05)), **ALU)
        for x0, x1 in ((a + 0.05, c - 0.85), (c + 0.85, b - 0.05)):
            pane(x0, x1, y0 + 0.05, tr)
            pane(x0, x1, tr + 0.05, y1 - 0.05)
            stripe(x0, x1)
        for s, x0, x1 in ((-1, c - 0.80, c - 0.003), (1, c + 0.003, c + 0.80)):
            pane(x0, x1, tr + 0.05, y1 - 0.05)
            frame(x0, x1, y0 + 0.012, tr - 0.004, 0.085, 0.04)
            pane(x0 + 0.085, x1 - 0.085, y0 + 0.09, tr - 0.09)
            stripe(x0 + 0.085, x1 - 0.085)
            hx = c + s * 0.045
            things.add(S.tube(S.bend([(hx, H(0.9), GZ + 0.02), (hx, H(0.9), GZ + 0.075), (hx, H(1.35), GZ + 0.075), (hx, H(1.35), GZ + 0.02)], 0.025), 0.011, 8), variant=Q["steel"], ink=0.003)
    else:  # J1: one mullion and a transom
        things.add(bx((c - 0.025, y0 + 0.05, GZ - 0.05), (c + 0.025, tr, GZ + 0.05)), **ALU)
        for x in np.linspace(a, b, 5)[1:-1]:
            things.add(bx((x - 0.018, tr + 0.05, GZ - 0.04), (x + 0.018, y1 - 0.05, GZ + 0.04)), **ALU)
        for x0, x1 in ((a + 0.05, c - 0.025), (c + 0.025, b - 0.05)):
            pane(x0, x1, y0 + 0.05, tr)
            pane(x0, x1, tr + 0.05, y1 - 0.05)
            stripe(x0, x1)
    # folding door: head track with its cover, floor track, jamb angles
    DR = dict(variant=Q["red"], dirt=0.15, ink=0.004)
    things.add(bx((a, H(2.44), ZA + 0.02), (b, H(2.52), ZA + 0.095)), **DR)
    things.add(bx((a, H(0.0), ZA + 0.045), (b, H(0.014), ZA + 0.07)), variant=Q["black"], dirt=0.3, ink=0.003)
    for x0, x1 in ((a, a + 0.022), (b - 0.022, b)):
        things.add(bx((x0, H(0.0), ZA + 0.02), (x1, H(2.44), ZA + 0.09)), **DR)
# gate tracks
things.add(bx((GX[0], GY[1] - 0.09, ROWS[1] + 0.075), (GX[1], GY[1] + 0.03, ROWS[1] + 0.19)), variant=Q["red"], dirt=0.15, ink=0.005)
things.add(bx((GX[0], GY[0], ROWS[1] + 0.11), (GX[1], GY[0] + 0.014, ROWS[1] + 0.14)), variant=Q["black"], dirt=0.3, ink=0.003)
for x0, x1 in ((GX[0], GX[0] + 0.03), (GX[1] - 0.03, GX[1])):
    things.add(bx((x0, GY[0], ROWS[1] + 0.075), (x1, GY[1] - 0.09, ROWS[1] + 0.18)), variant=Q["red"], dirt=0.15, ink=0.005)

# window with bars and the steel door in the loading bay
bxf = GRID[7] + 0.1
BL = dict(variant=Q["black"], ink=0.004, dirt=0.05)
for z in (WZ[0], (WZ[0] + WZ[1]) / 2 - 0.025, WZ[1] - 0.05):
    things.add(bx((bxf - 0.07, WY[0], z), (bxf + 0.012, WY[1], z + 0.05)), **BL)
for y in (WY[0], WY[1] - 0.05):
    things.add(bx((bxf - 0.07, y, WZ[0]), (bxf + 0.012, y + 0.05, WZ[1])), **BL)
for z in np.arange(WZ[0] + 0.14, WZ[1] - 0.06, 0.13):
    things.add(S.tube([(bxf + 0.005, WY[0] + 0.03, z), (bxf + 0.005, WY[1] - 0.03, z)], 0.006, 5), **{**BL, "ink": 0.002})
for y in np.arange(WY[0] + 0.2, WY[1] - 0.06, 0.18):
    things.add(S.tube([(bxf + 0.012, y, WZ[0] + 0.03), (bxf + 0.012, y, WZ[1] - 0.03)], 0.006, 5, up=(0, 1, 0)), **{**BL, "ink": 0.002})
glass.add(S.box((bxf - 0.055, WY[0], WZ[0]), (bxf - 0.047, WY[1], WZ[1]), 0, 1, (1, 3, 5)), ink=0)
things.add(bx((bxf - 0.06, H(-0.12), DZ[0]), (bxf + 0.01, WY[1], DZ[0] + 0.05)), **BL)
things.add(bx((bxf - 0.06, H(-0.12), DZ[1] - 0.05), (bxf + 0.01, WY[1], DZ[1])), **BL)
things.add(bx((bxf - 0.06, WY[1] - 0.05, DZ[0]), (bxf + 0.01, WY[1], DZ[1])), **BL)
things.add(S.box((bxf - 0.05, H(-0.13), DZ[0] + 0.05), (bxf - 0.012, WY[1] - 0.05, DZ[1] - 0.05), 0.002, 1, (1, 6, 3)), variant=Q["dark"], dirt=0.12, ink=0.004)
things.add(S.tube(S.bend([(bxf - 0.012, H(0.95), DZ[1] - 0.13), (bxf + 0.045, H(0.95), DZ[1] - 0.13), (bxf + 0.045, H(0.95), DZ[1] - 0.26)], 0.012), 0.009, 7), variant=Q["steel"], ink=0.003)

# ---- rain pipes, lightning rods, lamps (the air conditioners are the asset ac-outdoor, set by the component) -----------------------------------------------------------------
PV = dict(variant=Q["pvc"], dirt=0.12, ink=0.006)
for x, foot in ((X0 + 0.24, cy(COL + 0.06) + 0.06), (GRID[3] - 0.24, cy(COL + 0.06) + 0.06), (GRID[6] - 0.02, cy(COL + 0.06) + 0.06), (X1 + 0.02, 0.12)):
    z = COL + 0.055
    path = S.bend([(x, H(4.74), ZF - 0.22), (x, H(4.6), ZF - 0.22), (x, H(4.16), z), (x, foot, z)] + ([(x, foot - 0.02, z + 0.1)] if foot < 1 else [(x, foot - 0.05, z + 0.12)]), 0.05, 5, every=0.6)
    things.add(S.tube(path, 0.0445, 14, caps=True), **PV)
    for y in ([H(4.1), foot + 0.16] + ([1.4, 2.7] if foot < 1 else [])):  # sockets and clips
        things.add(S.tube([(x, y - 0.045, z), (x, y + 0.045, z)], 0.0505, 14), **PV)
        things.add(bx((x - 0.06, y - 0.075, z - 0.055), (x + 0.06, y - 0.055, z + 0.05)), variant=Q["steel"], dirt=0.2, ink=0.003)
for x in (G(5.2), G(15.0), G(24.8)):
    things.add(S.tube([(x, roof(0) + 0.02, 0), (x, roof(0) + 0.75, 0)], 0.014, 7), variant=Q["steel"], ink=0.004)
    things.add(S.move(S.lathe([(0, 0), (0.02, 0.0), (0.016, 0.06), (0.006, 0.3), (0, 0.42)], 8), (x, roof(0) + 0.74, 0)), variant=Q["copper"], ink=0.003)
    things.add(S.move(S.lathe([(0, 0), (0.05, 0), (0.05, 0.012), (0.025, 0.05), (0, 0.05)], 10), (x, roof(0) + 0.034, 0)), variant=Q["steel"], ink=0.003)
for i in (0, 2, 4):  # bulbs under the canopy
    x, z = (GRID[i] + GRID[i + 1]) / 2, ZA + 0.7
    things.add(S.tube([(x, cy(z) - 0.05, z), (x, H(2.82), z)], 0.012, 6), variant=Q["black"], ink=0.002)
    things.add(S.move(S.lathe([(0, -0.10), (0.03, -0.092), (0.042, -0.06), (0.034, -0.025), (0.018, 0.0), (0.018, 0.03), (0, 0.03)], 12), (x, H(2.82), z)), variant=Q["lamp"], ink=0.003)
for z in (6.4, 8.6):
    for y in (H(3.735),):
        things.add(S.box((G(27.0), y, z - 0.09), (G(28.2), y + 0.022, z + 0.09), 0.004), variant=Q["lamp"], ink=0.004)
# ---- sign ------------------------------------------------------------------------------------------------------------------
SZ, SX = FACE + 0.02, (GRID[6] + 0.15 + GRID[7] - 0.2) / 2
PX = 1.46 / 445  # metres per pixel of the official logo, so the whole mark is 1.46 m wide
px = lambda p: (SX + (p[0] - 520) * PX, H(3.36) - (p[1] - 106) * PX)
sign = S.Mesh("papan")
plate = [(286, 301), (413, 217), (413, 113), (508, 104), (512, 153), (746, 153), (746, 229), (724, 236), (724, 297), (716, 304), (716, 369), (752, 375), (752, 447), (328, 447), (328, 333), (301, 326)]  # follows the letters
sign.add(S.prism(rounded([px(p) for p in plate][::-1], 0.035, 4), SZ + 0.02, SZ + 0.10, 0.006, 2), variant=Q["signwhite"], ink=0.006, dirt=0.03)
house = [(497, 178), (500, 357), (486, 352), (474, 332), (470, 234), (370, 300), (370, 410), (735, 410), (735, 434), (341, 434), (341, 321), (319, 317), (304, 302)]
soft = [0.01, 0.0, 0.03, 0.05, 0.012, 0.012, 0.0, 0.03, 0.03, 0.012, 0.012, 0.012, 0.02]
F1, F2 = SZ + 0.098, SZ + 0.108
sign.add(S.prism(rounded([px(p) for p in house], soft)[::-1], F1, F2), variant=Q["signred"], ink=0.0)
for x in (402, 428):
    for y in (298, 324):
        a, b = px((x, y + 19)), px((x + 20, y))
        sign.add(bx((*a, F1), (*b, F2)), variant=Q["dark"], ink=0)
pole = [px((495, 118)), px((495, 180))]
sign.add(bx((pole[0][0] - 0.007, pole[1][1], F1), (pole[0][0] + 0.007, pole[0][1], F2)), variant=Q["grey"], ink=0)
sign.add(S.move(S.lathe([(0, -0.014), (0.01, -0.01), (0.014, 0), (0.01, 0.01), (0, 0.014)], 10), (*pole[0], F2)), variant=Q["grey"], ink=0)
q = np.linspace(0, 1, 13)
wave = lambda k: 4.5 * np.sin(k * math.tau * 0.95 + 0.4) + 3 * (1 - k)
for lo, hi, colour in ((0, 22, "signred"), (22, 43, "signwhite")):
    low, high = [px((425 + 67 * k, 126 + hi + wave(k))) for k in q], [px((425 + 67 * k, 126 + lo + wave(k))) for k in q]
    sign.add(S.prism(low + high[::-1], F1, F2 + 0.002), variant=Q[colour], ink=0.0015 if colour == "signwhite" else 0)
for word, y, broad in (("KOP", 228, 218), ("DES", 295, 192), ("KEL", 362, 184)):  # three rows, set tight
    piece, w = text(word, 62 * PX / 0.688, 0.01, spacing=0.96, fat=0.004)
    sign.add((piece[0] * [broad * PX / w, 1, 1] + [*px((512, y)), F1], piece[1], piece[2]), variant=Q["signred"], ink=0)
piece, w = text("MERAH PUTIH", 20 * PX / 0.688, 0.01)
sign.add((piece[0] * [226 * PX / w, 1, 1] + [*px((513, 396)), F1], piece[1], piece[2]), variant=Q["dark"], ink=0)


def line(body, colour, wide, y, x=None, deep=0.05, fit=None):
    """Box letters on studs; returns the width used."""
    piece, w = text(body, 1.0, deep)
    k = wide / w
    x = SX - wide / 2 if x is None else x
    sign.add((piece[0] * [k, k, 1] + [x, y, SZ + 0.02], piece[1], piece[2]), variant=Q[colour], ink=0.004, dirt=0.03)
    return k


line("KOPERASI", "dark", 1.06, H(1.885))
whole = text("MERAH PUTIH", 1.0, 0.05)[1]
red_, white_ = text("MERAH", 1.0, 0.05)[1], text("PUTIH", 1.0, 0.05)[1]
k = 2.24 / whole
line("MERAH", "signred", red_ * k, H(1.545), SX - 1.12, 0.06)
line("PUTIH", "signwhite", white_ * k, H(1.545), SX + 1.12 - white_ * k, 0.06)

# loose letters for the village name, 1 m high type; the component sets them under the sign
letters = []
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-":
    piece, w = text(ch, 1.0, 0.045)
    m = S.Mesh({".": "h-titik", "-": "h-strip"}.get(ch, f"h-{ch}"))
    m.add(piece, variant=Q["dark"], ink=0.02, dirt=0.03)
    letters.append(m)

# ---- folding doors: one slat and the closing stiles, placed by the component ----------------------------------------------------
SLAT = 0.1128


def slat(name, h, w=SLAT):
    m = S.Mesh(name)
    prof = S.fold([(-w / 2, 0), (-w / 2 + 0.014, 0.0115), (-0.008, 0.0115), (0, 0.004), (0.008, 0.0115), (w / 2 - 0.014, 0.0115), (w / 2, 0)], 0.0014, 0.002)
    m.add(S.sweep([(x, z) for x, z in prof], [(0, y, 0) for y in np.linspace(0, h, 7)], (0, 0, 1), shift=(0, 0)), variant=Q["red"], dirt=np.tile(np.linspace(0.38, 0.05, 7)[:, None] ** 2, (1, len(prof))).ravel(), part=np.tile([abs(x) / (w / 2) for x, _ in prof], 7), ink=0)
    return m


def stile(name, h, s, grip):
    """Flat closing bar of one leaf; s: which side it closes on, so where the handle sits."""
    m = S.Mesh(name)
    m.add(S.box((-0.025, 0, -0.012), (0.025, h, 0.014), 0.002, 1, (1, 8, 1)), variant=Q["red"], dirt=0.12, ink=0.004)
    x = -s * 0.004
    m.add(S.tube(S.bend([(x, grip - 0.11, 0.012), (x, grip - 0.11, 0.055), (x, grip + 0.11, 0.055), (x, grip + 0.11, 0.012)], 0.018), 0.0095, 8), variant=Q["steel"], ink=0.003)
    for y in (grip - 0.11, grip + 0.11):
        m.add(bx((x - 0.018, y - 0.022, 0.013), (x + 0.018, y + 0.022, 0.017)), variant=Q["steel"], ink=0.002)
    for y in (grip - 0.62, grip + 0.52):
        m.add(bx((x - 0.012, y - 0.03, 0.013), (x + 0.012, y + 0.03, 0.026)), variant=Q["steel"], dirt=0.2, ink=0.002)
    return m


GH = GY[1] - 0.09 - GY[0] - 0.02
doors = [slat("bilah", 2.42), slat("bilah-gerbang", GH, 0.1128 * 1.18), stile("stil-kiri", 2.42, 1, 1.05), stile("stil-kanan", 2.42, -1, 1.05), stile("stil-gerbang-kiri", GH, 1, 1.15), stile("stil-gerbang-kanan", GH, -1, 1.15)]

# ---- in the shop: racks with goods, till; in the warehouse: sacks ------------------------------------------------------------------
GOODS = [Q[k] for k in "red green blue yellow orange white brown cream teal purple signred green".split()]


def rack(x0, x1, z, sides=(1, -1), tall=1.75, deep=0.42):
    n = max(1, round((x1 - x0) / 0.95))
    for x in np.linspace(x0, x1, n + 1):
        shop.add(bx((x - 0.02, FL, z - 0.02), (x + 0.02, FL + tall, z + 0.02)), variant=Q["grey"], ink=0.003)
    shop.add(bx((x0, FL + 0.1, z - 0.006), (x1, FL + tall, z + 0.006)), variant=Q["signwhite"], ink=0.003)
    for s in sides:
        for j, y in enumerate((0.14, 0.50, 0.86, 1.20, 1.52)):
            d = deep if j == 0 else deep * 0.82
            a, b = sorted((z + s * 0.008, z + s * d))
            shop.add(bx((x0, FL + y - 0.02, a), (x1, FL + y, b)), variant=Q["signwhite"], ink=0.003)
            a, b = sorted((z + s * d, z + s * (d + 0.012)))
            shop.add(bx((x0, FL + y - 0.035, a), (x1, FL + y + 0.012, b)), variant=Q["signred"], ink=0.002)
            x = x0 + 0.03
            while x < x1 - 0.2:
                w = rng.uniform(0.14, 0.30)
                h = min(rng.uniform(0.13, 0.27), 0.29)
                q = d - rng.uniform(0.03, 0.10)
                a, b = sorted((z + s * 0.03, z + s * q))
                colour = GOODS[rng.integers(len(GOODS))]
                k = max(1, round(w / rng.choice([0.075, 0.1, 0.15])))
                if rng.random() < 0.93:
                    for i in range(k):  # several of the same thing side by side
                        shop.add(bx((x + i * w / k, FL + y + 0.001, a), (x + (i + 1) * w / k - 0.008, FL + y + h, b)), variant=colour, ink=0.002)
                x += w + 0.012


for z in (8.35, 6.75, 5.25):
    rack(G(5.3), G(14.6), z)
rack(G(3.8), G(16.4), SHOPZ + T + 0.03, sides=(1,), tall=1.9)
shop.add(S.box((G(16.6), FL, 6.3), (G(17.2), FL + 0.95, 8.6), 0.01, 1), variant=Q["signwhite"], ink=0.006)  # till
shop.add(S.box((G(16.55), FL + 0.95, 6.25), (G(17.25), FL + 0.99, 8.65), 0.006, 1), variant=Q["signred"], ink=0.005)
shop.add(bx((G(16.594), FL + 0.45, 6.3), (G(16.6), FL + 0.62, 8.6)), variant=Q["signred"], ink=0.002)
shop.add(S.box((G(16.8), FL + 1.08, 7.2), (G(16.83), FL + 1.38, 7.6), 0.006, 1), variant=Q["black"], ink=0.004)
shop.add(bx((G(18.4), FL, SHOPZ + 0.1), (G(20.2), FL + 1.95, SHOPZ + 0.72)), variant=Q["dark"], ink=0.006)  # drinks fridge
for y in (0.35, 0.72, 1.09, 1.46):
    for i in range(16):
        shop.add(S.tube([(G(18.52) + i * 0.105, FL + y, SHOPZ + 0.76), (G(18.52) + i * 0.105, FL + y + 0.24, SHOPZ + 0.76)], 0.036, 8), variant=GOODS[(i // 4 + int(y * 7)) % 12], ink=0.002)
for x in (G(5.5), G(9.0), G(12.5), G(16.0), G(19.3)):
    for z in (5.6, 8.0):
        things.add(bx((x - 0.6, H(2.525), z - 0.15), (x + 0.6, H(2.549), z + 0.15)), variant=Q["lamp"], ink=0.003)
for px_, pz in ((G(20.5), -3.0), (G(20.5), -5.0), (G(23.0), -3.0), (G(23.0), -5.0), (G(12.0), -7.6), (G(9.8), -7.6)):
    y = H(-0.10)
    for i in range(6):
        shop.add(bx((px_ - 0.7 + i * 0.26, y + 0.1, pz - 0.6), (px_ - 0.58 + i * 0.26, y + 0.13, pz + 0.6)), variant=Q["pallet"], ink=0.003)
    for i in range(3):
        shop.add(bx((px_ - 0.7, y, pz - 0.6 + i * 0.55), (px_ + 0.72, y + 0.1, pz - 0.5 + i * 0.55)), variant=Q["pallet"], ink=0.003)
    for lay in range(5):
        for i in range(2):
            for j in range(3):
                c = np.array([px_ - 0.36 + i * 0.72, y + 0.13 + lay * 0.17, pz - 0.4 + j * 0.4]) + [*(rng.normal(0, 0.02, 1)), 0, *(rng.normal(0, 0.02, 1))]
                shop.add(R.soft_box(c + [-0.36, 0.0, -0.2], c + [0.36, 0.17, 0.2], 0.06, 2, 0.03, (3, 1, 2)), variant=Q["sack"], dirt=0.12, ink=0.005)

# ---- yard ---------------------------------------------------------------------------------------------------------------------------
YZ = ZA + 9.6
slab(yard, (X0 - 0.5, 0, FACE + 0.02), (X1 + 0.55, 0.10, YZ), every=0.5, skip="yz", variant=0, dirt=0.12, ink=0.01)
for x0, x1 in ((X0 - 0.65, X0 - 0.5), (X1 + 0.55, X1 + 0.70)):
    slab(yard, (x0, 0, ZA + 0.2), (x1, 0.28, YZ), every=0.5, variant=0.5, dirt=0.4, ink=0.01)

# ---- build ---------------------------------------------------------------------------------------------------------------------------
near = S.Mesh("near")  # rough stand-ins that shade the parts made of thin sheets
near.add(bx((XL, -0.3, ZE - 4), (XR, 0.0, ZA + 12)))
near.add(bx((CX0, H(2.86), FACE), (CX1, H(2.9), CZ)))
skin = S.Mesh("skin")
for s in (1, -1):
    a, b = np.array([0, roof(0), 0]), np.array([0, roof(ZA + 0.8), s * (ZA + 0.8)])
    skin.add(bar(a + [0, -0.02, 0], b + [0, -0.02, 0], XR - XL, 0.01, (0, 1, 0)))
    skin.add(bx((XL, FASCIA[0], min(s * ZF, s * (ZF - 0.02))), (XR, FASCIA[1], max(s * ZF, s * (ZF - 0.02)))))
obs = {
    "tembok": wall.build([near, skin, things], reach=0.9, rays=36),
    "beton": cor.build([near, wall], reach=0.5, rays=24),
    "keramik": tile.build([wall, shop], reach=0.7, rays=24),
    "besi": steel.build([skin], reach=0.5, rays=12),
    "jaring": net.build(air=np.ones(net.count)),
    "seng": roofing.build([wall, near], reach=0.35, rays=12, sharp=30),
    "benda": things.build([wall, near], reach=0.25, rays=14, sharp=42),
    "kaca": glass.build(air=np.ones(glass.count)),
    "papan": sign.build([], reach=0.06, rays=14, sharp=42),
    "isi": shop.build([wall], reach=0.3, rays=12, sharp=45),
    "halaman": yard.build([wall, cor, near], reach=0.6, rays=20),
}
for m in (*doors, *letters):
    obs[m.name] = m.build(reach=0.03, rays=10, sharp=42)
plant.export(OUT)
R.report(obs)
print("SIZE", {k: (o.dimensions[0], o.dimensions[2], o.dimensions[1]) for k, o in obs.items() if k in ("seng", "tembok")})

# ---- file to look at in Blender -------------------------------------------------------------------------------------------------------
TINT = {"besi": (0.05, 0.05, 0.055), "jaring": (0.02, 0.02, 0.02), "kaca": (0.3, 0.4, 0.42), "isi": (0.7, 0.68, 0.64)}
HEX = lambda h: tuple(((int(h[i : i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))
LOOKS = {
    "paint": (8, "#F1F0EC #6B737A #EFEDE6 #F4F3EF #A9A59C #B01722".split()),
    "sheet": (4, "#9A3B3E #A9AAA2 #B9C2C9".split()),
    "thing": (32, "#ECEBE6 #D8141F #F2F2EF #3E4144 #C9CDD0 #B9BDC0 #1B1C1E #9BA3A8 #FFFBEA #A9AEB1 #9C1A22 #3E8E47 #2D63A8 #E9B72E #DE7A2B #D8C39A #B08A5A #7A4E30 #EFE3C6 #2C8C8A #6E4A8E #B8743C".split()),
}


def palette(ob, which, rough, metal=0.0):
    """Colours per vertex from the palettes above, only for this file."""
    steps, colours = LOOKS[which]
    me = ob.data
    v = np.empty(len(me.vertices) * 4, np.float32)
    me.color_attributes["Color"].data.foreach_get("color", v)
    kind = np.rint(v.reshape(-1, 4)[:, 1] * steps).astype(int)
    lin = np.array([HEX(c) for c in colours])[np.clip(kind, 0, len(colours) - 1)]
    layer = me.color_attributes.new("Lihat", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", np.concatenate([lin, np.ones((len(lin), 1))], 1).astype(np.float32).ravel())
    mat = bpy.data.materials.new(ob.name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value, bsdf.inputs["Metallic"].default_value = rough, metal
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Lihat"
    links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    me.materials.append(mat)


for k, o in obs.items():
    if k == "tembok":
        palette(o, "paint", 0.85)
    elif k == "seng":
        palette(o, "sheet", 0.42, 0.25)
    elif k in ("benda", "papan", "isi") or k.startswith(("h-", "bilah", "stil")):
        palette(o, "thing", 0.5)
    elif k in ("besi", "jaring", "kaca"):
        S.look(o, bpy.data.images.load(f"{FILES}/cat-besi.jpg", check_existing=True), (0.8, 0.8), 0.5, 0, TINT[k])
    else:
        S.look(o, bpy.data.images.load(f"{FILES}/beton.jpg", check_existing=True), (1, 1), 0.8, 0, (1.2, 1.2, 1.2))
    if k.startswith("h-"):
        o.hide_set(True), o.__setattr__("hide_render", True)
obs["kaca"].visible_shadow = False
# the doors, shut, as linked copies
for i in range(6):
    a, b = GRID[i] + 0.172, GRID[i + 1] - 0.172
    for s, hinge, st in ((1, a, "stil-kiri"), (-1, b, "stil-kanan")):
        leaf = (b - a) / 2
        pitch = (leaf - 0.05) / 15
        th = math.acos(pitch / SLAT)
        for j in range(15):
            o = bpy.data.objects.new("lipat", obs["bilah"].data)
            o.location, o.rotation_euler = (hinge + s * (j + 0.5) * pitch, -(ZA + 0.055), H(0.012)), (0, 0, th if j % 2 else -th)
            bpy.context.collection.objects.link(o)
        o = bpy.data.objects.new("lipat", obs[st].data)
        o.location = (hinge + s * (leaf - 0.025), -(ZA + 0.055), H(0.012))
        bpy.context.collection.objects.link(o)
for m in doors:
    obs[m.name].hide_set(True)
    obs[m.name].hide_render = True
import viewer

viewer.stage(BLEND, viewer.show, 4.0, 46)
