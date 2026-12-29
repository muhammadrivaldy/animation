"""Beringin (Ficus benjamina), 11 m tall, the kind that stands on an alun-alun.

    blender -b --factory-startup -P source/pohon_beringin.py -- models/pohon-beringin.glb [file.blend]

The trunk is what it is in life: aerial roots that reached the ground and grew together. Data layout: plant.py.

    Kayu      trunk, limbs, surface roots, twigs
    Akar      hanging roots. _tumbuh = (height it hangs from, how late it grows, thin radius)
    Ranting   one leafy twig;  Daun / Gugur  where the twigs and the fallen leaves are
"""
import math
import os
import sys

import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint
import plant
import skeleton
from bark import cells, noise, rgb, step
from skeleton import UP, unit

ARGS = plant.start()
STEM = os.path.splitext(ARGS[0])[0]
TILE = (0.8, 1.6)
FUSE = 0.06

t = skeleton.Tree(21)
rng = t.rng
polar = lambda az, r: np.array([math.cos(az) * r, math.sin(az) * r, 0.0])

# --- skeleton: a short trunk, wide low limbs, then branches that fill a broad dome ------------------------------

trunk = t.path([(0, 0, -0.3), (0.05, 0, 0.8), (-0.05, 0.05, 1.8), (0.05, 0, 2.7)], -1, 0.2)
lead = t.path([t.pos[trunk[-1]], (0.3, 0.1, 3.8), (0.1, 0.35, 5.0), (0.4, 0.1, 6.4), (0.2, 0.0, 7.8)], trunk[-1], 0.2)
at = lambda ids, z: min(ids, key=lambda i: abs(t.pos[i][2] - z))
limbs = []
for k, (z, az, out, rise, bend) in enumerate((
    (2.2, 200, 4.6, 2.9, 0.5), (2.4, 338, 4.7, 2.7, -0.5), (2.6, 95, 4.3, 3.0, 0.5), (2.6, 268, 4.0, 3.1, -0.5),
    (3.1, 30, 4.0, 3.4, 0.4), (3.4, 150, 4.0, 3.5, -0.5), (3.9, 305, 3.6, 3.6, 0.5), (4.6, 230, 3.0, 3.6, 0.4), (5.2, 60, 2.8, 3.5, -0.4),
)):
    a = math.radians(az)
    o, s = polar(a, 1), polar(a + math.pi / 2, 1)
    start = at(trunk + lead, z)
    p = t.pos[start]
    limbs += t.path([p, p + o * out * 0.22 + UP * rise * 0.3 + s * bend * 0.2, p + o * out * 0.5 + UP * rise * 0.5 + s * bend, p + o * out * 0.78 + UP * rise * 0.66 + s * bend * 0.4, p + o * out + UP * rise * 0.98 + s * bend], start, 0.2)[2:]

CENTRE = np.array([0.0, 0.0, 6.0])
phase = rng.uniform(0, 6.28, 5)


def reach_of(p):
    d = p - CENTRE
    size = np.where(d[:, 2:3] > 0, [[6.4, 6.4, 4.9]], [[6.4, 6.4, 2.5]])
    n = unit(d / size)
    lobes = 0.07 * np.sin(n[:, 0] * 4.3 + phase[0]) * np.sin(n[:, 1] * 4.1 + phase[1]) + 0.05 * np.sin(n[:, 2] * 6 + n[:, 0] * 4 + phase[2])
    lobes += 0.045 * np.sin(n[:, 1] * 11 + phase[3]) * np.sin(n[:, 0] * 10 + n[:, 2] * 7 + phase[4])
    return ((np.abs(d / size) ** 2.1).sum(1) ** (1 / 2.1)) / (1 + lobes)


p = rng.uniform([-7.5, -7.5, 3.4], [7.5, 7.5, 11.6], (40000, 3))
q = reach_of(p)
floor = 5.2 - 0.24 * np.hypot(p[:, 0], p[:, 1]) + 0.25 * np.sin(p[:, 0] * 1.7 + phase[0]) * np.sin(p[:, 1] * 1.9)
light = p[(q < 1) & (q > 0.45) & (p[:, 2] > floor) & (rng.random(len(p)) < 0.2 + 0.8 * q**2)][:2500]
skeleton.grow(t, lead[6:] + limbs, light, step=0.22, sees=2.3, reached=0.46, rounds=90)
tree = skeleton.finish(t, len(trunk), tip=0.011, base=0.5, power=2.25)
pos, rad, parent, kids = tree["pos"], tree["r"], tree["parent"], tree["kids"]
lines = [l for l in (skeleton.resample({**c, "gap": 0.12 if c["r"].max() > 0.05 else 0.16}, i) for i, c in enumerate(tree["chains"])) if l]
trunk_line = lines[0]

# --- the trunk's stems: roots that came down, thickened and fused, leaning and crossing ---------------------------


def line(points, r, spacing, seed, **mark):
    p = skeleton.bezier(points, spacing)
    k = np.linspace(0, 1, len(p))
    l = skeleton.resample({"pos": p, "r": np.interp(k, np.linspace(0, 1, len(r)), r), "root": True, "gap": spacing}, seed)
    return {**l, **mark}


stems = []
for k in range(26):
    a = k / 26 * math.tau + rng.normal(0, 0.12)
    drift, foot, r = rng.normal(0, 0.45), rng.uniform(0.74, 1.12), rng.uniform(0.085, 0.21)
    top = rng.uniform(2.5, 3.5)
    stems.append(line(
        [polar(a, foot * 1.18) - UP * 0.25, polar(a, foot) + UP * 0.35, polar(a + drift * 0.4, foot * 0.8) + UP * top * 0.36, polar(a + drift, 0.6) + UP * top * 0.7, polar(a + drift * 1.3, 0.2) + UP * top],
        [r * 1.5, r * 1.12, r, r * 0.9, r * 0.55], 0.1, 100 + k))
roots = []
for k in range(15):
    a = k / 15 * math.tau + rng.normal(0, 0.14)
    far, bend, r = rng.uniform(1.9, 3.4), rng.choice([-1, 1]) * rng.uniform(0.15, 0.45), rng.uniform(0.1, 0.19)
    side = polar(a + math.pi / 2, 1)
    mid = polar(a, far * 0.62) + side * bend + UP * 0.05
    roots.append(line([polar(a, 0.7) + UP * 0.65, polar(a, 1.05) + UP * 0.2, mid, polar(a, far * 0.85) + side * bend * 0.4 + UP * 0.02, polar(a, far) - side * bend * 0.3 - UP * 0.17], [r * 1.25, r, r * 0.62, r * 0.4, r * 0.25], 0.08, 200 + k, surface=True))
    if k % 2:
        end = mid + polar(a - math.copysign(0.75, bend), far * 0.5)
        end[2] = -0.13
        roots.append(line([mid - polar(a, 0.12), (mid + end) / 2 * [1, 1, 0] + UP * 0.03, end], [r * 0.5, r * 0.4, r * 0.2], 0.08, 230 + k, surface=True))

ribs = lambda l, i, ang: 1 + 0.05 * np.sin(ang * 5 + l["s"][i] * 0.7) + 0.04 * np.sin(ang * 3 - l["s"][i] * 1.1)
thick, thin = [], []
for n, l in enumerate(lines):
    big = np.nonzero(l["r"] >= FUSE)[0]
    end = int(big[-1]) + 1 if len(big) else 0
    if end >= 3:
        thick.append(plant.tube(l, 0, end, 22 if n == 0 else 14, ribs))
    else:
        end = 0
    if end < len(l["p"]) - 1:
        thin.append((l, max(0, end - 2)))
thick += [plant.tube(l, 0, len(l["p"]), 14, ribs) for l in stems + roots]


def knots(V):
    out = 0.028 * plant.lumps(V, 3, 3, 1.1) + 0.012 * plant.lumps(V, 11, 11, 3, shift=7)
    return out * np.clip(V[:, 2] / 0.15, 0.2, 1)


V, F = plant.fuse(thick, 0.031, 2, knots, 0.34)
big_lines = [l for l in lines if (l["r"] >= FUSE * 0.8).sum() >= 3] + stems + roots
pieces = [(V, F, plant.wood_uvs(V, F, big_lines))]
for l, a in thin:
    pieces.append(plant.tube_skin(l, a, 8 if l["r"][a] > 0.04 else 6 if l["r"][a] > 0.02 else 4))
# thin roots that cling to the trunk on their way down
for k in range(46):
    a, r = rng.uniform(0, math.tau), rng.uniform(0.014, 0.045)
    top, d = rng.uniform(1.4, 3.0), rng.normal(0, 0.35)
    # it comes out of the trunk and sinks into the ground, so no end is ever seen
    ring = lambda ang, z: polar(ang, (0.99 - 0.1 * z + 0.05 * math.sin(ang * 7 + z)) * (1 - 0.45 * max(0, z / top - 0.75) / 0.25)) + UP * z
    pieces.append(plant.tube_skin(line([ring(a + d * z / top, z) for z in np.linspace(top, -0.08, 9)], [0.004, r * 0.6, r, r, r * 1.25], 0.1, 300 + k), 0, 6))
verts, faces, uv = plant.join(pieces)
wood = plant.new_mesh("Kayu", verts, faces)
wood.shade_smooth()
normals = np.array([v.normal for v in wood.vertices])
air = np.ones(len(verts))
near = verts[:, 2] < 5.5
air[near] = plant.open_air(V, F, verts[near], normals[near], 0.8, rng, 10)
damp = plant.lumps(verts, 1.6, 1.6, 0.8) * 0.8 + plant.lumps(verts, 6, 6, 3, shift=3) * 0.3
moss = np.clip(0.46 + damp + 0.22 * normals[:, 2] + 0.14 * normals[:, 0] - 0.03 * verts[:, 2], 0, 0.94)
plant.set_color(wood, np.stack([air * np.clip(0.6 + 0.4 * verts[:, 2] / 0.3, 0.5, 1), moss, 0.75 * np.exp(-np.maximum(verts[:, 2], 0) / 0.13)], 1))
plant.set_uvs(wood, uv)
wood_ob = plant.new_object("Kayu", wood)

# --- hanging roots: tassels under the limbs, and pillars that have reached the ground ----------------------------

over = [i for i in range(len(pos)) if 0.035 < rad[i] < 0.34 and pos[i][2] > 3.3 and 1.5 < np.hypot(*pos[i][:2]) < 5.8]
rng.shuffle(over)
strands, spots = [], []


def strand(top, length, r, late, sway, foot=1.0, pillar=False):
    n = max(4, int(length / 0.3))
    z = np.linspace(0, 1, n)
    wobble = np.cumsum(rng.normal(0, 0.012, (n, 2)), 0) * sway
    p = np.stack([top[0] + wobble[:, 0], top[1] + wobble[:, 1], top[2] - z * length], 1)
    l = skeleton.resample({"pos": p, "r": r * (np.interp(z, [0, 0.1, 0.85, 0.93, 1], [1.2, 1, 0.9, 0.3 + 0.7 * foot if pillar else 0.75, foot])), "root": True, "gap": 0.22 if not pillar else 0.12}, len(strands))
    strands.append((l, top[2], late, 8 if pillar else 5))


for i in over:
    p = pos[i]
    if any(np.hypot(*(p[:2] - q[:2])) < 0.42 for q in spots):
        continue
    spots.append(p)
    low = rng.random() < 0.55
    late = rng.uniform(0, 1)
    longest = rng.uniform(0.45, 0.93) * p[2] if low else rng.uniform(0.6, 1.8)
    for _ in range(rng.integers(5, 13)):
        off = rng.normal(0, 0.11, 2)
        strand(p + [off[0], off[1], 0.02], longest * rng.uniform(0.45, 1), rng.uniform(0.006, 0.014), np.clip(late + rng.normal(0, 0.1), 0, 1), 1.6, 0.35)
    if len(spots) >= 74:
        break
pillars = []
for i in over:
    p = pos[i]
    far = np.hypot(*p[:2])
    if rad[i] < 0.09 or not 2.3 < far < 4.9 or any(np.hypot(*(p[:2] - q[:2])) < 1.6 for q in pillars):
        continue
    pillars.append(p)
    late = rng.uniform(0, 0.5)
    for k in range(rng.integers(4, 7)):
        off = polar(rng.uniform(0, 6.28), rng.uniform(0.03, 0.11))
        strand(p + off, p[2] + 0.15, rng.uniform(0.035, 0.085), late, 1.4, 2.3, True)
    if len(pillars) == 7:
        break
pieces, grows, state = [], [], []
for l, top, late, sides in strands:
    piece = plant.tube_skin(l, 0, sides)
    pieces.append(piece)
    n = len(piece[0])
    grows.append(np.tile([top, late, min(0.012, float(l["r"].min()))], (n, 1)))
    state.append(np.tile([0.92, 0.25 + 0.3 * rng.random(), 0.0], (n, 1)))
v, f, uv = plant.join(pieces)
akar = plant.new_mesh("Akar", v, f)
akar.shade_smooth()
state = np.concatenate(state)
state[:, 2] = 0.7 * np.exp(-np.maximum(v[:, 2], 0) / 0.12)
plant.set_color(akar, state)
plant.set_uvs(akar, uv)
grows = np.concatenate(grows)
plant.set_data(akar, "tumbuh", np.stack([grows[:, 0], -grows[:, 2], grows[:, 1]], 1))  # -> (top, late, thin) in three.js
akar_ob = plant.new_object("Akar", akar)

# --- leaves: small and glossy, on fine twigs that hang ------------------------------------------------------------

LEAF = np.array([(0, 0.02), (0.2, 0.15), (0.48, 0.205), (0.76, 0.12), (1, 0.004)])
sprig = [((x, 0.03 * s, 0), (0.75, 0.75 * s, 0.05), (0.1 * s, 0.25 * s, 1), size) for x, s, size in ((0.1, 1, 0.34), (0.22, -1, 0.37), (0.36, 1, 0.4), (0.5, -1, 0.4), (0.63, 1, 0.38), (0.75, -1, 0.35))]
sprig += [((0.86, 0, 0), (1, 0.2, 0), (0, 0, 1), 0.32)]
twig = plant.sprig("Ranting", LEAF, sprig)

base, way = [], []
for i in range(len(pos)):
    if rad[i] > 0.03 or parent[i] < 1 or pos[i][2] < 3.6:
        continue
    along, out = unit(pos[i] - pos[parent[i]]), unit(pos[i] - CENTRE)
    edge = reach_of(pos[i][None])[0]
    count = 9 if not kids[i] else rng.poisson(1.8 + 7.5 * edge**2.5)
    for k in range(count):
        d = unit(0.55 * along + 0.7 * out + rng.normal(0, 0.6, 3))
        base.append(pos[i] + rng.normal(0, 0.07, 3))
        way.append(unit(d - UP * rng.uniform(0.05, 0.55)))
base, way = np.array(base), np.array(way)
n = len(base)
roll = unit(UP + 0.45 * unit(base - CENTRE) + rng.normal(0, 0.25, (n, 3)))
up = unit(roll - way * (roll * way).sum(1, keepdims=True))
size = rng.uniform(0.38, 0.56, n)
middle = base + way * (size * 0.5)[:, None] - UP * 0.05
foliage = plant.Foliage(middle, size**2 * 0.42, 0.26)
day = foliage.daylight(middle, 0.42)
mass = unit(foliage.facing(middle, 4) + 0.45 * unit((middle - CENTRE) / [6.5, 6.5, 4.4]) + 0.12 * UP)
flush = (plant.lumps(base, 0.9, 0.9, 0.9) > 0.32) & (day > 0.6) & (rng.random(n) < 0.4)
skin = np.where(flush, rng.integers(10, 12, n), 0)
leaves = plant.leaf_frames("Daun", base, way, up, size, mass, day, skin, np.clip(0.55 + rng.normal(0, 0.2, n), 0, 1), rng)

n2 = 260
a, d, turn = rng.uniform(0, 6.28, n2), 1.3 + 4.6 * rng.random(n2) ** 0.8, rng.uniform(0, 6.28, n2)
fdir = np.stack([np.cos(turn), np.sin(turn), np.zeros(n2)], 1)
fup = unit(np.stack([rng.normal(0, 0.1, n2), rng.normal(0, 0.1, n2), np.ones(n2)], 1))
fup = unit(fup - fdir * (fup * fdir).sum(1, keepdims=True))
fallen = plant.leaf_frames("Gugur", np.stack([np.cos(a) * d, np.sin(a) * d, np.full(n2, 0.02)], 1), fdir, fup, rng.uniform(0.3, 0.44, n2), np.tile(UP, (n2, 1)), rng.uniform(0.75, 1, n2), rng.integers(12, 14, n2), np.zeros(n2), rng)

# --- painted surfaces ---------------------------------------------------------------------------------------------


def bark_skin():
    """Smooth pale grey bark, stretched along the grain, with rows of raised pores and rust-brown stains."""
    prng = np.random.default_rng(8)
    H, W = 2048, 1024
    v, u = paint.grid(H, W)
    N = lambda cy, cx: noise(prng, cy, cx, H, W)
    u2 = u + (N(5, 5) - 0.5) * 0.06 + (N(24, 14) - 0.5) * 0.02
    cord = np.abs(N(3, 13) * 0.65 + N(8, 30) * 0.35 - 0.5) * 2  # long folds between the grown-together cords
    grain, grit, patch, big = N(9, 90) * 0.5 + N(21, 173) * 0.3 + N(57, 331) * 0.2, N(701, 389), N(7, 5), N(3, 3)
    pore, tone = cells(prng, 120, 26, u2, v + (N(9, 18) - 0.5) * 0.02)
    pore = step(0.55, 0.85, pore) * (tone > 0.55)
    wrinkle = step(0.6, 0.78, N(131, 17)) * step(0.4, 0.7, N(9, 7))
    height = 0.35 + 0.4 * step(0.0, 0.35, cord) + 0.2 * (grain - 0.5) + 0.2 * pore - 0.1 * wrinkle + 0.05 * (grit - 0.5)
    img = paint.mix(np.broadcast_to(rgb(146, 134, 116), u.shape + (3,)).copy(), rgb(170, 161, 144), step(0.35, 0.75, patch * 0.7 + grain * 0.35))
    img = paint.mix(img, rgb(124, 104, 84), step(0.5, 0.85, big * 0.6 + (1 - patch) * 0.5) * 0.75)
    img = paint.mix(img, rgb(136, 100, 74), step(0.76, 0.98, N(5, 34) * 0.75 + big * 0.3) * 0.55)
    img = paint.mix(img, rgb(186, 172, 148), pore * 0.7)
    img = paint.mix(img, rgb(74, 60, 48), (1 - step(0.0, 0.22, cord)) * 0.8 + wrinkle * 0.3)
    img *= (0.8 + 0.3 * grain + 0.1 * grit)[..., None]
    return img, paint.relief(np.clip(height, 0, 1), 0.012, TILE)


half = lambda x: np.interp(x, LEAF[:, 0], LEAF[:, 1])
GREEN = ((40, 82, 36), (56, 104, 42), (76, 122, 50), (132, 168, 84), (112, 146, 70))
FLUSH = ((112, 156, 58), (142, 184, 72), (168, 200, 92), (204, 220, 136), (190, 206, 120))
prng = np.random.default_rng(5)
KINDS = ["plain"] * 7 + ["dots", "burnt", "plain"]
cells_ = [paint.blade(prng, 384, 160, half, GREEN, k, (11, 0.22, 0.35)) for k in KINDS]
cells_ += [paint.blade(prng, 384, 160, half, FLUSH, "plain", (11, 0.22, 0.3)) for _ in range(2)]
cells_ += [paint.blade(prng, 384, 160, half, GREEN, k, (11, 0.22, 0.35)) for k in ("dry", "yellow")]
daun = plant.save_skin(STEM, "daun", paint.atlas(cells_))
color, slope = bark_skin()
kulit = plant.save_skin(STEM, "kulit", color)
plant.save_skin(STEM, "kulit-relief", slope)
plant.export(ARGS[0])
print("TREE wood", plant.tris(wood), "akar", plant.tris(akar), "strands", len(strands), "pillars", len(pillars), "sprigs", n, "x", plant.tris(twig.data), "top", pos[:, 2].max(), "wide", np.abs(pos[:, :2]).max())

if len(ARGS) > 1:
    import viewer

    obs = {o.name: o for o in viewer.bpy.data.objects}
    for name in ("Kayu", "Akar"):
        viewer.bark(obs[name], kulit, (0.8, 1.6))
    viewer.scatter(obs["Daun"], obs["Ranting"], daun, (10, 7))
    viewer.scatter(obs["Gugur"], obs["Ranting"], daun, (10, 7), 12)
    viewer.bpy.data.objects.remove(obs["Ranting"])
    viewer.stage(ARGS[1], viewer.show, 5.2, 26)
