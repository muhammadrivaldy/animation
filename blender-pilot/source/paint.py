"""Painted surfaces for the plants other than the mango. Everything is computed and seeded: no photos."""
import numpy as np

from bark import cells, noise, rgb, step


def mix(img, color, k):
    return img + (color - img) * np.asarray(k)[..., None]


def grid(h, w):
    """v (up, 0..1) and u (0..1) of every pixel; row 0 is the bottom, as Blender stores images."""
    return np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing="ij")


def relief(height, depth, size):
    """Normal xy + height for the bark shader. depth = metres between lowest and highest, size = metres (w, h)."""
    h, w = height.shape
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * depth / (2 * size[0] / w)
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * depth / (2 * size[1] / h)
    z = 1 / np.sqrt(dx * dx + dy * dy + 1)
    return np.stack([-dx * z * 0.5 + 0.5, -dy * z * 0.5 + 0.5, np.clip(height, 0, 1)], -1)


def blade(rng, w, h, half_width, colors, kind="plain", veins=(14, 0.12, 0.4), lines=0, midrib=0.07):
    """One leaf skin, stalk at the left. colors = base, middle, tip, vein, rim.
    veins = side veins per leaf, how far they sweep forward, strength; lines = veins that run along the leaf."""
    base, mid, tip, vein, rim = (rgb(*c) for c in colors)
    U, V = np.meshgrid((np.linspace(0, 1, w) - 0.03) / 0.94, np.linspace(-1, 1, h) / 0.92)
    A, wide = np.abs(V), np.maximum(half_width(np.clip(U, 0, 1)), 0.01)
    patch, fine = noise(rng, 4, 9, h, w), noise(rng, max(8, h // 14), w // 16, h, w)
    img = mix(np.broadcast_to(base, U.shape + (3,)).copy(), mid, step(0.0, 0.45, U + (patch - 0.5) * 0.25))
    img = mix(img, tip, step(0.5, 1.05, U + (patch - 0.5) * 0.4) * 0.8)
    img *= (0.92 + 0.16 * fine)[..., None]
    count, sweep, strength = veins
    if count:
        phase = (U - A * sweep) * count % 1
        img = mix(img, img * 0.86, step(0.1, 0.5, phase) * (1 - step(0.5, 0.95, phase)) * 0.8)
        img = mix(img, vein, (1 - step(0.03, 0.12, np.minimum(phase, 1 - phase))) * strength * (1 - step(0.75, 0.97, A)))
    if lines:
        phase = A * lines % 1
        img = mix(img, vein, (1 - step(0.05, 0.3, np.minimum(phase, 1 - phase))) * 0.28)
    edge = U + (patch - 0.5) * 0.4 + A * 0.08
    if kind == "yellow":
        img = mix(img, rgb(214, 184, 70), step(0.35, 0.8, A * 0.35 + U * 0.5 + (patch - 0.5) * 0.9 + 0.15) * 0.92)
        img = mix(img, rgb(128, 86, 44), step(0.92, 1.02, edge))
    if kind == "burnt":
        img = mix(img, rgb(204, 176, 84), step(0.66, 0.78, edge) * 0.9)
        img = mix(img, rgb(146, 104, 62) * (0.85 + 0.3 * fine[..., None]), step(0.8, 0.86, edge))
    if kind == "dots":
        for _ in range(7):
            cu, cv, r = rng.uniform(0.15, 0.85), rng.uniform(-0.7, 0.7), rng.uniform(0.008, 0.017)
            d = np.hypot(U - cu, (V - cv) * wide) / r * (0.85 + 0.35 * fine)
            img = mix(img, rgb(176, 166, 86), (1 - step(1.2, 2.2, d)) * 0.5)
            img = mix(img, rgb(58, 44, 28), 1 - step(0.75, 1.15, d))
    if kind == "dry":
        img = mix(rgb(158, 122, 78) * (0.68 + 0.5 * patch + 0.22 * fine)[..., None], img, 0.1)
        vein = rgb(196, 164, 116)
    img = mix(img, vein, (1 - step(midrib * 0.6, midrib, A * (0.6 + 0.4 * U))) * 0.9)
    return mix(img, rim, step(0.93, 0.99, A) * 0.45)


def atlas(cells):
    """Cells in two columns, first cell top left, the way plantKit.tsx looks them up."""
    h, w = cells[0].shape[:2]
    out = np.zeros((h * ((len(cells) + 1) // 2), w * 2, 3))
    for i, c in enumerate(cells):
        out[i // 2 * h : i // 2 * h + h, i % 2 * w : i % 2 * w + w] = c
    return out


def soil():
    prng = np.random.default_rng(4)
    N = lambda c, d: noise(prng, c, d, 768, 768)
    v, u = grid(768, 768)
    clod, tone = cells(prng, 46, 46, u + (N(9, 9) - 0.5) * 0.04, v + (N(9, 9) - 0.5) * 0.04)
    img = mix(np.broadcast_to(rgb(92, 68, 46), u.shape + (3,)).copy(), rgb(122, 94, 64), step(0.3, 0.75, N(6, 6) * 0.6 + N(30, 30) * 0.4))
    img *= (0.88 + 0.12 * step(0, 0.4, clod) + 0.16 * (tone - 0.5) + 0.16 * (N(190, 190) - 0.5))[..., None]
    return mix(img, rgb(170, 142, 92), step(0.72, 0.84, N(70, 24)) * 0.5)  # scraps of dry leaf
