"""Wall brackets and pipes of the AC outdoor unit on main-house (rumah_luar.py), used by ac_outdoor.py."""
import numpy as np

import solid as S


def brackets(mesh, fr, c):
    for x in (-0.33, 0.33):
        ang_ = S.fold([(-0.02, -0.04), (-0.02, 0), (0.02, 0)], 0.004)
        fr.put(mesh, S.sweep(ang_, [(x, 0, -0.043), (x, 0, 0.1), (x, 0, 0.34)], (0, 1, 0)), variant=c["iron"], dirt=0.2, ink=0.003)
        fr.put(mesh, S.sweep(ang_, [(x, 0.0, -0.043), (x, -0.2, -0.043), (x, -0.36, -0.043)], (0, 0, 1)), variant=c["iron"], dirt=0.2, ink=0.003)
        fr.put(mesh, S.tube([(x - 0.012, -0.33, -0.036), (x - 0.012, -0.03, 0.29)], 0.009, 8), variant=c["iron"], dirt=0.2, ink=0.0026)
        for yy in (-0.08, -0.3):
            fr.put(mesh, [S.move(q, (x + 0.004, yy, -0.041), S.facing((0, 0, 1))) for q in S.bolt(0.009, 0.007, 0.014, 0.008, 0.005)], variant=c["steel"], dirt=0.3, ink=0.0014)


def pipes(mesh, fr, c):
    """Insulated pipes, taped together, with a drip loop up into the wall."""
    for i, (yy, r) in enumerate(((0.07, 0.0155), (0.12, 0.012))):
        pts = [(0.385, yy, 0.13), (0.43, yy, 0.13), (0.47 - i * 0.006, yy + 0.05, 0.06 + i * 0.022), (0.47 - i * 0.006, 0.8 + i * 0.03, -0.045 + i * 0.024), (0.47 - i * 0.006, 0.93 + i * 0.02, -0.06 + i * 0.01), (0.47 - i * 0.006, 0.94 + i * 0.02, -0.13)]
        run = S.bend(pts, 0.04, 6, 0.03)
        fr.put(mesh, S.tube(run, r, 10, up=(0.2, 0.1, 1), wave=1 + 0.05 * np.sin(np.arange(len(run)) * 1.9)), variant=c["white"], dirt=0.22, ink=0.003)
        fr.put(mesh, S.box((0.388, yy - 0.02, 0.115), (0.402, yy + 0.02, 0.145), 0.003), variant=c["brass"], ink=0.0015)
    fr.put(mesh, S.move(S.lathe([(0, 0), (0.04, 0), (0.036, 0.008), (0.026, 0.01), (0, 0.01)], 20), (0.468, 0.95, -0.081), S.facing((0, 0, 1))), variant=c["white"], dirt=0.15, ink=0.002)
    for yy in (0.35, 0.62):
        fr.put(mesh, S.box((0.44, yy, -0.081), (0.492, yy + 0.016, 0.03 - (yy - 0.3) * 0.13), 0.002), variant=c["grey"], ink=0.0016)
