"""Building kit of the desa. Shapes are made in the videos' axes (x right, y up, z to the front), in metres.
An asset is a set of groups (badan, atap, isi, …) the component can show or hide. `simpan` bakes the open-air shade and
writes ../model/<name>.bin, a compact format read by ../model.ts."""
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path += [HERE, os.path.join(HERE, "../../blender-pilot/source")]
sys.dont_write_bytecode = True
import plant
import rumah as R
import solid as S
from bahan import KIND
from skeleton import unit

rng = np.random.default_rng(1)
T0 = time.time()
A = lambda *p: np.array(p, float)
UP = A(0, 1, 0)


def benih(n):
    global rng
    rng = np.random.default_rng(n)
    S.RNG = np.random.default_rng(n + 1)


def mulai():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plant.SCENE = bpy.context.scene


CUBE = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]


# ---- groups ----------------------------------------------------------------------------------------------------------
class Grup:
    def __init__(self, name):
        self.name, self.V, self.F, self.UV, self.D, self.n = name, [], [], [], [], 0

    def add(self, piece, kind, tone=None, dirt=0.0, ink=0.004, sheet=False):
        """piece: (V, faces, uv per corner) or a list of them. sheet: the faces already point the right way."""
        if isinstance(piece, list):
            for p in piece:
                self.add(p, kind, tone, dirt, ink, sheet)
            return self
        V, F, UV = piece
        V = np.asarray(V, float)
        if not len(V):
            return self
        if not sheet and volume(V, F) < 0:
            F, UV = [f[::-1] for f in F], [u[::-1] for u in UV]
        k = KIND[kind] if isinstance(kind, str) else kind
        n = len(V)
        if tone is None:
            tone = rng.random()
        self.V.append(V)
        c = self.n
        self.F += [tuple(int(i) + c for i in f) for f in F]
        self.UV.append(np.concatenate([np.asarray(u, float).reshape(-1, 2) for u in UV]))
        self.D.append(np.stack([np.broadcast_to(np.asarray(x, float), n) for x in (k, tone, dirt, ink)], 1))
        self.n += n
        return self


class Aset:
    """All groups of one thing. `at`: a frame that later pieces are placed in."""

    def __init__(self, name, seed=1):
        benih(seed)
        self.name, self.g = name, {}
        self.now = "badan"
        self.frames = []

    def grup(self, name):
        self.now = name
        return self

    def add(self, piece, kind, **kw):
        if self.now not in self.g:
            self.g[self.now] = Grup(self.now)
        for at, turn in reversed(self.frames):
            piece = [S.move(p, at, turn) for p in piece] if isinstance(piece, list) else S.move(piece, at, turn)
        self.g[self.now].add(piece, kind, **kw)
        return self

    def di(self, at, putar=0.0, turn=None):
        """with a.di((x, y, z), degrees): everything inside is placed there. 0 faces the front, 90 faces right (+x)."""
        return _Di(self, at, turn if turn is not None else S.spin(math.radians(putar)))

    # short hands
    def box(self, lo, hi, kind, round_=0.0, **kw):
        lo, hi = np.minimum(lo, hi), np.maximum(lo, hi)
        kw.setdefault("ink", 0.004)
        return self.add(S.box(lo, hi, round_, 1) if round_ else bx(lo, hi), kind, **kw)

    def tube(self, path, r, kind, sides=8, **kw):
        return self.add(S.tube(path, r, sides), kind, **kw)

    def lathe(self, outline, kind, at=(0, 0, 0), sides=16, turn=None, **kw):
        return self.add(S.move(S.lathe(outline, sides), at, turn), kind, **kw)


class _Di:
    def __init__(self, a, at, turn):
        self.a, self.f = a, (np.asarray(at, float), turn)

    def __enter__(self):
        self.a.frames.append(self.f)
        return self.a

    def __exit__(self, *_):
        self.a.frames.pop()


def volume(V, F):
    c = V - V.mean(0)
    if len(F) > 400:
        q = np.array([f[:4] if len(f) > 3 else (*f, f[2]) for f in F])
        return np.einsum("ij,ij->", c[q[:, 0]], np.cross(c[q[:, 1]], c[q[:, 2]])) + np.einsum("ij,ij->", c[q[:, 0]], np.cross(c[q[:, 2]], c[q[:, 3]]))
    return sum(np.dot(c[f[0]], np.cross(c[f[k]], c[f[k + 1]])) for f in F for k in range(1, len(f) - 1))


# ---- save ------------------------------------------------------------------------------------------------------------
def rays(n):
    """Fixed, even spread of directions, so neighbouring points agree and the shade has no speckle."""
    i = np.arange(n) + 0.5
    y = 1 - 2 * i / n
    a = i * 2.399963
    r = np.sqrt(1 - y * y)
    return np.stack([r * np.cos(a), y, r * np.sin(a)], 1)


def simpan(a, folder="../model", reach=1.8, near=0.22, n_rays=30, sharp=38, tanah=True, luar=()):
    """Bakes and writes the asset. tanah: the ground shades it too. luar: groups that do not shade the others."""
    out = os.path.join(HERE, folder, f"{a.name}.bin")
    dirs = rays(n_rays)
    P, T, base = [], [], 0
    made = {}
    for g in a.g.values():
        V = np.concatenate(g.V)
        me = bpy.data.meshes.new(g.name)
        me.from_pydata(V.tolist(), [], g.F)
        me.update()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
        me.calc_loop_triangles()
        nt = len(me.loop_triangles)
        tri_v, tri_l = np.empty(nt * 3, np.int32), np.empty(nt * 3, np.int32)
        me.loop_triangles.foreach_get("vertices", tri_v)
        me.loop_triangles.foreach_get("loops", tri_l)
        nl = len(me.loops)
        cn = np.empty(nl * 3, np.float32)
        me.corner_normals.foreach_get("vector", cn)
        lv = np.empty(nl, np.int32)
        me.loops.foreach_get("vertex_index", lv)
        fn = np.empty(len(me.polygons) * 3, np.float32)
        me.polygons.foreach_get("normal", fn)
        lt = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get("loop_total", lt)
        made[g.name] = [V, tri_v.reshape(-1, 3), tri_l.reshape(-1, 3), cn.reshape(-1, 3), lv, np.repeat(fn.reshape(-1, 3), lt, 0), np.concatenate(g.UV), np.concatenate(g.D)]
        if g.name not in luar:
            P.append(V)
            T.append(tri_v.reshape(-1, 3) + base)
            base += len(V)
        bpy.data.meshes.remove(me)
    if tanah:
        P.append(A((-200, -0.02, -200), (200, -0.02, -200), (200, -0.02, 200), (-200, -0.02, 200)))
        T.append(np.array([(0, 2, 1), (0, 3, 2)]) + base)
    bvh = BVHTree.FromPolygons(np.concatenate(P).tolist(), np.concatenate(T).tolist())
    head, blob, at = {"groups": {}}, [], 0

    def put(arr):
        nonlocal at
        b = arr.tobytes()
        b += b"\0" * (-len(b) % 4)
        blob.append(b)
        o = at
        at += len(b)
        return o

    total = 0
    for name, (V, tv, tl, cn, lv, lfn, uv, D) in made.items():
        # outwards: one direction per place, longer at corners, so the ink shell stays closed
        _, who = np.unique(np.round(V * 1e4).astype(np.int64), axis=0, return_inverse=True)
        who = who.ravel()
        lw = who[lv]
        q = np.round(lfn * 6).astype(np.int64)
        _, first = np.unique(np.concatenate([lw[:, None], q], 1), axis=0, return_index=True)
        s = np.zeros((who.max() + 1, 3))
        np.add.at(s, lw[first], lfn[first])
        L = np.linalg.norm(s, axis=1)
        s = np.where(L[:, None] > 1e-3, s / np.maximum(L, 1e-3)[:, None], A(0, 1, 0))
        low = np.ones(len(s))
        np.minimum.at(low, lw[first], np.einsum("ij,ij->i", s[lw[first]], lfn[first]))
        s = s / np.maximum(low, 0.6)[:, None]
        # open air per place and side: near creases and the wide shade of eaves and rooms
        qn = np.round(cn * 4).astype(np.int64)
        key = np.concatenate([lw[:, None], qn], 1)
        _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        back = back.ravel()
        air = np.empty(len(one))
        pos, nor = V[lv[one]], cn[one]
        ds = [Vector(d) for d in dirs]
        cast = bvh.ray_cast
        side = nor @ dirs.T
        for i in range(len(one)):
            o = Vector(pos[i] + nor[i] * 0.006)
            h0 = h1 = w = 0.0
            for j, d in enumerate(ds):
                c = side[i, j]
                if c <= 0.08:
                    continue
                w += c
                dist = cast(o, d, reach)[3]
                if dist is not None:
                    h1 += c * (1 - dist / reach)
                    if dist < near:
                        h0 += c * (1 - dist / near)
            air[i] = 1 - (0.6 * h0 + 0.62 * h1) / max(w, 1e-6)
        air = np.clip(air, 0, 1)[back]
        # corners that share everything become one vertex
        kind, tone, dirt, ink = D[lv].T
        state = np.stack([air, tone, dirt, np.clip(ink / 0.02, 0, 1)], 1)
        state = np.round(np.clip(state, 0, 1) * 255).astype(np.uint8)
        nn = np.zeros((len(cn), 4), np.int8)
        nn[:, :3] = np.round(np.clip(cn, -1, 1) * 127)
        ov = np.zeros((len(cn), 4), np.int8)
        ov[:, :3] = np.round(np.clip(s[lw] / 2, -1, 1) * 127)
        lo, hi = V.min(0), V.max(0)
        size = np.maximum(hi - lo, 1e-6)
        pq = np.zeros((len(cn), 4), np.uint16)
        pq[:, :3] = np.round((V[lv] - lo) / size * 65535)
        pq[:, 3] = kind
        ulo = uv.min(0)
        usz = np.maximum(uv.max(0) - ulo, 1e-6)
        uq = np.round((uv - ulo) / usz * 65535).astype(np.uint16)
        row = np.concatenate([pq.view(np.uint8).reshape(len(cn), -1), uq.view(np.uint8).reshape(len(cn), -1), nn.view(np.uint8), state, ov.view(np.uint8)], 1)
        view = np.ascontiguousarray(row).view(np.dtype((np.void, row.shape[1]))).ravel()
        _, one, back = np.unique(view, return_index=True, return_inverse=True)
        order = np.argsort(one)
        rank = np.empty(len(order), np.int64)
        rank[order] = np.arange(len(order))
        keep = one[order]
        idx = rank[back.ravel()][tl].astype(np.uint32)
        # drop slivers that clamping left behind
        p = V[lv[keep]]
        area = np.linalg.norm(np.cross(p[idx[:, 1]] - p[idx[:, 0]], p[idx[:, 2]] - p[idx[:, 0]]), axis=1)
        idx = idx[area > 1e-9]
        head["groups"][name] = dict(v=len(keep), i=int(idx.size), lo=lo.tolist(), size=size.tolist(), ulo=ulo.tolist(), usz=usz.tolist(),
            pos=put(pq[keep]), uv=put(uq[keep]), nor=put(nn[keep]), state=put(state[keep]), out=put(ov[keep]), idx=put(idx))
        total += len(idx)
    h = json.dumps(head).encode()
    h += b" " * (-len(h) % 4)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "wb") as f:
        f.write(len(h).to_bytes(4, "little") + h + b"".join(blob))
    print(f"MODEL {a.name}: {total} tris, {(at + len(h)) / 1e6:.1f} MB, {time.time() - T0:.0f} s", {k: g['i'] // 3 for k, g in head["groups"].items()} if len(head["groups"]) < 14 else '', flush=True)


def kemas(name, groups, folder="../model"):
    """Writes ready arrays: {group: (points, uv, normals, state 0..1 x 4, kind, triangles)}. No baking."""
    head, blob, at, total = {"groups": {}}, [], 0, 0

    def put(arr):
        nonlocal at
        b = np.ascontiguousarray(arr).tobytes()
        b += b"\0" * (-len(b) % 4)
        blob.append(b)
        at += len(b)
        return at - len(b)

    for g, (P, uv, N, state, kind, idx, *out) in groups.items():
        n = len(P)
        lo, size = P.min(0), np.maximum(np.ptp(P, 0), 1e-6)
        ulo, usz = uv.min(0), np.maximum(np.ptp(uv, 0), 1e-6)
        pq = np.zeros((n, 4), np.uint16)
        pq[:, :3] = np.round((P - lo) / size * 65535)
        pq[:, 3] = kind
        nn, ov = np.zeros((n, 4), np.int8), np.zeros((n, 4), np.int8)
        nn[:, :3] = np.round(np.clip(N, -1, 1) * 127)
        ov[:, :3] = np.round(np.clip((out[0] if out else N) / 2, -1, 1) * 127)
        idx = np.asarray(idx, np.uint32).reshape(-1, 3)
        head["groups"][g] = dict(v=n, i=int(idx.size), lo=lo.tolist(), size=size.tolist(), ulo=ulo.tolist(), usz=usz.tolist(), pos=put(pq),
            uv=put(np.round((uv - ulo) / usz * 65535).astype(np.uint16)), nor=put(nn), state=put(np.round(np.clip(state, 0, 1) * 255).astype(np.uint8)), out=put(ov), idx=put(idx))
        total += len(idx)
    h = json.dumps(head).encode()
    h += b" " * (-len(h) % 4)
    with open(os.path.join(HERE, folder, f"{name}.bin"), "wb") as f:
        f.write(len(h).to_bytes(4, "little") + h + b"".join(blob))
    print(f"MODEL {name}: {total} tris, {(at + len(h)) / 1e6:.1f} MB, {len(groups)} groups, {time.time() - T0:.0f} s", flush=True)


# ---- plain pieces ------------------------------------------------------------------------------------------------------
def bx(lo, hi):
    V = np.array([(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])], float)
    return V, CUBE, S.unwrap(V, CUBE)


def bar(a, b, w, h, up=(0, 1, 0)):
    """Straight timber or tube, w wide and h high (towards `up`), grain along it."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if abs(unit(b - a) @ np.asarray(up, float)) > 0.95:
        up = (0, 0, 1)
    x, y = w / 2, h / 2
    return S.sweep([(-x, -y), (x, -y), (x, y), (-x, y)], [a, b], up)


def balok(a, b, w, h, up=(0, 1, 0), c=0.006, bow=0.0, every=0.8):
    """Timber with soft edges and a slight bow."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if abs(unit(b - a) @ np.asarray(up, float)) > 0.95:
        up = (0, 0, 1)
    n = max(1, round(np.linalg.norm(b - a) / every))
    t = np.linspace(0, 1, n + 1)[:, None]
    path = a + (b - a) * t
    if bow:
        path += np.sin(t * math.pi) * rng.normal(0, bow, 3)
    x, y = w / 2, h / 2
    c = min(c, x * 0.5, y * 0.5)
    return S.sweep([(-x + c, -y), (x - c, -y), (x, -y + c), (x, y - c), (x - c, y), (-x + c, y), (-x, y - c), (-x, -y + c)], path, up)


def bambu(a, b, r=0.04, sides=8, bow=0.012):
    """Bamboo pole: a little bent, thickened at its joints every half metre."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    L = np.linalg.norm(b - a)
    k = np.arange(0.1 + rng.random() * 0.3, L - 0.02, rng.uniform(0.36, 0.48))
    s = np.unique(np.concatenate([[0], *[[q - 0.02, q, q + 0.02] for q in k if 0.03 < q < L - 0.03], [L]]))
    wave = np.array([1.13 if any(abs(q - x) < 1e-6 for q in k) else 1.0 for x in s]) * np.linspace(1.05, 0.92, len(s))
    t = (s / L)[:, None]
    path = a + (b - a) * t + np.sin(t * math.pi) * rng.normal(0, bow * L / 3, 3)
    up = (0, 1, 0) if abs((b - a)[1]) < 0.9 * L else (0, 0, 1)
    return S.sweep(S.circle(r, sides), path, up, wave=wave)


def kisi(pts, F, uv=None):
    V = np.asarray(pts, float)
    return V, F, uv if uv is not None else S.unwrap(V, F)


def lembar(a, b, c, d, every=0.4, uv=None, bumpy=0.0):
    """Flat four-sided sheet a b c d (counter-clockwise from the front), split up for the shade."""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d))
    m = max(1, round(max(np.linalg.norm(b - a), np.linalg.norm(c - d)) / every))
    n = max(1, round(max(np.linalg.norm(d - a), np.linalg.norm(c - b)) / every))
    u, v = np.meshgrid(np.linspace(0, 1, m + 1), np.linspace(0, 1, n + 1))
    u, v = u[..., None], v[..., None]
    P = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v
    P = P.reshape(-1, 3)
    if bumpy:
        nrm = unit(np.cross(b - a, d - a))
        P = P + nrm * (plant.lumps(P + rng.random(3) * 30, 1.3, 1.3, 1.3) * bumpy)[:, None]
    q = np.arange((m + 1) * (n + 1)).reshape(n + 1, m + 1)
    F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4)
    return P, [tuple(f) for f in F.tolist()], S.unwrap(P, F.tolist())


def lantai(a, x0, x1, z0, z1, y, kind, every=0.45, **kw):
    a.add(lembar((x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0), every), kind, sheet=True, ink=0, **kw)


def pelat(a, lo, hi, kind, atas=None, every=0.5, **kw):
    """Slab with split-up faces; its top may be another material."""
    (x0, y0, z0), (x1, y1, z1) = np.minimum(lo, hi), np.maximum(lo, hi)
    kw = {"ink": 0.008, **kw}
    a.add(lembar((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), every), atas or kind, sheet=True, **kw)
    for p, q in (((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0)), ((x0, z0), (x0, z1))):
        a.add(lembar((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), every), kind, sheet=True, **kw)
    if y0 > 0.05:
        a.add(lembar((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), every), kind, sheet=True, **kw)


# ---- walls -------------------------------------------------------------------------------------------------------------
def dinding(a, p0, p1, h, y0=0.0, t=0.13, lubang=(), luar="dinding", dalam="dalam", tepi=None, band=None, puncak=None, rata=None, every=0.42, dirt=0.1, ink=0.01):
    """Wall from p0 to p1 (x, z), left to right seen from outside. lubang: (u0, v0, u1, v1) from p0 and y0.
    band: (height, kind) painted along the bottom outside. puncak: height above y0 as a function of u, used above `rata`."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    L = np.linalg.norm(p1 - p0)
    d = (p1 - p0) / L
    n = A(-d[1], d[0])
    extra = [q for o in lubang for q in (o[0], o[2])] + ([L / 2] if puncak else [])
    U = R.lines(0, L, every, *extra)
    V = R.lines(0, h, every, *[q for o in lubang for q in (o[1], o[3])], *([band[0]] if band else []), *([rata] if rata else []))
    m, k = len(U) - 1, len(V) - 1
    cu, cv = (U[1:] + U[:-1]) / 2, (V[1:] + V[:-1]) / 2
    on = np.ones((k, m), bool)
    for o in lubang:
        on &= ~((cu[None] > o[0]) & (cu[None] < o[2]) & (cv[:, None] > o[1]) & (cv[:, None] < o[3]))
    uu, vv = np.meshgrid(U, V)
    y = vv.copy()
    if puncak:
        r = rata or 0
        top = np.array([puncak(x) for x in U])[None]
        y = np.where(vv > r, r + (vv - r) / (h - r) * np.maximum(top - r, 0.0), vv)
    pos = lambda s: np.stack([p0[0] + d[0] * uu + n[0] * s * t / 2, y0 + y, p0[1] + d[1] * uu + n[1] * s * t / 2], -1).reshape(-1, 3)
    q = np.arange((k + 1) * (m + 1)).reshape(k + 1, m + 1)
    shift = rng.random(2) * 2
    flat_uv = np.stack([uu + shift[0], y + shift[1]], -1).reshape(-1, 2)

    def side(P, F, kind, uv=None):
        F = np.asarray(F)
        if not len(F):
            return
        used, back = np.unique(F, return_inverse=True)
        G = back.reshape(F.shape)
        W = P[used]
        faces = [tuple(f) for f in G.tolist()]
        a.add((W, faces, [flat_uv[f] for f in F] if uv is None else S.unwrap(W, faces)), kind, tone=0.5, dirt=dirt, ink=ink, sheet=True)

    quad = lambda i, j: (q[i, j], q[i, j + 1], q[i + 1, j + 1], q[i + 1, j])
    I, J = np.nonzero(on)
    F = np.array([quad(i, j) for i, j in zip(I, J)])
    lowband = cv[I] < band[0] if band else np.zeros(len(I), bool)
    front, back_ = pos(1), pos(-1)
    side(front, F[~lowband], luar)
    if band:
        side(front, F[lowband], band[1])
    side(back_, F[:, ::-1], dalam)
    both = np.concatenate([front, back_])
    N = len(front)
    E = []
    pad = np.zeros((k + 2, m + 2), bool)
    pad[1:-1, 1:-1] = on
    for i, j in zip(I, J):
        if not pad[i, j + 1]:
            E.append((q[i, j] + N, q[i, j + 1] + N, q[i, j + 1], q[i, j]))
        if not pad[i + 2, j + 1]:
            E.append((q[i + 1, j], q[i + 1, j + 1], q[i + 1, j + 1] + N, q[i + 1, j] + N))
        if not pad[i + 1, j]:
            E.append((q[i, j] + N, q[i, j], q[i + 1, j], q[i + 1, j] + N))
        if not pad[i + 1, j + 2]:
            E.append((q[i, j + 1], q[i, j + 1] + N, q[i + 1, j + 1] + N, q[i + 1, j + 1]))
    side(both, E, tepi or luar, uv=1)
    return Bingkai(a, (p0, d, n, y0, t))


class Bingkai:
    """Places things on a wall: with w.di(u, v): x runs along the wall, y up, z = 0 on its outer face."""

    def __init__(self, a, f):
        self.a, (self.p0, self.d, self.n, self.y0, self.t) = a, f

    def di(self, u, v=0.0, luar=True, out=0.0):
        s = 1 if luar else -1
        c = self.p0 + self.d * u + self.n * s * (self.t / 2 + out)
        x = A(self.d[0], 0, self.d[1]) * s
        z = A(self.n[0], 0, self.n[1]) * s
        return self.a.di((c[0], self.y0 + v, c[1]), turn=np.stack([x, UP, z], 1))


# ---- clay tile roofs -----------------------------------------------------------------------------------------------------
PROFIL = np.array([(0.0, 0.026), (0.1, 0.010), (0.26, 0.001), (0.48, 0.0), (0.66, 0.006), (0.78, 0.026), (0.9, 0.037), (1.0, 0.030), (1.07, 0.018)])


def bidang(a, b, c, d):
    """Slope with eave a (left) to b (right) and top d (above a) to c (above b), seen from outside."""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d))
    s = unit(b - a)
    w = d - a
    t = w - s * (w @ s)
    Lt = np.linalg.norm(t)
    t = t / Lt
    n = np.cross(s, t)
    left = lambda q: (w @ s) * q / Lt
    right = lambda q: np.linalg.norm(b - a) + ((c - b) @ s) * q / Lt
    return a, s, t, n, Lt, left, right


def genteng(a, p, kind="genteng", lebar=0.2, naik=0.25, tebal=0.011, off=0.088, dirt=0.12, baru=0.02, rapi=1.0):
    """Lays clay tiles on a slope one by one, each a little out of line. off: height above the slope plane."""
    o, s, t, n, L, left, right = bidang(*p)
    rows = max(1, int(round(L / naik)))
    naik = L / rows
    far = max(right(0), right(L)) + 0.2
    near = min(0, left(L))
    cols = int(np.ceil((far - near) / lebar)) + 1
    f, h = PROFIL.T
    m = len(f)
    j, i = np.meshgrid(np.arange(rows), np.arange(cols), indexing="ij")
    s0, t0 = near + i.ravel() * lebar - 0.02, j.ravel() * naik
    k = len(s0)
    js, jt, jn, turn = (rng.normal(0, q * rapi, k)[:, None] for q in (0.003, 0.005, 0.0022, 0.009))
    S_ = s0[:, None] + f[None] * lebar + js
    tl = t0[:, None] - 0.035 + jt + turn * (f[None] - 0.5) * lebar
    th = t0[:, None] + naik + 0.05 + jt
    c0 = lambda T: np.clip(S_, left(np.clip(T, 0, L)), right(np.clip(T, 0, L)))
    lo_s, hi_s = c0(tl), c0(np.minimum(th, L + 0.02))
    keep = (lo_s.max(1) - lo_s.min(1) > 0.012) | (hi_s.max(1) - hi_s.min(1) > 0.012)
    P = lambda s_, t_, n_: o + s_[..., None] * s + t_[..., None] * t + n_[..., None] * n
    H = np.broadcast_to(h, S_.shape)
    v0 = P(lo_s, tl, off + H + tebal * 1.7 + jn)
    v1 = P(hi_s, np.minimum(np.broadcast_to(th, S_.shape), L + 0.02), off + H * 0.92 - 0.004 + jn)
    v2 = P(lo_s, tl + 0.004, off + H + tebal * 0.55 + jn)
    V = np.concatenate([v0, v1, v2], 1)[keep]
    k = len(V)
    if not k:
        return
    q = np.arange(m - 1)
    F = np.concatenate([np.stack([q, q + 1, q + 1 + m, q + m], 1), np.stack([q + 2 * m, q + 1 + 2 * m, q + 1, q], 1), [[m - 1, 3 * m - 1, 2 * m - 1, 2 * m - 1]]])
    F = (F[None] + (np.arange(k) * 3 * m)[:, None, None]).reshape(-1, 4)
    along = np.concatenate([[0], np.cumsum(np.hypot(np.diff(f * lebar), np.diff(h)))])
    uv1 = np.concatenate([np.stack([along, along * 0], 1), np.stack([along, along * 0 + naik], 1), np.stack([along, along * 0 - 0.012], 1)])
    UV = (uv1[None] + rng.random((k, 1, 2)) * 3).reshape(-1, 2)
    tone = np.where(rng.random(k) < baru, 1.0, np.clip(rng.normal(0.42, 0.2, k), 0, 0.9))
    faces = [tuple(x[:3]) if x[2] == x[3] else tuple(x) for x in F.tolist()]
    a.add((V.reshape(-1, 3), faces, [UV[list(x)] for x in faces]), kind, tone=np.repeat(tone, 3 * m), dirt=np.repeat(np.clip(rng.normal(dirt, 0.08, k), 0, 1), 3 * m), ink=0.0045, sheet=True)


def bubungan(a, p, q, kind="genteng", r=0.115, naik=0.31, off=0.1, semen=True):
    """Ridge or hip tiles from p up to q, each lapping the one below, bedded in mortar."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    L = np.linalg.norm(q - p)
    d = (q - p) / L
    side = unit(np.cross(UP, d))
    top = np.cross(d, side)
    n = max(1, round(L / naik))
    ang = np.linspace(-1.75, 1.75, 11)
    ring = lambda at, rad, lift: p + d * at + side * (np.sin(ang) * rad)[:, None] + top * (np.cos(ang) * rad * 0.86 + lift)[:, None]
    for i in range(n):
        x0, x1 = i * L / n - 0.03, (i + 1) * L / n + 0.02
        w = rng.normal(0, 0.004)
        V = np.concatenate([ring(x0, r * 0.88, off - 0.045 + w), ring(x0, r * 1.06, off - 0.045 + w), ring(x0 + 0.05, r * 1.08, off - 0.045 + w), ring(x1, r * 0.93, off - 0.052 + w)])
        m = len(ang)
        F = [(g * m + j, (g + 1) * m + j, (g + 1) * m + j + 1, g * m + j + 1) for g in range(3) for j in range(m - 1)]
        c = np.cross(V[F[12][1]] - V[F[12][0]], V[F[12][3]] - V[F[12][0]])
        if c @ (V[F[12][0]] - (p + d * x0 - top)) < 0:
            F = [f[::-1] for f in F]
        a.add((V, F, S.unwrap(V, F)), kind, dirt=0.25, ink=0.005, sheet=True)
        a.add((V - top * 0.012, [f[::-1] for f in F], S.unwrap(V, [f[::-1] for f in F])), kind, dirt=0.4, ink=0, sheet=True)
    a.add(S.sweep([(-r * 1.5, -0.1), (r * 1.5, -0.1), (r * 1.5, -0.085), (0, -0.02), (-r * 1.5, -0.085)], [p, q], top), "jati-tua", dirt=0.3, ink=0)
    if semen:
        for s in (-1, 1):
            c = side * s * r * 0.98
            a.add(R.rough(S.sweep([(-0.03, -0.05), (0.03, -0.05), (0.02, 0.02), (-0.02, 0.025)], [p + d * x + c + top * (off - 0.075) for x in np.linspace(0, L, max(2, int(L / 0.25)))], top), 0.008, rng, 14), "semen", dirt=0.35, ink=0.003)


def kaso(a, p, kind="kayu-muda", usuk=0.5, reng=0.25, w=0.05, h=0.07, bawah="genteng-tua", alas=True, seret=1):
    """Rafters, battens and the dark underside of the tiles on a slope."""
    o, s, t, n, L, left, right = bidang(*p)
    at = lambda x, y, z=0.0: o + s * x + t * y + n * z
    wide = max(right(0), right(L))
    near = min(0, left(L))
    for x in np.arange(near + usuk / 2, wide, usuk):
        T = np.linspace(0, L, 60)
        ok = T[(left(T) < x - 0.02) & (right(T) > x + 0.02)]
        if len(ok) > 2:
            a.add(balok(at(x, ok[0] + 0.01, h / 2 - 0.03), at(x, ok[-1], h / 2 - 0.03), w, h, n, 0.003), kind, ink=0.003)
    if reng:
        for y in np.arange(0.03, L, reng * seret):
            a.add(bar(at(left(y) + 0.01, y, h - 0.018), at(right(y) - 0.01, y, h - 0.018), 0.03, 0.024, n), kind, ink=0.002)
    if alas:
        c = [at(right(0), 0, h + 0.004), at(left(0), 0, h + 0.004), at(left(L), L, h + 0.004), at(right(L), L, h + 0.004)]
        a.add(lembar(*c, 0.6), bawah, sheet=True, ink=0, tone=0.2)


def lisplang(a, p, q, kind="kusen", h=0.2, t=0.025, out=0.02, turun=0.15):
    """Fascia board under an eave from p to q (seen from outside, left to right)."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    d = unit(q - p)
    n = unit(np.cross(d, UP))
    n = n if n[1] == n[1] else A(0, 0, 1)
    c = n * out + UP * (h / 2 - turun)
    a.add(S.sweep([(-t / 2, -h / 2), (t / 2, -h / 2), (t / 2, h / 2), (-t / 2, h / 2)], [p + c, q + c], UP), kind, ink=0.006, dirt=0.15)


def gelombang(a, p, kind="seng", bawah=None, ombak=0.076, tinggi=0.018, lebar=0.76, panjang=1.75, off=0.05, dirt=0.15, dent=0.004):
    """Corrugated sheets on a slope, lapped sideways and downwards, dented, each from its own batch."""
    o, s, t, n, L, left, right = bidang(*p)
    near, far = min(0, left(L)), max(right(0), right(L))
    rows, cols = max(1, math.ceil(L / panjang)), max(1, math.ceil((far - near) / lebar))
    per = 6
    for j in range(rows):
        for i in range(cols):
            x = near + np.arange(int(round(lebar / ombak)) * per + per + 1) * ombak / per + i * lebar
            y = np.linspace(j * L / rows - (0.1 if j else 0), (j + 1) * L / rows, 4) + rng.normal(0, 0.008)
            X, Y = np.meshgrid(x, y)
            X = np.clip(X, left(np.clip(Y, 0, L)), right(np.clip(Y, 0, L)))
            if X.max() - X.min() < 0.03:
                continue
            Z = off + tinggi / 2 * np.cos(X / ombak * math.tau) + 0.003 * (i % 2) + 0.012 * (1 - (Y - y[0]) / (y[-1] - y[0]))
            P = o + s * X[..., None] + t * Y[..., None]
            Z = Z + (plant.lumps(P.reshape(-1, 3) + rng.random(3) * 9, 1.4, 1.4, 1.4) * dent).reshape(Z.shape)
            P = (P + n * Z[..., None]).reshape(-1, 3)
            m = len(x)
            q = np.arange(len(y) * m).reshape(len(y), m)
            F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4)
            uv = np.stack([X.ravel(), Y.ravel()], 1) + rng.random(2) * 3
            tone, faces = rng.random(), [tuple(f) for f in F.tolist()]
            a.add((P, faces, [uv[f] for f in F]), kind, tone=tone, dirt=dirt, ink=0.0012, sheet=True)
            back = [f[::-1] for f in faces]
            a.add((P - n * 0.002, back, [uv[list(f)] for f in back]), bawah or kind, tone=tone * 0.6, dirt=dirt, ink=0, sheet=True)


def pelana(x0, x1, z0, z1, y, tinggi):
    """Two slopes of a gable roof with its ridge along x. y: eave height, tinggi: ridge above it."""
    m = (z0 + z1) / 2
    return [(A(x0, y, z1), A(x1, y, z1), A(x1, y + tinggi, m), A(x0, y + tinggi, m)), (A(x1, y, z0), A(x0, y, z0), A(x0, y + tinggi, m), A(x1, y + tinggi, m))]


def perisai(lo, y, hi, y1):
    """Four slopes from the rectangle lo (x0, x1, z0, z1) at y up to hi at y1. hi may be a line or a point."""
    (a0, a1, c0, c1), (b0, b1, d0, d1) = lo, hi
    P = lambda x, z: A(x, y, z)
    Q = lambda x, z: A(x, y1, z)
    return [
        (P(a0, c1), P(a1, c1), Q(b1, d1), Q(b0, d1)), (P(a1, c1), P(a1, c0), Q(b1, d0), Q(b1, d1)),
        (P(a1, c0), P(a0, c0), Q(b0, d0), Q(b1, d0)), (P(a0, c0), P(a0, c1), Q(b0, d1), Q(b0, d0)),
    ]


def jurai(lo, y, hi, y1):
    """The four hip lines of `perisai`, from the eave up."""
    (a0, a1, c0, c1), (b0, b1, d0, d1) = lo, hi
    return [(A(a, y, c), A(b, y1, d)) for a, c, b, d in ((a0, c1, b0, d1), (a1, c1, b1, d1), (a1, c0, b1, d0), (a0, c0, b0, d0))]


# ---- windows and doors: x centre, y = 0 at the bottom of the opening, z = 0 at the wall's outer face --------------------
def kusen(a, w, h, kind="kusen", t=0.06, dalam=0.12, bawah=True, maju=0.015):
    z0, z1 = -dalam + maju, maju
    kw = dict(ink=0.004)
    for x in (-1, 1):
        a.box((x * w / 2, 0, z0), (x * (w / 2 - t), h, z1), kind, 0.004, **kw)
    a.box((-w / 2, h - t, z0), (w / 2, h, z1), kind, 0.004, **kw)
    if bawah:
        a.box((-w / 2, 0, z0), (w / 2, t, z1), kind, 0.004, **kw)


def daun_kaca(a, w, h, kind="kusen", t=0.028, stile=0.055, bagi=(1, 2), kaca="kaca"):
    """Glazed sash, hinge edge at x = 0, running to x = w, in the plane z = 0."""
    for x0, x1 in ((0, stile), (w - stile, w)):
        a.box((x0, 0, -t / 2), (x1, h, t / 2), kind, 0.003, ink=0.003)
    for y0, y1 in ((0, stile * 1.2), (h - stile, h)):
        a.box((stile, y0, -t / 2), (w - stile, y1, t / 2), kind, 0.003, ink=0.003)
    for i in range(1, bagi[0]):
        x = stile + (w - 2 * stile) * i / bagi[0]
        a.box((x - 0.011, stile, -t * 0.35), (x + 0.011, h - stile, t * 0.35), kind, ink=0.002)
    for i in range(1, bagi[1]):
        y = stile + (h - 2 * stile) * i / bagi[1]
        a.box((stile, y - 0.011, -t * 0.35), (w - stile, y + 0.011, t * 0.35), kind, ink=0.002)
    a.box((stile * 0.9, stile, -0.002), (w - stile * 0.9, h - stile * 0.9, 0.002), kaca, ink=0, tone=0.5)


def daun_krepyak(a, w, h, kind="kusen", t=0.032, stile=0.06, rel=1):
    """Louvred shutter leaf, hinge edge at x = 0."""
    for x0, x1 in ((0, stile), (w - stile, w)):
        a.box((x0, 0, -t / 2), (x1, h, t / 2), kind, 0.003, ink=0.003)
    cuts = np.linspace(0, h, rel + 2)
    for i, y in enumerate(cuts):
        a.box((stile, max(0, y - stile / 2 if 0 < i < rel + 1 else y - (stile if i else 0)), -t / 2), (w - stile, min(h, y + stile / 2 if 0 < i < rel + 1 else y + (0 if i else stile)), t / 2), kind, 0.003, ink=0.003)
    n = int((h - 2 * stile) / 0.036)
    for i in range(n):
        y = stile + (i + 0.5) * (h - 2 * stile) / n
        if any(abs(y - c) < stile * 0.55 for c in cuts[1:-1]):
            continue
        a.add(bar((stile, y, 0), (w - stile, y, 0), 0.034, 0.007, unit(A(0, 1, 0.9))), kind, ink=0.0015)


def daun_panel(a, w, h, kind="kusen", t=0.036, stile=0.1, panel=(0.42, 1.0), kaca=False):
    """Panelled door leaf, hinge edge at x = 0. panel: upper edge of each field as a share of the height."""
    for x0, x1 in ((0, stile), (w - stile, w)):
        a.box((x0, 0, -t / 2), (x1, h, t / 2), kind, 0.004, ink=0.003)
    y = 0.0
    ys = [0.0, *[q * h for q in panel]]
    for i, (y0, y1) in enumerate(zip(ys, ys[1:])):
        b0 = y0 + (stile * 1.5 if i == 0 else stile / 2)
        b1 = y1 - (stile if i == len(panel) - 1 else stile / 2)
        a.box((stile, y0 if i == 0 else y0 - stile / 2, -t / 2), (w - stile, b0, t / 2), kind, 0.003, ink=0.003)
        if i == len(panel) - 1:
            a.box((stile, b1, -t / 2), (w - stile, y1, t / 2), kind, 0.003, ink=0.003)
        if kaca and i == len(panel) - 1:
            a.box((stile, b0, -0.002), (w - stile, b1, 0.002), "kaca", ink=0)
        else:
            a.box((stile - 0.004, b0 - 0.004, -t * 0.22), (w - stile + 0.004, b1 + 0.004, t * 0.22), kind, ink=0.002)
            for s in (-1, 1):
                a.box((stile + 0.035, b0 + 0.035, s * t * 0.2), (w - stile - 0.035, b1 - 0.035, s * t * 0.42), kind, 0.007, ink=0.002)


def engsel(a, y, z=0.0, kind="kuningan"):
    a.add(S.tube([(0, y - 0.045, z), (0, y + 0.045, z)], 0.007, 8), kind, ink=0.002)


def gagang(a, x, y, z, kind="krom"):
    for s in (-1, 1):
        a.box((x - 0.018, y - 0.09, s * z), (x + 0.018, y + 0.09, s * (z + 0.006)), kind, 0.002, ink=0.002)
        a.add(S.tube(S.bend([(x, y + 0.02, s * z), (x, y + 0.02, s * (z + 0.045)), (x - 0.1, y + 0.02, s * (z + 0.045))], 0.015), 0.008, 8), kind, ink=0.002)


def ambang(a, w, kind="semen", maju=0.07):
    """Sill below a window, sloping outwards."""
    a.box((-w / 2 - 0.05, -0.05, -0.02), (w / 2 + 0.05, 0, maju), kind, 0.006, ink=0.004, dirt=0.25)


def roster(a, w, h, kind="putih", n=None, t=0.1):
    """Row of pierced concrete blocks in an opening."""
    n = n or max(1, round(w / h))
    s = w / n
    for i in range(n):
        x = -w / 2 + s * (i + 0.5)
        e = 0.018
        for lo, hi in (((x - s / 2, 0, -t), (x + s / 2, e, 0)), ((x - s / 2, h - e, -t), (x + s / 2, h, 0)), ((x - s / 2, e, -t), (x - s / 2 + e, h - e, 0)), ((x + s / 2 - e, e, -t), (x + s / 2, h - e, 0))):
            a.box(lo, hi, kind, ink=0.003, dirt=0.15)
        for sx, sy in ((1, 1), (1, -1)):
            c = A(x, h / 2, -t / 2)
            v = A(sx * (s / 2 - e), sy * (h / 2 - e), 0)
            a.add(bar(c - v, c + v, t * 0.8, 0.016, unit(np.cross(v, A(0, 0, 1)))), kind, ink=0.002, dirt=0.15)


def jendela(a, w, h, gaya="kaca", kind="kusen", buka=0.0, angin=0.0, bagi=(1, 2), dalam=0.12):
    """Complete window. gaya: kaca (two casements), krepyak, nako (glass louvres), alum. buka: how far the sashes stand open
    (0..1, outwards). angin: height of the fixed light above."""
    t = 0.06 if gaya != "alum" else 0.045
    kind = {"alum": "alumunium", "nako": kind}.get(gaya, kind)
    kusen(a, w, h, kind, t, dalam)
    ambang(a, w)
    top = h - t
    if angin:
        top = h - t - angin
        a.box((-w / 2 + t, top - t * 0.7, -dalam + 0.02), (w / 2 - t, top, 0.01), kind, 0.003, ink=0.003)
        for x0, x1 in ((-w / 2 + t, -0.01), (0.01, w / 2 - t)):
            a.box((x0, top, -0.05), (x1, h - t, -0.046), "kaca", ink=0)
        a.box((-0.02, top, -dalam + 0.02), (0.02, h - t, 0.0), kind, ink=0.003)
        top -= t * 0.7
    wide, high = w - 2 * t - 0.008, top - t - 0.008
    if gaya == "nako":
        n = max(1, round(wide / 0.62))
        for i in range(n):
            x0 = -wide / 2 + i * wide / n
            x1 = x0 + wide / n
            if i:
                a.box((x0 - 0.02, t, -dalam + 0.02), (x0 + 0.02, top, 0.0), kind, ink=0.003)
            for x in (x0 + 0.03, x1 - 0.03):
                a.box((x - 0.008, t, -0.055), (x + 0.008, top, -0.025), "alumunium", ink=0.002)
            k = max(3, int(high / 0.105))
            lean = unit(A(0, 1, -0.35 - 1.3 * buka))
            for j in range(k):
                y = t + (j + 0.5) * high / k
                a.add(bar((x0 + 0.036, y, -0.04), (x1 - 0.036, y, -0.04), 0.005, high / k * 1.12, lean), "kaca-buram" if j % 9 == 8 else "kaca", ink=0.0015)
        return
    leaves = 1 if wide < 0.75 else 2
    lw = wide / leaves - (0.002 if leaves == 2 else 0)
    for s in (-1, 1)[:leaves]:
        with a.di((s * wide / 2 * -1 if leaves == 1 else s * wide / 2, t + 0.004, -0.004), turn=S.spin(s * buka * 1.45) @ (np.eye(3) if s < 0 else np.diag([-1.0, 1, -1]))):
            if gaya == "krepyak":
                daun_krepyak(a, lw, high, kind)
            else:
                daun_kaca(a, lw, high, kind, 0.028 if gaya != "alum" else 0.022, 0.055 if gaya != "alum" else 0.035, bagi)
            engsel(a, 0.12, 0.0), engsel(a, high - 0.12, 0.0)
            a.box((lw - 0.035, high * 0.42, 0.014), (lw - 0.02, high * 0.42 + 0.09, 0.028), "kuningan", 0.003, ink=0.002)
            a.box((lw - 0.035, high * 0.42, -0.028), (lw - 0.02, high * 0.42 + 0.09, -0.014), "kuningan", 0.003, ink=0.002)


def pintu(a, w, h, gaya="panel", kind="kusen", buka=0.0, angin=0.0, dalam=0.12, daun=None):
    """Complete door. gaya: panel, kaca (upper field glazed), krepyak, papan. Opens inwards."""
    t = 0.07
    kusen(a, w, h, kind, t, dalam, bawah=False)
    top = h - t
    if angin:
        top -= angin
        a.box((-w / 2 + t, top - t * 0.7, -dalam + 0.02), (w / 2 - t, top, 0.01), kind, 0.003, ink=0.003)
        a.box((-w / 2 + t, top, -0.05), (w / 2 - t, h - t, -0.046), "kaca", ink=0)
        for x in np.linspace(-w / 2 + t, w / 2 - t, max(2, round(w / 0.4)) + 1)[1:-1]:
            a.box((x - 0.015, top, -0.07), (x + 0.015, h - t, -0.02), kind, ink=0.002)
        top -= t * 0.7
    wide = w - 2 * t - 0.006
    leaves = 2 if wide > 1.0 else 1
    lw = wide / leaves - 0.002
    for s in (-1, 1)[:leaves]:
        with a.di((s * wide / 2, 0.008, -dalam + 0.04), turn=S.spin(-s * buka * 1.6) @ (np.eye(3) if s < 0 else np.diag([-1.0, 1, -1]))):
            k = daun or kind
            if gaya == "krepyak":
                daun_krepyak(a, lw, top - 0.012, k, 0.036, 0.08, 2)
            elif gaya == "papan":
                n = max(3, round(lw / 0.14))
                for i in range(n):
                    a.add(balok(((i + 0.5) * lw / n, 0, 0), ((i + 0.5) * lw / n, top - 0.012, 0), 0.024, lw / n - 0.004, (1, 0, 0), 0.003), k, ink=0.003)
                for y in (0.25, top * 0.5, top - 0.3):
                    a.box((0.02, y, -0.034), (lw - 0.02, y + 0.09, -0.012), k, 0.003, ink=0.003)
            else:
                daun_panel(a, lw, top - 0.012, k, panel=(0.42, 1.0) if gaya == "kaca" else (0.34, 0.62, 1.0), kaca=gaya == "kaca")
            for y in (0.2, (top - 0.01) / 2, top - 0.25):
                engsel(a, y, 0.0)
            gagang(a, lw - 0.05, 1.0, 0.018)


def tulisan(body, size, deep=0.03, font="/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", tengah=True, wide=None):
    """Solid letters on y = 0, front at z = deep. wide: squeeze to at most this width. Returns (piece, width)."""
    cu = bpy.data.curves.new("huruf", "FONT")
    cu.body, cu.size, cu.extrude, cu.resolution_u = body, size, deep / 2, 3
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    ob = bpy.data.objects.new("huruf", cu)
    bpy.context.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    V = np.array([v.co for v in me.vertices]) + [0, 0, deep / 2]
    F = [tuple(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    w = V[:, 0].max()
    if wide and w > wide:
        V = V * [wide / w, wide / w, 1]
        w = wide
    if tengah:
        V[:, 0] -= w / 2
    return (V, F, S.unwrap(V, F)), w


def jalankan(names):
    """End of a script split in parts: runs the part buat.sh asked for, or all of them."""
    want = os.environ.get("BAGIAN")
    for n, f in names.items():
        if not want or n == want:
            f()
