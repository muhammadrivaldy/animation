"""Painted surfaces of the hall. Most come from the house's painter; new here: roof sheet, floor tile, carpet, steel.
Computed and seeded, no photos.  Run: blender -b --factory-startup -P aula_kulit.py -- <files dir>"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import rumah_kulit as R
from bark import cells, rgb, step
from paint import mix, relief
from surfaces import concrete, field, painted_steel, plastic, spots, zinc


def granite_tile(size=(1.2, 1.2)):
    """Polished 60 x 60 floor tile, cream: soft clouds, a few long pale and brown veins, fine speckle."""
    h = w = 1024
    rng, N = field(81, h, w)
    warp = N(4, 4) * 0.6 + N(9, 9) * 0.25 + N(27, 27) * 0.15
    img = mix(R.flat((226, 217, 200), h, w), rgb(241, 235, 223), step(0.3, 0.75, N(5, 6) * 0.6 + N(13, 17) * 0.4))
    for level, k, a, c in ((0.5, 0.012, 0.55, (250, 246, 238)), (0.41, 0.006, 0.4, (172, 150, 120)), (0.61, 0.005, 0.32, (160, 138, 110))):
        vein = 1 - step(0, k * (0.4 + 1.8 * N(7, 7)), np.abs(warp - level))
        img = mix(img, rgb(*c), vein * a * step(0.4, 0.75, N(5, 4)))
    grit = N(420, 420)
    return img * (0.97 + 0.06 * (grit - 0.5))[..., None]


def carpet(size=(0.5, 0.5)):
    """Needle-felt event carpet, near white so it can be tinted: tangled fibres, trodden lanes, lint."""
    h = w = 768
    rng, N = field(82, h, w)
    a, b, fine = N(190, 60), N(60, 190), N(380, 380)
    fibre = np.maximum(a, b) * 0.6 + fine * 0.4
    img = np.ones((h, w, 3)) * (0.5 + 0.5 * fibre + 0.12 * (N(5, 5) - 0.5))[..., None]
    img = mix(img, rgb(255, 250, 240), spots(rng, h, w, 26, 0.8, 2.0) * 0.5)
    return img, relief(0.3 + 0.6 * fibre, 0.0028, size)


def roof_sheet(size=(1.0, 1.0)):
    """Zincalume after a few rains: spangle, dull drying marks, thin dust runs down the slope (along v)."""
    img, rel = zinc(83, size)
    h, w = img.shape[:2]
    rng, N = field(84, h, w)
    run = N(3, 160) * 0.6 + N(7, 60) * 0.4
    img = mix(img, rgb(156, 154, 146), step(0.55, 0.9, run) * 0.4)
    img = mix(img, rgb(224, 228, 230), step(0.62, 0.92, N(4, 90)) * 0.3)
    img = mix(img, rgb(128, 122, 110), spots(rng, h, w, 110, 1.5, 7) * 0.3)
    return img, rel


KEEP = {k: R.ALL[k] for k in ("cat", "bata", "cor", "beton", "noda", "kayu", "kain", "batu")}
ALL = {**KEEP, "granit": lambda: (granite_tile(), None), "permadani": carpet, "spandek": roof_sheet, "besi": lambda: painted_steel(85, (0.8, 0.8), (112, 120, 126))}

if __name__ == "__main__":
    import plant
    import solid as S

    args = plant.start()
    for name in args[1:] or ALL:
        col, rel = ALL[name]()
        S.save(args[0], name, col)
        if rel is not None:
            S.save(args[0], f"{name}-relief", rel)
        print("SKIN", name, col.shape, np.round(col.mean((0, 1)), 3))
