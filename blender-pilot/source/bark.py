"""Paints seamless mango bark: grey-brown plates split by long cracks, with orange-brown showing in the cracks.
One tile covers TILE_W x TILE_L metres of a trunk. Returns colour, and relief (normal xy + height)."""
import numpy as np

W, H = 1024, 2048
TILE_W, TILE_L = 0.42, 0.84
rgb = lambda *c: np.array(c, float) / 255


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(rng, cy, cx, h=H, w=W):
    """Value noise that repeats on both edges."""
    g = rng.random((cy, cx))
    y, x = np.arange(h) / h * cy, np.arange(w) / w * cx
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = step(0, 1, y - yi)[:, None], step(0, 1, x - xi)[None]
    p = lambda a, b: g[np.ix_((yi + a) % cy, (xi + b) % cx)]
    return (p(0, 0) * (1 - fx) + p(0, 1) * fx) * (1 - fy) + (p(1, 0) * (1 - fx) + p(1, 1) * fx) * fy


def cells(rng, cy, cx, x, y, cross=1.0):
    """Repeating Worley cells: distance to the nearest border (0 on it) and a random value per cell.
    cross < 1 fades the borders that run across the grain, so the long cracks lead."""
    jy, jx, tone = rng.random((cy, cx)) * 0.9 + 0.05, rng.random((cy, cx)) * 0.9 + 0.05, rng.random((cy, cx))
    u, v = x * cx, y * cy
    ui, vi = np.floor(u).astype(int), np.floor(v).astype(int)
    big = lambda: np.full(x.shape, 9.0)
    f1, f2, who = big(), big(), np.zeros(x.shape)
    x1, y1, xb, yb = big(), big(), big(), big()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            a, b = (vi + dy) % cy, (ui + dx) % cx
            ox, oy = ui + dx + jx[a, b] - u, vi + dy + jy[a, b] - v
            d = np.hypot(ox, oy)
            first, second = d < f1, (d >= f1) & (d < f2)
            xb, yb = np.where(first, x1, np.where(second, ox, xb)), np.where(first, y1, np.where(second, oy, yb))
            f2 = np.where(first, f1, np.where(second, d, f2))
            x1, y1, who, f1 = (np.where(first, n, o) for n, o in ((ox, x1), (oy, y1), (tone[a, b], who), (d, f1)))
    along = np.abs(yb - y1) / (np.hypot(xb - x1, yb - y1) + 1e-6)  # 1 where the border runs across the grain
    return (f2 - f1) / (1 - (1 - cross) * step(0.45, 0.95, along)), who


def paint(seed=3):
    rng = np.random.default_rng(seed)
    y, x = np.meshgrid(np.arange(H) / H, np.arange(W) / W, indexing="ij")
    # wobble everything sideways so no crack runs straight, and roughen the edges
    x2 = x + (noise(rng, 7, 4) - 0.5) * 0.1 + (noise(rng, 26, 12) - 0.5) * 0.035 + (noise(rng, 90, 60) - 0.5) * 0.014 + (noise(rng, 300, 170) - 0.5) * 0.005
    y2 = y + (noise(rng, 9, 22) - 0.5) * 0.07 + (noise(rng, 60, 60) - 0.5) * 0.012 + (noise(rng, 250, 170) - 0.5) * 0.004
    plate, tone = cells(rng, 10, 19, x2, y2, 0.42)  # plates about 2 x 8 cm
    chip, chip_tone = cells(rng, 34, 34, x2 + 0.013, y2, 0.8)  # flakes on them
    open_ = 0.55 + 0.9 * noise(rng, 8, 9)  # cracks open and close along their length
    rift = np.abs(noise(rng, 4, 17) * 0.7 + noise(rng, 11, 34) * 0.3 - 0.5)  # long rifts, right through the plates
    fibre = noise(rng, 70, 340) * 0.6 + noise(rng, 170, 512) * 0.4
    grit = noise(rng, 512, 340)
    ridge = noise(rng, 16, 90)
    patch = noise(rng, 6, 4)

    face = step(0.0, 0.3, plate / open_)
    height = 0.2 + 0.6 * face * (0.7 + 0.3 * tone)
    height -= 0.12 * (1 - step(0.0, 0.2, chip)) * face
    height += 0.14 * (chip_tone - 0.5) * face
    height *= 0.45 + 0.55 * step(0.0, 0.05, rift)
    height += 0.16 * (ridge - 0.5) * (0.4 + face) + 0.12 * (fibre - 0.5) + 0.05 * (grit - 0.5)

    mix = lambda a, b, k: a + (b - a) * k[..., None]
    col = mix(np.broadcast_to(rgb(134, 119, 101), x.shape + (3,)), rgb(158, 146, 128), step(0.35, 0.8, tone * 0.5 + patch * 0.6))
    col = mix(col, rgb(112, 92, 73), step(0.5, 0.9, chip_tone * 0.6 + (1 - patch) * 0.5) * 0.8)
    col = mix(col, rgb(146, 104, 74), (tone > 0.94) * step(0.1, 0.5, plate) * 0.3)  # freshly flaked plates
    col = mix(col, rgb(120, 78, 50), (1 - step(0.3, 0.5, height)) * (0.35 + 0.5 * patch))
    col = mix(col, rgb(48, 37, 29), 1 - step(0.1, 0.33, height))
    col *= (0.8 + 0.28 * fibre + 0.12 * grit)[..., None]
    col *= (0.8 + 0.32 * step(0.25, 0.9, height))[..., None]

    # slopes in real units: DEPTH metres between the crack floor and the plate tops
    DEPTH = 0.011
    soft = (height + np.roll(height, 1, 0) + np.roll(height, 1, 1) + np.roll(height, (1, 1), (0, 1))) / 4
    dx = (np.roll(soft, -1, 1) - np.roll(soft, 1, 1)) * DEPTH / (2 * TILE_W / W)
    dy = (np.roll(soft, -1, 0) - np.roll(soft, 1, 0)) * DEPTH / (2 * TILE_L / H)
    z = 1 / np.sqrt(dx * dx + dy * dy + 1)
    relief = np.stack([-dx * z * 0.5 + 0.5, -dy * z * 0.5 + 0.5, np.clip(height, 0, 1)], -1)
    return np.clip(col, 0, 1), relief
