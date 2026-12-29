"""Paints the desa's surfaces: colour and relief, 1024 x 1024, seamless, seeded, no photos. The colour is divided by its own
average in the shader, so only its variation matters.  Run: blender -b --factory-startup -P kulit.py -- <out dir> [names]"""
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path += [HERE, os.path.join(HERE, "../../blender-pilot/source")]
import rumah_kulit as R
import surfaces as F
from bahan import KULIT
from bark import cells, rgb, step
from paint import mix, relief
from surfaces import field, spots

N1 = 1024
flat = lambda c: np.broadcast_to(rgb(*c), (N1, N1, 3)).copy()
axes = lambda: np.meshgrid(np.arange(N1) / N1, np.arange(N1) / N1, indexing="ij")


def fit(a):
    """Any tile resampled to 1024 x 1024, wrapping."""
    h, w = a.shape[:2]
    if (h, w) == (N1, N1):
        return a
    for ax, n in ((0, h), (1, w)):
        if n == 2 * N1:
            a = (np.take(a, np.arange(0, n, 2), ax) + np.take(a, np.arange(1, n, 2), ax)) / 2
        elif n != N1:
            x = (np.arange(N1) + 0.5) * n / N1 - 0.5
            i = np.floor(x).astype(int)
            f = (x - i).reshape((-1, 1, 1) if ax == 0 else (1, -1, 1))
            a = np.take(a, i % n, ax) * (1 - f) + np.take(a, (i + 1) % n, ax) * f
    return a


def papan():
    """Old bare planks, 15 cm wide: silver-grey, split along the grain, nail stains."""
    rng, N = field(301, N1, N1)
    v, u = axes()
    at = v * 4
    who = np.floor(at).astype(int)
    tone = np.random.default_rng(3).random(4)[who % 4]
    grain = N(420, 7) * 0.5 + N(200, 5) * 0.3 + N(90, 4) * 0.2
    crack = step(0.74, 0.86, N(230, 4) * 0.6 + N(110, 9) * 0.4)
    joint = 1 - step(0.0, 0.05, np.minimum(at % 1, 1 - at % 1) + (N(4, 30) - 0.5) * 0.02)
    img = mix(flat((150, 138, 120)), rgb(188, 178, 160), step(0.4, 0.9, grain))
    img = mix(img, rgb(120, 92, 66), step(0.45, 0.8, N(6, 5)) * 0.55)
    img *= (0.78 + 0.3 * tone + 0.16 * (grain - 0.5))[..., None]
    img = mix(img, rgb(62, 50, 40), np.maximum(crack * 0.7, joint * 0.85))
    for k in range(4):
        for x in (0.12, 0.62):
            d = np.hypot((u - x), (v - (k + 0.5) / 4) * 0.5)
            img = mix(img, rgb(66, 48, 38), (1 - step(0.002, 0.004, d)))
            img = mix(img, rgb(96, 74, 58), (1 - step(0.0, 0.03, np.abs(u - x) * 3 + np.abs(v - (k + 0.4) / 4) * 0.4)) * 0.5)
    return img, relief(0.6 + 0.25 * (grain - 0.5) - 0.35 * crack - 0.55 * joint, 0.006, (1.2, 0.6))


def bambu():
    """Skin of a bamboo pole along u: long fibres, a ring every half metre, dark blotches."""
    rng, N = field(302, N1, N1)
    v, u = axes()
    fibre = N(330, 5) * 0.6 + N(150, 9) * 0.4
    node = np.abs((u * 2) % 1 - 0.5)
    ring = 1 - step(0.004, 0.014, node)
    below = np.exp(-(((u * 2) % 1 - 0.54) / 0.03) ** 2)
    img = mix(flat((205, 184, 122)), rgb(228, 212, 158), step(0.4, 0.9, fibre))
    img = mix(img, rgb(150, 120, 70), step(0.56, 0.86, N(8, 7) * 0.6 + N(40, 20) * 0.4) * 0.6)
    img = mix(img, rgb(100, 76, 46), step(0.72, 0.88, N(50, 30)) * 0.5)
    img = mix(img, rgb(236, 226, 190), below * 0.5)
    img = mix(img, rgb(84, 62, 38), ring * 0.8)
    return img, relief(0.5 + 0.16 * (fibre - 0.5) + 0.5 * ring - 0.1 * below, 0.004, (1.0, 0.25))


def gedhek():
    """Woven split bamboo wall: strips 25 mm wide going over two, under two."""
    rng, N = field(303, N1, N1)
    v, u = axes()
    k = 24
    a, b = u * k, v * k
    i, j = np.floor(a).astype(int), np.floor(b).astype(int)
    over = ((i + j) % 4) < 2
    ta, tb = np.random.default_rng(5).random(k)[i % k], np.random.default_rng(6).random(k)[j % k]
    ra, rb = np.sin((a % 1) * math.pi) ** 0.35, np.sin((b % 1) * math.pi) ** 0.35
    along_a, along_b = np.sin(((b + i) % 2) / 2 * math.pi), np.sin(((a + j) % 2) / 2 * math.pi)
    height = np.where(over, ra * (0.55 + 0.45 * along_a), rb * (0.55 + 0.45 * along_b))
    fibre = np.where(over, N(9, 500), N(500, 9))
    tone = np.where(over, ta, tb)
    img = mix(flat((196, 164, 108)), rgb(226, 200, 146), tone)
    img = mix(img, rgb(132, 98, 58), step(0.62, 0.9, np.where(over, ta * 0.4 + N(7, 40) * 0.6, tb * 0.4 + N(40, 7) * 0.6)) * 0.6)
    img *= (0.42 + 0.6 * height + 0.18 * (fibre - 0.5))[..., None]
    return img, relief(height * 0.8 + 0.1 * fibre, 0.007, (0.6, 0.6))


def aspal():
    """Old asphalt: crushed stone standing out of worn bitumen, dust in between."""
    rng, N = field(304, N1, N1)
    v, u = axes()
    big, fine, grit = N(6, 6), N(90, 90), N(500, 500)
    img = flat((92, 90, 92)) * (0.82 + 0.2 * big + 0.16 * (grit - 0.5))[..., None]
    height = 0.3 + 0.1 * grit
    for n, cut, seed in ((120, 0.25, 1), (64, 0.3, 2)):
        edge, tone = cells(np.random.default_rng(seed), n, n, u + (N(n, n) - 0.5) * 0.3 / n, v + (N(n + 3, n + 3) - 0.5) * 0.3 / n)
        stone_ = step(cut, cut + 0.12, edge) * (tone > (0.35 if n > 100 else 0.62))
        c = flat((132, 130, 130)) * (0.62 + 0.75 * ((tone * 7.7) % 1))[..., None]
        img = mix(img, c, stone_ * 0.85)
        height = np.maximum(height, stone_ * (0.55 + 0.35 * tone))
    img = mix(img, rgb(150, 136, 114), step(0.5, 0.85, N(12, 12) * 0.5 + fine * 0.5) * (1 - height) * 0.55)
    return img, relief(height, 0.006, (1.0, 1.0))


def jerami():
    """Heap of straw: thousands of crossing stalks, the lower ones in shade."""
    rng = np.random.default_rng(305)
    img = flat((96, 74, 40))
    height = np.zeros((N1, N1))
    n = 5200
    for k in range(n):
        a = rng.normal(0, 0.9)
        L, x, y = rng.uniform(60, 260), rng.random() * N1, rng.random() * N1
        s = np.arange(int(L))
        a2 = a + np.linspace(0, rng.normal(0, 0.25), len(s))
        px, py = (x + np.cumsum(np.cos(a2))).astype(int), (y + np.cumsum(np.sin(a2))).astype(int)
        c = rgb(*((226, 196, 122) if rng.random() < 0.6 else (196, 158, 88) if rng.random() < 0.7 else (232, 216, 160))) * (0.45 + 0.6 * k / n)
        for o, q in ((0, 1.0), (1, 0.85), (2, 0.55)):
            at = (py + o) % N1, px % N1
            img[at] = c * q
            height[at] = 0.25 + 0.7 * k / n - o * 0.08
    return img, relief(height, 0.012, (0.8, 0.8))


def rumput():
    """Seen from above: soil and short grass, for the ground under the real tufts."""
    rng = np.random.default_rng(306)
    _, N = field(306, N1, N1)
    img = mix(flat((98, 86, 54)), rgb(120, 104, 66), N(40, 40))
    height = 0.1 * N(60, 60)
    n = 15000
    for k in range(n):
        a, L = rng.random() * math.tau, rng.uniform(12, 46)
        s = np.arange(int(L))
        a2 = a + np.linspace(0, rng.normal(0, 0.8), len(s))
        px, py = (rng.random() * N1 + np.cumsum(np.cos(a2))).astype(int) % N1, (rng.random() * N1 + np.cumsum(np.sin(a2))).astype(int) % N1
        hue = rng.random()
        c = rgb(*((112, 146, 60) if hue < 0.55 else (142, 168, 74) if hue < 0.85 else (176, 164, 92))) * (0.5 + 0.6 * k / n)
        img[py, px] = c
        img[(py + 1) % N1, px] = c * 0.86
        height[py, px] = 0.2 + 0.7 * k / n
    return img, relief(height, 0.01, (1.0, 1.0))


def bulu():
    """Short coat: fine hairs lying along u, with soft clouds and rubbed places."""
    _, N = field(307, N1, N1)
    hair = N(500, 28) * 0.5 + N(300, 18) * 0.3 + N(140, 12) * 0.2
    img = np.ones((N1, N1, 3)) * (0.66 + 0.3 * hair + 0.14 * (N(6, 6) - 0.5) + 0.08 * (N(23, 17) - 0.5))[..., None]
    return img, relief(0.5 + 0.5 * (hair - 0.5), 0.003, (0.5, 0.5))


def daun():
    """Leaf skin, stalk to tip along u: midrib in the middle of v, side veins, blotches."""
    _, N = field(308, N1, N1)
    v, u = axes()
    a = np.abs(v * 2 - 1)
    phase = ((u - a * 0.12) * 12) % 1
    side = 1 - step(0.03, 0.12, np.minimum(phase, 1 - phase))
    mid = 1 - step(0.02, 0.06, a)
    img = np.ones((N1, N1, 3)) * (0.76 + 0.18 * N(7, 7) + 0.1 * (N(60, 60) - 0.5))[..., None] * rgb(205, 222, 180)
    img = mix(img, rgb(150, 176, 120), step(0.1, 0.5, np.minimum(phase, 1 - phase)) * 0.35)
    img = mix(img, rgb(236, 240, 200), np.maximum(side * 0.35, mid * 0.8))
    img = mix(img, rgb(190, 170, 110), step(0.72, 0.9, N(14, 14)) * 0.5)
    return img, relief(0.5 - 0.3 * side - 0.3 * mid + 0.2 * (N(90, 90) - 0.5), 0.004, (0.4, 0.4))


def polos():
    _, N = field(309, N1, N1)
    img = np.ones((N1, N1, 3)) * (0.95 + 0.05 * (N(5, 5) - 0.5) + 0.02 * (N(300, 300) - 0.5))[..., None]
    return img, relief(0.5 + 0.1 * (N(40, 40) - 0.5), 0.0005, (1.2, 1.2))


def bata_tembok():
    """Bare brick wall in stretcher bond: 13 courses of 8 cm, bricks 26 cm with joints, mortar squeezed out here and there."""
    rng, N = field(310, N1, N1)
    v, u = axes()
    rows, cols = 13, 4
    y = v * rows
    r = np.floor(y).astype(int)
    x = u * cols + 0.5 * (r % 2)
    c = np.floor(x).astype(int) % cols
    pick = np.random.default_rng(4)
    tone, hue = pick.random((rows, cols))[r % rows, c], pick.random((rows, cols))[r % rows, c]
    wob = (N(60, 60) - 0.5) * 0.012 + (N(200, 200) - 0.5) * 0.005
    ex, ey = np.minimum(x % 1, 1 - x % 1) * 0.26 + wob, np.minimum(y % 1, 1 - y % 1) * 0.08 + wob
    face = step(0.004, 0.009, np.minimum(ex, ey))
    cloud, mid, grit = N(9, 9), N(50, 50), N(420, 420)
    brick = mix(mix(flat((178, 92, 62)), rgb(206, 128, 88), hue), rgb(122, 62, 46), step(0.6, 1, tone) * 0.8)
    brick *= (0.8 + 0.22 * mid + 0.2 * (grit - 0.3) + 0.12 * (cloud - 0.5))[..., None]
    mortar = flat((176, 168, 154)) * (0.8 + 0.25 * mid + 0.2 * (grit - 0.4))[..., None]
    smear = step(0.7, 0.86, N(24, 18) * 0.7 + mid * 0.3)
    img = mix(mix(mortar, brick, face), mortar, smear * 0.6)
    return img, relief(0.25 + face * (0.45 + 0.15 * tone) + 0.14 * (mid - 0.5) + 0.12 * (grit - 0.5) + smear * 0.1, 0.012, (1.04, 1.04))


def pasir():
    rng, N = field(311, N1, N1)
    grit, fine = N(500, 500), N(200, 200)
    img = flat((214, 194, 150)) * (0.7 + 0.35 * grit + 0.15 * fine + 0.12 * (N(8, 8) - 0.5))[..., None]
    img = mix(img, rgb(120, 104, 84), spots(rng, N1, N1, 600, 0.8, 2.6) * 0.7)
    img = mix(img, rgb(242, 234, 214), spots(rng, N1, N1, 500, 0.8, 2.2) * 0.7)
    return img, relief(0.4 + 0.3 * (N(14, 14) - 0.5) + 0.35 * (grit - 0.5) + 0.2 * (fine - 0.5), 0.006, (0.8, 0.8))


def air():
    _, N = field(312, N1, N1)
    img = np.ones((N1, N1, 3)) * (0.85 + 0.3 * (N(4, 4) * 0.6 + N(11, 11) * 0.4 - 0.5))[..., None]
    v, u = axes()
    rng = np.random.default_rng(9)
    h = np.zeros((N1, N1))
    for _ in range(40):
        kx, ky = rng.integers(-22, 23), rng.integers(-22, 23)
        h += np.sin((kx * u + ky * v) * math.tau + rng.random() * 6.28) / (4 + np.hypot(kx, ky))
    return img, relief((h - h.min()) / (h.max() - h.min()), 0.05, (3.0, 3.0))


def noda():
    """Data only: soft stains. Red = broad clouds, green = medium blotches, blue = fine smudges."""
    _, N = field(313, N1, N1)
    big = N(3, 3) * 0.45 + N(7, 7) * 0.3 + N(17, 17) * 0.17 + N(41, 41) * 0.08
    mid = N(8, 8) * 0.4 + N(19, 19) * 0.3 + N(47, 47) * 0.2 + N(120, 120) * 0.1
    fine = N(26, 26) * 0.4 + N(70, 70) * 0.35 + N(190, 190) * 0.25
    s = lambda x: np.clip((x - x.mean()) / x.std() * 0.2 + 0.5, 0, 1)
    d = np.stack([s(big), s(mid), s(fine)], -1)
    return d, d


def batu():
    return R.stone()


ALL = {
    "cat": R.plaster, "kayu": R.timber, "papan": papan, "beton": lambda: F.concrete(75, (1.0, 1.0), 0, (164, 160, 151)), "bata": R.brick, "batu": batu,
    "genteng": R.clay, "besi": lambda: F.painted_steel(8, (0.8, 0.8), (150, 152, 154)), "seng": F.zinc, "karat": lambda: F.rust(2), "kain": R.cloth, "tanah": R.soil,
    "aspal": aspal, "bambu": bambu, "gedhek": gedhek, "keramik": lambda: (R.ceramic(), None), "jerami": jerami, "casing": lambda: (F.casing(), None),
    "rumput": rumput, "bulu": bulu, "daun": daun, "polos": polos, "bata-tembok": bata_tembok, "pasir": pasir, "air": air, "noda": noda,
}
assert set(ALL) == set(KULIT)

if __name__ == "__main__":
    import plant
    import solid as S

    args = plant.start()
    for name in args[1:] or KULIT:
        col, rel = ALL[name]()
        S.save(args[0], name, fit(col))
        S.save(args[0], f"{name}-relief", fit(rel) if rel is not None else np.broadcast_to([0.5, 0.5, 0.5], (N1, N1, 3)).copy())
        print("SKIN", name, np.round(col.mean((0, 1)), 2), flush=True)
