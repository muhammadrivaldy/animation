"""Shared by the built things (steel, concrete, plastic, board). Shapes are written in the videos' axes (x right, y up,
z towards the camera) in metres and turned into Blender's axes only when the mesh is made.

A piece is (V, faces, uv per face corner). UVs are metres, so every surface keeps its real scale. Each vertex also gets
colour = (open air, variant, dirt), `_part` (a number the animation can use), `_out` (outwards, for the ink) and
`_ink` (the widest line it may get). The TypeScript side is @bank/core/lib/solid.
"""
import math

import bmesh
import bpy
import numpy as np

import plant
from skeleton import unit

RNG = np.random.default_rng(11)
to_blender = lambda V: np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)


# ---- pieces --------------------------------------------------------------------------------------------------------
def frames(path, up):
    path = np.asarray(path, float)
    t = unit(np.gradient(path, axis=0))
    side = np.zeros_like(t)
    s = np.cross(np.asarray(up, float), t[0])
    side[0] = s / np.linalg.norm(s)
    for i in range(1, len(t)):  # carried along, so tubes never twist
        s = side[i - 1] - t[i] * side[i - 1].dot(t[i])
        side[i] = s / np.linalg.norm(s)
    return path, t, side, np.cross(t, side)


def sweep(profile, path, up=(0, 1, 0), caps=True, shift=None, wave=None):
    """Closed outline (side, up; counter-clockwise seen from the end) pulled along a path. `wave`: scale per ring."""
    profile = np.asarray(profile, float)
    path, _, side, top = frames(path, up)
    m, n = len(path), len(profile)
    k = np.ones(m) if wave is None else np.asarray(wave)
    V = (path[:, None] + profile[None, :, :1] * side[:, None] * k[:, None, None] + profile[None, :, 1:] * top[:, None] * k[:, None, None]).reshape(-1, 3)
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    around = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(profile, -1, 0) - profile, axis=1))])
    u0, v0 = RNG.random(2) * 2 if shift is None else shift
    F, UV = [], []
    for i in range(m - 1):
        for j in range(n):
            q = (j + 1) % n
            F.append((i * n + j, (i + 1) * n + j, (i + 1) * n + q, i * n + q)[::-1])
            UV.append([(along[i] + u0, around[j] + v0), (along[i + 1] + u0, around[j] + v0), (along[i + 1] + u0, around[j + 1] + v0), (along[i] + u0, around[j + 1] + v0)][::-1])
    if caps:
        F += [tuple(range(n))[::-1], tuple((m - 1) * n + j for j in range(n))]
        UV += [[(p[0] + u0, p[1] + v0) for p in profile[::-1]], [(p[0] + u0, p[1] + v0) for p in profile]]
    return V, F, UV


def circle(r, sides, start=0.0):
    a = np.linspace(0, math.tau, sides, endpoint=False) + start
    return np.stack([np.cos(a), np.sin(a)], 1) * r


def tube(path, r, sides=8, up=None, **kw):
    path = np.asarray(path, float)
    d = path[1] - path[0]
    if up is None:
        up = (0, 1, 0) if abs(d[1]) < 0.9 * np.linalg.norm(d) else (0, 0, 1)
    return sweep(circle(r, sides), path, up, **kw)


def bend(points, radius, steps=5, every=None):
    """Polyline with rounded corners; `every` adds points on the straights."""
    P = [np.asarray(p, float) for p in points]
    out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        i, o = unit(b - a), unit(c - b)
        r = min(radius, np.linalg.norm(b - a) * 0.49, np.linalg.norm(c - b) * 0.49)
        p0, p1 = b - i * r, b + o * r
        out += [(1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1 for t in np.linspace(0, 1, steps)]
    out.append(P[-1])
    if every:
        full = [out[0]]
        for a, b in zip(out, out[1:]):
            n = max(1, int(np.linalg.norm(b - a) / every))
            full += [a + (b - a) * (i + 1) / n for i in range(n)]
        out = full
    keep = [out[0]] + [b for a, b in zip(out, out[1:]) if np.linalg.norm(b - a) > 1e-6]
    return np.array(keep)


def fold(points, t, corner=0.0022):
    """Outline of a sheet folded along `points`, t thick, with small bend radii."""
    P = [np.array(p, float) for p in points]
    line = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        i, o = unit(b - a), unit(c - b)
        line += [b - i * corner, b - i * corner * 0.3 + o * corner * 0.3, b + o * corner]
    line.append(P[-1])
    line = np.array(line)
    d = unit(np.gradient(line, axis=0))
    n = np.stack([-d[:, 1], d[:, 0]], 1) * t / 2
    return np.concatenate([line + n, (line - n)[::-1]])


def lathe(outline, sides=24, shift=None):
    """Outline [(r, y)] going up the outside, turned about the y axis. Ends on the axis are closed with fans."""
    o = np.asarray(outline, float)
    a = np.linspace(0, math.tau, sides, endpoint=False)
    V, rows = [], []
    for r, y in o:
        if r < 1e-6:
            rows.append([len(V)] * sides)
            V.append((0, y, 0))
        else:
            rows.append(list(range(len(V), len(V) + sides)))
            V += [(r * math.sin(x), y, r * math.cos(x)) for x in a]
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))])
    big = max(o[:, 0].max(), 1e-6)
    u0, v0 = RNG.random(2) * 2 if shift is None else shift
    F, UV = [], []
    for i in range(len(o) - 1):
        for j in range(sides):
            q = (j + 1) % sides
            f = [rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]]
            uv = [(u0 + (j + dj) / sides * math.tau * big, v0 + run[i + di]) for di, dj in ((0, 0), (0, 1), (1, 1), (1, 0))]
            keep = [k for k in range(4) if f[k] != f[k - 1]]
            if len(keep) > 2:
                F.append(tuple(f[k] for k in keep))
                UV.append([uv[k] for k in keep])
    return np.array(V, float), F, UV


def unwrap(V, F, shift=None):
    """Box projection in metres, each piece from its own spot of the picture."""
    s = RNG.random(2) * 2 if shift is None else np.asarray(shift, float)
    UV = []
    for f in F:
        P = V[list(f)]
        n = np.abs(sum(np.cross(P[i] - P[0], P[i + 1] - P[0]) for i in range(1, len(f) - 1)))
        a, b = ((0, 2) if n[1] >= max(n[0], n[2]) else (2, 1) if n[0] >= n[2] else (0, 1))
        UV.append([(p[a] + s[0], p[b] + s[1]) for p in P])
    return UV


def from_bmesh(bm, shift=None):
    bm.normal_update()
    bm.verts.index_update()
    V = np.array([v.co for v in bm.verts])
    F = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return V, F, unwrap(V, F, shift)


def box(lo, hi, round_=0.0, steps=1, cuts=None, shift=None):
    """Box between two corners; round_ softens its edges, cuts = extra edge loops per axis (for shade and wobble)."""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = (lo + hi) / 2 + np.array(v.co) * (hi - lo)
    if cuts:
        for ax, n in enumerate(cuts):
            for i in range(1, n):
                at = np.zeros(3)
                at[ax] = lo[ax] + (hi[ax] - lo[ax]) * i / n
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=at, plane_no=np.eye(3)[ax])
    if round_:
        edges = [e for e in bm.edges if e.calc_face_angle(0) > 0.5]
        bmesh.ops.bevel(bm, geom=edges, offset=round_, segments=steps, affect="EDGES", profile=0.5)
    return from_bmesh(bm, shift)


def prism(outline, z0, z1, round_=0.0, steps=1, shift=None):
    """Flat outline (x, y; counter-clockwise seen from +z) given thickness from z0 to z1."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in outline])
    top = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in (g for g in top["geom"] if isinstance(g, bmesh.types.BMVert)):
        v.co.z = z1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if round_:
        edges = [e for e in bm.edges if e.calc_face_angle(0) > 0.6]
        bmesh.ops.bevel(bm, geom=edges, offset=round_, segments=steps, affect="EDGES", profile=0.5)
    return from_bmesh(bm, shift)


def bolt(head=0.013, high=0.008, washer=0.013, thread=0.0, shank=0.008):
    """Hex bolt standing on y = 0, optional bare thread above it."""
    out = [lathe([(0, 0), (washer, 0), (washer, 0.0018), (0, 0.0018)], 14)] if washer else []
    out.append(lathe([(0, 0.001), (head * 0.94, 0.0018), (head, 0.003), (head, high - 0.001), (head * 0.88, high), (0, high)], 6))
    if thread:
        out.append(lathe([(shank, high - 0.001), (shank, high + thread - 0.002), (shank * 0.75, high + thread), (0, high + thread)], 8))
    return out


def screw(r=0.0062):
    """Self-drilling screw head with its rubber washer, standing on y = 0."""
    return [
        lathe([(0, 0), (r * 1.25, 0), (r * 1.25, 0.0012), (0, 0.0012)], 10),
        lathe([(0, 0.001), (r * 1.15, 0.0012), (r * 1.05, 0.0022), (r * 0.72, 0.0026), (r * 0.72, 0.0062), (r * 0.6, 0.0068), (0, 0.0062)], 6),
    ]


def move(piece, at=(0, 0, 0), turn=None, scale=1.0):
    """turn: 3x3 matrix whose columns are the new x, y and z axes."""
    V, F, UV = piece
    V = np.asarray(V) * scale
    if turn is not None:
        V = V @ np.asarray(turn, float).T
    return V + np.asarray(at, float), F, UV


def facing(y, z=None):
    """Axes that turn a piece standing on +y to stand on direction `y`."""
    y = unit(np.asarray(y, float))
    z = np.asarray(z if z is not None else ((0, 0, 1) if abs(y[2]) < 0.9 else (1, 0, 0)), float)
    x = unit(np.cross(y, z))
    return np.stack([x, y, np.cross(x, y)], 1)


def spin(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


# ---- meshes --------------------------------------------------------------------------------------------------------
class Mesh:
    """Collects pieces of one material."""

    def __init__(self, name):
        self.name, self.V, self.F, self.UV, self.count = name, [], [], [], 0
        self.per = {"variant": [], "dirt": [], "part": [], "ink": []}
        self.extra = {}

    def add(self, piece, part=0.0, variant=0.0, dirt=0.0, ink=0.002, sheet=False, **extra):
        """Numbers may be per vertex; variant may be a tuple, one for each piece of a list. sheet: an open
        surface whose faces already point the right way. extra: more data per vertex, e.g. at=(x, y, z)."""
        if isinstance(piece, list):
            for i, p in enumerate(piece):
                self.add(p, part, variant[i] if isinstance(variant, tuple) else variant, dirt, ink, sheet, **extra)
            return self
        V, F, UV = piece if sheet else right_way_out(*piece)
        self.V.append(np.asarray(V, float))
        self.F += [tuple(int(i) + self.count for i in f) for f in F]
        self.UV += UV
        self.count += len(V)
        for k, x in (("variant", variant), ("dirt", dirt), ("part", part), ("ink", ink)):
            self.per[k].append(np.broadcast_to(np.asarray(x, float), len(V)))
        for k, x in extra.items():
            self.extra.setdefault(k, []).append(np.broadcast_to(np.asarray(x, float), (len(V), 3)))
        return self

    def points(self):
        return np.concatenate(self.V)

    def build(self, around=(), reach=0.12, rays=14, sharp=38, air=None, smooth_uv=False):
        """around: other Mesh objects that shade this one. reach: how far away something still darkens it."""
        V = self.points()
        me = plant.new_mesh(self.name, to_blender(V), self.F)
        plant.set_uvs(me, {"UV0": np.concatenate([np.asarray(u, float) for u in self.UV])})
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
        normal = lambda ps, a: np.array([p.normal for p in ps])[:, [0, 2, 1]] * [1, 1, -1]
        fn = normal(me.polygons, None)
        out = outwards(V, self.F, fn)
        if air is None:
            T, W, base = [], [], 0
            for m in (self, *around):
                W.append(m.points())
                T += [tuple(i + base for i in (f[0], f[k], f[k + 1])) for f in m.F for k in range(1, len(f) - 1)]
                base += m.count
            air = plant.open_air(np.concatenate(W), np.array(T), V + out * 0.0006, out, reach, RNG, rays)
        P = {k: np.concatenate(x) for k, x in self.per.items()}
        plant.set_color(me, np.stack([air, P["variant"], P["dirt"]], 1))
        plant.set_data(me, "part", P["part"])
        plant.set_data(me, "ink", P["ink"])
        plant.set_data(me, "out", to_blender(out))
        for k, x in self.extra.items():
            plant.set_data(me, k, to_blender(np.concatenate(x)))
        return plant.new_object(self.name, me)


def right_way_out(V, F, UV):
    """Closed pieces: turns every face over if the piece came out inside out."""
    V = np.asarray(V, float)
    at = V - V.mean(0)
    vol = sum(np.dot(at[f[0]], np.cross(at[f[k]], at[f[k + 1]])) for f in F for k in range(1, len(f) - 1))
    return (V, F, UV) if vol >= 0 else (V, [f[::-1] for f in F], [u[::-1] for u in UV])


def outwards(V, F, fn):
    """One outward direction per place, longer at corners, so an ink shell has no gaps there."""
    key = np.round(V * 1e5).astype(np.int64)
    _, who = np.unique(key, axis=0, return_inverse=True)
    who = who.ravel()
    near = [[] for _ in range(who.max() + 1)]
    for f, n in zip(F, fn):
        for i in f:
            if not any(n.dot(m) > 0.98 for m in near[who[i]]):
                near[who[i]].append(n)
    dirs = np.zeros((len(near), 3))
    for i, ns in enumerate(near):
        s = np.sum(ns, 0) if ns else np.array([0, 1.0, 0])
        size = np.linalg.norm(s)
        if size < 1e-6:
            dirs[i] = ns[0]
            continue
        s = s / size
        dirs[i] = s / max(0.6, min(n.dot(s) for n in ns))
    return dirs[who]


# ---- pictures ------------------------------------------------------------------------------------------------------
def save(stem, name, rgb):
    """JPEG, row 0 = bottom."""
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h)
    img.pixels.foreach_set(np.dstack([np.clip(rgb, 0, 1), np.ones((h, w))]).astype(np.float32).ravel())
    img.filepath_raw = f"{stem}/{name}.jpg"
    img.file_format = "JPEG"
    img.save(quality=92)
    img.pack()
    return img


def look(ob, image, tile, rough=0.6, metal=0.0, tint=(1, 1, 1)):
    """Material for looking at the model in Blender only; the videos have their own light."""
    mat = bpy.data.materials.new(ob.name)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value, bsdf.inputs["Metallic"].default_value = rough, metal
    tex, uv, size, mul = nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping"), nodes.new("ShaderNodeVectorMath")
    tex.image = image
    size.inputs["Scale"].default_value = (1 / tile[0], 1 / tile[1], 1)
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = tint
    links.new(uv.outputs["UV"], size.inputs["Vector"])
    links.new(size.outputs["Vector"], tex.inputs["Vector"])
    links.new(tex.outputs["Color"], mul.inputs[0])
    links.new(mul.outputs[0], bsdf.inputs["Base Color"])
    ob.data.materials.append(mat)
