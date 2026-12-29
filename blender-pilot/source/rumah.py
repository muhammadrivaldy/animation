"""Main house: the sizes every part shares (same as main-house@4), and the pieces several parts are made of.
x right, y up, z towards the camera, section plane at z = 0, metres."""
import math

import numpy as np

import solid as S
from skeleton import unit

X0, X1, Z0, T, WT, SLAB = -2.5, 2.5, -6.1, 0.15, 3.0, 0.15
FL = SLAB + 0.02
PITCH = math.pi / 6
TAN = math.tan(PITCH)
TIE = WT + 0.12
yc = lambda x: TIE + (X1 - abs(x)) * TAN  # top of the kuda-kuda's top chord
G_H, U_H, R_H = 0.12, 0.07, 0.03
BASE = G_H + U_H + R_H  # underside of the genteng above yc
EAVE, ZB = X1 + 0.6, Z0 - 0.45
BOV, PLINTH = 0.24, 0.55
SOFFIT = yc(EAVE) + 0.03
ROOF_END, COUNT = ZB - 0.05, 31
PIN = -ROOF_END / COUNT  # cover width of one genteng along the ridge
# The whole house: a front wall stands on the section plane (z = 0 .. T) and the roof runs on over it. In the cut view the
# component takes the `-depan` nodes away and pushes everything else that sticks out back to z = 0.
FRONT_END = 3 * PIN
ZF = FRONT_END - 0.05
WIN_F = [dict(x0=-1.85, x1=-0.55, y0=1.0, y1=2.2), dict(x0=0.55, x1=1.85, y0=1.0, y1=2.2)]
DOOR = dict(z0=-2.4, z1=-1.4, y1=FL + 2.1)
WIN_R = dict(z0=-4.9, z1=-3.5, y0=1.0, y1=2.2)
WIN_B = dict(x0=0.45, x1=1.75, y0=1.0, y1=2.2)
# colours of small things, in the order of the component's list (variant = place / 32)
THING = {n: i / 32 for i, n in enumerate("""white grey black iron steel brass display dark rubber ceramic blue terracotta earth paper stem flower
petal shade book1 book2 book3 book4 book5 book6 book7 book8 coffee cover ivory silver""".split())}
CLOTH = {n: i / 8 for i, n in enumerate("teal rust mustard cream linen fringe".split())}
AXIS = {"x": 0, "y": 1, "z": 2}


def lines(a, b, every, *extra):
    """Grid lines from a to b about `every` apart that also hit the `extra` values."""
    n = max(1, round((b - a) / every))
    out = np.concatenate([np.linspace(a, b, n + 1), [e for e in extra if a < e < b]])
    out = np.unique(np.round(out, 5))
    keep = [out[0]]
    for x in out[1:]:
        if x - keep[-1] < every * 0.12 and not any(abs(x - e) < 1e-4 for e in (*extra, b)):
            continue
        keep.append(x)
    return np.array(keep)


def sheet(axis, at, out, u, v, holes=(), every=0.12, shift=(0, 0)):
    """Flat surface facing out * axis at axis = at. u, v: ranges on the other two axes (x before z before y; y is up).
    holes: (u0, v0, u1, v1). `at` may be a function of (u, v). Add it with sheet=True."""
    k = AXIS[axis]
    a, b = {"x": (2, 1), "z": (0, 1), "y": (0, 2)}[axis]
    U = lines(*u, every, *[h[0] for h in holes], *[h[2] for h in holes])
    V = lines(*v, every, *[h[1] for h in holes], *[h[3] for h in holes])
    P = np.zeros((len(V), len(U), 3))
    P[..., a], P[..., b] = np.meshgrid(U, V)
    P[..., k] = at(P[..., a], P[..., b]) if callable(at) else at
    idx = np.arange(P.shape[0] * P.shape[1]).reshape(P.shape[:2])
    F = []
    for i in range(len(V) - 1):
        for j in range(len(U) - 1):
            mu, mv = (U[j] + U[j + 1]) / 2, (V[i] + V[i + 1]) / 2
            if any(h[0] < mu < h[2] and h[1] < mv < h[3] for h in holes):
                continue
            F.append((idx[i, j], idx[i, j + 1], idx[i + 1, j + 1], idx[i + 1, j]))
    P = P.reshape(-1, 3)
    f = F[0]
    n = np.cross(P[f[1]] - P[f[0]], P[f[3]] - P[f[0]])[k]
    if n * out < 0:
        F = [f[::-1] for f in F]
    used = np.unique(np.array(F))
    new = np.full(len(P), -1)
    new[used] = np.arange(len(used))
    P, F = P[used], [tuple(int(new[i]) for i in f) for f in F]
    return P, F, S.unwrap(P, F, shift)


def split_caps(piece):
    """(sides, ends) of a closed sweep, so the ends can look different."""
    V, F, UV = S.right_way_out(*piece)
    ends = []
    for f, uv in zip(F[-2:], UV[-2:]):
        ends.append((V[list(f)], [tuple(range(len(f)))], [uv]))
    return (V, F[:-2], UV[:-2]), ends


def timber(mesh, a, b, w, h, kind, up=(0, 1, 0), ends=(None, None), bow=0.0, soft=0.004, every=0.5, rng=None, off=0.0, **kw):
    """A sawn or planed member from a to b: w wide, h high (towards `up`), centre line lifted by `off`. ends: x of a
    plumb cut. kind: number of the wood (the end grain is kind + 0.5 for the shader)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    L = np.linalg.norm(b - a)
    d = (b - a) / L
    n = max(1, round(L / every))
    t = np.linspace(0, 1, n + 1)
    path = a + (b - a) * t[:, None]
    side = unit(np.cross(np.asarray(up, float), d))
    top = np.cross(d, side)
    path = path + top * off
    if bow:
        r = (rng or S.RNG).normal(0, 1, 2)
        path += (np.sin(t * math.pi)[:, None] * (side * r[0] + top * r[1] * 0.6)) * bow
    c = min(soft, w * 0.3, h * 0.3)
    x, y = w / 2, h / 2
    prof = [(-x + c, -y), (x - c, -y), (x, -y + c), (x, y - c), (x - c, y), (-x + c, y), (-x, y - c), (-x, -y + c)]
    V, F, UV = S.sweep(prof, path, top)
    for ring, at in ((slice(0, 8), ends[0]), (slice(-8, None), ends[1])):
        if at is not None:
            V[ring] += d * ((at - V[ring][:, :1]) / d[0])
    sides, caps = split_caps((V, F, UV))
    mesh.add(sides, variant=kind, sheet=True, **kw)
    for c_ in caps:
        mesh.add(c_, variant=kind + 0.5, sheet=True, **kw)


def rough(piece, by, rng, freq=9.0, only=None):
    """Pushes points about by a few mm of smooth noise."""
    import plant

    V, F, UV = piece
    s = rng.random(3) * 50
    d = np.stack([plant.lumps(V + s, freq, freq, freq, shift=k * 17.3) for k in range(3)], 1)
    if only is not None:
        d = d * np.asarray(only)
    return V + d * by, F, UV


def soft_box(lo, hi, round_, steps=3, puff=0.0, cuts=(4, 2, 4), axis=1):
    """Cushion: a well rounded box that swells in the middle along `axis`."""
    V, F, UV = S.box(lo, hi, round_, steps, cuts)
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    q = (V - (lo + hi) / 2) / ((hi - lo) / 2)
    a, b = [k for k in range(3) if k != axis]
    swell = np.clip(1 - q[:, a] ** 2, 0, 1) * np.clip(1 - q[:, b] ** 2, 0, 1)
    V = V.copy()
    V[:, axis] += np.sign(q[:, axis]) * np.sqrt(swell) * puff
    return V, F, UV


def random32(a):
    """mulberry32, as in the videos' code, so the cracks run where they always did."""
    m = 0xFFFFFFFF

    def nxt():
        nonlocal a
        a = (a + 0x6D2B79F5) & m
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & m
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & m)) & m
        return ((t ^ (t >> 14)) & m) / 4294967296

    return nxt


class Frame:
    """Collects pieces in local coordinates (x right, y up, z out of the wall) and puts them on a wall."""

    def __init__(self, at, out):
        out = np.asarray(out, float)
        self.at, self.R = np.asarray(at, float), np.stack([np.cross([0, 1, 0], out), [0, 1, 0], out], 1)

    def put(self, mesh, piece, **kw):
        for p in piece if isinstance(piece, list) else [piece]:
            mesh.add((np.asarray(p[0]) @ self.R.T + self.at, p[1], p[2]), **kw)

    def wood(self, mesh, a, b, w, h, kind, up=(0, 0, 1), **kw):
        timber(mesh, self.R @ np.asarray(a, float) + self.at, self.R @ np.asarray(b, float) + self.at, w, h, kind, up=self.R @ np.asarray(up, float), soft=kw.pop("soft", 0.003), **kw)


def report(obs):
    import plant

    print("TREE", {o.name: (len(o.data.vertices), plant.tris(o.data)) for o in obs.values()})
