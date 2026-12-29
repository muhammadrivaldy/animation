"""Mango tree (pohon mangga), 6 m tall, built the way a real one grows.

    blender -b --factory-startup -P source/pohon_mangga.py -- models/pohon-mangga.glb [file.blend]

skeleton.py grows the branches, bark.py and skins.py paint the surfaces, this file builds the meshes.
The GLB carries shapes only; Remotion adds light, bark, ink, wind and ripening (PohonManggaBlender.tsx).

    Kayu      wood. UV0/UV1 = (angle / 2pi, metres along) on the nearest and second nearest branch, UV2 = their
              radii, UV3.x = share of the second one. Colour = open air, lichen, dirt.
    Daun      one triangle per leaf: base, base + length along the leaf, base + half length across it.
              Normal = the leaf mass it belongs to, colour = daylight reaching it, random, bend; UV0.x = skin.
    Gugur     fallen leaves, same encoding
    Buah_NN   where a mango hangs; scale = size, size, stalk length
    Mangga    the fruit, stalk end at the origin
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bark
import plant
import skeleton
import skins
from plant import SUN, gather, leaf_frames, new_mesh, new_object, on_line, set_color, set_uvs, tris, tube
from skeleton import UP, unit

ARGS = plant.start()
STEM = os.path.splitext(ARGS[0])[0]
FUSE = 0.032  # branches thicker than this melt into one skin

tree = skeleton.build()
rng = tree["rng"]


# ===============================================================================================================
# Wood
# ===============================================================================================================

lines = [l for l in (skeleton.resample(c, i) for i, c in enumerate(tree["chains"])) if l]

# surface roots: leave the flare, snake along the ground and dive
for k, az in enumerate((15, 78, 131, 190, 248, 305)):
    a = math.radians(az + rng.uniform(-9, 9))
    o, s = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0])
    reach, side = rng.uniform(0.65, 1.0), rng.choice([-1, 1]) * rng.uniform(0.08, 0.2)
    p = skeleton.bezier([o * 0.07 + UP * 0.46, o * 0.17 + UP * 0.17, o * reach * 0.55 + s * side + UP * 0.03, o * reach * 0.8 + s * side * 0.5 + UP * 0.012, o * reach - UP * 0.07], 0.05)
    t = np.linspace(0, 1, len(p))
    lines.append(skeleton.resample({"pos": p, "r": 0.1 * (1 - t) ** 1.2 + 0.024, "root": True, "surface": True}, 50 + k))
    lines[-1]["surface"] = True
# a pruned limb: short stub, healed over
stub = next(l for l in lines if l["root"])
i = int(np.argmin(np.abs(stub["p"][:, 2] - 0.86)))
o = unit(np.array([0.55, -0.8, 0.35]))
knot = stub["p"][i] + o * 0.2
lines.append(skeleton.resample({"pos": stub["p"][i] + o * np.linspace(0, 0.215, 6)[:, None], "r": np.array([0.075, 0.075, 0.07, 0.066, 0.064, 0.058]), "root": True}, 77))
lines[-1]["scar"] = True


def trunk_radius(l, i, ang):
    """The trunk is never round: ribs run up from the roots and fade."""
    z = l["p"][i][2]
    return 1 + 0.55 * math.exp(-max(z, 0) / 0.13) + (0.05 + 0.14 * math.exp(-max(z, 0) / 0.4)) * np.sin(ang * 5 + 0.8 + z * 0.9) + 0.035 * np.sin(ang * 3 - z * 2.1)


thick, thin = [], []
for n, l in enumerate(lines):
    big = np.nonzero(l["r"] >= FUSE)[0]
    end = int(big[-1]) + 1 if len(big) else 0
    if end >= 3:
        thick.append(tube(l, 0, end, 26 if n == 0 else 14, trunk_radius if n == 0 else None))
    else:
        end = 0
    if len(l["p"]) - max(0, end - 2) >= 2 and end < len(l["p"]):
        thin.append((l, max(0, end - 2)))

ob = new_object("Kayu", new_mesh("Kayu", *gather(thick)))
for kind, opts in (("REMESH", {"mode": "VOXEL", "voxel_size": 0.0135}), ("SMOOTH", {"factor": 0.5, "iterations": 4})):
    mod = ob.modifiers.new(kind, kind)
    for k, v in opts.items():
        setattr(mod, k, v)
skin = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
ob.modifiers.clear()

# gnarls: long swellings along the grain, plus old branch scars that bulge around a sunken eye
V = np.array([v.co for v in skin.vertices])
N = np.array([v.normal for v in skin.vertices])
bump = np.array([0.016 * noise.noise(Vector((p[0] * 7, p[1] * 7, p[2] * 2.6))) + 0.007 * noise.noise(Vector((p[0] * 24, p[1] * 24, p[2] * 8))) for p in V])
facing = [i for i in range(len(V)) if 0.5 < V[i][2] < 2.6 and N[i][1] < 0.3]
eyes = [(knot, 0.05)]
for i in rng.choice(facing, 7, replace=False):
    eyes.append((V[i], rng.uniform(0.045, 0.07)))
for eye, wide in eyes:
    d = np.linalg.norm(V - eye, axis=1) / wide
    bump += 0.017 * np.exp(-((d - 0.95) ** 2) * 3.2) - 0.012 * np.exp(-(d**2) * 5)
near_ground = np.clip(V[:, 2] / 0.1, 0.25, 1)
V = V + N * (bump * near_ground)[:, None]
skin.vertices.foreach_set("co", V.astype(np.float32).ravel())
dec = new_object("tmp", skin)
mod = dec.modifiers.new("d", "DECIMATE")
mod.ratio = 0.3
skin = bpy.data.meshes.new_from_object(dec.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bpy.data.objects.remove(dec)
skin.calc_loop_triangles()
V = np.array([v.co for v in skin.vertices])
F = np.array([t.vertices[:] for t in skin.loop_triangles])

# which branch does each face belong to? nearest two, measured from their surfaces
big_lines = [l for l in lines if (l["r"] >= FUSE * 0.8).sum() >= 3 and "scar" not in l]


mid = V[F].mean(1)
score = np.stack([on_line(l, mid)[3] - (0.3 if "surface" in l else 0) for l in big_lines], 1)
order = np.argsort(score, 1)[:, :2]
corner = V[F]  # faces x 3 x xyz
info = np.zeros((2, len(F), 3, 4))
for side in (0, 1):
    for c, l in enumerate(big_lines):
        pick = np.nonzero(order[:, side] == c)[0]
        if len(pick):
            info[side, pick] = np.stack(on_line(l, corner[pick].reshape(-1, 3)), 1).reshape(-1, 3, 4)
    turn = info[side, :, :, 0]  # keep a face on one side of the angle's wrap
    info[side, :, :, 0] = turn - np.round(turn - turn[:, :1])
roots = np.array(["surface" in l for l in big_lines])
info[..., 3] -= 0.3 * roots[order.T][..., None]
gap = (info[1, :, :, 3] - info[0, :, :, 3]) / 0.7
share = 0.5 * (1 - np.clip(gap, 0, 1) ** 2 * (3 - 2 * np.clip(gap, 0, 1)))

tv, tf, tuv = [], [], []
base = len(V)
for l, a in thin:
    sides = 7 if l["r"][a] > 0.014 else 5 if l["r"][a] > 0.0075 else 4
    v, f = tube(l, a, len(l["p"]), sides, caps=False)
    for i in range(len(l["p"]) - a - 1):
        for j in range(sides):
            quad = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
            for tri in ((0, 1, 2), (0, 2, 3)):
                tf.append([base + quad[q][0] * sides + quad[q][1] % sides for q in tri])
                tuv.append([(quad[q][1] / sides, l["s"][a + quad[q][0]], l["r"][a + quad[q][0]]) for q in tri])
    tv.append(v)
    base += len(v)
tuv = np.array(tuv)
verts = np.concatenate([V] + tv)
faces = np.concatenate([F, np.array(tf)])
flat = lambda big, small: np.concatenate([big.reshape(-1, 2), small.reshape(-1, 2)])
uv = {
    "UV0": flat(info[0, :, :, :2], tuv[..., :2]),
    "UV1": flat(info[1, :, :, :2], tuv[..., :2]),
    "UV2": flat(np.stack([info[0, :, :, 2], info[1, :, :, 2]], -1), np.stack([tuv[..., 2]] * 2, -1)),
    "UV3": flat(np.stack([share, share * 0], -1), np.zeros((*tuv.shape[:2], 2))),
}

# open air around each point (creases and undersides are darker), lichen, dirt splashed up from the ground
bvh = BVHTree.FromPolygons(V.tolist(), F.tolist())
me = new_mesh("Kayu", verts, faces)
me.shade_smooth()
normals = np.array([v.normal for v in me.vertices])
rays = unit(rng.normal(size=(14, 3)))
air = np.ones(len(verts))
for i in range(len(V)):
    n = Vector(normals[i])
    hits = 0.0
    for ray in rays:
        d = Vector(ray)
        if d.dot(n) < 0:
            d.negate()
        dist = bvh.ray_cast(Vector(verts[i]) + n * 0.006, d, 0.45)[3]
        if dist is not None:
            hits += 1 - dist / 0.45
    air[i] = 1 - hits / len(rays)
air *= np.clip(0.55 + 0.45 * np.clip(verts[:, 2] / 0.2, 0, 1), 0, 1)
damp = np.array([noise.noise(Vector((p[0] * 5.5, p[1] * 5.5, p[2] * 3.4))) for p in verts])
lichen = np.clip(0.42 + damp * 0.9 + 0.25 * normals[:, 2] + 0.12 * normals[:, 0], 0, 1)
dirt = 0.7 * np.exp(-np.maximum(verts[:, 2], 0) / 0.09)
for eye, wide in eyes:  # weathered wood in the old scars
    d = np.linalg.norm(verts - eye, axis=1) / wide
    dirt = np.maximum(dirt, 1 - np.clip((d - 0.25) / 0.55, 0, 1))
    air *= 1 - 0.45 * np.exp(-((d - 0.5) ** 2) * 9)
set_color(me, np.stack([air, lichen, dirt], 1))
set_uvs(me, uv)
ob.data = me

# ===============================================================================================================
# Leaves: whorls at every twig tip, older leaves lower and hanging
# ===============================================================================================================

pos, rad, parent, kids = tree["pos"], tree["r"], tree["parent"], tree["kids"]
shoots = [(pos[i], unit(pos[i] - pos[parent[parent[i]]]), 1.0) for i in tree["tips"] if pos[i][2] > 1.6]
crown_axis = np.array([0.05, 0.0])
extra = []
for i in range(len(pos)):  # side shoots on young wood in the outer crown
    if kids[i] and rad[i] < 0.017 and parent[i] > 0:
        out = pos[i] - skeleton.CENTRE
        reach = np.linalg.norm(out / [2.7, 2.7, 2.0])
        for _ in range(2):
            if reach > 0.5 and rng.random() < 0.2 + 0.32 * reach:
                along = unit(pos[i] - pos[parent[i]])
                d = unit(unit(np.cross(along, rng.normal(size=3))) + 0.5 * along + 0.55 * unit(out) + 0.15 * UP)
                tip = pos[i] + d * rng.uniform(0.09, 0.2)
                shoots.append((tip, d, 0.92))
                extra.append((pos[i], tip))

GOLDEN = math.radians(137.5)
base, direction, up, size, age, whorl = [], [], [], [], [], []
for w, (p, d, vigour) in enumerate(shoots):
    count = rng.integers(9, 15)
    a0 = rng.uniform(0, 6.28)
    u = unit(np.cross(d, [0.3, 0.5, 0.81]))
    v = np.cross(d, u)
    for k in range(count):
        old = k / (count - 1)  # 0 youngest, at the tip
        a = a0 + k * GOLDEN + rng.normal(0, 0.15)
        lift = math.radians(28 + 70 * old + rng.normal(0, 8))
        way = math.cos(lift) * d + math.sin(lift) * (math.cos(a) * u + math.sin(a) * v)
        way = unit(way - UP * (0.22 + 0.42 * old))
        base.append(p - d * (0.115 * old))
        direction.append(way)
        flat_up = UP - way * way.dot(UP)
        roll = unit(flat_up + 0.35 * unit(p - skeleton.CENTRE) + rng.normal(0, 0.22, 3))
        up.append(unit(roll - way * way.dot(roll)))
        size.append(vigour * (0.2 + 0.13 * math.sin(math.pi * min(1, old * 0.75 + 0.2))) * rng.uniform(0.85, 1.18))
        age.append(old)
        whorl.append(w)
base, direction, up, size, age, whorl = map(np.array, (base, direction, up, size, age, whorl))
middle = base + direction * (size * 0.5)[:, None]

# leaf density on a grid: gives the daylight each leaf gets, and which way its mass of leaves faces
CELL, LOW = 0.12, np.array([-3.9, -3.9, 0.6])
grid = np.zeros((65, 65, 52))
where = lambda p: tuple(np.clip(((p - LOW) / CELL).astype(int), 0, np.array(grid.shape) - 1).T)
np.add.at(grid, where(middle), size**2 * 0.16 / CELL**2)


def blur(g, times):
    for _ in range(times):
        for ax in range(3):
            g = 0.5 * g + 0.25 * (np.roll(g, 1, ax) + np.roll(g, -1, ax))
    return g


soft_grid = blur(grid, 1)


def shade_from(points, way):
    total = np.zeros(len(points))
    for k in range(1, 24):
        total += soft_grid[where(points + way * CELL * (k + 0.3))]
    return np.exp(-0.5 * total)


sunlight = shade_from(middle, SUN)
sky = np.mean([shade_from(middle, unit(np.array(w, float))) for w in ((0, 0, 1), (1, 0, 0.5), (-1, 0, 0.5), (0, 1, 0.5), (0, -1, 0.5), (0.5, -1, -0.2))], 0)
slope = np.stack(np.gradient(blur(grid, 5)), -1)[where(middle)]
mass = unit(-unit(slope) + 0.45 * unit((middle - skeleton.CENTRE) / [2.7, 2.7, 2.2]) + 0.12 * UP)
daylight = np.clip(0.55 * sky / np.quantile(sky, 0.97) + 0.45 * sunlight, 0, 1)

# skins go by whorl: a few shoots flush copper, tired and spotted leaves are the older, shaded ones
kind = lambda name: [i for i, k in enumerate(skins.KINDS) if k == name]
flushing = {w for w, (p, d, _) in enumerate(shoots) if p[2] > 3.2 and np.linalg.norm((p - skeleton.CENTRE) / [2.75, 2.75, 2.2]) > 0.72 and noise.noise(Vector(p * 1.1)) > 0.3 and rng.random() < 0.55}
skin_of = []
for i in range(len(base)):
    if whorl[i] in flushing and age[i] < 0.75:
        choice = "flush"
    else:
        w = {"plain": 6.4, "dots": 1.6 + 1.6 * age[i], "spots": 0.5 + 1.1 * age[i], "yellow": 0.05 + 0.45 * age[i] ** 3, "burnt": 0.1 + 0.5 * age[i] ** 2}
        p = np.array(list(w.values()))
        choice = list(w)[rng.choice(len(p), p=p / p.sum())]
    skin_of.append(rng.choice(kind(choice)))
skin_of = np.array(skin_of)
is_flush = np.isin(skin_of, kind("flush"))
size = np.where(is_flush, size * 0.8, size)


bend = np.clip(0.35 + 0.35 * age + rng.normal(0, 0.12, len(base)) + 0.2 * is_flush, 0, 1)
leaves = leaf_frames("Daun", base, direction, up, size, mass, daylight, skin_of, bend, rng)

# fallen leaves around the trunk
n = 70
a, d = rng.uniform(0, 6.28, n), 0.35 + 2.3 * rng.random(n) ** 0.8
turn = rng.uniform(0, 6.28, n)
fdir = unit(np.stack([np.cos(turn), np.sin(turn), rng.uniform(0.0, 0.12, n)], 1))
fup = unit(np.stack([rng.normal(0, 0.12, n), rng.normal(0, 0.12, n), np.ones(n)], 1))
fup = unit(fup - fdir * (fup * fdir).sum(1, keepdims=True))
fskin = rng.choice(kind("dry") * 4 + kind("yellow") + kind("burnt"), n)
fallen = leaf_frames("Gugur", np.stack([np.cos(a) * d, np.sin(a) * d, np.full(n, 0.018)], 1), fdir, fup, rng.uniform(0.16, 0.25, n), np.tile(UP, (n, 1)), rng.uniform(0.75, 1, n), fskin, rng.uniform(0.0, 0.1, n), rng)

# ===============================================================================================================
# Fruit: one to three mangoes on each long, drooping flower stalk
# ===============================================================================================================

outer = [i for i, (p, d, _) in enumerate(shoots) if 1.9 < p[2] < 4.3 and np.hypot(*(p[:2] - crown_axis)) > 1.35]
rng.shuffle(outer)
hung, stalks = [], []
open_below = lambda p: soft_grid[where(np.array([p - UP * 0.3, p - UP * 0.45, p - UP * 0.6]))].sum()
for i in sorted(outer, key=lambda i: open_below(shoots[i][0]) + 0.25 * rng.random()):
    p, d, _ = shoots[i]
    if any(np.linalg.norm(p - q) < 0.55 for q, *_ in stalks):
        continue
    out = unit(np.array([d[0], d[1], 0]) + 0.5 * unit(np.append(p[:2], 0)))
    drop = rng.uniform(0.22, 0.4)
    end = p + out * rng.uniform(0.1, 0.17) - UP * drop
    stalks.append((p, end, out, drop))
    if len(stalks) == 15:
        break
fruits, hanging, bunch = [], [], []
SPREAD = 0.17  # wider than a mango, so fruit in a bunch touch but never cut into each other
for b, (p, end, out, drop) in enumerate(stalks):
    s = np.cross(out, UP)
    main = skeleton.bezier([p, p + out * 0.09 + UP * 0.015, end + UP * drop * 0.55 - out * 0.015, end], 0.03)
    hanging.append((main, len(fruits)))
    for k in range(rng.choice([1, 2, 2, 3])):
        turn, at = k * 2.2 + rng.uniform(0, 0.5), end
        if k:
            away = out * math.cos(turn) + s * math.sin(turn)
            fork = main[int(len(main) * (0.72 - 0.16 * k))]
            at = np.array([end[0], end[1], end[2] + 0.04 * k]) + away * SPREAD
            at[2] = min(at[2], fork[2] - 0.05)
            hanging.append((skeleton.bezier([fork, fork + away * SPREAD * 0.5 - UP * 0.012, at + UP * max(0.02, (fork[2] - at[2]) * 0.55) - away * 0.018, at], 0.025), len(fruits)))
        bunch.append(b)
        fruits.append((at, rng.uniform(0.62, 0.74), 0.04 + 0.07 * k + rng.uniform(0, 0.03)))
# fruit appears in mixed order; a bunch's shared stalk must come with whichever of its mangoes is first
order = rng.permutation(len(fruits)).tolist()
turn_of = {f: i for i, f in enumerate(order)}
mains = [n for n, (_, f) in enumerate(hanging) if f in {0} | {b for b in range(len(fruits)) if bunch[b] != bunch[b - 1]}]
first_turn = [min(turn_of[b] for b in range(len(fruits)) if bunch[b] == bunch[f]) if n in mains else turn_of[f] for n, (_, f) in enumerate(hanging)]
for i, f in enumerate(order):
    at, k, length = fruits[f]
    hook = new_object(f"Buah_{i:02d}", None, at)
    hook.rotation_euler.z = rng.uniform(0, 6.28)
    hook.scale = (k, k, length)
    hook.empty_display_size = 0.04

# side shoots and fruit stalks join the wood as fine twigs
tv, tf, tuvs, twig_state, base_i = [], [], [], [], len(me.vertices)  # lichen = 1 on thin wood marks a fruit stalk, its dirt = when it appears
STALK_R = 0.0046
for pts, stalk, turn in [(np.array(q), False, 0) for q in extra] + [(q, True, first_turn[n]) for n, (q, _) in enumerate(hanging)]:
    r = np.full(len(pts), STALK_R) if stalk else np.linspace(0.0062, 0.0045, len(pts))
    l = skeleton.resample({"pos": pts, "r": r, "root": True, "gap": 0.025 if stalk else 0.055}, 1)
    v, f = tube(l, 0, len(l["p"]), 5, caps=False)
    for q in f:
        for tri in ((0, 1, 2), (0, 2, 3)):
            tf.append([base_i + q[c] for c in tri])
            tuvs.append([((q[c] % 5) / 5, l["s"][q[c] // 5], l["r"][q[c] // 5]) for c in tri])
    tv.append(v)
    twig_state += [[1.0, 1.0 if stalk else 0.1, (turn + 0.5) / 64 if stalk else 0.0]] * len(v)
    base_i += len(v)
tuvs = np.array(tuvs)
colors = np.empty(len(me.vertices) * 4, np.float32)
me.color_attributes["Color"].data.foreach_get("color", colors)
more = np.concatenate(tv)
all_verts, all_faces = np.concatenate([verts, more]), np.concatenate([faces, np.array(tf)])
wood = new_mesh("Kayu", all_verts, all_faces)
wood.shade_smooth()
set_color(wood, np.concatenate([colors.reshape(-1, 4)[:, :3], np.array(twig_state)]))
join = lambda name, small: np.concatenate([uv[name], small.reshape(-1, 2)])
set_uvs(wood, {
    "UV0": join("UV0", tuvs[..., :2]),
    "UV1": join("UV1", tuvs[..., :2]),
    "UV2": join("UV2", np.stack([tuvs[..., 2]] * 2, -1)),
    "UV3": join("UV3", np.zeros((*tuvs.shape[:2], 2))),
})
ob.data = wood

bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=30, radius=1)
mango = bpy.context.object
mango.name = mango.data.name = "Mangga"
for v in mango.data.vertices:
    n = v.co.normalized()
    k = (1 - n.z) / 2  # 0 stalk, 1 tip
    x = n.x * 0.108 * (1.14 - 0.3 * k) + 0.055 * k * k - 0.012 * (1 - k)  # full shoulder, curved belly
    x += 0.007 * math.exp(-(((k - 0.8) / 0.16) ** 2)) * max(0.0, n.x)  # the little beak above the tip
    z = n.z * 0.15 - 0.15 - 0.022 * math.exp(-((k / 0.05) ** 2))  # dimple where the stalk sits
    v.co = Vector((x, n.y * 0.09 * (1.1 - 0.22 * k), z))
mango.data.shade_smooth()

# ===============================================================================================================
# Painted surfaces and export
# ===============================================================================================================


BLADE = np.array([(0, 0.012, 0.0), (0.07, 0.031, 0.0), (0.18, 0.068, 0.0), (0.33, 0.098, 0.0), (0.5, 0.107, 0.0), (0.67, 0.093, 0.0), (0.83, 0.056, 0.0), (0.94, 0.021, 0.0), (1, 0.003, 0.0)])  # keep equal to leafBlade in PohonManggaBlender.tsx
daun = plant.save_skin(STEM, "daun", skins.leaf_atlas(lambda u: np.interp(u, BLADE[:, 0], BLADE[:, 1])))
bark_color, bark_relief = bark.paint()
kulit = plant.save_skin(STEM, "kulit", bark_color)
plant.save_skin(STEM, "kulit-relief", bark_relief)
plant.save_skin(STEM, "buah-muda", skins.mango_skin(False))
matang = plant.save_skin(STEM, "buah-matang", skins.mango_skin(True))

bpy.ops.export_scene.gltf(
    filepath=ARGS[0], export_format="GLB", export_materials="NONE", export_vertex_color="ACTIVE",
    export_animations=False, export_yup=True,
)
print("TREE wood", tris(wood), "leaves", len(base), "whorls", len(shoots), "flush", int(is_flush.sum()), "fruit", len(fruits), "mango", tris(mango.data))

if len(ARGS) > 1:
    import viewer

    viewer.save(ARGS[1], wood=ob, leaves=(leaves, fallen), mango=mango, blade=BLADE, images={"daun": daun, "kulit": kulit, "matang": matang}, tile=(bark.TILE_W, bark.TILE_L), atlas=skins)
