"""Shared by every plant script: meshes, branches melted into one skin, bark coordinates, baked shade, leaf shade,
leafy twigs, painted images and export. The TypeScript side of this data layout is plantKit.tsx.

Wood ("wood_uvs"): UV0/UV1 = (angle / 2pi, metres along) on the nearest and second nearest branch, UV2 = their radii,
UV3.x = share of the second one. Vertex colour = open air, lichen, dirt.
Custom vertex data is written with `set_data`; its name starts with "_" and it is already in three.js axes.
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

import skeleton
from skeleton import UP, unit

SCENE = bpy.context.scene
SUN = unit(np.array([11.0, -15.0, 21.0]))  # the scenes' sun, in Blender axes


def start():
    """Empty file; returns the arguments after `--`."""
    global SCENE
    bpy.ops.wm.read_factory_settings(use_empty=True)
    SCENE = bpy.context.scene
    return sys.argv[sys.argv.index("--") + 1 :]


def new_object(name, data, at=(0, 0, 0)):
    ob = bpy.data.objects.new(name, data)
    ob.location = at
    SCENE.collection.objects.link(ob)
    return ob


def new_mesh(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(verts).tolist(), [], [tuple(int(i) for i in f) for f in faces])
    me.update()
    return me


def set_color(me, rgb):
    layer = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    layer.data.foreach_set("color", np.concatenate([np.clip(rgb, 0, 1), np.ones((len(rgb), 1))], 1).astype(np.float32).ravel())


def set_uvs(me, layers):
    for name, uv in layers.items():
        me.uv_layers.new(name=name).data.foreach_set("uv", np.asarray(uv, np.float32).ravel())


def set_data(me, name, values):
    """Extra data per vertex: one number, or a vector given in Blender axes."""
    values = np.asarray(values, np.float32)
    if values.ndim == 1:
        me.attributes.new("_" + name, "FLOAT", "POINT").data.foreach_set("value", values)
    else:
        me.attributes.new("_" + name, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.stack([values[:, 0], values[:, 2], -values[:, 1]], 1).ravel())


def tube(l, a, b, sides, shape=None, caps=True):
    ang = np.linspace(0, math.tau, sides, endpoint=False)
    verts = []
    for i in range(a, b):
        r = l["r"][i] * (shape(l, i, ang) if shape else np.ones(sides))
        verts.append(l["p"][i] + (np.cos(ang) * r)[:, None] * l["n"][i] + (np.sin(ang) * r)[:, None] * l["b"][i])
    faces = []
    for i in range(b - a - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j))
    if caps:
        faces += [tuple(reversed(range(sides))), tuple((b - a - 1) * sides + j for j in range(sides))]
    return np.concatenate(verts), faces


def gather(parts):
    verts, faces, base = [], [], 0
    for v, f in parts:
        verts.append(v)
        faces += [tuple(base + i for i in q) for q in f]
        base += len(v)
    return np.concatenate(verts), faces


def fuse(parts, voxel, smooth=4, bumps=None, keep=0.3):
    """Melts overlapping closed tubes into one skin. `bumps(V, N)` returns how far to push each vertex outwards."""
    ob = new_object("tmp", new_mesh("tmp", *gather(parts)))
    for kind, opts in (("REMESH", {"mode": "VOXEL", "voxel_size": voxel}), ("SMOOTH", {"factor": 0.5, "iterations": smooth})):
        mod = ob.modifiers.new(kind, kind)
        for k, v in opts.items():
            setattr(mod, k, v)
    skin = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    V = np.array([v.co for v in skin.vertices])
    if bumps:
        V = V + np.array([v.normal for v in skin.vertices]) * bumps(V)[:, None]
        skin.vertices.foreach_set("co", V.astype(np.float32).ravel())
    ob.data = skin
    ob.modifiers.new("d", "DECIMATE").ratio = keep
    skin = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    skin.calc_loop_triangles()
    return np.array([v.co for v in skin.vertices]), np.array([t.vertices[:] for t in skin.loop_triangles])


def on_line(l, pts):
    d = np.linalg.norm(pts[:, None] - l["p"][None], axis=2)
    i = d.argmin(1)
    rel = pts - l["p"][i]
    along = (rel * l["t"][i]).sum(1)
    ang = np.arctan2((rel * l["b"][i]).sum(1), (rel * l["n"][i]).sum(1)) / math.tau
    over = np.maximum(np.abs(along) - 0.05, 0)  # past the end of the branch
    return ang, l["s"][i] + along, l["r"][i], d[np.arange(len(pts)), i] / l["r"][i] + over * 20


def wood_uvs(V, F, lines):
    """Bark coordinates of the melted skin `V, F` on the two nearest of `lines`, per face corner."""
    mid = V[F].mean(1)
    order = np.zeros((len(F), 2), int)
    for lo in range(0, len(F), 20000):
        order[lo : lo + 20000] = np.argsort(np.stack([on_line(l, mid[lo : lo + 20000])[3] for l in lines], 1), 1)[:, :2]
    corner, info = V[F], np.zeros((2, len(F), 3, 4))
    for side in (0, 1):
        for c, l in enumerate(lines):
            pick = np.nonzero(order[:, side] == c)[0]
            if len(pick):
                info[side, pick] = np.stack(on_line(l, corner[pick].reshape(-1, 3)), 1).reshape(-1, 3, 4)
        turn = info[side, :, :, 0]  # keep a face on one side of the angle's wrap
        info[side, :, :, 0] = turn - np.round(turn - turn[:, :1])
    gap = np.clip((info[1, :, :, 3] - info[0, :, :, 3]) / 0.7, 0, 1)
    share = 0.5 * (1 - gap**2 * (3 - 2 * gap))
    flat = lambda a: a.reshape(-1, 2)
    return {"UV0": flat(info[0, :, :, :2]), "UV1": flat(info[1, :, :, :2]), "UV2": flat(np.stack([info[0, :, :, 2], info[1, :, :, 2]], -1)), "UV3": flat(np.stack([share, share * 0], -1))}


def tube_skin(l, a, sides, start=0):
    """A thin open tube along line `l` from ring `a`, as vertices, triangles and wood_uvs."""
    v, f = tube(l, a, len(l["p"]), sides, caps=False)
    tris, uv = [], []
    for i in range(len(l["p"]) - a - 1):
        for j in range(sides):
            quad = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
            for tri in ((0, 1, 2), (0, 2, 3)):
                tris.append([start + quad[q][0] * sides + quad[q][1] % sides for q in tri])
                uv.append([(quad[q][1] / sides, l["s"][a + quad[q][0]], l["r"][a + quad[q][0]]) for q in tri])
    uv = np.array(uv, float).reshape(-1, 3)
    return v, np.array(tris).reshape(-1, 3), {"UV0": uv[:, :2], "UV1": uv[:, :2], "UV2": uv[:, [2, 2]], "UV3": uv[:, :2] * 0}


def join(pieces):
    """Joins (vertices, triangles, uvs) pieces whose triangles count from 0."""
    base = np.cumsum([0] + [len(p[0]) for p in pieces[:-1]])
    return (
        np.concatenate([p[0] for p in pieces]),
        np.concatenate([p[1] + b for p, b in zip(pieces, base)]),
        {k: np.concatenate([p[2][k] for p in pieces]) for k in pieces[0][2]},
    )


def open_air(V, F, points, normals, reach, rng, rays=12):
    """1 in the open, towards 0 in creases: rays that hit the surface (V, F) within `reach` metres."""
    bvh = BVHTree.FromPolygons(V.tolist(), F.tolist())
    dirs = unit(rng.normal(size=(rays, 3)))
    air = np.ones(len(points))
    for i, (p, n) in enumerate(zip(points, normals)):
        n = Vector(n)
        origin, hits = Vector(p) + n * reach * 0.014, 0.0
        for d in dirs:
            d = Vector(d if n.dot(Vector(d)) > 0 else -d)
            dist = bvh.ray_cast(origin, d, reach)[3]
            if dist is not None:
                hits += 1 - dist / reach
        air[i] = 1 - hits / rays
    return air


def lumps(points, *freq, shift=0.0):
    """Smooth noise, about -1..1, at each point; `freq` per axis."""
    return np.array([noise.noise(Vector((p[0] * freq[0] + shift, p[1] * freq[1], p[2] * freq[2]))) for p in points])


class Foliage:
    """How much light reaches a leaf, and which way its leaf mass faces, from a coarse grid of leaf area."""

    def __init__(self, middles, areas, cell):
        self.cell, self.low = cell, middles.min(0) - cell * 4
        self.grid = np.zeros(tuple(((middles.max(0) + cell * 4 - self.low) / cell).astype(int) + 1))
        np.add.at(self.grid, self.where(middles), areas / cell**2)
        self.soft = self.blur(1)

    def where(self, p):
        return tuple(np.clip(((p - self.low) / self.cell).astype(int), 0, np.array(self.grid.shape) - 1).T)

    def blur(self, times):
        g = self.grid
        for _ in range(times):
            for ax in range(3):
                g = 0.5 * g + 0.25 * (np.roll(g, 1, ax) + np.roll(g, -1, ax))
        return g

    def reaching(self, points, way, k=0.5):
        total = np.zeros(len(points))
        for i in range(1, int(max(self.grid.shape)) // 2):
            at = points + way * self.cell * (i + 0.3)
            inside = ((at > self.low) & (at < self.low + self.cell * np.array(self.grid.shape))).all(1)
            total += self.soft[self.where(at)] * inside
        return np.exp(-k * total)

    def daylight(self, points, k=0.5):
        ways = ((0, 0, 1), (1, 0, 0.5), (-1, 0, 0.5), (0, 1, 0.5), (0, -1, 0.5), (0.5, -1, -0.2))
        sky = np.mean([self.reaching(points, unit(np.array(w, float)), k) for w in ways], 0)
        return np.clip(0.55 * sky / np.quantile(sky, 0.97) + 0.45 * self.reaching(points, SUN, k), 0, 1)

    def facing(self, points, blur=5):
        return -unit(np.stack(np.gradient(self.blur(blur)), -1)[self.where(points)])


def leaf_frames(name, base, direction, up, size, mass, light, skin, bend, rng, group=0.5):
    """One triangle per leaf: base, base + length along it, base + half length across it. Normal = the leaf mass it
    belongs to; colour = daylight, random, bend; UV0 = skin / 16, group."""
    side = np.cross(up, direction)
    n = len(base)
    verts = np.stack([base, base + direction * size[:, None], base + side * (size * 0.5)[:, None]], 1).reshape(-1, 3)
    me = new_mesh(name, verts, np.arange(n * 3).reshape(-1, 3))
    set_color(me, np.repeat(np.stack([light, rng.random(n), bend], 1), 3, 0))
    set_uvs(me, {"UV0": np.repeat(np.stack([(skin + 0.5) / 16, np.broadcast_to(np.asarray(group, float), n)], 1), 3, 0)})
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(np.repeat(mass, 3, 0).tolist())
    return new_object(name, me)


def sprig(name, shape, leaves, twig=0.006):
    """One leafy twig, unit length along +x with z up: what an instance of leaf_frames looks like.
    shape = [(along, half width)] of a leaf; leaves = [(base, direction, up, length)]. UV0 = along, side.
    _part = leaf number, _out = outwards at the leaf edges (for the ink)."""
    V, F, uv, part, out = [], [], [], [], []
    for n, (at, d, u, size) in enumerate(leaves):
        at, d = np.array(at, float), unit(np.array(d, float))
        u = unit(np.array(u, float) - d * d.dot(u))
        side = np.cross(u, d)
        first = len(V)
        for i, (a, w) in enumerate(shape):
            for v in (-1, 0, 1):
                V.append(at + size * (d * a + u * (abs(v) * w * 0.34 - 0.16 * a * a) + side * v * w))
                uv.append((a, v * 0.5 + 0.5))
                part.append(n)
                out.append(side * v + d * (a - 0.5) * 2)
            if i:
                for j in (0, 1):
                    q = first + (i - 1) * 3 + j
                    F += [(q, q + 3, q + 4), (q, q + 4, q + 1)]
    first = len(V)  # the twig itself: a thin strip, coloured like a midrib
    for x in (0, 0.45, 0.9):
        for s in (-1, 1):
            V.append(np.array([x, s * twig * (1 - 0.6 * x), 0.0]))
            uv.append((0.4, 0.5))
            part.append(15)
            out.append(np.array([0, s, 0.0]))
    F += [(first, first + 2, first + 3), (first, first + 3, first + 1), (first + 2, first + 4, first + 5), (first + 2, first + 5, first + 3)]
    me = new_mesh(name, V, F)
    set_uvs(me, {"UV0": np.array(uv)[np.array(F).ravel()]})
    set_data(me, "part", np.array(part, float))
    set_data(me, "out", np.array(out))
    me.shade_smooth()
    return new_object(name, me)


def save_skin(stem, name, rgb):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h)
    img.pixels.foreach_set(np.dstack([np.clip(rgb, 0, 1), np.ones((h, w))]).astype(np.float32).ravel())
    img.filepath_raw = f"{stem}-{name}.png"
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_materials="NONE", export_vertex_color="ACTIVE", export_attributes=True, export_animations=False, export_yup=True)


class Sheets:
    """Builds one mesh from smooth grids of points: culms, sheaths, blades, fruit. Every vertex carries a UV (v up),
    three numbers of state as its colour, a radius `_r` (for the ink's width) and any extra data."""

    def __init__(self):
        self.P, self.N, self.UV, self.C, self.F, self.data, self.count = [], [], [], [], [], {}, 0

    def grid(self, P, UV, state, r, wrap=False, flip=False, normals=None, **data):
        """P: rows x columns x 3. The front side is where (next column) x (next row) points. wrap: the last column
        repeats the first one."""
        P = np.asarray(P, float)
        m, n = P.shape[:2]
        if normals is None:
            across = np.gradient(P, axis=1)
            if wrap:
                across[:, 0] = across[:, -1] = (P[:, 1] - P[:, -2]) / 2
            normals = unit(np.cross(across, np.gradient(P, axis=0)))
        q = np.arange(m * n).reshape(m, n) + self.count
        F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4)
        full = lambda x, k: np.broadcast_to(np.asarray(x, float), (m, n, k)).reshape(-1, k)
        self.P.append(P.reshape(-1, 3))
        self.N.append((-normals if flip else normals).reshape(-1, 3))
        self.F.append(F[:, ::-1] if flip else F)
        self.UV.append(full(UV, 2))
        self.C.append(full(state, 3))
        for k, x in {**data, "r": r}.items():
            x = np.asarray(x, float)
            x = np.broadcast_to(x, (m, n, 3)).reshape(-1, 3) if x.ndim and x.shape[-1] == 3 and x.ndim != 2 else np.broadcast_to(x, (m, n)).reshape(-1)
            self.data.setdefault(k, []).append(x)
        self.count += m * n

    def tube(self, p, t, n, r, U, V, state, sides=8, shape=None, **data):
        """Tube through points p with tangents t, normals n and radii r. U: turns of the picture, V: per ring."""
        ang = np.linspace(0, math.tau, sides + 1)
        r = np.asarray(r, float)[:, None] * (shape if shape is not None else 1)
        r = np.broadcast_to(r, (len(p), sides + 1))
        P = p[:, None] + (np.cos(ang) * r)[..., None] * n[:, None] + (np.sin(ang) * r)[..., None] * np.cross(t, n)[:, None]
        UV = np.stack(np.broadcast_arrays(np.linspace(0, 1, sides + 1)[None] * U, np.asarray(V, float)[:, None]), -1)
        state = np.asarray(state, float)
        self.grid(P, UV, state[:, None] if state.ndim == 2 else state, r, wrap=True, **{k: np.asarray(x)[:, None] if np.ndim(x) else x for k, x in data.items()})
        return P

    def build(self, name):
        F, uv = np.concatenate(self.F), np.concatenate(self.UV)
        me = new_mesh(name, np.concatenate(self.P), F)
        set_uvs(me, {"UV0": uv[F.ravel()]})
        set_color(me, np.concatenate(self.C))
        for k, x in self.data.items():
            set_data(me, k, np.concatenate(x))
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(np.concatenate(self.N).tolist())
        return new_object(name, me)


def mound(name, size, height):
    """Uneven raised soil about 1.6 x `size` metres in radius, darker near the middle."""
    m, n = 22, 64
    rr, ang = np.linspace(0, 1, m)[:, None], np.linspace(0, math.tau, n + 1)[None]
    edge = (1.62 + 0.14 * np.sin(ang * 3 + 1) + 0.09 * np.sin(ang * 7 + 2) + 0.05 * np.sin(ang * 13)) * size
    x, y = rr * edge * np.cos(ang) * 1.12, rr * edge * np.sin(ang) * 0.95
    flat = np.stack([x, y, x * 0], -1).reshape(-1, 3)
    rough = (0.05 * lumps(flat, 2.6, 2.6, 1) + 0.03 * lumps(flat, 8, 8, 1, shift=5)).reshape(x.shape) * height / 0.17
    z = height * (1 - rr**2.2) + rough * (1 - rr**4) - 0.03 * rr**6
    soil = Sheets()
    soil.grid(np.stack([x, y, z], -1), np.stack([x / 1.6, y / 1.6], -1), np.stack(np.broadcast_arrays(0.62 + 0.38 * rr**1.5, 0.5, 0.0 * z), -1), 0.0, wrap=True, flip=True)
    return soil.build(name)


tris = lambda m: sum(len(p.vertices) - 2 for p in m.polygons)
