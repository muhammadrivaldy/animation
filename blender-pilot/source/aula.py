"""Gedung aula: the sizes every part shares (as in gedung-aula@1), its palettes, and pieces several parts are made of.
x right, y up, z towards the camera, section plane at z = 0, metres. The hall is 12 x 14 m, x -6..6, z -14..0."""
import math

import bmesh
import bpy
import numpy as np

import solid as S
from rumah import Frame, lines, report, rough, sheet, soft_box, split_caps, timber  # noqa: F401  (shared pieces)
from skeleton import unit  # noqa: F401

HW, LEN, T, FL = 6.0, 14.0, 0.2, 0.3
WTOP = FL + 5.0
PLAFON = FL + 4.4
XI, ZI = HW - T, -LEN + T
PITCH = math.radians(20)
TAN = math.tan(PITCH)
OVER = 0.8
RISE = 0.22  # underside of the roof sheets above the wall's outer top edge
yr = lambda x: WTOP + RISE + (HW - abs(x)) * TAN  # underside of the sheets
G_H = 0.125  # gording
EAVE = HW + OVER
ZB, ZF = -LEN - 0.75, T + 0.75  # roof ends, back and front
PLINTH = FL + 0.35
EXIT = dict(zc=-3.0, z0=-3.9, z1=-2.1, h=2.4)
WIN = dict(w=1.2, y0=FL + 0.95, y1=FL + 3.45)
WIN_R, WIN_L, WIN_F = [-6.6, -9.4, -12.0], [-2.6, -5.4, -8.2, -11.0], [-4.7, -3.1, 3.1, 4.7]
COLS = [-4.35, -7.4, -10.2]  # wall columns under the trusses, clear of every opening on both sides
TRUSS = [-0.32, *COLS, -13.6]
COLS_F = [1.9, 3.9, 5.85]
GATE = dict(x=1.0, h=2.4, top=FL + 2.95)  # front entrance: half width, door height, top of the light above it
PORCH = dict(x=2.25, z=2.75, col=1.95, colz=2.42, beam0=3.3, beam1=3.62)

# palettes (variant = place / 32); the hex colours are in the component, in the same order
THING = {n: i / 32 for i, n in enumerate("""white grey black iron steel brass gold green dark rubber crystal red
bamboo janur janur_dry janur_green rose_white rose_pink rose_red rose_peach flower_yellow leaf leaf_pale stem
terracotta ivory paper blue food porcelain wax glow""".split())}
CLOTH = {n: i / 8 for i, n in enumerate("cover sash drape cream curtain maroon fringe black".split())}
PAINT = {n: i / 8 for i, n in enumerate("wall inside accent trim ceiling panel".split())}
WOOD = {n: i / 16 for i, n in enumerate("kusen door wainscot gate board".split())}
FONT = "/usr/share/fonts/opentype/urw-base35/"


def moulding(profile, a, b, out, every=0.5, ends=0.0, shift=(0, 0)):
    """Profile [(out from the wall, up)] run straight from a to b along a wall that faces `out`. ends: extra length."""
    a, b, out = (np.asarray(p, float) for p in (a, b, out))
    d = unit(b - a)
    a, b = a - d * ends, b + d * ends
    n = max(2, round(np.linalg.norm(b - a) / every) + 1)
    V, F, UV = S.sweep(profile, a + (b - a) * np.linspace(0, 1, n)[:, None], (0, 1, 0), shift=shift)
    side = np.cross([0, 1, 0], d)
    if side.dot(out) < 0:  # the sweep's "side" points into the wall: mirror it
        k = (V - a) @ side
        V = V - 2 * k[:, None] * side
        F, UV = [f[::-1] for f in F], [u[::-1] for u in UV]
    return V, F, UV


def writing(body, size, depth, font, bevel=0.0, space=1.0, align="CENTER", steps=6):
    """Raised letters on z = 0, base line at y = 0."""
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.size, cu.align_x, cu.space_character, cu.resolution_u = body, size, align, space, steps
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = depth / 2, bevel, 1
    ob = bpy.data.objects.new("t", cu)
    bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    V, F, UV = S.from_bmesh(bm, (0, 0))
    V[:, 2] -= V[:, 2].min()
    return V, F, UV


def grid(P, uv=None, wrap=False, flip=False, shift=(0, 0)):
    """Open surface through rows x columns of points; uv = metres along (columns, rows) unless given."""
    P = np.asarray(P, float)
    m, n = P.shape[:2]
    if uv is None:
        du = np.concatenate([np.zeros((m, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1)
        dv = np.concatenate([np.zeros((1, n)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)], 0)
        uv = np.stack([du.mean(0)[None].repeat(m, 0) + shift[0], dv.mean(1)[:, None].repeat(n, 1) + shift[1]], -1)
    F, U = [], []
    cols = n if wrap else n - 1
    end = np.concatenate([uv, (uv[:, -1:] + np.linalg.norm(P[:, :1] - P[:, -1:], axis=2, keepdims=True) * [1, 0])], 1) if wrap else uv
    for i in range(m - 1):
        for j in range(cols):
            k = (j + 1) % n
            f = [i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]
            u = [tuple(end[i, j]), tuple(end[i, j + 1]), tuple(end[i + 1, j + 1]), tuple(end[i + 1, j])]
            F.append(tuple(f[::-1] if flip else f))
            U.append(u[::-1] if flip else u)
    return P.reshape(-1, 3), F, U


def ring(w, d, r, n):
    """Rounded rectangle seen from above, n points about evenly spaced: (x, z) and the outward direction."""
    t = np.linspace(0, math.tau, 720, endpoint=False)
    q = np.stack([np.sin(t), np.cos(t)], 1)
    c = np.sign(q) * np.maximum(np.array([w, d]) / 2 - r, 0)
    far = np.maximum(np.abs(q[:, 0]) / (w / 2), np.abs(q[:, 1]) / (d / 2))
    box = q / far[:, None]
    inner = np.clip(box, -np.array([w, d]) / 2 + r, np.array([w, d]) / 2 - r)
    n_ = box - inner
    L = np.linalg.norm(n_, axis=1, keepdims=True)
    P = np.where(L > 1e-6, inner + n_ / np.maximum(L, 1e-9) * r, box) if r else box
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0, append=P[:1]), axis=1))])
    at = np.interp(np.linspace(0, run[-1], n, endpoint=False), run, np.arange(721))
    pick = lambda k: np.interp(at, np.arange(721), np.append(P[:, k], P[0, k]))
    Q = np.stack([pick(0), pick(1)], 1)
    g = np.roll(Q, -1, 0) - np.roll(Q, 1, 0)
    return Q, unit(np.stack([-g[:, 1], g[:, 0]], 1)) * np.sign((Q * np.stack([-g[:, 1], g[:, 0]], 1)).sum())


def skirt(w, d, r, y0, y1, pleats, deep, rows=9, per=6, flare=0.02, rng=None, start=0.004):
    """Pleated cloth hanging from y1 to y0 round a rounded rectangle, folds deepening on the way down."""
    n = pleats * per
    Q, N = ring(w, d, r, n)
    t = np.arange(n) / per
    j = (rng or S.RNG).normal(0, 1, (4, pleats))
    k = t.astype(int)
    P = []
    for v in np.linspace(0, 1, rows):
        f = np.sin((t % 1) * math.tau + 0.5 * np.sin(v * 3 + j[0, k]) * v)
        f = np.sign(f) * np.abs(f) ** 0.8
        amp = start + (deep - start) * v**0.7 * (1 + 0.18 * j[1, k])
        off = f * amp + flare * v
        y = y1 + (y0 - y1) * v + 0.003 * v * j[2, k]
        P.append(np.stack([Q[:, 0] + N[:, 0] * off, y, Q[:, 1] + N[:, 1] * off], 1))
    V, F, UV = grid(P[::-1], wrap=True)
    f = F[0]
    if np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]]).dot([N[0, 0], 0, N[0, 1]]) < 0:
        F, UV = [f[::-1] for f in F], [u[::-1] for u in UV]
    return V, F, UV


def cloth_look(mesh, piece, colour, **kw):
    mesh.add(piece, variant=CLOTH[colour], sheet=True, **{"ink": 0.0018, **kw})


def joined(piece, matrix, at=(0, 0, 0)):
    return np.asarray(piece[0]) @ np.asarray(matrix, float).T + np.asarray(at, float), piece[1], piece[2]


def turn_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def finish(file, obs, looks, blend, hidden=()):
    """Exports, reports, and leaves a .blend that is pleasant to look at. looks: node -> (picture, tile, tint, rough)."""
    import plant
    import viewer

    folder = file.rsplit("/", 1)[0]
    plant.export(file)
    report(obs)
    for k, o in obs.items():
        if k in looks:
            name, tile, tint, rough_ = looks[k]
            S.look(o, bpy.data.images.load(f"{folder}/{name}.jpg", check_existing=True), tile, rough_, 0, tint)
    for k in hidden:
        obs[k].hide_set(True)
    viewer.stage(blend, viewer.show, 4.0, 26)
