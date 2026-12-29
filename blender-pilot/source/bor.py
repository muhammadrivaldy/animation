"""Cordless drill for properti-renovasi (item "bor"). Same place and size as v2: axis +z at y = 0.225, tip of the bit
at z = 0.375, battery underside at y = -0.05. Parts that turn are modelled round the origin.
Run: blender -b --factory-startup -P bor.py -- <files dir> <out.blend>"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(__file__))
import plant
import solid as S
import surfaces

DIR, BLEND = plant.start()
rng = np.random.default_rng(17)
HY = 0.225
sgn = lambda x, e: np.sign(x) * np.abs(x) ** e


# ---- tools ----------------------------------------------------------------------------------------------------------
def loft(rings):
    """Closed skin through rings of equal length (n, m, 3), capped at both ends."""
    R = np.asarray(rings, float)
    n, m, _ = R.shape
    V = np.concatenate([R.reshape(-1, 3), [R[0].mean(0)], [R[-1].mean(0)]])
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
    F += [((j + 1) % m, j, n * m) for j in range(m)] + [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, n * m + 1) for j in range(m)]
    return V, F, S.unwrap(V, F, (0, 0))


def round_z(stations, sides=64, radius=None):
    """Turned part along z from (z, r) stations; radius(angle, z, r) may cut ribs into it."""
    a = np.linspace(0, math.tau, sides, endpoint=False)
    f = radius or (lambda a, z, r: np.full(len(a), r))
    return loft([np.stack([f(a, z, r) * np.cos(a), f(a, z, r) * np.sin(a), np.full(sides, z)], 1) for z, r in stations])


def side_prism(outline, x0, x1, round_=0.0, steps=2):
    """Outline in (z, y), pushed through from x0 to x1."""
    V, F, _ = S.prism(outline, x0, x1, round_, steps)
    V = np.asarray(V)[:, [2, 1, 0]]
    V, F, _ = S.right_way_out(V, F, [[(0, 0)] * len(f) for f in F])
    return V, F, S.unwrap(V, F, (0, 0))


def solid(piece, name="t"):
    V, F, _ = S.right_way_out(*piece)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F])
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def apply(o, kind, **kw):
    m = o.modifiers.new("m", kind)
    for k, v in kw.items():
        setattr(m, k, v)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    return o


def cut(o, tool, how="DIFFERENCE"):
    apply(o, "BOOLEAN", object=tool, operation=how, solver="EXACT")
    bpy.data.objects.remove(tool)
    return o


def together(pieces):
    """Several closed pieces as one cutter."""
    V, F, k = [], [], 0
    for p in pieces:
        v, f, _ = S.right_way_out(*p)
        V.append(v)
        F += [tuple(int(i) + k for i in q) for q in f]
        k += len(v)
    V = np.concatenate(V)
    return V, F, [[(0, 0)] * len(f) for f in F]


def piece_of(o):
    apply(o, "TRIANGULATE")
    V = np.array([v.co for v in o.data.vertices])
    F = [tuple(p.vertices) for p in o.data.polygons]
    bpy.data.objects.remove(o)
    return V, F, S.unwrap(V, F, (0, 0))


# ---- casing: motor housing, handle and foot melted into one moulding -------------------------------------------------
a = np.linspace(0, math.tau, 72, endpoint=False)
motor = [(-0.085, 0.02, 0.021), (-0.0815, 0.03, 0.032), (-0.074, 0.0375, 0.04), (-0.062, 0.042, 0.0445), (-0.045, 0.0442, 0.0465), (0.0, 0.0438, 0.0462), (0.05, 0.0425, 0.045), (0.095, 0.0402, 0.0425), (0.12, 0.0385, 0.0395), (0.1405, 0.037, 0.0372)]
ring = lambda z, rx, ry, e: np.stack([rx * sgn(np.cos(a), e), HY + ry * sgn(np.sin(a), e), np.full(72, z)], 1)
body = loft([ring(z, rx, ry, 0.86 if z < 0.1 else 0.95) for z, rx, ry in motor])
grip = [(0.2, -0.003, 0.034, 0.02), (0.165, -0.004, 0.0295, 0.0178), (0.13, -0.0065, 0.0262, 0.0168), (0.09, -0.0105, 0.0252, 0.0172), (0.05, -0.013, 0.0245, 0.0168), (0.025, -0.0125, 0.0268, 0.018), (-0.005, -0.008, 0.034, 0.024)]
ys = np.linspace(0.2, -0.005, 24)
g = np.array(grip)[::-1]
at = lambda k: np.interp(ys, g[:, 0], g[:, k])
handle = loft([np.stack([w * sgn(np.cos(a), 0.8), np.full(72, y), z + d * sgn(np.sin(a), 0.8)], 1) for y, z, d, w in zip(ys, at(1), at(2), at(3))])
foot = side_prism([(-0.058, -0.0205), (0.07, -0.0205), (0.0705, -0.006), (0.046, 0.005), (0.02, 0.0125), (-0.046, 0.0125), (-0.057, 0.004)], -0.0385, 0.0385, 0.007, 3)
guard = S.move(side_prism([(0.0, 0.17), (0.05, 0.178), (0.052, 0.19), (0.0, 0.2)], -0.0125, 0.0125, 0.004, 2))
B = solid(body)
for p in (handle, foot, guard):
    cut(B, solid(p), "UNION")
apply(B, "REMESH", mode="VOXEL", voxel_size=0.00165)
apply(B, "SMOOTH", factor=0.5, iterations=9)
apply(B, "DECIMATE", ratio=0.42)
skin = [np.array([v.co for v in B.data.vertices]), [tuple(p.vertices) for p in B.data.polygons]]
tree = BVHTree.FromPolygons([tuple(v) for v in skin[0]], skin[1])


def surface(z, y, s=1):
    """x of the casing's side at (z, y)."""
    hit = tree.ray_cast(Vector((s * 0.2, y, z)), Vector((-s, 0, 0)))[0]
    return hit.x


def puffed(by, name):
    o = bpy.data.objects.new(name, B.data.copy())
    bpy.context.scene.collection.objects.link(o)
    return apply(o, "DISPLACE", strength=by, mid_level=0.0)


# rubber: the same skin a millimetre further out, only inside a drawn outline
curve = lambda pts, n=9: np.array(S.bend([np.array([*p, 0.0]) for p in pts], 0.012, n))[:, :2].tolist()
outline = curve([(0.03, 0.0175), (0.024, 0.06), (0.026, 0.12), (0.031, 0.176), (-0.004, 0.1835), (-0.03, 0.196), (-0.0475, 0.222), (-0.053, 0.29), (-0.12, 0.29), (-0.12, 0.0175)])
rubber = cut(puffed(0.0012, "karet"), solid(side_prism(outline, -0.09, 0.09)), "INTERSECT")
bumper = cut(puffed(0.0012, "bemper"), solid(side_prism([(0.052, -0.04), (0.12, -0.04), (0.12, 0.02), (0.06, 0.02)], -0.09, 0.09)), "INTERSECT")
inner = apply(puffed(-0.0035, "dalam"), "DECIMATE", ratio=0.14)  # only seen dark, through the vents

# vents and screw holes
slots = []
for s in (-1, 1):
    for i in range(6):
        z = -0.041 + i * 0.0078
        slots.append(side_prism([(z, 0.212), (z + 0.0036, 0.212), (z + 0.0086, 0.243), (z + 0.005, 0.243)], s * 0.034, s * 0.06, 0.0009, 2))
cut(B, solid(together(slots)))
SCREWS = [(0.022, 0.256), (0.088, 0.249), (0.098, 0.203), (0.012, 0.2), (-0.012, 0.146), (-0.02, 0.034), (0.03, -0.0095), (-0.044, -0.0085)]
heads = []
for tool in (B, rubber):
    cut(tool, solid(together([S.move(S.lathe([(0, 0), (0.0042, 0), (0.0042, 0.03), (0, 0.03)], 20), (surface(z, y) - 0.0036, y, z), S.facing((1, 0, 0))) for z, y in SCREWS])))
for z, y in SCREWS:
    heads.append((surface(z, y) - 0.0034, y, z))
# the two halves of the casing meet in a fine groove
for tool in (B, rubber, bumper):
    cut(tool, solid(S.box((-0.00032, -0.1, -0.2), (0.00032, 0.4, 0.3))))

M = {k: S.Mesh(k) for k in ("badan", "karet", "dalam", "hitam", "abu", "baja", "mur", "putih", "merah", "jepit", "cak", "cak-baja", "mata", "karbida")}
M["badan"].add(piece_of(B))
M["karet"].add(piece_of(rubber)).add(piece_of(bumper))
M["dalam"].add(piece_of(inner))
for h in heads:
    M["mur"].add(S.move(S.lathe([(0, 0), (0.0034, 0), (0.0036, 0.0003), (0.0033, 0.0016), (0.0024, 0.0021), (0, 0.0022)], 16), h, S.facing((1, 0, 0))))
    t = S.facing((1, 0, 0)) @ S.spin(rng.random() * 3)
    for w in ((0.0019, 0.0005), (0.0005, 0.0019)):
        M["dalam"].add(S.move(S.box((-w[0], 0.0018, -w[1]), (w[0], 0.00232, w[1])), h, t))

# ---- torque ring with its numbers, gear nose ------------------------------------------------------------------------
RIBS = 30


def grooves(count, deep, wide=0.42, lo=-9, hi=9):
    def f(a, z, r):
        k = np.clip((np.abs((a * count / math.tau) % 1 - 0.5) - (0.5 - wide / 2)) / 0.07 + 0.5, 0, 1)
        return r - deep * k * (lo < z < hi)
    return f


up = lambda piece: (np.asarray(piece[0]) + [0, HY, 0], piece[1], piece[2])
M["hitam"].add(up(round_z([(0.1395, 0.03), (0.1396, 0.0365), (0.1405, 0.0382), (0.1425, 0.0388), (0.1503, 0.0386)], 96)))
M["hitam"].add(up(round_z([(0.1500, 0.0386), (0.1512, 0.0388), (0.1516, 0.0386), (0.1610, 0.0366), (0.1617, 0.0362), (0.1622, 0.0345), (0.163, 0.031), (0.1632, 0.024)], 240, grooves(RIBS, 0.0017, 0.4, 0.1514, 0.162))))
M["abu"].add(up(round_z([(0.160, 0.026), (0.1655, 0.0262), (0.1665, 0.0255), (0.1700, 0.0215), (0.1702, 0.012)], 64)))


def writing(text, size, place):
    """Raised print: place(u, v) gives the point on the surface."""
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size, c.align_x, c.align_y, c.resolution_u = text, size, "CENTER", "CENTER", 3
    o = bpy.data.objects.new("t", c)
    bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    bm = bmesh.new()  # small enough triangles to follow the curve underneath
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for _ in range(6):
        long = [e for e in bm.edges if e.calc_length() > 0.0028]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update()
    P = [(v.co.x, v.co.y) for v in bm.verts]
    F = [tuple(v.index for v in f.verts) for f in bm.faces]
    lo, hi = (np.array([place(u, v, h) for u, v in P]) for h in (0.0, 0.00016))
    n = len(P)
    V = np.concatenate([lo, hi])
    return V, [tuple(i + n for i in f) for f in F] + [f[::-1] for f in F], [[(0, 0)] * len(f) for f in F] * 2


def raw(mesh, piece, **kw):
    """Adds a piece whose faces are already the right way round."""
    keep, S.right_way_out = S.right_way_out, lambda V, F, UV: (np.asarray(V, float), F, UV)
    mesh.add(piece, **kw)
    S.right_way_out = keep


def on_ring(angle, z, r):
    """Reads upright for somebody looking at the ring from the side."""
    return lambda u, v, h: ((r + h) * math.sin(angle + v / r), HY + (r + h) * math.cos(angle + v / r), z + u)


for i, n in enumerate(["1", "3", "5", "7", "9", "11", "13", "15", "17", "19", "21"]):
    ang = math.radians(-150 + i * 30)
    raw(M["putih"], writing(n, 0.0062, lambda u, v, h, ang=ang: ((0.0389 + h) * math.sin(ang + u / 0.0389), HY + (0.0389 + h) * math.cos(ang + u / 0.0389), 0.1464 - v)))
M["putih"].add(S.box((-0.0011, HY + 0.036, 0.1315), (0.0011, HY + 0.0389, 0.1386), 0.0003))

# printed on the casing: both sides read left to right
for s in (-1, 1):
    def casing(z0, y0, s=s):
        return lambda u, v, h: (surface(z0 - s * u, y0 + v, s) + s * (h + 0.0001), y0 + v, z0 - s * u)
    raw(M["putih"], writing("18V", 0.0215, casing(0.064, 0.2285)))
    raw(M["putih"], writing("BOR BETON 13 mm", 0.0052, casing(0.066, 0.2125)))

# ---- trigger, direction button, gear slide, light, belt clip --------------------------------------------------------
tz = np.linspace(0.1735, 0.1335, 15)
ends = np.sin(np.clip(np.minimum(np.arange(15) + 0.6, 14.6 - np.arange(15)) / 2.2, 0, 1) * math.pi / 2)
press = np.interp(tz, [0.1335, 0.142, 0.155, 0.168, 0.1735], [0.036, 0.0375, 0.0372, 0.0415, 0.0425])
M["hitam"].add(loft([np.stack([0.0082 * sgn(np.cos(a), 0.7) * e, np.full(72, y), 0.018 + (z - 0.018) * (0.86 + 0.14 * e) * (0.5 + 0.5 * sgn(np.sin(a), 0.75))], 1) for y, z, e in zip(tz, press, ends)]))
btn = [(-0.0305, 0.0042), (-0.0298, 0.0052), (0.0298, 0.0052), (0.0305, 0.0042)]
V, F, UV = round_z(btn, 24)
M["merah"].add((V[:, [2, 1, 0]] + [0, 0.186, 0.022], F, UV))
M["hitam"].add(S.box((-0.0085, HY + 0.0408, 0.052), (0.0085, HY + 0.0466, 0.081), 0.0012, 2))
for i in range(4):
    M["abu"].add(S.box((-0.0062, HY + 0.046, 0.0665 + i * 0.003), (0.0062, HY + 0.0478, 0.068 + i * 0.003), 0.0004))
M["putih"].add(S.move(S.lathe([(0, 0), (0.0036, 0), (0.0034, 0.0012), (0, 0.002)], 18), (0, 0.0012, 0.0575), S.facing((0, 0.72, 0.7))))
strip = S.bend([(0.0392, -0.012, 0.052), (0.0392, -0.012, 0.03), (0.0492, -0.012, 0.018), (0.0492, -0.012, -0.03), (0.0545, -0.012, -0.044)], 0.006, 5)
M["jepit"].add(S.sweep([(-0.0075, -0.0007), (0.0075, -0.0007), (0.0075, 0.0007), (-0.0075, 0.0007)], np.array(strip), (1, 0, 0)))
M["mur"].add([S.move(q, (0.0398, -0.012, 0.042), S.facing((1, 0, 0))) for q in S.screw(0.0052)])

# ---- battery pack ---------------------------------------------------------------------------------------------------
M["hitam"].add(side_prism([(-0.057, -0.05), (0.0715, -0.05), (0.0745, -0.046), (0.0745, -0.0222), (-0.062, -0.0222), (-0.062, -0.045)], -0.0425, 0.0425, 0.0042, 3))
M["hitam"].add(S.box((-0.034, -0.0225, -0.052), (0.034, -0.0195, 0.064), 0.0005))
for s in (-1, 1):
    x = lambda p, q: (min(s * p, s * q), max(s * p, s * q))
    p = x(0.0415, 0.0448)
    M["merah"].add(S.box((p[0], -0.0345, 0.036), (p[1], -0.0262, 0.0595), 0.0016, 2))
    for i in range(4):
        q = x(0.044, 0.0454)
        M["merah"].add(S.box((q[0], -0.0332, 0.041 + i * 0.0042), (q[1], -0.0275, 0.0424 + i * 0.0042), 0.0004))
    raw(M["putih"], writing("18V  4.0Ah  Li-ion", 0.0072, lambda u, v, h, s=s: (s * (0.0426 + h), -0.036 + v, -0.012 - s * u)))
for i in range(5):
    M["hitam"].add(S.box((-0.03, -0.046 + i * 0.0045, 0.0735), (0.03, -0.044 + i * 0.0045, 0.0757), 0.0006))
M["abu"].add(S.box((-0.0185, -0.0395, -0.0632), (0.0245, -0.0265, -0.0612), 0.0008))

# ---- chuck, turning round the origin --------------------------------------------------------------------------------
M["cak"].add(round_z([(0.1705, 0.02), (0.171, 0.0232), (0.1722, 0.0246), (0.1745, 0.025), (0.176, 0.025), (0.196, 0.0245), (0.198, 0.0243), (0.2, 0.0236), (0.2006, 0.0215)], 216, grooves(18, 0.0019, 0.36, 0.1755, 0.1975)))
M["cak"].add(round_z([(0.2016, 0.02), (0.202, 0.0225), (0.2032, 0.0232), (0.205, 0.0232), (0.221, 0.0208), (0.2235, 0.02), (0.2285, 0.0172), (0.2325, 0.0142), (0.233, 0.012)], 216, grooves(18, 0.0017, 0.36, 0.2045, 0.224)))
M["cak-baja"].add(round_z([(0.2, 0.021), (0.2004, 0.0218), (0.202, 0.0218), (0.2024, 0.021)], 64))
M["cak-baja"].add(round_z([(0.2315, 0.0136), (0.234, 0.0136), (0.2352, 0.0131), (0.2405, 0.0102), (0.2412, 0.0094), (0.2405, 0.0068), (0.236, 0.0062)], 64))
for i in range(3):
    t = i / 3 * math.tau + 0.4
    jaw = side_prism([(0.232, 0.0037), (0.2468, 0.0037), (0.2475, 0.0044), (0.2425, 0.0078), (0.232, 0.0088)], -0.0023, 0.0023, 0.0004)
    c, s = math.cos(t), math.sin(t)
    V = np.asarray(jaw[0])
    M["cak-baja"].add((np.stack([V[:, 0] * c - V[:, 1] * s, V[:, 0] * s + V[:, 1] * c, V[:, 2]], 1), jaw[1], jaw[2]))
M["mata"].add(round_z([(0.236, 0.004), (0.2725, 0.004), (0.2735, 0.0038)], 28))

# twisted masonry bit: two lands, two wide polished flutes, brazed carbide tip
b = np.linspace(0, math.tau, 56, endpoint=False)


def flute(z):
    fade = np.clip((z - 0.272) / 0.012, 0, 1) * np.clip((0.3685 - z) / 0.004, 0.35, 1)
    land = np.clip((np.abs(np.cos(b)) - 0.6) / 0.16, 0, 1)
    r = 0.0045 * (1 - fade * (1 - land) * 0.5) - fade * 0.0003 * (np.abs(np.sin(b * 2)) < 0.35) * land
    t = b + (z - 0.272) * math.tau / 0.034
    return np.stack([r * np.cos(t), r * np.sin(t), np.full(len(b), z)], 1)


M["mata"].add(loft([flute(z) for z in np.linspace(0.2715, 0.3695, 118)]))
tw = (0.3695 - 0.272) * math.tau / 0.034
tip = side_prism([(0.3605, -0.0053), (0.3702, -0.0056), (0.375, 0), (0.3702, 0.0056), (0.3605, 0.0053)], -0.0011, 0.0011, 0.0003)
c, s = math.cos(tw - math.pi / 2), math.sin(tw - math.pi / 2)
V = np.asarray(tip[0])
M["karbida"].add((np.stack([V[:, 0] * c - V[:, 1] * s, V[:, 0] * s + V[:, 1] * c, V[:, 2]], 1), tip[1], tip[2]))

STILL = ("badan", "karet", "hitam", "abu", "mur", "merah", "jepit")
obs = {}
for k, m in M.items():
    if not m.count:
        continue
    turns = k in ("cak", "cak-baja", "mata", "karbida")
    near = [M[j] for j in (("cak", "cak-baja", "mata", "karbida") if turns else STILL) if j != k and M[j].count]
    if k in ("putih", "dalam"):
        obs[k] = m.build(air=np.full(m.count, 1.0))
    else:
        obs[k] = m.build(around=near, reach=0.022, rays=20, sharp=34)
S.save(DIR, "bor-badan", surfaces.casing())
plant.export(f"{DIR}/bor.glb")
print("TREE bor:", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in obs.values()})
P = np.concatenate([m.points() for m in M.values() if m.count])
print("TREE bounds", P.min(0).round(4), P.max(0).round(4))
TINT = {"badan": (0.72, 0.16, 0.015), "karet": (0.012, 0.012, 0.014), "putih": (0.85, 0.85, 0.82), "merah": (0.6, 0.02, 0.02), "abu": (0.07, 0.075, 0.085), "dalam": (0.004, 0.004, 0.004)}
METAL = ("baja", "mur", "jepit", "cak-baja", "karbida", "mata")
for k, o in obs.items():
    m = bpy.data.materials.new(k)
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*TINT.get(k, (0.5, 0.5, 0.5) if k in METAL else (0.02, 0.02, 0.023)), 1)
    p.inputs["Metallic"].default_value = 1.0 if k in METAL else 0.0
    p.inputs["Roughness"].default_value = 0.75 if k == "karet" else 0.35
    o.data.materials.clear()
    o.data.materials.append(m)
    if k in ("cak", "cak-baja", "mata", "karbida"):
        o.location.z = HY
import viewer
viewer.stage(BLEND, viewer.show, 0.12, 0.7)
