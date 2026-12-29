"""Paints the mango tree's leaf and fruit skins as images. Everything is computed and seeded: no photos."""
import numpy as np

RNG = np.random.default_rng(11)
rgb = lambda *c: np.array(c, float) / 255


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(img, color, k):
    return img + (color - img) * np.asarray(k)[..., None]


def value_noise(h, w, cells_y, cells_x, wrap_x=False):
    g = RNG.random((cells_y + 2, cells_x + 1))
    if wrap_x:
        g[:, cells_x] = g[:, 0]
    y, x = np.linspace(0, cells_y, h, endpoint=False), np.linspace(0, cells_x, w, endpoint=False)
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = step(0, 1, y - yi)[:, None], step(0, 1, x - xi)[None]
    p = lambda a, b: g[np.ix_(yi + a, xi + b)]
    return (p(0, 0) * (1 - fx) + p(0, 1) * fx) * (1 - fy) + (p(1, 0) * (1 - fx) + p(1, 1) * fx) * fy


# --- leaves: an atlas of LEAF_COLS x LEAF_ROWS different leaves -----------------------------------------------

LEAF_COLS, LEAF_ROWS, CELL_W, CELL_H = 2, 7, 640, 192
KINDS = ["plain", "plain", "plain", "plain", "dots", "dots", "spots", "spots", "yellow", "burnt", "flush", "flush", "dry", "dry"]
PAD_U, PAD_V = 0.03, 0.08  # colour carried past the leaf edge, so neighbouring cells never bleed in


def paint_leaf(kind, half_width):
    u = (np.linspace(0, 1, CELL_W) - PAD_U) / (1 - 2 * PAD_U)
    v = (np.linspace(-1, 1, CELL_H)) / (1 - 2 * PAD_V)
    U, V = np.meshgrid(u, v)
    A = np.abs(V)
    Y = V * np.maximum(half_width(np.clip(U, 0, 1)), 0.02)  # real distance across, in leaf lengths
    patch = value_noise(CELL_H, CELL_W, 4, 9)
    fine = value_noise(CELL_H, CELL_W, 14, 40)
    flush = kind == "flush"
    base, mid, tip = (
        (rgb(196, 104, 72), rgb(220, 138, 88), rgb(178, 84, 66)) if flush else (rgb(66, 108, 44), rgb(92, 140, 54), rgb(116, 160, 66))
    )
    img = mix(np.broadcast_to(base, U.shape + (3,)).copy(), mid, step(0.0, 0.45, U + (patch - 0.5) * 0.2))
    img = mix(img, tip, step(0.55, 1.05, U + (patch - 0.5) * 0.35) * 0.8)
    img *= (0.93 + 0.14 * fine)[..., None]
    if kind == "yellow":
        k = step(0.55, 0.95, A * 0.45 + U * 0.5 + (patch - 0.5) * 0.9 + 0.15)
        img = mix(img, rgb(226, 190, 72), k * 0.95)
    # side veins sweep forward from the midrib; the blade sinks a little on one side of each
    phase = (U - A * 0.09) * 21 % 1
    img = mix(img, img * 0.88, step(0.12, 0.5, phase) * (1 - step(0.5, 0.95, phase)) * 0.8)
    img = mix(img, rgb(240, 196, 150) if flush else rgb(164, 190, 102), (1 - step(0.04, 0.13, np.minimum(phase, 1 - phase))) * 0.4 * (1 - step(0.75, 0.95, A)))
    if kind == "burnt":
        edge = U + (patch - 0.5) * 0.28 + A * 0.05
        img = mix(img, rgb(222, 190, 84), step(0.62, 0.74, edge))
        img = mix(img, rgb(74, 48, 30), step(0.74, 0.76, edge))
        img = mix(img, rgb(150, 104, 60) * (0.85 + 0.3 * fine[..., None]), step(0.77, 0.8, edge))
    count, sizes = {"dots": (9, (0.005, 0.011)), "spots": (5, (0.01, 0.021)), "yellow": (8, (0.006, 0.014)), "burnt": (4, (0.006, 0.012))}.get(kind, (0, (0, 0)))
    for _ in range(count):
        cu, cv, r = RNG.uniform(0.2, 0.84), RNG.uniform(-0.72, 0.72), RNG.uniform(*sizes)
        cy = cv * float(half_width(np.array([cu]))[0])
        d = np.hypot(U - cu, Y - cy) / r * (0.85 + 0.35 * fine)
        img = mix(img, rgb(222, 206, 96), (1 - step(1.3, 2.5, d)) * (0.65 if r > 0.01 else 0.3))
        img = mix(img, rgb(118, 78, 38), 1 - step(1.05, 1.4, d))
        img = mix(img, rgb(34, 28, 22), 1 - step(0.75, 1.0, d))
    img = mix(img, rgb(250, 214, 168) if flush else rgb(204, 214, 138), 1 - step(0.003, 0.007, A * np.interp(U, [0, 0.2, 1], [0.05, 0.085, 0.1]) / (1.15 - 0.7 * np.clip(U, 0, 1))))
    if kind == "dry":
        img = mix(rgb(150, 108, 66) * (0.7 + 0.5 * patch + 0.2 * fine)[..., None], img, 0.12)
        img = mix(img, rgb(196, 160, 108), 1 - step(0.004, 0.01, A * 0.09))
    img = mix(img, rgb(120, 52, 42) if flush else rgb(150, 172, 92), step(0.93, 0.98, A) * 0.45)
    return img


def leaf_atlas(half_width):
    out = np.zeros((CELL_H * LEAF_ROWS, CELL_W * LEAF_COLS, 3))
    for i, kind in enumerate(KINDS):
        y, x = i // LEAF_COLS * CELL_H, i % LEAF_COLS * CELL_W
        out[y : y + CELL_H, x : x + CELL_W] = paint_leaf(kind, half_width)
    return out


# --- mango: unwrapped skin, u around the fruit, v from the tip (0) to the stalk (1) ----------------------------

def mango_skin(ripe):
    H, W = 768, 1024
    v, u = np.meshgrid(np.linspace(0, 1, H), np.linspace(0, 1, W, endpoint=False), indexing="ij")
    big, small = value_noise(H, W, 3, 4, True), value_noise(H, W, 9, 12, True)
    wob = (big - 0.5) * 0.3 + (small - 0.5) * 0.14
    upper = step(0.22, 0.62, v)  # the blush sits on the shoulders and fades out before the tip
    sun = 0.5 + 0.5 * np.cos((u - 0.3) * 2 * np.pi)  # the side that faced the sun
    if ripe:
        img = mix(np.broadcast_to(rgb(240, 182, 62), u.shape + (3,)).copy(), rgb(226, 206, 92), 1 - step(0.05, 0.42, v + wob * 0.5))
        img = mix(img, rgb(242, 134, 44), step(0.4, 0.95, v * 0.6 + sun * 0.5 + wob) * 0.85 * upper)
        img = mix(img, rgb(210, 58, 44), step(0.68, 1.12, v * 0.65 + sun * 0.5 + wob) * 0.9 * upper)
        img = mix(img, rgb(150, 160, 66), step(0.93, 1.0, v + wob * 0.08) * 0.7)
        pale, dark = rgb(255, 236, 168), rgb(92, 48, 28)
    else:
        img = mix(np.broadcast_to(rgb(140, 176, 78), u.shape + (3,)).copy(), rgb(176, 198, 98), 1 - step(0.05, 0.45, v + wob * 0.5))
        img = mix(img, rgb(88, 134, 58), step(0.55, 0.95, v + wob * 0.6))
        img = mix(img, rgb(164, 92, 74), step(0.75, 1.15, v * 0.6 + sun * 0.6 + wob) * 0.6 * upper)
        pale, dark = rgb(214, 226, 150), rgb(52, 58, 30)
    img *= (0.975 + 0.05 * small)[..., None]

    def dots(n, sizes, color, k, soft=0.35):
        for _ in range(n):
            cv, cu, r = np.arccos(RNG.uniform(-0.96, 0.96)) / np.pi, RNG.random(), RNG.uniform(*sizes)
            y0, y1 = max(0, int((cv - 3 * r) * H)), min(H, int((cv + 3 * r) * H) + 2)
            around = np.abs(u[y0:y1] - cu)
            around = np.minimum(around, 1 - around) * 2 * np.sin(np.pi * np.clip(v[y0:y1], 0.02, 0.98))
            d = np.hypot(around * 0.95, v[y0:y1] - cv) / r
            img[y0:y1] = mix(img[y0:y1], color, (1 - step(1 - soft, 1 + soft, d)) * k)

    dots(420, (0.003, 0.0065), pale, 0.8)  # lenticels
    dots(30, (0.004, 0.009), dark, 0.85)
    dots(4, (0.012, 0.022), dark, 0.75, 0.55)  # anthracnose specks
    return img
