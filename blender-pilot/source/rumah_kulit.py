"""Painted surfaces of the main house: plaster, brick, cut concrete, ceramic, timber, clay, stone, cloth, rug, soil.
Computed and seeded, no photos. Row 0 = bottom.  Run: blender -b --factory-startup -P rumah_kulit.py -- <files dir>"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from bark import cells, rgb, step
from paint import mix, relief
from surfaces import concrete, field, plastic, spots

flat = lambda c, h, w: np.broadcast_to(rgb(*c), (h, w, 3)).copy()
axes = lambda h, w: np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing="ij")


def plaster(size=(1.2, 1.2)):
    """Painted plaster, near white so it can be tinted: trowel sweeps, sand grain, roller stipple, pin holes."""
    h = w = 1024
    rng, N = field(61, h, w)
    grain, sand = N(260, 260) * 0.5 + N(500, 500) * 0.5, N(120, 120)
    v, u = axes(h, w)
    sweep = N(7, 11) * 0.6 + N(19, 23) * 0.4
    arc = 0.5 + 0.5 * np.sin((np.hypot(u - 0.5, v - 0.5) * 9 + sweep * 7) * math.tau)
    img = flat((238, 238, 236), h, w) * (0.95 + 0.05 * (sweep - 0.5) + 0.05 * (grain - 0.5) + 0.03 * (N(4, 4) - 0.5))[..., None]
    pin = spots(rng, h, w, 130, 0.9, 2.4)
    img = mix(img, rgb(170, 166, 158), pin * 0.55)
    return img, relief(0.5 + 0.2 * (sweep - 0.5) + 0.05 * (arc - 0.5) * sweep + 0.22 * (grain - 0.5) + 0.16 * (sand - 0.5) - 0.3 * pin, 0.0042, size)


def brick(size=(0.4, 0.4)):
    """Fired clay as a saw or trowel leaves it: sandy, pitted, with dark overburnt and pale underburnt clouds."""
    h = w = 768
    rng, N = field(62, h, w)
    cloud, mid, grit = N(5, 5) * 0.6 + N(12, 12) * 0.4, N(40, 40), N(380, 380)
    img = mix(flat((176, 84, 54), h, w), rgb(206, 122, 82), step(0.5, 0.85, cloud))
    img = mix(img, rgb(128, 54, 38), step(0.55, 0.85, 1 - cloud) * 0.8)
    img *= (0.84 + 0.2 * mid + 0.16 * (grit - 0.2))[..., None]
    pits = np.maximum(spots(rng, h, w, 420, 1.2, 5), spots(rng, h, w, 40, 4, 9, 0.7))
    img = mix(img, rgb(84, 36, 26), pits * 0.7)
    img = mix(img, rgb(222, 190, 160), spots(rng, h, w, 160, 1, 3.4) * 0.6)
    drag = N(150, 9)
    return img, relief(0.6 + 0.2 * (mid - 0.5) + 0.2 * (grit - 0.5) + 0.2 * (drag - 0.5) - 0.45 * pits, 0.0045, size)


def cut_concrete(size=(0.6, 0.6)):
    """Sawn or broken concrete: grey and brown crushed stone of all sizes in cement paste."""
    h = w = 1024
    rng, N = field(63, h, w)
    v, u = axes(h, w)
    wob = lambda k: (N(k, k) - 0.5) * 0.45 / k
    paste = flat((150, 146, 138), h, w) * (0.86 + 0.14 * N(9, 9) + 0.12 * N(400, 400))[..., None]
    height = 0.42 + 0.1 * N(300, 300)
    img = paste
    for n, cut, tones in ((22, 0.2, 0.62), (44, 0.24, 0.5), (90, 0.26, 0.42)):
        edge, tone = cells(rng, n, n, u + wob(n * 2), v + wob(n * 2))
        pick = cells(np.random.default_rng(n), n, n, u, v)[1] * 0 + (tone * 7.31) % 1
        stone = step(cut, cut + 0.07, edge) * (pick < tones)
        hue = (tone * 13.7) % 1
        c = flat((112, 110, 108), h, w)
        c = mix(c, rgb(152, 132, 108), (hue > 0.45) * 1.0)
        c = mix(c, rgb(186, 180, 168), (hue > 0.72) * 1.0)
        c = mix(c, rgb(78, 78, 82), (hue > 0.88) * 1.0)
        c = c * (0.84 + 0.2 * tone + 0.14 * (N(200, 200) - 0.5))[..., None]
        img = mix(img, img * 0.72, step(cut - 0.1, cut, edge) * (1 - step(cut, cut + 0.06, edge)) * (pick < tones) * 0.8)
        img = mix(img, c, stone)
        height = np.maximum(height, stone * (0.6 + 0.25 * tone))
    holes = spots(rng, h, w, 120, 1.5, 6)
    img = mix(img, rgb(76, 72, 68), holes * 0.8)
    return img, relief(height - 0.4 * holes, 0.004, size)


def ceramic(size=(0.8, 0.8)):
    """Glaze of a cream floor tile: clouds and thin wandering veins."""
    h = w = 1024
    rng, N = field(64, h, w)
    warp = N(5, 5) * 0.55 + N(11, 11) * 0.28 + N(30, 30) * 0.17
    img = mix(flat((232, 225, 211), h, w), rgb(244, 240, 231), step(0.35, 0.75, N(6, 8) * 0.6 + N(15, 19) * 0.4))
    img = mix(img, rgb(214, 202, 182), step(0.55, 0.85, N(4, 6) * 0.6 + warp * 0.4) * 0.5)
    for level, k, a in ((0.5, 0.008, 0.6), (0.42, 0.005, 0.45), (0.6, 0.006, 0.4)):
        vein = 1 - step(0, k * (0.5 + 1.6 * N(9, 9)), np.abs(warp - level))
        img = mix(img, rgb(168, 150, 124), vein * a * step(0.35, 0.7, N(6, 5)))
    return mix(img, rgb(188, 176, 154), spots(rng, h, w, 260, 0.7, 1.8) * 0.4)


def timber(size=(1.2, 0.3)):
    """Sawn tropical timber along u: growth rings opening into cathedrals, knots, pores, saw marks."""
    h, w = 512, 2048
    rng, N = field(65, h, w)
    v, u = axes(h, w)
    at = v * 2 + (N(2, 3) - 0.5) * 0.75 + (N(3, 7) - 0.5) * 0.24 + (N(7, 13) - 0.5) * 0.05
    knots = np.zeros((h, w))
    for ky, kx, r in ((0.27, 0.21, 0.05), (0.74, 0.68, 0.036), (0.5, 0.93, 0.024)):
        dy, dx = (v - ky + 0.5) % 1 - 0.5, (u - kx + 0.5) % 1 - 0.5
        d = np.hypot(dy, dx * 4 * 0.45)
        at += np.exp(-((d / (r * 2.4)) ** 2)) * 0.34 * np.sign(dy + 1e-9) * (1 - np.exp(-((dy / r) ** 2) * 2))
        knots = np.maximum(knots, 1 - step(r * 0.6, r * 1.05, d + (N(40, 80) - 0.5) * r * 0.4))
    ring = (at * 9) % 1
    late = step(0.35, 0.92, ring) * (1 - step(0.93, 1.0, ring))
    fibre = N(256, 14) * 0.5 + N(500, 40) * 0.5
    img = mix(flat((203, 160, 112), h, w), rgb(156, 106, 64), late * (0.35 + 0.5 * N(5, 9)))
    img = mix(img, rgb(222, 184, 138), step(0.55, 0.85, N(4, 5)) * 0.4)
    img *= (0.86 + 0.26 * fibre)[..., None]
    pores = step(0.8, 0.9, N(256, 110)) * step(0.4, 0.8, N(500, 60))
    img = mix(img, rgb(98, 62, 38), pores * 0.55)
    img = mix(img, rgb(92, 54, 32) * (0.75 + 0.5 * step(0.2, 0.9, (at * 26) % 1))[..., None], knots * 0.9)
    saw = 0.5 + 0.5 * np.sin((u * 150 + (N(3, 60) - 0.5) * 1.4) * math.tau)
    height = 0.55 + 0.16 * (fibre - 0.5) - 0.12 * late + 0.045 * (saw - 0.5) * step(0.45, 0.8, N(3, 7)) - 0.25 * pores + 0.1 * knots
    return img, relief(height, 0.0022, size)


def clay(size=(0.5, 0.5)):
    """Pressed roof-tile clay, light so every tile can have its own fire colour: sandy skin, soot, dust, pits."""
    h = w = 1024
    rng, N = field(66, h, w)
    cloud, mid, grit = N(5, 5) * 0.6 + N(13, 13) * 0.4, N(50, 50), N(500, 500)
    img = mix(flat((214, 168, 146), h, w), rgb(244, 210, 186), step(0.45, 0.85, cloud))
    img = mix(img, rgb(150, 104, 90), step(0.55, 0.9, 1 - cloud) * 0.6)
    img *= (0.84 + 0.18 * mid + 0.14 * grit)[..., None]
    soot = step(0.52, 0.85, N(8, 8) * 0.55 + N(23, 23) * 0.25 + N(90, 90) * 0.12 + grit * 0.08)
    img = mix(img, rgb(104, 82, 72), soot * 0.4)
    pits = spots(rng, h, w, 300, 0.9, 3.2)
    img = mix(img, rgb(96, 60, 50), pits * 0.55)
    return img, relief(0.6 + 0.22 * (mid - 0.5) + 0.24 * (grit - 0.5) + 0.12 * (cloud - 0.5) - 0.3 * pits, 0.0026, size)


def stone(size=(0.6, 0.6)):
    """Split andesite: layered, chipped, with pale and rusty mineral stains."""
    h = w = 1024
    rng, N = field(67, h, w)
    v, u = axes(h, w)
    wx, wy = (N(8, 8) - 0.5) * 0.09, (N(9, 9) - 0.5) * 0.09
    wx, wy = wx + (N(40, 40) - 0.5) * 0.02, wy + (N(41, 41) - 0.5) * 0.02
    chip, tone = cells(rng, 9, 5, u + wx, v + wy)
    small, tone2 = cells(rng, 30, 17, u + wx * 2, v + wy * 2)
    fine, grit = N(110, 110), N(500, 500)
    img = flat((142, 136, 128), h, w) * (0.84 + 0.1 * tone + 0.12 * tone2 + 0.16 * (N(24, 24) - 0.5) + 0.16 * (fine - 0.5) + 0.14 * (grit - 0.5))[..., None]
    img = mix(img, rgb(176, 158, 130), step(0.55, 0.85, N(5, 6) * 0.6 + fine * 0.4) * 0.5)
    img = mix(img, rgb(150, 104, 68), step(0.68, 0.9, N(7, 5) * 0.65 + N(40, 40) * 0.35) * 0.5)
    img = mix(img, rgb(84, 80, 76), (1 - step(0, 0.05, chip)) * step(0.4, 0.8, N(12, 12)) * 0.4)
    height = 0.2 + 0.42 * step(0, 0.35, chip) * (0.45 + 0.55 * tone) + 0.18 * step(0, 0.3, small) * tone2 + 0.12 * (fine - 0.5) + 0.06 * (grit - 0.5)
    return img, relief(height, 0.014, size)


def cloth(size=(0.16, 0.16)):
    """Upholstery weave, near white so it can be tinted: thick and thin yarns, a few slubs."""
    h = w = 768
    rng, N = field(68, h, w)
    v, u = axes(h, w)
    k = 48
    a, b = u * k + (N(9, 60) - 0.5) * 0.25, v * k + (N(60, 9) - 0.5) * 0.25
    over = (np.floor(a) + np.floor(b)) % 2
    ra, rb = np.sin((a % 1) * math.pi), np.sin((b % 1) * math.pi)
    yarn = np.where(over > 0, ra * (0.55 + 0.45 * rb), rb * (0.55 + 0.45 * ra))
    thick = N(k, 7) * (over < 1) + N(7, k) * (over > 0)
    img = np.ones((h, w, 3)) * (0.5 + 0.36 * yarn + 0.16 * (thick - 0.3) + 0.08 * (N(300, 300) - 0.5))[..., None]
    img = mix(img, rgb(252, 250, 246), step(0.86, 0.95, N(48, 14)) * over * 0.35)
    return img, relief(0.2 + 0.6 * yarn + 0.15 * thick, 0.0016, size)


def rug():
    """Woven rug 2.7 x 2.2 m: deep red field, blue border, a stepped medallion, all in visible knots."""
    w, h = 1080, 880
    rng, N = field(69, h, w)
    v, u = axes(h, w)
    kx, ky = 270, 220
    x, y = (np.floor(u * kx) + 0.5) / kx * 2.7 - 1.35, (np.floor(v * ky) + 0.5) / ky * 2.2 - 1.1
    ax, ay = np.abs(x), np.abs(y)
    red, dark, blue, cream, gold = rgb(136, 34, 36), rgb(92, 20, 28), rgb(30, 40, 78), rgb(228, 208, 172), rgb(196, 140, 62)
    img = np.broadcast_to(red, (h, w, 3)).copy()
    put = lambda m, c: img.__setitem__(m, c)
    edge = np.minimum(1.35 - ax, 1.1 - ay)
    stepd = np.floor(ax / 0.06) * 0.06 * 0.72 + np.floor(ay / 0.06) * 0.06
    put((((np.floor(x / 0.09) + np.floor(y / 0.09)) % 4) == 0) & (np.abs(x / 0.09 % 1 - 0.5) + np.abs(y / 0.09 % 1 - 0.5) < 0.3), dark)
    for r, c in ((0.62, cream), (0.59, blue), (0.45, gold), (0.42, dark), (0.3, cream), (0.27, red), (0.15, gold), (0.1, blue)):
        put(stepd < r, c)
    for sx in (-1, 1):
        for sy in (-1, 1):
            d = np.abs(x - sx * 0.88) + np.abs(y - sy * 0.6)
            for r, c in ((0.2, gold), (0.17, blue), (0.1, cream), (0.05, red)):
                put(d < r, c)
    put(edge < 0.27, cream)
    put(edge < 0.255, blue)
    s = np.where(1.35 - ax < 1.1 - ay, y, x)
    e = np.where(edge < 0.255, edge, 9)
    leaf = np.abs((s / 0.15) % 1 - 0.5) + np.abs(e - 0.155) / 0.12
    put((leaf < 0.46) & (e < 0.255), gold)
    put((leaf < 0.28) & (e < 0.255), red)
    put(edge < 0.06, cream)
    put(edge < 0.045, red)
    fx, fy = u * kx % 1, v * ky % 1
    knot = np.sin(fx * math.pi) * np.sin(fy * math.pi)
    img *= (0.66 + 0.4 * knot ** 0.6 + 0.16 * (N(ky, kx) - 0.5) + 0.16 * (N(7, 9) - 0.5))[..., None]
    return mix(img, rgb(150, 126, 100), step(0.6, 0.9, N(5, 7)) * 0.1)


def painting():
    """The landscape above the sofa: sky, two mountains, rice terraces, in visible brush strokes."""
    w, h = 960, 540
    rng, N = field(70, h, w)
    v, u = axes(h, w)
    u2, v2 = u + (N(70, 30) - 0.5) * 0.02, v + (N(30, 60) - 0.5) * 0.03
    img = mix(flat((246, 214, 160), h, w), rgb(112, 164, 198), step(0.55, 1.0, v2))
    img = mix(img, rgb(250, 242, 226), step(0.52, 0.75, N(9, 5) * 0.6 + N(24, 10) * 0.4) * step(0.62, 0.8, v2) * 0.75)
    img = mix(img, rgb(255, 236, 170), 1 - step(0.03, 0.055, np.hypot((u2 - 0.72) * 1.78, v2 - 0.7)))
    for cx, top, wide, c, snow in ((0.3, 0.83, 0.42, (98, 122, 150), 0.72), (0.62, 0.68, 0.36, (76, 104, 128), 1.0)):
        line = top - np.abs(u2 - cx) / wide * 0.52 - 0.05 * np.abs(np.sin(u2 * 41 + cx * 9)) * (np.abs(u2 - cx) / wide)
        body = step(-0.005, 0.005, line - v2)
        shade = rgb(*c) * (0.86 + 0.34 * (u2 > cx + (N(22, 9) - 0.5) * 0.1))[..., None]
        img = img + (shade - img) * body[..., None]
    for k, (y0, c) in enumerate(((0.42, (92, 128, 84)), (0.34, (122, 152, 76)), (0.26, (150, 170, 80)), (0.17, (106, 142, 62)), (0.08, (76, 112, 52)))):
        line = y0 + 0.035 * np.sin(u * (5 + k * 1.7) + k * 2.1) + 0.012 * np.sin(u * 23 + k)
        img = mix(img, rgb(*c), step(-0.004, 0.004, line - v2))
        img = mix(img, rgb(226, 224, 178), (1 - step(0.002, 0.006, np.abs(line - 0.012 - v2))) * 0.7)
    for x in rng.random(16):
        s, yb = 0.02 + rng.random() * 0.02, 0.27 + rng.random() * 0.1
        d = np.hypot((u2 - x) * 1.78, (v2 - yb) * 0.8)
        img = mix(img, rgb(48, 84, 54), 1 - step(s * 0.8, s, d + (N(80, 80) - 0.5) * 0.01))
    stroke = N(180, 26) * 0.5 + N(50, 90) * 0.5
    return img * (0.88 + 0.24 * stroke)[..., None]


def soil(size=(1.0, 1.0)):
    """Cut garden soil: clods, roots, pebbles."""
    h = w = 1024
    rng, N = field(71, h, w)
    v, u = axes(h, w)
    bend = lambda: (N(9, 9) - 0.5) * 0.06 + (N(40, 40) - 0.5) * 0.03 + (N(130, 130) - 0.5) * 0.012
    clod, tone = cells(rng, 19, 19, u + bend(), v + bend())
    fine, grit = N(120, 120), N(500, 500)
    img = flat((116, 82, 56), h, w) * (0.72 + 0.12 * tone + 0.3 * (N(14, 14) - 0.3) + 0.3 * (fine - 0.4) + 0.2 * (grit - 0.5))[..., None]
    img = mix(img, rgb(60, 42, 30), (1 - step(0, 0.14, clod)) * 0.6 * step(0.3, 0.7, N(17, 17)))
    peb = spots(rng, h, w, 120, 2, 9)
    img = mix(img, rgb(164, 146, 122), peb * 0.75)
    return img, relief(0.3 + 0.4 * step(0, 0.4, clod) * (0.5 + 0.5 * tone) + 0.14 * (fine - 0.5) + 0.3 * peb, 0.014, size)


def leaf_skin():
    """Fiddle-leaf fig, stalk at the left: broad pale veins, crinkled dark green between them."""
    h, w = 384, 768
    rng, N = field(72, h, w)
    v, u = axes(h, w)
    a = np.abs(v * 2 - 1)
    phase = (u - a * 0.2 + (N(6, 9) - 0.5) * 0.03) * 8 % 1
    side = 1 - step(0.02, 0.07 + 0.05 * (1 - a), np.minimum(phase, 1 - phase))
    mid = 1 - step(0.025 * (1.2 - u), 0.06 * (1.2 - u), a)
    net = cells(rng, 22, 44, u, v)[0]
    img = mix(flat((52, 96, 44), h, w), rgb(92, 138, 62), step(0.3, 0.8, N(4, 5)) * 0.6)
    img = mix(img, rgb(38, 74, 36), step(0.1, 0.45, np.minimum(phase, 1 - phase)) * 0.5)
    img = mix(img, rgb(118, 158, 86), (1 - step(0, 0.12, net)) * 0.35)
    img = mix(img, rgb(176, 196, 124), np.maximum(side * 0.38, mid * 0.85))
    img = mix(img, rgb(142, 118, 60), step(0.93, 1.0, a + (N(9, 20) - 0.5) * 0.12) * 0.5)
    return mix(img, rgb(96, 70, 40), spots(rng, h, w, 14, 2, 6) * 0.7)


ALL = {
    "cat": plaster,
    "bata": brick,
    "cor": cut_concrete,
    "beton": lambda: concrete(75, (1.0, 1.0), 0, (164, 160, 151)),
    "noda": lambda: (plastic(76)[0], None),
    "keramik": lambda: (ceramic(), None),
    "kayu": timber,
    "genteng": clay,
    "batu": stone,
    "kain": cloth,
    "tanah": soil,
    "karpet": lambda: (rug(), None),
    "lukisan": lambda: (painting(), None),
    "daun": lambda: (leaf_skin(), None),
}

if __name__ == "__main__":
    import plant
    import solid as S

    args = plant.start()
    for name in args[1:] or ALL:
        col, rel = ALL[name]()
        S.save(args[0], name, col)
        if rel is not None:
            S.save(args[0], f"{name}-relief", rel)
        print("SKIN", name, col.shape, np.round(col.mean((0, 1)), 2))
