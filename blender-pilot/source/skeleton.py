"""Grows the mango tree's skeleton: a hand-set trunk and main limbs, then branches that grow towards free light
(space colonisation) until they fill the crown. Thickness follows the pipe model: a limb carries its branches."""
import math

import numpy as np

UP = np.array([0.0, 0.0, 1.0])
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def bezier(points, spacing):
    p = np.array(points, float)
    out = [p[0]]
    for i in range(len(p) - 1):  # Catmull-Rom through every point
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        n = max(1, round(np.linalg.norm(c - b) / spacing))
        for t in np.linspace(0, 1, n + 1)[1:]:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.array(out)


class Tree:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.pos, self.parent = [], []

    def add(self, p, parent):
        self.pos.append(np.asarray(p, float))
        self.parent.append(parent)
        return len(self.pos) - 1

    def path(self, points, parent, spacing=0.09):
        ids = []
        pts = bezier(points, spacing)
        for p in pts if parent < 0 else pts[1:]:
            parent = self.add(p, parent)
            ids.append(parent)
        return ids


# crown outline: a broad dome, uneven, open underneath
CENTRE = np.array([0.05, 0.0, 3.7])


def crown_reach(p, phases):
    """0 at the crown's middle, 1 on its outline."""
    d = p - CENTRE
    size = np.where(d[:, 2:3] > 0, [[2.7, 2.7, 2.1]], [[2.7, 2.7, 1.75]])
    n = unit(d / size)
    lobes = 0.11 * np.sin(n[:, 0] * 4.1 + phases[0]) * np.sin(n[:, 1] * 3.7 + phases[1]) + 0.08 * np.sin(n[:, 2] * 5.3 + n[:, 0] * 3 + phases[2])
    lobes += 0.05 * np.sin(n[:, 1] * 9 + phases[3]) * np.sin(n[:, 0] * 8 + n[:, 2] * 6)
    return ((np.abs(d / size) ** 2.5).sum(1) ** 0.4) / (1 + lobes)  # a little squarer than a ball: a dome, not a cone


def attractors(rng, count):
    phases = rng.uniform(0, 6.28, 4)
    p = rng.uniform([-3.3, -3.3, 1.7], [3.3, 3.3, 6.3], (count * 12, 3))
    reach = crown_reach(p, phases)
    floor = 2.75 - 0.36 * np.hypot(p[:, 0], p[:, 1])  # higher near the trunk, hanging at the rim
    keep = (reach < 1) & (reach > 0.42) & (p[:, 2] > floor) & (rng.random(len(p)) < 0.25 + 0.75 * reach**2)
    return p[keep][:count]


def grow(tree, start_ids, light, step=0.1, sees=1.0, reached=0.21, rounds=110):
    rng = tree.rng
    ids = np.array(start_ids)
    here = np.array([tree.pos[i] for i in ids])
    d = np.linalg.norm(light[:, None] - here[None], axis=2)
    near, dist = ids[d.argmin(1)], d.min(1)
    for _ in range(rounds):
        live = dist > reached
        light, near, dist = light[live], near[live], dist[live]
        if not len(light):
            break
        fresh = []
        for node in np.unique(near[dist < sees]):
            pulls = light[(near == node) & (dist < sees)] - tree.pos[node]
            parent = tree.parent[node]
            onward = unit(tree.pos[node] - tree.pos[parent])
            way = unit(unit(pulls).mean(0) + 0.45 * onward + 0.1 * UP + rng.normal(0, 0.16, 3))
            at = tree.pos[node] + way * step
            if fresh and min(np.linalg.norm(at - tree.pos[f]) for f in fresh) < step * 0.35:
                continue
            fresh.append(tree.add(at, node))
        if not fresh:
            break
        d = np.linalg.norm(light[:, None] - np.array([tree.pos[f] for f in fresh])[None], axis=2)
        best = d.argmin(1)
        better = d.min(1) < dist
        near = np.where(better, np.array(fresh)[best], near)
        dist = np.where(better, d.min(1), dist)
        # a node nobody is nearer to than its child has done its work; stuck lights are dropped
        stuck = np.array([tree.pos[n] for n in near])
        dist = np.where(np.linalg.norm(light - stuck, axis=1) > 3, 0, dist)


def build(seed=5):
    t = Tree(seed)
    rng = t.rng
    trunk = t.path([(0, 0, -0.12), (0.03, 0.0, 0.3), (-0.04, 0.02, 0.75), (0.03, 0.0, 1.2)], -1)
    # a leader with an elbow, and limbs leaving at different heights: out first, then turning up to the light
    lead = t.path([t.pos[trunk[-1]], (0.12, 0.05, 1.6), (0.04, 0.12, 2.1), (0.2, 0.05, 2.65), (0.12, 0.0, 3.2)], trunk[-1])
    at = lambda ids, z: min(ids, key=lambda i: abs(t.pos[i][2] - z))
    limbs = []
    for start, az, out, rise, bend in (
        (at(trunk, 1.02), 192, 1.55, 1.55, 0.25),
        (at(trunk, 1.18), 338, 1.5, 1.6, -0.22),
        (at(lead, 1.5), 74, 1.35, 1.35, 0.2),
        (at(lead, 1.85), 262, 1.2, 1.3, -0.25),
        (at(lead, 2.2), 140, 1.15, 1.15, 0.2),
        (at(lead, 2.55), 20, 1.0, 1.1, 0.15),
    ):
        a = math.radians(az)
        o, s = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0])
        p = t.pos[start]
        limbs += t.path(
            [p, p + o * out * 0.3 + UP * rise * 0.2 + s * bend * 0.3, p + o * out * 0.62 + UP * rise * 0.42 + s * bend, p + o * out * 0.8 + UP * rise * 0.72 + s * bend * 0.7, p + o * out + UP * rise + s * bend * 1.1],
            start,
        )
    grow(t, lead[4:] + limbs[3:], attractors(rng, 1900))
    return finish(t, len(trunk), tip=0.0055, base=0.185)


def finish(t, fixed, tip, base, power=2.12):
    """Thickness from the tips (radius `tip`) down to the trunk (`base`), eased curves (except the first `fixed`
    points) and the list of chains. Returns everything a plant script needs."""
    pos, parent, rng = np.array(t.pos), np.array(t.parent), t.rng
    n = len(pos)
    kids = [[] for _ in range(n)]
    for i, p in enumerate(parent):
        if p >= 0:
            kids[p].append(i)
    # thickness, tips to trunk (children always come after their parent)
    r = np.zeros(n)
    for i in reversed(range(n)):
        r[i] = (sum(r[k] ** power for k in kids[i]) ** (1 / power) if kids[i] else tip) + 0.00012
    r = tip + (r - tip) * (base - tip) / (r[0] - tip)
    main = [max(k, key=lambda c: r[c]) if k else -1 for k in kids]
    for _ in range(3):  # ease the growth steps into curves
        new = pos.copy()
        for i in range(fixed, n):
            if main[i] >= 0:
                new[i] = 0.5 * pos[i] + 0.25 * (pos[parent[i]] + pos[main[i]])
        pos = new
    # chains: each runs along the thickest child to a tip, and starts inside its parent
    chains, stack = [], [(0, -1)]
    while stack:
        i, origin = stack.pop()
        ids = [] if origin < 0 else [origin]
        while i >= 0:
            ids.append(i)
            stack += [(k, i) for k in kids[i] if k != main[i]]
            i = main[i]
        rad = r[ids].copy()
        if origin >= 0:
            rad[0] = rad[1]
        chains.append({"pos": pos[ids], "r": rad, "root": origin < 0})
    tips = [i for i in range(n) if not kids[i]]
    return {"pos": pos, "r": r, "parent": parent, "kids": kids, "tips": tips, "chains": chains, "rng": rng}


def resample(chain, seed):
    """Even rings along a chain with a frame that never twists: position, tangent, normal, binormal, length, radius."""
    p, r = chain["pos"], chain["r"]
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    if s[-1] < 1e-4:
        return None
    gap = chain.get("gap") or (0.055 if r.max() < 0.02 else 0.04 if r.max() < 0.05 else 0.03)
    out = np.linspace(0, s[-1], max(3, int(s[-1] / gap) + 1))
    # smooth curve: interpolate, then relax the inside points
    q = np.stack([np.interp(out, s, p[:, k]) for k in range(3)], 1)
    for _ in range(4):
        q[1:-1] = 0.5 * q[1:-1] + 0.25 * (q[:-2] + q[2:])
    rad = np.interp(out, s, r)
    tan = unit(np.gradient(q, axis=0))
    nrm = np.zeros_like(q)
    ref = np.array([1.0, 0, 0]) if abs(tan[0][0]) < 0.8 else np.array([0, 1.0, 0])
    nrm[0] = unit(ref - tan[0] * ref.dot(tan[0]))
    for i in range(1, len(q)):
        nrm[i] = unit(nrm[i - 1] - tan[i] * nrm[i - 1].dot(tan[i]))
    if not chain["root"] and rad[0] > 0.012:  # branch collar
        rad = rad * (1 + 0.55 * np.exp(-out / (rad[0] * 2.2)))
    return {"p": q, "t": tan, "n": nrm, "b": np.cross(tan, nrm), "s": out + seed % 97 * 0.37, "r": rad, "root": chain["root"]}
