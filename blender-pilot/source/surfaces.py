"""Painted surfaces for built things: steel, rust, concrete, plastic, gypsum. Computed and seeded, no photos.
Each returns colour and relief (normal xy + height) for one seamless tile of the given size in metres."""
import numpy as np

from bark import cells, noise, rgb, step
from paint import mix, relief


def field(seed, h, w):
    r = np.random.default_rng(seed)
    return r, lambda cy, cx: noise(r, cy, cx, h, w)


def spots(rng, h, w, count, lo, hi, soft=0.35, stretch=1.0):
    """Round marks that wrap at the edges: 1 in the middle, 0 outside. Sizes in pixels."""
    out = np.zeros((h, w))
    for _ in range(count):
        r = lo * (hi / lo) ** (rng.random() ** 2)
        ry, rx = r, r * (1 + (stretch - 1) * rng.random())
        cy, cx = rng.random() * h, rng.random() * w
        y, x = np.arange(int(cy - ry - 2), int(cy + ry + 3)), np.arange(int(cx - rx - 2), int(cx + rx + 3))
        d = np.hypot((y[:, None] - cy) / ry, (x[None] - cx) / rx)
        at = np.ix_(y % h, x % w)
        out[at] = np.maximum(out[at], 1 - step(1 - soft, 1, d))
    return out


def rebar(size, ribs, radius):
    """Ribs of a deformed bar: slanted crescents on both sides and two lengthwise ribs. Along x, around y."""
    h, w = 256, 1024
    y, x = np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing="ij")
    side = (y * 2) % 1  # each half of the bar
    lean = np.where(y < 0.5, 1, -1) * 0.55
    d = np.abs((x * ribs + (side - 0.5) * lean + np.where(y < 0.5, 0, 0.5)) % 1 - 0.5)
    face = step(0.08, 0.3, side) * step(0.08, 0.3, 1 - side)
    rib = (1 - step(0.09, 0.24, d)) * face
    long = 1 - step(0.035, 0.085, np.minimum(side, 1 - side))
    _, N = field(5, h, w)
    height = 0.25 + 0.6 * np.maximum(rib, long * 0.8) + 0.12 * (N(40, 160) - 0.5)
    return relief(height, radius * 0.17, size)


def mill_steel(seed=1):
    """New rebar: blue-grey mill scale that is already flaking into light rust."""
    h = w = 768
    rng, N = field(seed, h, w)
    patch, fine, grit = N(5, 9) * 0.6 + N(14, 26) * 0.4, N(60, 90), N(380, 380)
    img = mix(np.broadcast_to(rgb(104, 106, 110), (h, w, 3)).copy(), rgb(78, 82, 90), step(0.35, 0.7, N(8, 16)))
    img = mix(img, rgb(134, 98, 70), step(0.5, 0.78, patch * 0.7 + fine * 0.3) * 0.75)
    img = mix(img, rgb(158, 92, 50), step(0.66, 0.8, patch * 0.6 + fine * 0.25 + grit * 0.15) * 0.6)
    return img * (0.8 + 0.24 * fine + 0.18 * grit)[..., None]


def rust(seed=2):
    """Heavy rust: layered orange-brown scale with dark pits. Height in the third channel of the relief."""
    h = w = 768
    rng, N = field(seed, h, w)
    warp = (N(9, 9) - 0.5) * 0.08
    v, u = np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing="ij")
    scale, tone = cells(rng, 26, 26, u + warp, v + warp.T)
    fine, grit, big = N(70, 70), N(384, 384), N(7, 7)
    img = mix(np.broadcast_to(rgb(140, 74, 38), (h, w, 3)).copy(), rgb(184, 104, 50), step(0.35, 0.8, tone * 0.5 + big * 0.5))
    img = mix(img, rgb(206, 138, 74), step(0.72, 0.95, fine * 0.5 + tone * 0.5) * 0.6)
    img = mix(img, rgb(74, 40, 26), step(0.6, 0.85, 1 - scale + (fine - 0.5) * 0.4) * 0.8)
    img *= (0.76 + 0.24 * fine + 0.26 * grit)[..., None]
    height = 0.3 + 0.3 * step(0, 0.35, scale) * (0.6 + 0.4 * tone) + 0.25 * (fine - 0.5) + 0.2 * (grit - 0.5)
    return img, relief(height, 0.0016, (0.3, 0.3))


def zinc(seed=3, size=(0.6, 0.6)):
    """Zincalume: small bright and dull crystals, faint roll lines along x, white bloom here and there."""
    h = w = 1024
    rng, N = field(seed, h, w)
    v, u = np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing="ij")
    spangle, tone = cells(rng, 150, 150, u, v)
    roll = N(420, 6) * 0.6 + N(190, 3) * 0.4
    patch, fine = N(5, 5), N(300, 300)
    img = np.broadcast_to(rgb(198, 204, 209), (h, w, 3)) * (0.9 + 0.1 * tone + 0.1 * (roll - 0.5) + 0.06 * (fine - 0.5))[..., None]
    img = mix(img, rgb(208, 212, 212), step(0.6, 0.85, patch) * 0.45)
    img = mix(img, rgb(138, 146, 154), step(0.62, 0.9, N(9, 7)) * 0.22)
    scratch = step(0.972, 0.99, N(330, 5)) * step(0.55, 0.7, N(40, 9))
    img = mix(img, rgb(226, 230, 232), scratch * 0.5)
    return img, relief(0.5 + 0.22 * (tone - 0.5) + 0.2 * (roll - 0.5), 0.0005, size)


def concrete(seed=4, size=(1.0, 1.0), boards=0, base=(158, 154, 146)):
    """Cast concrete: cement skin, air holes, stains; boards = plank marks across y left by the formwork."""
    h = w = 1024
    rng, N = field(seed, h, w)
    v = np.broadcast_to((np.arange(h) / h)[:, None], (h, w))
    big, mid, fine, grit = N(4, 5), N(17, 21), N(90, 90), N(500, 500)
    img = np.broadcast_to(rgb(*base), (h, w, 3)) * (0.86 + 0.16 * big + 0.12 * (mid - 0.5) + 0.1 * (fine - 0.5) + 0.12 * (grit - 0.5))[..., None]
    img = mix(img, rgb(190, 186, 176), step(0.6, 0.85, N(6, 9) * 0.6 + mid * 0.4) * 0.5)
    img = mix(img, rgb(112, 108, 100), step(0.62, 0.86, N(5, 11) * 0.65 + fine * 0.35) * 0.45)
    height = 0.6 + 0.16 * (mid - 0.5) + 0.12 * (fine - 0.5) + 0.12 * (grit - 0.5)
    if boards:
        at = v * boards
        step_ = np.random.default_rng(seed + 1).random(boards)[at.astype(int) % boards]
        joint = 1 - step(0.0, 0.035, np.minimum(at % 1, 1 - at % 1) + (N(8, 60) - 0.5) * 0.02)
        grain = N(300, 8) * 0.6 + N(130, 5) * 0.4
        height += 0.22 * (step_ - 0.5) + 0.14 * (grain - 0.5) + 0.35 * joint
        img = img * (0.93 + 0.12 * step_ + 0.1 * (grain - 0.5))[..., None]
        img = mix(img, rgb(118, 114, 106), joint * 0.55)
    holes = np.maximum(spots(rng, h, w, 170, 1.5, 7), spots(rng, h, w, 60, 1, 3))
    img = mix(img, rgb(84, 80, 74), holes * 0.75)
    height -= holes * 0.5
    return img, relief(height, 0.005, size)


def plastic(seed=6, size=(1.0, 1.0)):
    """Data for a moulded tank, not a colour: red = lighter or darker, green = dust and streaks down, blue = scuffs."""
    h = w = 1024
    rng, N = field(seed, h, w)
    smear = N(3, 22) * 0.5 + N(6, 60) * 0.3 + N(12, 130) * 0.2
    dust = N(5, 5) * 0.5 + N(40, 40) * 0.3 + N(256, 256) * 0.2
    scuff = np.zeros((h, w))
    for _ in range(46):  # short curved scratches from handling
        x, y, a = rng.random() * w, rng.random() * h, rng.normal(0, 0.5)
        for s in range(int(rng.integers(14, 90))):
            a += rng.normal(0, 0.02)
            x, y = x + np.cos(a) * 1.4, y + np.sin(a) * 1.4
            scuff[int(y) % h, int(x) % w] = 1
    scuff = np.maximum(scuff, (np.roll(scuff, 1, 0) + np.roll(scuff, 1, 1)) * 0.4)
    data = np.stack([smear * 0.6 + N(8, 8) * 0.4, step(0.4, 0.85, smear * 0.55 + dust * 0.45), np.clip(scuff, 0, 1)], -1)
    peel = N(130, 130) * 0.6 + N(260, 260) * 0.4
    return data, relief(0.5 + 0.3 * (peel - 0.5) + 0.35 * (N(9, 9) - 0.5), 0.0016, size)


def painted_steel(seed=8, size=(0.8, 0.8), base=(92, 100, 106)):
    """Brushed-on grey paint with chips and rust breaking through."""
    h = w = 1024
    rng, N = field(seed, h, w)
    brush = N(260, 9) * 0.6 + N(110, 5) * 0.4
    fine, grit, patch = N(80, 80), N(420, 420), N(6, 6) * 0.55 + N(19, 19) * 0.45
    img = np.broadcast_to(rgb(*base), (h, w, 3)) * (0.88 + 0.16 * (brush - 0.5) + 0.2 * (patch - 0.2) + 0.06 * (grit - 0.5))[..., None]
    worn = step(0.71, 0.76, patch * 0.68 + fine * 0.2 + grit * 0.12)
    halo = step(0.6, 0.74, patch * 0.72 + fine * 0.28)
    img = mix(img, rgb(146, 98, 62), halo * 0.35)
    img = mix(img, mix(np.broadcast_to(rgb(132, 72, 38), (h, w, 3)).copy(), rgb(88, 48, 30), fine), worn)
    img *= (0.94 + 0.12 * grit)[..., None]
    return img, relief(0.6 + 0.2 * (brush - 0.5) - 0.25 * worn + 0.3 * worn * (fine - 0.5), 0.0012, size)


def gypsum_paper(seed=9, size=(1.2, 1.2)):
    """Face paper of a gypsum board: warm grey, faint fibres, a few rubs and pencil marks."""
    h = w = 1024
    rng, N = field(seed, h, w)
    fibre = N(500, 120) * 0.5 + N(120, 500) * 0.5
    img = np.broadcast_to(rgb(202, 198, 187), (h, w, 3)) * (0.95 + 0.07 * (N(4, 4) - 0.5) + 0.06 * (fibre - 0.5) + 0.05 * (N(30, 30) - 0.5))[..., None]
    img = mix(img, rgb(176, 168, 152), step(0.68, 0.9, N(8, 11) * 0.6 + N(60, 60) * 0.4) * 0.35)
    img = mix(img, rgb(138, 122, 98), spots(rng, h, w, 60, 0.8, 2.2) * 0.35)
    return img, relief(0.5 + 0.25 * (fibre - 0.5) + 0.2 * (N(12, 12) - 0.5), 0.0009, size)


def emulsion(seed=10, size=(1.2, 1.2)):
    """Rolled wall paint: near-white with the fine stipple and soft lanes of a roller."""
    h = w = 1024
    rng, N = field(seed, h, w)
    stipple = N(230, 230) * 0.6 + N(420, 420) * 0.4
    lane = N(3, 9)
    img = np.broadcast_to(rgb(246, 244, 238), (h, w, 3)) * (0.985 + 0.02 * (lane - 0.5) + 0.02 * (stipple - 0.5))[..., None]
    return img, relief(0.5 + 0.35 * (stipple - 0.5) + 0.25 * (lane - 0.5), 0.0011, size)


def chequer(size=(0.24, 0.24)):
    """Raised tear drops of a chequer plate (plat bordes), turned a quarter from one to the next."""
    n, k = 512, 8
    v, u = np.meshgrid(np.arange(n) / n * k, np.arange(n) / n * k, indexing="ij")
    out = np.zeros((n, n))
    turn = (np.floor(u) + np.floor(v)) % 2
    a, b = u % 1 - 0.5, v % 1 - 0.5
    s = np.where(turn > 0, 1, -1)
    p, q = (a + s * b) * 0.7071, (b - s * a) * 0.7071
    out = 1 - step(0.75, 1.0, np.hypot(p / 0.44, q / 0.1))
    _, N = field(12, n, n)
    return relief(0.25 + 0.55 * out + 0.08 * (N(60, 60) - 0.5), 0.003, size)


def water(size=(0.8, 0.8)):
    """Small crossing ripples for the water's surface."""
    n = 512
    v, u = np.meshgrid(np.arange(n) / n, np.arange(n) / n, indexing="ij")
    rng = np.random.default_rng(3)
    h = np.zeros((n, n))
    for _ in range(26):
        kx, ky = rng.integers(-9, 10), rng.integers(-9, 10)
        h += np.sin((kx * u + ky * v) * 2 * np.pi + rng.random() * 6.28) / (2 + np.hypot(kx, ky))
    h = (h - h.min()) / (h.max() - h.min())
    return relief(h, 0.02, size)


def compound(seed=14):
    """Data for joint compound: red = trowel tone, green = how far its edge runs, blue = thin places."""
    h = w = 1024
    rng, N = field(seed, h, w)
    pull = N(150, 4) * 0.5 + N(40, 3) * 0.3 + N(14, 14) * 0.2
    return np.stack([pull, N(9, 9) * 0.6 + N(33, 33) * 0.4, N(20, 50) * 0.6 + N(130, 130) * 0.4], -1)


def casing(seed=18):
    """Used plastic casing, near white so it can be tinted: rubbed dust, grimy patches and fine scratches."""
    h = w = 1024
    rng, N = field(seed, h, w)
    img = np.ones((h, w, 3)) * (0.93 + 0.08 * (N(7, 7) - 0.5) + 0.03 * (N(300, 300) - 0.5))[..., None]
    img = mix(img, rgb(168, 150, 130), step(0.35, 0.95, N(5, 7) * 0.7 + N(60, 60) * 0.3) * 0.26)
    img = mix(img, rgb(226, 214, 196), step(0.6, 0.95, N(12, 12) * 0.5 + N(200, 200) * 0.5) * 0.4)
    mark = np.zeros((h, w))
    for _ in range(60):
        x, y, a, dark = rng.random() * w, rng.random() * h, rng.random() * 6.28, rng.random()
        for _ in range(int(rng.integers(12, 110))):
            a += rng.normal(0, 0.015)
            x, y = x + np.cos(a) * 1.3, y + np.sin(a) * 1.3
            mark[int(y) % h, int(x) % w] = 0.3 + 0.6 * dark
    mark = np.maximum(mark, np.roll(mark, 1, 0) * 0.5)
    img = mix(img, rgb(120, 104, 92), mark * 0.55)
    return mix(img, rgb(112, 92, 74), spots(rng, h, w, 70, 1, 3.5) * 0.5)
